import { useEffect, useMemo, useState } from 'react';
import { Alan, Buton, SecimAlani, Uyari } from '@/components/ui';
import { GUNLER, isoGun, tarihTR } from '@/lib/format';
import { hataMesaji } from '@/lib/hatalar';
import CiktiDugmeleri from '@/modules/documents/CiktiDugmeleri';
import { aylikRehberlikBelgesi, gunlukRehberlikBelgesi } from '../belgeler';
import { useStaj } from '../ortak';
import { ayAdi, ayGunleri, buAy, egitimAylari, kaydet, sil, useKoleksiyon } from '../servis';
import { AYLIK_SORULAR, type AylikForm, type Isletme, type Ziyaret } from '../types';

const VARSAYILAN_CALISMA = 'İşletmede eğitim gören öğrencilerin çalışmaları yerinde izlendi. Eğitici personel ile öğrencilerin gelişimi hakkında görüşüldü. Öğrencilerin devam durumu ve iş sağlığı ve güvenliği önlemleri kontrol edildi.';

function ZiyaretFormu({ z, kapat }: { z: Omit<Ziyaret, 'id'> & { id?: string }; kapat: () => void }) {
  const { isletmeler, ogrenciler } = useStaj();
  const [f, setF] = useState(z);
  const [hata, setHata] = useState('');
  const [yuk, setYuk] = useState(false);
  const isl = ogrenciler.filter(o => o.isletmeId === f.isletmeId);
  return (
    <div className="kart grid gap-3 border-marka-300 sm:grid-cols-2 dark:border-marka-800">
      <h3 className="font-semibold sm:col-span-2">{z.id ? 'Rehberlik formunu düzenle' : 'Günlük rehberlik formu'}</h3>
      <Alan id="z-tarih" etiket="Tarih" type="date" value={f.tarih} onChange={e => setF({ ...f, tarih: e.target.value })} />
      <Alan id="z-saat" etiket="Saat" value={f.saat} placeholder="09.00-10.30" onChange={e => setF({ ...f, saat: e.target.value })} />
      <div className="sm:col-span-2">
        <SecimAlani id="z-isl" etiket="İşletme" value={f.isletmeId} onChange={e => setF({ ...f, isletmeId: e.target.value, ogrenciler: ogrenciler.filter(o => o.isletmeId === e.target.value).map(o => o.id) })}>
          {isletmeler.map(i => <option key={i.id} value={i.id}>{i.ad}</option>)}
        </SecimAlani>
      </div>
      <fieldset className="sm:col-span-2"><legend className="etiket">Görüşülen öğrenciler</legend>
        <div className="flex flex-wrap gap-2">{isl.length ? isl.map(o => (
          <label key={o.id} className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700"><input type="checkbox" checked={f.ogrenciler.includes(o.id)} onChange={e => setF({ ...f, ogrenciler: e.target.checked ? [...f.ogrenciler, o.id] : f.ogrenciler.filter(x => x !== o.id) })} />{o.ad}</label>
        )) : <span className="text-sm text-slate-500">Bu işletmede öğrenci yok.</span>}</div>
      </fieldset>
      {([['calismalar', 'Yapılan çalışmalar'], ['gozlem', 'Gözlemler / öğrencilerin durumu'], ['sorun', 'Karşılaşılan sorunlar'], ['cozum', 'Alınan önlemler / öneriler']] as const).map(([k, et]) => (
        <label key={k} className="sm:col-span-2"><span className="etiket">{et}</span><textarea className="girdi min-h-20" value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} /></label>
      ))}
      {hata && <div className="sm:col-span-2"><Uyari tur="hata">{hata}</Uyari></div>}
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <Buton type="button" yukleniyor={yuk} onClick={async () => {
          if (!f.isletmeId || !f.tarih) return setHata('Tarih ve işletme seç.');
          setYuk(true);
          try { const { id, ...v } = f; await kaydet('stajZiyaret', id ?? null, v); kapat(); } catch (e) { setHata(hataMesaji(e)); setYuk(false); }
        }}>Kaydet</Buton>
        <Buton type="button" tur="hayalet" onClick={kapat}>Vazgeç</Buton>
        {z.id && <Buton type="button" tur="tehlike" className="ml-auto" onClick={() => window.confirm('Form silinsin mi?') && sil('stajZiyaret', z.id!).then(kapat).catch(e => setHata(hataMesaji(e)))}>Sil</Buton>}
      </div>
    </div>
  );
}

