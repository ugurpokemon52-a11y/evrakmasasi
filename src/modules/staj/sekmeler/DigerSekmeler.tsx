import { useState } from 'react';
import { Alan, Buton, SecimAlani, Uyari } from '@/components/ui';
import { isoGun, tarihTR } from '@/lib/format';
import { hataMesaji } from '@/lib/hatalar';
import CiktiDugmeleri from '@/modules/documents/CiktiDugmeleri';
import { blobIndir } from '@/modules/documents/dosyaServisi';
import { fesihBelgesi, kodListesiBelgesi, notFisiBelgesi } from '../belgeler';
import { Bos, KucukBtn, Liste, Satir, useStaj } from '../ortak';
import { ayAdi, bildirimOnayla, bildirimReddet, dekontDosyasi, dekontKaydet, dekontYukle, egitimAylari, kaydet, kodSil, kodUret, sil, useBelge, useBildirimler, useKoleksiyon } from '../servis';
import { DEVAM, FESIH_GEREKCELERI, type Bildirim, type DekontBelgesi, type DevamDurumu, type Fesih, type NotDonemi } from '../types';

/* ---------------- Not fişi ---------------- */
export function NotSekmesi() {
  const { isletmeler, ogrenciler, ayar, profil } = useStaj();
  const [donem, setDonem] = useState('1');
  const [isl, setIsl] = useState('');
  const not = useBelge<NotDonemi>('stajNotlar', donem, { puanlar: {} });
  const [yerel, setYerel] = useState<Record<string, (number | null)[]>>({});
  const K = ayar.kriterler;
  const l = ogrenciler.filter(o => !isl || o.isletmeId === isl);
  const puan = (oid: string) => yerel[oid] ?? not?.puanlar[oid] ?? K.map(() => null);
  const yaz = (oid: string, p: (number | null)[]) => { setYerel(y => ({ ...y, [oid]: p })); kaydet('stajNotlar', donem, { puanlar: { [oid]: p } }); };
  return (
    <div className="grid gap-4">
      <div className="kart grid gap-3 sm:grid-cols-2">
        <SecimAlani id="n-d" etiket="Dönem" value={donem} onChange={e => { setDonem(e.target.value); setYerel({}); }}><option value="1">1. Dönem</option><option value="2">2. Dönem</option></SecimAlani>
        <SecimAlani id="n-i" etiket="İşletme" value={isl} onChange={e => setIsl(e.target.value)}><option value="">Tüm işletmeler</option>{isletmeler.map(i => <option key={i.id} value={i.id}>{i.ad}</option>)}</SecimAlani>
        <p className="text-sm text-slate-500 sm:col-span-2">Ölçütler ve puanları “Özet” sekmesindeki ayarlardan değiştirilebilir. Toplam: {K.reduce((a, k) => a + k.puan, 0)} puan.</p>
      </div>
      {!not ? <p className="text-slate-500">Yükleniyor…</p> : l.length === 0 ? <Bos>Öğrenci yok.</Bos> : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800"><tr><th className="sticky left-0 bg-slate-50 px-3 py-2 text-left dark:bg-slate-800">Öğrenci</th>{K.map((k, i) => <th key={i} className="max-w-24 px-1 py-2 text-[11px] font-medium" title={k.ad}>{k.ad.split(' ').slice(0, 2).join(' ')}<span className="block text-slate-500">({k.puan})</span></th>)}<th className="px-2">Top.</th><th /></tr></thead>
            <tbody>
              {l.map(o => {
                const p = puan(o.id);
                return (
                  <tr key={o.id} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="sticky left-0 max-w-40 truncate bg-white px-3 py-1 dark:bg-slate-900">{o.no} {o.ad}</td>
                    {K.map((k, i) => (
                      <td key={i} className="p-0.5 text-center"><input type="number" min={0} max={k.puan} inputMode="numeric" aria-label={`${o.ad} ${k.ad}`} className="h-9 w-14 rounded border border-slate-200 text-center dark:border-slate-700 dark:bg-slate-950"
                        value={p[i] ?? ''} onChange={e => { const n = [...p]; while (n.length < K.length) n.push(null); n[i] = e.target.value === '' ? null : Math.max(0, Math.min(k.puan, Number(e.target.value))); yaz(o.id, n); }} /></td>
                    ))}
                    <td className="text-center font-bold">{p.some(x => x !== null) ? p.reduce<number>((a, b) => a + (Number(b) || 0), 0) : ''}</td>
                    <td><KucukBtn onClick={() => yaz(o.id, K.map(k => k.puan))}>Tam</KucukBtn></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <div className="kart"><p className="mb-2 text-sm font-semibold">Not fişi (işletme başına bir sayfa)</p>
        <CiktiDugmeleri bicimler={['docx', 'pdf', 'xlsx']} tur="staj-not-fisi" turAdi="İşletme not fişi" kaynak={null}
          belge={() => notFisiBelgesi(donem, (isl ? isletmeler.filter(i => i.id === isl) : isletmeler).filter(i => ogrenciler.some(o => o.isletmeId === i.id)), ogrenciler, { ...(not?.puanlar ?? {}), ...yerel }, ayar, profil)} />
      </div>
    </div>
  );
}

/* ---------------- Fesih ---------------- */
export function FesihSekmesi() {
  const { ogrenciler, profil, isletme } = useStaj();
  const { veri } = useKoleksiyon<Fesih>('stajFesih', (a, b) => b.tarih.localeCompare(a.tarih));
  const [f, setF] = useState<Omit<Fesih, 'id'> | null>(null);
  const [hata, setHata] = useState('');
  const ogr = (id: string) => ogrenciler.find(o => o.id === id);
  return (
    <div className="grid gap-4">
      {f ? (
        <div className="kart grid gap-3 sm:grid-cols-2">
          <SecimAlani id="f-o" etiket="Öğrenci" value={f.ogrenciId} onChange={e => setF({ ...f, ogrenciId: e.target.value })}>{ogrenciler.map(o => <option key={o.id} value={o.id}>{o.no} {o.ad}</option>)}</SecimAlani>
          <Alan id="f-t" etiket="Fesih tarihi" type="date" value={f.tarih} onChange={e => setF({ ...f, tarih: e.target.value })} />
          <div className="sm:col-span-2"><SecimAlani id="f-g" etiket="Gerekçe" value={f.gerekce} onChange={e => setF({ ...f, gerekce: e.target.value })}>{FESIH_GEREKCELERI.map(g => <option key={g}>{g}</option>)}</SecimAlani></div>
          <label className="sm:col-span-2"><span className="etiket">Açıklama</span><textarea className="girdi min-h-20" value={f.aciklama} onChange={e => setF({ ...f, aciklama: e.target.value })} /></label>
          {hata && <div className="sm:col-span-2"><Uyari tur="hata">{hata}</Uyari></div>}
          <div className="flex gap-2"><Buton type="button" onClick={() => kaydet('stajFesih', null, f).then(() => setF(null)).catch(e => setHata(hataMesaji(e)))}>Kaydet</Buton><Buton type="button" tur="hayalet" onClick={() => setF(null)}>Vazgeç</Buton></div>
        </div>
      ) : <Buton type="button" tur="vurgu" className="justify-self-start" disabled={!ogrenciler.length} onClick={() => setF({ ogrenciId: ogrenciler[0].id, tarih: isoGun(), gerekce: FESIH_GEREKCELERI[0], aciklama: '' })}>+ Fesih bildirimi</Buton>}
      {!veri?.length ? <Bos>Fesih kaydı yok.</Bos> : (
        <Liste>{veri.map(x => {
          const o = ogr(x.ogrenciId);
          return (
            <Satir key={x.id} sag={<KucukBtn tehlike onClick={() => window.confirm('Kayıt silinsin mi?') && sil('stajFesih', x.id)}>Sil</KucukBtn>}>
              <p className="font-semibold">{o?.ad ?? 'Silinmiş öğrenci'} · {tarihTR(x.tarih)}</p>
              <p className="mb-2 text-sm text-slate-500">{x.gerekce}</p>
              {o && <CiktiDugmeleri bicimler={['docx', 'pdf']} tur="staj-fesih" turAdi="Fesih bildirimi" kaynak={null} belge={() => fesihBelgesi(x, o, isletme(o.isletmeId), profil)} />}
            </Satir>
          );
        })}</Liste>
      )}
    </div>
  );
}

/* ---------------- Dekont ---------------- */
export function DekontSekmesi() {
  const { ogrenciler, isletme } = useStaj();
  const { veri } = useKoleksiyon<DekontBelgesi & { id: string }>('stajDekontlar');
  const aylar = egitimAylari().filter(a => a.v <= isoGun().slice(0, 7));
  const [secili, setSecili] = useState<{ o: string; ay: string } | null>(null);
  const [tutar, setTutar] = useState('');
  const [durum, setDurum] = useState<{ tur: 'basari' | 'hata' | 'bilgi'; m: string } | null>(null);
  const [yuk, setYuk] = useState(false);
  const kayit = (o: string, ay: string) => veri?.find(d => d.id === o)?.aylar?.[ay];

  const zip = async () => {
    setYuk(true); setDurum({ tur: 'bilgi', m: 'Dekontlar toplanıyor…' });
    try {
      const JSZip = (await import('jszip')).default;
      const z = new JSZip();
      let n = 0;
      const satirlar = ['No;Ad Soyad;İşletme;Ay;Durum;Tutar;Dosya'];
      for (const o of ogrenciler) {
        const klasor = z.folder(`${o.no} ${o.ad}`.replace(/[\\/:*?"<>|]/g, '').trim())!;
        for (const a of aylar) {
          const k = kayit(o.id, a.v);
          satirlar.push([o.no, o.ad, isletme(o.isletmeId)?.ad ?? '', a.ad, k ? (k.durum === 'teslim' ? 'Teslim' : 'Reddedildi') : 'Eksik', k?.tutar ?? '', k?.dosyaAdi ?? ''].join(';'));
          if (k?.durum === 'teslim' && k.dosyaYolu) {
            const uz = k.dosyaYolu.split('.').pop();
            klasor.file(`${a.v}.${uz}`, await dekontDosyasi(k.dosyaYolu)); n++;
          }
        }
      }
      z.file('dekont-listesi.csv', '﻿' + satirlar.join('\r\n'));
      blobIndir(await z.generateAsync({ type: 'blob' }), `Dekontlar ${egitimAylari()[0].v.slice(0, 4)}.zip`);
      setDurum({ tur: 'basari', m: `${n} dekont dosyası ZIP olarak indirildi.` });
    } catch (e) { setDurum({ tur: 'hata', m: hataMesaji(e) }); } finally { setYuk(false); }
  };

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Buton type="button" tur="ikincil" yukleniyor={yuk} onClick={zip}>Tüm dekontları ZIP olarak indir</Buton>
        <span className="text-sm text-slate-500">Her öğrenci için ayrı klasör ve özet liste (CSV).</span>
      </div>
      {durum && <Uyari tur={durum.tur}>{durum.m}</Uyari>}
      {secili && (() => {
        const o = ogrenciler.find(x => x.id === secili.o)!;
        const k = kayit(secili.o, secili.ay);
        return (
          <div className="kart grid gap-3">
            <p className="font-semibold">{o.ad} · {ayAdi(secili.ay)}</p>
            {k ? <p className="text-sm">Durum: <b>{k.durum === 'teslim' ? 'Teslim alındı' : 'Reddedildi'}</b> · {tarihTR(k.tarih)}{k.tutar ? ` · ${k.tutar} TL` : ''} · {k.kaynak === 'ogrenci' ? 'öğrenci yükledi' : 'öğretmen işledi'}</p> : <p className="text-sm text-vurgu-700">Dekont eksik.</p>}
            <div className="flex flex-wrap items-end gap-2">
              {k?.dosyaYolu && <Buton type="button" tur="ikincil" onClick={async () => blobIndir(await dekontDosyasi(k.dosyaYolu!), k.dosyaAdi ?? 'dekont')}>Dosyayı aç</Buton>}
              <Alan id="dk-tutar" etiket="Tutar (TL)" inputMode="decimal" value={tutar} onChange={e => setTutar(e.target.value)} />
              <label className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-slate-300 px-4 font-semibold dark:border-slate-700">Dosya yükle<input type="file" accept="image/*,application/pdf" className="sr-only" onChange={async e => {
                const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
                try { const d = await dekontYukle(o.id, secili.ay, f); await dekontKaydet(o.id, secili.ay, { durum: 'teslim', tarih: isoGun(), tutar, dosyaYolu: d.yol, dosyaAdi: d.ad, kaynak: 'ogretmen' }); setSecili(null); }
                catch (x) { setDurum({ tur: 'hata', m: hataMesaji(x) }); }
              }} /></label>
              <Buton type="button" onClick={() => dekontKaydet(o.id, secili.ay, { durum: 'teslim', tarih: isoGun(), tutar, dosyaYolu: k?.dosyaYolu ?? null, dosyaAdi: k?.dosyaAdi ?? null, kaynak: 'ogretmen' }).then(() => setSecili(null))}>Teslim alındı (dosyasız)</Buton>
              {k && <Buton type="button" tur="tehlike" onClick={() => dekontKaydet(o.id, secili.ay, null).then(() => setSecili(null))}>Kaydı kaldır</Buton>}
              <Buton type="button" tur="hayalet" onClick={() => setSecili(null)}>Kapat</Buton>
            </div>
          </div>
        );
      })()}
      {ogrenciler.length === 0 ? <Bos>Öğrenci yok.</Bos> : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800"><tr><th className="sticky left-0 bg-slate-50 px-3 py-2 text-left dark:bg-slate-800">Öğrenci</th>{aylar.map(a => <th key={a.v} className="px-1 py-2 text-xs">{a.ad.split(' ')[0].slice(0, 3)}</th>)}<th className="px-2 text-xs">Eksik</th></tr></thead>
            <tbody>
              {ogrenciler.map(o => {
                const eksik = aylar.filter(a => kayit(o.id, a.v)?.durum !== 'teslim').length;
                return (
                  <tr key={o.id} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="sticky left-0 max-w-44 truncate bg-white px-3 py-1 dark:bg-slate-900">{o.no} {o.ad}</td>
                    {aylar.map(a => {
                      const k = kayit(o.id, a.v);
                      return <td key={a.v} className="p-0.5 text-center"><button type="button" onClick={() => { setSecili({ o: o.id, ay: a.v }); setTutar(k?.tutar ?? ''); }} aria-label={`${o.ad} ${a.ad}`}
                        className={`h-9 w-10 rounded text-xs font-bold ${k?.durum === 'teslim' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200' : 'bg-red-50 text-red-700 ring-1 ring-red-200 dark:bg-red-950/40 dark:text-red-300 dark:ring-red-900'}`}>{k?.durum === 'teslim' ? (k.dosyaYolu ? '✓+' : '✓') : '!'}</button></td>;
                    })}
                    <td className={`text-center font-bold ${eksik ? 'text-red-700' : 'text-emerald-700'}`}>{eksik}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-sm text-slate-500">✓ teslim alındı · ✓+ dosyası da yüklü · ! eksik. Hücreye dokunarak dekontu işle ya da dosyasını aç.</p>
    </div>
  );
}

/* ---------------- Bildirimler ---------------- */
export function BildirimlerSekmesi() {
  const { ogrenciler } = useStaj();
  const l = useBildirimler();
  const [notlar, setNotlar] = useState<Record<string, string>>({});
  const [durumlar, setDurumlar] = useState<Record<string, DevamDurumu>>({});
  const [hata, setHata] = useState('');
  const ogr = (id: string) => ogrenciler.find(o => o.id === id);
  const varsayilanDurum = (b: Bildirim): DevamDurumu => (b.neden === 'raporlu' ? 'R' : b.neden === 'izinli' ? 'İ' : 'D');
  if (!l) return <p className="text-slate-500">Yükleniyor…</p>;
  const bekleyen = l.filter(b => b.durum === 'bekliyor'), biten = l.filter(b => b.durum !== 'bekliyor').slice(0, 30);
  const kart = (b: Bildirim) => (
    <Satir key={b.id}>
      <p className="font-semibold">{ogr(b.ogrenciId)?.ad ?? 'Bilinmeyen öğrenci'} · {b.tur === 'dekont' ? `${ayAdi(b.tarih)} dekontu` : `${tarihTR(b.tarih)} devamsızlık (${b.neden ?? '—'})`}</p>
      {b.aciklama && <p className="text-sm">{b.aciklama}</p>}
      {b.tutar && <p className="text-sm">Tutar: {b.tutar} TL</p>}
      {b.dosyaYolu && <button type="button" className="text-sm font-semibold text-marka-800 underline dark:text-marka-300" onClick={async () => blobIndir(await dekontDosyasi(b.dosyaYolu!), b.dosyaAdi ?? 'belge')}>Eki aç ({b.dosyaAdi})</button>}
      {b.durum === 'bekliyor' ? (
        <div className="mt-2 flex flex-wrap items-end gap-2">
          {b.tur === 'devamsizlik' && (
            <select aria-label="Çizelgeye işlenecek durum" className="girdi w-auto" value={durumlar[b.id] ?? varsayilanDurum(b)} onChange={e => setDurumlar({ ...durumlar, [b.id]: e.target.value as DevamDurumu })}>
              {(['R', 'İ', 'D', 'S', 'Ö'] as DevamDurumu[]).map(d => <option key={d} value={d}>{d} — {DEVAM[d].ad}</option>)}
            </select>
          )}
          <input className="girdi w-auto flex-1" placeholder="Not (öğrenci görür)" aria-label="Öğretmen notu" value={notlar[b.id] ?? ''} onChange={e => setNotlar({ ...notlar, [b.id]: e.target.value })} />
          <Buton type="button" className="min-h-10" onClick={() => bildirimOnayla(b, durumlar[b.id] ?? varsayilanDurum(b), notlar[b.id] ?? '').catch(e => setHata(hataMesaji(e)))}>Onayla{b.tur === 'devamsizlik' ? ' ve çizelgeye işle' : ''}</Buton>
          <Buton type="button" tur="tehlike" className="min-h-10" onClick={() => bildirimReddet(b, notlar[b.id] ?? '').catch(e => setHata(hataMesaji(e)))}>Reddet</Buton>
        </div>
      ) : <p className={`text-sm font-semibold ${b.durum === 'onaylandi' ? 'text-emerald-700' : 'text-red-700'}`}>{b.durum === 'onaylandi' ? 'Onaylandı' : 'Reddedildi'}{b.ogretmenNotu ? ` · ${b.ogretmenNotu}` : ''}</p>}
    </Satir>
  );
  return (
    <div className="grid gap-4">
      {hata && <Uyari tur="hata">{hata}</Uyari>}
      <h2 className="text-lg font-semibold">Onay bekleyenler ({bekleyen.length})</h2>
      {bekleyen.length ? <Liste>{bekleyen.map(kart)}</Liste> : <Bos>Onay bekleyen bildirim yok.</Bos>}
      {biten.length > 0 && <><h2 className="text-lg font-semibold">Son işlenenler</h2><Liste>{biten.map(kart)}</Liste></>}
    </div>
  );
}

/* ---------------- Öğrenci giriş kodları ---------------- */
export function KodlarSekmesi() {
  const { ogrenciler, profil } = useStaj();
  const [yuk, setYuk] = useState(false);
  const [durum, setDurum] = useState<{ tur: 'basari' | 'hata'; m: string } | null>(null);
  const yil = egitimAylari()[0].v.slice(0, 4);
  const gecerli = (o: (typeof ogrenciler)[number]) => o.kod && o.kodYili?.startsWith(yil);
  const adres = `${window.location.origin}/ogrenci`;
  const toplu = async (hepsi: boolean) => {
    setYuk(true); setDurum(null);
    try { let n = 0; for (const o of ogrenciler) if (hepsi || !gecerli(o)) { await kodUret(o); n++; } setDurum({ tur: 'basari', m: `${n} öğrenciye yeni kod verildi.` }); }
    catch (e) { setDurum({ tur: 'hata', m: hataMesaji(e) }); } finally { setYuk(false); }
  };
  return (
    <div className="grid gap-4">
      <div className="kart grid gap-3">
        <p className="text-sm text-slate-600 dark:text-slate-400">Öğrenciler <b>{adres}</b> adresinden 10 haneli kodla giriş yapar; hesap ya da şifre gerekmez. Dekont yükleyebilir, devamsızlık bildirebilir; gönderdikleri senin onayın olmadan çizelgeye işlenmez. Kodlar yalnızca bu eğitim öğretim yılı için geçerlidir.</p>
        <div className="flex flex-wrap gap-2">
          <Buton type="button" tur="vurgu" yukleniyor={yuk} onClick={() => toplu(false)}>Kodu olmayanlara kod üret</Buton>
          <Buton type="button" tur="ikincil" yukleniyor={yuk} onClick={() => window.confirm('Bütün öğrencilerin kodları yenilenecek, eski kodlar çalışmayacak. Devam edilsin mi?') && toplu(true)}>Tüm kodları yenile</Buton>
        </div>
        {durum && <Uyari tur={durum.tur}>{durum.m}</Uyari>}
        {ogrenciler.some(gecerli) && <CiktiDugmeleri bicimler={['docx', 'pdf']} ek="kod listesi" tur="staj-kodlar" turAdi="Öğrenci giriş kodları" kaynak={null} belge={() => kodListesiBelgesi(ogrenciler, profil, adres)} />}
      </div>
      {ogrenciler.length === 0 ? <Bos>Öğrenci yok.</Bos> : (
        <Liste>{ogrenciler.map(o => (
          <Satir key={o.id} sag={<>
            <KucukBtn onClick={() => kodUret(o).catch(e => setDurum({ tur: 'hata', m: hataMesaji(e) }))}>{o.kod ? 'Yenile' : 'Kod üret'}</KucukBtn>
            {o.kod && <KucukBtn tehlike onClick={() => kodSil(o)}>İptal</KucukBtn>}
          </>}>
            <p className="font-semibold">{o.no} {o.ad}</p>
            <p className="font-mono text-sm tracking-wider">{o.kod ? <>{o.kod.slice(0, 5)} {o.kod.slice(5)} {!gecerli(o) && <span className="font-sans text-red-600">(geçen yılın kodu, geçersiz)</span>}</> : <span className="font-sans text-slate-500">Kod yok</span>}</p>
          </Satir>
        ))}</Liste>
      )}
    </div>
  );
}

/* ---------------- Özet ve ayarlar ---------------- */
export function OzetSekmesi({ bekleyen }: { bekleyen: number }) {
  const { isletmeler, ogrenciler, ayar } = useStaj();
  const [a, setA] = useState(ayar);
  const [d, setD] = useState('');
  const kriterMetni = a.kriterler.map(k => `${k.ad} | ${k.puan}`).join('\n');
  const [km, setKm] = useState(kriterMetni);
  const kartlar: [string, string | number][] = [['İşletme', isletmeler.length], ['Öğrenci', ogrenciler.length], ['İşletmesi seçilmemiş', ogrenciler.filter(o => !o.isletmeId).length], ['Onay bekleyen bildirim', bekleyen], ['Giriş kodu olan', ogrenciler.filter(o => o.kod).length]];
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">{kartlar.map(([e, v]) => <div key={e} className="kart p-4"><p className="text-sm text-slate-500">{e}</p><p className="text-2xl font-bold">{v}</p></div>)}</div>
      <div className="kart grid gap-3">
        <h2 className="font-semibold">Ayarlar</h2>
        <Alan id="a-mdr" etiket="Koordinatör müdür yardımcısı" value={a.koordinatorMudurYrd} onChange={e => setA({ ...a, koordinatorMudurYrd: e.target.value })} />
        <label><span className="etiket">Not fişi ölçütleri (her satıra: Ölçüt | puan)</span><textarea className="girdi min-h-40" value={km} onChange={e => setKm(e.target.value)} /></label>
        <div className="flex items-center gap-3">
          <Buton type="button" onClick={() => {
            const kriterler = km.split(/\r?\n/).map(s => s.split('|').map(x => x.trim())).filter(x => x[0]).map(([ad, p]) => ({ ad, puan: Number(p) || 0 }));
            kaydet('stajAyar', 'genel', { ...a, kriterler }).then(() => setD(`Kaydedildi. Ölçüt toplamı ${kriterler.reduce((t, k) => t + k.puan, 0)} puan.`)).catch(e => setD(hataMesaji(e)));
          }}>Ayarları kaydet</Buton>
          {d && <span className="text-sm text-slate-500">{d}</span>}
        </div>
      </div>
    </div>
  );
}
