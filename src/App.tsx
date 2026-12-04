import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import KorumaliRota, { MisafirRota } from '@/components/KorumaliRota';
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
      ...MODULLER.map(m => ({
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
