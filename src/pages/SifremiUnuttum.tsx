import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Alan, Buton, Uyari } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { hataMesaji } from '@/lib/hatalar';
import { AuthKabugu } from './GirisSayfasi';

export default function SifremiUnuttum() {
  const { sifreSifirla } = useAuth();
  const [eposta, setEposta] = useState('');
  const [durum, setDurum] = useState<{ tur: 'hata' | 'basari'; m: string } | null>(null);
  const [yuk, setYuk] = useState(false);

  const gonder = async (e: FormEvent) => {
    e.preventDefault(); setDurum(null); setYuk(true);
    try {
      await sifreSifirla(eposta);
      setDurum({ tur: 'basari', m: 'Bu e-postayla bir hesap varsa şifre yenileme bağlantısı gönderildi. Gereksiz (spam) klasörünü de kontrol et.' });
    } catch (x) { setDurum({ tur: 'hata', m: hataMesaji(x) }); } finally { setYuk(false); }
  };

  return (
    <AuthKabugu baslik="Şifreni yenile" alt={<Link to="/giris" className="font-semibold text-marka-800 hover:underline dark:text-marka-300">Girişe dön</Link>}>
      <form onSubmit={gonder} className="grid gap-4" noValidate>
        <Alan id="eposta" etiket="Hesabının e-posta adresi" type="email" autoComplete="email" required value={eposta} onChange={e => setEposta(e.target.value)} />
        {durum && <Uyari tur={durum.tur}>{durum.m}</Uyari>}
        <Buton type="submit" yukleniyor={yuk}>Yenileme bağlantısı gönder</Buton>
      </form>
    </AuthKabugu>
  );
}
