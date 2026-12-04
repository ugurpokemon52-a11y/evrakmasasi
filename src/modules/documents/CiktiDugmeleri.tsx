import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Buton, Uyari } from '@/components/ui';
import { hataMesaji } from '@/lib/hatalar';
import { belgeUretVeKaydet, type DosyaKaydi } from './dosyaServisi';
import { BICIM_BILGI, type Belge, type Bicim } from './model';

interface Props {
  /** Düğmeye basıldığında güncel belgeyi döndürür (önce kaydetme gibi işler yapılabilir). */
  belge: () => Promise<Belge> | Belge;
  bicimler: Bicim[];
  tur: string;
  turAdi: string;
  kaynak: DosyaKaydi['kaynak'] | (() => DosyaKaydi['kaynak']);
  ek?: string;
}

/** Word / PDF / Excel düğmeleri: belgeyi üretir, indirir, Dosyalarım'a kaydeder. */
export default function CiktiDugmeleri({ belge, bicimler, tur, turAdi, kaynak, ek }: Props) {
  const [calisan, setCalisan] = useState<Bicim | null>(null);
  const [durum, setDurum] = useState<{ tur: 'basari' | 'hata' | 'dikkat'; m: string } | null>(null);

  const uret = async (b: Bicim) => {
    setCalisan(b); setDurum(null);
    try {
      const bel = await belge();
      const s = await belgeUretVeKaydet(bel, b, { tur, turAdi, kaynak: typeof kaynak === 'function' ? kaynak() : kaynak });
      setDurum(s.bulutta
        ? { tur: 'basari', m: `${BICIM_BILGI[b].ad} dosyası indirildi ve Dosyalarım'a kaydedildi.` }
        : { tur: 'dikkat', m: `${BICIM_BILGI[b].ad} dosyası indirildi. Bulut depolama kullanılamadığı için Dosyalarım'da yalnızca kaydı tutuldu.` });
    } catch (e) {
      setDurum({ tur: 'hata', m: hataMesaji(e) });
    } finally { setCalisan(null); }
  };

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        {bicimler.map((b, i) => (
          <Buton key={b} type="button" tur={i === 0 ? 'vurgu' : 'ikincil'} yukleniyor={calisan === b} disabled={!!calisan && calisan !== b} onClick={() => uret(b)}>
            {BICIM_BILGI[b].ad}{ek ? ` ${ek}` : ''}
          </Buton>
        ))}
      </div>
      {durum && <Uyari tur={durum.tur}>{durum.m} {durum.tur !== 'hata' && <Link to="/dosyalarim" className="font-semibold underline">Dosyalarım</Link>}</Uyari>}
    </div>
  );
}
