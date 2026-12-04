import { Link } from 'react-router-dom';
import Ikon from '@/components/Ikon';
import { ANA_SAYFA_KARTLARI, modul } from '@/components/layout/menu';
import { LinkButon } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { egitimYili } from '@/lib/format';
import { AcikGorevler } from '@/modules/schools/gorevler';

const SSS: [string, string][] = [
  ['EvrakMasası ücretli mi?', 'Ücretsiz planla her ay sınırlı sayıda belge üretebilirsin. Daha fazlasına ihtiyacın olursa yıllık paketlerden birine geçebilirsin; paketlerin kotaları “Paketler” sayfasında karşılaştırılır.'],
  ['Belgelerimde okul ve müdür bilgileri nasıl yer alıyor?', 'Kayıt olurken girdiğin okul, il-ilçe ve müdür bilgileri her belgenin başlığına ve “Uygundur” imza alanına kendiliğinden yazılır. Bilgiler değişirse profilinden güncellemen yeterli.'],
  ['Hangi dosya biçimlerinde çıktı alabilirim?', 'Planlar ve tutanaklar Word (.docx), tablolar Excel (.xlsx), raporlar PDF olarak üretilir. Ürettiğin her belge “Dosyalarım” sayfasında saklanır.'],
  ['Yıllık planlardaki haftalar nasıl belirleniyor?', 'Haftalar o yılın çalışma takvimine göre oluşur; ara tatil, yarıyıl tatili, resmi tatiller ve sınav haftaları kendiliğinden işaretlenir.'],
  ['Öğrencilerimin bilgileri güvende mi?', 'Her öğretmen yalnızca kendi kayıtlarını görebilir. Staj modülündeki öğrenciler yalnızca öğretmenin verdiği kodla, sadece kendi kaydına erişir.'],
  ['Telefonda kullanabilir miyim?', 'Evet. Arayüz önce telefon için tasarlandı; tarayıcıdan açıp ana ekrana ekleyebilirsin.']
];

function MasaCizimi() {
  return (
    <svg viewBox="0 0 520 380" className="h-full w-full" role="img" aria-label="Öğretmen masasında düzenli evrak yığınları">
      <defs>
        <linearGradient id="g-masa" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#f97316" /><stop offset="1" stopColor="#c2410c" /></linearGradient>
        <linearGradient id="g-kagit" x1="0" x2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#e8eefc" /></linearGradient>
      </defs>
      <ellipse cx="260" cy="350" rx="230" ry="18" fill="#0f172a" opacity=".18" />
      <rect x="40" y="260" width="440" height="26" rx="8" fill="url(#g-masa)" />
      <rect x="70" y="286" width="22" height="66" rx="4" fill="#9a3412" /><rect x="428" y="286" width="22" height="66" rx="4" fill="#9a3412" />
      {[0, 1, 2, 3, 4].map(i => <rect key={i} x={86 + i * 2} y={238 - i * 14} width="128" height="16" rx="3" fill="url(#g-kagit)" stroke="#bfd3fe" />)}
      <g transform="translate(250 92) rotate(-6)">
        <rect width="150" height="190" rx="10" fill="url(#g-kagit)" stroke="#bfd3fe" strokeWidth="2" />
        <rect x="18" y="20" width="80" height="10" rx="5" fill="#1e3a8a" />
        {[48, 68, 88, 108, 128].map(y => <rect key={y} x="18" y={y} width={y === 128 ? 70 : 114} height="7" rx="3.5" fill="#93b4fd" />)}
        <rect x="18" y="150" width="50" height="7" rx="3.5" fill="#cbd5e1" />
        <rect x="88" y="146" width="44" height="22" rx="4" fill="none" stroke="#f97316" strokeWidth="2" strokeDasharray="4 3" />
      </g>
      <circle cx="398" cy="96" r="30" fill="#f97316" />
      <path d="m384 96 10 10 18-22" stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="translate(110 150)">
        <rect width="70" height="36" rx="6" fill="#1e3a8a" />
        <rect x="8" y="9" width="40" height="6" rx="3" fill="#bfd3fe" /><rect x="8" y="21" width="26" height="6" rx="3" fill="#6090fa" />
      </g>
      <rect x="430" y="214" width="16" height="46" rx="3" fill="#1e3a8a" transform="rotate(14 438 237)" />
      <rect x="452" y="222" width="12" height="38" rx="3" fill="#f97316" transform="rotate(-10 458 241)" />
      <rect x="418" y="232" width="56" height="28" rx="6" fill="#e2e8f0" />
    </svg>
  );
}

