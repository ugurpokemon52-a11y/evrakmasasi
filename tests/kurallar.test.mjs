/**
 * Firestore ve Storage güvenlik kuralı testleri.
 * Çalıştırma: npm run test:kurallar   (Firebase emülatörlerini başlatır, testleri koşar, kapatır)
 * Gerekenler: Java 11+ ve firebase-tools (npx ile otomatik iner).
 */
import { after, before, beforeEach, describe, test } from 'node:test';
import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, getDocs, collection, increment, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { getBytes, ref, uploadBytes } from 'firebase/storage';

let env;
const OGRETMEN = 'ogretmen1', BASKA = 'ogretmen2';
const OGRENCI = { rol: 'ogrenci', ogretmenUid: OGRETMEN, ogrenciId: 'ogr1', egitimYili: '2026-2027' };

const ogretmen = (uid = OGRETMEN) => env.authenticatedContext(uid, { email: `${uid}@ornek.com` });
const ogrenci = (ek = {}) => env.authenticatedContext('ogr-abc', { ...OGRENCI, ...ek });
const yonetici = () => env.authenticatedContext('yonetici', { admin: true });
const misafir = () => env.unauthenticatedContext();

const profil = uid => ({
  uid, eposta: `${uid}@ornek.com`, rol: 'ogretmen', adSoyad: 'Ayşe Yılmaz', brans: 'Matematik', kademe: 'lise', il: 'Artvin', ilce: 'Arhavi',
  okulId: null, okulAdi: 'Arhavi Anadolu Lisesi', mudurAdi: 'Ali Veli', profilTamam: true, olusturma: serverTimestamp(), guncelleme: serverTimestamp()
});
const bildirim = (ek = {}) => ({
  ogrenciId: 'ogr1', tur: 'devamsizlik', tarih: '2026-12-10', neden: 'raporlu', aciklama: 'Hastaydım', dosyaYolu: null, dosyaAdi: null, tutar: '',
  durum: 'bekliyor', ogretmenNotu: '', olusturma: serverTimestamp(), ...ek
});

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-evrakmasasi',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
    storage: { rules: readFileSync('storage.rules', 'utf8') }
  });
});
after(async () => { await env?.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async c => {
    const db = c.firestore();
    await setDoc(doc(db, 'users', BASKA), { ...profil(BASKA), olusturma: null, guncelleme: null });
    await setDoc(doc(db, `users/${OGRETMEN}/stajOgrencileri/ogr1`), { ad: 'Elif', kod: '1234567890' });
    await setDoc(doc(db, `users/${OGRETMEN}/stajOgrencileri/ogr2`), { ad: 'Zeynep', kod: '2234567890' });
    await setDoc(doc(db, `users/${OGRETMEN}/stajDevam/2026-12`), { kayitlar: {} });
    await setDoc(doc(db, 'arsiv/b1'), { ad: 'Dilekçe', indirme: 3 });
    await setDoc(doc(db, 'okullar/o1'), { ad: 'Arhavi Anadolu Lisesi', il: 'Artvin', ilce: 'Arhavi' });
    await setDoc(doc(db, 'ogrenciKodlari/1234567890'), { ogretmenUid: OGRETMEN, ogrenciId: 'ogr1', egitimYili: '2026-2027' });
  });
});

describe('Kullanıcı profili', () => {
  test('öğretmen kendi profilini oluşturur', () => assertSucceeds(setDoc(doc(ogretmen().firestore(), 'users', OGRETMEN), profil(OGRETMEN))));
  test('kayıtta kendine admin rolü veremez', () => assertFails(setDoc(doc(ogretmen().firestore(), 'users', OGRETMEN), { ...profil(OGRETMEN), rol: 'admin' })));
  test('başkasının profilini okuyamaz', () => assertFails(getDoc(doc(ogretmen().firestore(), 'users', BASKA))));
  test('profilinde rol alanını değiştiremez', async () => {
    await assertSucceeds(setDoc(doc(ogretmen().firestore(), 'users', OGRETMEN), profil(OGRETMEN)));
    await assertFails(updateDoc(doc(ogretmen().firestore(), 'users', OGRETMEN), { rol: 'admin' }));
  });
  test('profil alanlarını günceller', async () => {
    await assertSucceeds(setDoc(doc(ogretmen().firestore(), 'users', OGRETMEN), profil(OGRETMEN)));
    await assertSucceeds(updateDoc(doc(ogretmen().firestore(), 'users', OGRETMEN), { mudurAdi: 'Yeni Müdür', guncelleme: serverTimestamp() }));
  });
  test('öğrenci token\'ıyla öğretmen profili açılamaz', () => assertFails(setDoc(doc(env.authenticatedContext(OGRETMEN, { rol: 'ogrenci' }).firestore(), 'users', OGRETMEN), profil(OGRETMEN))));
  test('admin kullanıcı listesini okur', () => assertSucceeds(getDocs(collection(yonetici().firestore(), 'users'))));
});

