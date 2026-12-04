/** Küçük, tek renkli çizgi ikonlar (harici ikon kütüphanesi kullanılmaz). */
const YOLLAR: Record<string, string> = {
  plan: 'M8 3h8l4 4v13a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM16 3v4h4M10 11h7M10 14h7M10 17h4M4 7v13a1 1 0 0 0 1 1',
  oturma: 'M4 5h16M7 9h3v3H7zM14 9h3v3h-3zM7 15h3v3H7zM14 15h3v3h-3z',
  analiz: 'M4 20h16M7 16v-4M11 16V8M15 16v-6M19 16V5',
  staj: 'M3 9h18v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM8 9V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v3M3 13h18',
  arsiv: 'M3 5h18v4H3zM5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4',
  gorev: 'M8 3v3M16 3v3M4 7h16v13H4zM8 12h3v3H8z',
  okul: 'M3 10l9-5 9 5-9 5zM7 12v5c0 1 2 3 5 3s5-2 5-3v-5M21 10v6',
  oda: 'M7 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM17 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20a5 5 0 0 1 10 0M12 20a5 5 0 0 1 10 0',
  paket: 'M12 3l8 4v10l-8 4-8-4V7zM4 7l8 4 8-4M12 11v10',
  dosya: 'M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z',
  ev: 'M3 11l9-7 9 7M5 10v10h5v-6h4v6h5V10',
  kisi: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  gunes: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  ay: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  cikis: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  menu: 'M4 6h16M4 12h16M4 18h16',
  kapat: 'M6 6l12 12M18 6L6 18',
  ok: 'M5 12h14M13 6l6 6-6 6'
};

export default function Ikon({ ad, className = 'h-5 w-5' }: { ad: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={YOLLAR[ad] ?? YOLLAR.plan} />
    </svg>
  );
}
