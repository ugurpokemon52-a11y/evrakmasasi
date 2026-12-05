import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Buton, SayfaBasligi, Uyari } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { firebaseHazir } from '@/lib/firebase';
import { aramaAnahtari, tarihTR } from '@/lib/format';
import { hataMesaji } from '@/lib/hatalar';
import { HAZIR_SABLONLAR } from '../sablonlar/hazir';
import { arsiviGetir, indirmeSay, indirmeUrl, KATEGORILER, onizlemeUrl, type ArsivBelgesi } from './servis';

const uzanti = (b: ArsivBelgesi) => (b.bicim === 'PowerPoint' ? 'PPT' : b.bicim).toUpperCase();

function Onizleme({ b, kapat }: { b: ArsivBelgesi; kapat: () => void }) {
  const { kullanici } = useAuth();
  const url = onizlemeUrl(b);
  return (
    <div className="kart grid gap-3" role="region" aria-label="Belge önizleme">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm text-slate-500">{b.kategori} › {b.altBaslik}</p>
          <h2 className="text-lg font-semibold">{b.ad}</h2>
          {b.aciklama && <p className="text-sm text-slate-600 dark:text-slate-400">{b.aciklama}</p>}
          <p className="text-xs text-slate-500">{b.bicim} · {tarihTR(b.olusturma)} · {b.indirme ?? 0} indirme</p>
        </div>
        <div className="flex gap-2">
          {(kullanici
            ? <a href={indirmeUrl(b)} target="_blank" rel="noreferrer" onClick={() => indirmeSay(b)} className="inline-flex min-h-11 items-center rounded-xl bg-vurgu-500 px-4 font-semibold text-white hover:bg-vurgu-600">İndir</a>
            : <Link to="/giris?donus=/arsiv" className="inline-flex min-h-11 items-center rounded-xl bg-marka-900 px-4 font-semibold text-white">İndirmek için giriş yap</Link>)}
          <Buton type="button" tur="ikincil" onClick={kapat}>Kapat</Buton>
        </div>
      </div>
      {url
        ? <iframe src={url} title={b.ad} allow="autoplay" className="h-[70vh] w-full rounded-xl border border-slate-200 dark:border-slate-800" />
        : <Uyari tur="dikkat">Bu belgenin önizlemesi açılamıyor; “İndir” ile açabilirsin.</Uyari>}
    </div>
  );
}

