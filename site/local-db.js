// Local preview and tests only. The deployed worker uses the managed D1 binding.
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'

export function localDB() {
  const db=new DatabaseSync(':memory:')
  for(const file of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort()) db.exec(readFileSync('drizzle/'+file,'utf8'))
  return {
    prepare(sql) {
      const statement=db.prepare(sql)
      return {bind(...args) {return {
        all:()=>({results:statement.all(...args)}),
        run:()=>({meta:statement.run(...args)}),
        select:sql.startsWith('SELECT')
      }}}
    },
    batch:queries=>queries.map(query=>query.select?query.all():query.run())
  }
}
