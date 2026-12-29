// File-backed workspace store.
//
// Guarantees that the previous ad-hoc adapter did not give:
//   * writes are serialised, so two requests can never interleave a
//     read-modify-write and silently drop each other's changes;
//   * the file is replaced atomically (temp file + rename), so a crash mid-write
//     can never leave a half-written database;
//   * an unreadable/corrupt file is an error, never "empty" - the old code
//     treated a parse failure as {} and then overwrote every user's data.
import fs from 'node:fs/promises'
import path from 'node:path'

export const emptyWorkspace = () => ({ tracked: [], bookmarks: [], programs: ['GSoC 2026'] })

export function createStore(file) {
  let cache = null
  let queue = Promise.resolve()

  async function load() {
    if (cache) return cache
    try {
      cache = JSON.parse(await fs.readFile(file, 'utf8'))
    } catch (error) {
      if (error.code !== 'ENOENT') throw new Error(`Workspace database is unreadable: ${error.message}`)
      cache = {}
    }
    return cache
  }

  async function persist(data) {
    await fs.mkdir(path.dirname(file), { recursive: true })
    const temp = `${file}.${process.pid}.tmp`
    await fs.writeFile(temp, JSON.stringify(data))
    await fs.rename(temp, file)
  }

  // Run jobs strictly one after another; a failed job must not block the queue.
  function serial(job) {
    const result = queue.then(job)
    queue = result.catch(() => undefined)
    return result
  }

  return {
    get: (user) =>
      serial(async () => {
        const all = await load()
        return structuredClone(all[user] || emptyWorkspace())
      }),
    // mutate(workspace) edits a private copy; it is stored only if it returns normally.
    update: (user, mutate) =>
      serial(async () => {
        const all = await load()
        const workspace = structuredClone(all[user] || emptyWorkspace())
        mutate(workspace)
        const next = { ...all, [user]: workspace }
        await persist(next)
        cache = next
        return structuredClone(workspace)
      }),
  }
}
