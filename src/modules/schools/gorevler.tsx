import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, onSnapshot, orderBy, query, type Timestamp } from 'firebase/firestore';
import { SayfaBasligi, Uyari } from '@/components/ui';
import { fbDb, firebaseHazir } from '@/lib/firebase';
import { tarihTR } from '@/lib/format';
import { hataMesaji } from '@/lib/hatalar';

export const KURUMLAR = ['MEB', 'ÖSYM', 'AUZEF', 'AÖF (Anadolu Üniversitesi)', 'ATA-AÖF', 'Diğer'];

/** sinavGorevleri/{id} — tarih-saatler Türkiye saatiyle "yyyy-MM-ddTHH:mm" */
export interface SinavGorevi { id: string; kurum: string; ad: string; sonBasvuru: string; sinavTarihi: string; aciklama: string; baglanti: string; olusturma: Timestamp | null }

export const trTarihSaat = (s: string) => new Date(`${s.length === 10 ? s + 'T23:59' : s}:00+03:00`);
export function kalan(s: string): { gun: number; metin: string; acik: boolean } {
  const ms = trTarihSaat(s).getTime() - Date.now();
  if (ms < 0) return { gun: -1, metin: 'Başvuru kapandı', acik: false };
  const gun = Math.floor(ms / 86400000), saat = Math.floor((ms % 86400000) / 3600000);
  return { gun, metin: gun > 0 ? `${gun} gün kaldı` : saat > 0 ? `${saat} saat kaldı` : 'Son saatler', acik: true };
}
const saatYaz = (s: string) => `${tarihTR(s.slice(0, 10))}${s.length > 10 ? ' ' + s.slice(11, 16) : ''}`;

export function useGorevler() {
  const [l, setL] = useState<SinavGorevi[] | null>(null);
  const [hata, setHata] = useState('');
  useEffect(() => {
    if (!firebaseHazir) { setL([]); return; }
    return onSnapshot(query(collection(fbDb(), 'sinavGorevleri'), orderBy('sonBasvuru')), s => setL(s.docs.map(d => ({ ...(d.data() as Omit<SinavGorevi, 'id'>), id: d.id }))), e => setHata(hataMesaji(e)));
  }, []);
  return { gorevler: l, hata };
}

export function GorevKarti({ g, kucuk }: { g: SinavGorevi; kucuk?: boolean }) {
  const k = kalan(g.sonBasvuru);
  const acil = k.acik && k.gun < 3;
  return (
    <article className={`kart flex flex-col gap-2 ${k.acik ? '' : 'opacity-60'}`}>
      <div className="flex items-start justify-between gap-2">
        <span className="rounded-md bg-marka-50 px-2 py-0.5 text-xs font-bold text-marka-900 dark:bg-slate-800 dark:text-marka-200">{g.kurum}</span>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${!k.acik ? 'bg-slate-100 text-slate-500 dark:bg-slate-800' : acil ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300' : 'bg-vurgu-50 text-vurgu-700 dark:bg-vurgu-700/10 dark:text-vurgu-400'}`}>{k.metin}</span>
      </div>
      <h3 className="font-semibold">{g.ad}</h3>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 text-sm">
        <dt className="text-slate-500">Son başvuru</dt><dd className="font-medium">{saatYaz(g.sonBasvuru)}</dd>
        {g.sinavTarihi && <><dt className="text-slate-500">Sınav</dt><dd>{saatYaz(g.sinavTarihi)}</dd></>}
      </dl>
      {!kucuk && g.aciklama && <p className="text-sm text-slate-600 dark:text-slate-400">{g.aciklama}</p>}
      {g.baglanti?.startsWith('https://') && k.acik && <a href={g.baglanti} target="_blank" rel="noreferrer noopener" className="mt-auto text-sm font-semibold text-marka-800 hover:underline dark:text-marka-300">Başvuru sayfası ↗</a>}
    </article>
  );
}

export function SinavGorevleriSayfasi() {
  const { gorevler, hata } = useGorevler();
  const [kurum, setKurum] = useState('');
  const [kapali, setKapali] = useState(false);
  const l = (gorevler ?? []).filter(g => (!kurum || g.kurum === kurum) && (kapali || kalan(g.sonBasvuru).acik));
  const kurumlar = [...new Set((gorevler ?? []).map(g => g.kurum))];
  return (
    <div>
      <SayfaBasligi baslik="Sınav görevleri" aciklama="MEB, ÖSYM ve üniversitelerin sınav görevlendirme başvuruları; son başvuru tarihine göre sıralı." />
      {hata && <Uyari tur="hata">{hata}</Uyari>}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setKurum('')} className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${!kurum ? 'border-marka-900 bg-marka-900 text-white dark:bg-marka-600' : 'border-slate-300 dark:border-slate-700'}`}>Tümü</button>
        {kurumlar.map(k => <button key={k} type="button" onClick={() => setKurum(k)} className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${kurum === k ? 'border-marka-900 bg-marka-900 text-white dark:bg-marka-600' : 'border-slate-300 dark:border-slate-700'}`}>{k}</button>)}
        <label className="ml-auto flex items-center gap-2 text-sm"><input type="checkbox" checked={kapali} onChange={e => setKapali(e.target.checked)} />Süresi geçenleri de göster</label>
      </div>
      {gorevler === null ? <p className="text-slate-500">Yükleniyor…</p> : l.length === 0 ? <div className="kart text-center text-slate-500">Şu an açık sınav görevi yok.</div> : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{l.map(g => <GorevKarti key={g.id} g={g} />)}</div>
      )}
    </div>
  );
}

/** Ana sayfadaki "Açık sınav görevleri" bölümü */
export function AcikGorevler() {
  const { gorevler } = useGorevler();
  const acik = (gorevler ?? []).filter(g => kalan(g.sonBasvuru).acik).slice(0, 3);
  if (!acik.length) return null;
  return (
    <section className="border-t border-slate-200 py-10 dark:border-slate-800">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div><h2 className="text-2xl font-bold text-slate-900 dark:text-white">Açık sınav görevleri</h2><p className="text-slate-600 dark:text-slate-400">Son başvuru tarihi yaklaşanlar.</p></div>
        <Link to="/sinav-gorevleri" className="font-semibold text-marka-800 hover:underline dark:text-marka-300">Tümü →</Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">{acik.map(g => <GorevKarti key={g.id} g={g} kucuk />)}</div>
    </section>
  );
}
