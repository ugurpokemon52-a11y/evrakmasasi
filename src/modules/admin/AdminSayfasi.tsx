import { useEffect, useMemo, useState } from 'react';
import { NavLink, useParams } from 'react-router-dom';
import {
  collection, collectionGroup, deleteDoc, doc, getCountFromServer, getDocs, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc,
  startAfter, updateDoc, where, writeBatch, addDoc, type DocumentSnapshot, type Timestamp
} from 'firebase/firestore';
import { Alan, Buton, SayfaBasligi, SecimAlani, Uyari } from '@/components/ui';
import { fbDb } from '@/lib/firebase';
import { aramaAnahtari, tarihTR } from '@/lib/format';
import { hataMesaji } from '@/lib/hatalar';
import { arsiviGetir, arsivSil, arsivYukle, KATEGORILER, type ArsivBelgesi } from '@/modules/documents/arsiv/servis';
import { boyutYaz } from '@/modules/documents/dosyaServisi';
import { ORNEK_MUFREDAT } from '@/modules/plans/planServisi';
import type { MufredatDersi } from '@/modules/plans/types';
import { ILLER } from '@/modules/schools/data/ilIlce';
import { KURUMLAR, kalan, type SinavGorevi } from '@/modules/schools/gorevler';
import { KADEMELER, type Kademe, type KullaniciProfili } from '@/types/kullanici';
import { metniUnitelereCevir, uniteleriMetneCevir } from './mufredatMetni';

const SEKMELER: [string, string][] = [['', 'İstatistik'], ['mufredat', 'Müfredat'], ['arsiv', 'Hazır evrak'], ['gorevler', 'Sınav görevleri'], ['okullar', 'Okullar'], ['kullanicilar', 'Kullanıcılar'], ['sikayetler', 'Şikâyetler']];
type Durum = { tur: 'basari' | 'hata' | 'bilgi'; m: string } | null;
const nowTR = () => new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 16);

/* ---------------- İstatistik ---------------- */
function Istatistik() {
  const [s, setS] = useState<[string, number | string][]>([]);
  useEffect(() => {
    const say = async (et: string, q: Parameters<typeof getCountFromServer>[0]) => { try { return [et, (await getCountFromServer(q)).data().count] as [string, number]; } catch { return [et, '—'] as [string, string]; } };
    Promise.all([
      say('Kullanıcı', collection(fbDb(), 'users')),
      say('Premium kullanıcı', query(collection(fbDb(), 'users'), where('paket', '==', 'premium'))),
      say('Üretilen belge', collectionGroup(fbDb(), 'dosyalar')),
      say('Yıllık plan', collectionGroup(fbDb(), 'planlar')),
      say('Hazır evrak', collection(fbDb(), 'arsiv')),
      say('Okul', collection(fbDb(), 'okullar')),
      say('Açık sınav görevi', query(collection(fbDb(), 'sinavGorevleri'), where('sonBasvuru', '>=', nowTR()))),
      say('Bekleyen şikâyet', query(collection(fbDb(), 'sikayetler'), where('durum', '==', 'bekliyor')))
    ]).then(setS);
  }, []);
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{s.map(([e, v]) => <div key={e} className="kart p-4"><p className="text-sm text-slate-500">{e}</p><p className="text-2xl font-bold tabular-nums">{v}</p></div>)}</div>;
}

/* ---------------- Müfredat ---------------- */
type DersFormu = Omit<MufredatDersi, 'uniteler'> & { metin: string };
const bosDers = (): DersFormu => ({ id: '', ad: '', kademe: 'lise', sinif: 9, alan: '', haftalikSaatler: [2], yontem: '', arac: '', degerlendirme: '', metin: '# 1. Ünite\n- Konu | 4\n  * Kazanım' });

