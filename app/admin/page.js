'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

function todayStr() {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

export default function Admin() {
  const router = useRouter()
  const [checking, setChecking] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [date, setDate] = useState('')
  const [bookings, setBookings] = useState([])
  const [msg, setMsg] = useState('')

  useEffect(() => {
    setDate(todayStr())
    async function check() {
      const { data } = await supabase.auth.getUser()
      if (!data.user) {
        router.replace('/login')
        return
      }
      const res = await supabase.rpc('is_admin')
      setIsAdmin(res.data === true)
      setChecking(false)
    }
    check()
  }, [])

  async function loadBookings() {
    if (!date) return
    const { data, error } = await supabase
      .from('bookings')
      .select('id, start_time, customer_name, customer_phone, status, barbers(name), services(name)')
      .eq('booking_date', date)
      .order('start_time')
    if (error) {
      setMsg('Errore: ' + error.message)
      return
    }
    setMsg('')
    setBookings(data || [])
  }

  useEffect(() => {
    if (isAdmin) loadBookings()
  }, [isAdmin, date])

  async function annulla(id) {
    const { error } = await supabase.from('bookings').update({ status: 'cancelled' }).eq('id', id)
    if (error) {
      setMsg('Errore: ' + error.message)
      return
    }
    await loadBookings()
  }

  async function esci() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  if (checking) {
    return <main className="p-4">Caricamento...</main>
  }

  if (!isAdmin) {
    return (
      <main className="min-h-screen bg-gray-100 p-4 text-gray-900">
        <div className="mx-auto max-w-md rounded-2xl bg-white p-5 shadow">
          <p className="mb-4">Questo account non è abilitato come amministratore.</p>
          <button onClick={esci} className="rounded border p-2">Esci</button>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-gray-100 p-4 text-gray-900">
      <div className="mx-auto max-w-2xl rounded-2xl bg-white p-5 shadow">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold">Prenotazioni</h1>
          <button onClick={esci} className="rounded border px-3 py-1 text-sm">Esci</button>
        </div>

        <label className="mb-1 block text-sm font-medium">Data</label>
        <input
          type="date"
          className="mb-4 rounded border p-2"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />

        {msg && <p className="mb-2 text-sm font-medium">{msg}</p>}

        {bookings.length === 0 ? (
          <p className="text-sm text-gray-500">Nessuna prenotazione in questa data.</p>
        ) : (
          <ul className="space-y-2">
            {bookings.map((b) => (
              <li
                key={b.id}
                className={
                  'flex items-center justify-between rounded border p-3 ' +
                  (b.status === 'cancelled' ? 'bg-gray-100 text-gray-400 line-through' : '')
                }
              >
                <div>
                  <p className="font-semibold">
                    {b.start_time.slice(0, 5)} - {b.customer_name}
                  </p>
                  <p className="text-sm">
                    {b.barbers ? b.barbers.name : ''}
                    {b.services ? ' · ' + b.services.name : ''}
                    {b.customer_phone ? ' · ' + b.customer_phone : ''}
                  </p>
                </div>
                {b.status !== 'cancelled' && (
                  <button
                    onClick={() => annulla(b.id)}
                    className="rounded border px-3 py-1 text-sm"
                  >
                    Annulla
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  )
}
