import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alan, Buton, SayfaYukleniyor, Uyari } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { GUNLER } from '@/lib/format';
import { hataMesaji } from '@/lib/hatalar';
import CiktiDugmeleri from '@/modules/documents/CiktiDugmeleri';
import { mufredatiDagit, satirlariDagit } from '../dagit';
import { gunlukPlanBelgesi, planHaftalari, yillikPlanBelgesi } from '../planBelgeleri';
import { dersGetir, planGuncelle, planiDinle } from '../planServisi';
import { belirliGunler, haftaEtiketi, type Hafta } from '../takvim';
import type { HaftaIcerik, Plan } from '../types';

const ALANLAR: [keyof HaftaIcerik, string, boolean][] = [
  ['unite', 'Ünite / tema', false], ['konu', 'Konu', true], ['kazanim', 'Kazanımlar / öğrenme çıktıları', true], ['sure', 'Süre (ders saati)', false],
  ['yontem', 'Yöntem ve teknikler', false], ['arac', 'Araç-gereç', false], ['degerlendirme', 'Değerlendirme', false], ['aciklama', 'Belirli gün ve haftalar / açıklama', true]
];

function HaftaKarti({ plan, h }: { plan: Plan; h: Hafta }) {
  const { profil } = useAuth();
  const kayitli = plan.haftalar[h.bas] ?? {};
  const [icerik, setIcerik] = useState<HaftaIcerik>(kayitli);
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [hata, setHata] = useState('');
  useEffect(() => { setIcerik(plan.haftalar[h.bas] ?? {}); }, [plan.haftalar, h.bas]);
  const sinav = plan.sinavHaftalari.includes(h.bas);

  const kaydet = async (yeni: HaftaIcerik) => {
    if (JSON.stringify(yeni) === JSON.stringify(kayitli)) return;
    setKaydediliyor(true); setHata('');
    try { await planGuncelle(plan.id, { [`haftalar.${h.bas}`]: yeni } as Partial<Plan>); } catch (e) { setHata(hataMesaji(e)); } finally { setKaydediliyor(false); }
  };

  return (
    <details className="group rounded-2xl border border-slate-200 bg-white open:shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3">
        <span className="shrink-0 font-bold whitespace-nowrap text-marka-900 dark:text-marka-300">{h.no}. hafta</span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs text-slate-500">{haftaEtiketi(h)} · {h.ay}{h.kismiTatil ? ` · ${h.kismiTatil}` : ''}</span>
          <span className="block truncate text-sm">{icerik.konu?.split('\n')[0] || <span className="text-slate-400">Konu girilmedi</span>}</span>
        </span>
        {sinav && <span className="rounded-full bg-vurgu-50 px-2 py-0.5 text-xs font-medium text-vurgu-700">Sınav</span>}
        {kaydediliyor && <span className="text-xs text-slate-400">Kaydediliyor…</span>}
        <span className="text-slate-400 transition-transform group-open:rotate-90">›</span>
      </summary>
      <div className="grid gap-3 border-t border-slate-100 px-4 py-4 sm:grid-cols-2 dark:border-slate-800">
        {ALANLAR.map(([ad, etiket, uzun]) => (
          <div key={ad} className={uzun ? 'sm:col-span-2' : ''}>
            <label htmlFor={`${h.bas}-${ad}`} className="etiket">{etiket}</label>
            {uzun
              ? <textarea id={`${h.bas}-${ad}`} className="girdi min-h-20" value={icerik[ad] ?? ''} placeholder={ad === 'aciklama' ? belirliGunler(h).join(', ') : ''} onChange={e => setIcerik({ ...icerik, [ad]: e.target.value })} onBlur={() => kaydet(icerik)} />
              : <input id={`${h.bas}-${ad}`} className="girdi" value={icerik[ad] ?? ''} placeholder={ad === 'sure' ? String(plan.haftalikSaat) : ad in plan.varsayilan ? plan.varsayilan[ad as keyof Plan['varsayilan']] : ''} onChange={e => setIcerik({ ...icerik, [ad]: e.target.value })} onBlur={() => kaydet(icerik)} />}
          </div>
        ))}
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" checked={sinav} onChange={e => planGuncelle(plan.id, { sinavHaftalari: e.target.checked ? [...plan.sinavHaftalari, h.bas] : plan.sinavHaftalari.filter(x => x !== h.bas) }).catch(x => setHata(hataMesaji(x)))} />
          Bu hafta yazılı sınav haftası
        </label>
        {hata && <div className="sm:col-span-2"><Uyari tur="hata">{hata}</Uyari></div>}
        <div className="border-t border-slate-100 pt-3 sm:col-span-2 dark:border-slate-800">
          <p className="mb-2 text-sm font-medium">Bu haftanın günlük planları {plan.dersGunleri.length ? `(${plan.dersGunleri.filter(g => h.dersGunleri.includes(g.gun)).map(g => GUNLER[g.gun]).join(', ') || 'ders günü tatil'})` : '(ders günü seçilmedi: tek plan)'}</p>
          {profil && <CiktiDugmeleri bicimler={['docx', 'pdf']} ek="günlük plan" tur="gunluk-plan" turAdi="Günlük plan" kaynak={{ tip: 'plan', id: plan.id }}
            belge={async () => { await kaydet(icerik); return gunlukPlanBelgesi({ ...plan, haftalar: { ...plan.haftalar, [h.bas]: icerik } }, h.bas, profil); }} />}
        </div>
      </div>
    </details>
  );
}

