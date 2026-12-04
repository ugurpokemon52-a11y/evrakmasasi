import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Buton, LinkButon, SayfaBasligi, SayfaYukleniyor, SecimAlani, Uyari } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { egitimYili, tarihTR } from '@/lib/format';
import { hataMesaji } from '@/lib/hatalar';
import CiktiDugmeleri from '@/modules/documents/CiktiDugmeleri';
import { blobIndir, blobKaydetVeIndir } from '@/modules/documents/dosyaServisi';
import { dosyaAdi } from '@/modules/documents/model';
import { dersleriGetir } from '@/modules/plans/planServisi';
import type { MufredatDersi } from '@/modules/plans/types';
import { KADEMELER, type Kademe } from '@/types/kullanici';
import { dengeliDagit, notIceAktar, notSablonu, raporBelgesi, raporExcel, raporHesapla, toplamPuan } from '../analiz';
import { sinavDinle, sinavKaydet, sinavlariDinle, sinavSil } from '../servis';
import type { Sinav } from '../types';

const ADIMLAR = ['Sınıf ve ders', 'Sınav', 'Puan ve kazanım', 'Not girişi', 'Rapor'];
const SINAV_ADLARI = ['1. Dönem 1. Yazılı', '1. Dönem 2. Yazılı', '2. Dönem 1. Yazılı', '2. Dönem 2. Yazılı', 'Ortak Sınav', 'Uygulama Sınavı', 'Deneme Sınavı'];
const SINIFLAR: Record<Kademe, number[]> = { 'okul-oncesi': [0], ilkokul: [1, 2, 3, 4], ortaokul: [5, 6, 7, 8], lise: [9, 10, 11, 12], mesleki: [9, 10, 11, 12] };
const yeniId = () => Math.random().toString(36).slice(2, 9);
const f1 = (x: number) => x.toLocaleString('tr-TR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });

export function SinavListesi() {
  const [l, setL] = useState<Sinav[] | null>(null);
  const [hata, setHata] = useState('');
  useEffect(() => sinavlariDinle(setL, e => setHata(hataMesaji(e))), []);
  return (
    <div>
      <SayfaBasligi baslik="Sınav analizi" aciklama="Soruları kazanımlarla eşleştir, notları gir; kazanım ve soru bazında başarıyı gör, Excel ve PDF rapor al." sag={<LinkButon to="/sinav-analizi/yeni" tur="vurgu">+ Yeni sınav analizi</LinkButon>} />
      {hata && <Uyari tur="hata">{hata}</Uyari>}
      {l === null ? <p className="text-slate-500">Yükleniyor…</p> : l.length === 0 ? (
        <div className="kart text-center"><p className="text-slate-600 dark:text-slate-400">Henüz sınav analizin yok.</p><LinkButon to="/sinav-analizi/yeni" className="mt-4">İlk analizi başlat</LinkButon></div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {l.map(s => {
            const r = raporHesapla(s);
            return (
              <li key={s.id} className="kart">
                <Link to={`/sinav-analizi/${s.id}`} className="block">
                  <p className="text-sm text-slate-500">{s.sinif}. sınıf{s.sube ? ` / ${s.sube}` : ''} · {s.dersAdi}</p>
                  <h3 className="text-lg font-semibold hover:underline">{s.ad}</h3>
                  <p className="text-sm text-slate-500">{s.sorular.length} soru · {s.ogrenciler.length} öğrenci · ort. {f1(r.ortalama)} · {tarihTR(s.guncelleme)}</p>
                </Link>
                <button type="button" className="mt-2 text-sm text-red-700 hover:underline dark:text-red-400" onClick={() => window.confirm(`“${s.ad}” silinsin mi?`) && sinavSil(s.id).catch(e => setHata(hataMesaji(e)))}>Sil</button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function bosSinav(kademe: Kademe | ''): Sinav {
  return { id: 'yeni', ad: '1. Dönem 1. Yazılı', egitimYili: egitimYili(), kademe: kademe || 'lise', sinif: 9, sube: '', dersId: null, dersAdi: '', kazanimlar: [], sorular: dengeliDagit(10).map(puan => ({ puan, kazanimlar: [] })), ogrenciler: [], puanlar: {}, basariSiniri: 50, adim: 0 };
}

/* ---------- Adım 1 ---------- */
function Adim1({ s, setS }: { s: Sinav; setS: (x: Sinav) => void }) {
  const [dersler, setDersler] = useState<MufredatDersi[]>([]);
  const [kazMetin, setKazMetin] = useState(s.kazanimlar.map(k => k.metin).join('\n'));
  useEffect(() => { dersleriGetir(s.kademe || 'lise', s.sinif).then(r => setDersler(r.dersler)).catch(() => setDersler([])); }, [s.kademe, s.sinif]);
  const kazanimlariAyarla = (metin: string) => {
    setKazMetin(metin);
    const satir = metin.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
    // Var olan kazanımların kimliğini koru (soru eşleşmeleri bozulmasın)
    setS({ ...s, kazanimlar: satir.map((m, i) => ({ id: s.kazanimlar.find(k => k.metin === m)?.id ?? s.kazanimlar[i]?.id ?? yeniId(), metin: m })) });
  };
  return (
    <div className="kart grid gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <SecimAlani id="kademe" etiket="Kademe" value={s.kademe} onChange={e => setS({ ...s, kademe: e.target.value as Kademe, sinif: SINIFLAR[e.target.value as Kademe][0] })}>{KADEMELER.map(k => <option key={k.deger} value={k.deger}>{k.ad}</option>)}</SecimAlani>
        <SecimAlani id="sinif" etiket="Sınıf" value={s.sinif} onChange={e => setS({ ...s, sinif: Number(e.target.value) })}>{SINIFLAR[s.kademe || 'lise'].map(n => <option key={n} value={n}>{n === 0 ? 'Okul öncesi' : `${n}. sınıf`}</option>)}</SecimAlani>
        <label><span className="etiket">Şube</span><input className="girdi" value={s.sube} onChange={e => setS({ ...s, sube: e.target.value })} placeholder="ör. A" /></label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SecimAlani id="ders" etiket="Ders (müfredattan)" value={s.dersId ?? ''} onChange={e => {
          const d = dersler.find(x => x.id === e.target.value);
          if (!d) { setS({ ...s, dersId: null }); return; }
          const k = d.uniteler.flatMap(u => u.konular.flatMap(kk => kk.kazanimlar.map(x => (x.kod ? x.kod + ' ' : '') + x.metin)));
          setKazMetin(k.join('\n'));
          setS({ ...s, dersId: d.id, dersAdi: d.ad, kazanimlar: k.map(m => ({ id: yeniId(), metin: m })), sorular: s.sorular.map(q => ({ ...q, kazanimlar: [] })) });
        }}>
          <option value="">Listede yok / elle yazacağım</option>
          {dersler.map(d => <option key={d.id} value={d.id}>{d.ad}{d.ornek ? ' (örnek)' : ''}</option>)}
        </SecimAlani>
        <label><span className="etiket">Ders adı</span><input className="girdi" value={s.dersAdi} onChange={e => setS({ ...s, dersAdi: e.target.value })} /></label>
      </div>
      <label>
        <span className="etiket">Kazanımlar ({s.kazanimlar.length}) — her satıra bir kazanım</span>
        <textarea className="girdi min-h-40" value={kazMetin} onChange={e => kazanimlariAyarla(e.target.value)} placeholder="Ruh sağlığı kavramını açıklar." />
        <span className="mt-1 block text-sm text-slate-500">Müfredattan seçince ders kazanımlarının tamamı gelir; sınavda ölçülmeyenleri silebilirsin.</span>
      </label>
    </div>
  );
}

/* ---------- Adım 3: puan ve kazanım ---------- */
function Adim3({ s, setS }: { s: Sinav; setS: (x: Sinav) => void }) {
  const toplam = toplamPuan(s);
  const kNo = (i: number) => `K${i + 1}`;
  const soruDegis = (i: number, d: Partial<Sinav['sorular'][number]>) => setS({ ...s, sorular: s.sorular.map((q, k) => (k === i ? { ...q, ...d } : q)) });
  return (
    <div className="grid gap-4">
      <div className={`sticky top-16 z-10 flex flex-wrap items-center gap-3 rounded-2xl border p-3 ${toplam === 100 ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/60' : 'border-vurgu-100 bg-vurgu-50 dark:border-vurgu-700/40 dark:bg-slate-900'}`}>
        <span className="text-lg font-bold">Toplam: {toplam} / 100</span>
        {toplam !== 100 && <span className="text-sm">{toplam < 100 ? `${100 - toplam} puan eksik` : `${toplam - 100} puan fazla`}</span>}
        <Buton type="button" tur="ikincil" className="ml-auto min-h-10" onClick={() => setS({ ...s, sorular: dengeliDagit(s.sorular.length).map((puan, i) => ({ ...s.sorular[i], puan })) })}>Dengeli dağıt</Buton>
      </div>
      {s.kazanimlar.length > 0 && (
        <details className="kart text-sm"><summary className="cursor-pointer font-semibold">Kazanım kodları ({s.kazanimlar.length})</summary>
          <ol className="mt-2 grid gap-1">{s.kazanimlar.map((k, i) => <li key={k.id}><b>{kNo(i)}</b> {k.metin}</li>)}</ol>
        </details>
      )}
      <div className="grid gap-2">
        {s.sorular.map((q, i) => (
          <div key={i} className="kart grid gap-2 p-3 sm:grid-cols-[auto_8.5rem_1fr] sm:items-center">
            <span className="font-bold text-marka-900 dark:text-marka-300">{i + 1}. soru</span>
            <label className="flex items-center gap-2 text-sm"><input type="number" min={0} max={100} aria-label={`${i + 1}. soru puanı`} className="w-20 rounded-lg border border-slate-300 px-2 py-2 dark:border-slate-700 dark:bg-slate-900" value={q.puan} onChange={e => soruDegis(i, { puan: Math.max(0, Number(e.target.value) || 0) })} />puan</label>
            <div className="flex flex-wrap gap-1" role="group" aria-label={`${i + 1}. sorunun kazanımları`}>
              {s.kazanimlar.length === 0 && <span className="text-sm text-slate-500">Kazanım eklenmedi (1. adım)</span>}
              {s.kazanimlar.map((k, j) => {
                const sec = q.kazanimlar.includes(k.id);
                return <button key={k.id} type="button" title={k.metin} aria-pressed={sec} onClick={() => soruDegis(i, { kazanimlar: sec ? q.kazanimlar.filter(x => x !== k.id) : [...q.kazanimlar, k.id] })}
                  className={`min-h-9 rounded-lg border px-2 text-xs font-semibold ${sec ? 'border-marka-900 bg-marka-900 text-white dark:border-marka-500 dark:bg-marka-600' : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300'}`}>{kNo(j)}</button>;
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Adım 4: not girişi ---------- */
function Adim4({ s, setS }: { s: Sinav; setS: (x: Sinav) => void }) {
  const [liste, setListe] = useState('');
  const [durum, setDurum] = useState<{ tur: 'basari' | 'hata' | 'dikkat'; m: string } | null>(null);
  const tablo = useRef<HTMLTableElement>(null);
  const odak = (r: number, c: number) => (tablo.current?.querySelector(`input[data-r="${r}"][data-c="${c}"]`) as HTMLInputElement | null)?.focus();
  const tus = (e: KeyboardEvent<HTMLInputElement>, r: number, c: number) => {
    const y: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], Enter: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    const d = y[e.key];
    if (!d) return;
    const el = e.currentTarget;
    if ((e.key === 'ArrowLeft' && el.selectionStart !== 0) || (e.key === 'ArrowRight' && el.selectionEnd !== el.value.length)) return;
    e.preventDefault(); odak(r + d[0], c + d[1]);
  };
  const puanYaz = (oid: string, i: number, v: string) => {
    const p = [...(s.puanlar[oid] ?? s.sorular.map(() => null))];
    while (p.length < s.sorular.length) p.push(null);
    const n = v === '' ? null : Number(v.replace(',', '.'));
    p[i] = n === null || Number.isNaN(n) ? null : Math.max(0, Math.min(s.sorular[i].puan, n));
    setS({ ...s, puanlar: { ...s.puanlar, [oid]: p } });
  };
  const ekle = () => {
    const yeni = liste.split(/\r?\n/).map(x => x.trim()).filter(Boolean).map(x => {
      const m = x.match(/^(\d+)[\s.\t;,-]+(.+)$/);
      return { id: yeniId(), no: m ? m[1] : '', ad: (m ? m[2] : x).replace(/\t/g, ' ').trim(), girmedi: false };
    });
    setS({ ...s, ogrenciler: [...s.ogrenciler, ...yeni] }); setListe(''); setDurum({ tur: 'basari', m: `${yeni.length} öğrenci eklendi.` });
  };
  return (
    <div className="grid gap-4">
      <div className="kart grid gap-3">
        <div className="flex flex-wrap gap-2">
          <Buton type="button" tur="ikincil" onClick={async () => { try { blobIndir(await notSablonu(s), `${dosyaAdi(`${s.sinif}${s.sube} ${s.dersAdi} ${s.ad} not şablonu`)}.xlsx`); } catch (e) { setDurum({ tur: 'hata', m: hataMesaji(e) }); } }}>Excel şablonunu indir</Buton>
          <label className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-slate-300 bg-white px-4 font-semibold hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900">
            Doldurulmuş şablonu yükle
            <input type="file" accept=".xlsx" className="sr-only" onChange={async e => {
              const f = e.target.files?.[0]; e.target.value = '';
              if (!f) return;
              try {
                const r = await notIceAktar(f, s);
                setS({ ...s, ogrenciler: r.ogrenciler, puanlar: r.puanlar });
                setDurum({ tur: r.hatali ? 'dikkat' : 'basari', m: `${r.eslesen} öğrenci güncellendi, ${r.yeni} öğrenci eklendi.${r.hatali ? ` ${r.hatali} hücre geçersiz olduğu için boş bırakıldı.` : ''}` });
              } catch (x) { setDurum({ tur: 'hata', m: 'Dosya okunamadı: ' + hataMesaji(x) }); }
            }} />
          </label>
        </div>
        <p className="text-sm text-slate-500">Şablonda öğrenci listesi ve soru puanları hazır gelir. Doldurup yüklediğinde numaraya göre eşleşir. Hücreler arasında ok tuşları ve Enter ile gezebilirsin.</p>
        {durum && <Uyari tur={durum.tur}>{durum.m}</Uyari>}
      </div>
      {s.ogrenciler.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table ref={tablo} className="min-w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800">
              <tr>
                <th className="sticky left-0 z-10 bg-slate-50 px-2 py-2 text-left dark:bg-slate-800">Öğrenci</th>
                {s.sorular.map((q, i) => <th key={i} className="px-1 py-2 text-center font-semibold">{i + 1}<span className="block text-[10px] font-normal text-slate-500">{q.puan}p</span></th>)}
                <th className="px-2">Top.</th><th className="px-2 text-xs">Girmedi</th><th />
              </tr>
            </thead>
            <tbody>
              {s.ogrenciler.map((o, r) => {
                const p = s.puanlar[o.id] ?? [];
                const top = s.sorular.reduce((a, _, i) => a + (Number(p[i]) || 0), 0);
                return (
                  <tr key={o.id} className={`border-t border-slate-100 dark:border-slate-800 ${o.girmedi ? 'opacity-50' : ''}`}>
                    <td className="sticky left-0 z-10 max-w-40 truncate bg-white px-2 py-1 dark:bg-slate-900" title={o.ad}><span className="text-slate-500">{o.no}</span> {o.ad}</td>
                    {s.sorular.map((_q, c) => (
                      <td key={c} className="p-0.5">
                        <input data-r={r} data-c={c} inputMode="decimal" aria-label={`${o.ad} ${c + 1}. soru`} disabled={o.girmedi}
                          className="h-9 w-12 rounded border border-slate-200 text-center focus:border-marka-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
                          value={p[c] ?? ''} onChange={e => puanYaz(o.id, c, e.target.value)} onKeyDown={e => tus(e, r, c)} onFocus={e => e.currentTarget.select()} />
                      </td>
                    ))}
                    <td className="px-2 text-center font-bold">{o.girmedi ? 'G' : top}</td>
                    <td className="text-center"><input type="checkbox" aria-label={`${o.ad} sınava girmedi`} checked={o.girmedi} onChange={e => setS({ ...s, ogrenciler: s.ogrenciler.map(x => (x.id === o.id ? { ...x, girmedi: e.target.checked } : x)) })} /></td>
                    <td><button type="button" className="px-2 text-red-600" aria-label={`${o.ad} sil`} onClick={() => { const { [o.id]: _, ...kalan } = s.puanlar; void _; setS({ ...s, ogrenciler: s.ogrenciler.filter(x => x.id !== o.id), puanlar: kalan }); }}>✕</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <div className="kart grid gap-2">
        <label htmlFor="liste" className="etiket">Öğrenci ekle (her satıra: No Ad Soyad — e-Okul listesinden kopyalanabilir)</label>
        <textarea id="liste" className="girdi min-h-24" value={liste} onChange={e => setListe(e.target.value)} placeholder={'101 Ayşe Demir\n102 Mehmet Yıldız'} />
        <Buton type="button" className="justify-self-start" disabled={!liste.trim()} onClick={ekle}>Listeye ekle</Buton>
      </div>
    </div>
  );
}

/* ---------- Rapor ---------- */
function Cubuklar({ baslik, ogeler, esik }: { baslik: string; ogeler: { etiket: string; ipucu?: string; deger: number }[]; esik: number }) {
  return (
    <div className="kart">
      <h3 className="mb-3 font-semibold">{baslik}</h3>
      <div className="grid gap-2">
        {ogeler.map((o, i) => (
          <div key={i} className="grid grid-cols-[minmax(0,10rem)_1fr_3.5rem] items-center gap-2 text-sm sm:grid-cols-[minmax(0,16rem)_1fr_3.5rem]" title={o.ipucu}>
            <span className="truncate">{o.etiket}</span>
            <span className="h-4 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><span className={`block h-full rounded-full ${o.deger >= esik ? 'bg-marka-800 dark:bg-marka-500' : 'bg-vurgu-500'}`} style={{ width: `${Math.max(0, Math.min(100, o.deger))}%` }} /></span>
            <span className="text-right font-semibold tabular-nums">%{f1(o.deger)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Rapor({ s }: { s: Sinav }) {
  const { profil } = useAuth();
  const r = useMemo(() => raporHesapla(s), [s]);
  const [durum, setDurum] = useState('');
  if (!r.katilan) return <Uyari tur="dikkat">Rapor için en az bir öğrencinin notunu gir.</Uyari>;
  const kart = (et: string, d: string) => <div className="kart p-4"><p className="text-sm text-slate-500">{et}</p><p className="text-2xl font-bold tabular-nums">{d}</p></div>;
  const kaynak = s.id !== 'yeni' ? { tip: 'sinav' as const, id: s.id } : null;
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {kart('Ortalama', f1(r.ortalama))}{kart('En yüksek', String(r.enYuksek))}{kart('En düşük', String(r.enDusuk))}
        {kart('Standart sapma', f1(r.standartSapma))}{kart('Giren', `${r.katilan}/${s.ogrenciler.length}`)}{kart(`Başarılı (≥${s.basariSiniri})`, `${r.basarili}`)}
      </div>
      <Cubuklar baslik="Kazanım bazında başarı" esik={s.basariSiniri} ogeler={r.kazanimlar.map(k => ({ etiket: `K${s.kazanimlar.findIndex(x => x.id === k.id) + 1} ${k.metin}`, ipucu: k.metin, deger: k.basari }))} />
      <Cubuklar baslik="Soru bazında başarı" esik={s.basariSiniri} ogeler={r.sorular.map(q => ({ etiket: `${q.no}. soru (${q.puan}p)`, deger: q.basari }))} />
      <div className="kart grid gap-3">
        <h3 className="font-semibold">Raporu al</h3>
        {profil && <CiktiDugmeleri bicimler={['pdf', 'docx']} tur="sinav-analizi" turAdi="Sınav analizi" kaynak={kaynak} belge={() => raporBelgesi(s, r, profil)} />}
        <Buton type="button" tur="ikincil" className="justify-self-start" onClick={async () => {
          try { const x = await blobKaydetVeIndir(await raporExcel(s, r), `${dosyaAdi(`${s.sinif}${s.sube} ${s.dersAdi} ${s.ad} Analizi`)}.xlsx`, 'xlsx', { tur: 'sinav-analizi', turAdi: 'Sınav analizi', kaynak }); setDurum(x.kayitId ? 'Excel raporu indirildi ve Dosyalarım\'a kaydedildi.' : 'Excel raporu indirildi.'); }
          catch (e) { setDurum(hataMesaji(e)); }
        }}>Excel raporu</Buton>
        {durum && <Uyari tur="bilgi">{durum}</Uyari>}
      </div>
    </div>
  );
}

/* ---------- Sihirbaz ---------- */
export function SinavSayfasi() {
  const { sinavId = 'yeni' } = useParams();
  const { profil } = useAuth();
  const git = useNavigate();
  const [s, setS] = useState<Sinav | null | undefined>(sinavId === 'yeni' ? bosSinav(profil?.kademe ?? '') : undefined);
  const [degisti, setDegisti] = useState(false);
  const [durum, setDurum] = useState<{ tur: 'hata' | 'basari'; m: string } | null>(null);
  const [yuk, setYuk] = useState(false);

  useEffect(() => {
    if (sinavId === 'yeni') return;
    let ilk = true;
    return sinavDinle(sinavId, x => { if (ilk) { setS(x); ilk = false; } }, e => setDurum({ tur: 'hata', m: hataMesaji(e) }));
  }, [sinavId]);

  // Sayfadan ayrılırken kaydedilmemiş değişiklik uyarısı
  useEffect(() => {
    const f = (e: BeforeUnloadEvent) => { if (degisti) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', f);
    return () => window.removeEventListener('beforeunload', f);
  }, [degisti]);

  if (s === undefined) return <SayfaYukleniyor />;
  if (s === null) return <Uyari tur="hata">Sınav bulunamadı. <Link className="underline" to="/sinav-analizi">Listeye dön</Link></Uyari>;

  const guncelle = (x: Sinav) => { setS(x); setDegisti(true); setDurum(null); };
  const kaydet = async (adim = s.adim) => {
    setYuk(true);
    try {
      const yeni = { ...s, adim };
      const id = await sinavKaydet(yeni);
      setS({ ...yeni, id }); setDegisti(false);
      if (s.id === 'yeni') git(`/sinav-analizi/${id}`, { replace: true });
      return true;
    } catch (e) { setDurum({ tur: 'hata', m: hataMesaji(e) }); return false; } finally { setYuk(false); }
  };

  const engel = [
    !s.dersAdi.trim() ? 'Ders adını yaz.' : '',
    !s.ad.trim() || s.sorular.length < 1 ? 'Sınav adı ve soru sayısını gir.' : '',
    toplamPuan(s) !== 100 ? `Soru puanlarının toplamı 100 olmalı (şu an ${toplamPuan(s)}).` : '',
    s.ogrenciler.length === 0 ? 'En az bir öğrenci ekle.' : '',
    ''
  ];
  const git2 = async (hedef: number) => {
    for (let i = 0; i < hedef; i++) if (engel[i]) { setDurum({ tur: 'hata', m: `${i + 1}. adım: ${engel[i]}` }); return; }
    if (await kaydet(hedef)) setS(x => (x ? { ...x, adim: hedef } : x));
  };
  const adim = s.adim;

  return (
    <div className="mx-auto grid max-w-5xl gap-4">
      <Link to="/sinav-analizi" className="text-sm font-medium text-marka-800 hover:underline dark:text-marka-300">← Sınav analizleri</Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">{s.egitimYili} · {s.sinif}. sınıf{s.sube ? ` / ${s.sube}` : ''}</p>
          <h1 className="text-2xl font-bold">{s.dersAdi || 'Yeni sınav analizi'} — {s.ad}</h1>
        </div>
        <Buton type="button" tur="ikincil" yukleniyor={yuk} disabled={!degisti || !s.dersAdi.trim()} onClick={() => kaydet()}>{degisti ? 'Kaydet' : 'Kaydedildi'}</Buton>
      </div>
      <nav aria-label="Adımlar" className="grid grid-cols-5 gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-slate-900">
        {ADIMLAR.map((a, i) => (
          <button key={a} type="button" onClick={() => git2(i)} aria-current={adim === i ? 'step' : undefined}
            className={`min-h-11 rounded-xl px-1 text-xs font-semibold sm:text-sm ${adim === i ? 'bg-white text-marka-900 shadow dark:bg-slate-800 dark:text-white' : 'text-slate-600 dark:text-slate-400'}`}>
            <span className="block sm:inline">{i + 1}.</span> <span className="hidden sm:inline">{a}</span>
          </button>
        ))}
      </nav>
      <h2 className="text-lg font-semibold sm:hidden">{ADIMLAR[adim]}</h2>
      {durum && <Uyari tur={durum.tur}>{durum.m}</Uyari>}

      {adim === 0 && <Adim1 s={s} setS={guncelle} />}
      {adim === 1 && (
        <div className="kart grid gap-4 sm:grid-cols-3">
          <label className="sm:col-span-3"><span className="etiket">Sınav adı</span><input className="girdi" list="sinav-adlari" value={s.ad} onChange={e => guncelle({ ...s, ad: e.target.value })} /><datalist id="sinav-adlari">{SINAV_ADLARI.map(a => <option key={a} value={a} />)}</datalist></label>
          <label><span className="etiket">Soru sayısı</span><input type="number" min={1} max={50} className="girdi" value={s.sorular.length} onChange={e => {
            const n = Math.max(1, Math.min(50, Number(e.target.value) || 1));
            const puan = dengeliDagit(n);
            guncelle({ ...s, sorular: puan.map((p, i) => ({ puan: p, kazanimlar: s.sorular[i]?.kazanimlar ?? [] })), puanlar: Object.fromEntries(Object.entries(s.puanlar).map(([k, v]) => [k, Array.from({ length: n }, (_, i) => v[i] ?? null)])) });
          }} /></label>
          <label><span className="etiket">Başarı sınırı (puan)</span><input type="number" min={0} max={100} className="girdi" value={s.basariSiniri} onChange={e => guncelle({ ...s, basariSiniri: Number(e.target.value) || 0 })} /></label>
          <label><span className="etiket">Eğitim öğretim yılı</span><input className="girdi" value={s.egitimYili} onChange={e => guncelle({ ...s, egitimYili: e.target.value })} /></label>
          <p className="text-sm text-slate-500 sm:col-span-3">Soru sayısı değişince 100 puan sorulara dengeli olarak yeniden dağıtılır; sonraki adımda tek tek değiştirebilirsin.</p>
        </div>
      )}
      {adim === 2 && <Adim3 s={s} setS={guncelle} />}
      {adim === 3 && <Adim4 s={s} setS={guncelle} />}
      {adim === 4 && <Rapor s={s} />}

      <div className="flex justify-between gap-3">
        <Buton type="button" tur="hayalet" disabled={adim === 0} onClick={() => git2(adim - 1)}>← Geri</Buton>
        {adim < 4 && <Buton type="button" tur="vurgu" yukleniyor={yuk} disabled={!!engel[adim]} title={engel[adim]} onClick={() => git2(adim + 1)}>{adim === 3 ? 'Raporu gör' : 'İleri'} →</Buton>}
      </div>
      {adim < 4 && engel[adim] && <p className="text-right text-sm text-slate-500">{engel[adim]}</p>}
    </div>
  );
}
