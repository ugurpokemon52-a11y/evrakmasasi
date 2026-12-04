import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { doc, onSnapshot } from 'firebase/firestore';
import { Alan, Buton, Logo, SayfaYukleniyor, SecimAlani, Uyari } from '@/components/ui';
import { useAuth, type OgrenciOturumu } from '@/contexts/AuthContext';
import { fbDb, firebaseHazir } from '@/lib/firebase';
import { isoGun, tarihTR } from '@/lib/format';
import { hataMesaji } from '@/lib/hatalar';
import { ayAdi, dekontYukle, egitimAylari, ogrenciBildirimGonder, ogrenciBildirimleri } from '../servis';
import type { Bildirim, DekontBelgesi, StajOgrencisi } from '../types';

const DOSYA_SINIRI = 10 * 1024 * 1024;

function KodGirisi() {
  const { ogrenciGirisi, kullanici, ogrenci } = useAuth();
  const [kod, setKod] = useState('');
  const [hata, setHata] = useState('');
  const [yuk, setYuk] = useState(false);
  const gonder = async (e: FormEvent) => {
    e.preventDefault(); setHata('');
    const k = kod.replace(/\D/g, '');
    if (k.length !== 10) return setHata('Kod 10 haneli olmalı.');
    setYuk(true);
    try { await ogrenciGirisi(k); } catch (x) { setHata(hataMesaji(x)); } finally { setYuk(false); }
  };
  return (
    <div className="mx-auto max-w-sm py-6">
      <div className="mb-6 text-center"><Logo /><h1 className="mt-5 text-2xl font-bold">Öğrenci girişi</h1><p className="mt-1 text-slate-600 dark:text-slate-400">Staj dekontunu yükle, devamsızlığını bildir.</p></div>
      {kullanici && !ogrenci ? <Uyari tur="dikkat">Şu an öğretmen hesabıyla giriş yapılmış. Öğrenci girişi için önce çıkış yap.</Uyari> : (
        <form onSubmit={gonder} className="kart grid gap-4" noValidate>
          <div>
            <label htmlFor="kod" className="etiket">Öğretmeninin verdiği 10 haneli kod</label>
            <input id="kod" className="girdi text-center font-mono text-2xl tracking-[0.3em]" inputMode="numeric" autoComplete="one-time-code" maxLength={11}
              value={kod.replace(/\D/g, '').replace(/^(\d{5})(\d)/, '$1 $2')} onChange={e => setKod(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="00000 00000" />
          </div>
          {hata && <Uyari tur="hata">{hata}</Uyari>}
          <Buton type="submit" tur="vurgu" yukleniyor={yuk}>Giriş yap</Buton>
          <p className="text-center text-xs text-slate-500">Kodunu kimseyle paylaşma. Hesap ya da şifre gerekmez.</p>
        </form>
      )}
      <p className="mt-6 text-center text-sm"><Link to="/" className="text-marka-800 hover:underline dark:text-marka-300">Öğretmen misin? Ana sayfa</Link></p>
    </div>
  );
}

function Panel({ o: oturum }: { o: OgrenciOturumu }) {
  const { cikisYap } = useAuth();
  const [ogr, setOgr] = useState<StajOgrencisi | null | undefined>(undefined);
  const [dekont, setDekont] = useState<DekontBelgesi>({ aylar: {} });
  const [bildirimler, setBildirimler] = useState<Bildirim[]>([]);
  const [sekme, setSekme] = useState<'dekont' | 'devamsizlik'>('dekont');
  const [durum, setDurum] = useState<{ tur: 'basari' | 'hata'; m: string } | null>(null);
  const [yuk, setYuk] = useState(false);
  // formlar
  const aylar = egitimAylari().filter(a => a.v <= isoGun().slice(0, 7));
  const [ay, setAy] = useState(aylar[aylar.length - 1]?.v ?? '');
  const [tutar, setTutar] = useState('');
  const [dosya, setDosya] = useState<File | null>(null);
  const [tarih, setTarih] = useState(isoGun());
  const [neden, setNeden] = useState<'raporlu' | 'izinli' | 'mazeret'>('raporlu');
  const [aciklama, setAciklama] = useState('');

  useEffect(() => {
    const t = oturum.ogretmenUid, o = oturum.ogrenciId;
    const a = onSnapshot(doc(fbDb(), 'users', t, 'stajOgrencileri', o), s => setOgr(s.exists() ? ({ ...(s.data() as StajOgrencisi), id: s.id }) : null), () => setOgr(null));
    const b = onSnapshot(doc(fbDb(), 'users', t, 'stajDekontlar', o), s => setDekont(s.exists() ? (s.data() as DekontBelgesi) : { aylar: {} }), () => undefined);
    const c = ogrenciBildirimleri(t, o, setBildirimler);
    return () => { a(); b(); c(); };
  }, [oturum]);

  if (ogr === undefined) return <SayfaYukleniyor />;
  if (ogr === null) return <div className="mx-auto max-w-md"><Uyari tur="hata">Kaydın bulunamadı. Öğretmeninle görüş.</Uyari><Buton type="button" tur="ikincil" className="mt-4" onClick={cikisYap}>Çıkış</Buton></div>;

  const bekleyenDekont = new Set(bildirimler.filter(b => b.tur === 'dekont' && b.durum === 'bekliyor').map(b => b.tarih));
  const eksik = aylar.filter(a => dekont.aylar?.[a.v]?.durum !== 'teslim' && !bekleyenDekont.has(a.v));

  const gonder = async (f: () => Promise<void>, mesaj: string) => {
    setYuk(true); setDurum(null);
    try { await f(); setDurum({ tur: 'basari', m: mesaj }); setDosya(null); setAciklama(''); setTutar(''); }
    catch (e) { setDurum({ tur: 'hata', m: hataMesaji(e) }); } finally { setYuk(false); }
  };
  const dosyaKontrol = (f: File | null) => {
    if (f && f.size > DOSYA_SINIRI) { setDurum({ tur: 'hata', m: 'Dosya 10 MB\'tan büyük olamaz.' }); return; }
    if (f && !/^image\/|application\/pdf/.test(f.type)) { setDurum({ tur: 'hata', m: 'Yalnızca fotoğraf ya da PDF yükleyebilirsin.' }); return; }
    setDosya(f); setDurum(null);
  };

  return (
    <div className="mx-auto grid max-w-2xl gap-4">
      <div className="kart flex flex-wrap items-center gap-3">
        <div className="flex-1"><p className="text-sm text-slate-500">{ogr.okulAdi}</p><h1 className="text-xl font-bold">{ogr.ad}</h1><p className="text-sm">{ogr.sinif} · {ogr.isletmeAdi || 'işletme bilgisi yok'} · Koordinatör: {ogr.ogretmenAdi}</p></div>
        <Buton type="button" tur="ikincil" onClick={cikisYap}>Çıkış</Buton>
      </div>

      {eksik.length > 0
        ? <Uyari tur="dikkat"><b>Eksik dekont:</b> {eksik.map(a => a.ad).join(', ')}. Ücret dekontunu yüklemeyi unutma.</Uyari>
        : <Uyari tur="basari">Bütün ayların dekontu teslim edildi ya da onay bekliyor.</Uyari>}

      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-slate-900">
        {(['dekont', 'devamsizlik'] as const).map(s => <button key={s} type="button" onClick={() => setSekme(s)} className={`min-h-11 rounded-xl font-semibold ${sekme === s ? 'bg-white shadow dark:bg-slate-800' : 'text-slate-600 dark:text-slate-400'}`}>{s === 'dekont' ? 'Dekont yükle' : 'Devamsızlık bildir'}</button>)}
      </div>
      {durum && <Uyari tur={durum.tur}>{durum.m}</Uyari>}

      {sekme === 'dekont' ? (
        <form className="kart grid gap-3" onSubmit={e => { e.preventDefault(); if (!dosya) return setDurum({ tur: 'hata', m: 'Dekont dosyasını seç.' }); gonder(async () => {
          const d = await dekontYukle(oturum.ogrenciId, ay, dosya, oturum.ogretmenUid);
          await ogrenciBildirimGonder(oturum.ogretmenUid, oturum.ogrenciId, { tur: 'dekont', tarih: ay, neden: null, aciklama: '', dosyaYolu: d.yol, dosyaAdi: d.ad, tutar });
        }, 'Dekont gönderildi. Öğretmenin onaylayınca teslim alınmış sayılacak.'); }}>
          <SecimAlani id="p-ay" etiket="Hangi ayın dekontu?" value={ay} onChange={e => setAy(e.target.value)}>{aylar.map(a => <option key={a.v} value={a.v}>{a.ad}{dekont.aylar?.[a.v]?.durum === 'teslim' ? ' (teslim edildi)' : ''}</option>)}</SecimAlani>
          <Alan id="p-tutar" etiket="Tutar (TL, isteğe bağlı)" inputMode="decimal" value={tutar} onChange={e => setTutar(e.target.value)} />
          <div>
            <span className="etiket">Dekont fotoğrafı ya da PDF</span>
            <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 p-4 text-center hover:border-marka-500 dark:border-slate-700">
              <span className="font-semibold">{dosya ? dosya.name : 'Dosya seç ya da fotoğraf çek'}</span>
              <span className="text-xs text-slate-500">En fazla 10 MB</span>
              <input type="file" accept="image/*,application/pdf" className="sr-only" onChange={e => dosyaKontrol(e.target.files?.[0] ?? null)} />
            </label>
          </div>
          <Buton type="submit" tur="vurgu" yukleniyor={yuk}>Gönder</Buton>
        </form>
      ) : (
        <form className="kart grid gap-3" onSubmit={e => { e.preventDefault(); gonder(async () => {
          let d: { yol: string; ad: string } | null = null;
          if (dosya) d = await dekontYukle(oturum.ogrenciId, `belge-${tarih}`, dosya, oturum.ogretmenUid);
          await ogrenciBildirimGonder(oturum.ogretmenUid, oturum.ogrenciId, { tur: 'devamsizlik', tarih, neden, aciklama, dosyaYolu: d?.yol ?? null, dosyaAdi: d?.ad ?? null, tutar: '' });
        }, 'Bildirimin öğretmenine gönderildi. Onaylanınca çizelgeye işlenecek.'); }}>
          <Alan id="p-tarih" etiket="Gelemediğin gün" type="date" value={tarih} onChange={e => setTarih(e.target.value)} />
          <SecimAlani id="p-neden" etiket="Neden" value={neden} onChange={e => setNeden(e.target.value as typeof neden)}><option value="raporlu">Raporluyum</option><option value="izinli">İzinliyim (okul/işletme izni)</option><option value="mazeret">Başka bir mazeret</option></SecimAlani>
          <label><span className="etiket">Açıklama</span><textarea className="girdi min-h-20" value={aciklama} onChange={e => setAciklama(e.target.value)} placeholder="Kısaca açıkla" /></label>
          <label className="text-sm"><span className="etiket">Rapor ya da belge (isteğe bağlı)</span><input type="file" accept="image/*,application/pdf" onChange={e => dosyaKontrol(e.target.files?.[0] ?? null)} /></label>
          <Buton type="submit" tur="vurgu" yukleniyor={yuk} disabled={!aciklama.trim() && neden === 'mazeret'}>Bildir</Buton>
        </form>
      )}

      <div className="kart">
        <h2 className="mb-2 font-semibold">Gönderdiklerin</h2>
        {bildirimler.length === 0 ? <p className="text-sm text-slate-500">Henüz bir şey göndermedin.</p> : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {bildirimler.map(b => (
              <li key={b.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                <span className="flex-1">{b.tur === 'dekont' ? `${ayAdi(b.tarih)} dekontu` : `${tarihTR(b.tarih)} devamsızlık`}{b.ogretmenNotu && <span className="block text-slate-500">Öğretmen notu: {b.ogretmenNotu}</span>}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${b.durum === 'onaylandi' ? 'bg-emerald-100 text-emerald-800' : b.durum === 'reddedildi' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'}`}>{b.durum === 'onaylandi' ? 'Onaylandı' : b.durum === 'reddedildi' ? 'Reddedildi' : 'Onay bekliyor'}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function OgrenciPaneli() {
  const { ogrenci, yukleniyor } = useAuth();
  if (!firebaseHazir) return <Uyari tur="dikkat">Öğrenci paneli için Firebase bağlantısı gerekli.</Uyari>;
  if (yukleniyor) return <SayfaYukleniyor />;
  return ogrenci ? <Panel o={ogrenci} /> : <KodGirisi />;
}
