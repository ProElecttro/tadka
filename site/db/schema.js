import {sqliteTable, integer, text, unique} from 'drizzle-orm/sqlite-core'

export const orders = sqliteTable('orders', {
  id: text('id').primaryKey(),
  owner: text('owner').notNull(),
  request: text('request').notNull(),
  created: integer('created').notNull(),
  status: text('status').notNull(),
  details: text('details').notNull()
}, table => [unique('owner_request').on(table.owner, table.request)])
