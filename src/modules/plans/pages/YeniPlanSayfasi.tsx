import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alan, Buton, SayfaBasligi, SecimAlani, Uyari } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { GUNLER } from '@/lib/format';
import { hataMesaji } from '@/lib/hatalar';
import { KADEMELER, type Kademe } from '@/types/kullanici';
import { mufredatiDagit } from '../dagit';
import { dersleriGetir, planOlustur } from '../planServisi';
import { belirliGunler, haftalar, takvim, TAKVIMLER, VARSAYILAN_YIL } from '../takvim';
import { VARSAYILAN_ARAC, VARSAYILAN_DEGERLENDIRME, VARSAYILAN_YONTEM, type HaftaIcerik, type MufredatDersi } from '../types';

const SINIFLAR: Record<Kademe, number[]> = { 'okul-oncesi': [0], ilkokul: [1, 2, 3, 4], ortaokul: [5, 6, 7, 8], lise: [9, 10, 11, 12], mesleki: [9, 10, 11, 12] };
const sinifAdi = (n: number) => (n === 0 ? 'Okul öncesi' : `${n}. sınıf`);

function Adim({ no, baslik, aktif, children }: { no: number; baslik: string; aktif: boolean; children: ReactNode }) {
  return (
    <section className={`kart ${aktif ? '' : 'opacity-60'}`} aria-current={aktif ? 'step' : undefined}>
      <h2 className="mb-3 flex items-center gap-3 font-semibold text-slate-900 dark:text-white">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-marka-900 text-sm text-white dark:bg-marka-600">{no}</span>{baslik}
      </h2>
      {children}
    </section>
  );
}

