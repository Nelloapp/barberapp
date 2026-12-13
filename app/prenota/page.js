'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

function toMin(t) {
  const [h, m] = t.split(':')
  return Number(h) * 60 + Number(m)
}
function toTime(min) {
  const h = String(Math.floor(min / 60)).padStart(2, '0')
  const m = String(min % 60).padStart(2, '0')
  return `${h}:${m}`
}
function todayStr() {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
function prettyDate(s) {
  return new Date(s + 'T00:00:00').toLocaleDateString('it-IT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

function Step({ n, title, children }) {
  return (
    <section className="mb-6">
      <div className="mb-3 flex items-center gap-3">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-400 text-sm font-bold text-zinc-950">
          {n}
        </span>
        <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">{title}</h2>
      </div>
      {children}
    </section>
  )
}

const inputCls =
  'w-full rounded-xl border border-zinc-800 bg-zinc-900 p-3 text-zinc-100 placeholder-zinc-500 outline-none focus:border-amber-400 [color-scheme:dark]'

export default function Prenota() {
  const [settings, setSettings] = useState(null)
  const [barbers, setBarbers] = useState([])
  const [services, setServices] = useState([])
  const [booked, setBooked] = useState([])
  const [barberId, setBarberId] = useState('')
  const [serviceId, setServiceId] = useState('')
  const [date, setDate] = useState('')
  const [today, setToday] = useState('')
  const [nowMin, setNowMin] = useState(0)
  const [time, setTime] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [msg, setMsg] = useState('')
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState(null)

  useEffect(() => {
    const t = todayStr()
    const n = new Date()
    setToday(t)
    setDate(t)
    setNowMin(n.getHours() * 60 + n.getMinutes())
  }, [])

  useEffect(() => {
    async function load() {
      const s = await supabase.from('shop_settings').select('*').eq('id', 1).single()
      const b = await supabase.from('barbers').select('*').eq('active', true).order('name')
      const sv = await supabase.from('services').select('*').eq('active', true).order('name')
      if (s.error || b.error || sv.error) {
        setMsg('Errore di collegamento: ' + (s.error || b.error || sv.error).message)
        return
      }
      setSettings(s.data)
      setBarbers(b.data)
      setServices(sv.data)
    }
    load()
  }, [])

  async function loadBooked() {
    if (!barberId || !date) return
    const { data } = await supabase
      .from('booked_slots')
      .select('start_time')
      .eq('barber_id', barberId)
      .eq('booking_date', date)
    setBooked((data || []).map((r) => r.start_time.slice(0, 5)))
  }

  useEffect(() => {
    setTime('')
    loadBooked()
  }, [barberId, date])

  function getSlots() {
    if (!settings || !date) return []
    const weekday = new Date(date + 'T00:00:00').getDay()
    if (settings.closed_weekdays.includes(weekday)) return []
    const result = []
    for (
      let m = toMin(settings.open_time);
      m + settings.slot_minutes <= toMin(settings.close_time);
      m += settings.slot_minutes
    ) {
      const t = toTime(m)
      if (date === today && m <= nowMin) continue
      result.push({ t, taken: booked.includes(t) })
    }
    return result
  }

  async function submit(e) {
    e.preventDefault()
    setMsg('')
    if (!barberId || !serviceId || !time || !name.trim()) {
      setMsg('Scegli barbiere, servizio e orario, e scrivi il tuo nome.')
      return
    }
    setSending(true)
    const { error } = await supabase.from('bookings').insert({
      barber_id: barberId,
      service_id: serviceId,
      customer_name: name.trim(),
      customer_phone: phone.trim() || null,
      booking_date: date,
      start_time: time,
    })
    setSending(false)
    if (error) {
      setMsg(
        error.code === '23505'
          ? 'Questo orario è appena stato occupato, scegline un altro.'
          : 'Errore: ' + error.message
      )
      await loadBooked()
      return
    }
    const b = barbers.find((x) => x.id === barberId)
    const s = services.find((x) => x.id === serviceId)
    setDone({
      barber: b ? b.name : '',
      service: s ? s.name : '',
      date,
      time,
      name: name.trim(),
    })
  }

  function nuova() {
    setDone(null)
    setTime('')
    setServiceId('')
    setMsg('')
    loadBooked()
  }

  const slots = getSlots()
  const shopName = settings ? settings.app_name : ''

  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-8 text-zinc-100">
      <div className="mx-auto max-w-md">
        <header className="mb-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-400">
            Prenota online
          </p>
          <h1 className="mt-2 text-3xl font-bold">{shopName || ' '}</h1>
          <p className="mt-1 text-sm text-zinc-400">Scegli il tuo appuntamento in pochi tocchi</p>
        </header>

        {done ? (
          <div className="rounded-2xl border border-amber-400/40 bg-zinc-900 p-6 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-400 text-2xl text-zinc-950">
              ✓
            </div>
            <h2 className="text-xl font-bold">Prenotazione confermata</h2>
            <p className="mt-1 text-sm text-zinc-400">Ti aspettiamo, {done.name}!</p>
            <div className="mt-5 space-y-1 rounded-xl bg-zinc-950 p-4 text-left text-sm">
              <p><span className="text-zinc-500">Barbiere:</span> {done.barber}</p>
              <p><span className="text-zinc-500">Servizio:</span> {done.service}</p>
              <p><span className="text-zinc-500">Data:</span> {prettyDate(done.date)}</p>
              <p><span className="text-zinc-500">Ora:</span> {done.time}</p>
            </div>
            <button
              onClick={nuova}
              className="mt-5 w-full rounded-xl border border-zinc-700 p-3 font-semibold hover:border-amber-400"
            >
              Nuova prenotazione
            </button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <Step n="1" title="Barbiere">
              <div className="grid grid-cols-2 gap-3">
                {barbers.map((b) => (
                  <button
                    type="button"
                    key={b.id}
                    onClick={() => setBarberId(b.id)}
                    className={
                      'flex items-center gap-3 rounded-xl border p-3 text-left transition ' +
                      (barberId === b.id
                        ? 'border-amber-400 bg-amber-400/10 text-amber-300'
                        : 'border-zinc-800 bg-zinc-900 hover:border-zinc-600')
                    }
                  >
                    {b.photo_url ? (
                      <img
                        src={b.photo_url}
                        alt={b.name}
                        className="h-10 w-10 rounded-full object-cover"
                      />
                    ) : (
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-800 font-bold text-amber-400">
                        {b.name.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <span className="font-medium">{b.name}</span>
                  </button>
                ))}
              </div>
            </Step>

            <Step n="2" title="Servizio">
              <div className="space-y-2">
                {services.map((s) => (
                  <button
                    type="button"
                    key={s.id}
                    onClick={() => setServiceId(s.id)}
                    className={
                      'flex w-full items-center justify-between rounded-xl border p-3 text-left transition ' +
                      (serviceId === s.id
                        ? 'border-amber-400 bg-amber-400/10'
                        : 'border-zinc-800 bg-zinc-900 hover:border-zinc-600')
                    }
                  >
                    <span>
                      <span className="block font-medium">{s.name}</span>
                      <span className="text-xs text-zinc-500">{s.duration_minutes} min</span>
                    </span>
                    <span className="font-bold text-amber-400">
                      {Number(s.price).toFixed(0)} €
                    </span>
                  </button>
                ))}
              </div>
            </Step>

            <Step n="3" title="Data">
              <input
                type="date"
                min={today}
                className={inputCls}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </Step>

            <Step n="4" title="Orario">
              {!barberId ? (
                <p className="text-sm text-zinc-500">Scegli prima il barbiere.</p>
              ) : slots.length === 0 ? (
                <p className="text-sm text-zinc-500">Nessun orario disponibile in questa data.</p>
              ) : (
                <div className="grid grid-cols-4 gap-2">
                  {slots.map((s) => (
                    <button
                      type="button"
                      key={s.t}
                      disabled={s.taken}
                      onClick={() => setTime(s.t)}
                      className={
                        'rounded-lg border p-2 text-sm transition ' +
                        (s.taken
                          ? 'cursor-not-allowed border-zinc-900 bg-zinc-900 text-zinc-700 line-through'
                          : time === s.t
                          ? 'border-amber-400 bg-amber-400 font-bold text-zinc-950'
                          : 'border-zinc-800 bg-zinc-900 hover:border-zinc-600')
                      }
                    >
                      {s.t}
                    </button>
                  ))}
                </div>
              )}
            </Step>

            <Step n="5" title="I tuoi dati">
              <div className="space-y-3">
                <input
                  className={inputCls}
                  placeholder="Il tuo nome"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <input
                  type="tel"
                  className={inputCls}
                  placeholder="Telefono (facoltativo)"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </Step>

            {msg && <p className="mb-3 text-center text-sm font-medium text-red-400">{msg}</p>}

            <button
              type="submit"
              disabled={sending}
              className="w-full rounded-xl bg-amber-400 p-4 font-bold text-zinc-950 transition hover:bg-amber-300 disabled:opacity-50"
            >
              {sending ? 'Invio...' : 'Conferma prenotazione'}
            </button>
          </form>
        )}
      </div>
    </main>
  )
}