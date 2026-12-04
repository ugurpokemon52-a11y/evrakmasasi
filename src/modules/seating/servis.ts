import { addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp, setDoc } from 'firebase/firestore';
import { fbAuth, fbDb } from '@/lib/firebase';
import type { OturmaPlani } from './types';

const YEREL = 'em-oturma-ornek';
const kol = () => {
  const u = fbAuth().currentUser;
  if (!u) throw new Error('Oturum bulunamadı.');
  return collection(fbDb(), 'users', u.uid, 'oturmaPlanlari');
};

/** Firestore boş dizileri saklar ama [string,string][] gibi iç içe dizileri saklamaz; çiftler nesneye çevrilir. */
const kayda = ({ id: _id, olusturma: _o, guncelleme: _g, ayriCiftler, ...p }: OturmaPlani) => ({ ...p, ayriCiftler: ayriCiftler.map(([a, b]) => ({ a, b })) });
const kayittan = (id: string, d: Record<string, unknown>): OturmaPlani => ({
  ...(d as unknown as OturmaPlani), id, ayriCiftler: ((d.ayriCiftler as { a: string; b: string }[]) ?? []).map(x => [x.a, x.b] as [string, string])
});

export async function oturmaKaydet(p: OturmaPlani): Promise<string> {
  if (p.id && p.id !== 'ornek' && p.id !== 'yeni') {
    await setDoc(doc(kol(), p.id), { ...kayda(p), guncelleme: serverTimestamp() }, { merge: false });
    return p.id;
  }
  const r = await addDoc(kol(), { ...kayda(p), olusturma: serverTimestamp(), guncelleme: serverTimestamp() });
  return r.id;
}

export function oturmaDinle(id: string, cb: (p: OturmaPlani | null) => void, hata: (e: Error) => void) {
  return onSnapshot(doc(kol(), id), s => cb(s.exists() ? kayittan(s.id, s.data()) : null), hata);
}

export function oturmalariDinle(cb: (l: OturmaPlani[]) => void, hata: (e: Error) => void) {
  return onSnapshot(query(kol(), orderBy('guncelleme', 'desc')), s => cb(s.docs.map(d => kayittan(d.id, d.data()))), hata);
}

export async function oturmaSil(id: string) { await deleteDoc(doc(kol(), id)); }

/* Giriş yapmadan denemede tarayıcıda saklanır. */
export function yerelOku(): OturmaPlani | null {
  try { const s = localStorage.getItem(YEREL); return s ? (JSON.parse(s) as OturmaPlani) : null; } catch { return null; }
}
export function yerelYaz(p: OturmaPlani) { try { localStorage.setItem(YEREL, JSON.stringify(p)); } catch { /* yok say */ } }
