import { useEffect, useState } from 'react';
import {
  addDoc, collection, deleteDoc, doc, getDoc, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc, where, writeBatch
} from 'firebase/firestore';
import { getBlob, ref, uploadBytes } from 'firebase/storage';
import { fbAuth, fbDb, fbStorage } from '@/lib/firebase';
import { egitimYili, isoGun } from '@/lib/format';
import { tatilAdi, takvim } from '@/modules/plans/takvim';
import type { Bildirim, DekontBelgesi, DevamAyi, DevamDurumu, StajAyari, StajOgrencisi } from './types';
import { VARSAYILAN_KRITERLER } from './types';

export const uid = () => { const u = fbAuth().currentUser; if (!u) throw new Error('Oturum bulunamadı.'); return u.uid; };
export const kol = (ad: string, sahip = uid()) => collection(fbDb(), 'users', sahip, ad);
export const belge = (ad: string, id: string, sahip = uid()) => doc(fbDb(), 'users', sahip, ad, id);

/** Bir alt koleksiyonu canlı dinler. */
export function useKoleksiyon<T extends { id: string }>(ad: string, sirala?: (a: T, b: T) => number) {
  const [veri, setVeri] = useState<T[] | null>(null);
  const [hata, setHata] = useState<Error | null>(null);
  useEffect(() => onSnapshot(kol(ad), s => {
    const l = s.docs.map(d => ({ ...(d.data() as Omit<T, 'id'>), id: d.id }) as T);
    setVeri(sirala ? l.sort(sirala) : l);
  }, setHata), [ad]); // eslint-disable-line react-hooks/exhaustive-deps
  return { veri, hata };
}

/** Tek belgeyi canlı dinler (yoksa varsayılanı döndürür). */
export function useBelge<T>(ad: string, id: string, varsayilan: T) {
  const [veri, setVeri] = useState<T | null>(null);
  useEffect(() => { setVeri(null); return onSnapshot(belge(ad, id), s => setVeri(s.exists() ? ({ ...varsayilan, ...(s.data() as T) }) : varsayilan)); }, [ad, id]); // eslint-disable-line react-hooks/exhaustive-deps
  return veri;
}

export const kaydet = (ad: string, id: string | null, veri: Record<string, unknown>) =>
  id ? setDoc(belge(ad, id), veri, { merge: true }).then(() => id) : addDoc(kol(ad), veri).then(r => r.id);
export const sil = (ad: string, id: string) => deleteDoc(belge(ad, id));

export const ogrSirala = (a: StajOgrencisi, b: StajOgrencisi) => (Number(a.no) || 0) - (Number(b.no) || 0) || a.ad.localeCompare(b.ad, 'tr');

