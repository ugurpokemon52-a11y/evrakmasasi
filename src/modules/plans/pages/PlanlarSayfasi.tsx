import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LinkButon, SayfaBasligi, Uyari } from '@/components/ui';
import { tarihTR } from '@/lib/format';
import { hataMesaji } from '@/lib/hatalar';
import { evrakSil, evraklariDinle, type EvrakKaydi } from '@/modules/documents/evrakServisi';
import { SABLONLAR, sablon } from '@/modules/documents/sablonlar';
import { planKopyala, planlariDinle, planSil } from '../planServisi';
import type { Plan } from '../types';

const KATEGORILER = ['Toplantı', 'Dilekçe', 'Tutanak', 'Planlama', 'Rehberlik', 'Özel eğitim', 'Kulüp ve etkinlik'] as const;

export default function PlanlarSayfasi() {
  const [planlar, setPlanlar] = useState<Plan[] | null>(null);
  const [evraklar, setEvraklar] = useState<EvrakKaydi[] | null>(null);
  const [hata, setHata] = useState('');

  useEffect(() => {
    const a = planlariDinle(setPlanlar, e => setHata(hataMesaji(e)));
    const b = evraklariDinle(setEvraklar, e => setHata(hataMesaji(e)));
    return () => { a(); b(); };
  }, []);

  const islem = async (f: () => Promise<unknown>) => { try { await f(); } catch (e) { setHata(hataMesaji(e)); } };

  return (
    <div>
      <SayfaBasligi baslik="Plan ve evrak" aciklama="Yıllık planlarını çalışma takvimine göre hazırla, günlük planları tek tıkla üret; tutanak ve formları doldurup Word, PDF ya da Excel olarak al."
        sag={<LinkButon to="/planlar/yeni" tur="vurgu">+ Yeni yıllık plan</LinkButon>} />
      {hata && <div className="mb-4"><Uyari tur="hata">{hata}</Uyari></div>}

      <section className="mb-10">
        <h2 className="mb-3 text-lg font-semibold text-slate-900 dark:text-white">Yıllık planlarım</h2>
        {planlar === null ? <p className="text-slate-500">Yükleniyor…</p> : planlar.length === 0 ? (
          <div className="kart text-center">
            <p className="text-slate-600 dark:text-slate-400">Henüz planın yok. Sınıf ve dersini seç; haftalar takvime göre kendiliğinden oluşsun.</p>
            <LinkButon to="/planlar/yeni" className="mt-4">İlk planımı oluştur</LinkButon>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {planlar.map(p => {
              const dolu = Object.values(p.haftalar ?? {}).filter(h => h.konu).length;
              return (
                <li key={p.id} className="kart flex flex-col">
                  <Link to={`/planlar/${p.id}`} className="flex-1">
                    <p className="text-sm text-slate-500">{p.egitimYili} · {p.sinif}. sınıf{p.sube ? ` · ${p.sube}` : ''}</p>
                    <h3 className="mt-0.5 text-lg font-semibold text-slate-900 hover:underline dark:text-white">{p.dersAdi}{p.acikLise && <span className="ml-2 rounded-full bg-vurgu-50 px-2 py-0.5 align-middle text-xs text-vurgu-700">Açık lise</span>}</h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Haftada {p.haftalikSaat} saat · {dolu} hafta dolu · {tarihTR(p.guncelleme)}</p>
                  </Link>
                  <div className="mt-3 flex gap-2 text-sm">
                    <Link to={`/planlar/${p.id}`} className="font-semibold text-marka-800 dark:text-marka-300">Aç</Link>
                    <button type="button" className="ml-auto text-slate-600 hover:underline dark:text-slate-300" onClick={() => islem(() => planKopyala(p))}>Kopyala</button>
                    <button type="button" className="text-red-700 hover:underline dark:text-red-400" onClick={() => window.confirm(`“${p.dersAdi}” planı silinsin mi?`) && islem(() => planSil(p.id))}>Sil</button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section id="evraklar" className="mb-10 scroll-mt-20">
        <h2 className="mb-1 text-lg font-semibold text-slate-900 dark:text-white">Evrak şablonları</h2>
        <p className="mb-4 text-sm text-slate-500">Formu doldur; okul, müdür ve senin bilgilerin belgeye kendiliğinden yazılır.</p>
        {KATEGORILER.map(k => {
          const l = SABLONLAR.filter(s => s.kategori === k);
          if (!l.length) return null;
          return (
            <div key={k} className="mb-5">
              <h3 className="mb-2 text-sm font-semibold tracking-wide text-slate-500">{k}</h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {l.map(s => (
                  <Link key={s.id} to={`/evrak/${s.id}`} className="kart transition-shadow hover:shadow-md">
                    <p className="font-semibold text-slate-900 dark:text-white">{s.ad}</p>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{s.aciklama}</p>
                    <p className="mt-2 text-xs font-medium text-vurgu-700 dark:text-vurgu-400">{s.bicimler.map(b => ({ docx: 'Word', pdf: 'PDF', xlsx: 'Excel' })[b]).join(' · ')}</p>
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-slate-900 dark:text-white">Kayıtlı evraklarım</h2>
        {evraklar === null ? <p className="text-slate-500">Yükleniyor…</p> : evraklar.length === 0 ? <p className="text-slate-500">Henüz kayıtlı evrak yok.</p> : (
          <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {evraklar.map(e => (
              <li key={e.id} className="flex items-center gap-3 px-4 py-3">
                <Link to={`/evrak/${e.tur}/${e.id}`} className="min-w-0 flex-1">
                  <p className="truncate font-medium text-slate-900 hover:underline dark:text-white">{e.baslik}</p>
                  <p className="text-sm text-slate-500">{sablon(e.tur)?.ad ?? e.tur} · {tarihTR(e.guncelleme)}</p>
                </Link>
                <button type="button" className="text-sm text-red-700 hover:underline dark:text-red-400" onClick={() => window.confirm('Evrak silinsin mi?') && islem(() => evrakSil(e.id))}>Sil</button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
