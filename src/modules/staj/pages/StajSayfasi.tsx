import { useMemo } from 'react';
import { NavLink, useParams } from 'react-router-dom';
import { SayfaBasligi, SayfaYukleniyor, Uyari } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { hataMesaji } from '@/lib/hatalar';
import { StajCtx, type StajVeri } from '../ortak';
import { ogrSirala, useBelge, useBildirimler, useKoleksiyon, VARSAYILAN_AYAR } from '../servis';
import DevamSekmesi from '../sekmeler/DevamSekmesi';
import { BildirimlerSekmesi, DekontSekmesi, FesihSekmesi, KodlarSekmesi, NotSekmesi, OzetSekmesi } from '../sekmeler/DigerSekmeler';
import { IsletmelerSekmesi, OgrencilerSekmesi } from '../sekmeler/KayitSekmeleri';
import RehberlikSekmesi from '../sekmeler/RehberlikSekmesi';
import type { Isletme, StajAyari, StajOgrencisi } from '../types';

const SEKMELER: [string, string][] = [['', 'Özet'], ['isletmeler', 'İşletmeler'], ['ogrenciler', 'Öğrenciler'], ['devam', 'Devam'], ['rehberlik', 'Rehberlik'], ['not', 'Not fişi'], ['dekont', 'Dekont'], ['bildirimler', 'Bildirimler'], ['kodlar', 'Öğrenci kodları'], ['fesih', 'Fesih']];

export default function StajSayfasi() {
  const { sekme = '' } = useParams();
  const { profil } = useAuth();
  const isl = useKoleksiyon<Isletme>('stajIsletmeleri', (a, b) => a.ad.localeCompare(b.ad, 'tr'));
  const ogr = useKoleksiyon<StajOgrencisi>('stajOgrencileri', ogrSirala);
  const ayar = useBelge<StajAyari>('stajAyar', 'genel', VARSAYILAN_AYAR);
  const bildirim = useBildirimler();
  const bekleyen = bildirim?.filter(b => b.durum === 'bekliyor').length ?? 0;

  const veri = useMemo<StajVeri | null>(() => (isl.veri && ogr.veri && ayar && profil
    ? { isletmeler: isl.veri, ogrenciler: ogr.veri, ayar, profil, isletme: id => isl.veri!.find(i => i.id === id) } : null), [isl.veri, ogr.veri, ayar, profil]);

  const hata = isl.hata || ogr.hata;
  return (
    <div>
      <SayfaBasligi baslik="Mesleki eğitim koordinatörlüğü" aciklama="İşletme ve öğrenci kayıtları, devam çizelgesi, rehberlik formları, not fişi, dekont takibi ve öğrenci paneli." />
      <nav aria-label="Bölümler" className="-mx-4 mb-5 flex gap-1 overflow-x-auto px-4 pb-1">
        {SEKMELER.map(([y, ad]) => (
          <NavLink key={y} to={`/staj${y ? '/' + y : ''}`} end className={({ isActive }) => `relative whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-semibold ${isActive ? 'border-marka-900 bg-marka-900 text-white dark:border-marka-600 dark:bg-marka-600' : 'border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800'}`}>
            {ad}{y === 'bildirimler' && bekleyen > 0 && <span className="ml-1.5 rounded-full bg-vurgu-500 px-1.5 text-xs text-white">{bekleyen}</span>}
          </NavLink>
        ))}
      </nav>
      {hata ? <Uyari tur="hata">{hataMesaji(hata)}</Uyari> : !veri ? <SayfaYukleniyor /> : (
        <StajCtx.Provider value={veri}>
          {sekme === '' && <OzetSekmesi bekleyen={bekleyen} />}
          {sekme === 'isletmeler' && <IsletmelerSekmesi />}
          {sekme === 'ogrenciler' && <OgrencilerSekmesi />}
          {sekme === 'devam' && <DevamSekmesi />}
          {sekme === 'rehberlik' && <RehberlikSekmesi />}
          {sekme === 'not' && <NotSekmesi />}
          {sekme === 'dekont' && <DekontSekmesi />}
          {sekme === 'bildirimler' && <BildirimlerSekmesi />}
          {sekme === 'kodlar' && <KodlarSekmesi />}
          {sekme === 'fesih' && <FesihSekmesi />}
        </StajCtx.Provider>
      )}
    </div>
  );
}
