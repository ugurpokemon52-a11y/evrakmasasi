import type { ReactNode } from 'react';
import type { Alan, AltAlan, Satir, Veri } from './sablonlar/tip';

const etiketSinifi = 'etiket';

function Girdi({ tip = 'metin', deger, degisti, id, secenekler, etiket }: { tip?: string; deger: string; degisti: (s: string) => void; id: string; secenekler?: string[]; etiket: string }) {
  if (tip === 'uzunMetin') return <textarea id={id} aria-label={etiket} className="girdi min-h-24" value={deger} onChange={e => degisti(e.target.value)} />;
  if (tip === 'secim') return (
    <select id={id} aria-label={etiket} className="girdi" value={deger} onChange={e => degisti(e.target.value)}>
      {!secenekler?.includes(deger) && <option value={deger}>{deger || 'Seçin'}</option>}
      {secenekler?.map(s => <option key={s} value={s}>{s}</option>)}
    </select>
  );
  return <input id={id} aria-label={etiket} className="girdi" type={tip === 'tarih' ? 'date' : tip === 'sayi' ? 'number' : 'text'} value={deger} onChange={e => degisti(e.target.value)} />;
}

function Liste({ alan, satirlar, degisti }: { alan: Extract<Alan, { tip: 'liste' }>; satirlar: Satir[]; degisti: (s: Satir[]) => void }) {
  const bos = () => Object.fromEntries(alan.alanlar.map(a => [a.ad, a.tip === 'secim' ? a.secenekler?.[0] ?? '' : ''])) as Satir;
  const guncelle = (i: number, ad: string, d: string) => degisti(satirlar.map((s, k) => (k === i ? { ...s, [ad]: d } : s)));
  const tasi = (i: number, y: -1 | 1) => { const n = [...satirlar]; const j = i + y; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; degisti(n); };
  const tekSatir = alan.alanlar.every(a => a.tip !== 'uzunMetin') && alan.alanlar.length <= 3;
  return (
    <fieldset className="grid gap-3">
      <legend className="mb-2 font-semibold text-slate-900 dark:text-white">{alan.etiket} <span className="font-normal text-slate-500">({satirlar.length})</span></legend>
      {alan.ipucu && <p className="-mt-1 text-sm text-slate-500">{alan.ipucu}</p>}
      {satirlar.map((s, i) => (
        <div key={i} className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
          <div className={tekSatir ? 'grid gap-2 sm:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]' : 'grid gap-2 sm:grid-cols-2'}>
            {alan.alanlar.map((a: AltAlan) => (
              <div key={a.ad} className={a.tip === 'uzunMetin' && !tekSatir ? 'sm:col-span-2' : ''}>
                <label htmlFor={`${alan.ad}-${i}-${a.ad}`} className="mb-0.5 block text-xs font-medium text-slate-500">{a.etiket}</label>
                <Girdi id={`${alan.ad}-${i}-${a.ad}`} etiket={a.etiket} tip={a.tip} secenekler={a.secenekler} deger={s[a.ad] ?? ''} degisti={d => guncelle(i, a.ad, d)} />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-end gap-1 text-sm">
            <button type="button" className="rounded-lg px-2.5 py-1.5 text-slate-600 hover:bg-slate-200 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800" disabled={i === 0} onClick={() => tasi(i, -1)} aria-label="Yukarı taşı">↑</button>
            <button type="button" className="rounded-lg px-2.5 py-1.5 text-slate-600 hover:bg-slate-200 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800" disabled={i === satirlar.length - 1} onClick={() => tasi(i, 1)} aria-label="Aşağı taşı">↓</button>
            <button type="button" className="rounded-lg px-2.5 py-1.5 text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40" onClick={() => degisti(satirlar.filter((_, k) => k !== i))}>Sil</button>
          </div>
        </div>
      ))}
      <button type="button" onClick={() => degisti([...satirlar, bos()])} className="justify-self-start rounded-xl border border-dashed border-marka-300 px-4 py-2.5 text-sm font-semibold text-marka-800 hover:bg-marka-50 dark:border-marka-800 dark:text-marka-300 dark:hover:bg-slate-900">
        + {alan.ekleMetni ?? 'Satır ekle'}
      </button>
    </fieldset>
  );
}

/** Şablonun alan tanımından form çizer. */
export default function FormAlanlari({ alanlar, veri, degisti }: { alanlar: Alan[]; veri: Veri; degisti: (ad: string, deger: string | Satir[]) => void }) {
  const parcalar: ReactNode[] = [];
  alanlar.forEach((a, i) => {
    if (a.tip === 'bolum') { parcalar.push(<div key={i} className="sm:col-span-2"><h3 className="pt-2 font-semibold text-marka-900 dark:text-marka-200">{a.etiket}</h3>{a.ipucu && <p className="text-sm text-slate-500">{a.ipucu}</p>}</div>); return; }
    if (a.tip === 'liste') { parcalar.push(<div key={a.ad} className="sm:col-span-2"><Liste alan={a} satirlar={Array.isArray(veri[a.ad]) ? (veri[a.ad] as Satir[]) : []} degisti={s => degisti(a.ad, s)} /></div>); return; }
    const deger = typeof veri[a.ad] === 'string' ? (veri[a.ad] as string) : '';
    const genis = a.tip === 'uzunMetin' || a.tip === 'maddeler' || !('yarim' in a && a.yarim);
    parcalar.push(
      <div key={a.ad} className={genis ? 'sm:col-span-2' : ''}>
        <label htmlFor={a.ad} className={etiketSinifi}>{a.etiket}{'zorunlu' in a && a.zorunlu && <span className="text-vurgu-600"> *</span>}</label>
        <Girdi id={a.ad} etiket={a.etiket} tip={a.tip === 'maddeler' ? 'uzunMetin' : a.tip} secenekler={a.tip === 'secim' ? a.secenekler : undefined} deger={deger} degisti={d => degisti(a.ad, d)} />
        {a.ipucu && <p className="mt-1 text-sm text-slate-500">{a.ipucu}</p>}
      </div>
    );
  });
  return <div className="grid gap-4 sm:grid-cols-2">{parcalar}</div>;
}
