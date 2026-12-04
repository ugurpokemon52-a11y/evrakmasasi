import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { fbDb } from '@/lib/firebase';
import { hataMesaji } from '@/lib/hatalar';

export const SIKAYET_NEDENLERI = ['Hakaret veya kaba dil', 'Kişisel bilgi paylaşımı', 'Reklam / istenmeyen içerik', 'Yanlış veya yanıltıcı bilgi', 'Telif hakkı ihlali', 'Diğer'];

/** sikayetler/{id}: herkes (girişli) oluşturur, yalnızca admin okur ve işler. */
export async function sikayetEt(hedefYol: string, ozet: string, neden: string, aciklama: string, sikayetEden: string) {
  await addDoc(collection(fbDb(), 'sikayetler'), { hedefYol, ozet: ozet.slice(0, 300), neden, aciklama: aciklama.slice(0, 1000), sikayetEden, durum: 'bekliyor', olusturma: serverTimestamp() });
}

/** İçeriğin yanında küçük "Şikâyet et" bağlantısı ve açılır form. */
export function SikayetDugmesi({ hedefYol, ozet }: { hedefYol: string; ozet: string }) {
  const { kullanici, ogrenci } = useAuth();
  const [acik, setAcik] = useState(false);
  const [neden, setNeden] = useState(SIKAYET_NEDENLERI[0]);
  const [aciklama, setAciklama] = useState('');
  const [durum, setDurum] = useState('');
  if (!kullanici || ogrenci) return <Link to="/giris" className="text-xs text-slate-400 hover:underline">Şikâyet et</Link>;
  if (durum === 'ok') return <span className="text-xs text-emerald-700">Şikâyetin iletildi, teşekkürler.</span>;
  return (
    <span className="inline-block">
      <button type="button" className="text-xs text-slate-400 hover:text-red-600 hover:underline" onClick={() => setAcik(!acik)}>Şikâyet et</button>
      {acik && (
        <span className="mt-2 grid gap-2 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
          <select aria-label="Şikâyet nedeni" className="girdi" value={neden} onChange={e => setNeden(e.target.value)}>{SIKAYET_NEDENLERI.map(n => <option key={n}>{n}</option>)}</select>
          <textarea aria-label="Açıklama" className="girdi min-h-16" placeholder="Açıklama (isteğe bağlı)" value={aciklama} onChange={e => setAciklama(e.target.value)} />
          <span className="flex gap-2">
            <button type="button" className="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white" onClick={() => sikayetEt(hedefYol, ozet, neden, aciklama, kullanici.uid).then(() => setDurum('ok')).catch(e => setDurum(hataMesaji(e)))}>Gönder</button>
            <button type="button" className="px-3 py-2 text-sm" onClick={() => setAcik(false)}>Vazgeç</button>
          </span>
          {durum && <span className="text-xs text-red-600">{durum}</span>}
        </span>
      )}
    </span>
  );
}
