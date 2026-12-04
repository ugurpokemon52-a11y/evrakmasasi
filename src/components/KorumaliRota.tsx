import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { SayfaYukleniyor, Uyari } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { firebaseHazir } from '@/lib/firebase';

/** Giriş ister; profil eksikse önce profil tamamlama sayfasına yönlendirir. */
export default function KorumaliRota({ children }: { children: ReactNode }) {
  const { kullanici, profil, yukleniyor, ogrenci } = useAuth();
  const konum = useLocation();

  if (ogrenci) return <Navigate to="/ogrenci" replace />;
  if (!firebaseHazir) {
    return <div className="mx-auto max-w-xl"><Uyari tur="dikkat">Bu sayfa giriş gerektiriyor. Önce Firebase bağlantısını kurun (README › Kurulum).</Uyari></div>;
  }
  if (yukleniyor) return <SayfaYukleniyor />;
  if (!kullanici) return <Navigate to={`/giris?donus=${encodeURIComponent(konum.pathname)}`} replace />;
  if (!profil?.profilTamam && konum.pathname !== '/profil/tamamla') {
    return <Navigate to={`/profil/tamamla?donus=${encodeURIComponent(konum.pathname)}`} replace />;
  }
  return <>{children}</>;
}

/** Giriş yapmış kullanıcıyı giriş/kayıt sayfalarından uzaklaştırır. */
export function MisafirRota({ children }: { children: ReactNode }) {
  const { kullanici, yukleniyor, ogrenci } = useAuth();
  const konum = useLocation();
  if (yukleniyor) return <SayfaYukleniyor />;
  if (ogrenci) return <Navigate to="/ogrenci" replace />;
  if (kullanici) {
    const donus = new URLSearchParams(konum.search).get('donus');
    return <Navigate to={donus && donus.startsWith('/') ? donus : '/'} replace />;
  }
  return <>{children}</>;
}

/** Yalnızca admin yetkili kullanıcılar */
export function AdminRota({ children }: { children: ReactNode }) {
  const { admin, yukleniyor } = useAuth();
  if (yukleniyor) return <SayfaYukleniyor />;
  return admin ? <KorumaliRota>{children}</KorumaliRota> : <div className="mx-auto max-w-xl"><Uyari tur="hata">Bu sayfa yalnızca yöneticiler içindir.</Uyari></div>;
}
