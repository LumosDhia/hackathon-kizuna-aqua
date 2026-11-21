import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api, getToken, setToken, type User } from './api'
import { Logo } from './components/Logo'
import { Login } from './pages/Login'

export default function App() {
  useTranslation()
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!getToken()) {
      setReady(true)
      return
    }
    api
      .me()
      .then(setUser)
      .catch(() => setToken(null))
      .finally(() => setReady(true))
  }, [])

  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Logo size={56} className="text-forest" title="Aqua" />
      </div>
    )
  }

  if (!user) return <Login onDone={setUser} />

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3">
      <p className="text-ink">Logged in as {user.name}</p>
      <button
        type="button"
        className="rounded-full bg-forest-deep px-5 py-2 text-sm text-white"
        onClick={() => {
          setToken(null)
          setUser(null)
        }}
      >
        Log out
      </button>
    </div>
  )
}
