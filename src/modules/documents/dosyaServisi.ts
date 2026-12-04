import { addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp, type Timestamp } from 'firebase/firestore';
import { deleteObject, getBlob, ref, uploadBytes } from 'firebase/storage';
import { fbAuth, fbDb, fbStorage, firebaseHazir } from '@/lib/firebase';
import { BICIM_BILGI, dosyaAdi, type Belge, type Bicim } from './model';
import { belgeUret } from './render';

export interface DosyaKaydi {
  id: string;
  ad: string;
  bicim: Bicim;
  boyut: number;
  tur: string;
  turAdi: string;
  kaynak: { tip: 'plan' | 'evrak' | 'oturma' | 'sinav'; id: string } | null;
  storageYolu: string | null;
  olusturma: Timestamp | null;
}

export function blobIndir(blob: Blob, ad: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = ad;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

export interface UretSonucu { kayitId: string | null; bulutta: boolean }

/**
 * Belgeyi üretir, tarayıcıya indirir ve Dosyalarım'a kaydeder.
 * Storage kullanılamıyorsa (ör. ücretsiz Spark planı) belge yine indirilir, kayıt kaynağıyla birlikte tutulur.
 */
export async function belgeUretVeKaydet(belge: Belge, bicim: Bicim, meta: { tur: string; turAdi: string; kaynak: DosyaKaydi['kaynak'] }): Promise<UretSonucu> {
  const blob = await belgeUret(belge, bicim);
  return blobKaydetVeIndir(blob, `${dosyaAdi(belge.baslik)}.${BICIM_BILGI[bicim].uzanti}`, bicim, meta);
}

/** Hazır bir dosyayı indirir; oturum açıksa Dosyalarım'a da kaydeder. */
export async function blobKaydetVeIndir(blob: Blob, ad: string, bicim: Bicim, meta: { tur: string; turAdi: string; kaynak: DosyaKaydi['kaynak'] }): Promise<UretSonucu> {
  blobIndir(blob, ad);
  if (!firebaseHazir) return { kayitId: null, bulutta: false };
  const u = fbAuth().currentUser;
  if (!u) return { kayitId: null, bulutta: false };
  let storageYolu: string | null = `kullanicilar/${u.uid}/dosyalar/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${BICIM_BILGI[bicim].uzanti}`;
  try {
    await uploadBytes(ref(fbStorage(), storageYolu), blob, { contentType: BICIM_BILGI[bicim].mime, customMetadata: { ad } });
  } catch {
    storageYolu = null;
  }
  const r = await addDoc(collection(fbDb(), 'users', u.uid, 'dosyalar'), {
    ad, bicim, boyut: blob.size, tur: meta.tur, turAdi: meta.turAdi, kaynak: meta.kaynak, storageYolu, olusturma: serverTimestamp()
  });
  return { kayitId: r.id, bulutta: !!storageYolu };
}

export function dosyalariDinle(uid: string, cb: (l: DosyaKaydi[]) => void, hata: (e: Error) => void) {
  const q = query(collection(fbDb(), 'users', uid, 'dosyalar'), orderBy('olusturma', 'desc'));
  return onSnapshot(q, s => cb(s.docs.map(d => ({ ...(d.data() as Omit<DosyaKaydi, 'id'>), id: d.id }))), hata);
}

export async function dosyaIndir(d: DosyaKaydi) {
  if (!d.storageYolu) throw new Error('Bu dosya bulutta saklanmadı. Kaynağından yeniden üretebilirsin.');
  const blob = await getBlob(ref(fbStorage(), d.storageYolu));
  blobIndir(blob, d.ad);
}

export async function dosyaSil(uid: string, d: DosyaKaydi) {
  if (d.storageYolu) await deleteObject(ref(fbStorage(), d.storageYolu)).catch(() => undefined);
  await deleteDoc(doc(fbDb(), 'users', uid, 'dosyalar', d.id));
}

export function boyutYaz(b: number) {
  return b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(0)} KB` : `${(b / 1048576).toFixed(1)} MB`;
}
