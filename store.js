import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { randomBytes, createHash } from 'node:crypto'
import { areas, quote, stages } from './client/src/menu.js'

export function openStore(filename = process.env.TADKA_DB || 'data/orders.sqlite') {
  if (filename.startsWith('data/')) mkdirSync('data', {recursive: true, mode: 0o700})
  const db = new DatabaseSync(filename)
  db.exec(`PRAGMA busy_timeout=3000;
  CREATE TABLE IF NOT EXISTS kitchen (id INTEGER PRIMARY KEY, digest TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY, owner TEXT NOT NULL, request TEXT NOT NULL,
    created INTEGER NOT NULL, status TEXT NOT NULL, details TEXT NOT NULL,
    UNIQUE(owner, request)
  )`)
  const unpack = row => ({id: row.id, created: row.created, status: row.status, ...JSON.parse(row.details)})
  function list(owner) {
    const rows = owner ? db.prepare('SELECT * FROM orders WHERE owner=? ORDER BY created DESC').all(owner)
      : db.prepare('SELECT * FROM orders ORDER BY created DESC').all()
    return rows.map(unpack)
  }
  function place(owner, body) {
    const {request, customer, cart, total} = body
    if (typeof request !== 'string' || !/^[a-f0-9-]{32,40}$/.test(request)) throw Error('Invalid order key.')
    const prev = db.prepare('SELECT * FROM orders WHERE owner=? AND request=?').get(owner, request)
    if (prev) return unpack(prev)
    const field = (key, min, max) => {
      const val = customer?.[key]
      if (typeof val !== 'string' || val.trim().length < min || val.trim().length > max || /[\u0000-\u001f]/.test(val)) {
        throw Error('Check your ' + key + '.')
      }
      return val.trim()
    }
    const area = field('area', 2, 40)
    const phone = field('phone', 10, 10)
    if (!Object.hasOwn(areas, area) || !/^[6-9]\d{9}$/.test(phone)) throw Error('Check your area or mobile number.')
    const address = {name: field('name', 2, 70), phone, street: field('street', 6, 180), area, pin: areas[area]}
    const bill = quote(cart)
    if (total !== bill.total) throw Error('Your total changed. Refresh and check your cart.')
    const id = randomBytes(6).toString('hex').toUpperCase()
    const created = Date.now()
    const details = JSON.stringify({...bill, customer: address})
    db.prepare('INSERT INTO orders VALUES (?, ?, ?, ?, ?, ?)').run(id, owner, request, created, stages[0], details)
    return {id, created, status: stages[0], ...JSON.parse(details)}
  }
  function cancel(owner, id) {
    const result = db.prepare('UPDATE orders SET status=? WHERE owner=? AND id=? AND status=?').run('Cancelled', owner, id, stages[0])
    if (!result.changes) throw Error('Order unavailable or already being packed.')
  }
  function newKitchenKey() {
    const key = randomBytes(32).toString('hex')
    db.prepare('INSERT OR REPLACE INTO kitchen VALUES (1, ?)').run(createHash('sha256').update(key).digest('hex'))
    return key
  }
  function isKitchen(key) {
    if (!key || !/^[a-f0-9]{64}$/.test(key)) return false
    return Boolean(db.prepare('SELECT 1 FROM kitchen WHERE id=1 AND digest=?').get(createHash('sha256').update(key).digest('hex')))
  }
  function advance(id, expected) {
    const row = db.prepare('SELECT * FROM orders WHERE id=?').get(id)
    const index = stages.indexOf(row?.status)
    if (index < 0 || index === stages.length - 1) throw Error('No active order with this ID.')
    if (expected !== undefined && row.status !== expected) throw Error('Order already updated. Refresh to continue.')
    const status = stages[index + 1]
    if (!db.prepare('UPDATE orders SET status=? WHERE id=? AND status=?').run(status, id, row.status).changes) {
      throw Error('Status changed. Check the order again.')
    }
    return status
  }
  return {list, place, cancel, advance, newKitchenKey, isKitchen, close: () => db.close()}
}