/* ---------- Takvim ---------- */
const AYLAR_TR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export function egitimAylari(yil = egitimYili()): { v: string; ad: string }[] {
  const y = Number(yil.slice(0, 4));
  return [...[8, 9, 10, 11].map(m => ({ y, m })), ...[0, 1, 2, 3, 4, 5].map(m => ({ y: y + 1, m }))]
    .map(({ y: yy, m }) => ({ v: `${yy}-${String(m + 1).padStart(2, '0')}`, ad: `${AYLAR_TR[m]} ${yy}` }));
}
export const ayAdi = (ym: string) => `${AYLAR_TR[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
export function buAy() { const t = isoGun().slice(0, 7); const l = egitimAylari(); return l.find(a => a.v === t)?.v ?? l[0].v; }

/** Ayın verilen hafta günlerine denk gelen günleri; tatil olanlar işaretli. */
export function ayGunleri(ym: string, gunler: number[]) {
  const [y, m] = ym.split('-').map(Number);
  const t = takvim(egitimYili(new Date(y, m - 1, 15)));
  const out: { tarih: string; gun: number; hafta: number; tatil: string | null }[] = [];
  for (let g = 1; g <= 31; g++) {
    const d = new Date(y, m - 1, g);
    if (d.getMonth() !== m - 1) break;
    const tarih = isoGun(d);
    if (!gunler.includes(d.getDay()) || tarih < t.baslangic || tarih > t.bitis) continue;
    out.push({ tarih, gun: g, hafta: d.getDay(), tatil: tatilAdi(t, tarih) });
  }
  return out;
}

/* ---------- Ayarlar ---------- */
export const VARSAYILAN_AYAR: StajAyari = { kriterler: VARSAYILAN_KRITERLER, koordinatorMudurYrd: '' };

/* ---------- Devam ---------- */
export const BOS_DEVAM: DevamAyi = { kayitlar: {} };
export async function devamYaz(ay: string, ogrId: string, tarih: string, durum: DevamDurumu | '') {
  const r = belge('stajDevam', ay);
  const s = await getDoc(r);
  if (!s.exists()) await setDoc(r, { kayitlar: {} });
  // Alan yolu: kayitlar.<ogrId>.<tarih>; tarih "-" içerir, FieldPath gerekmez çünkü nokta yok.
  const { deleteField } = await import('firebase/firestore');
  await updateDoc(r, { [`kayitlar.${ogrId}.${tarih}`]: durum || deleteField() });
}
export async function devamTopluYaz(ay: string, degisiklik: { ogrId: string; tarih: string; durum: DevamDurumu }[]) {
  const r = belge('stajDevam', ay);
  const s = await getDoc(r);
  if (!s.exists()) await setDoc(r, { kayitlar: {} });
  if (!degisiklik.length) return;
  await updateDoc(r, Object.fromEntries(degisiklik.map(d => [`kayitlar.${d.ogrId}.${d.tarih}`, d.durum])));
}

/* ---------- Dekont ---------- */
export async function dekontYukle(ogrId: string, ay: string, dosya: File, sahip = uid()) {
  const uzanti = (dosya.name.split('.').pop() || 'pdf').toLowerCase().replace(/[^a-z0-9]/g, '');
  const yol = `kullanicilar/${sahip}/dekontlar/${ogrId}/${ay}-${Date.now()}.${uzanti}`;
  await uploadBytes(ref(fbStorage(), yol), dosya, { contentType: dosya.type || 'application/octet-stream' });
  return { yol, ad: dosya.name };
}
export async function dekontKaydet(ogrId: string, ay: string, k: DekontBelgesi['aylar'][string] | null) {
  const r = belge('stajDekontlar', ogrId);
  const { deleteField } = await import('firebase/firestore');
  await setDoc(r, { aylar: { [ay]: k ?? deleteField() } }, { merge: true });
}
export const dekontDosyasi = (yol: string) => getBlob(ref(fbStorage(), yol));

/* ---------- Bildirimler ---------- */
export function useBildirimler() {
  const [l, setL] = useState<Bildirim[] | null>(null);
  useEffect(() => onSnapshot(query(kol('stajBildirimleri'), orderBy('olusturma', 'desc')), s => setL(s.docs.map(d => ({ ...(d.data() as Omit<Bildirim, 'id'>), id: d.id })))), []);
  return l;
}

/** Onaylanan bildirimi çizelgeye ya da dekont tablosuna işler. */
export async function bildirimOnayla(b: Bildirim, durum: DevamDurumu | null, not: string) {
  if (b.tur === 'devamsizlik' && durum) await devamYaz(b.tarih.slice(0, 7), b.ogrenciId, b.tarih, durum);
  if (b.tur === 'dekont') await dekontKaydet(b.ogrenciId, b.tarih, { durum: 'teslim', tarih: isoGun(), tutar: b.tutar, dosyaYolu: b.dosyaYolu, dosyaAdi: b.dosyaAdi, kaynak: 'ogrenci' });
  await updateDoc(belge('stajBildirimleri', b.id), { durum: 'onaylandi', ogretmenNotu: not });
}
export const bildirimReddet = (b: Bildirim, not: string) => updateDoc(belge('stajBildirimleri', b.id), { durum: 'reddedildi', ogretmenNotu: not });

/* ---------- Öğrenci giriş kodları ---------- */
function rastgeleKod() {
  const a = new Uint32Array(2); crypto.getRandomValues(a);
  return String((a[0] % 900000) + 100000) + String(a[1] % 10000).padStart(4, '0');
}

/** Öğrenciye yeni 10 haneli kod verir; eski kodu geçersiz kılar. */
export async function kodUret(o: StajOgrencisi): Promise<string> {
  const yil = egitimYili();
  for (let deneme = 0; deneme < 5; deneme++) {
    const kod = rastgeleKod();
    try {
      await setDoc(doc(fbDb(), 'ogrenciKodlari', kod), { ogretmenUid: uid(), ogrenciId: o.id, egitimYili: yil, olusturma: serverTimestamp() });
    } catch { continue; } // aynı kod başka birine aitse kural yazmayı reddeder; yenisini dene
    if (o.kod) await deleteDoc(doc(fbDb(), 'ogrenciKodlari', o.kod)).catch(() => undefined);
    await updateDoc(belge('stajOgrencileri', o.id), { kod, kodYili: yil });
    return kod;
  }
  throw new Error('Kod üretilemedi, tekrar deneyin.');
}
export async function kodSil(o: StajOgrencisi) {
  if (o.kod) await deleteDoc(doc(fbDb(), 'ogrenciKodlari', o.kod)).catch(() => undefined);
  await updateDoc(belge('stajOgrencileri', o.id), { kod: null, kodYili: null });
}

/** Öğrenci silinince kodu ve dekont belgesi de silinir. */
export async function ogrenciSil(o: StajOgrencisi) {
  if (o.kod) await deleteDoc(doc(fbDb(), 'ogrenciKodlari', o.kod)).catch(() => undefined);
  const b = writeBatch(fbDb());
  b.delete(belge('stajOgrencileri', o.id));
  b.delete(belge('stajDekontlar', o.id));
  await b.commit();
}

/* ---------- Öğrenci paneli (öğrenci oturumu) ---------- */
export async function ogrenciBildirimGonder(ogretmenUid: string, ogrenciId: string, v: Omit<Bildirim, 'id' | 'ogrenciId' | 'durum' | 'ogretmenNotu' | 'olusturma'>) {
  await addDoc(kol('stajBildirimleri', ogretmenUid), { ...v, ogrenciId, durum: 'bekliyor', ogretmenNotu: '', olusturma: serverTimestamp() });
}
export function ogrenciBildirimleri(ogretmenUid: string, ogrenciId: string, cb: (l: Bildirim[]) => void) {
  return onSnapshot(query(kol('stajBildirimleri', ogretmenUid), where('ogrenciId', '==', ogrenciId)), s =>
    cb(s.docs.map(d => ({ ...(d.data() as Omit<Bildirim, 'id'>), id: d.id })).sort((a, b) => (b.olusturma?.toMillis?.() ?? 0) - (a.olusturma?.toMillis?.() ?? 0))));
}