describe('Öğretmen verileri', () => {
  test('kendi planını yazar ve okur', async () => {
    const db = ogretmen().firestore();
    await assertSucceeds(setDoc(doc(db, `users/${OGRETMEN}/planlar/p1`), { dersAdi: 'Matematik' }));
    await assertSucceeds(getDoc(doc(db, `users/${OGRETMEN}/planlar/p1`)));
  });
  test('başka öğretmenin planını okuyamaz', () => assertFails(getDoc(doc(ogretmen(BASKA).firestore(), `users/${OGRETMEN}/planlar/p1`))));
  test('tanımsız alt koleksiyona yazamaz', () => assertFails(setDoc(doc(ogretmen().firestore(), `users/${OGRETMEN}/rastgele/x`), { a: 1 })));
});

describe('Öğrenci paneli', () => {
  test('kendi kaydını okur', () => assertSucceeds(getDoc(doc(ogrenci().firestore(), `users/${OGRETMEN}/stajOgrencileri/ogr1`))));
  test('başka öğrencinin kaydını okuyamaz', () => assertFails(getDoc(doc(ogrenci().firestore(), `users/${OGRETMEN}/stajOgrencileri/ogr2`))));
  test('devam çizelgesini okuyamaz', () => assertFails(getDoc(doc(ogrenci().firestore(), `users/${OGRETMEN}/stajDevam/2026-12`))));
  test('öğretmenin planlarını okuyamaz', () => assertFails(getDoc(doc(ogrenci().firestore(), `users/${OGRETMEN}/planlar/p1`))));
  test('bekliyor durumunda bildirim gönderir', () => assertSucceeds(setDoc(doc(ogrenci().firestore(), `users/${OGRETMEN}/stajBildirimleri/b1`), bildirim())));
  test('onaylanmış bildirim oluşturamaz', () => assertFails(setDoc(doc(ogrenci().firestore(), `users/${OGRETMEN}/stajBildirimleri/b2`), bildirim({ durum: 'onaylandi' }))));
  test('başka öğrenci adına bildirim gönderemez', () => assertFails(setDoc(doc(ogrenci().firestore(), `users/${OGRETMEN}/stajBildirimleri/b3`), bildirim({ ogrenciId: 'ogr2' }))));
  test('başka klasördeki dosyayı ek gösteremez', () => assertFails(setDoc(doc(ogrenci().firestore(), `users/${OGRETMEN}/stajBildirimleri/b4`), bildirim({ dosyaYolu: `kullanicilar/${OGRETMEN}/dosyalar/gizli.pdf` }))));
  test('kendi bildirimini güncelleyemez', async () => {
    await assertSucceeds(setDoc(doc(ogrenci().firestore(), `users/${OGRETMEN}/stajBildirimleri/b5`), bildirim()));
    await assertFails(updateDoc(doc(ogrenci().firestore(), `users/${OGRETMEN}/stajBildirimleri/b5`), { durum: 'onaylandi' }));
  });
  test('giriş kodlarını kimse okuyamaz', async () => {
    await assertFails(getDoc(doc(ogrenci().firestore(), 'ogrenciKodlari/1234567890')));
    await assertFails(getDoc(doc(ogretmen().firestore(), 'ogrenciKodlari/1234567890')));
  });
  test('öğretmen kendi adına kod oluşturur, başkası adına oluşturamaz', async () => {
    const db = ogretmen().firestore();
    await assertSucceeds(setDoc(doc(db, 'ogrenciKodlari/5555555555'), { ogretmenUid: OGRETMEN, ogrenciId: 'ogr2', egitimYili: '2026-2027', olusturma: serverTimestamp() }));
    await assertFails(setDoc(doc(db, 'ogrenciKodlari/6666666666'), { ogretmenUid: BASKA, ogrenciId: 'ogr2', egitimYili: '2026-2027', olusturma: serverTimestamp() }));
  });
  test('başka öğretmenin kodunun üzerine yazamaz', () => assertFails(setDoc(doc(ogretmen(BASKA).firestore(), 'ogrenciKodlari/1234567890'), { ogretmenUid: BASKA, ogrenciId: 'x', egitimYili: '2026-2027', olusturma: serverTimestamp() })));
});

