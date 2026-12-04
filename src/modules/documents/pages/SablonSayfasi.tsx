import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Buton, SayfaBasligi, SayfaYukleniyor, Uyari } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { hataMesaji } from '@/lib/hatalar';
import CiktiDugmeleri from '../CiktiDugmeleri';
import { evrakGetir, evrakKaydet } from '../evrakServisi';
import FormAlanlari from '../FormAlanlari';
import { sablon as sablonBul, type Veri } from '../sablonlar';
import { m } from '../sablonlar/tip';

export default function SablonSayfasi() {
  const { sablonId = '', kayitId } = useParams();
  const { profil } = useAuth();
  const git = useNavigate();
  const s = sablonBul(sablonId);
  const [veri, setVeri] = useState<Veri | null>(null);
  const [id, setId] = useState<string | null>(kayitId ?? null);
  const [durum, setDurum] = useState<{ tur: 'basari' | 'hata'; m: string } | null>(null);
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [degisti, setDegisti] = useState(false);
  const idRef = useRef(id);
  idRef.current = id;

  useEffect(() => {
    if (!s || !profil) return;
    if (!kayitId) { setVeri(s.varsayilan(profil)); return; }
    evrakGetir(kayitId).then(k => {
      if (!k || k.tur !== s.id) { setDurum({ tur: 'hata', m: 'Evrak bulunamadı.' }); setVeri(s.varsayilan(profil)); setId(null); return; }
      setVeri({ ...s.varsayilan(profil), ...k.veri });
    }).catch(e => setDurum({ tur: 'hata', m: hataMesaji(e) }));
  }, [s, profil, kayitId]);

  if (!s) return <Uyari tur="hata">Şablon bulunamadı. <Link to="/planlar" className="underline">Şablonlara dön</Link></Uyari>;
  if (!veri || !profil) return <SayfaYukleniyor />;

  const kaydet = async (sessiz = false) => {
    setKaydediliyor(true);
    try {
      const yeni = await evrakKaydet(idRef.current, s.id, s.baslik(veri, profil).trim() || s.ad, veri);
      if (!idRef.current) { setId(yeni); idRef.current = yeni; git(`/evrak/${s.id}/${yeni}`, { replace: true }); }
      setDegisti(false);
      if (!sessiz) setDurum({ tur: 'basari', m: 'Evrak kaydedildi.' });
      return yeni;
    } catch (e) { setDurum({ tur: 'hata', m: hataMesaji(e) }); throw e; }
    finally { setKaydediliyor(false); }
  };

  const alanDegisti = (ad: string, d: Veri[string]) => {
    let yeni: Veri = { ...veri, [ad]: d };
    const tetik = s.secimDegisince?.[ad];
    if (tetik && typeof d === 'string' && window.confirm('Seçime uygun hazır içerik yüklensin mi? Bu bölümde yaptığın değişiklikler yenisiyle değişir.')) {
      yeni = { ...yeni, ...tetik(yeni, profil) } as Veri;
    }
    setVeri(yeni); setDegisti(true); setDurum(null);
  };

  const zorunluEksik = s.alanlar.filter(a => 'zorunlu' in a && a.zorunlu && 'ad' in a && !m(veri, a.ad).trim()).map(a => a.etiket);

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/planlar#evraklar" className="text-sm font-medium text-marka-800 hover:underline dark:text-marka-300">← Plan ve evraklar</Link>
      <SayfaBasligi baslik={s.ad} aciklama={s.aciklama} />
      <form className="kart grid gap-5" onSubmit={e => { e.preventDefault(); kaydet().catch(() => undefined); }}>
        <FormAlanlari alanlar={s.alanlar} veri={veri} degisti={alanDegisti} />
        {durum && <Uyari tur={durum.tur}>{durum.m}</Uyari>}
        <div className="flex flex-wrap items-center gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <Buton type="submit" tur="birincil" yukleniyor={kaydediliyor}>Kaydet</Buton>
          <span className="text-sm text-slate-500">{degisti ? 'Kaydedilmemiş değişiklik var' : id ? 'Kaydedildi' : 'Henüz kaydedilmedi'}</span>
        </div>
      </form>

      <div className="kart mt-5">
        <h2 className="mb-1 font-semibold text-slate-900 dark:text-white">Belgeyi al</h2>
        <p className="mb-3 text-sm text-slate-500">Belge üretilmeden önce form kaydedilir; dosya indirilir ve Dosyalarım'a eklenir.</p>
        {zorunluEksik.length ? <Uyari tur="dikkat">Önce şu alanları doldur: {zorunluEksik.join(', ')}.</Uyari> : (
          <CiktiDugmeleri bicimler={s.bicimler} tur={s.id} turAdi={s.ad} kaynak={() => (idRef.current ? { tip: 'evrak', id: idRef.current } : null)}
            belge={async () => { await kaydet(true); return s.belge(veri, profil); }} />
        )}
      </div>
    </div>
  );
}
