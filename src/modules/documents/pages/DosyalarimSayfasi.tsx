import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Buton, SayfaBasligi, Uyari } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { aramaAnahtari, tarihTR } from '@/lib/format';
import { hataMesaji } from '@/lib/hatalar';
import { boyutYaz, dosyaIndir, dosyalariDinle, dosyaSil, type DosyaKaydi } from '../dosyaServisi';
import { BICIM_BILGI } from '../model';

const ROZET: Record<string, string> = {
  docx: 'bg-blue-50 text-blue-800 dark:bg-blue-950 dark:text-blue-200',
  pdf: 'bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200',
  xlsx: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
};

function kaynakYolu(d: DosyaKaydi) {
  if (!d.kaynak) return null;
  const { tip, id } = d.kaynak;
  return tip === 'plan' ? `/planlar/${id}` : tip === 'oturma' ? `/oturma-plani/${id}` : tip === 'sinav' ? `/sinav-analizi/${id}` : `/evrak/${d.tur}/${id}`;
}

export default function DosyalarimSayfasi() {
  const { kullanici } = useAuth();
  const [dosyalar, setDosyalar] = useState<DosyaKaydi[] | null>(null);
  const [ara, setAra] = useState('');
  const [tur, setTur] = useState('');
  const [hata, setHata] = useState('');
  const [isleniyor, setIsleniyor] = useState<string | null>(null);

  useEffect(() => { if (kullanici) return dosyalariDinle(kullanici.uid, setDosyalar, e => setHata(hataMesaji(e))); }, [kullanici]);

  const turler = useMemo(() => [...new Map((dosyalar ?? []).map(d => [d.tur, d.turAdi])).entries()], [dosyalar]);
  const gorunen = useMemo(() => {
    const a = aramaAnahtari(ara);
    return (dosyalar ?? []).filter(d => (!tur || d.tur === tur) && (a.length < 2 || aramaAnahtari(d.ad).includes(a)));
  }, [dosyalar, ara, tur]);

  const calistir = async (id: string, f: () => Promise<void>) => { setIsleniyor(id); setHata(''); try { await f(); } catch (e) { setHata(hataMesaji(e)); } finally { setIsleniyor(null); } };

  return (
    <div>
      <SayfaBasligi baslik="Dosyalarım" aciklama="Ürettiğin bütün belgeler burada. Bulutta saklananları istediğin zaman yeniden indirebilirsin." />
      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_auto]">
        <input className="girdi" type="search" aria-label="Dosya ara" placeholder="Dosya adında ara (en az 2 harf)" value={ara} onChange={e => setAra(e.target.value)} />
        <select className="girdi" aria-label="Belge türü" value={tur} onChange={e => setTur(e.target.value)}>
          <option value="">Bütün türler</option>
          {turler.map(([k, ad]) => <option key={k} value={k}>{ad}</option>)}
        </select>
      </div>
      {hata && <div className="mb-4"><Uyari tur="hata">{hata}</Uyari></div>}
      {dosyalar === null ? <p className="text-slate-500">Yükleniyor…</p> : dosyalar.length === 0 ? (
        <div className="kart text-center">
          <p className="text-slate-600 dark:text-slate-400">Henüz belge üretmedin.</p>
          <Link to="/planlar" className="mt-3 inline-block font-semibold text-marka-800 hover:underline dark:text-marka-300">Plan ve evraklara git</Link>
        </div>
      ) : gorunen.length === 0 ? <p className="text-slate-500">Aramaya uyan dosya yok.</p> : (
        <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {gorunen.map(d => {
            const kaynak = kaynakYolu(d);
            return (
              <li key={d.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <span className={`rounded-lg px-2 py-1 text-xs font-bold uppercase ${ROZET[d.bicim]}`}>{BICIM_BILGI[d.bicim].uzanti}</span>
                <div className="min-w-0 flex-1 basis-48">
                  <p className="truncate font-medium text-slate-900 dark:text-white" title={d.ad}>{d.ad}</p>
                  <p className="text-sm text-slate-500">{d.turAdi} · {tarihTR(d.olusturma)} · {boyutYaz(d.boyut)}{!d.storageYolu && ' · yalnızca kayıt'}</p>
                </div>
                <div className="flex items-center gap-2">
                  {d.storageYolu
                    ? <Buton type="button" tur="ikincil" className="min-h-10 px-3 text-sm" yukleniyor={isleniyor === d.id} onClick={() => calistir(d.id, () => dosyaIndir(d))}>İndir</Buton>
                    : kaynak && <Link to={kaynak} className="text-sm font-semibold text-marka-800 hover:underline dark:text-marka-300">Yeniden üret</Link>}
                  {d.storageYolu && kaynak && <Link to={kaynak} className="text-sm text-slate-600 hover:underline dark:text-slate-300">Kaynağı aç</Link>}
                  <button type="button" className="text-sm text-red-700 hover:underline dark:text-red-400" onClick={() => kullanici && window.confirm(`“${d.ad}” silinsin mi?`) && calistir(d.id, () => dosyaSil(kullanici.uid, d))}>Sil</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
