// The same browser needs to open the storefront and kitchen in separate tabs.
// Send this random guest key only to our own API, never in a URL.
let memoryKey
function guestKey() {
  const name = 'tadka-guest-v1'
  try {
    const previous = localStorage.getItem(name)
    if (/^[a-f0-9]{64}$/.test(previous)) return previous
    const key = makeKey()
    localStorage.setItem(name, key)
    return key
  } catch {
    return memoryKey ??= makeKey()
  }
}
function makeKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2,'0')).join('')
}

export function apiFetch(path, payload) {
  return fetch('/api/' + path, {
    method:payload ? 'POST' : 'GET',
    headers:{'Content-Type':'application/json','X-Tadka-Guest':guestKey()},
    body:payload ? JSON.stringify(payload) : undefined,
    mode:'same-origin', redirect:'error', cache:'no-store'
  })
}
