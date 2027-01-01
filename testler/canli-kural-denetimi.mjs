// Yayındaki Firestore kurallarını dener: girişsiz ve listede olmayan geçici bir hesapla her şey reddedilmeli.
// node testler/canli-kural-denetimi.mjs
// Geçici hesap yalnızca Firebase'de e-posta/şifre girişi açıkken oluşturulabilir; sonunda silinir.
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'

const ayar = readFileSync('src/ayarlar/firebase.ts', 'utf8')
const al = (ad) => ayar.match(new RegExp(`${ad}: '([^']+)'`))[1]
const KOK = `projects/${al('projectId')}/databases/(default)/documents`
const FS = `https://firestore.googleapis.com/v1/${KOK}`
const TABLOLAR = ['turler', 'kartlar', 'gruplar', 'bitkiler', 'gunluk', 'duyurular', 'olaylar', 'ayarlar', 'fotolar', 'yerler', 'onizlemeler', 'buyukler', 'durum', 'izinliler', 'baska-bir-sey']
const KIMLIK = 'kural-denemesi'
const s = (stringValue) => ({ stringValue })

const iste = async (url, { jeton, yontem = 'POST', govde } = {}) => {
  const y = await fetch(url, {
    method: yontem,
    headers: { 'content-type': 'application/json', ...(jeton && { authorization: `Bearer ${jeton}` }) },
    body: govde && JSON.stringify(govde),
    signal: AbortSignal.timeout(20_000),
  })
  const metin = await y.text()
  return { kod: y.status, metin, veri: metin ? JSON.parse(metin) : {} }
}
const hesap = (islem, govde) => iste(`https://identitytoolkit.googleapis.com/v1/accounts:${islem}?key=${al('apiKey')}`, { govde })

function denemeler(eposta) {
  const d = []
  const ekle = (ad, yol, ek) => d.push({ ad, yol: FS + yol, ...ek })
  const sorgu = (collectionId, allDescendants) => ({ govde: { structuredQuery: { from: [{ collectionId, allDescendants }], limit: 1 } } })
  // Kurallar bozuk olsa bile gerçek bir kayıt değişmesin: yalnızca olmayan belge yazılabilir, hiçbir belge silinemez.
  const yaz = (yol, fields) => ({ govde: { writes: [{ update: { name: `${KOK}/${yol}`, fields }, currentDocument: { exists: false } }] } })
  for (const t of TABLOLAR) {
    const id = t === 'durum' ? 'surum' : KIMLIK
    const alanlar = { id: s(id), ad: s('deneme') }
    ekle(`${t}: belge okuma`, `/${t}/${id}`, { yontem: 'GET' })
    ekle(`${t}: listeleme`, `/${t}?pageSize=1`, { yontem: 'GET' })
    ekle(`${t}: sorgulama`, ':runQuery', sorgu(t, false))
    ekle(`${t}: bütün alt koleksiyonlarda sorgulama`, ':runQuery', sorgu(t, true))
    ekle(`${t}: yazma`, ':commit', yaz(`${t}/${id}`, alanlar))
    ekle(`${t}: alt koleksiyona yazma`, ':commit', yaz(`${t}/${id}/alt/x`, alanlar))
    ekle(`${t}: var olanı değiştirme`, `/${t}/${KIMLIK}?currentDocument.exists=true`, { yontem: 'PATCH', govde: { fields: alanlar } })
    ekle(`${t}: silme`, `/${t}/${id}?currentDocument.updateTime=2001-01-01T00:00:00Z`, { yontem: 'DELETE' })
  }
  for (const kim of [eposta, 'baskasi@example.com'])
    for (const rol of ['uye', 'admin']) {
      const zaman = ['uyelik', 'sonGiris'].map((fieldPath) => ({ fieldPath, setToServerValue: 'REQUEST_TIME' }))
      const name = `${KOK}/izinliler/${kim}`
      const temel = { eposta: s(kim), rol: s(rol) }
      const ad = `izinliler: ${kim === eposta ? 'kendini' : 'başkasını'} ${rol} olarak`
      ekle(`${ad} ekleme`, ':commit', { govde: { writes: [{ update: { name, fields: temel }, updateTransforms: [zaman[0]] }] } })
      ekle(`${ad} ekleme (ana admin gibi)`, ':commit', { govde: { writes: [{ update: { name, fields: { ...temel, ana: { booleanValue: true }, ad: s('x') } }, updateTransforms: zaman }] } })
      ekle(`${ad} güncelleme`, `/izinliler/${kim}?updateMask.fieldPaths=rol`, { yontem: 'PATCH', govde: { fields: { rol: s(rol) } } })
    }
  for (const alan of ['uyelik', 'sonGiris'])
    ekle(`izinliler: kendi ${alan} tarihini yazma`, ':commit', { govde: { writes: [{ update: { name: `${KOK}/izinliler/${eposta}`, fields: { ad: s('x') } }, updateMask: { fieldPaths: ['ad'] }, updateTransforms: [{ fieldPath: alan, setToServerValue: 'REQUEST_TIME' }] }] } })
  const liste = (...l) => ({ arrayValue: { values: l.map(s) } })
  for (const [ad, fields] of Object.entries({
    'okunan duyuruları': { okunanDuyurular: liste('x') }, 'görülen sürümü': { gorulenSurum: s('1.0.0') },
    'okundu bilgisiyle rolünü': { okunanDuyurular: liste('x'), rol: s('admin') }, 'okundu bilgisiyle adını': { gorulenSurum: s('1.0.0'), ad: s('x') },
  }))
    for (const kim of [eposta, 'baskasi@example.com']) {
      const maske = Object.keys(fields).map((x) => `updateMask.fieldPaths=${x}`).join('&')
      ekle(`izinliler: ${kim === eposta ? 'kendi' : 'başkasının'} ${ad} yazma`, `/izinliler/${kim}?${maske}`, { yontem: 'PATCH', govde: { fields } })
    }
  ekle('izinliler: kendi kaydını okuma', `/izinliler/${eposta}`, { yontem: 'GET' })
  ekle('koleksiyon adlarını öğrenme', ':listCollectionIds', { govde: {} })
  return d
}

