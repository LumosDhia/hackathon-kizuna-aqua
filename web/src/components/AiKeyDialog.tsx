import { t } from '../i18n'
import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { KeyRound, X } from 'lucide-react'
import { aiKeyRemembered, aiKeyTransportSafe, getAiKey, maskAiKey, setAiKey } from '../lib/aiKey'

type AiKeyDialogProps = {
  open: boolean
  onClose: () => void
}

/** Lets a visitor try the AI features with their own Anthropic API key, kept only in this browser. */
export function AiKeyDialog({ open, onClose }: AiKeyDialogProps) {
  const titleId = useId()
  const inputId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const [saved, setSaved] = useState('')
  const [draft, setDraft] = useState('')
  const [err, setErr] = useState('')
  const [remember, setRemember] = useState(false)
  const safe = aiKeyTransportSafe()

  useEffect(() => {
    if (!open) return
    setSaved(getAiKey())
    setRemember(aiKeyRemembered())
    setDraft('')
    setErr('')
    inputRef.current?.focus()
    const prev = document.activeElement instanceof HTMLElement ? document.activeElement : null
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopImmediatePropagation()
        onCloseRef.current()
      }
    }
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      prev?.focus()
    }
  }, [open])

  function save() {
    const v = draft.trim()
    if (!v.startsWith('sk-ant-')) {
      setErr(t('aiKey.badFormat'))
      return
    }
    setAiKey(v, remember)
    onClose()
  }

  function remove() {
    setAiKey('')
    setSaved('')
    setDraft('')
  }

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-forest-deep/45" aria-label={t('common.closeDialog')} onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative z-10 w-full max-w-md rounded-card border border-line bg-paper p-6 shadow-shell"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-leaf-soft text-forest" aria-hidden>
            <KeyRound size={16} />
          </span>
          <h2 id={titleId} className="min-w-0 flex-1 font-serif text-xl leading-tight text-ink">
            {t('aiKey.title')}
          </h2>
          <button type="button" onClick={onClose} aria-label={t('common.closeDialog')} className="rounded-full p-1.5 text-ink-soft hover:bg-cream">
            <X size={16} aria-hidden />
          </button>
        </div>

        <p className="mt-3 text-sm text-ink">{t('aiKey.intro')}</p>
        <p className="mt-2 text-xs text-ink-soft">{t('aiKey.privacy')}</p>

        {saved ? (
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-card bg-leaf-soft/50 px-3 py-2 text-sm text-forest">
            <span className="min-w-0 flex-1">{t('aiKey.saved', { key: maskAiKey(saved) })}</span>
            <button type="button" onClick={remove} className="rounded-full border border-line bg-white px-3 py-1 text-xs text-ink hover:text-hanko">
              {t('aiKey.remove')}
            </button>
          </div>
        ) : null}

        {!safe ? (
          <p className="mt-4 rounded-card bg-hanko/10 px-3 py-2 text-sm text-hanko" role="alert">
            {t('aiKey.needsHttps')}
          </p>
        ) : null}

        <form
          className="mt-4"
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          <label htmlFor={inputId} className="text-xs font-medium text-ink">
            {saved ? t('aiKey.replace') : t('aiKey.label')}
          </label>
          <input
            ref={inputRef}
            id={inputId}
            type="password"
            autoComplete="off"
            spellCheck={false}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value)
              setErr('')
            }}
            placeholder="sk-ant-..."
            disabled={!safe}
            className="mt-1 w-full rounded-full border border-line bg-white px-4 py-2 text-sm text-ink disabled:opacity-60"
          />
          <label className="mt-3 flex items-start gap-2 text-sm text-ink">
            <input type="checkbox" checked={remember} disabled={!safe} onChange={(e) => setRemember(e.target.checked)} className="mt-1" />
            <span>
              {t('aiKey.remember')}
              <span className="block text-xs text-ink-soft">{t('aiKey.rememberHelp')}</span>
            </span>
          </label>
          {err ? (
            <p className="mt-2 text-sm text-hanko" role="alert">
              {err}
            </p>
          ) : null}
          <p className="mt-2 text-xs text-ink-soft">
            {t('aiKey.getOne')}{' '}
            <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noreferrer" className="text-forest underline">
              console.anthropic.com
            </a>
          </p>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={onClose} className="rounded-full border border-line px-4 py-2 text-sm text-ink">
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={!safe || !draft.trim()}
              className="rounded-full bg-forest-deep px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            >
              {t('aiKey.save')}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}
