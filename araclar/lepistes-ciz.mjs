// Sitedeki lepistes çizimlerini üretir: node araclar/lepistes-ciz.mjs
import { writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const f = (n) => n.toFixed(1)
function rastgele(tohum) {
  let s = tohum
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

function yelpaze({ x, y, aci, yayilma, boy, adet, dalga, r }) {
  const uclar = []
  const isinlar = []
  for (let i = 0; i <= adet; i++) {
    const t = (i / adet) * 2 - 1
    const a = ((aci + t * yayilma) * Math.PI) / 180
    const b = boy * (1 - 0.1 * t * t + dalga * Math.sin(i * 0.55) + 0.012 * (r() - 0.5))
    const ex = x + Math.cos(a) * b
    const ey = y + Math.sin(a) * b + 14 * Math.sin(t * 5)
    const ka = ((aci + t * yayilma * 0.62) * Math.PI) / 180
    const kx = x + Math.cos(ka) * b * 0.5
    const ky = y + Math.sin(ka) * b * 0.5
    uclar.push([ex, ey, kx, ky])
    isinlar.push(`M${f(x)} ${f(y + t * 22)}Q${f(kx)} ${f(ky)} ${f(ex)} ${f(ey)}`)
  }
  const ilk = uclar[0]
  const son = uclar[adet]
  let zar = `M${f(x)} ${f(y - 24)}Q${f(ilk[2])} ${f(ilk[3])} ${f(ilk[0])} ${f(ilk[1])}`
  for (let i = 1; i <= adet; i++) zar += `L${f(uclar[i][0])} ${f(uclar[i][1])}`
  zar += `Q${f(son[2])} ${f(son[3])} ${f(x)} ${f(y + 24)}Z`
  return { zar, isinlar: isinlar.join('') }
}

function ciz(o) {
  const r = rastgele(o.tohum)
  const kuyruk = yelpaze({ x: 640, y: 430, aci: 2, dalga: 0.014, adet: 84, r, ...o.kuyruk })
  const govde = o.disi
    ? 'M196 420C250 352 350 326 440 340C530 352 590 392 660 402L660 458C590 474 540 548 440 556C340 560 250 490 196 432Q190 426 196 420Z'
    : 'M196 418C250 364 340 342 430 350C520 358 590 396 660 404L660 456C590 468 520 500 430 508C340 510 250 474 196 430Q190 424 196 418Z'
  let desen = ''
  for (let x = 330; x < 660; x += 13) {
    let d = `M${x} 335`
    for (let y = 350; y < 560; y += 15) d += `Q${f(x + (r() - 0.5) * 34)} ${y - 8} ${f(x + (r() - 0.5) * 15)} ${y}`
    desen += d
  }
  let pul = ''
  for (let i = 0, x = 318; x < 650; x += 13, i++)
    for (let y = 350 + (i % 2) * 7; y < 550; y += 14) pul += `M${x} ${y - 6}q8 6 0 12`
  let benek = ''
  for (let i = 0; i < o.benek; i++) {
    const a = ((2 + (r() * 2 - 1) * o.kuyruk.yayilma * 0.95) * Math.PI) / 180
    const b = o.kuyruk.boy * (0.22 + r() * 0.75)
    const w = 5 + r() * 15
    const px = 640 + Math.cos(a) * b
    const py = 430 + Math.sin(a) * b
    benek += `<ellipse cx="${f(px)}" cy="${f(py)}" rx="${f(w)}" ry="${f(w * 0.42)}" transform="rotate(${f((a * 180) / Math.PI + (r() - 0.5) * 40)} ${f(px)} ${f(py)})"/>`
  }
  const sirt = o.disi
    ? 'M452 344C478 292 520 276 560 292C556 322 548 346 540 366Z'
    : 'M436 354C458 286 540 246 690 262C668 286 700 300 660 316C610 330 570 350 548 372Z'
  let sirtIsin = ''
  for (let i = 0; i < 13; i++) {
    const t = i / 12
    sirtIsin += o.disi
      ? `M${f(456 + t * 80)} ${f(346 + t * 18)}Q${f(484 + t * 60)} ${f(308 + t * 20)} ${f(486 + t * 72)} ${f(284 + t * 34)}`
      : `M${f(442 + t * 100)} ${f(354 + t * 16)}Q${f(500 + t * 80)} ${f(286 + t * 40)} ${f(570 + t * 110)} ${f(260 + t * 52)}`
  }
  const z = o.zemin ?? ['none', 'none', '#04101c']
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900" width="1200" height="900">
<defs>
<radialGradient id="i" cx="${o.ortaX ?? 0.56}" cy=".48" r=".6"><stop offset="0" stop-color="${z[0]}"/><stop offset=".55" stop-color="${z[1]}"/><stop offset="1" stop-color="${z[2]}"/></radialGradient>
<radialGradient id="k" gradientUnits="userSpaceOnUse" cx="640" cy="430" r="${o.kuyruk.boy}">${o.kuyrukRenk.map(([a, c, s = 1]) => `<stop offset="${a}" stop-color="${c}" stop-opacity="${s}"/>`).join('')}</radialGradient>
<linearGradient id="g" x1="0" y1="0" x2="0" y2="1">${o.govdeRenk.map(([a, c]) => `<stop offset="${a}" stop-color="${c}"/>`).join('')}</linearGradient>
<linearGradient id="b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${o.bas}" stop-opacity=".95"/><stop offset=".34" stop-color="${o.bas}" stop-opacity=".25"/><stop offset=".6" stop-color="${o.bas}" stop-opacity="0"/><stop offset="1" stop-color="${o.kuyrukRenk[0][1]}" stop-opacity="1"/></linearGradient>
<radialGradient id="r" gradientUnits="userSpaceOnUse" cx="640" cy="430" r="${o.kuyruk.boy}"><stop offset=".04" stop-color="${o.isin}" stop-opacity="0"/><stop offset=".4" stop-color="${o.isin}"/></radialGradient>
<filter id="u" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="34"/></filter>
<filter id="y" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="h"><feGaussianBlur stdDeviation="1.6"/></filter>
<clipPath id="c"><path d="${govde}"/></clipPath><clipPath id="t"><path d="${kuyruk.zar}"/></clipPath>
</defs>
${o.zemin ? `<rect width="1200" height="900" fill="${z[2]}"/><rect width="1200" height="900" fill="url(#i)"/>` : ''}
<g transform="${o.donustur ?? 'translate(-20 20) rotate(-3 600 450)'}">
<path d="${kuyruk.zar}" fill="url(#k)" filter="url(#u)" opacity="${o.isilti}"/>
<path d="${kuyruk.zar}" fill="url(#k)"/>
<g clip-path="url(#t)"><g fill="${o.benekRenk}" opacity=".62" filter="url(#h)">${benek}</g></g>
<path d="${kuyruk.isinlar}" fill="none" stroke="url(#r)" stroke-width="1.3" opacity=".36"/>
<path d="${kuyruk.zar}" fill="none" stroke="url(#r)" stroke-width="1.6" opacity=".4"/>
<path d="${sirt}" fill="${o.sirt}" opacity="${o.zemin ? 0.78 : 0.96}"/><path d="${sirtIsin}" fill="none" stroke="${o.isin}" stroke-width="1.6" opacity=".5"/>
<path d="M446 498C458 526 486 546 524 552C516 526 504 508 484 492Z" fill="${o.sirt}" opacity="${o.zemin ? 0.5 : 0.85}"/>
<path d="${govde}" fill="url(#g)"/>
<g clip-path="url(#c)">
<path d="${desen}" fill="none" stroke="${o.desen}" stroke-width="5.5" opacity="${o.desenGuc}" stroke-linecap="round"/>
<path d="${pul}" fill="none" stroke="#fff" stroke-width="1" opacity=".2"/>
<path d="${govde}" fill="url(#b)"/>
<path d="M250 392C350 362 480 374 640 416" fill="none" stroke="#fff" stroke-width="13" opacity=".42" filter="url(#y)"/>
<path d="M196 446C320 540 500 530 660 470L660 600L196 600Z" fill="${z[2]}" opacity=".5" filter="url(#y)"/>
<path d="M322 372C346 402 346 448 318 480" fill="none" stroke="#000" stroke-width="3" opacity=".42" filter="url(#h)"/>
<path d="M327 372C351 402 351 448 323 480" fill="none" stroke="#fff" stroke-width="1.4" opacity=".4"/>
</g>
<path d="M350 446C388 440 430 462 448 500C410 506 366 486 350 456Z" fill="${o.isin}" opacity=".24"/>
<path d="M352 450Q400 456 446 498M352 452Q392 468 428 500M352 455Q380 474 404 494" fill="none" stroke="${o.isin}" stroke-width="1.2" opacity=".5"/>
<path d="M198 427Q214 431 226 438" fill="none" stroke="#000" stroke-width="2.4" opacity=".5" stroke-linecap="round"/>
<circle cx="270" cy="409" r="22" fill="#0a0c10"/><circle cx="270" cy="409" r="20" fill="${o.goz}"/><circle cx="270" cy="409" r="12.5" fill="#030405"/><circle cx="264" cy="402" r="4.2" fill="#fff" opacity=".95"/>
</g></svg>`
}

const erkek = {
  tohum: 41, benek: 150, isilti: 0.5,
  kuyruk: { yayilma: 41, boy: 440 },
  kuyrukRenk: [[0, '#1fd0ff'], [0.32, '#1268ff'], [0.62, '#0c3fd6', 0.95], [0.84, '#16c9e8', 0.88], [1, '#c9fbff', 0.6]],
  govdeRenk: [[0, '#173a52'], [0.3, '#5fe3ff'], [0.52, '#1c86e8'], [0.8, '#0f3c8a'], [1, '#0a1a3c']],
  bas: '#8fa7a8', benekRenk: '#03061e', isin: '#d8fbff', sirt: '#1b9df0', desen: '#041033', desenGuc: 0.72, goz: '#e9c46a',
  zemin: ['#0a1c2b', '#03080d', '#000000'],
}
// Bulanıklıklı SVG animasyonda yavaş çizilir; bu yüzden hazır görsele (WebP) çevrilir.
const tarayici = await chromium.launch({ channel: 'chrome' })
const sayfa = await tarayici.newPage()
async function yaz(ad, o) {
  const veri = await sayfa.evaluate(async (svg) => {
    const g = new Image()
    g.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
    await g.decode()
    const t = Object.assign(document.createElement('canvas'), { width: 1800, height: 1350 })
    t.getContext('2d').drawImage(g, 0, 0, 1800, 1350)
    return t.toDataURL('image/webp', 0.9).split(',')[1]
  }, ciz(o))
  writeFileSync(new URL(`../src/varlik/${ad}.webp`, import.meta.url), Buffer.from(veri, 'base64'))
}
await yaz('lepistes-erkek', erkek)
// Açık tema: zemin saydam, parıltı yok; yarı saydam yerler açık zeminde solmasın diye daha dolgun.
await yaz('lepistes-erkek-acik', {
  ...erkek, zemin: undefined, isilti: 0, bas: '#7f9fa6', sirt: '#158fe0',
  kuyrukRenk: [[0, '#12b9f0'], [0.32, '#1268ff'], [0.62, '#0c3fd6'], [0.84, '#12b4da'], [1, '#4fd3ea', 0.95]],
})
await tarayici.close()
