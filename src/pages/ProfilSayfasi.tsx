import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import ProfilFormu from '@/components/ProfilFormu';
import { Buton, SayfaBasligi, Uyari } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { tarihTR } from '@/lib/format';
import { hataMesaji } from '@/lib/hatalar';
import { BOS_PROFIL, KADEMELER, profilEksikleri, type ProfilAlanlari } from '@/types/kullanici';

function profildenAlanlar(p: Partial<ProfilAlanlari> | null, yedekAd = ''): ProfilAlanlari {
  return { ...BOS_PROFIL, ...(p ?? {}), adSoyad: p?.adSoyad || yedekAd, okulId: p?.okulId ?? null };
}

/** /profil ve /profil/tamamla aynı bileşeni kullanır. */
export default function ProfilSayfasi({ tamamla }: { tamamla?: boolean }) {
  const { kullanici, profil, profilKaydet, cikisYap } = useAuth();
  const [prm] = useSearchParams();
  const git = useNavigate();
  const [alanlar, setAlanlar] = useState<ProfilAlanlari>(() => profildenAlanlar(profil, kullanici?.displayName ?? ''));
  const [durum, setDurum] = useState<{ tur: 'hata' | 'basari'; m: string } | null>(null);
  const [yuk, setYuk] = useState(false);
  const donus = prm.get('donus');

  // Profil sunucudan sonradan gelirse formu bir kez doldur.
  const [dolduruldu, setDolduruldu] = useState(!!profil);
  useEffect(() => {
    if (profil && !dolduruldu) { setAlanlar(profildenAlanlar(profil, kullanici?.displayName ?? '')); setDolduruldu(true); }
  }, [profil, dolduruldu, kullanici]);

  useEffect(() => {
    if (tamamla && profil?.profilTamam) git(donus && donus.startsWith('/') ? donus : '/', { replace: true });
  }, [tamamla, profil?.profilTamam, donus, git]);

  const gonder = async (e: FormEvent) => {
    e.preventDefault(); setDurum(null);
    const eksik = profilEksikleri(alanlar);
    if (eksik.length) return setDurum({ tur: 'hata', m: 'Eksik alanlar: ' + eksik.join(', ') + '.' });
    setYuk(true);
    try { await profilKaydet(alanlar); setDurum({ tur: 'basari', m: 'Profil kaydedildi.' }); }
    catch (x) { setDurum({ tur: 'hata', m: hataMesaji(x) }); }
    finally { setYuk(false); }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <SayfaBasligi
        baslik={tamamla ? 'Profilini tamamla' : 'Profilim'}
        aciklama={tamamla ? 'Belgelerin başlık ve imza alanlarına yazılacak bilgileri bir kez gir. Sonra profilinden değiştirebilirsin.' : 'Bu bilgiler ürettiğin bütün belgelerde kullanılır.'} />

      {!tamamla && profil && (
        <div className="kart mb-5 grid gap-1 text-sm sm:grid-cols-3">
          <div><span className="text-slate-500">E-posta</span><p className="truncate font-medium">{profil.eposta}</p></div>
          <div><span className="text-slate-500">Paket</span><p className="font-medium">{profil.paket === 'premium' ? 'Premium' : 'Ücretsiz'}</p></div>
          <div><span className="text-slate-500">Üyelik tarihi</span><p className="font-medium">{tarihTR(profil.olusturma) || '—'}</p></div>
        </div>
      )}

      <form onSubmit={gonder} className="kart grid gap-5" noValidate>
        <ProfilFormu deger={alanlar} degisti={setAlanlar} />
        {durum && <Uyari tur={durum.tur}>{durum.m}</Uyari>}
        <div className="flex flex-wrap gap-3">
          <Buton type="submit" yukleniyor={yuk}>{tamamla ? 'Kaydet ve devam et' : 'Değişiklikleri kaydet'}</Buton>
          {tamamla && <Buton type="button" tur="hayalet" onClick={async () => { await cikisYap(); git('/'); }}>Çıkış yap</Buton>}
        </div>
      </form>

      {!tamamla && alanlar.okulAdi && (
        <div className="kart mt-5">
          <h2 className="font-semibold text-slate-900 dark:text-white">Belgelerde böyle görünecek</h2>
          <div className="mt-3 rounded-xl border border-dashed border-slate-300 p-4 font-serif text-sm dark:border-slate-700">
            <p className="text-center font-bold">{alanlar.ilce.toLocaleUpperCase('tr-TR')} {alanlar.okulAdi.toLocaleUpperCase('tr-TR')}</p>
            <div className="mt-6 flex justify-between gap-4 text-center">
              <p>{alanlar.adSoyad}<br /><span className="text-slate-500">{alanlar.brans} Öğretmeni</span></p>
              <p>UYGUNDUR<br />…/…/……<br /><br />{alanlar.mudurAdi}<br /><span className="text-slate-500">Okul Müdürü</span></p>
            </div>
          </div>
          <p className="mt-2 text-xs text-slate-500">Kademe: {KADEMELER.find(k => k.deger === alanlar.kademe)?.ad ?? '—'}</p>
        </div>
      )}
    </div>
  );
}
