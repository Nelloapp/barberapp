'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

const inputCls =
  'w-full rounded-xl border border-zinc-800 bg-zinc-900 p-3 text-zinc-100 placeholder-zinc-500 outline-none focus:border-amber-400 [color-scheme:dark]'

export default function Barbieri() {
  const [list, setList] = useState([])
  const [name, setName] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [file, setFile] = useState(null)
  const [fileKey, setFileKey] = useState(0)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function load() {
    const { data, error } = await supabase.from('barbers').select('*').order('name')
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
    setEditingId(null)
    setFile(null)
    setFileKey((k) => k + 1)
  }

  async function uploadPhoto(f) {
    const ext = (f.name.split('.').pop() || 'jpg').toLowerCase()
    const path = crypto.randomUUID() + '.' + ext
    const { error } = await supabase.storage
      .from('barber-photos')
      .upload(path, f, { contentType: f.type })
    if (error) throw error
    const { data } = supabase.storage.from('barber-photos').getPublicUrl(path)
    return data.publicUrl
  }

  async function save(e) {
    e.preventDefault()
    setMsg('')
    if (!name.trim()) {
      setMsg('Scrivi il nome del barbiere.')
      return
    }
    if (file && file.size > 3 * 1024 * 1024) {
      setMsg('La foto è troppo grande (massimo 3 MB).')
      return
    }
    setBusy(true)
    try {
      let photoUrl = null
      if (file) photoUrl = await uploadPhoto(file)
      if (editingId) {
        const upd = { name: name.trim() }
        if (photoUrl) upd.photo_url = photoUrl
        const { error } = await supabase.from('barbers').update(upd).eq('id', editingId)
        if (error) throw error
      } else {
        const { error } = await supabase
          .from('barbers')
          .insert({ name: name.trim(), photo_url: photoUrl })
        if (error) throw error
      }
      reset()
      await load()
      setMsg('Salvato.')
    } catch (err) {
      setMsg('Errore: ' + err.message)
    }
    setBusy(false)
  }

  function edit(b) {
    setEditingId(b.id)
    setName(b.name)
    setFile(null)
    setFileKey((k) => k + 1)
    setMsg('')
  }

  async function toggleActive(b) {
    const { error } = await supabase
      .from('barbers')
      .update({ active: !b.active })
      .eq('id', b.id)
    if (error) {
      setMsg('Errore: ' + error.message)
      return
    }
    await load()
  }

  return (
    <div>
      <form onSubmit={save} className="mb-6 space-y-3 rounded-xl border border-zinc-800 bg-zinc-900 p-4">
        <h2 className="font-semibold">{editingId ? 'Modifica barbiere' : 'Nuovo barbiere'}</h2>
        <input
          className={inputCls}
          placeholder="Nome del barbiere"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <div>
          <label className="mb-1 block text-sm text-zinc-400">
            Foto {editingId ? '(lascia vuoto per tenere quella attuale)' : '(facoltativa)'}
          </label>
          <input
            key={fileKey}
            type="file"
            accept="image/*"
            className="block w-full text-sm text-zinc-400 file:mr-3 file:rounded-lg file:border-0 file:bg-zinc-800 file:px-3 file:py-2 file:text-zinc-100"
            onChange={(e) => setFile(e.target.files[0] || null)}
          />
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
        <p className="text-sm text-zinc-500">Nessun barbiere inserito.</p>
      ) : (
        <ul className="space-y-2">
          {list.map((b) => (
            <li
              key={b.id}
              className={
                'flex items-center gap-3 rounded-xl border p-3 ' +
                (b.active ? 'border-zinc-800 bg-zinc-900' : 'border-zinc-900 bg-zinc-900/50 opacity-60')
              }
            >
              {b.photo_url ? (
                <img src={b.photo_url} alt={b.name} className="h-12 w-12 rounded-full object-cover" />
              ) : (
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-800 font-bold text-amber-400">
                  {b.name.slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="flex-1">
                <p className="font-semibold">{b.name}</p>
                <p className="text-xs text-zinc-500">{b.active ? 'Visibile ai clienti' : 'Nascosto'}</p>
              </div>
              <button
                onClick={() => edit(b)}
                className="rounded-lg border border-zinc-700 px-3 py-1 text-sm hover:border-amber-400"
              >
                Modifica
              </button>
              <button
                onClick={() => toggleActive(b)}
                className="rounded-lg border border-zinc-700 px-3 py-1 text-sm hover:border-amber-400"
              >
                {b.active ? 'Nascondi' : 'Mostra'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}