'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

const inputCls =
  'w-full rounded-xl border border-zinc-800 bg-zinc-900 p-3 text-zinc-100 placeholder-zinc-500 outline-none focus:border-amber-400 [color-scheme:dark]'

export default function Servizi() {
  const [list, setList] = useState([])
  const [name, setName] = useState('')
  const [duration, setDuration] = useState('30')
  const [price, setPrice] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function load() {
    const { data, error } = await supabase.from('services').select('*').order('name')
    if (error) {
      setMsg('Errore: ' + error.message)
      return
    }
    setList(data || [])
  }

  useEffect(() => {
    load()
  }, [])

  function reset() {
    setName('')
    setDuration('30')
    setPrice('')
    setEditingId(null)
  }

  async function save(e) {
    e.preventDefault()
    setMsg('')
    const p = Number(String(price).replace(',', '.'))
    const d = Number(duration)
    if (!name.trim()) {
      setMsg('Scrivi il nome del servizio.')
      return
    }
    if (!Number.isFinite(p) || p < 0 || price === '') {
      setMsg('Scrivi un prezzo valido, per esempio 15 o 12,50.')
      return
    }
    if (!Number.isFinite(d) || d < 5) {
      setMsg('La durata deve essere di almeno 5 minuti.')
      return
    }
    setBusy(true)
    const row = { name: name.trim(), duration_minutes: d, price: p }
    const { error } = editingId
      ? await supabase.from('services').update(row).eq('id', editingId)
      : await supabase.from('services').insert(row)
    setBusy(false)
    if (error) {
      setMsg('Errore: ' + error.message)
      return
    }
    reset()
    await load()
    setMsg('Salvato.')
  }

  function edit(s) {
    setEditingId(s.id)
    setName(s.name)
    setDuration(String(s.duration_minutes))
    setPrice(String(s.price))
    setMsg('')
  }

  async function toggleActive(s) {
    const { error } = await supabase
      .from('services')
      .update({ active: !s.active })
      .eq('id', s.id)
    if (error) {
      setMsg('Errore: ' + error.message)
      return
    }
    await load()
  }

  return (
    <div>
      <form onSubmit={save} className="mb-6 space-y-3 rounded-xl border border-zinc-800 bg-zinc-900 p-4">
        <h2 className="font-semibold">{editingId ? 'Modifica servizio' : 'Nuovo servizio'}</h2>
        <input
          className={inputCls}
          placeholder="Nome (es. Taglio)"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-sm text-zinc-400">Durata (minuti)</label>
            <input
              type="number"
              min="5"
              step="5"
              className={inputCls}
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-zinc-400">Prezzo (€)</label>
            <input
              inputMode="decimal"
              className={inputCls}
              placeholder="15"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={busy}
            className="flex-1 rounded-xl bg-amber-400 p-3 font-bold text-zinc-950 disabled:opacity-50"
          >
            {busy ? 'Salvataggio...' : editingId ? 'Salva modifiche' : 'Aggiungi'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={reset}
              className="rounded-xl border border-zinc-700 px-4"
            >
              Annulla
            </button>
          )}
        </div>
        {msg && <p className="text-sm font-medium text-amber-300">{msg}</p>}
      </form>

      {list.length === 0 ? (
        <p className="text-sm text-zinc-500">Nessun servizio inserito.</p>
      ) : (
        <ul className="space-y-2">
          {list.map((s) => (
            <li
              key={s.id}
              className={
                'flex items-center gap-3 rounded-xl border p-3 ' +
                (s.active ? 'border-zinc-800 bg-zinc-900' : 'border-zinc-900 bg-zinc-900/50 opacity-60')
              }
            >
              <div className="flex-1">
                <p className="font-semibold">{s.name}</p>
                <p className="text-xs text-zinc-500">
                  {s.duration_minutes} min · {Number(s.price).toFixed(2)} €
                  {s.active ? '' : ' · Nascosto'}
                </p>
              </div>
              <button
                onClick={() => edit(s)}
                className="rounded-lg border border-zinc-700 px-3 py-1 text-sm hover:border-amber-400"
              >
                Modifica
              </button>
              <button
                onClick={() => toggleActive(s)}
                className="rounded-lg border border-zinc-700 px-3 py-1 text-sm hover:border-amber-400"
              >
                {s.active ? 'Nascondi' : 'Mostra'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}