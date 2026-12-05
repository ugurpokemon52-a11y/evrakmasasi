import { addDoc, collection, deleteDoc, doc, getDocs, increment, orderBy, query, serverTimestamp, updateDoc, type Timestamp } from 'firebase/firestore';
import { fbDb } from '@/lib/firebase';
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

export const BICIMLER = ['PDF', 'Word', 'Excel', 'PowerPoint', 'Görsel', 'Diğer'] as const;
export type ArsivBicimi = (typeof BICIMLER)[number];

/** Dosyalar yöneticinin Google Drive'ında durur; burada yalnızca paylaşım bağlantısı tutulur. */
export interface ArsivBelgesi {
  id: string; kategori: string; altBaslik: string; ad: string; aciklama: string;
  link: string; bicim: ArsivBicimi; arama: string; indirme: number; olusturma: Timestamp | null;
}

/** Drive paylaşım bağlantısından dosya kimliğini çıkarır (…/file/d/ID/…, ?id=ID, docs.google.com/…/d/ID). */
export function driveKimligi(link: string): string | null {
  const m = link.match(/\/d\/([\w-]{20,})/) ?? link.match(/[?&]id=([\w-]{20,})/);
  return m ? m[1] : null;
}
export const onizlemeUrl = (b: ArsivBelgesi) => { const id = driveKimligi(b.link); return id ? `https://drive.google.com/file/d/${id}/preview` : null; };
export const indirmeUrl = (b: ArsivBelgesi) => { const id = driveKimligi(b.link); return id ? `https://drive.google.com/uc?export=download&id=${id}` : b.link; };

let onbellek: Promise<ArsivBelgesi[]> | null = null;
export function arsiviGetir(yenile = false): Promise<ArsivBelgesi[]> {
  if (!onbellek || yenile) {
    onbellek = getDocs(query(collection(fbDb(), 'arsiv'), orderBy('ad')))
      .then(s => s.docs.map(d => ({ ...(d.data() as Omit<ArsivBelgesi, 'id'>), id: d.id })))
      .catch(e => { onbellek = null; throw e; });
  }
  return onbellek;
}

/** İndirme sayacını artırır (kural yalnızca +1 artışa izin verir). */
export async function indirmeSay(b: ArsivBelgesi) { await updateDoc(doc(fbDb(), 'arsiv', b.id), { indirme: increment(1) }).catch(() => undefined); }

/* ---------- Admin ---------- */
export async function arsivEkle(v: { kategori: string; altBaslik: string; ad: string; aciklama: string; link: string; bicim: ArsivBicimi }) {
  if (!driveKimligi(v.link)) throw new Error('Geçerli bir Google Drive paylaşım bağlantısı yapıştır (drive.google.com/file/d/… biçiminde).');
  await addDoc(collection(fbDb(), 'arsiv'), {
    ...v, link: v.link.trim(), indirme: 0,
    arama: aramaAnahtari(`${v.ad} ${v.aciklama} ${v.kategori} ${v.altBaslik}`), olusturma: serverTimestamp()
  });
  onbellek = null;
}
export async function arsivSil(b: ArsivBelgesi) {
  await deleteDoc(doc(fbDb(), 'arsiv', b.id));
  onbellek = null;
}
