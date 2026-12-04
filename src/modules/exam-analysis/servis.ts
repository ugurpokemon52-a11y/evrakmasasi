import { addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp, setDoc } from 'firebase/firestore';
import { fbAuth, fbDb } from '@/lib/firebase';
import type { Sinav } from './types';

const kol = () => {
  const u = fbAuth().currentUser;
  if (!u) throw new Error('Oturum bulunamadı.');
  return collection(fbDb(), 'users', u.uid, 'sinavlar');
};

export async function sinavKaydet(s: Sinav): Promise<string> {
  const { id, olusturma: _o, guncelleme: _g, ...veri } = s;
  void _o; void _g;
  if (id && id !== 'yeni') { await setDoc(doc(kol(), id), { ...veri, guncelleme: serverTimestamp() }, { merge: true }); return id; }
  const r = await addDoc(kol(), { ...veri, olusturma: serverTimestamp(), guncelleme: serverTimestamp() });
  return r.id;
}

export function sinavDinle(id: string, cb: (s: Sinav | null) => void, hata: (e: Error) => void) {
  return onSnapshot(doc(kol(), id), x => cb(x.exists() ? ({ ...(x.data() as Omit<Sinav, 'id'>), id: x.id }) : null), hata);
}
export function sinavlariDinle(cb: (l: Sinav[]) => void, hata: (e: Error) => void) {
  return onSnapshot(query(kol(), orderBy('guncelleme', 'desc')), x => cb(x.docs.map(d => ({ ...(d.data() as Omit<Sinav, 'id'>), id: d.id }))), hata);
}
export async function sinavSil(id: string) { await deleteDoc(doc(kol(), id)); }
