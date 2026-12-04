import { addDoc, collection, deleteDoc, doc, getDocs, increment, orderBy, query, serverTimestamp, updateDoc, type Timestamp } from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { fbDb, fbStorage } from '@/lib/firebase';
import { aramaAnahtari } from '@/lib/format';

/** Hazır evrak kategorileri ve önerilen alt başlıklar. Alt başlık yüklerken serbestçe yazılabilir. */
export const KATEGORILER: { ad: string; altlar: string[] }[] = [
  { ad: 'İş takvimi', altlar: ['Çalışma takvimi', 'Sınav takvimi', 'Okul iş takvimi'] },
  { ad: 'Belirli gün ve haftalar', altlar: ['Eylül-Ekim', 'Kasım-Aralık', 'Ocak-Şubat', 'Mart-Nisan', 'Mayıs-Haziran'] },
  { ad: 'Dilekçe örnekleri', altlar: ['İzin', 'Rapor', 'Görevlendirme', 'Nakil ve atama', 'Diğer'] },
  { ad: 'Öğretmen dosyası', altlar: ['Kapak ve içindekiler', 'Kişisel bilgiler', 'Ders programı'] },
  { ad: 'Mevzuat', altlar: ['Yönetmelikler', 'Yönergeler', 'Genelgeler'] },
  { ad: 'Pano çalışmaları ve boyama etkinlikleri', altlar: ['Pano', 'Boyama', 'Afiş'] },
  { ad: 'Performans ve proje formları', altlar: ['Performans görevi', 'Proje', 'Değerlendirme ölçekleri'] },
  { ad: 'ŞÖK tutanakları', altlar: ['1. dönem', '2. dönem'] },
  { ad: 'Kulüp pano görselleri', altlar: ['Pano görselleri', 'Afişler'] },
  { ad: 'İdari evraklar', altlar: ['Nöbet', 'Tutanaklar', 'Görevlendirmeler'] },
  { ad: 'Yıl sonu / dönem sonu evrakları', altlar: ['Dönem sonu', 'Yıl sonu', 'Rapor örnekleri'] }
];

export interface ArsivBelgesi {
  id: string; kategori: string; altBaslik: string; ad: string; aciklama: string;
  dosyaYolu: string; dosyaAdi: string; boyut: number; tur: string; arama: string; indirme: number; olusturma: Timestamp | null;
}

let onbellek: Promise<ArsivBelgesi[]> | null = null;
export function arsiviGetir(yenile = false): Promise<ArsivBelgesi[]> {
  if (!onbellek || yenile) {
    onbellek = getDocs(query(collection(fbDb(), 'arsiv'), orderBy('ad')))
      .then(s => s.docs.map(d => ({ ...(d.data() as Omit<ArsivBelgesi, 'id'>), id: d.id })))
      .catch(e => { onbellek = null; throw e; });
  }
  return onbellek;
}

export async function arsivUrl(b: ArsivBelgesi) { return getDownloadURL(ref(fbStorage(), b.dosyaYolu)); }

/** İndirme sayacını artırır (kural yalnızca +1 artışa izin verir). */
export async function indirmeSay(b: ArsivBelgesi) { await updateDoc(doc(fbDb(), 'arsiv', b.id), { indirme: increment(1) }).catch(() => undefined); }

/* ---------- Admin ---------- */
export async function arsivYukle(v: { kategori: string; altBaslik: string; ad: string; aciklama: string }, dosya: File) {
  const temiz = dosya.name.replace(/[^\w.\-çğıöşüÇĞİÖŞÜ ]/g, '').slice(-80);
  const yol = `arsiv/${Date.now()}-${temiz}`;
  await uploadBytes(ref(fbStorage(), yol), dosya, { contentType: dosya.type || 'application/octet-stream' });
  await addDoc(collection(fbDb(), 'arsiv'), {
    ...v, dosyaYolu: yol, dosyaAdi: dosya.name, boyut: dosya.size, tur: dosya.type, indirme: 0,
    arama: aramaAnahtari(`${v.ad} ${v.aciklama} ${v.kategori} ${v.altBaslik} ${dosya.name}`), olusturma: serverTimestamp()
  });
  onbellek = null;
}
export async function arsivSil(b: ArsivBelgesi) {
  await deleteObject(ref(fbStorage(), b.dosyaYolu)).catch(() => undefined);
  await deleteDoc(doc(fbDb(), 'arsiv', b.id));
  onbellek = null;
}
