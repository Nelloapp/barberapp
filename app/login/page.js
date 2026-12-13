'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function Login() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')
  const [loading, setLoading] = useState(false)

  async function accedi(e) {
    e.preventDefault()
    setMsg('')
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (error) {
      setMsg('Errore: ' + error.message)
      return
    }
    router.push('/admin')
  }

  async function registrati() {
    setMsg('')
    if (!email || password.length < 6) {
      setMsg('Scrivi email e una password di almeno 6 caratteri.')
      return
    }
    setLoading(true)
    const { data, error } = await supabase.auth.signUp({ email, password })
    setLoading(false)
    if (error) {
      setMsg('Errore: ' + error.message)
      return
    }
    if (data.session) {
      router.push('/admin')
    } else {
      setMsg('Registrazione fatta. Controlla la tua email per confermare.')
    }
  }

  return (
    <main className="min-h-screen bg-gray-100 p-4 text-gray-900">
      <div className="mx-auto max-w-sm rounded-2xl bg-white p-5 shadow">
        <h1 className="mb-4 text-2xl font-bold">Accesso</h1>
        <form onSubmit={accedi} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Email</label>
            <input
              type="email"
              className="w-full rounded border p-2"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Password</label>
            <input
              type="password"
              className="w-full rounded border p-2"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded bg-black p-3 font-semibold text-white disabled:opacity-50"
          >
            Accedi
          </button>
          <button
            type="button"
            onClick={registrati}
            disabled={loading}
            className="w-full rounded border p-3 font-semibold disabled:opacity-50"
          >
            Registrati
          </button>
          {msg && <p className="text-center text-sm font-medium">{msg}</p>}
        </form>
      </div>
    </main>
  )
}
