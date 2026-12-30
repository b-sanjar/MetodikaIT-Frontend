// The last answer of each GET stays on the device, so pages open without the internet and while the server wakes up.
// Copies are removed when the user signs out.

const CACHE = 'mit-data'

/** Whose data it is: a parent and a teacher can use one browser */
export type Owner = 'staff' | 'parent'

const prefix = (owner: Owner) => `${location.origin}/saved/${owner}`

async function open(): Promise<Cache | null> {
  // Not there in private windows and on plain http
  if (!('caches' in window)) return null
  return caches.open(CACHE).catch(() => null)
}

export async function saveCopy(owner: Owner, path: string, json: string): Promise<void> {
  await (await open())?.put(prefix(owner) + path, new Response(json)).catch(() => {})
}

export async function readCopy(owner: Owner, path: string): Promise<string | undefined> {
  const found = await (await open())?.match(prefix(owner) + path)
  return found?.text()
}

export async function clearCopies(owner: Owner): Promise<void> {
  const cache = await open()
  if (!cache) return
  const own = (await cache.keys()).filter((r) => r.url.startsWith(prefix(owner)))
  await Promise.all(own.map((r) => cache.delete(r)))
}
