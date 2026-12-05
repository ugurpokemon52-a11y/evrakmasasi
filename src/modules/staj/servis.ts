import { useEffect, useState } from 'react';
import {
  addDoc, collection, deleteDoc, doc, getDoc, onSnapshot, setDoc, updateDoc, writeBatch
} from 'firebase/firestore';
import { fbAuth, fbDb } from '@/lib/firebase';
import { egitimYili, isoGun } from '@/lib/format';
import { tatilAdi, takvim } from '@/modules/plans/takvim';
import type { DekontBelgesi, DevamAyi, DevamDurumu, StajAyari, StajOgrencisi } from './types';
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
export async function dekontKaydet(ogrId: string, ay: string, k: DekontBelgesi['aylar'][string] | null) {
  const r = belge('stajDekontlar', ogrId);
  const { deleteField } = await import('firebase/firestore');
  await setDoc(r, { aylar: { [ay]: k ?? deleteField() } }, { merge: true });
}

/** Öğrenci silinince dekont kaydı da silinir. */
export async function ogrenciSil(o: StajOgrencisi) {
  const b = writeBatch(fbDb());
  b.delete(belge('stajOgrencileri', o.id));
  b.delete(belge('stajDekontlar', o.id));
  await b.commit();
}
