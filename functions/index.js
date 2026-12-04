/**
 * EvrakMasası Cloud Functions
 *
 * ogrenciGiris: Öğrencinin 10 haneli kodunu doğrular ve yalnızca kendi kaydına erişebilen
 * bir oturum açması için özel (custom) token üretir. Kod hesap/şifre yerine geçer.
 *
 * Gerekli IAM izni: Varsayılan hizmet hesabına (PROJE_NO-compute@developer.gserviceaccount.com)
 * "Service Account Token Creator" rolü verilmelidir (README › Cloud Functions).
 */
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue, Timestamp } = require('firebase-admin/firestore');
const crypto = require('node:crypto');

initializeApp();
const db = getFirestore();

const DENEME_SINIRI = 10;          // pencere başına hatalı deneme
const PENCERE_MS = 15 * 60 * 1000; // 15 dakika

/** Eylül ve sonrası yeni eğitim yılıdır (Türkiye saati). */
function egitimYili(d = new Date()) {
  const tr = new Date(d.toLocaleString('en-US', { timeZone: 'Europe/Istanbul' }));
  const y = tr.getMonth() >= 8 ? tr.getFullYear() : tr.getFullYear() - 1;
  return `${y}-${y + 1}`;
}

async function denemeKontrol(anahtar) {
  const ref = db.doc(`girisDenemeleri/${anahtar}`);
  const s = await ref.get();
  const v = s.exists ? s.data() : null;
  if (v && Date.now() - v.bas.toMillis() < PENCERE_MS && v.sayi >= DENEME_SINIRI) {
    throw new HttpsError('resource-exhausted', 'Çok fazla hatalı deneme yapıldı. 15 dakika sonra tekrar dene.');
  }
  return { ref, v };
}

async function hataliDenemeKaydet({ ref, v }) {
  if (!v || Date.now() - v.bas.toMillis() >= PENCERE_MS) await ref.set({ sayi: 1, bas: Timestamp.now() });
  else await ref.update({ sayi: FieldValue.increment(1) });
}

exports.ogrenciGiris = onCall({ region: 'europe-west1', maxInstances: 10 }, async req => {
  const kod = String(req.data?.kod ?? '').replace(/\D/g, '');
  if (!/^\d{10}$/.test(kod)) throw new HttpsError('invalid-argument', 'Kod 10 haneli olmalı.');

  const ip = req.rawRequest?.ip || req.rawRequest?.headers?.['x-forwarded-for'] || 'bilinmiyor';
  const anahtar = crypto.createHash('sha256').update(String(ip)).digest('hex').slice(0, 32);
  const deneme = await denemeKontrol(anahtar);

  const ks = await db.doc(`ogrenciKodlari/${kod}`).get();
  if (!ks.exists) { await hataliDenemeKaydet(deneme); throw new HttpsError('not-found', 'Kod geçersiz.'); }
  const k = ks.data();
  if (k.egitimYili !== egitimYili()) throw new HttpsError('failed-precondition', 'Bu kodun süresi dolmuş. Öğretmeninden yeni kod iste.');

  const os = await db.doc(`users/${k.ogretmenUid}/stajOgrencileri/${k.ogrenciId}`).get();
  if (!os.exists || os.data().kod !== kod) { await hataliDenemeKaydet(deneme); throw new HttpsError('not-found', 'Kod geçersiz.'); }

  const uid = `ogr-${crypto.createHash('sha256').update(`${k.ogretmenUid}/${k.ogrenciId}`).digest('hex').slice(0, 24)}`;
  const token = await getAuth().createCustomToken(uid, { rol: 'ogrenci', ogretmenUid: k.ogretmenUid, ogrenciId: k.ogrenciId, egitimYili: k.egitimYili });
  return { token };
});
