import {test} from 'node:test'
import assert from 'node:assert/strict'
import {openStore} from '../store.js'
import {menu, getKit, quote, stages, kitFee} from '../client/src/menu.js'
import {existsSync} from 'node:fs'

test('every kit scales its full packing list and price from 1 to 8', () => {
  for (const dish of menu) {
    const {id} = dish
    assert.ok(existsSync('client/public/images/' + id + '.webp'))
    const base = getKit({id, people: 1})
    assert.equal(base.ingredients.length, new Set(base.ingredients.map(i => i.name)).size)
    for (let people = 1; people <= 8; people++) {
      const kit = getKit({id,people})
      kit.ingredients.forEach((item,i) => assert.equal(Math.round(item.amount*100),Math.round(base.ingredients[i].amount*100)*people))
      assert.equal(kit.price, (base.price-kitFee)*people + kitFee)
      const skip = [kit.ingredients.at(-1).name]
      const custom = getKit({id, people, skip})
      assert.equal(custom.price, kit.price-kit.ingredients.at(-1).price)
      assert.ok(!custom.ingredients.find(i => i.name === skip[0]))
    }
  }
})
test('2 and 3 person kadhai paneer packs include scaled masala', () => {
  for (const people of [2,3]) {
    const {ingredients} = getKit({id:'paneer', people})
    assert.equal(ingredients.find(i => i.name === 'Paneer').amount,people*80)
    assert.equal(ingredients.find(i => i.name === 'Kadhai masala').amount,people*4)
  }
})
test('reject invalid packs and calculate delivery per order', () => {
  const kit = {id:'pav',people:2}
  for (const people of [null,0,-1,1.1,9,'2']) assert.throws(() => quote([{...kit,people}]))
  for (const skip of [['Unknown'],['Salt','Salt'],getKit(kit).ingredients.map(i => i.name)]) assert.throws(() => getKit({...kit,skip}))
  assert.throws(() => quote([]))
  assert.throws(() => quote(Array(21).fill(kit)))
  assert.throws(() => quote([{...kit,id:'unknown'}]))
  assert.equal(quote([kit]).delivery,29)
  assert.equal(quote(Array(4).fill(kit)).delivery,0)
})
test('stored orders are private, validated, idempotent and cannot be cancelled after packing', t => {
  const store = openStore(':memory:')
  t.after(() => store.close())
  const cart = [{id:'paneer',people:3,skip:['Salt'],price:1}]
  const customer = {name:'Demo',phone:'9000000000',street:'Sample road',area:'Koramangala'}
  const input = {request:'a'.repeat(32),cart,customer,total:quote(cart).total}
  assert.throws(() => store.place('a',{...input,total:1}))
  assert.throws(() => store.place('a',{...input,customer:{...customer,phone:'333'}}))
  assert.throws(() => store.place('a',{...input,customer:{...customer,area:'Other'}}))
  const order = store.place('a',input)
  assert.equal(order.total,326)
  assert.equal(store.place('a',input).id, order.id)
  assert.equal(store.list('a').length,1)
  assert.deepEqual(store.list('b'),[])
  assert.throws(() => store.cancel('b',order.id))
  assert.equal(store.advance(order.id),stages[1])
  assert.throws(() => store.cancel('a',order.id))
  assert.equal(store.advance(order.id),stages[2])
  assert.equal(store.advance(order.id),stages[3])
  assert.throws(() => store.advance(order.id))
  const other = store.place('b',input)
  store.cancel('b',other.id)
  assert.equal(store.list('b')[0].status,'Cancelled')
  assert.throws(() => store.advance(other.id))
})
test('kitchen access rotates and stale requests cannot skip a stage', t => {
  const store = openStore(':memory:')
  t.after(() => store.close())
  const key = store.newKitchenKey()
  assert.equal(store.isKitchen(key),true)
  assert.equal(store.isKitchen('wrong'),false)
  store.newKitchenKey()
  assert.equal(store.isKitchen(key),false)
  const cart = [{id:'pav',people:1}]
  const customer = {name:'Demo',phone:'9000000000',street:'Sample road',area:'Koramangala'}
  const order = store.place('guest',{cart,customer,total:quote(cart).total,request:'d'.repeat(32)})
  store.advance(order.id, order.status)
  assert.throws(() => store.advance(order.id,order.status))
  assert.equal(store.list()[0].status,stages[1])
})
