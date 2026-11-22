import os
import sys
import tempfile
from pathlib import Path

# the app lives in ../backend; the tests sit at the top of the repository
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

# Throwaway database per run; set before the app is imported.
_fd, _path = tempfile.mkstemp(prefix="aqua-test-", suffix=".db")
os.close(_fd)
os.environ["DATABASE_URL"] = f"sqlite:///{_path}"
os.environ["DEVICE_API_KEY"] = "k"


def pytest_sessionfinish(session, exitstatus):
    from app.db import engine
    engine.dispose()
    if os.path.exists(_path):
        os.remove(_path)
