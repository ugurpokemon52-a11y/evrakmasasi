import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { fbDb, firebaseHazir } from '@/lib/firebase';
import type { Okul } from './types';

const onbellek = new Map<string, Okul[]>();

/** Seçilen il ve ilçedeki okulları getirir (alfabetik). */
export async function ilceOkullari(il: string, ilce: string): Promise<Okul[]> {
  if (!firebaseHazir || !il || !ilce) return [];
  const anahtar = `${il}|${ilce}`;
  const varsa = onbellek.get(anahtar);
  if (varsa) return varsa;
  const q = query(collection(fbDb(), 'okullar'), where('il', '==', il), where('ilce', '==', ilce), limit(1000));
  const snap = await getDocs(q);
  const liste = snap.docs.map(d => ({ ...(d.data() as Omit<Okul, 'id'>), id: d.id }))
    .sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
  onbellek.set(anahtar, liste);
  return liste;
}