export default function AnaSayfa() {
  const { kullanici, profil } = useAuth();
  return (
    <div className="-mt-6">
      <section className="mx-[calc(50%-50vw)] bg-marka-900 px-4 pt-10 pb-12 text-white sm:pt-14 dark:bg-marka-950">
        <div className="mx-auto grid max-w-6xl items-center gap-8 md:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="mb-3 inline-block rounded-full bg-white/10 px-3 py-1 text-sm text-marka-100">{egitimYili()} eğitim öğretim yılına hazır</p>
            <h1 className="text-[clamp(2rem,5vw,3.25rem)] leading-[1.05] font-extrabold">
              Evrak işini masaya bırak, <span className="text-vurgu-400">sen derse odaklan.</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg text-marka-100">
              Planını, tutanağını, staj çizelgeni ve sınıf oturma düzenini bir kez gir; okul ve müdür bilgilerin her belgeye kendiliğinden yerleşsin.
            </p>
            {kullanici && profil?.adSoyad && <p className="mt-4 font-medium text-vurgu-100">Hoş geldin, {profil.adSoyad.split(' ')[0]}.</p>}
            <div className="mt-7 flex flex-wrap gap-3">
              {kullanici ? <LinkButon to="/planlar" tur="vurgu">Plan hazırla</LinkButon> : <LinkButon to="/giris" tur="vurgu">Giriş yap</LinkButon>}
              <Link to="/arsiv" className="inline-flex min-h-11 items-center rounded-xl border border-white/30 px-4 font-semibold hover:bg-white/10">Hazır evrakları gör</Link>
              <Link to="/paketler" className="inline-flex min-h-11 items-center rounded-xl px-4 font-semibold text-marka-100 hover:bg-white/10">Paketler</Link>
            </div>
          </div>
          <div className="mx-auto aspect-[52/38] w-full max-w-md md:max-w-none"><MasaCizimi /></div>
        </div>
      </section>

      <section className="py-10">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Neler var?</h2>
        <p className="mt-1 text-slate-600 dark:text-slate-400">Öğretmenin yıl boyunca uğraştığı evrakların hepsi tek masada.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ANA_SAYFA_KARTLARI.map(y => {
            const m = modul(y);
            return (
              <Link key={y} to={y} className="kart group flex flex-col transition-shadow hover:shadow-md">
                <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-marka-50 text-marka-900 dark:bg-slate-800 dark:text-marka-200">
                  <Ikon ad={m.ikon} className="h-6 w-6" />
                </span>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{m.ad}</h3>
                <p className="mt-1 flex-1 text-[15px] text-slate-600 dark:text-slate-400">{m.aciklama}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-vurgu-600 dark:text-vurgu-400">
                  Aç <Ikon ad="ok" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <AcikGorevler />

      <section className="grid gap-6 border-t border-slate-200 py-10 md:grid-cols-[1fr_2fr] dark:border-slate-800">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Sıkça sorulanlar</h2>
          <p className="mt-1 text-slate-600 dark:text-slate-400">Aklına takılan başka bir şey olursa profil sayfasından bize yazabilirsin.</p>
        </div>
        <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {SSS.map(([s, c]) => (
            <details key={s} className="group px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-slate-900 dark:text-white">
                {s}<span className="text-xl text-vurgu-500 transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 text-slate-600 dark:text-slate-400">{c}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
