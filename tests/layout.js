import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  page.on('pageerror', error => {throw error})
  await page.goto('http://127.0.0.1:5173/',{waitUntil:'networkidle'})
  for (const width of [1440, 1024, 768, 390, 360, 320]) {
    await page.setViewportSize({width,height: width>900?990:844})
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({path:'/tmp/tadka'+width+'.png'})
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    console.log(width,'overflow',overflow)
    assert.equal(overflow,0)
  }
  await page.setViewportSize({width:390,height:844})
  await page.getByText('Kadhai Paneer',{exact:true}).first().click({timeout:5000})
  await page.screenshot({path:'/tmp/tadka-dish.png'})
} finally {await browser.close()}
