// Müfredat derslerini Firestore'daki "mufredat" koleksiyonuna yükler.
//   node scripts/mufredat-yukle.mjs [dosya.json]
// Dosya verilmezse uygulamadaki örnek müfredat (src/modules/plans/data/ornekMufredat.json) yüklenir.
// Biçim: [{ id, ad, kademe, sinif, alan, haftalikSaatler:[2,3], uniteler:[{ ad, konular:[{ ad, saat, kazanimlar:[{ kod?, metin }] }] }], yontem?, arac?, degerlendirme? }]
// "saat", konunun haftalikSaatler[0] değerine göre toplam ders saatidir.
import { readFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const dosya = process.argv[2] ?? 'src/modules/plans/data/ornekMufredat.json';
initializeApp({ credential: cert(JSON.parse(readFileSync('service-account.json', 'utf8'))) });
const db = getFirestore();
const dersler = JSON.parse(readFileSync(dosya, 'utf8'));
for (const d of dersler) {
  if (!d.id || !d.ad || !d.kademe || d.sinif === undefined || !Array.isArray(d.uniteler)) { console.warn('Atlandı (eksik alan):', d.id ?? d.ad); continue; }
  const { id, ...veri } = d;
  await db.collection('mufredat').doc(id).set(veri);
  const saat = d.uniteler.flatMap(u => u.konular).reduce((a, k) => a + (k.saat || 0), 0);
  console.log(`✓ ${d.sinif}. sınıf ${d.ad} — ${d.uniteler.length} ünite, ${saat} saat`);
}
console.log('Tamamlandı.');
