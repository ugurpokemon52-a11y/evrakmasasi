import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import KorumaliRota, { AdminRota, MisafirRota } from '@/components/KorumaliRota';
import AppLayout from '@/components/layout/AppLayout';
import { MODULLER } from '@/components/layout/menu';
import { SayfaYukleniyor } from '@/components/ui';
import AnaSayfa from '@/pages/AnaSayfa';
import Bulunamadi from '@/pages/Bulunamadi';

const GirisSayfasi = lazy(() => import('@/pages/GirisSayfasi'));
const KayitSayfasi = lazy(() => import('@/pages/KayitSayfasi'));
const SifremiUnuttum = lazy(() => import('@/pages/SifremiUnuttum'));
const ProfilSayfasi = lazy(() => import('@/pages/ProfilSayfasi'));
const ModulYakinda = lazy(() => import('@/pages/ModulYakinda'));
const PlanlarSayfasi = lazy(() => import('@/modules/plans/pages/PlanlarSayfasi'));
const YeniPlanSayfasi = lazy(() => import('@/modules/plans/pages/YeniPlanSayfasi'));
const PlanDuzenleSayfasi = lazy(() => import('@/modules/plans/pages/PlanDuzenleSayfasi'));
const SablonSayfasi = lazy(() => import('@/modules/documents/pages/SablonSayfasi'));
const DosyalarimSayfasi = lazy(() => import('@/modules/documents/pages/DosyalarimSayfasi'));
const OturmaListesi = lazy(() => import('@/modules/seating/pages/OturmaSayfalari').then(m => ({ default: m.OturmaListesi })));
const OturmaPlaniSayfasi = lazy(() => import('@/modules/seating/pages/OturmaSayfalari').then(m => ({ default: m.OturmaPlaniSayfasi })));
const StajSayfasi = lazy(() => import('@/modules/staj/pages/StajSayfasi'));
const OgrenciPaneli = lazy(() => import('@/modules/staj/pages/OgrenciPaneli'));
const ArsivSayfasi = lazy(() => import('@/modules/documents/arsiv/ArsivSayfasi'));
const OkullarSayfasi = lazy(() => import('@/modules/schools/okulSayfalari').then(m => ({ default: m.OkullarSayfasi })));
const OkulSayfasi = lazy(() => import('@/modules/schools/okulSayfalari').then(m => ({ default: m.OkulSayfasi })));
const SinavGorevleriSayfasi = lazy(() => import('@/modules/schools/gorevler').then(m => ({ default: m.SinavGorevleriSayfasi })));
const AdminSayfasi = lazy(() => import('@/modules/admin/AdminSayfasi'));
const SinavListesi = lazy(() => import('@/modules/exam-analysis/pages/SinavSayfalari').then(m => ({ default: m.SinavListesi })));
const SinavSayfasi = lazy(() => import('@/modules/exam-analysis/pages/SinavSayfalari').then(m => ({ default: m.SinavSayfasi })));

const gec = (n: ReactNode) => <Suspense fallback={<SayfaYukleniyor />}>{n}</Suspense>;

/** Giriş yapmadan da açılabilen modüller (ilgili aşamalarda içerik açık okunur, etkileşim giriş ister). */
const ACIK_MODULLER = ['/arsiv', '/sinav-gorevleri', '/okullar', '/oda', '/paketler', '/oturma-plani'];

const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: '/', element: <AnaSayfa /> },
      { path: '/giris', element: gec(<MisafirRota><GirisSayfasi /></MisafirRota>) },
      { path: '/kayit', element: gec(<MisafirRota><KayitSayfasi /></MisafirRota>) },
      { path: '/sifremi-unuttum', element: gec(<SifremiUnuttum />) },
      { path: '/profil', element: gec(<KorumaliRota><ProfilSayfasi /></KorumaliRota>) },
      { path: '/profil/tamamla', element: gec(<KorumaliRota><ProfilSayfasi tamamla /></KorumaliRota>) },
      { path: '/planlar', element: gec(<KorumaliRota><PlanlarSayfasi /></KorumaliRota>) },
      { path: '/planlar/yeni', element: gec(<KorumaliRota><YeniPlanSayfasi /></KorumaliRota>) },
      { path: '/planlar/:planId', element: gec(<KorumaliRota><PlanDuzenleSayfasi /></KorumaliRota>) },
      { path: '/evrak/:sablonId', element: gec(<KorumaliRota><SablonSayfasi /></KorumaliRota>) },
      { path: '/evrak/:sablonId/:kayitId', element: gec(<KorumaliRota><SablonSayfasi /></KorumaliRota>) },
      { path: '/dosyalarim', element: gec(<KorumaliRota><DosyalarimSayfasi /></KorumaliRota>) },
      { path: '/oturma-plani', element: gec(<OturmaListesi />) },
      { path: '/oturma-plani/:planId', element: gec(<OturmaPlaniSayfasi />) },
      { path: '/sinav-analizi', element: gec(<KorumaliRota><SinavListesi /></KorumaliRota>) },
      { path: '/sinav-analizi/:sinavId', element: gec(<KorumaliRota><SinavSayfasi /></KorumaliRota>) },
      { path: '/staj', element: gec(<KorumaliRota><StajSayfasi /></KorumaliRota>) },
      { path: '/staj/:sekme', element: gec(<KorumaliRota><StajSayfasi /></KorumaliRota>) },
      { path: '/ogrenci', element: gec(<OgrenciPaneli />) },
      { path: '/arsiv', element: gec(<ArsivSayfasi />) },
      { path: '/okullar', element: gec(<OkullarSayfasi />) },
      { path: '/okullar/:okulId', element: gec(<OkulSayfasi />) },
      { path: '/sinav-gorevleri', element: gec(<SinavGorevleriSayfasi />) },
      { path: '/admin', element: gec(<AdminRota><AdminSayfasi /></AdminRota>) },
      { path: '/admin/:sekme', element: gec(<AdminRota><AdminSayfasi /></AdminRota>) },
      // Henüz yazılmamış modüller (Aşama 6+)
      ...MODULLER.filter(m => m.asama > 5).map(m => ({
        path: m.yol + '/*',
        element: gec(ACIK_MODULLER.includes(m.yol) ? <ModulYakinda /> : <KorumaliRota><ModulYakinda /></KorumaliRota>)
      })),
      { path: '*', element: <Bulunamadi /> }
    ]
  }
]);

export default function App() {
  return <RouterProvider router={router} />;
}