export default function YeniPlanSayfasi() {
  const { profil } = useAuth();
  const git = useNavigate();
  const [kademe, setKademe] = useState<Kademe>(profil?.kademe || 'lise');
  const [sinif, setSinif] = useState<number | null>(null);
  const [dersler, setDersler] = useState<MufredatDersi[] | null>(null);
  const [ornekMi, setOrnekMi] = useState(false);
  const [ders, setDers] = useState<MufredatDersi | 'ozel' | null>(null);
  const [ozelAd, setOzelAd] = useState('');
  const [saat, setSaat] = useState<number>(2);
  const [sube, setSube] = useState('');
  const [acikLise, setAcikLise] = useState(false);
  const [gunler, setGunler] = useState<number[]>([]);
  const [egitimYili, setEgitimYili] = useState(VARSAYILAN_YIL);
  const [hata, setHata] = useState('');
  const [yuk, setYuk] = useState(false);

  useEffect(() => {
    if (sinif === null) return;
    setDersler(null); setDers(null);
    dersleriGetir(kademe, sinif).then(r => { setDersler(r.dersler); setOrnekMi(r.ornekMi); }).catch(e => setHata(hataMesaji(e)));
  }, [kademe, sinif]);

  useEffect(() => { if (ders && ders !== 'ozel') setSaat(ders.haftalikSaatler[0] ?? 2); }, [ders]);

  const saatSecenekleri = useMemo(() => (ders && ders !== 'ozel' ? ders.haftalikSaatler : [1, 2, 3, 4, 5, 6, 8, 10]), [ders]);
  const dersAdi = ders === 'ozel' ? ozelAd.trim() : ders?.ad ?? '';

  // Ders günlerine haftalık saati dağıt (ör. 3 saat, 2 gün → 2 + 1)
  const dersGunleri = gunler.slice().sort().map((gun, i, d) => ({ gun, saat: Math.floor(saat / d.length) + (i < saat % d.length ? 1 : 0) })).filter(g => g.saat > 0);

  const olustur = async () => {
    if (!profil || sinif === null || !dersAdi) return;
    setHata(''); setYuk(true);
    try {
      const baslangic = acikLise ? `${egitimYili.slice(0, 4)}-10-01` : null;
      let hafta: Record<string, HaftaIcerik> = {};
      if (ders && ders !== 'ozel') hafta = mufredatiDagit(ders, saat, egitimYili, baslangic);
      else for (const h of haftalar(takvim(egitimYili), baslangic ?? undefined)) { const b = belirliGunler(h); if (h.no && b.length) hafta[h.bas] = { aciklama: b.join(', ') }; }
      const id = await planOlustur({
        dersId: ders && ders !== 'ozel' ? ders.id : null, dersAdi, sinif, kademe, alan: ders && ders !== 'ozel' ? ders.alan ?? '' : '', sube: sube.trim(),
        haftalikSaat: saat, egitimYili, baslangic, acikLise, ogretmenler: profil.adSoyad, dersGunleri, haftalar: hafta,
        sinavHaftalari: takvim(egitimYili).sinavHaftalari,
        varsayilan: {
          yontem: (ders !== 'ozel' && ders?.yontem) || VARSAYILAN_YONTEM, arac: (ders !== 'ozel' && ders?.arac) || VARSAYILAN_ARAC,
          degerlendirme: (ders !== 'ozel' && ders?.degerlendirme) || VARSAYILAN_DEGERLENDIRME
        },
        onayTarihi: takvim(egitimYili).baslangic
      });
      git(`/planlar/${id}`, { replace: true });
    } catch (e) { setHata(hataMesaji(e)); setYuk(false); }
  };

  return (
    <div className="mx-auto grid max-w-3xl gap-4">
      <Link to="/planlar" className="text-sm font-medium text-marka-800 hover:underline dark:text-marka-300">← Plan ve evrak</Link>
      <SayfaBasligi baslik="Yeni yıllık plan" aciklama="Sınıf seviyesi → ders → haftalık ders saati. Haftalar çalışma takvimine göre oluşur, konular müfredattan dağıtılır." />

      <Adim no={1} baslik="Sınıf seviyesi" aktif>
        <div className="grid gap-4 sm:grid-cols-2">
          <SecimAlani id="kademe" etiket="Kademe" value={kademe} onChange={e => { setKademe(e.target.value as Kademe); setSinif(null); }}>
            {KADEMELER.map(k => <option key={k.deger} value={k.deger}>{k.ad}</option>)}
          </SecimAlani>
          <SecimAlani id="yil" etiket="Eğitim öğretim yılı" value={egitimYili} onChange={e => setEgitimYili(e.target.value)}>
            {Object.keys(TAKVIMLER).map(y => <option key={y} value={y}>{y}</option>)}
          </SecimAlani>
        </div>
        <div className="mt-4 flex flex-wrap gap-2" role="radiogroup" aria-label="Sınıf">
          {SINIFLAR[kademe].map(n => (
            <button key={n} type="button" role="radio" aria-checked={sinif === n} onClick={() => setSinif(n)}
              className={`min-h-11 rounded-xl border px-4 font-semibold ${sinif === n ? 'border-marka-900 bg-marka-900 text-white dark:border-marka-500 dark:bg-marka-600' : 'border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'}`}>
              {sinifAdi(n)}
            </button>
          ))}
        </div>
      </Adim>

      <Adim no={2} baslik="Ders" aktif={sinif !== null}>
        {sinif === null ? <p className="text-sm text-slate-500">Önce sınıf seç.</p> : dersler === null ? <p className="text-sm text-slate-500">Dersler yükleniyor…</p> : (
          <div className="grid gap-2">
            {ornekMi && dersler.length > 0 && <Uyari tur="dikkat">Bu sınıftaki dersler uygulamayla gelen taslak müfredattır (MEB programı ve 2026-2027 plan kaynakları araştırılarak hazırlandı). Konu ve kazanımları resmi programla karşılaştır; gerekirse planı oluşturduktan sonra düzenle.</Uyari>}
            {dersler.map(d => (
              <label key={d.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${ders !== 'ozel' && ders?.id === d.id ? 'border-marka-600 bg-marka-50 dark:bg-slate-800' : 'border-slate-200 dark:border-slate-800'}`}>
                <input type="radio" name="ders" className="mt-1" checked={ders !== 'ozel' && ders?.id === d.id} onChange={() => setDers(d)} />
                <span><span className="font-semibold">{d.ad}</span><span className="block text-sm text-slate-500">{d.alan ? d.alan + ' · ' : ''}{d.uniteler.length} ünite · haftada {d.haftalikSaatler.join(' / ')} saat</span></span>
              </label>
            ))}
            <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${ders === 'ozel' ? 'border-marka-600 bg-marka-50 dark:bg-slate-800' : 'border-slate-200 dark:border-slate-800'}`}>
              <input type="radio" name="ders" className="mt-1" checked={ders === 'ozel'} onChange={() => setDers('ozel')} />
              <span><span className="font-semibold">Dersim listede yok</span><span className="block text-sm text-slate-500">Ders adını yaz; konuları sonra satır satır yapıştırırsın.</span></span>
            </label>
            {ders === 'ozel' && <Alan id="ozelAd" etiket="Ders adı" value={ozelAd} onChange={e => setOzelAd(e.target.value)} placeholder="ör. Oyun ve Oyuncak Atölyesi" />}
          </div>
        )}
      </Adim>

      <Adim no={3} baslik="Plan varyantı ve ayrıntılar" aktif={!!dersAdi}>
        <fieldset>
          <legend className="etiket">Haftalık ders saati</legend>
          <div className="flex flex-wrap gap-2">
            {saatSecenekleri.map(s => (
              <button key={s} type="button" onClick={() => setSaat(s)} aria-pressed={saat === s}
                className={`min-h-11 min-w-14 rounded-xl border px-3 font-semibold ${saat === s ? 'border-vurgu-500 bg-vurgu-500 text-white' : 'border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'}`}>{s} saat</button>
            ))}
          </div>
        </fieldset>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Alan id="sube" etiket="Şube (isteğe bağlı)" value={sube} onChange={e => setSube(e.target.value)} placeholder="ör. A, B" />
          {(kademe === 'lise' || kademe === 'mesleki') && (
            <label className="flex items-center gap-3 self-end rounded-xl border border-slate-200 p-3 dark:border-slate-800">
              <input type="checkbox" checked={acikLise} onChange={e => setAcikLise(e.target.checked)} />
              <span className="text-sm">Açık lise dersi <span className="text-slate-500">(1 Ekim'de başlar, başlığa “(AÇIK LİSE)” yazılır)</span></span>
            </label>
          )}
        </div>
        <fieldset className="mt-4">
          <legend className="etiket">Ders günleri <span className="font-normal text-slate-500">(günlük planlar için)</span></legend>
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3, 4, 5].map(g => (
              <label key={g} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3 text-sm ${gunler.includes(g) ? 'border-marka-600 bg-marka-50 dark:bg-slate-800' : 'border-slate-300 dark:border-slate-700'}`}>
                <input type="checkbox" checked={gunler.includes(g)} onChange={e => setGunler(e.target.checked ? [...gunler, g] : gunler.filter(x => x !== g))} />{GUNLER[g]}
              </label>
            ))}
          </div>
          {dersGunleri.length > 0 && <p className="mt-2 text-sm text-slate-500">{dersGunleri.map(g => `${GUNLER[g.gun]} ${g.saat} saat`).join(', ')}</p>}
        </fieldset>
        {hata && <div className="mt-4"><Uyari tur="hata">{hata}</Uyari></div>}
        <Buton type="button" tur="vurgu" className="mt-5" disabled={!dersAdi || sinif === null} yukleniyor={yuk} onClick={olustur}>Planı oluştur</Buton>
      </Adim>
    </div>
  );
}