describe('Ortak içerik', () => {
  test('misafir müfredatı okur, yazamaz', async () => {
    await assertSucceeds(getDoc(doc(misafir().firestore(), 'mufredat/d1')));
    await assertFails(setDoc(doc(ogretmen().firestore(), 'mufredat/d1'), { ad: 'X' }));
  });
  test('admin müfredat ve sınav görevi yazar', async () => {
    await assertSucceeds(setDoc(doc(yonetici().firestore(), 'mufredat/d1'), { ad: 'X' }));
    await assertSucceeds(setDoc(doc(yonetici().firestore(), 'sinavGorevleri/g1'), { ad: 'e-YDS' }));
  });
  test('arşiv sayacı yalnızca 1 artar', async () => {
    await assertSucceeds(updateDoc(doc(ogretmen().firestore(), 'arsiv/b1'), { indirme: increment(1) }));
    await assertFails(updateDoc(doc(ogretmen().firestore(), 'arsiv/b1'), { indirme: 100 }));
    await assertFails(updateDoc(doc(ogretmen().firestore(), 'arsiv/b1'), { ad: 'Değişti' }));
  });
  test('öğretmen okul değerlendirmesi yazar; geçersiz puan ve başkası adına reddedilir', async () => {
    const db = ogretmen().firestore();
    const d = { puan: 4, yorum: 'İyi', anonim: false, adSoyad: 'Ayşe', brans: 'Matematik', tarih: serverTimestamp() };
    await assertSucceeds(setDoc(doc(db, `okullar/o1/degerlendirmeler/${OGRETMEN}`), d));
    await assertFails(setDoc(doc(db, `okullar/o1/degerlendirmeler/${OGRETMEN}`), { ...d, puan: 6 }));
    await assertFails(setDoc(doc(db, `okullar/o1/degerlendirmeler/${BASKA}`), d));
    await assertFails(setDoc(doc(db, `okullar/o1/degerlendirmeler/${OGRETMEN}`), { ...d, anonim: true }));
  });
  test('öğrenci okul değerlendirmesi yazamaz', () => assertFails(setDoc(doc(ogrenci().firestore(), 'okullar/o1/degerlendirmeler/ogr-abc'), { puan: 5, yorum: '', anonim: true, adSoyad: '', brans: '', tarih: serverTimestamp() })));
  test('şikâyet: öğretmen oluşturur, okuyamaz; admin okur', async () => {
    const s = { hedefYol: 'okullar/o1/sorular/s1', ozet: 'x', neden: 'Hakaret veya kaba dil', aciklama: '', sikayetEden: OGRETMEN, durum: 'bekliyor', olusturma: serverTimestamp() };
    await assertSucceeds(setDoc(doc(ogretmen().firestore(), 'sikayetler/s1'), s));
    await assertFails(getDoc(doc(ogretmen().firestore(), 'sikayetler/s1')));
    await assertSucceeds(getDoc(doc(yonetici().firestore(), 'sikayetler/s1')));
  });
  test('okulu yalnızca admin düzenler', async () => {
    await assertFails(setDoc(doc(ogretmen().firestore(), 'okullar/o1'), { ad: 'X' }));
    await assertSucceeds(deleteDoc(doc(yonetici().firestore(), 'okullar/o1')));
  });
});

describe('Storage', () => {
  const pdf = new Uint8Array([37, 80, 68, 70]);
  test('öğrenci kendi dekont klasörüne PDF yükler', () => assertSucceeds(uploadBytes(ref(ogrenci().storage(), `kullanicilar/${OGRETMEN}/dekontlar/ogr1/2026-12.pdf`), pdf, { contentType: 'application/pdf' })));
  test('öğrenci başka öğrencinin klasörüne yükleyemez', () => assertFails(uploadBytes(ref(ogrenci().storage(), `kullanicilar/${OGRETMEN}/dekontlar/ogr2/2026-12.pdf`), pdf, { contentType: 'application/pdf' })));
  test('öğrenci PDF/görsel dışı dosya yükleyemez', () => assertFails(uploadBytes(ref(ogrenci().storage(), `kullanicilar/${OGRETMEN}/dekontlar/ogr1/x.exe`), pdf, { contentType: 'application/octet-stream' })));
  test('öğrenci öğretmenin diğer dosyalarını okuyamaz', () => assertFails(getBytes(ref(ogrenci().storage(), `kullanicilar/${OGRETMEN}/dosyalar/plan.docx`))));
  test('öğretmen kendi klasörüne yükler, başkasınınkine yükleyemez', async () => {
    await assertSucceeds(uploadBytes(ref(ogretmen().storage(), `kullanicilar/${OGRETMEN}/dosyalar/a.pdf`), pdf, { contentType: 'application/pdf' }));
    await assertFails(uploadBytes(ref(ogretmen().storage(), `kullanicilar/${BASKA}/dosyalar/a.pdf`), pdf, { contentType: 'application/pdf' }));
  });
  test('arşive yalnızca admin yükler', async () => {
    await assertFails(uploadBytes(ref(ogretmen().storage(), 'arsiv/a.pdf'), pdf, { contentType: 'application/pdf' }));
    await assertSucceeds(uploadBytes(ref(yonetici().storage(), 'arsiv/a.pdf'), pdf, { contentType: 'application/pdf' }));
  });
});
