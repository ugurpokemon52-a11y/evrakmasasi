import { buyukHarfTR, tarihTR } from '@/lib/format';
import { bugun, imzaGruplari, l, m, okulUst, yil, type Sablon } from './tip';

export const bep: Sablon = {
  id: 'bep',
  ad: 'Bireyselleştirilmiş eğitim programı (BEP)',
  aciklama: 'Öğrenci bilgileri, eğitsel performans, uzun ve kısa dönemli amaçlar, BEP birimi imzaları.',
  kategori: 'Özel eğitim',
  bicimler: ['docx', 'pdf'],
  alanlar: [
    { tip: 'bolum', etiket: 'Öğrenci bilgileri' },
    { tip: 'metin', ad: 'ogrenci', etiket: 'Öğrencinin adı soyadı', yarim: true, zorunlu: true },
    { tip: 'metin', ad: 'sinif', etiket: 'Sınıf / şube', yarim: true },
    { tip: 'metin', ad: 'okulNo', etiket: 'Okul no', yarim: true },
    { tip: 'metin', ad: 'egitimYili', etiket: 'Eğitim öğretim yılı', yarim: true },
    { tip: 'metin', ad: 'tani', etiket: 'Eğitsel tanı / gereksinim alanı', ipucu: 'RAM raporundaki ifadeyle yazın.' },
    { tip: 'metin', ad: 'ders', etiket: 'Ders / alan', yarim: true },
    { tip: 'tarih', ad: 'baslangic', etiket: 'BEP başlangıç tarihi', yarim: true },
    { tip: 'uzunMetin', ad: 'performans', etiket: 'Eğitsel performans düzeyi', ipucu: 'Öğrencinin bu derste neleri yapabildiği ve desteğe ihtiyaç duyduğu alanlar.' },
    { tip: 'liste', ad: 'amaclar', etiket: 'Amaçlar', ekleMetni: 'Amaç ekle', alanlar: [
      { ad: 'uzun', etiket: 'Uzun dönemli amaç', tip: 'uzunMetin' }, { ad: 'kisa', etiket: 'Kısa dönemli amaçlar', tip: 'uzunMetin' },
      { ad: 'olcut', etiket: 'Ölçüt' }, { ad: 'yontem', etiket: 'Yöntem / materyal' }, { ad: 'baslama', etiket: 'Başlama', tip: 'tarih' }, { ad: 'bitis', etiket: 'Bitiş', tip: 'tarih' }
    ] },
    { tip: 'uzunMetin', ad: 'destek', etiket: 'Destek eğitim hizmetleri ve düzenlemeler', ipucu: 'Destek eğitim odası, sınav düzenlemeleri, oturma yeri vb.' },
    { tip: 'liste', ad: 'birim', etiket: 'BEP geliştirme birimi', ekleMetni: 'Üye ekle', alanlar: [{ ad: 'ad', etiket: 'Ad soyad' }, { ad: 'gorev', etiket: 'Görevi' }] }
  ],
  varsayilan: p => ({
    ogrenci: '', sinif: '', okulNo: '', egitimYili: yil(), tani: '', ders: p.brans, baslangic: bugun(), performans: '',
    amaclar: [{ uzun: '', kisa: '', olcut: '%80', yontem: 'Doğrudan öğretim, model olma', baslama: bugun(), bitis: '' }],
    destek: '',
    birim: [{ ad: p.mudurAdi, gorev: 'Okul Müdürü (Başkan)' }, { ad: p.adSoyad, gorev: `${p.brans} Öğretmeni` }, { ad: '', gorev: 'Rehber Öğretmen' }, { ad: '', gorev: 'Veli' }]
  }),
  baslik: v => `${m(v, 'ogrenci')} ${m(v, 'ders')} BEP`,
  belge: (v, p) => ({
    baslik: `${m(v, 'ogrenci')} ${m(v, 'ders')} BEP`,
    yatay: true,
    bloklar: [
      { t: 'baslik', metin: okulUst(p) },
      { t: 'baslik', metin: `${m(v, 'egitimYili')} EĞİTİM ÖĞRETİM YILI ${buyukHarfTR(m(v, 'ders'))} DERSİ BİREYSELLEŞTİRİLMİŞ EĞİTİM PROGRAMI`, seviye: 2 },
      { t: 'bilgi', ikiSutun: true, satirlar: [['Öğrenci', m(v, 'ogrenci')], ['Sınıf / no', `${m(v, 'sinif')} / ${m(v, 'okulNo')}`], ['Eğitsel tanı', m(v, 'tani')], ['Başlangıç', tarihTR(m(v, 'baslangic'))]] },
      { t: 'tablo', satirlar: [[{ metin: 'Eğitsel performans düzeyi', kalin: true }, m(v, 'performans')]], genislikler: [20, 80] },
      { t: 'tablo', kucuk: true, basliklar: ['UZUN DÖNEMLİ AMAÇ', 'KISA DÖNEMLİ AMAÇLAR', 'ÖLÇÜT', 'YÖNTEM / MATERYAL', 'BAŞLAMA', 'BİTİŞ'], genislikler: [22, 34, 8, 18, 9, 9],
        satirlar: l(v, 'amaclar').map(a => [a.uzun, a.kisa, a.olcut, a.yontem, tarihTR(a.baslama), tarihTR(a.bitis)]) },
      { t: 'tablo', satirlar: [[{ metin: 'Destek eğitim hizmetleri ve düzenlemeler', kalin: true }, m(v, 'destek') || '—']], genislikler: [20, 80] },
      { t: 'paragraf', metin: 'BEP GELİŞTİRME BİRİMİ', kalin: true, hiza: 'sol' },
      ...imzaGruplari(l(v, 'birim').map(k => ({ ad: k.ad, gorev: k.gorev })), 4)
    ]
  })
};