function Ayarlar({ plan }: { plan: Plan }) {
  const [t, setT] = useState(plan);
  const [durum, setDurum] = useState<{ tur: 'basari' | 'hata'; m: string } | null>(null);
  const [yuk, setYuk] = useState(false);
  useEffect(() => { setT(plan); }, [plan]);
  const kaydet = async () => {
    setYuk(true); setDurum(null);
    try {
      await planGuncelle(plan.id, { dersAdi: t.dersAdi, sube: t.sube, haftalikSaat: Number(t.haftalikSaat) || plan.haftalikSaat, acikLise: t.acikLise, baslangic: t.baslangic || null, ogretmenler: t.ogretmenler, onayTarihi: t.onayTarihi, varsayilan: t.varsayilan, dersGunleri: t.dersGunleri });
      setDurum({ tur: 'basari', m: 'Plan bilgileri kaydedildi.' });
    } catch (e) { setDurum({ tur: 'hata', m: hataMesaji(e) }); } finally { setYuk(false); }
  };
  const gunVar = (g: number) => t.dersGunleri.find(x => x.gun === g);
  return (
    <details className="kart">
      <summary className="cursor-pointer font-semibold text-slate-900 dark:text-white">Plan bilgileri ve varsayılanlar</summary>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Alan id="p-ders" etiket="Ders adı" value={t.dersAdi} onChange={e => setT({ ...t, dersAdi: e.target.value })} />
        <Alan id="p-sube" etiket="Şube" value={t.sube} onChange={e => setT({ ...t, sube: e.target.value })} />
        <Alan id="p-saat" etiket="Haftalık ders saati" type="number" min={1} max={40} value={t.haftalikSaat} onChange={e => setT({ ...t, haftalikSaat: Number(e.target.value) })} />
        <Alan id="p-bas" etiket="Plan başlangıcı (açık lise vb.)" type="date" value={t.baslangic ?? ''} onChange={e => setT({ ...t, baslangic: e.target.value || null })} />
        <div className="sm:col-span-2"><Alan id="p-ogr" etiket="İmza atacak öğretmenler (virgülle)" value={t.ogretmenler} onChange={e => setT({ ...t, ogretmenler: e.target.value })} /></div>
        <Alan id="p-onay" etiket="Onay tarihi" type="date" value={t.onayTarihi} onChange={e => setT({ ...t, onayTarihi: e.target.value })} />
        <label className="flex items-center gap-3 self-end rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-800"><input type="checkbox" checked={t.acikLise} onChange={e => setT({ ...t, acikLise: e.target.checked })} />Açık lise</label>
        <Alan id="p-yon" etiket="Varsayılan yöntem ve teknikler" value={t.varsayilan.yontem} onChange={e => setT({ ...t, varsayilan: { ...t.varsayilan, yontem: e.target.value } })} />
        <Alan id="p-arac" etiket="Varsayılan araç-gereç" value={t.varsayilan.arac} onChange={e => setT({ ...t, varsayilan: { ...t.varsayilan, arac: e.target.value } })} />
        <div className="sm:col-span-2"><Alan id="p-deg" etiket="Varsayılan değerlendirme" value={t.varsayilan.degerlendirme} onChange={e => setT({ ...t, varsayilan: { ...t.varsayilan, degerlendirme: e.target.value } })} /></div>
        <fieldset className="sm:col-span-2">
          <legend className="etiket">Ders günleri ve saatleri</legend>
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3, 4, 5].map(g => (
              <span key={g} className="flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700">
                <input type="checkbox" aria-label={GUNLER[g]} checked={!!gunVar(g)} onChange={e => setT({ ...t, dersGunleri: e.target.checked ? [...t.dersGunleri, { gun: g, saat: 1 }].sort((a, b) => a.gun - b.gun) : t.dersGunleri.filter(x => x.gun !== g) })} />
                {GUNLER[g]}
                {gunVar(g) && <input type="number" min={1} max={10} aria-label={`${GUNLER[g]} saat`} className="w-14 rounded-lg border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-900" value={gunVar(g)!.saat} onChange={e => setT({ ...t, dersGunleri: t.dersGunleri.map(x => (x.gun === g ? { ...x, saat: Number(e.target.value) || 1 } : x)) })} />}
              </span>
            ))}
          </div>
        </fieldset>
      </div>
      {durum && <div className="mt-4"><Uyari tur={durum.tur}>{durum.m}</Uyari></div>}
      <Buton type="button" className="mt-4" yukleniyor={yuk} onClick={kaydet}>Bilgileri kaydet</Buton>
    </details>
  );
}

