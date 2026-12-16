import test from 'node:test'
import assert from 'node:assert/strict'
import {plans, interpret, groceries, planHash, sharedPlan} from '../client/src/planner.js'
import {getKit, quantities, byId} from '../client/src/menu.js'

const request=text=>interpret(text,{people:2,count:1,stock:{}})
test('local taste model and hard constraints work together',()=>{
  for (const [prompt,expected] of [['Crispy South Indian breakfast','dosa'],['Spicy rice in 30 minutes','pulao'],['light morning snack','poha'],['dum biriyani','biryani'],['creamy dumplings','kofta']]) {
    assert.equal(plans(request(prompt))[0].items[0].id,expected)
  }
  assert.equal(plans(request('Pav Bhaji for two in 20 minutes')).length,0)
  assert.equal(plans(request('3 meals for two under ₹100')).length,0)
  const choices=plans(request('3 meals for two under ₹500'))
  assert.ok(choices.length>1)
  for(const {bill,items} of choices){
    assert.equal(new Set(items.map(k=>k.id)).size,3)
    assert.ok(items.every(k=>k.people===2))
    assert.ok(bill.total<=500)
  }
})
test('pantry is fixed when servings change and validated on both sides',()=>{
  const dish={id:'paneer',people:2,stock:{Paneer:60}}
  assert.equal(getKit(dish).ingredients[0].amount,100)
  assert.equal(getKit({...dish,people:3}).ingredients[0].amount,180)
  for(const stock of [{Butter:-1},{Butter:0},{Butter:.111},{Butter:Infinity},{Butter:'12'},{'Pav rolls':1.5},{foo:4},null,[]]){
    assert.throws(()=>getKit({id:'pav',people:1,stock}))
  }
  assert.throws(()=>getKit({...dish,skip:['Paneer']}))
  assert.deepEqual(request('pav for 1, I have 10 ml butter').unknown,['10 ml butter'])
  assert.equal(plans(request('Pav Bhaji for one, I have 10 g butter'))[0].bill.total,110)
})
test('stock applied once, combined list balances across every alternative',()=>{
  const plansForThree=plans(request('3 meals for two, I have 120 g onion and 1 g salt'))
  assert.ok(plansForThree.length>0)
  for(const {bill:{kits}} of plansForThree){
    const home=groceries(kits,'home'),buy=groceries(kits)
    assert.ok(home.find(i=>i.name==='Onion').amount<=120)
    assert.equal(home.find(i=>i.name==='Salt').amount,1)
    const needed=groceries(kits.map(k=>({ingredients:quantities(byId.get(k.id),k.people)})))
    for(const {name,amount} of needed) {
      const sum=[...home,...buy].filter(i=>i.name===name).reduce((a,i)=>a+i.amount,0)
      assert.equal(Math.round(sum*100),Math.round(amount*100))
    }
  }
})
test('share links are recipe-only and malformed inputs fail closed',()=>{
  const hash=planHash([{id:'pav',people:1,stock:{Butter:10},skip:['Salt'],customer:'PRIVATE',price:1}])
  assert.ok(!atob(hash.slice(9)).includes('PRIVATE'))
  assert.equal(sharedPlan(hash).bill.total,109)
  for(const bad of ['broken',btoa('[["pav",-1]]'),btoa('[]')])assert.ok(sharedPlan('#menu-v1='+bad).error)
  assert.equal(sharedPlan('#kitchen'),null)
})