export default function ArsivSayfasi() {
  const [prm, setPrm] = useSearchParams();
  const [belgeler, setBelgeler] = useState<ArsivBelgesi[] | null>(null);
  const [hata, setHata] = useState('');
  const [ara, setAra] = useState(prm.get('ara') ?? '');
  const kat = prm.get('k') ?? '', alt = prm.get('a') ?? '';
  const [secili, setSecili] = useState<ArsivBelgesi | null>(null);

  useEffect(() => { if (firebaseHazir) arsiviGetir().then(setBelgeler).catch(e => setHata(hataMesaji(e))); }, []);

  const agac = useMemo(() => {
    const m = new Map<string, Map<string, number>>();
    for (const k of KATEGORILER) m.set(k.ad, new Map());
    for (const b of belgeler ?? []) { const a = m.get(b.kategori) ?? new Map(); a.set(b.altBaslik, (a.get(b.altBaslik) ?? 0) + 1); m.set(b.kategori, a); }
    return m;
  }, [belgeler]);

  const anahtar = aramaAnahtari(ara);
  const gorunen = useMemo(() => (belgeler ?? []).filter(b => anahtar.length >= 2 ? b.arama.includes(anahtar) : (!kat || b.kategori === kat) && (!alt || b.altBaslik === alt)), [belgeler, anahtar, kat, alt]);
  const sec = (k: string, a = '') => { setAra(''); setSecili(null); setPrm(Object.fromEntries(Object.entries({ k, a }).filter(([, v]) => v))); };

  return (
    <div>
      <SayfaBasligi baslik="Hazır evraklar" aciklama="İş takvimi, dilekçe örnekleri, mevzuat ve dönem sonu evrakları. Önizle, beğendiğini indir." />
      <section className="kart mb-5" aria-label="Doldurulabilir hazır evraklar">
        <h2 className="font-semibold">Doldur ve indir</h2>
        <p className="mb-3 text-sm text-slate-500">Mevzuat ve gerçek okul örnekleri araştırılarak hazırlanmış evraklar. Okul ve ad bilgilerin otomatik dolar; Word ya da PDF indir.</p>
        <div className="flex flex-wrap gap-2">
          {HAZIR_SABLONLAR.map(s => <Link key={s.id} to={`/evrak/${s.id}`} className="rounded-full border border-slate-300 px-3 py-1.5 text-sm hover:border-marka-500 hover:bg-marka-50 dark:border-slate-700 dark:hover:bg-slate-800">{s.ad}</Link>)}
        </div>
      </section>
      {!firebaseHazir && <Uyari tur="dikkat">Arşiv için Firebase bağlantısı gerekli.</Uyari>}
      {hata && <Uyari tur="hata">{hata}</Uyari>}
      <input type="search" className="girdi mb-5" aria-label="Arşivde ara" placeholder="Tüm arşivde ara (en az 2 harf), ör. izin dilekçesi" value={ara}
        onChange={e => { setAra(e.target.value); setSecili(null); }} />
      <div className="grid gap-5 md:grid-cols-[17rem_1fr]">
        <nav aria-label="Kategoriler" className="grid content-start gap-1">
          <button type="button" onClick={() => sec('')} className={`rounded-lg px-3 py-2 text-left text-sm font-semibold ${!kat && anahtar.length < 2 ? 'bg-marka-900 text-white dark:bg-marka-600' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}>Tümü <span className="font-normal opacity-70">({belgeler?.length ?? 0})</span></button>
          {[...agac.entries()].map(([k, altlar]) => {
            const toplam = [...altlar.values()].reduce((a, b) => a + b, 0);
            return (
              <details key={k} open={kat === k}>
                <summary className={`flex cursor-pointer list-none items-center justify-between rounded-lg px-3 py-2 text-sm font-semibold ${kat === k && !alt ? 'bg-marka-50 text-marka-900 dark:bg-slate-800 dark:text-white' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`} onClick={e => { e.preventDefault(); sec(kat === k && !alt ? '' : k); }}>
                  <span>{k}</span><span className="text-xs font-normal text-slate-500">{toplam}</span>
                </summary>
                <div className="ml-3 grid border-l border-slate-200 pl-2 dark:border-slate-800">
                  {[...altlar.entries()].sort((a, b) => a[0].localeCompare(b[0], 'tr')).map(([a, n]) => (
                    <button key={a} type="button" onClick={() => sec(k, a)} className={`rounded-md px-2 py-1.5 text-left text-sm ${alt === a && kat === k ? 'font-semibold text-marka-900 dark:text-white' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'}`}>{a} <span className="text-xs text-slate-400">({n})</span></button>
                  ))}
                </div>
              </details>
            );
          })}
        </nav>
        <div className="grid content-start gap-3">
          {secili && <Onizleme b={secili} kapat={() => setSecili(null)} />}
          <p className="text-sm text-slate-500">{anahtar.length >= 2 ? `“${ara}” için ${gorunen.length} sonuç` : `${kat || 'Bütün kategoriler'}${alt ? ' › ' + alt : ''} · ${gorunen.length} belge`}</p>
          {belgeler === null && firebaseHazir ? <p className="text-slate-500">Yükleniyor…</p> : gorunen.length === 0 ? <div className="kart text-center text-slate-500">Bu bölümde henüz belge yok.</div> : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {gorunen.map(b => (
                <li key={b.id}>
                  <button type="button" onClick={() => { setSecili(b); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className={`flex w-full items-start gap-3 rounded-xl border bg-white p-3 text-left hover:border-marka-400 dark:bg-slate-900 ${secili?.id === b.id ? 'border-marka-600' : 'border-slate-200 dark:border-slate-800'}`}>
                    <span className="flex h-10 w-12 shrink-0 items-center justify-center rounded-lg bg-marka-50 text-xs font-bold text-marka-900 dark:bg-slate-800 dark:text-marka-200">{uzanti(b).slice(0, 4)}</span>
                    <span className="min-w-0"><span className="block font-medium">{b.ad}</span><span className="block truncate text-xs text-slate-500">{b.kategori} › {b.altBaslik}</span></span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
