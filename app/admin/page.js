'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Barbieri from './Barbieri'
import Servizi from './Servizi'

function todayStr() {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

const GIORNI = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab']

const TABS = [
  ['prenotazioni', 'Prenotazioni'],
  ['barbieri', 'Barbieri'],
  ['servizi', 'Servizi'],
  ['impostazioni', 'Impostazioni'],
]

const inputCls =
  'w-full rounded-xl border border-zinc-800 bg-zinc-900 p-3 text-zinc-100 placeholder-zinc-500 outline-none focus:border-amber-400 [color-scheme:dark]'

export default function Admin() {
  const router = useRouter()
  const [checking, setChecking] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [tab, setTab] = useState('prenotazioni')
  const [date, setDate] = useState('')
  const [bookings, setBookings] = useState([])
  const [msg, setMsg] = useState('')

  const [sName, setSName] = useState('')
  const [sOpen, setSOpen] = useState('09:00')
  const [sClose, setSClose] = useState('19:00')
  const [sSlot, setSSlot] = useState('30')
  const [sClosed, setSClosed] = useState([])
  const [sMsg, setSMsg] = useState('')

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

  useEffect(() => {
    if (!isAdmin) return
    async function loadSettings() {
      const { data } = await supabase.from('shop_settings').select('*').eq('id', 1).single()
      if (!data) return
      setSName(data.app_name)
      setSOpen(data.open_time.slice(0, 5))
      setSClose(data.close_time.slice(0, 5))
      setSSlot(String(data.slot_minutes))
      setSClosed(data.closed_weekdays)
    }
    loadSettings()
  }, [isAdmin])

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

  function toggleGiorno(i) {
    setSClosed((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]))
  }

  async function salva(e) {
    e.preventDefault()
    setSMsg('')
    if (sClose <= sOpen) {
      setSMsg("L'orario di chiusura deve essere dopo quello di apertura.")
      return
    }
    const { error } = await supabase
      .from('shop_settings')
      .update({
        app_name: sName.trim() || 'Barber App',
        open_time: sOpen,
        close_time: sClose,
        slot_minutes: Number(sSlot),
        closed_weekdays: sClosed,
      })
      .eq('id', 1)
    setSMsg(error ? 'Errore: ' + error.message : 'Impostazioni salvate.')
  }

  async function esci() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  if (checking) {
    return <main className="min-h-screen bg-zinc-950 p-6 text-zinc-400">Caricamento...</main>
  }

  if (!isAdmin) {
    return (
      <main className="min-h-screen bg-zinc-950 px-4 py-10 text-zinc-100">
        <div className="mx-auto max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
          <p className="mb-4">Questo account non è abilitato come amministratore.</p>
          <button onClick={esci} className="rounded-xl border border-zinc-700 px-4 py-2">
            Esci
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-8 text-zinc-100">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-400">
              Pannello
            </p>
            <h1 className="text-2xl font-bold">{sName || 'Admin'}</h1>
          </div>
          <button
            onClick={esci}
            className="rounded-xl border border-zinc-700 px-3 py-2 text-sm hover:border-amber-400"
          >
            Esci
          </button>
        </div>

        <div className="mb-6 flex gap-1 overflow-x-auto rounded-xl bg-zinc-900 p-1">
          {TABS.map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={
                'flex-1 shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold ' +
                (tab === key ? 'bg-amber-400 text-zinc-950' : 'text-zinc-400')
              }
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'prenotazioni' && (
          <div>
            <label className="mb-2 block text-sm font-medium text-zinc-300">Data</label>
            <input
              type="date"
              className={inputCls + ' mb-5 max-w-xs'}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />

            {msg && <p className="mb-3 text-sm font-medium text-red-400">{msg}</p>}

            {bookings.length === 0 ? (
              <p className="text-sm text-zinc-500">Nessuna prenotazione in questa data.</p>
            ) : (
              <ul className="space-y-2">
                {bookings.map((b) => (
                  <li
                    key={b.id}
                    className={
                      'flex items-center justify-between rounded-xl border p-4 ' +
                      (b.status === 'cancelled'
                        ? 'border-zinc-900 bg-zinc-900/50 text-zinc-600 line-through'
                        : 'border-zinc-800 bg-zinc-900')
                    }
                  >
                    <div>
                      <p className="font-semibold">
                        <span className="text-amber-400">{b.start_time.slice(0, 5)}</span>{' '}
                        {b.customer_name}
                      </p>
                      <p className="text-sm text-zinc-400">
                        {b.barbers ? b.barbers.name : ''}
                        {b.services ? ' · ' + b.services.name : ''}
                        {b.customer_phone ? ' · ' + b.customer_phone : ''}
                      </p>
                    </div>
                    {b.status !== 'cancelled' && (
                      <button
                        onClick={() => annulla(b.id)}
                        className="rounded-lg border border-zinc-700 px-3 py-1 text-sm hover:border-red-400 hover:text-red-400"
                      >
                        Annulla
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {tab === 'barbieri' && <Barbieri />}
                {tab === 'servizi' && <Servizi />}

        {tab === 'impostazioni' && (
          <form onSubmit={salva} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-zinc-300">
                Nome del negozio
              </label>
              <input
                className={inputCls}
                placeholder="Es. Barberia Da Marco"
                value={sName}
                onChange={(e) => setSName(e.target.value)}
              />
              <p className="mt-1 text-xs text-zinc-500">
                Compare in alto nella pagina di prenotazione dei clienti.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-300">Apertura</label>
                <input
                  type="time"
                  className={inputCls}
                  value={sOpen}
                  onChange={(e) => setSOpen(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-300">Chiusura</label>
                <input
                  type="time"
                  className={inputCls}
                  value={sClose}
                  onChange={(e) => setSClose(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-zinc-300">
                Durata di ogni appuntamento
              </label>
              <select className={inputCls} value={sSlot} onChange={(e) => setSSlot(e.target.value)}>
                <option value="15">15 minuti</option>
                <option value="20">20 minuti</option>
                <option value="30">30 minuti</option>
                <option value="45">45 minuti</option>
                <option value="60">60 minuti</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-zinc-300">
                Giorni di chiusura
              </label>
              <div className="flex flex-wrap gap-2">
                {GIORNI.map((g, i) => (
                  <button
                    type="button"
                    key={g}
                    onClick={() => toggleGiorno(i)}
                    className={
                      'rounded-lg border px-3 py-2 text-sm ' +
                      (sClosed.includes(i)
                        ? 'border-amber-400 bg-amber-400/10 text-amber-300'
                        : 'border-zinc-800 bg-zinc-900 text-zinc-400')
                    }
                  >
                    {g}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-xs text-zinc-500">I giorni evidenziati sono di chiusura.</p>
            </div>

            {sMsg && <p className="text-sm font-medium text-amber-300">{sMsg}</p>}

            <button
              type="submit"
              className="w-full rounded-xl bg-amber-400 p-4 font-bold text-zinc-950 hover:bg-amber-300"
            >
              Salva impostazioni
            </button>
          </form>
        )}
      </div>
    </main>
  )
}