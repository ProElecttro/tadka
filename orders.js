import { openStore } from './store.js'
const store = openStore()
const [, , command, id] = process.argv
try {
  if (!command) {
    console.table(store.list().map(({id, created, total, status, customer}) =>
      ({id, time: new Date(created).toLocaleString(), area: customer.area, total, status})))
  } else if (command === 'kitchen') {
    console.log('Private kitchen link (replaces the previous link)')
    console.log('http://localhost:' + (process.env.PORT || 5173) + '/#kitchen/' + store.newKitchenKey())
  } else if (command === 'show') {
    const order = store.list().find(order => order.id === id)
    if (!order) throw Error('Unknown order.')
    console.log(JSON.stringify(order, null, 2))
  } else if (command === 'advance') {
    console.log(id, store.advance(id))
  } else throw Error('Use npm run orders [-- show ID | -- advance ID]')
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally { store.close() }
