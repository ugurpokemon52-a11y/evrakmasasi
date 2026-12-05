/**
 * Firestore güvenlik kuralı testleri.
 * Çalıştırma: npm run test:kurallar   (Firestore emülatörünü başlatır, testleri koşar, kapatır)
 * Gerekenler: Java 11+ ve firebase-tools (npx ile otomatik iner).
 */
import { after, before, beforeEach, describe, test } from 'node:test';
import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, getDocs, collection, increment, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';

let env;
const OGRETMEN = 'ogretmen1', BASKA = 'ogretmen2';

const ogretmen = (uid = OGRETMEN) => env.authenticatedContext(uid, { email: `${uid}@ornek.com` });
const yonetici = () => env.authenticatedContext('yonetici', { admin: true });
const misafir = () => env.unauthenticatedContext();

const profil = uid => ({
  uid, eposta: `${uid}@ornek.com`, rol: 'ogretmen', adSoyad: 'Ayşe Yılmaz', brans: 'Matematik', kademe: 'lise', il: 'Artvin', ilce: 'Arhavi',
  okulId: null, okulAdi: 'Arhavi Anadolu Lisesi', mudurAdi: 'Ali Veli', profilTamam: true, olusturma: serverTimestamp(), guncelleme: serverTimestamp()
});
before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-evrakmasasi',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') }
  });
});
after(async () => { await env?.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async c => {
    const db = c.firestore();
    await setDoc(doc(db, 'users', BASKA), { ...profil(BASKA), olusturma: null, guncelleme: null });
    await setDoc(doc(db, `users/${OGRETMEN}/stajOgrencileri/ogr1`), { ad: 'Elif' });
    await setDoc(doc(db, `users/${OGRETMEN}/stajOgrencileri/ogr2`), { ad: 'Zeynep' });
    await setDoc(doc(db, `users/${OGRETMEN}/stajDevam/2026-12`), { kayitlar: {} });
    await setDoc(doc(db, 'arsiv/b1'), { ad: 'Dilekçe', indirme: 3 });
    await setDoc(doc(db, 'okullar/o1'), { ad: 'Arhavi Anadolu Lisesi', il: 'Artvin', ilce: 'Arhavi' });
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
  test('kendi staj öğrencisini ve dekont kaydını yazar, başkası okuyamaz', async () => {
    await assertSucceeds(setDoc(doc(ogretmen().firestore(), `users/${OGRETMEN}/stajDekontlar/ogr1`), { aylar: { '2026-12': { durum: 'teslim', tarih: '2026-12-05', tutar: '' } } }));
    await assertFails(getDoc(doc(ogretmen(BASKA).firestore(), `users/${OGRETMEN}/stajOgrencileri/ogr1`)));
    await assertFails(getDoc(doc(misafir().firestore(), `users/${OGRETMEN}/stajDekontlar/ogr1`)));
  });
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
  test('misafir okul değerlendirmesi yazamaz', () => assertFails(setDoc(doc(misafir().firestore(), 'okullar/o1/degerlendirmeler/x'), { puan: 5, yorum: '', anonim: true, adSoyad: '', brans: '', tarih: serverTimestamp() })));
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
