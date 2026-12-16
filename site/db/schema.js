import {sqliteTable, integer, text, unique} from 'drizzle-orm/sqlite-core'

export const orders = sqliteTable('orders', {
  id: text('id').primaryKey(),
  owner: text('owner').notNull(),
  request: text('request').notNull(),
  created: integer('created').notNull(),
  status: text('status').notNull(),
  mode: text('mode').notNull().default('test'),
  payment: text('payment'),
  updated: integer('updated'),
  details: text('details').notNull()
}, table => [unique('owner_request').on(table.owner, table.request)])

export const settings = sqliteTable('settings', {
  name: text('name').primaryKey(),
  value: text('value').notNull()
})
