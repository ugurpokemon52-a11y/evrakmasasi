// Okul listesini Firestore'daki "okullar" koleksiyonuna yükler.
//
// Kullanım:
//   1) Firebase konsolu > Proje ayarları > Hizmet hesapları > "Yeni özel anahtar oluştur"
//      ile indirilen dosyayı proje köküne service-account.json adıyla koy (git'e eklenmez).
//   2) node scripts/okul-yukle.mjs scripts/okullar.ornek.json
//
// JSON biçimi: [{ "kurumKodu": "...", "ad": "...", "il": "Artvin", "ilce": "Arhavi", "tur": "..." }, ...]
// İl ve ilçe adları uygulamadaki listeyle aynı yazılmalı (ör. "Artvin", "Arhavi").
import { readFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const dosya = process.argv[2];
if (!dosya) { console.error('Kullanım: node scripts/okul-yukle.mjs <okullar.json>'); process.exit(1); }

const hesap = JSON.parse(readFileSync('service-account.json', 'utf8'));
initializeApp({ credential: cert(hesap) });
const db = getFirestore();

const sadelestir = s => s.toLocaleLowerCase('tr-TR')
  .replace(/[çğıöşü]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[c]).replace(/\s+/g, ' ').trim();

const okullar = JSON.parse(readFileSync(dosya, 'utf8'));
let toplam = 0;
for (let i = 0; i < okullar.length; i += 400) {
  const parti = db.batch();
  for (const o of okullar.slice(i, i + 400)) {
    if (!o.ad || !o.il || !o.ilce) { console.warn('Atlandı (eksik alan):', o); continue; }
    const id = String(o.kurumKodu || `${o.il}-${o.ilce}-${o.ad}`).replace(/[\/\s]+/g, '-');
    parti.set(db.collection('okullar').doc(id), { ad: o.ad.trim(), il: o.il, ilce: o.ilce, kurumKodu: o.kurumKodu ?? null, tur: o.tur ?? null, aramaAdi: sadelestir(o.ad) }, { merge: true });
    toplam++;
  }
  await parti.commit();
  console.log(`${Math.min(i + 400, okullar.length)} / ${okullar.length}`);
}
console.log(`Tamamlandı: ${toplam} okul yüklendi.`);
