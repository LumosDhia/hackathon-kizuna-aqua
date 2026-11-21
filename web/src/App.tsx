import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import heroImg from './assets/hero.png'

function App() {
  const [count, setCount] = useState(0)

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6">
      <img src={heroImg} alt="" className="w-40" />
      <div className="flex gap-4">
        <img src={viteLogo} alt="Vite logo" className="h-10" />
        <img src={reactLogo} alt="React logo" className="h-10" />
      </div>
      <h1 className="text-3xl font-semibold">Aqua</h1>
      <button className="rounded border px-4 py-2" onClick={() => setCount((c) => c + 1)}>
        count is {count}
      </button>
    </main>
  )
}

export default App
