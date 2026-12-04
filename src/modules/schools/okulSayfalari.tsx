import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  addDoc, collection, deleteDoc, doc, getDoc, getDocs, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, startAfter, where,
  type DocumentSnapshot, type Timestamp
} from 'firebase/firestore';
import { Buton, SayfaBasligi, SayfaYukleniyor, SecimAlani, Uyari } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { fbDb, firebaseHazir } from '@/lib/firebase';
import { aramaAnahtari, tarihTR } from '@/lib/format';
import { hataMesaji } from '@/lib/hatalar';
import { SikayetDugmesi } from '@/lib/sikayet';
import { ILLER } from './data/ilIlce';
import type { Okul } from './types';

const SAYFA = 20;

/* ---------------- Okul listesi ---------------- */
export function OkullarSayfasi() {
  const { profil } = useAuth();
  const [il, setIl] = useState(profil?.il ?? '');
  const [ilce, setIlce] = useState(profil?.ilce ?? '');
  const [okullar, setOkullar] = useState<Okul[]>([]);
  const [son, setSon] = useState<DocumentSnapshot | null>(null);
  const [bitti, setBitti] = useState(false);
  const [yuk, setYuk] = useState(false);
  const [hata, setHata] = useState('');
  const [filtre, setFiltre] = useState('');
  const ilceler = ILLER.find(x => x.ad === il)?.ilceler ?? [];

  const getir = async (devam: boolean) => {
    if (!il || !firebaseHazir) return;
    setYuk(true); setHata('');
    try {
      const kosul = [where('il', '==', il), ...(ilce ? [where('ilce', '==', ilce)] : []), orderBy('ad'), ...(devam && son ? [startAfter(son)] : []), limit(SAYFA)];
      const s = await getDocs(query(collection(fbDb(), 'okullar'), ...kosul));
      const yeni = s.docs.map(d => ({ ...(d.data() as Omit<Okul, 'id'>), id: d.id }));
      setOkullar(devam ? [...okullar, ...yeni] : yeni);
      setSon(s.docs[s.docs.length - 1] ?? null);
      setBitti(s.docs.length < SAYFA);
    } catch (e) { setHata(hataMesaji(e)); } finally { setYuk(false); }
  };
  useEffect(() => { setOkullar([]); setSon(null); setBitti(false); if (il) getir(false); }, [il, ilce]); // eslint-disable-line react-hooks/exhaustive-deps

  const f = aramaAnahtari(filtre);
  const gorunen = f.length >= 2 ? okullar.filter(o => aramaAnahtari(o.ad).includes(f)) : okullar;

  return (
    <div>
      <SayfaBasligi baslik="Okullar" aciklama="İl ve ilçeye göre okulları gör; meslektaşlarının değerlendirmelerini oku, soru sor." />
      <div className="kart mb-4 grid gap-3 sm:grid-cols-3">
        <SecimAlani id="o-il" etiket="İl" value={il} onChange={e => { setIl(e.target.value); setIlce(''); }}><option value="">İl seçin</option>{ILLER.map(i => <option key={i.kod} value={i.ad}>{i.ad}</option>)}</SecimAlani>
        <SecimAlani id="o-ilce" etiket="İlçe" value={ilce} disabled={!il} onChange={e => setIlce(e.target.value)}><option value="">Bütün ilçeler</option>{ilceler.map(x => <option key={x}>{x}</option>)}</SecimAlani>
        <label><span className="etiket">Okul adı</span><input className="girdi" type="search" value={filtre} onChange={e => setFiltre(e.target.value)} placeholder="Yüklenenler içinde ara" /></label>
      </div>
      {hata && <Uyari tur="hata">{hata}</Uyari>}
      {!il ? <div className="kart text-center text-slate-500">Okulları görmek için il seç.</div> : (
        <>
          {gorunen.length === 0 && !yuk ? <div className="kart text-center text-slate-500">Bu seçimde okul bulunamadı.</div> : (
            <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              {gorunen.map(o => (
                <li key={o.id}><Link to={`/okullar/${o.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800">
                  <span className="min-w-0 flex-1"><span className="block font-medium">{o.ad}</span><span className="text-sm text-slate-500">{o.ilce} / {o.il}{o.tur ? ` · ${o.tur}` : ''}</span></span>
                  <span className="text-slate-400">›</span>
                </Link></li>
              ))}
            </ul>
          )}
          <div className="mt-4 flex items-center gap-3">
            {!bitti && <Buton type="button" tur="ikincil" yukleniyor={yuk} onClick={() => getir(true)}>Daha fazla göster</Buton>}
            <span className="text-sm text-slate-500">{okullar.length} okul gösteriliyor{bitti ? '' : ' · devamı var'}</span>
          </div>
        </>
      )}
    </div>
  );
}

/* ---------------- Okul sayfası ---------------- */
interface Degerlendirme { id: string; puan: number; yorum: string; adSoyad: string; brans: string; anonim: boolean; tarih: Timestamp | null }
interface Soru { id: string; metin: string; soranUid: string; soranAd: string; tarih: Timestamp | null }
interface Cevap { id: string; metin: string; uid: string; adSoyad: string; tarih: Timestamp | null }

function Yildizlar({ puan, sec }: { puan: number; sec?: (n: number) => void }) {
  return (
    <span className="inline-flex" aria-label={`${puan} / 5`}>
      {[1, 2, 3, 4, 5].map(n => sec
        ? <button key={n} type="button" aria-label={`${n} yıldız`} onClick={() => sec(n)} className={`px-0.5 text-2xl ${n <= puan ? 'text-vurgu-500' : 'text-slate-300 dark:text-slate-600'}`}>★</button>
        : <span key={n} className={n <= Math.round(puan) ? 'text-vurgu-500' : 'text-slate-300 dark:text-slate-600'}>★</span>)}
    </span>
  );
}

function SoruKarti({ okulId, s }: { okulId: string; s: Soru }) {
  const { kullanici, profil, ogrenci } = useAuth();
  const [cevaplar, setCevaplar] = useState<Cevap[]>([]);
  const [metin, setMetin] = useState('');
  const [hata, setHata] = useState('');
  useEffect(() => onSnapshot(query(collection(fbDb(), 'okullar', okulId, 'sorular', s.id, 'cevaplar'), orderBy('tarih')), x => setCevaplar(x.docs.map(d => ({ ...(d.data() as Omit<Cevap, 'id'>), id: d.id })))), [okulId, s.id]);
  return (
    <li className="kart grid gap-2">
      <p className="font-semibold">{s.metin}</p>
      <p className="text-xs text-slate-500">{s.soranAd} · {tarihTR(s.tarih)} <SikayetDugmesi hedefYol={`okullar/${okulId}/sorular/${s.id}`} ozet={s.metin} /></p>
      {cevaplar.map(c => (
        <div key={c.id} className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800">
          <p>{c.metin}</p>
          <p className="mt-1 text-xs text-slate-500">{c.adSoyad} · {tarihTR(c.tarih)} <SikayetDugmesi hedefYol={`okullar/${okulId}/sorular/${s.id}/cevaplar/${c.id}`} ozet={c.metin} />
            {kullanici?.uid === c.uid && <button type="button" className="ml-2 text-red-600 hover:underline" onClick={() => deleteDoc(doc(fbDb(), 'okullar', okulId, 'sorular', s.id, 'cevaplar', c.id))}>sil</button>}</p>
        </div>
      ))}
      {kullanici && profil && !ogrenci && (
        <div className="flex gap-2">
          <input className="girdi" aria-label="Cevap yaz" placeholder="Cevap yaz" value={metin} maxLength={1000} onChange={e => setMetin(e.target.value)} />
          <Buton type="button" disabled={!metin.trim()} onClick={() => addDoc(collection(fbDb(), 'okullar', okulId, 'sorular', s.id, 'cevaplar'), { metin: metin.trim(), uid: kullanici.uid, adSoyad: profil.adSoyad, tarih: serverTimestamp() }).then(() => setMetin('')).catch(e => setHata(hataMesaji(e)))}>Gönder</Buton>
        </div>
      )}
      {hata && <Uyari tur="hata">{hata}</Uyari>}
    </li>
  );
}

export function OkulSayfasi() {
  const { okulId = '' } = useParams();
  const { kullanici, profil, ogrenci } = useAuth();
  const [okul, setOkul] = useState<Okul | null | undefined>(undefined);
  const [degerlendirmeler, setDegerlendirmeler] = useState<Degerlendirme[]>([]);
  const [sorular, setSorular] = useState<Soru[]>([]);
  const [puan, setPuan] = useState(0);
  const [yorum, setYorum] = useState('');
  const [anonim, setAnonim] = useState(false);
  const [soru, setSoru] = useState('');
  const [durum, setDurum] = useState<{ tur: 'basari' | 'hata'; m: string } | null>(null);

  useEffect(() => {
    if (!firebaseHazir) return;
    getDoc(doc(fbDb(), 'okullar', okulId)).then(s => setOkul(s.exists() ? ({ ...(s.data() as Omit<Okul, 'id'>), id: s.id }) : null)).catch(() => setOkul(null));
    const a = onSnapshot(query(collection(fbDb(), 'okullar', okulId, 'degerlendirmeler'), orderBy('tarih', 'desc')), s => setDegerlendirmeler(s.docs.map(d => ({ ...(d.data() as Omit<Degerlendirme, 'id'>), id: d.id }))));
    const b = onSnapshot(query(collection(fbDb(), 'okullar', okulId, 'sorular'), orderBy('tarih', 'desc')), s => setSorular(s.docs.map(d => ({ ...(d.data() as Omit<Soru, 'id'>), id: d.id }))));
    return () => { a(); b(); };
  }, [okulId]);

  const benim = degerlendirmeler.find(d => d.id === kullanici?.uid);
  useEffect(() => { if (benim) { setPuan(benim.puan); setYorum(benim.yorum); setAnonim(benim.anonim); } }, [benim?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const ort = useMemo(() => (degerlendirmeler.length ? degerlendirmeler.reduce((a, d) => a + d.puan, 0) / degerlendirmeler.length : 0), [degerlendirmeler]);
  const dagilim = [5, 4, 3, 2, 1].map(n => degerlendirmeler.filter(d => d.puan === n).length);

  if (!firebaseHazir) return <Uyari tur="dikkat">Okul sayfaları için Firebase bağlantısı gerekli.</Uyari>;
  if (okul === undefined) return <SayfaYukleniyor />;
  if (okul === null) return <Uyari tur="hata">Okul bulunamadı. <Link to="/okullar" className="underline">Okullara dön</Link></Uyari>;
  const yazabilir = !!kullanici && !!profil && !ogrenci;

  return (
    <div className="mx-auto grid max-w-3xl gap-5">
      <Link to="/okullar" className="text-sm font-medium text-marka-800 hover:underline dark:text-marka-300">← Okullar</Link>
      <div>
        <p className="text-sm text-slate-500">{okul.ilce} / {okul.il}{okul.tur ? ` · ${okul.tur}` : ''}</p>
        <h1 className="text-2xl font-bold sm:text-3xl">{okul.ad}</h1>
        <div className="mt-2 flex items-center gap-3"><Yildizlar puan={ort} /><span className="font-semibold">{ort ? ort.toFixed(1) : '—'}</span><span className="text-sm text-slate-500">{degerlendirmeler.length} değerlendirme</span></div>
      </div>

      {degerlendirmeler.length > 0 && (
        <div className="kart grid gap-1.5">
          {dagilim.map((n, i) => (
            <div key={i} className="grid grid-cols-[2.5rem_1fr_2rem] items-center gap-2 text-sm">
              <span>{5 - i} ★</span><span className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><span className="block h-full bg-vurgu-500" style={{ width: `${(n / degerlendirmeler.length) * 100}%` }} /></span><span className="text-right text-slate-500">{n}</span>
            </div>
          ))}
        </div>
      )}

      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">Öğretmen değerlendirmeleri</h2>
        {yazabilir ? (
          <div className="kart grid gap-3">
            <p className="text-sm font-medium">{benim ? 'Değerlendirmeni güncelle' : 'Bu okulu değerlendir'}</p>
            <Yildizlar puan={puan} sec={setPuan} />
            <textarea className="girdi min-h-24" aria-label="Yorum" maxLength={1000} placeholder="Okulun ortamı, yönetimi, öğrencileri, ulaşımı…" value={yorum} onChange={e => setYorum(e.target.value)} />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={anonim} onChange={e => setAnonim(e.target.checked)} />Adım görünmesin</label>
            {durum && <Uyari tur={durum.tur}>{durum.m}</Uyari>}
            <div className="flex gap-2">
              <Buton type="button" disabled={!puan} onClick={() => setDoc(doc(fbDb(), 'okullar', okulId, 'degerlendirmeler', kullanici!.uid), { puan, yorum: yorum.trim(), anonim, adSoyad: anonim ? '' : profil!.adSoyad, brans: profil!.brans, tarih: serverTimestamp() })
                .then(() => setDurum({ tur: 'basari', m: 'Değerlendirmen kaydedildi.' })).catch(e => setDurum({ tur: 'hata', m: hataMesaji(e) }))}>{benim ? 'Güncelle' : 'Gönder'}</Buton>
              {benim && <Buton type="button" tur="tehlike" onClick={() => deleteDoc(doc(fbDb(), 'okullar', okulId, 'degerlendirmeler', kullanici!.uid)).then(() => { setPuan(0); setYorum(''); })}>Sil</Buton>}
            </div>
          </div>
        ) : <div className="kart text-sm">Değerlendirme yazmak için <Link className="font-semibold underline" to={`/giris?donus=/okullar/${okulId}`}>öğretmen hesabınla giriş yap</Link>.</div>}
        {degerlendirmeler.length === 0 ? <p className="text-sm text-slate-500">Henüz değerlendirme yok.</p> : (
          <ul className="grid gap-2">
            {degerlendirmeler.map(d => (
              <li key={d.id} className="kart">
                <div className="flex flex-wrap items-center gap-2"><Yildizlar puan={d.puan} /><span className="text-sm font-semibold">{d.anonim ? 'Bir öğretmen' : d.adSoyad}</span><span className="text-xs text-slate-500">{d.brans} · {tarihTR(d.tarih)}</span></div>
                {d.yorum && <p className="mt-2 text-[15px]">{d.yorum}</p>}
                <div className="mt-1"><SikayetDugmesi hedefYol={`okullar/${okulId}/degerlendirmeler/${d.id}`} ozet={d.yorum} /></div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">Soru-cevap</h2>
        {yazabilir && (
          <div className="flex gap-2">
            <input className="girdi" aria-label="Soru" maxLength={500} placeholder="Bu okul hakkında bir soru sor" value={soru} onChange={e => setSoru(e.target.value)} />
            <Buton type="button" disabled={soru.trim().length < 5} onClick={() => addDoc(collection(fbDb(), 'okullar', okulId, 'sorular'), { metin: soru.trim(), soranUid: kullanici!.uid, soranAd: profil!.adSoyad, tarih: serverTimestamp() }).then(() => setSoru('')).catch(e => setDurum({ tur: 'hata', m: hataMesaji(e) }))}>Sor</Buton>
          </div>
        )}
        {sorular.length === 0 ? <p className="text-sm text-slate-500">Henüz soru sorulmamış.</p> : <ul className="grid gap-3">{sorular.map(s => <SoruKarti key={s.id} okulId={okulId} s={s} />)}</ul>}
      </section>
    </div>
  );
}
