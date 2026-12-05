import { addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp, type Timestamp } from 'firebase/firestore';
import { fbAuth, fbDb, firebaseHazir } from '@/lib/firebase';
import { androidKopru } from '@/lib/platform';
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
  olusturma: Timestamp | null;
}

export function blobIndir(blob: Blob, ad: string) {
  const kopru = androidKopru;
  if (kopru) {
    // Android uygulaması: dosya İndirilenler/EvrakMasasi klasörüne kaydedilir.
    const r = new FileReader();
    r.onload = () => kopru.saveFile(ad, String(r.result).split(',')[1] ?? '', blob.type || 'application/octet-stream');
    r.readAsDataURL(blob);
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = ad;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

export interface UretSonucu { kayitId: string | null }

/**
 * Belgeyi üretir ve tarayıcıya indirir. Dosyalarım'a dosyanın kendisi değil kaydı (adı, türü, kaynağı) yazılır;
 * gerektiğinde kaynağından yeniden üretilir. Böylece bulut depolama (ve ücretli plan) gerekmez.
 */
export async function belgeUretVeKaydet(belge: Belge, bicim: Bicim, meta: { tur: string; turAdi: string; kaynak: DosyaKaydi['kaynak'] }): Promise<UretSonucu> {
  const blob = await belgeUret(belge, bicim);
  return blobKaydetVeIndir(blob, `${dosyaAdi(belge.baslik)}.${BICIM_BILGI[bicim].uzanti}`, bicim, meta);
}

/** Hazır bir dosyayı indirir; oturum açıksa Dosyalarım'a da kaydeder. */
export async function blobKaydetVeIndir(blob: Blob, ad: string, bicim: Bicim, meta: { tur: string; turAdi: string; kaynak: DosyaKaydi['kaynak'] }): Promise<UretSonucu> {
  blobIndir(blob, ad);
  if (!firebaseHazir) return { kayitId: null };
  const u = fbAuth().currentUser;
  if (!u) return { kayitId: null };
  const r = await addDoc(collection(fbDb(), 'users', u.uid, 'dosyalar'), {
    ad, bicim, boyut: blob.size, tur: meta.tur, turAdi: meta.turAdi, kaynak: meta.kaynak, olusturma: serverTimestamp()
  });
  return { kayitId: r.id };
}

export function dosyalariDinle(uid: string, cb: (l: DosyaKaydi[]) => void, hata: (e: Error) => void) {
  const q = query(collection(fbDb(), 'users', uid, 'dosyalar'), orderBy('olusturma', 'desc'));
  return onSnapshot(q, s => cb(s.docs.map(d => ({ ...(d.data() as Omit<DosyaKaydi, 'id'>), id: d.id }))), hata);
}

export async function dosyaSil(uid: string, d: DosyaKaydi) {
  await deleteDoc(doc(fbDb(), 'users', uid, 'dosyalar', d.id));
}

export function boyutYaz(b: number) {
  return b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(0)} KB` : `${(b / 1048576).toFixed(1)} MB`;
}