function Araclar({ plan, ders }: { plan: Plan; ders: Plan['dersId'] }) {
  const [yapistirAcik, setYapistirAcik] = useState(false);
  const [metin, setMetin] = useState('');
  const [baslangic, setBaslangic] = useState(0);
  const [ustune, setUstune] = useState(true);
  const [durum, setDurum] = useState<{ tur: 'basari' | 'hata' | 'dikkat'; m: string } | null>(null);
  const dersHaftalari = planHaftalari(plan).filter(h => h.no);
  const calistir = async (f: () => Promise<string>) => { setDurum(null); try { setDurum({ tur: 'basari', m: await f() }); } catch (e) { setDurum({ tur: 'hata', m: hataMesaji(e) }); } };

  return (
    <div className="kart">
      <h2 className="mb-3 font-semibold text-slate-900 dark:text-white">Hızlı doldur</h2>
      <div className="flex flex-wrap gap-2">
        {ders && <Buton type="button" tur="ikincil" onClick={() => window.confirm('Bütün haftalar müfredata göre yeniden dağıtılacak; elle yaptığın değişiklikler silinir. Devam edilsin mi?') && calistir(async () => {
          const d = await dersGetir(ders); if (!d) throw new Error('Müfredat bulunamadı.');
          await planGuncelle(plan.id, { haftalar: mufredatiDagit(d, plan.haftalikSaat, plan.egitimYili, plan.baslangic) });
          return 'Konular müfredattan yeniden dağıtıldı.';
        })}>Müfredattan yeniden dağıt</Buton>}
        <Buton type="button" tur="ikincil" onClick={() => setYapistirAcik(!yapistirAcik)}>Konuları yapıştır</Buton>
        <Buton type="button" tur="ikincil" onClick={() => calistir(async () => {
          const yeni = { ...plan.haftalar }; let n = 0;
          for (const h of dersHaftalari) { const b = belirliGunler(h); if (b.length && !yeni[h.bas]?.aciklama) { yeni[h.bas] = { ...yeni[h.bas], aciklama: b.join(', ') }; n++; } }
          await planGuncelle(plan.id, { haftalar: yeni });
          return `${n} haftaya belirli gün ve haftalar eklendi.`;
        })}>Belirli gün ve haftaları ekle</Buton>
      </div>
      {yapistirAcik && (
        <div className="mt-4 grid gap-3">
          <p className="text-sm text-slate-600 dark:text-slate-400">Her satır bir haftaya yazılır. Sütunları <b>|</b> ya da sekmeyle ayır: <code>Ünite | Konu | Kazanım</code>. Excel'den üç sütunu kopyalayıp yapıştırabilirsin.</p>
          <textarea className="girdi min-h-40" aria-label="Konular" value={metin} onChange={e => setMetin(e.target.value)} placeholder="Ruh Sağlığının Temelleri | Ruh sağlığının tanımı | Ruh sağlığı kavramını açıklar." />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm"><span className="etiket">Başlanacak hafta</span>
              <select className="girdi" value={baslangic} onChange={e => setBaslangic(Number(e.target.value))}>{dersHaftalari.map((h, i) => <option key={h.bas} value={i}>{h.no}. hafta ({haftaEtiketi(h)})</option>)}</select>
            </label>
            <label className="flex items-center gap-2 self-end text-sm"><input type="checkbox" checked={!ustune} onChange={e => setUstune(!e.target.checked)} />Dolu haftaları atla</label>
          </div>
          <Buton type="button" className="justify-self-start" onClick={() => calistir(async () => {
            const r = satirlariDagit(metin, dersHaftalari.map(h => h.bas), plan.haftalar, baslangic, ustune);
            await planGuncelle(plan.id, { haftalar: r.haftalar });
            setMetin(''); setYapistirAcik(false);
            return `${r.yerlesen} satır haftalara dağıtıldı${r.yerlesen < r.toplam ? ` (${r.toplam - r.yerlesen} satır için hafta kalmadı)` : ''}.`;
          })}>Haftalara dağıt</Buton>
        </div>
      )}
      {durum && <div className="mt-3"><Uyari tur={durum.tur}>{durum.m}</Uyari></div>}
    </div>
  );
}

