export interface MenuOgesi { yol: string; ad: string; aciklama: string; asama: number; ikon: string }

/** Modüller: ana sayfa kartları, üst menü ve "yakında" sayfaları bu listeden beslenir. */
export const MODULLER: MenuOgesi[] = [
  { yol: '/planlar', ad: 'Plan ve evrak', aciklama: 'Yıllık ve günlük plan, zümre ve ŞÖK tutanakları, BEP, kulüp evrakları tek formdan.', asama: 2, ikon: 'plan' },
  { yol: '/oturma-plani', ad: 'Oturma planı', aciklama: 'Sınıf krokisini kur, öğrencileri boya ve kurallara göre yerleştir, Excel olarak al.', asama: 3, ikon: 'oturma' },
  { yol: '/sinav-analizi', ad: 'Sınav analizi', aciklama: 'Soru ve kazanım bazında başarı yüzdeleri, sınıf ortalaması ve grafikli rapor.', asama: 3, ikon: 'analiz' },
  { yol: '/staj', ad: 'Mesleki eğitim', aciklama: 'İşletme ve öğrenci kaydı, devam çizelgesi, rehberlik formları, dekont takibi.', asama: 4, ikon: 'staj' },
  { yol: '/arsiv', ad: 'Hazır evraklar', aciklama: 'İş takvimi, dilekçe örnekleri, mevzuat ve dönem sonu evrakları kategorilere ayrılmış.', asama: 5, ikon: 'arsiv' },
  { yol: '/sinav-gorevleri', ad: 'Sınav görevleri', aciklama: 'MEB, ÖSYM ve üniversite sınav görevlerinin son başvuru tarihleri tek listede.', asama: 5, ikon: 'gorev' },
  { yol: '/okullar', ad: 'Okullar', aciklama: 'İl ve ilçeye göre okul listesi, öğretmen değerlendirmeleri ve soru-cevap.', asama: 5, ikon: 'okul' },
  { yol: '/oda', ad: 'Öğretmenler odası', aciklama: 'Meslektaşlarınla doküman paylaş, zümre ve il gruplarına katıl, mesajlaş.', asama: 6, ikon: 'oda' },
  { yol: '/paketler', ad: 'Paketler', aciklama: 'Ücretsiz plan ve yıllık paketlerin belge kotalarını karşılaştır.', asama: 7, ikon: 'paket' },
  { yol: '/dosyalarim', ad: 'Dosyalarım', aciklama: 'Ürettiğin bütün belgeler burada saklanır ve yeniden indirilebilir.', asama: 2, ikon: 'dosya' }
];

export const UST_MENU = ['/planlar', '/arsiv', '/oda', '/staj', '/oturma-plani'];
export const ANA_SAYFA_KARTLARI = ['/oda', '/arsiv', '/sinav-gorevleri', '/sinav-analizi', '/staj', '/oturma-plani'];

export const modul = (yol: string) => MODULLER.find(m => m.yol === yol)!;
