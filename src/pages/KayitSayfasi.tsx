import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ProfilFormu from '@/components/ProfilFormu';
import { Alan, Buton, Uyari } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { hataMesaji } from '@/lib/hatalar';
import { BOS_PROFIL, profilEksikleri, type ProfilAlanlari } from '@/types/kullanici';
import { uygulamaIcinde } from '@/lib/platform';
import { AuthKabugu, Ayrac, GoogleDugmesi } from './GirisSayfasi';

export default function KayitSayfasi() {
  const { kayitOl } = useAuth();
  const [prm] = useSearchParams();
  const [eposta, setEposta] = useState('');
  const [sifre, setSifre] = useState('');
  const [sifre2, setSifre2] = useState('');
  const [alanlar, setAlanlar] = useState<ProfilAlanlari>(BOS_PROFIL);
  const [hata, setHata] = useState('');
  const [yuk, setYuk] = useState(false);

  const gonder = async (e: FormEvent) => {
    e.preventDefault(); setHata('');
    const eksik = profilEksikleri(alanlar);
    if (!eposta.trim()) eksik.unshift('E-posta');
    if (eksik.length) return setHata('Eksik alanlar: ' + eksik.join(', ') + '.');
    if (sifre.length < 6) return setHata('Şifre en az 6 karakter olmalı.');
    if (sifre !== sifre2) return setHata('Şifreler aynı değil.');
    setYuk(true);
    try { await kayitOl(eposta, sifre, alanlar); } catch (x) { setHata(hataMesaji(x)); setYuk(false); }
  };

  return (
    <AuthKabugu baslik="Öğretmen hesabı oluştur" alt={<>Zaten hesabın var mı? <Link to={`/giris${prm.toString() ? '?' + prm : ''}`} className="font-semibold text-marka-800 hover:underline dark:text-marka-300">Giriş yap</Link></>}>
      <GoogleDugmesi metin="Google ile kayıt ol" />
      {!uygulamaIcinde && <p className="-mt-2 text-center text-xs text-slate-500">Google ile kayıt olursan okul bilgilerini bir sonraki adımda girersin.</p>}
      <Ayrac />
      <form onSubmit={gonder} className="grid gap-4" noValidate>
        <Alan id="eposta" etiket="E-posta" type="email" autoComplete="email" inputMode="email" required value={eposta} onChange={e => setEposta(e.target.value)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Alan id="sifre" etiket="Şifre" type="password" autoComplete="new-password" required minLength={6} value={sifre} onChange={e => setSifre(e.target.value)} ipucu="En az 6 karakter" />
          <Alan id="sifre2" etiket="Şifre (tekrar)" type="password" autoComplete="new-password" required value={sifre2} onChange={e => setSifre2(e.target.value)} />
        </div>
        <hr className="border-slate-200 dark:border-slate-800" />
        <ProfilFormu deger={alanlar} degisti={setAlanlar} />
        {hata && <Uyari tur="hata">{hata}</Uyari>}
        <Buton type="submit" tur="vurgu" yukleniyor={yuk}>Hesabı oluştur</Buton>
      </form>
    </AuthKabugu>
  );
}
