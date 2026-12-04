import { useEffect, useMemo, useState } from 'react';
import { Alan, SecimAlani } from '@/components/ui';
import { aramaAnahtari } from '@/lib/format';
import { ILLER } from './data/ilIlce';
import { ilceOkullari } from './okulServisi';
import type { Okul } from './types';

interface Deger { il: string; ilce: string; okulId: string | null; okulAdi: string }
interface Props { deger: Deger; degisti: (d: Deger) => void; zorunlu?: boolean }

/** İl → ilçe → okul seçimi. Okul veritabanında bulunmayan okul elle yazılabilir. */
export default function OkulSecici({ deger, degisti, zorunlu }: Props) {
  const [okullar, setOkullar] = useState<Okul[]>([]);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [elle, setElle] = useState(false);
  const [filtre, setFiltre] = useState('');

  const ilceler = useMemo(() => ILLER.find(i => i.ad === deger.il)?.ilceler ?? [], [deger.il]);

  useEffect(() => {
    let iptal = false;
    setOkullar([]);
    if (!deger.il || !deger.ilce) return;
    setYukleniyor(true);
    ilceOkullari(deger.il, deger.ilce)
      .then(l => { if (!iptal) { setOkullar(l); if (!l.length) setElle(true); } })
      .catch(() => { if (!iptal) setElle(true); })
      .finally(() => { if (!iptal) setYukleniyor(false); });
    return () => { iptal = true; };
  }, [deger.il, deger.ilce]);

  useEffect(() => { if (deger.okulAdi && !deger.okulId) setElle(true); }, [deger.okulAdi, deger.okulId]);

  const gorunen = useMemo(() => {
    const f = aramaAnahtari(filtre);
    return f.length < 2 ? okullar : okullar.filter(o => aramaAnahtari(o.ad).includes(f));
  }, [okullar, filtre]);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <SecimAlani id="il" etiket="İl" required={zorunlu} value={deger.il}
        onChange={e => degisti({ il: e.target.value, ilce: '', okulId: null, okulAdi: '' })}>
        <option value="">İl seçin</option>
        {ILLER.map(i => <option key={i.kod} value={i.ad}>{i.ad}</option>)}
      </SecimAlani>
      <SecimAlani id="ilce" etiket="İlçe" required={zorunlu} value={deger.ilce} disabled={!deger.il}
        onChange={e => degisti({ ...deger, ilce: e.target.value, okulId: null, okulAdi: '' })}>
        <option value="">{deger.il ? 'İlçe seçin' : 'Önce il seçin'}</option>
        {ilceler.map(i => <option key={i} value={i}>{i}</option>)}
      </SecimAlani>

      <div className="sm:col-span-2">
        {elle || !okullar.length ? (
          <Alan id="okulAdi" etiket="Okul" required={zorunlu} disabled={!deger.ilce} value={deger.okulAdi}
            placeholder={deger.ilce ? 'Okulunuzun tam adı' : 'Önce ilçe seçin'}
            ipucu={yukleniyor ? 'Okul listesi yükleniyor…' : deger.ilce && !okullar.length ? 'Bu ilçe için okul listesi henüz yok; okulun adını yazın.' : undefined}
            onChange={e => degisti({ ...deger, okulId: null, okulAdi: e.target.value })} />
        ) : (
          <div className="grid gap-2">
            {okullar.length > 12 && (
              <Alan id="okulAra" etiket="Okul ara" value={filtre} placeholder="En az 2 harf yazın" onChange={e => setFiltre(e.target.value)} />
            )}
            <SecimAlani id="okul" etiket="Okul" required={zorunlu} value={deger.okulId ?? ''}
              onChange={e => { const o = okullar.find(x => x.id === e.target.value); degisti({ ...deger, okulId: o?.id ?? null, okulAdi: o?.ad ?? '' }); }}>
              <option value="">{gorunen.length} okul arasından seçin</option>
              {gorunen.map(o => <option key={o.id} value={o.id}>{o.ad}</option>)}
            </SecimAlani>
          </div>
        )}
        {okullar.length > 0 && (
          <button type="button" className="mt-2 text-sm font-medium text-marka-700 underline-offset-2 hover:underline dark:text-marka-300"
            onClick={() => { setElle(!elle); degisti({ ...deger, okulId: null, okulAdi: '' }); }}>
            {elle ? 'Listeden seç' : 'Okulum listede yok, elle yazacağım'}
          </button>
        )}
      </div>
    </div>
  );
}
