// "firebase deploy" kuralları yüklemeden hemen önce bunu çalıştırır.
// Admin e-postasını yerel/admin.json dosyasından okuyup kurallara ekler. İki dosya da depoya girmez.
import { readFileSync, writeFileSync } from 'node:fs'

const YER = '__ANA_ADMIN__'
let eposta
try {
  eposta = JSON.parse(readFileSync('yerel/admin.json', 'utf8')).eposta?.trim().toLowerCase()
} catch {
  // Aşağıdaki denetim anlaşılır bir hata verir.
}
if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(eposta ?? '')) {
  console.error('yerel/admin.json içinde geçerli bir admin e-postası yok. Kurallar yüklenmedi.')
  process.exit(1)
}
const kaynak = readFileSync('firestore.rules', 'utf8')
if (kaynak.split(YER).length !== 2) {
  console.error(`firestore.rules içinde ${YER} tam bir kez geçmeli. Kurallar yüklenmedi.`)
  process.exit(1)
}
writeFileSync('yerel/firestore.rules', kaynak.replace(YER, eposta))
console.log('Kurallar hazırlandı.')
