import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import Icon from './Icon'

const field = (event: FormEvent<HTMLFormElement>) => {
  const data = new FormData(event.currentTarget)
  return (name: string) => String(data.get(name) || '').trim()
}

export type AddKind = 'work' | 'bookmark'

export function AddDialog({ kind, onClose, onSubmit }: { kind: AddKind; onClose: () => void; onSubmit: (values: Record<string, string>) => string | null | Promise<string | null> }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const get = field(event)
    setBusy(true)
    const problem = await onSubmit({ url: get('url'), title: get('title'), description: get('description'), notes: get('notes'), tags: get('tags') })
    setBusy(false)
    if (problem) setError(problem)
  }
  const work = kind === 'work'
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <ModalShell onClose={onClose} onSubmit={submit} eyebrow="ADD TO WORKSPACE" title={work ? 'Track an issue or PR' : 'Save a useful page'}>
        <label>{work ? 'GitHub issue or PR URL' : 'Page URL'}<input name="url" required placeholder={work ? 'https://github.com/org/repo/issues/123' : 'https://community.example.org/ideas'} /></label>
        <label>{work ? 'Short title (optional)' : 'Title (optional)'}<input name="title" placeholder={work ? 'Defaults to the repository and number' : 'Potential project ideas'} /></label>
        {work ? <label>Notes<textarea name="notes" placeholder="Anything you want to remember about this work" /></label> : <label>Description<textarea name="description" placeholder="Why should you come back to this page?" /></label>}
        <label>Tags (comma separated)<input name="tags" placeholder="good first issue, docs" /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary full" type="submit" disabled={busy}>{work ? 'Track item' : 'Save bookmark'} <Icon name="arrow" /></button>
      </ModalShell>
    </div>
  )
}

// A modal whose <form> is the submit target (Modal above is for submit-less content).
function ModalShell({ eyebrow, title, onClose, onSubmit, children }: { eyebrow: string; title: string; onClose: () => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void; children: ReactNode }) {
  const ref = useRef<HTMLFormElement>(null)
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('input, textarea')?.focus()
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <form className="modal" ref={ref} role="dialog" aria-modal="true" aria-label={title} onMouseDown={(event) => event.stopPropagation()} onSubmit={onSubmit}>
      <div className="modal-head">
        <div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2></div>
        <button type="button" className="close" aria-label="Close" onClick={onClose}><Icon name="x" /></button>
      </div>
      {children}
    </form>
  )
}

export function ProgramDialog({ existing, onClose, onSubmit }: { existing: string[]; onClose: () => void; onSubmit: (values: { name: string; source: string; tasks: string[] }) => void }) {
  const [error, setError] = useState('')
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const get = field(event)
    const name = get('name')
    if (existing.some((item) => item.toLowerCase() === name.toLowerCase())) return setError('A program with that name already exists.')
    let source = get('source')
    if (source) {
      try {
        const url = new URL(source)
        if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error()
        source = url.toString()
      } catch {
        return setError('Enter a valid http(s) link, or leave the link empty.')
      }
    }
    const tasks = get('tasks').split('\n').map((line) => line.trim()).filter(Boolean).slice(0, 12)
    onSubmit({ name, source, tasks })
  }
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <ModalShell onClose={onClose} onSubmit={submit} eyebrow="CUSTOM PATH" title="Create a custom program">
        <label>Program name<input name="name" required maxLength={60} placeholder="e.g. My university program" /></label>
        <label>Official link (optional)<input name="source" placeholder="https://" /></label>
        <label>Checklist (one step per line)<textarea name="tasks" placeholder={'Find a project\nMake a first contribution'} /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary full" type="submit">Create path <Icon name="plus" /></button>
      </ModalShell>
    </div>
  )
}