export default function PlanDuzenleSayfasi() {
  const { planId = '' } = useParams();
  const { profil } = useAuth();
  const [plan, setPlan] = useState<Plan | null | undefined>(undefined);
  const [hata, setHata] = useState('');
  useEffect(() => planiDinle(planId, setPlan, e => setHata(hataMesaji(e))), [planId]);
  const hs = useMemo(() => (plan ? planHaftalari(plan) : []), [plan]);

  if (hata) return <Uyari tur="hata">{hata}</Uyari>;
  if (plan === undefined || !profil) return <SayfaYukleniyor />;
  if (plan === null) return <Uyari tur="hata">Plan bulunamadı. <Link to="/planlar" className="underline">Planlara dön</Link></Uyari>;
  const dolu = hs.filter(h => h.no && plan.haftalar[h.bas]?.konu).length;
  const dersHaftasi = hs.filter(h => h.no).length;

  return (
    <div className="mx-auto grid max-w-4xl gap-4">
      <Link to="/planlar" className="text-sm font-medium text-marka-800 hover:underline dark:text-marka-300">← Plan ve evrak</Link>
      <div>
        <p className="text-sm text-slate-500">{plan.egitimYili} · {plan.sinif}. sınıf{plan.sube ? ` · ${plan.sube} şubesi` : ''} · haftada {plan.haftalikSaat} saat</p>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">{plan.dersAdi}{plan.acikLise && ' (Açık lise)'}</h1>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"><div className="h-full rounded-full bg-vurgu-500" style={{ width: `${(dolu / Math.max(1, dersHaftasi)) * 100}%` }} /></div>
        <p className="mt-1 text-sm text-slate-500">{dersHaftasi} ders haftasının {dolu} tanesinde konu var</p>
      </div>

      <div className="kart">
        <h2 className="mb-1 font-semibold text-slate-900 dark:text-white">Yıllık planı al</h2>
        <p className="mb-3 text-sm text-slate-500">Yatay A4, “Uygundur” ve müdür imza alanıyla.</p>
        <CiktiDugmeleri bicimler={['docx', 'xlsx', 'pdf']} tur="yillik-plan" turAdi="Yıllık plan" kaynak={{ tip: 'plan', id: plan.id }} belge={() => yillikPlanBelgesi(plan, profil)} />
      </div>

      <Ayarlar plan={plan} />
      <Araclar plan={plan} ders={plan.dersId} />

      <section className="grid gap-2">
        <h2 className="mt-2 font-semibold text-slate-900 dark:text-white">Haftalar</h2>
        {hs.map(h => h.tatil
          ? <div key={h.bas} className="rounded-2xl border border-vurgu-100 bg-vurgu-50 px-4 py-3 text-sm font-semibold text-vurgu-700 dark:border-vurgu-700/30 dark:bg-vurgu-700/10 dark:text-vurgu-400">{h.tatil} · {haftaEtiketi(h)}</div>
          : <HaftaKarti key={h.bas} plan={plan} h={h} />)}
      </section>
    </div>
  );
}
