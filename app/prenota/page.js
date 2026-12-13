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
      setMsg('Compila barbiere, servizio, orario e nome.')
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
    setMsg('Prenotazione confermata! Ti aspettiamo.')
    setTime('')
    await loadBooked()
  }

  const slots = getSlots()

  return (
    <main className="min-h-screen bg-gray-100 p-4 text-gray-900">
      <div className="mx-auto max-w-md rounded-2xl bg-white p-5 shadow">
        <h1 className="mb-4 text-2xl font-bold">
          {settings ? settings.app_name : 'Prenota'}
        </h1>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Barbiere</label>
            <select
              className="w-full rounded border p-2"
              value={barberId}
              onChange={(e) => setBarberId(e.target.value)}
            >
              <option value="">Scegli...</option>
              {barbers.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Servizio</label>
            <select
              className="w-full rounded border p-2"
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value)}
            >
              <option value="">Scegli...</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} - {Number(s.price).toFixed(0)} €
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Data</label>
            <input
              type="date"
              min={today}
              className="w-full rounded border p-2"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Orario</label>
            {!barberId ? (
              <p className="text-sm text-gray-500">Scegli prima il barbiere.</p>
            ) : slots.length === 0 ? (
              <p className="text-sm text-gray-500">Nessun orario disponibile in questa data.</p>
            ) : (
              <div className="grid grid-cols-4 gap-2">
                {slots.map((s) => (
                  <button
                    type="button"
                    key={s.t}
                    disabled={s.taken}
                    onClick={() => setTime(s.t)}
                    className={
                      'rounded border p-2 text-sm ' +
                      (s.taken
                        ? 'cursor-not-allowed bg-gray-200 text-gray-400 line-through'
                        : time === s.t
                        ? 'bg-black text-white'
                        : 'bg-white')
                    }
                  >
                    {s.t}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Il tuo nome</label>
            <input
              className="w-full rounded border p-2"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Telefono (facoltativo)</label>
            <input
              type="tel"
              className="w-full rounded border p-2"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={sending}
            className="w-full rounded bg-black p-3 font-semibold text-white disabled:opacity-50"
          >
            {sending ? 'Invio...' : 'Prenota'}
          </button>

          {msg && <p className="text-center text-sm font-medium">{msg}</p>}
        </form>
      </div>
    </main>
  )
}
