import { t } from '../../i18n'
import { useEffect, useState } from 'react'
import { Check, Clock, Sparkles, Trash2 } from 'lucide-react'
import { ApiError, api, type ProposedChange } from '../../api'

export function parseProposedChanges(value: unknown): ProposedChange[] {
  if (!Array.isArray(value)) return []
  const out: ProposedChange[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') continue
    const o = item as Record<string, unknown>
    const r = o.request as Record<string, unknown> | undefined
    if (o.kind !== 'change' || typeof o.summary !== 'string' || !r || typeof r.path !== 'string') continue
    if (r.method !== 'POST' && r.method !== 'PATCH' && r.method !== 'PUT' && r.method !== 'DELETE') continue
    if (!r.path.startsWith('/api/')) continue
    const expires = typeof o.expires_at === 'string' ? Date.parse(o.expires_at) : typeof o.expiresAt === 'number' ? o.expiresAt : NaN
    out.push({
      kind: 'change',
      summary: o.summary,
      danger: o.danger === true,
      done: typeof o.done === 'string' ? o.done : t('common.done'),
      confirm: o.confirm === true,
      detail: typeof o.detail === 'string' ? o.detail : '',
      expiresAt: Number.isFinite(expires) ? expires : 0,
      request: { method: r.method, path: r.path, body: r.body && typeof r.body === 'object' ? (r.body as Record<string, unknown>) : null },
    })
  }
  return out
}

type RowState = { kind: 'idle' } | { kind: 'busy' } | { kind: 'done' } | { kind: 'dismissed' } | { kind: 'failed'; error: string }

// Approved and skipped cards are remembered, so an old card cannot be approved again after a reload.
const SETTLED_KEY = 'aqua_settled_changes'
const SETTLED_MAX = 400

function readSettled(): Record<string, 'done' | 'dismissed'> {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(SETTLED_KEY) ?? '{}')
    return v && typeof v === 'object' ? (v as Record<string, 'done' | 'dismissed'>) : {}
  } catch {
    return {}
  }
}

function writeSettled(id: string, state: 'done' | 'dismissed') {
  try {
    const all = { ...readSettled(), [id]: state }
    const keys = Object.keys(all)
    for (const k of keys.slice(0, Math.max(0, keys.length - SETTLED_MAX))) delete all[k]
    localStorage.setItem(SETTLED_KEY, JSON.stringify(all))
  } catch {
    /* storage blocked: the card is only settled for this visit */
  }
}

export function ProposedChanges({
  messageId,
  changes,
  canChange,
}: {
  farmId?: number | null
  messageId: string
  changes: ProposedChange[]
  canChange: boolean
}) {
  const [rows, setRows] = useState<Record<string, RowState>>(() => {
    const settled = readSettled()
    const init: Record<string, RowState> = {}
    changes.forEach((_, i) => {
      const s = settled[`${messageId}:${i}`]
      if (s) init[`${messageId}:${i}`] = { kind: s }
    })
    return init
  })
  const stateOf = (i: number): RowState => rows[`${messageId}:${i}`] ?? { kind: 'idle' }
  const setRow = (i: number, next: RowState) => {
    setRows((r) => ({ ...r, [`${messageId}:${i}`]: next }))
    if (next.kind === 'done' || next.kind === 'dismissed') writeSettled(`${messageId}:${i}`, next.kind)
  }
  // a clock that ticks every 30 seconds, so cards turn expired while the chat stays open
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(id)
  }, [])
  const expired = (ch: ProposedChange, at = now) => ch.expiresAt <= at

  async function apply(i: number) {
    const ch = changes[i]
    if (!ch || stateOf(i).kind === 'busy' || stateOf(i).kind === 'done') return
    if (expired(ch, Date.now())) {
      setRow(i, { kind: 'failed', error: t('chat.changeExpired') })
      return
    }
    setRow(i, { kind: 'busy' })
    try {
      await api.runChange(ch.request)
      setRow(i, { kind: 'done' })
    } catch (e) {
      setRow(i, { kind: 'failed', error: e instanceof ApiError ? e.message : t('chat.changeError') })
    }
  }

  // only plain farm records: never pumps, messages, posts or removals, and never an expired card
  const bulk = (ch: ProposedChange, i: number) => stateOf(i).kind === 'idle' && !ch.danger && !ch.confirm && !expired(ch)

  async function applyAll() {
    for (let i = 0; i < changes.length; i++) {
      const ch = changes[i]
      if (ch && bulk(ch, i)) await apply(i)
    }
  }

  const pending = changes.filter(bulk).length
  const viewerTitle = canChange ? undefined : t('chat.changeForbidden')

  return (
    <div className="rounded-card border border-line bg-white p-3 shadow-shell">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-serif text-base text-ink">{t('chat.waitingChanges')}</h3>
        {pending > 1 ? (
          <button
            type="button"
            onClick={() => void applyAll()}
            disabled={!canChange}
            title={viewerTitle}
            className="inline-flex items-center gap-1 rounded-full bg-forest-deep px-3 py-1 text-xs font-medium text-white disabled:opacity-60"
          >
            <Check size={12} aria-hidden /> {' '}{t('chat.approveAll')}
          </button>
        ) : null}
      </div>
      <ul className="mt-2 space-y-2">
        {changes.map((ch, i) => {
          const st = stateOf(i)
          if (st.kind === 'dismissed') return null
          const old = st.kind !== 'done' && expired(ch)
          return (
            <li key={`${messageId}-${i}`} className="min-w-0 rounded-xl border border-line bg-cream p-2">
              <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2 text-sm font-medium text-ink">
                  {ch.danger ? <Trash2 size={16} className="shrink-0 text-hanko" aria-hidden /> : <Sparkles size={16} className="shrink-0 text-forest" aria-hidden />}
                  <span className="break-words">{ch.summary}</span>
                </span>
                {st.kind === 'done' ? (
                  <span className="rounded-full bg-leaf-soft/70 px-2 py-0.5 text-[11px] font-medium text-forest">{ch.done}</span>
                ) : old ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-cream-deep px-2 py-0.5 text-[11px] text-ink-soft">
                    <Clock size={12} aria-hidden /> {t('chat.changeExpired')}
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    {st.kind === 'failed' ? <span className="text-xs text-hanko">{st.error}</span> : null}
                    <button
                      type="button"
                      onClick={() => setRow(i, { kind: 'dismissed' })}
                      disabled={st.kind === 'busy'}
                      className="rounded-full border border-line px-3 py-1 text-xs font-medium text-ink-soft disabled:opacity-60"
                    >
                      {t('common.skip')}
                    </button>
                    <button
                      type="button"
                      onClick={() => void apply(i)}
                      disabled={!canChange || st.kind === 'busy'}
                      title={viewerTitle}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-white disabled:opacity-60 ${ch.danger ? 'bg-hanko' : 'bg-forest-deep'}`}
                    >
                      <Check size={12} aria-hidden />
                      {st.kind === 'busy' ? t('common.working') : ch.danger ? t('chat.approveRemove') : t('common.approve')}
                    </button>
                  </span>
                )}
              </div>
              {ch.detail ? (
                <blockquote className="mt-2 whitespace-pre-wrap break-words border-s-2 border-forest/30 ps-3 text-sm text-ink">{ch.detail}</blockquote>
              ) : null}
              {ch.confirm && !old && st.kind !== 'done' ? (
                <p className="mt-1 text-[11px] text-ink-soft">{t('chat.approveOneByOne')}</p>
              ) : null}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
