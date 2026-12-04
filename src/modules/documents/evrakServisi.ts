import { addDoc, collection, deleteDoc, doc, getDoc, onSnapshot, orderBy, query, serverTimestamp, setDoc, type Timestamp } from 'firebase/firestore';
import { fbAuth, fbDb } from '@/lib/firebase';
import type { Veri } from './sablonlar';

export interface EvrakKaydi { id: string; tur: string; baslik: string; veri: Veri; guncelleme: Timestamp | null }

const evraklar = () => {
  const u = fbAuth().currentUser;
  if (!u) throw new Error('Oturum bulunamadı.');
  return collection(fbDb(), 'users', u.uid, 'evraklar');
};

export async function evrakKaydet(id: string | null, tur: string, baslik: string, veri: Veri): Promise<string> {
  if (id) {
    await setDoc(doc(evraklar(), id), { tur, baslik, veri, guncelleme: serverTimestamp() }, { merge: true });
    return id;
  }
  const r = await addDoc(evraklar(), { tur, baslik, veri, olusturma: serverTimestamp(), guncelleme: serverTimestamp() });
  return r.id;
}

export async function evrakGetir(id: string): Promise<EvrakKaydi | null> {
  const s = await getDoc(doc(evraklar(), id));
  return s.exists() ? ({ ...(s.data() as Omit<EvrakKaydi, 'id'>), id: s.id }) : null;
}

export function evraklariDinle(cb: (l: EvrakKaydi[]) => void, hata: (e: Error) => void) {
  return onSnapshot(query(evraklar(), orderBy('guncelleme', 'desc')), s => cb(s.docs.map(d => ({ ...(d.data() as Omit<EvrakKaydi, 'id'>), id: d.id }))), hata);
}

export async function evrakSil(id: string) { await deleteDoc(doc(evraklar(), id)); }