function AylikFormu({ ay, i, mevcut }: { ay: string; i: Isletme; mevcut?: AylikForm }) {
  const [c, setC] = useState<Record<string, string>>(mevcut?.cevaplar ?? {});
  const [durum, setDurum] = useState('');
  useEffect(() => { setC(mevcut?.cevaplar ?? {}); }, [mevcut, ay, i.id]);
  return (
    <div className="grid gap-3">
      {AYLIK_SORULAR.map((s, n) => (
        <label key={s.id}><span className="etiket">{n + 1}. {s.soru}</span><textarea className="girdi min-h-16" value={c[s.id] ?? ''} onChange={e => setC({ ...c, [s.id]: e.target.value })} /></label>
      ))}
      <div className="flex items-center gap-3">
        <Buton type="button" onClick={() => kaydet('stajAylik', `${ay}_${i.id}`, { ay, isletmeId: i.id, cevaplar: c }).then(() => setDurum('Kaydedildi.')).catch(e => setDurum(hataMesaji(e)))}>Kaydet</Buton>
        {durum && <span className="text-sm text-slate-500">{durum}</span>}
      </div>
    </div>
  );
}

export default function RehberlikSekmesi() {
  const { isletmeler, ogrenciler, profil, ayar, isletme } = useStaj();
  const [ay, setAy] = useState(buAy());
  const [form, setForm] = useState<(Omit<Ziyaret, 'id'> & { id?: string }) | null>(null);
  const [aylikIsl, setAylikIsl] = useState(isletmeler[0]?.id ?? '');
  const { veri: ziyaretler } = useKoleksiyon<Ziyaret>('stajZiyaret');
  const { veri: aylik } = useKoleksiyon<AylikForm>('stajAylik');

  /** Koordinatörlük günlerinden üretilen form yuvaları */
  const yuvalar = useMemo(() => isletmeler.flatMap(i => ayGunleri(ay, i.koordinatorlukGunleri).map(g => ({ ...g, i, z: ziyaretler?.find(z => z.isletmeId === i.id && z.tarih === g.tarih) })))
    .sort((a, b) => a.tarih.localeCompare(b.tarih) || a.i.ad.localeCompare(b.i.ad, 'tr')), [isletmeler, ay, ziyaretler]);
  const ekstra = (ziyaretler ?? []).filter(z => z.tarih.startsWith(ay) && !yuvalar.some(y => y.z?.id === z.id));
  const doldurulan = (ziyaretler ?? []).filter(z => z.tarih.startsWith(ay)).sort((a, b) => a.tarih.localeCompare(b.tarih));
  const yeni = (tarih: string, i: Isletme) => setForm({ tarih, isletmeId: i.id, saat: '', ogrenciler: ogrenciler.filter(o => o.isletmeId === i.id).map(o => o.id), calismalar: VARSAYILAN_CALISMA, gozlem: '', sorun: '', cozum: '' });
  const ai = isletme(aylikIsl);

  return (
    <div className="grid gap-5">
      <div className="kart grid gap-3 sm:grid-cols-2">
        <SecimAlani id="r-ay" etiket="Ay" value={ay} onChange={e => { setAy(e.target.value); setForm(null); }}>{egitimAylari().map(a => <option key={a.v} value={a.v}>{a.ad}</option>)}</SecimAlani>
        <p className="self-end text-sm text-slate-500">Form yuvaları işletmelerin koordinatörlük günlerine göre oluşur. {yuvalar.filter(y => y.z).length}/{yuvalar.filter(y => !y.tatil).length} yuva dolu.</p>
      </div>

      <section className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Günlük rehberlik formları</h2>
          <div className="flex flex-wrap gap-2">
            <Buton type="button" tur="ikincil" className="min-h-10" onClick={() => isletmeler[0] && yeni(isoGun(), isletmeler[0])}>+ Ek ziyaret</Buton>
          </div>
        </div>
        {form && <ZiyaretFormu z={form} kapat={() => setForm(null)} />}
        {!yuvalar.length && !ekstra.length ? <Uyari tur="bilgi">Bu ay için koordinatörlük günü yok. İşletmelerin koordinatörlük günlerini “İşletmeler” sekmesinden seç.</Uyari> : (
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {yuvalar.map(y => (
              <li key={`${y.tarih}-${y.i.id}`}>
                <button type="button" disabled={!!y.tatil} onClick={() => (y.z ? setForm(y.z) : yeni(y.tarih, y.i))}
                  className={`w-full rounded-xl border p-3 text-left disabled:opacity-60 ${y.z ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/40' : 'border-slate-200 bg-white hover:border-marka-400 dark:border-slate-800 dark:bg-slate-900'}`}>
                  <span className="block text-sm font-semibold">{tarihTR(y.tarih)} {GUNLER[y.hafta]}</span>
                  <span className="block truncate text-sm">{y.i.ad}</span>
                  <span className={`text-xs font-medium ${y.z ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-500'}`}>{y.tatil ? y.tatil : y.z ? 'Dolduruldu' : 'Doldurulmadı — dokun'}</span>
                </button>
              </li>
            ))}
            {ekstra.map(z => (
              <li key={z.id}><button type="button" onClick={() => setForm(z)} className="w-full rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-left dark:border-emerald-900 dark:bg-emerald-950/40">
                <span className="block text-sm font-semibold">{tarihTR(z.tarih)} · ek ziyaret</span><span className="block truncate text-sm">{isletme(z.isletmeId)?.ad}</span><span className="text-xs text-emerald-700">Dolduruldu</span>
              </button></li>
            ))}
          </ul>
        )}
        {doldurulan.length > 0 && (
          <div className="kart"><p className="mb-2 text-sm font-semibold">{ayAdi(ay)} ayının {doldurulan.length} günlük rehberlik formu</p>
            <CiktiDugmeleri bicimler={['docx', 'pdf', 'xlsx']} tur="staj-gunluk-rehberlik" turAdi="Günlük rehberlik formu" kaynak={null}
              belge={() => gunlukRehberlikBelgesi(doldurulan.flatMap(z => { const i = isletme(z.isletmeId); return i ? [{ z, i }] : []; }), ogrenciler, profil, `${ayAdi(ay)} Günlük Rehberlik Formları`)} />
          </div>
        )}
      </section>

      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">Aylık rehberlik formu</h2>
        <div className="kart grid gap-4">
          <SecimAlani id="r-ai" etiket="İşletme" value={aylikIsl} onChange={e => setAylikIsl(e.target.value)}>{isletmeler.map(i => <option key={i.id} value={i.id}>{i.ad}{aylik?.some(a => a.id === `${ay}_${i.id}`) ? ' ✓' : ''}</option>)}</SecimAlani>
          {ai && <AylikFormu ay={ay} i={ai} mevcut={aylik?.find(a => a.id === `${ay}_${ai.id}`)} />}
        </div>
        <div className="kart"><p className="mb-2 text-sm font-semibold">{ayAdi(ay)} ayının doldurulan aylık formları ({(aylik ?? []).filter(a => a.ay === ay).length})</p>
          <CiktiDugmeleri bicimler={['docx', 'pdf', 'xlsx']} tur="staj-aylik-rehberlik" turAdi="Aylık rehberlik formu" kaynak={null}
            belge={() => {
              const l = (aylik ?? []).filter(a => a.ay === ay).flatMap(f => { const i = isletme(f.isletmeId); return i ? [{ f, i }] : []; });
              if (!l.length) throw new Error('Bu ay için kaydedilmiş aylık form yok.');
              return aylikRehberlikBelgesi(l, ziyaretler ?? [], ay, profil, ayar);
            }} />
        </div>
      </section>
    </div>
  );
}
