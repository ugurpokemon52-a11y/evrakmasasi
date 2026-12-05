export interface MenuOgesi { yol: string; ad: string; aciklama: string; ikon: string }

/** Modüller: ana sayfa kartları ve üst menü bu listeden beslenir. */
export const MODULLER: MenuOgesi[] = [
  { yol: '/planlar', ad: 'Plan ve evrak', aciklama: 'Yıllık ve günlük plan, zümre ve ŞÖK tutanakları, BEP, kulüp evrakları tek formdan.', ikon: 'plan' },
  { yol: '/oturma-plani', ad: 'Oturma planı', aciklama: 'Sınıf krokisini kur, öğrencileri boya ve kurallara göre yerleştir, Excel olarak al.', ikon: 'oturma' },
  { yol: '/sinav-analizi', ad: 'Sınav analizi', aciklama: 'Soru ve kazanım bazında başarı yüzdeleri, sınıf ortalaması ve grafikli rapor.', ikon: 'analiz' },
  { yol: '/staj', ad: 'Mesleki eğitim', aciklama: 'İşletme ve öğrenci kaydı, devam çizelgesi, rehberlik formları, not fişi, dekont takibi.', ikon: 'staj' },
  { yol: '/arsiv', ad: 'Hazır evraklar', aciklama: 'İş takvimi, dilekçe örnekleri, mevzuat ve dönem sonu evrakları kategorilere ayrılmış.', ikon: 'arsiv' },
  { yol: '/sinav-gorevleri', ad: 'Sınav görevleri', aciklama: 'MEB, ÖSYM ve üniversite sınav görevlerinin son başvuru tarihleri tek listede.', ikon: 'gorev' },
  { yol: '/okullar', ad: 'Okullar', aciklama: 'İl ve ilçeye göre okul listesi, öğretmen değerlendirmeleri ve soru-cevap.', ikon: 'okul' },
  { yol: '/dosyalarim', ad: 'Dosyalarım', aciklama: 'Ürettiğin bütün belgeler burada saklanır ve yeniden indirilebilir.', ikon: 'dosya' }
];

export const UST_MENU = ['/planlar', '/arsiv', '/staj', '/sinav-analizi', '/oturma-plani'];
export const ANA_SAYFA_KARTLARI = ['/planlar', '/arsiv', '/staj', '/sinav-analizi', '/oturma-plani', '/sinav-gorevleri'];

export const modul = (yol: string) => MODULLER.find(m => m.yol === yol)!;
