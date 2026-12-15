import {chromium} from 'playwright'
import {readFileSync, writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import path from 'node:path'

const logo = readFileSync('../client/public/tadka.svg','utf8').replaceAll('#f45820','currentColor')
const demo = 'https://tadka-meal-kits-9d28.sprightlymango64.chatgpt.site/'
const ads = [
  {
    id:'kadhai-paneer', one:'Tiny kitchen.', two:'Big flavour.', width:885, width2:805,
    title:'Kadhai Paneer for 1–8',
    description:'Choose your servings. Get just enough<br>of every ingredient, masalas included.',
    ink:'#321907', accent:'#ec4611', cream:'#fff7df', base:'#fff6de', foot:'#ff551d', lower:'#281604',
    mark:'#f64a12', photoY:-36
  },{
    id:'pav-bhaji',one:'Hum do.',two:'Pav chaar.',width:606,width2:780,
    title:'Pav Bhaji for two',
    description:'Four pav, fresh veggies, butter and<br>masala, all measured for two.',
    ink:'#fff7df', accent:'#ffdb5a', cream:'#fff7df', base:'#e60203', foot:'#ffdf65', lower:'#510f05',
    mark:'#ffdb5a', photoY:-16
  },{
    id:'veg-biryani',one:'Biryani for one?',two:'Bilkul.',width:928,width2:493,
    title:'Veg Biryani for one',
    description:'90 g of basmati, 3 g of biryani masala<br>and just the veggies you need.',
    ink:'#fff7df', accent:'#ffd052', cream:'#fff7df', base:'#012b19', foot:'#fff5d9', lower:'#003623',
    mark:'#ffcc52', photoY:-20
  }
]
const css=readFileSync('design.css','utf8')
const sparkle='<svg class="spark" viewBox="0 0 60 72"><path fill="currentColor" d="M30 0C32 24 39 32 60 36C39 39 33 46 30 72C27 47 21 39 0 36C21 32 27 24 30 0Z"/></svg>'
const heart='<svg class="heart" viewBox="0 0 171 138"><path fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" d="M81 124C65 102 4 69 10 35C14 6 57 4 74 48C93 -8 160 -8 159 33C158 70 91 97 79 126"/></svg>'
const rays='<svg class="rays" viewBox="0 0 102 107"><path d="M6 62Q18 31 38 5Q45 -1 47 9Q32 35 6 62M23 73Q55 38 88 30Q97 30 94 40Q63 54 23 73M37 90Q67 82 96 90Q106 94 98 102Q60 94 37 90" fill="currentColor"/></svg>'
const underline='<svg class="underline" viewBox="0 0 410 37" preserveAspectRatio="none"><path fill="currentColor" d="M4 32Q99 4 248 3Q350 1 405 14C411 16 409 21 401 20Q202 7 8 36Q-2 37 4 32"/></svg>'
const art=(a,i,format='poster')=>`<article class="ad ${a.id} ${format}" style="--base:${a.base};--ink:${a.ink};--cream:${a.cream};--accent:${a.accent};--mark:${a.mark};--foot:${a.foot};--lower:${a.lower};--y:${a.photoY}px">
   <img class="photo" src="assets/${a.id}.png"/>
   <header><div class="logo">${logo}Tadka</div><div class="kind"><i></i>Indian meal kits</div></header>
   <main>
    <div class="one"><span data-w="${a.width}">${a.one}</span></div>
    <div class="two"><span data-w="${a.width2}">${a.two}</span></div>
    ${i===0?rays+underline:i===1?heart+sparkle+sparkle:underline+sparkle+sparkle+rays}
   </main>
   <footer>
    <div class="copy"><h2>${a.title}</h2><p>${a.description}</p></div>
    <a class="scan" href="${demo}"><img alt="Tadka demo QR code" src="../tadka-phone.png"/><strong>Scan to try the demo</strong></a>
   </footer>
</article>`
const output=(format)=>`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Tadka • Indian Meal Kits</title><style>${css}</style></head><body>${ads.map((a,i)=>art(a,i,format)).join('')}</body></html>`
const browser=await chromium.launch()
try {
 const page=await browser.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1})
 for (const format of ['poster','story']) {
  const buildFile='.render.html'
  writeFileSync(buildFile,output(format))
  await page.goto(pathToFileURL(path.resolve(buildFile)).href)
  await page.evaluate(async()=>{
    await document.fonts.ready
    await Promise.all(Array.from(document.images).map(im=>im.decode()))
    for (const el of document.querySelectorAll('[data-w]')) {
      el.style.fontSize=(parseFloat(getComputedStyle(el).fontSize)*Number(el.dataset.w)/el.offsetWidth)+'px'
    }
  })
  for (let i=0;i<ads.length;i++) {
    const dest=(format==='story'?'stories':'posters')+'/'+ads[i].id+'.png'
    await page.locator('.ad').nth(i).screenshot({path:dest})
  }
  if (format==='poster') await page.pdf({path:'Tadka-posters.pdf',preferCSSPageSize:true,printBackground:true,tagged:true})
 }
 const board=await browser.newPage({viewport:{width:1450,height:644}})
 for(const [type,h] of [['posters',644],['stories',884]]){
   const gallery=ads.map(a=>'<img style="height:'+(h-64)+'px;width:464px;" src="'+pathToFileURL(path.resolve(type+'/'+a.id+'.png')).href+'">').join('')
   writeFileSync('.render.html','<body style="background:#ebe7df;display:flex;gap:17px;align-items:center;justify-content:center;margin:0;height:100%">'+gallery+'</body>')
   await board.goto(pathToFileURL(path.resolve('.render.html')).href)
   await board.setViewportSize({width:1490,height:h})
   await board.screenshot({path:type+'-preview.png'})
 }
} finally {await browser.close()}