function Mufredat() {
  const [l, setL] = useState<MufredatDersi[]>([]);
  const [f, setF] = useState<DersFormu | null>(null);
  const [durum, setDurum] = useState<Durum>(null);
  useEffect(() => onSnapshot(collection(fbDb(), 'mufredat'), s => setL(s.docs.map(d => ({ ...(d.data() as Omit<MufredatDersi, 'id'>), id: d.id })).sort((a, b) => a.sinif - b.sinif || a.ad.localeCompare(b.ad, 'tr')))), []);
  const ayr = f ? metniUnitelereCevir(f.metin) : null;
  const toplam = ayr?.uniteler.flatMap(u => u.konular).reduce((a, k) => a + k.saat, 0) ?? 0;
  const kaydet = async () => {
    if (!f || !ayr) return;
    if (!f.ad.trim()) return setDurum({ tur: 'hata', m: 'Ders adını yaz.' });
    if (ayr.hatalar.length) return setDurum({ tur: 'hata', m: ayr.hatalar.join(' ') });
    const id = f.id || `${aramaAnahtari(f.ad).replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')}-${f.sinif}`;
    const { metin: _m, id: _i, ...v } = f; void _m; void _i;
    try { await setDoc(doc(fbDb(), 'mufredat', id), { ...v, ornek: false, uniteler: ayr.uniteler }); setF(null); setDurum({ tur: 'basari', m: 'Ders kaydedildi.' }); }
    catch (e) { setDurum({ tur: 'hata', m: hataMesaji(e) }); }
  };
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2">
        <Buton type="button" tur="vurgu" onClick={() => setF(bosDers())}>+ Ders ekle</Buton>
        <Buton type="button" tur="ikincil" onClick={async () => { const b = writeBatch(fbDb()); ORNEK_MUFREDAT.forEach(({ id, ...d }) => b.set(doc(fbDb(), 'mufredat', id), d)); await b.commit(); setDurum({ tur: 'basari', m: `${ORNEK_MUFREDAT.length} örnek ders yüklendi.` }); }}>Örnek müfredatı yükle</Buton>
        <label className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-slate-300 px-4 font-semibold dark:border-slate-700">JSON içe aktar<input type="file" accept=".json" className="sr-only" onChange={async e => {
          const fl = e.target.files?.[0]; e.target.value = ''; if (!fl) return;
          try { const d = JSON.parse(await fl.text()) as MufredatDersi[]; const b = writeBatch(fbDb()); for (const { id, ...x } of d) b.set(doc(fbDb(), 'mufredat', id), x); await b.commit(); setDurum({ tur: 'basari', m: `${d.length} ders içe aktarıldı.` }); }
          catch (x) { setDurum({ tur: 'hata', m: 'JSON okunamadı: ' + hataMesaji(x) }); }
        }} /></label>
      </div>
      {durum && <Uyari tur={durum.tur}>{durum.m}</Uyari>}
      {f && ayr && (
        <div className="kart grid gap-3 sm:grid-cols-4">
          <div className="sm:col-span-2"><Alan id="m-ad" etiket="Ders adı" value={f.ad} onChange={e => setF({ ...f, ad: e.target.value })} /></div>
          <SecimAlani id="m-kad" etiket="Kademe" value={f.kademe} onChange={e => setF({ ...f, kademe: e.target.value as Kademe })}>{KADEMELER.map(k => <option key={k.deger} value={k.deger}>{k.ad}</option>)}</SecimAlani>
          <Alan id="m-sinif" etiket="Sınıf" type="number" min={0} max={12} value={f.sinif} onChange={e => setF({ ...f, sinif: Number(e.target.value) })} />
          <Alan id="m-alan" etiket="Alan" value={f.alan ?? ''} onChange={e => setF({ ...f, alan: e.target.value })} />
          <Alan id="m-saat" etiket="Haftalık saatler (virgülle)" value={f.haftalikSaatler.join(', ')} onChange={e => setF({ ...f, haftalikSaatler: e.target.value.split(',').map(x => Number(x.trim())).filter(x => x > 0) })} ipucu="İlki konu saatlerinin temelidir." />
          <div className="sm:col-span-2"><Alan id="m-yon" etiket="Varsayılan yöntem" value={f.yontem ?? ''} onChange={e => setF({ ...f, yontem: e.target.value })} /></div>
          <div className="sm:col-span-2"><Alan id="m-arac" etiket="Varsayılan araç-gereç" value={f.arac ?? ''} onChange={e => setF({ ...f, arac: e.target.value })} /></div>
          <div className="sm:col-span-2"><Alan id="m-deg" etiket="Varsayılan değerlendirme" value={f.degerlendirme ?? ''} onChange={e => setF({ ...f, degerlendirme: e.target.value })} /></div>
          <label className="sm:col-span-4"><span className="etiket">Üniteler, konular ve kazanımlar</span>
            <textarea className="girdi min-h-80 font-mono text-sm" value={f.metin} onChange={e => setF({ ...f, metin: e.target.value })} spellCheck={false} />
            <span className="mt-1 block text-sm text-slate-500"><code># Ünite</code> · <code>- Konu | saat</code> · <code>* Kazanım</code> ya da <code>* [KOD] Kazanım</code>. {ayr.uniteler.length} ünite, {ayr.uniteler.flatMap(u => u.konular).length} konu, toplam {toplam} saat (yaklaşık {Math.round(toplam / (f.haftalikSaatler[0] || 1))} hafta).</span>
          </label>
          {ayr.hatalar.length > 0 && <div className="sm:col-span-4"><Uyari tur="hata">{ayr.hatalar.slice(0, 5).join(' ')}</Uyari></div>}
          <div className="flex gap-2 sm:col-span-4"><Buton type="button" onClick={kaydet}>Kaydet</Buton><Buton type="button" tur="hayalet" onClick={() => setF(null)}>Vazgeç</Buton></div>
        </div>
      )}
      <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
        {l.length === 0 && <li className="p-4 text-sm text-slate-500">Müfredat koleksiyonu boş; planlarda örnek dersler gösterilir.</li>}
        {l.map(d => (
          <li key={d.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <span className="min-w-0 flex-1"><b>{d.sinif}. sınıf · {d.ad}</b>{d.ornek && <span className="ml-2 text-xs text-vurgu-700">örnek</span>}<span className="block text-sm text-slate-500">{KADEMELER.find(k => k.deger === d.kademe)?.ad} · {d.uniteler.length} ünite · {d.haftalikSaatler.join('/')} saat</span></span>
            <button type="button" className="text-sm font-semibold text-marka-800 hover:underline dark:text-marka-300" onClick={() => setF({ ...d, metin: uniteleriMetneCevir(d.uniteler) })}>Düzenle</button>
            <button type="button" className="text-sm text-slate-600 hover:underline" onClick={() => { const b = new Blob([JSON.stringify([d], null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${d.id}.json`; a.click(); }}>JSON</button>
            <button type="button" className="text-sm text-red-700 hover:underline" onClick={() => window.confirm(`${d.ad} silinsin mi?`) && deleteDoc(doc(fbDb(), 'mufredat', d.id))}>Sil</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------------- Hazır evrak ---------------- */
function Arsiv() {
  const [l, setL] = useState<ArsivBelgesi[]>([]);
  const [v, setV] = useState({ kategori: KATEGORILER[0].ad, altBaslik: KATEGORILER[0].altlar[0], ad: '', aciklama: '' });
  const [dosya, setDosya] = useState<File | null>(null);
  const [girdiAnahtari, setGirdiAnahtari] = useState(0);
  const [durum, setDurum] = useState<Durum>(null);
  const [yuk, setYuk] = useState(false);
  const yenile = () => arsiviGetir(true).then(setL).catch(e => setDurum({ tur: 'hata', m: hataMesaji(e) }));
  useEffect(() => { yenile(); }, []);
  const altlar = KATEGORILER.find(k => k.ad === v.kategori)?.altlar ?? [];
  return (
    <div className="grid gap-4">
      <div className="kart grid gap-3 sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">Belge yükle</h2>
        <SecimAlani id="a-k" etiket="Kategori" value={v.kategori} onChange={e => setV({ ...v, kategori: e.target.value, altBaslik: KATEGORILER.find(k => k.ad === e.target.value)?.altlar[0] ?? '' })}>{KATEGORILER.map(k => <option key={k.ad}>{k.ad}</option>)}</SecimAlani>
        <div><Alan id="a-a" etiket="Alt başlık" list="altlar" value={v.altBaslik} onChange={e => setV({ ...v, altBaslik: e.target.value })} /><datalist id="altlar">{altlar.map(a => <option key={a} value={a} />)}</datalist></div>
        <Alan id="a-ad" etiket="Belge adı" value={v.ad} onChange={e => setV({ ...v, ad: e.target.value })} />
        <Alan id="a-ac" etiket="Kısa açıklama" value={v.aciklama} onChange={e => setV({ ...v, aciklama: e.target.value })} />
        <label className="text-sm sm:col-span-2"><span className="etiket">Dosya (PDF, Word, Excel, görsel; en fazla 25 MB)</span><input key={girdiAnahtari} type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,image/*" onChange={e => { const f = e.target.files?.[0] ?? null; setDosya(f); if (f && !v.ad) setV({ ...v, ad: f.name.replace(/\.[^.]+$/, '') }); }} /></label>
        {durum && <div className="sm:col-span-2"><Uyari tur={durum.tur}>{durum.m}</Uyari></div>}
        <Buton type="button" className="justify-self-start" yukleniyor={yuk} disabled={!dosya || !v.ad.trim() || !v.altBaslik.trim()} onClick={async () => {
          if (!dosya) return; if (dosya.size > 25 * 1048576) return setDurum({ tur: 'hata', m: 'Dosya 25 MB\'tan büyük.' });
          setYuk(true);
          try { await arsivYukle({ ...v, ad: v.ad.trim(), altBaslik: v.altBaslik.trim() }, dosya); setDosya(null); setGirdiAnahtari(k => k + 1); setV({ ...v, ad: '', aciklama: '' }); setDurum({ tur: 'basari', m: 'Belge yüklendi.' }); await yenile(); }
          catch (e) { setDurum({ tur: 'hata', m: hataMesaji(e) }); } finally { setYuk(false); }
        }}>Yükle</Buton>
      </div>
      <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
        {l.length === 0 && <li className="p-4 text-sm text-slate-500">Arşivde belge yok.</li>}
        {l.map(b => (
          <li key={b.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <span className="min-w-0 flex-1"><b>{b.ad}</b><span className="block text-sm text-slate-500">{b.kategori} › {b.altBaslik} · {boyutYaz(b.boyut)} · {b.indirme ?? 0} indirme</span></span>
            <button type="button" className="text-sm text-red-700 hover:underline" onClick={() => window.confirm(`“${b.ad}” silinsin mi?`) && arsivSil(b).then(yenile)}>Sil</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------------- Sınav görevleri ---------------- */
function Gorevler() {
  const [l, setL] = useState<SinavGorevi[]>([]);
  const bos = { kurum: 'MEB', ad: '', sonBasvuru: '', sinavTarihi: '', aciklama: '', baglanti: '' };
  const [f, setF] = useState<typeof bos & { id?: string }>(bos);
  const [durum, setDurum] = useState<Durum>(null);
  useEffect(() => onSnapshot(query(collection(fbDb(), 'sinavGorevleri'), orderBy('sonBasvuru', 'desc')), s => setL(s.docs.map(d => ({ ...(d.data() as Omit<SinavGorevi, 'id'>), id: d.id })))), []);
  const kaydet = async () => {
    if (!f.ad.trim() || !f.sonBasvuru) return setDurum({ tur: 'hata', m: 'Sınav adı ve son başvuru tarihi gerekli.' });
    if (f.baglanti && !f.baglanti.startsWith('https://')) return setDurum({ tur: 'hata', m: 'Bağlantı https:// ile başlamalı.' });
    const { id, ...v } = f;
    try { if (id) await setDoc(doc(fbDb(), 'sinavGorevleri', id), v, { merge: true }); else await addDoc(collection(fbDb(), 'sinavGorevleri'), { ...v, olusturma: serverTimestamp() }); setF(bos); setDurum({ tur: 'basari', m: 'Kaydedildi.' }); }
    catch (e) { setDurum({ tur: 'hata', m: hataMesaji(e) }); }
  };
  return (
    <div className="grid gap-4">
      <div className="kart grid gap-3 sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">{f.id ? 'Görevi düzenle' : 'Yeni sınav görevi'}</h2>
        <SecimAlani id="g-k" etiket="Kurum" value={f.kurum} onChange={e => setF({ ...f, kurum: e.target.value })}>{KURUMLAR.map(k => <option key={k}>{k}</option>)}</SecimAlani>
        <Alan id="g-ad" etiket="Sınav adı" value={f.ad} onChange={e => setF({ ...f, ad: e.target.value })} />
        <Alan id="g-son" etiket="Son başvuru (Türkiye saati)" type="datetime-local" value={f.sonBasvuru} onChange={e => setF({ ...f, sonBasvuru: e.target.value })} />
        <Alan id="g-tar" etiket="Sınav tarihi" type="datetime-local" value={f.sinavTarihi} onChange={e => setF({ ...f, sinavTarihi: e.target.value })} />
        <div className="sm:col-span-2"><Alan id="g-bag" etiket="Başvuru bağlantısı" type="url" placeholder="https://" value={f.baglanti} onChange={e => setF({ ...f, baglanti: e.target.value })} /></div>
        <label className="sm:col-span-2"><span className="etiket">Açıklama</span><textarea className="girdi min-h-20" value={f.aciklama} onChange={e => setF({ ...f, aciklama: e.target.value })} /></label>
        {durum && <div className="sm:col-span-2"><Uyari tur={durum.tur}>{durum.m}</Uyari></div>}
        <div className="flex gap-2"><Buton type="button" onClick={kaydet}>Kaydet</Buton>{f.id && <Buton type="button" tur="hayalet" onClick={() => setF(bos)}>Vazgeç</Buton>}</div>
      </div>
      <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
        {l.map(g => (
          <li key={g.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <span className="min-w-0 flex-1"><b>{g.kurum} · {g.ad}</b><span className="block text-sm text-slate-500">Son başvuru {g.sonBasvuru.replace('T', ' ')} · {kalan(g.sonBasvuru).metin}</span></span>
            <button type="button" className="text-sm font-semibold text-marka-800 hover:underline dark:text-marka-300" onClick={() => setF(g)}>Düzenle</button>
            <button type="button" className="text-sm text-red-700 hover:underline" onClick={() => window.confirm('Görev silinsin mi?') && deleteDoc(doc(fbDb(), 'sinavGorevleri', g.id))}>Sil</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------------- Okullar ---------------- */
function Okullar() {
  const [metin, setMetin] = useState('');
  const [tek, setTek] = useState({ ad: '', il: '', ilce: '', tur: '', kurumKodu: '' });
  const [durum, setDurum] = useState<Durum>(null);
  const [yuk, setYuk] = useState(false);
  const ilceler = ILLER.find(i => i.ad === tek.il)?.ilceler ?? [];
  const yaz = async (okullar: typeof tek[]) => {
    for (let i = 0; i < okullar.length; i += 400) {
      const b = writeBatch(fbDb());
      for (const o of okullar.slice(i, i + 400)) {
        const id = (o.kurumKodu || `${o.il}-${o.ilce}-${o.ad}`).replace(/[/\s]+/g, '-');
        b.set(doc(fbDb(), 'okullar', id), { ad: o.ad.trim(), il: o.il, ilce: o.ilce, tur: o.tur || null, kurumKodu: o.kurumKodu || null, aramaAdi: aramaAnahtari(o.ad) }, { merge: true });
      }
      await b.commit();
      setDurum({ tur: 'bilgi', m: `${Math.min(i + 400, okullar.length)} / ${okullar.length} okul yazıldı…` });
    }
  };
  return (
    <div className="grid gap-4">
      <div className="kart grid gap-3 sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">Okul ekle</h2>
        <div className="sm:col-span-2"><Alan id="ok-ad" etiket="Okul adı" value={tek.ad} onChange={e => setTek({ ...tek, ad: e.target.value })} /></div>
        <SecimAlani id="ok-il" etiket="İl" value={tek.il} onChange={e => setTek({ ...tek, il: e.target.value, ilce: '' })}><option value="">Seçin</option>{ILLER.map(i => <option key={i.kod}>{i.ad}</option>)}</SecimAlani>
        <SecimAlani id="ok-ilce" etiket="İlçe" value={tek.ilce} onChange={e => setTek({ ...tek, ilce: e.target.value })}><option value="">Seçin</option>{ilceler.map(x => <option key={x}>{x}</option>)}</SecimAlani>
        <Alan id="ok-tur" etiket="Tür" value={tek.tur} onChange={e => setTek({ ...tek, tur: e.target.value })} />
        <Alan id="ok-kod" etiket="Kurum kodu" value={tek.kurumKodu} onChange={e => setTek({ ...tek, kurumKodu: e.target.value })} />
        <Buton type="button" className="justify-self-start" disabled={!tek.ad || !tek.il || !tek.ilce} onClick={() => yaz([tek]).then(() => { setTek({ ...tek, ad: '', kurumKodu: '' }); setDurum({ tur: 'basari', m: 'Okul eklendi.' }); }).catch(e => setDurum({ tur: 'hata', m: hataMesaji(e) }))}>Ekle</Buton>
      </div>
      <div className="kart grid gap-3">
        <h2 className="font-semibold">Toplu içe aktar</h2>
        <p className="text-sm text-slate-500">Her satıra: <code>kurumKodu;Okul adı;İl;İlçe;Tür</code> (Excel'den noktalı virgülle ya da sekmeyle ayrılmış kopyalayabilirsin). İl ve ilçe adları listedekiyle aynı yazılmalı.</p>
        <textarea className="girdi min-h-40 font-mono text-sm" aria-label="Okul listesi" value={metin} onChange={e => setMetin(e.target.value)} placeholder="123456;Arhavi Anadolu Lisesi;Artvin;Arhavi;Anadolu Lisesi" />
        {durum && <Uyari tur={durum.tur}>{durum.m}</Uyari>}
        <Buton type="button" className="justify-self-start" yukleniyor={yuk} disabled={!metin.trim()} onClick={async () => {
          const satirlar = metin.split(/\r?\n/).map(s => s.split(/;|\t/).map(x => x.trim())).filter(p => p.length >= 4 && p[1]);
          const hatali = satirlar.filter(p => !ILLER.find(i => i.ad === p[2])?.ilceler.includes(p[3]));
          if (hatali.length) return setDurum({ tur: 'hata', m: `${hatali.length} satırda il/ilçe adı tanınmadı, ör. “${hatali[0].join(';')}”.` });
          setYuk(true);
          try { await yaz(satirlar.map(p => ({ kurumKodu: p[0], ad: p[1], il: p[2], ilce: p[3], tur: p[4] ?? '' }))); setMetin(''); setDurum({ tur: 'basari', m: `${satirlar.length} okul içe aktarıldı.` }); }
          catch (e) { setDurum({ tur: 'hata', m: hataMesaji(e) }); } finally { setYuk(false); }
        }}>İçe aktar</Buton>
      </div>
    </div>
  );
}

/* ---------------- Kullanıcılar ---------------- */
function Kullanicilar() {
  const [l, setL] = useState<KullaniciProfili[]>([]);
  const [son, setSon] = useState<DocumentSnapshot | null>(null);
  const [bitti, setBitti] = useState(false);
  const [ara, setAra] = useState('');
  const [durum, setDurum] = useState<Durum>(null);
  const getir = async (devam: boolean) => {
    try {
      const s = await getDocs(query(collection(fbDb(), 'users'), orderBy('olusturma', 'desc'), ...(devam && son ? [startAfter(son)] : []), limit(50)));
      const y = s.docs.map(d => ({ ...(d.data() as KullaniciProfili), uid: d.id }));
      setL(devam ? [...l, ...y] : y); setSon(s.docs[s.docs.length - 1] ?? null); setBitti(s.docs.length < 50);
    } catch (e) { setDurum({ tur: 'hata', m: hataMesaji(e) }); }
  };
  useEffect(() => { getir(false); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const a = aramaAnahtari(ara);
  const g = a.length >= 2 ? l.filter(u => aramaAnahtari(`${u.adSoyad} ${u.eposta} ${u.okulAdi}`).includes(a)) : l;
  return (
    <div className="grid gap-3">
      <input className="girdi" type="search" aria-label="Kullanıcı ara" placeholder="Ad, e-posta ya da okul (yüklenenler içinde)" value={ara} onChange={e => setAra(e.target.value)} />
      {durum && <Uyari tur={durum.tur}>{durum.m}</Uyari>}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left dark:bg-slate-800"><tr><th className="px-3 py-2">Ad soyad</th><th>E-posta</th><th>Okul</th><th>Kayıt</th><th>Rol</th><th>Paket</th></tr></thead>
          <tbody>{g.map(u => (
            <tr key={u.uid} className="border-t border-slate-100 dark:border-slate-800">
              <td className="px-3 py-2 font-medium">{u.adSoyad || '—'}</td><td>{u.eposta}</td><td className="max-w-56 truncate">{u.ilce} {u.okulAdi}</td><td>{tarihTR(u.olusturma)}</td><td>{u.rol}</td>
              <td><select aria-label={`${u.adSoyad} paketi`} className="rounded-lg border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-900" value={u.paket} onChange={async e => {
                try { await updateDoc(doc(fbDb(), 'users', u.uid), { paket: e.target.value }); setL(l.map(x => (x.uid === u.uid ? { ...x, paket: e.target.value as KullaniciProfili['paket'] } : x))); }
                catch (x) { setDurum({ tur: 'hata', m: hataMesaji(x) }); }
              }}><option value="ucretsiz">Ücretsiz</option><option value="premium">Premium</option></select></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      {!bitti && <Buton type="button" tur="ikincil" className="justify-self-start" onClick={() => getir(true)}>Daha fazla</Buton>}
      <p className="text-sm text-slate-500">Admin yetkisi güvenlik nedeniyle yalnızca sunucudan verilir: <code>node scripts/admin-yap.mjs eposta</code>.</p>
    </div>
  );
}

/* ---------------- Şikâyetler ---------------- */
interface Sikayet { id: string; hedefYol: string; ozet: string; neden: string; aciklama: string; sikayetEden: string; durum: string; olusturma: Timestamp | null }
function Sikayetler() {
  const [l, setL] = useState<Sikayet[]>([]);
  const [hepsi, setHepsi] = useState(false);
  const [durum, setDurum] = useState<Durum>(null);
  useEffect(() => onSnapshot(query(collection(fbDb(), 'sikayetler'), orderBy('olusturma', 'desc'), limit(200)), s => setL(s.docs.map(d => ({ ...(d.data() as Omit<Sikayet, 'id'>), id: d.id })))), []);
  const g = useMemo(() => l.filter(s => hepsi || s.durum === 'bekliyor'), [l, hepsi]);
  const isaretle = (s: Sikayet, d: string) => updateDoc(doc(fbDb(), 'sikayetler', s.id), { durum: d, islenme: serverTimestamp() });
  return (
    <div className="grid gap-3">
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={hepsi} onChange={e => setHepsi(e.target.checked)} />İşlenmiş şikâyetleri de göster</label>
      {durum && <Uyari tur={durum.tur}>{durum.m}</Uyari>}
      {g.length === 0 ? <div className="kart text-center text-slate-500">Bekleyen şikâyet yok.</div> : g.map(s => (
        <div key={s.id} className="kart grid gap-2">
          <p className="text-sm"><b>{s.neden}</b> · {tarihTR(s.olusturma)} · <span className="text-slate-500">{s.durum}</span></p>
          <blockquote className="rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-800">{s.ozet || '(içerik özeti yok)'}</blockquote>
          {s.aciklama && <p className="text-sm text-slate-600 dark:text-slate-400">Şikâyet eden: “{s.aciklama}”</p>}
          <p className="font-mono text-xs text-slate-400">{s.hedefYol}</p>
          {s.durum === 'bekliyor' && (
            <div className="flex flex-wrap gap-2">
              <Buton type="button" tur="tehlike" onClick={async () => { try { await deleteDoc(doc(fbDb(), s.hedefYol)); await isaretle(s, 'icerik-silindi'); setDurum({ tur: 'basari', m: 'İçerik silindi.' }); } catch (e) { setDurum({ tur: 'hata', m: hataMesaji(e) }); } }}>İçeriği sil</Buton>
              <Buton type="button" tur="ikincil" onClick={() => isaretle(s, 'yoksayildi')}>Yoksay</Buton>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default function AdminSayfasi() {
  const { sekme = '' } = useParams();
  return (
    <div>
      <SayfaBasligi baslik="Yönetim paneli" aciklama="Müfredat, hazır evraklar, sınav görevleri, okullar, kullanıcılar ve şikâyetler." />
      <nav aria-label="Yönetim bölümleri" className="-mx-4 mb-5 flex gap-1 overflow-x-auto px-4 pb-1">
        {SEKMELER.map(([y, ad]) => <NavLink key={y} end to={`/admin${y ? '/' + y : ''}`} className={({ isActive }) => `whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-semibold ${isActive ? 'border-marka-900 bg-marka-900 text-white dark:border-marka-600 dark:bg-marka-600' : 'border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800'}`}>{ad}</NavLink>)}
      </nav>
      {sekme === '' && <Istatistik />}
      {sekme === 'mufredat' && <Mufredat />}
      {sekme === 'arsiv' && <Arsiv />}
      {sekme === 'gorevler' && <Gorevler />}
      {sekme === 'okullar' && <Okullar />}
      {sekme === 'kullanicilar' && <Kullanicilar />}
      {sekme === 'sikayetler' && <Sikayetler />}
    </div>
  );
}
