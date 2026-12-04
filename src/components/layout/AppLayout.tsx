import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Ikon from '@/components/Ikon';
import { Logo, butonSinifi } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { useTema } from '@/contexts/TemaContext';
import { firebaseHazir } from '@/lib/firebase';
import { modul, UST_MENU } from './menu';

function TemaDugmesi() {
  const { tema, degistir } = useTema();
  return (
    <button type="button" onClick={degistir} className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
      aria-label={tema === 'koyu' ? 'Açık temaya geç' : 'Koyu temaya geç'} title={tema === 'koyu' ? 'Açık tema' : 'Koyu tema'}>
      <Ikon ad={tema === 'koyu' ? 'gunes' : 'ay'} />
    </button>
  );
}

function KullaniciMenusu() {
  const { kullanici, profil, cikisYap, ogrenci, admin } = useAuth();
  const [acik, setAcik] = useState(false);
  const kutu = useRef<HTMLDivElement>(null);
  const git = useNavigate();
  useEffect(() => {
    const kapat = (e: MouseEvent) => { if (!kutu.current?.contains(e.target as Node)) setAcik(false); };
    document.addEventListener('mousedown', kapat);
    return () => document.removeEventListener('mousedown', kapat);
  }, []);
  if (!kullanici) return <Link to="/giris" className={butonSinifi('birincil', 'px-3 sm:px-4')}>Giriş yap</Link>;
  if (ogrenci) return <button type="button" onClick={async () => { await cikisYap(); git('/ogrenci'); }} className={butonSinifi('ikincil', 'px-3')}>Öğrenci çıkışı</button>;
  const ad = profil?.adSoyad || kullanici.displayName || kullanici.email || 'Hesabım';
  const bas = ad.split(' ').map(s => s[0]).slice(0, 2).join('').toLocaleUpperCase('tr-TR');
  return (
    <div className="relative" ref={kutu}>
      <button type="button" onClick={() => setAcik(!acik)} aria-expanded={acik} aria-haspopup="menu"
        className="flex h-11 items-center gap-2 rounded-xl px-1.5 hover:bg-slate-100 dark:hover:bg-slate-800">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-vurgu-500 text-sm font-bold text-white">{bas}</span>
        <span className="hidden max-w-36 truncate text-sm font-medium lg:block">{ad}</span>
      </button>
      {acik && (
        <div role="menu" className="absolute right-0 z-30 mt-2 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-900">
          <div className="border-b border-slate-100 px-4 py-2.5 dark:border-slate-800">
            <p className="truncate text-sm font-semibold">{ad}</p>
            <p className="truncate text-xs text-slate-500">{profil?.okulAdi || kullanici.email}</p>
          </div>
          {[['/profil', 'Profilim', 'kisi'], ['/dosyalarim', 'Dosyalarım', 'dosya'], ['/paketler', 'Paketler', 'paket'], ...(admin ? [['/admin', 'Yönetim paneli', 'analiz']] : [])].map(([yol, et, ik]) => (
            <Link key={yol} role="menuitem" to={yol} onClick={() => setAcik(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800">
              <Ikon ad={ik} className="h-4 w-4" />{et}
            </Link>
          ))}
          <button role="menuitem" type="button" onClick={async () => { setAcik(false); await cikisYap(); git('/'); }}
            className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40">
            <Ikon ad="cikis" className="h-4 w-4" />Çıkış yap
          </button>
        </div>
      )}
    </div>
  );
}

const ALT_MENU: [string, string, string][] = [['/', 'Ana sayfa', 'ev'], ['/planlar', 'Planlar', 'plan'], ['/staj', 'Staj', 'staj'], ['/oda', 'Oda', 'oda'], ['/profil', 'Profil', 'kisi']];

export default function AppLayout() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4">
          <Link to="/" aria-label="EvrakMasası ana sayfa" className="mr-2"><Logo kucuk /></Link>
          <nav className="hidden flex-1 items-center gap-1 md:flex" aria-label="Ana menü">
            {UST_MENU.map(y => (
              <NavLink key={y} to={y} className={({ isActive }) => `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-marka-50 text-marka-900 dark:bg-slate-800 dark:text-white' : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'}`}>
                {modul(y).ad}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <TemaDugmesi />
            <KullaniciMenusu />
          </div>
        </div>
        {!firebaseHazir && (
          <div className="bg-vurgu-500 px-4 py-1.5 text-center text-sm font-medium text-white">
            Firebase bağlantısı yapılandırılmadı: .env dosyasını doldurun (README › Kurulum).
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-28 md:pb-12">
        <Outlet />
      </main>

      <footer className="hidden border-t border-slate-200 py-6 text-center text-sm text-slate-500 md:block dark:border-slate-800">
        EvrakMasası · Öğretmenler için evrak asistanı
      </footer>

      <nav aria-label="Alt menü" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden dark:border-slate-800 dark:bg-slate-950">
        {ALT_MENU.map(([yol, ad, ik]) => (
          <NavLink key={yol} to={yol} end={yol === '/'} className={({ isActive }) => `flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${isActive ? 'text-marka-900 dark:text-vurgu-400' : 'text-slate-500'}`}>
            <Ikon ad={ik} />{ad}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
