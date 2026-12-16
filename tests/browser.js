import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, unlinkSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openStore } from '../store.js'

const dir = mkdtempSync(join(tmpdir(),'tadka-checkout-'))
const db = join(dir,'test.sqlite')
const store = openStore(db)
const key = store.newKitchenKey()

const port = '5199'
const server = spawn(process.execPath,['server.js'],{env:{...process.env,PORT:port,TADKA_DB:db,HOST:'127.0.0.1'},stdio:['ignore','pipe','inherit']})
let browser
try {
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(() => {throw Error('Server failed to start')})])
  browser = await chromium.launch()
  for (const width of [390, 1440]) {
    const page = await browser.newPage({viewport:{width,height:850},hasTouch:width<600})
    page.setDefaultTimeout(4000)
    const errors = []
    page.on('pageerror',err => errors.push(err))
    await page.goto('http://127.0.0.1:' + port)
    const button = (name,root=page) => root.getByRole('button',{name,exact:typeof name === 'string'})
    const dialog = page.getByRole('dialog')
    const click = (name,root) => button(name,root).click()
    const see = async (value,root=dialog) => root.getByText(value,{exact:true}).first().waitFor()
    const snap = name => page.screenshot({path:'/tmp/tadka-'+name+width+'.png'})
    await click('Save Kadhai Paneer')
    await click('Saved kits')
    assert.equal(await page.locator('article').count(),1)
    await click('Saved kits')
    await click('Breakfast')
    assert.equal(await page.locator('article').count(),2)
    await click('All kits')
    await click('Filters')
    await click('Mild')
    await click('Apply filters')
    assert.equal(await page.locator('article').count(),2)
    await click('Clear all')
    await page.getByRole('searchbox').fill('kadai')
    assert.equal(await page.locator('article').count(),1)
    await click('Clear search')
    await click('Add Kadhai Paneer')
    await see('160 g')
    await click('More people',dialog)
    await see('240 g')
    await see('12 g')
    await dialog.getByRole('checkbox',{name:/Salt/}).click()
    await click('Recipe',dialog)
    await see('From your kitchen — Salt')
    await click(/Add to cart/,dialog)
    await see('₹326')
    await click('Edit ingredients')
    assert.equal(await dialog.getByRole('checkbox',{name:/Salt/}).isChecked(),false)
    await click(/Update kit/)
    await snap('cart')
    await click('Add another kit')
    await click('Add Pav Bhaji')
    await click(/Add to cart/)
    await click('Remove Pav Bhaji')
    await page.reload()
    await click('Cart, 1 kits')
    await click(/Checkout/)
    await dialog.getByLabel('Full name').fill('Sample Order')
    await dialog.getByLabel('Mobile number').fill('9000000000')
    await dialog.getByLabel('Flat, building and street').fill('Sample street')
    await dialog.locator('select').selectOption('Indiranagar')
    await snap('checkout')
    await click(/Place demo order/)
    await see('Your kit order is in!')
    await snap('confirmed')
    await click('Close')
    await page.reload()
    await click('Your orders')
    await click(/Kadhai Paneer/,dialog)
    await click(/View cooking steps/,dialog)
    await see('From your kitchen — Salt')
    await click('Go back')
    if (width === 390) {
      await click('Cancel order')
      await click('Confirm cancellation')
      await see('Cancelled')
    } else {
      const kitchen = await browser.newPage()
      kitchen.setDefaultTimeout(4500)
      const origin = 'http://127.0.0.1:' + port
      assert.equal((await kitchen.request.get(origin + '/api/kitchen')).status(),403)
      await kitchen.goto(origin + '/#kitchen/' + key)
      await see('Leave out — Salt', kitchen)
      await see('240 g',kitchen)
      await see('12 g',kitchen)
      assert.equal(await kitchen.locator('.pack-line').count(),12)
      await kitchen.screenshot({path:'/tmp/tadka-kitchen.png'})
      for (const action of ['Start packing','Mark out for delivery','Mark delivered']) await click(action,kitchen)
      await see('No active orders',kitchen)
      await click('Past orders',kitchen)
      await see('Delivered',kitchen)
      await dialog.locator('.success h2').filter({hasText:'Delivered'}).waitFor({timeout:8000})
      await kitchen.close()
    }
    const other = await browser.newPage()
    await other.goto('http://127.0.0.1:' + port + '/api/orders')
    assert.deepEqual(JSON.parse(await other.locator('body').innerText()),[])
    await other.close()
    assert.deepEqual(errors,[])
    await page.close()
    console.log('Passed checkout, recipe, saved kits, filtering, history, cancellation and privacy at',width)
  }
} finally {
  await browser?.close()
  if (server.exitCode === null) {
    server.kill()
    await once(server,'exit')
  }
  store.close()
  unlinkSync(db)
  rmdirSync(dir)
}
