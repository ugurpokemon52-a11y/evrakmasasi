import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Buton, LinkButon, SayfaBasligi, SayfaYukleniyor, Uyari } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { tarihTR } from '@/lib/format';
import { hataMesaji } from '@/lib/hatalar';
import { duzenUret, kapasite, ornekSinif } from '../duzen';
import OturmaDuzenleyici from '../OturmaDuzenleyici';
import { oturmaDinle, oturmaKaydet, oturmalariDinle, oturmaSil, yerelOku, yerelYaz } from '../servis';
import type { OturmaPlani } from '../types';

function bosPlan(): OturmaPlani {
  return { id: 'yeni', ad: 'Yeni oturma planı', sinif: '', ...duzenUret({ sablon: 'ikili', gruplar: 3, siralar: 5, kisi: 2 }), esyalar: { ogretmenMasasi: 'sag', kapi: { kenar: 'sag', konum: 'on' }, pencere: 'sol' }, ogrenciler: [], yerlesim: {}, ayriCiftler: [] };
}

/** Giriş yapmadan: tarayıcıda saklanan 30 kişilik örnek sınıf. Girişliyse: kayıtlı planların listesi. */
export function OturmaListesi() {
  const { kullanici, yukleniyor } = useAuth();
  const [planlar, setPlanlar] = useState<OturmaPlani[] | null>(null);
  const [hata, setHata] = useState('');
  useEffect(() => { if (kullanici) return oturmalariDinle(setPlanlar, e => setHata(hataMesaji(e))); }, [kullanici]);
  if (yukleniyor) return <SayfaYukleniyor />;

  if (!kullanici) {
    const p = yerelOku() ?? ornekSinif();
    return (
      <div>
        <SayfaBasligi baslik="Sınıf oturma planı" aciklama="Giriş yapmadan 30 kişilik örnek sınıfla dene. Planını kaydetmek ve Dosyalarım'a eklemek için giriş yap." />
        <OrnekDuzenleyici p={p} />
      </div>
    );
  }
  return (
    <div>
      <SayfaBasligi baslik="Oturma planlarım" aciklama="Sınıf krokisini kur, öğrencileri boya ve kurallara göre yerleştir, Excel olarak al." sag={<LinkButon to="/oturma-plani/yeni" tur="vurgu">+ Yeni oturma planı</LinkButon>} />
      {hata && <Uyari tur="hata">{hata}</Uyari>}
      {planlar === null ? <p className="text-slate-500">Yükleniyor…</p> : planlar.length === 0 ? (
        <div className="kart text-center"><p className="text-slate-600 dark:text-slate-400">Henüz oturma planın yok.</p><LinkButon to="/oturma-plani/yeni" className="mt-4">İlk planı oluştur</LinkButon></div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {planlar.map(p => (
            <li key={p.id} className="kart">
              <Link to={`/oturma-plani/${p.id}`} className="block">
                <p className="text-sm text-slate-500">{p.sinif || 'Sınıf belirtilmedi'}</p>
                <h3 className="text-lg font-semibold hover:underline">{p.ad}</h3>
                <p className="text-sm text-slate-500">{p.ogrenciler.length} öğrenci · {kapasite(p)} koltuk · {tarihTR(p.guncelleme)}</p>
              </Link>
              <button type="button" className="mt-2 text-sm text-red-700 hover:underline dark:text-red-400" onClick={() => window.confirm(`“${p.ad}” silinsin mi?`) && oturmaSil(p.id).catch(e => setHata(hataMesaji(e)))}>Sil</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function OrnekDuzenleyici({ p }: { p: OturmaPlani }) {
  const [anahtar, setAnahtar] = useState(0);
  // Örnek planı her değişiklikte tarayıcıya yazmak için düzenleyicinin dışında küçük bir kaydetme düğmesi
  return (
    <div className="grid gap-3" key={anahtar}>
      <OturmaDuzenleyici baslangic={p} kaydet={async x => { yerelYaz(x); return 'ornek'; }} />
      <Buton type="button" tur="hayalet" className="justify-self-start" onClick={() => { try { localStorage.removeItem('em-oturma-ornek'); } catch { /* yok */ } setAnahtar(anahtar + 1); }}>Örneği sıfırla</Buton>
    </div>
  );
}

export function OturmaPlaniSayfasi() {
  const { planId = '' } = useParams();
  const { kullanici } = useAuth();
  const git = useNavigate();
  const [p, setP] = useState<OturmaPlani | null | undefined>(planId === 'yeni' ? bosPlan() : undefined);
  const [hata, setHata] = useState('');
  useEffect(() => {
    if (planId === 'yeni' || !kullanici) return;
    let ilk = true;
    // İlk yüklemeden sonra gelen güncellemeler düzenleyiciyi sıfırlamasın diye yalnızca ilk değer alınır.
    return oturmaDinle(planId, x => { if (ilk) { setP(x); ilk = false; } }, e => setHata(hataMesaji(e)));
  }, [planId, kullanici]);

  if (!kullanici) return <Uyari tur="dikkat">Kayıtlı planları görmek için <Link className="underline" to={`/giris?donus=/oturma-plani/${planId}`}>giriş yap</Link>.</Uyari>;
  if (hata) return <Uyari tur="hata">{hata}</Uyari>;
  if (p === undefined) return <SayfaYukleniyor />;
  if (p === null) return <Uyari tur="hata">Plan bulunamadı. <Link to="/oturma-plani" className="underline">Planlara dön</Link></Uyari>;
  return (
    <div>
      <Link to="/oturma-plani" className="text-sm font-medium text-marka-800 hover:underline dark:text-marka-300">← Oturma planlarım</Link>
      <div className="mt-3">
        <OturmaDuzenleyici key={p.id} baslangic={p} kaydet={async x => {
          const id = await oturmaKaydet(x);
          if (planId === 'yeni') git(`/oturma-plani/${id}`, { replace: true });
          return id;
        }} />
      </div>
    </div>
  );
}