async function dene(kim, jeton, eposta) {
  const sira = denemeler(eposta)
  const toplam = sira.length
  const kalanlar = []
  await Promise.all(Array.from({ length: 12 }, async () => {
    for (let d; (d = sira.shift()); ) {
      const y = await iste(d.yol, { jeton, yontem: d.yontem, govde: d.govde }).catch((h) => ({ kod: 0, metin: h.message }))
      // Yalnızca "yetkin yok" yanıtı geçerlidir; 404 ya da bağlantı hatası reddedilmiş sayılmaz.
      if (y.kod !== 403 || !y.metin.includes('PERMISSION_DENIED')) kalanlar.push(`${d.ad}: ${y.kod} ${y.metin.replace(/\s+/g, ' ').slice(0, 160)}`)
    }
  }))
  console.log(`${kim}: ${toplam - kalanlar.length}/${toplam} deneme reddedildi`)
  kalanlar.forEach((k) => console.log('  REDDEDİLMEDİ ' + k))
  return !kalanlar.length
}

const eposta = `kural-denemesi-${randomBytes(6).toString('hex')}@example.com`
const sifre = randomBytes(18).toString('base64url')
let tamam = await dene('Girişsiz', undefined, eposta)

const acilan = await hesap('signUp', { email: eposta, password: sifre, returnSecureToken: true })
if (acilan.veri.idToken) {
  try {
    tamam = (await dene('Geçici hesap', acilan.veri.idToken, eposta)) && tamam
  } finally {
    const silme = await hesap('delete', { idToken: acilan.veri.idToken })
    const tekrar = await hesap('signInWithPassword', { email: eposta, password: sifre, returnSecureToken: true })
    const silindi = silme.kod === 200 && tekrar.kod === 400
    console.log(silindi ? 'Geçici hesap silindi.' : `GEÇİCİ HESAP SİLİNEMEDİ: ${eposta}`)
    tamam = tamam && silindi
  }
} else {
  const neden = acilan.veri.error?.message
  console.log(`Geçici hesap denemesi yapılmadı: ${neden}`)
  // E-posta/şifre girişi kapatıldıktan sonra bu beklenen durumdur.
  tamam = tamam && /OPERATION_NOT_ALLOWED|ADMIN_ONLY_OPERATION|PASSWORD_LOGIN_DISABLED/.test(neden ?? '')
}
process.exit(tamam ? 0 : 1)
