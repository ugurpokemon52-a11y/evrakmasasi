import {
  addDoc, collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, orderBy, query, serverTimestamp, updateDoc, where
} from 'firebase/firestore';
import { fbAuth, fbDb } from '@/lib/firebase';
import ornek from './data/ornekMufredat.json';
import type { MufredatDersi, Plan } from './types';

const uid = () => { const u = fbAuth().currentUser; if (!u) throw new Error('Oturum bulunamadı.'); return u.uid; };

/* ---------- Müfredat ---------- */
export const ORNEK_MUFREDAT = ornek as MufredatDersi[];

/**
 * Seçilen kademe ve sınıftaki dersler: yöneticinin Firestore'a yüklediği müfredat ile uygulamayla gelen taslak müfredat birleştirilir.
 * Aynı adlı derste Firestore kaydı geçerlidir. Eski sürümün 'ornek-' kayıtları gösterilmez.
 */
export async function dersleriGetir(kademe: string, sinif: number): Promise<{ dersler: MufredatDersi[]; ornekMi: boolean }> {
  let bulut: MufredatDersi[] = [];
  try {
    const s = await getDocs(query(collection(fbDb(), 'mufredat'), where('kademe', '==', kademe), where('sinif', '==', sinif)));
    bulut = s.docs.map(d => ({ ...(d.data() as Omit<MufredatDersi, 'id'>), id: d.id })).filter(d => !d.id.startsWith('ornek-'));
  } catch { /* çevrimdışı ya da kural hatası: yalnızca uygulamadaki taslaklarla devam */ }
  const adlar = new Set(bulut.map(d => d.ad.toLocaleLowerCase('tr')));
  const yerel = ORNEK_MUFREDAT.filter(d => d.kademe === kademe && d.sinif === sinif && !adlar.has(d.ad.toLocaleLowerCase('tr')));
  const dersler = [...bulut, ...yerel].sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
  return { dersler, ornekMi: bulut.length === 0 };
}

export async function dersGetir(id: string): Promise<MufredatDersi | null> {
  const yerel = ORNEK_MUFREDAT.find(d => d.id === id);
  try {
    const s = await getDoc(doc(fbDb(), 'mufredat', id));
    if (s.exists()) return { ...(s.data() as Omit<MufredatDersi, 'id'>), id: s.id };
  } catch { /* yerel örneğe düş */ }
  return yerel ?? null;
}

/* ---------- Planlar ---------- */
const planlar = () => collection(fbDb(), 'users', uid(), 'planlar');

export async function planOlustur(p: Omit<Plan, 'id' | 'olusturma' | 'guncelleme'>): Promise<string> {
  const r = await addDoc(planlar(), { ...p, olusturma: serverTimestamp(), guncelleme: serverTimestamp() });
  return r.id;
}

export function planiDinle(id: string, cb: (p: Plan | null) => void, hata: (e: Error) => void) {
  return onSnapshot(doc(planlar(), id), s => cb(s.exists() ? ({ ...(s.data() as Omit<Plan, 'id'>), id: s.id }) : null), hata);
}

export function planlariDinle(cb: (l: Plan[]) => void, hata: (e: Error) => void) {
  return onSnapshot(query(planlar(), orderBy('guncelleme', 'desc')), s => cb(s.docs.map(d => ({ ...(d.data() as Omit<Plan, 'id'>), id: d.id }))), hata);
}

export async function planGuncelle(id: string, degisiklik: Partial<Omit<Plan, 'id' | 'olusturma'>>) {
  await updateDoc(doc(planlar(), id), { ...degisiklik, guncelleme: serverTimestamp() });
}

export async function planSil(id: string) { await deleteDoc(doc(planlar(), id)); }

export async function planKopyala(p: Plan): Promise<string> {
  const { id: _id, olusturma: _o, guncelleme: _g, ...veri } = p;
  void _id; void _o; void _g;
  return planOlustur({ ...veri, dersAdi: `${p.dersAdi} (kopya)` });
}
