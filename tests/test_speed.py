"""The batched reads give the same answers as reading row by row, with a small, fixed number of queries."""
from datetime import timedelta

from sqlalchemy import event

from app import models
from app.db import SessionLocal, engine
from test_smoke import c, signup


def _farm_with_plots(email: str, n: int = 3) -> tuple[dict, int, list[int]]:
    h = signup(email)
    fid = c.post("/api/farms", headers=h, json={"name": "Speed"}).json()["id"]
    pids = [c.post(f"/api/farms/{fid}/plots", headers=h, json={"name": f"P{i}", "crop": "tomatoes", "area_m2": 100}).json()["id"]
            for i in range(n)]
    return h, fid, pids


def _reading(db, pid: int, hours_ago: float, moisture: float | None) -> None:
    db.add(models.Reading(plot_id=pid, ts=models.now() - timedelta(hours=hours_ago), soil_moisture=moisture))


def test_moisture_24h_matches_hand_calculation():
    h, fid, (a, b, cplot) = _farm_with_plots("speed1@t.io")
    with SessionLocal() as db:
        _reading(db, a, 0.2, 40); _reading(db, a, 0.5, 10)      # same hour: the newer (40) counts
        _reading(db, b, 0.3, 20)
        _reading(db, a, 5.5, 33)
        _reading(db, cplot, 30, 99)                             # older than 24 h: left out
        _reading(db, b, 1.2, None)                              # no moisture: left out
        db.commit()
    hours = c.get(f"/api/farms/{fid}/moisture-24h", headers=h).json()["hours"]
    assert len(hours) == 24
    assert hours[23] == 30.0                                    # (40 + 20) / 2
    assert hours[18] == 33.0
    assert [i for i, v in enumerate(hours) if v is not None] == [18, 23]


def test_latest_reading_per_plot_matches_one_by_one():
    _, _, pids = _farm_with_plots("speed2@t.io", 4)
    with SessionLocal() as db:
        for i, pid in enumerate(pids[:3]):
            _reading(db, pid, 3, 10 + i); _reading(db, pid, 1, 50 + i); _reading(db, pid, 0.5, None)
        db.commit()
        latest = models.latest_readings(db, pids)
        moist = models.latest_readings(db, pids, with_moisture=True)
        assert set(latest) == set(pids[:3]) and all(latest[p].soil_moisture is None for p in pids[:3])
        assert [moist[p].soil_moisture for p in pids[:3]] == [50, 51, 52]


def test_lists_do_not_grow_one_query_per_row():
    """Adding more jobs must not add queries to the jobs list (it used to cost several queries per job)."""
    h, fid, _ = _farm_with_plots("speed3@t.io", 1)
    count = {"n": 0}
    listener = lambda *a, **k: count.__setitem__("n", count["n"] + 1)
    event.listen(engine, "before_cursor_execute", listener)
    try:
        def queries_for_jobs() -> int:
            count["n"] = 0
            assert c.get("/api/jobs", headers=h).status_code == 200
            return count["n"]
        job = {"title": "Pick olives", "kind": "task", "governorate": "Nabeul", "workers_needed": 1}
        assert c.post(f"/api/farms/{fid}/jobs", headers=h, json=job).status_code == 200
        few = queries_for_jobs()
        for i in range(5):
            assert c.post(f"/api/farms/{fid}/jobs", headers=h, json={**job, "title": f"Pick olives {i}"}).status_code == 200
        assert c.get("/api/jobs", headers=h).json()["total"] >= 6
        assert queries_for_jobs() <= few
    finally:
        event.remove(engine, "before_cursor_execute", listener)
