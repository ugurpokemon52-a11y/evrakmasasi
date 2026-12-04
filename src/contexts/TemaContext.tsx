import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

export type Tema = 'acik' | 'koyu';
interface TemaDegeri { tema: Tema; degistir: () => void }

const TemaCtx = createContext<TemaDegeri | null>(null);
const ANAHTAR = 'em-tema';

function baslangicTemasi(): Tema {
  try {
    const kayitli = localStorage.getItem(ANAHTAR);
    if (kayitli === 'acik' || kayitli === 'koyu') return kayitli;
  } catch { /* depolama kapalı olabilir */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'koyu' : 'acik';
}

export function TemaProvider({ children }: { children: ReactNode }) {
  const [tema, setTema] = useState<Tema>(baslangicTemasi);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', tema === 'koyu');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', tema === 'koyu' ? '#020617' : '#1e3a8a');
    try { localStorage.setItem(ANAHTAR, tema); } catch { /* yok say */ }
  }, [tema]);

  const degistir = useCallback(() => setTema(t => (t === 'koyu' ? 'acik' : 'koyu')), []);
  return <TemaCtx.Provider value={{ tema, degistir }}>{children}</TemaCtx.Provider>;
}

export function useTema() {
  const v = useContext(TemaCtx);
  if (!v) throw new Error('useTema, TemaProvider içinde kullanılmalı');
  return v;
}