export const bepGelisim: Sablon = {
  id: 'bep-gelisim',
  ad: 'BEP gelişim raporu',
  aciklama: 'Dönem sonunda BEP amaçlarının gerçekleşme durumunu raporlar.',
  kategori: 'Özel eğitim',
  bicimler: ['docx', 'pdf'],
  alanlar: [
    { tip: 'metin', ad: 'ogrenci', etiket: 'Öğrencinin adı soyadı', yarim: true, zorunlu: true },
    { tip: 'metin', ad: 'sinif', etiket: 'Sınıf / şube', yarim: true },
    { tip: 'metin', ad: 'ders', etiket: 'Ders / alan', yarim: true },
    { tip: 'secim', ad: 'donem', etiket: 'Dönem', secenekler: ['1. Dönem', '2. Dönem', 'Yıl sonu'], yarim: true },
    { tip: 'metin', ad: 'egitimYili', etiket: 'Eğitim öğretim yılı', yarim: true },
    { tip: 'tarih', ad: 'tarih', etiket: 'Rapor tarihi', yarim: true },
    { tip: 'liste', ad: 'amaclar', etiket: 'Amaçların durumu', ekleMetni: 'Amaç ekle', alanlar: [
      { ad: 'amac', etiket: 'Amaç', tip: 'uzunMetin' }, { ad: 'durum', etiket: 'Durum', tip: 'secim', secenekler: ['Gerçekleşti', 'Kısmen gerçekleşti', 'Gerçekleşmedi'] }, { ad: 'aciklama', etiket: 'Açıklama' }
    ] },
    { tip: 'uzunMetin', ad: 'genel', etiket: 'Genel değerlendirme' },
    { tip: 'uzunMetin', ad: 'oneri', etiket: 'Öneriler / sonraki dönem için' }
  ],
  varsayilan: p => ({
    ogrenci: '', sinif: '', ders: p.brans, donem: '1. Dönem', egitimYili: yil(), tarih: bugun(),
    amaclar: [{ amac: '', durum: 'Gerçekleşti', aciklama: '' }], genel: '', oneri: ''
  }),
  baslik: v => `${m(v, 'ogrenci')} ${m(v, 'ders')} ${m(v, 'donem')} BEP Gelişim Raporu`,
  belge: (v, p) => {
    const a = l(v, 'amaclar');
    const say = (d: string) => a.filter(x => x.durum === d).length;
    return {
      baslik: `${m(v, 'ogrenci')} ${m(v, 'ders')} ${m(v, 'donem')} BEP Gelişim Raporu`,
      bloklar: [
        { t: 'baslik', metin: okulUst(p) },
        { t: 'baslik', metin: `${m(v, 'egitimYili')} ${buyukHarfTR(m(v, 'donem'))} BEP GELİŞİM RAPORU`, seviye: 2 },
        { t: 'bilgi', ikiSutun: true, satirlar: [['Öğrenci', m(v, 'ogrenci')], ['Sınıf', m(v, 'sinif')], ['Ders / alan', m(v, 'ders')], ['Rapor tarihi', tarihTR(m(v, 'tarih'))]] },
        { t: 'tablo', basliklar: ['S.No', 'AMAÇ', 'DURUM', 'AÇIKLAMA'], genislikler: [7, 48, 18, 27], satirlar: a.map((x, i) => [{ metin: String(i + 1), hiza: 'orta' }, x.amac, x.durum, x.aciklama]) },
        { t: 'paragraf', metin: `Toplam ${a.length} amaçtan ${say('Gerçekleşti')} tanesi gerçekleşmiş, ${say('Kısmen gerçekleşti')} tanesi kısmen gerçekleşmiş, ${say('Gerçekleşmedi')} tanesi gerçekleşmemiştir.` },
        { t: 'tablo', genislikler: [25, 75], satirlar: [[{ metin: 'Genel değerlendirme', kalin: true }, m(v, 'genel') || '—'], [{ metin: 'Öneriler', kalin: true }, m(v, 'oneri') || '—']] },
        { t: 'imza', kisiler: [{ ad: p.adSoyad, gorev: `${p.brans} Öğretmeni` }, { ust: 'UYGUNDUR', ad: p.mudurAdi, gorev: 'Okul Müdürü' }] }
      ]
    };
  }
};
