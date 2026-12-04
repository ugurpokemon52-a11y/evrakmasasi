import { AYLAR, buyukHarfTR, tarihTR } from '@/lib/format';
import { bugun, imzaGruplari, l, m, maddeler, okulUst, yil, type Sablon } from './tip';

const KULUP_AYLARI: [string, string][] = [
  ['Eylül', 'Kulüp üyelerinin belirlenmesi, kulüp başkanı ve yönetim kurulunun seçilmesi'],
  ['Ekim', 'Yıllık çalışma planının üyelerle birlikte hazırlanması; Cumhuriyet Bayramı etkinliklerine katılım'],
  ['Kasım', 'Atatürk Haftası etkinlikleri; kulüp panosunun hazırlanması'],
  ['Aralık', 'İnsan Hakları ve Demokrasi Haftası çalışmaları; kulüp konusuyla ilgili sunum'],
  ['Ocak', '1. dönem çalışmalarının değerlendirilmesi ve dönem raporunun hazırlanması'],
  ['Şubat', '2. dönem çalışma takviminin gözden geçirilmesi; okul içi duyuru çalışmaları'],
  ['Mart', 'İstiklal Marşı ve Şehitler Günü etkinliklerine katılım; gezi/gözlem planlaması'],
  ['Nisan', '23 Nisan etkinliklerine katılım; kulüp konusuyla ilgili proje çalışması'],
  ['Mayıs', 'Proje çalışmalarının sergilenmesi; 19 Mayıs etkinliklerine katılım'],
  ['Haziran', 'Yıl sonu değerlendirmesi ve kulüp yıl sonu raporunun hazırlanması']
];

export const kulupYillik: Sablon = {
  id: 'kulup-yillik',
  ad: 'Kulüp yıllık çalışma planı',
  aciklama: 'Öğrenci kulübünün aylara göre çalışma planı, danışman öğretmen ve öğrenci temsilcisi imzalı.',
  kategori: 'Kulüp ve etkinlik',
  bicimler: ['docx', 'pdf', 'xlsx'],
  alanlar: [
    { tip: 'metin', ad: 'kulup', etiket: 'Kulübün adı', zorunlu: true },
    { tip: 'metin', ad: 'egitimYili', etiket: 'Eğitim öğretim yılı', yarim: true },
    { tip: 'metin', ad: 'danismanlar', etiket: 'Danışman öğretmen(ler)', yarim: true, ipucu: 'Virgülle ayırın' },
    { tip: 'metin', ad: 'baskan', etiket: 'Kulüp başkanı (öğrenci)', yarim: true },
    { tip: 'sayi', ad: 'uyeSayisi', etiket: 'Üye sayısı', yarim: true },
    { tip: 'uzunMetin', ad: 'amac', etiket: 'Kulübün amacı' },
    { tip: 'liste', ad: 'aylar', etiket: 'Aylık çalışmalar', ekleMetni: 'Satır ekle', alanlar: [{ ad: 'ay', etiket: 'Ay', tip: 'secim', secenekler: AYLAR }, { ad: 'calisma', etiket: 'Yapılacak çalışmalar', tip: 'uzunMetin' }, { ad: 'aciklama', etiket: 'Açıklama' }] }
  ],
  varsayilan: p => ({
    kulup: '', egitimYili: yil(), danismanlar: p.adSoyad, baskan: '', uyeSayisi: '',
    amac: 'Öğrencilerin ilgi ve yetenekleri doğrultusunda sosyal etkinliklere katılmalarını, iş birliği içinde çalışma alışkanlığı kazanmalarını ve sorumluluk almalarını sağlamak.',
    aylar: KULUP_AYLARI.map(([ay, calisma]) => ({ ay, calisma, aciklama: '' }))
  }),
  baslik: v => `${m(v, 'egitimYili')} ${m(v, 'kulup')} Yıllık Çalışma Planı`,
  belge: (v, p) => ({
    baslik: `${m(v, 'egitimYili')} ${m(v, 'kulup')} Yıllık Çalışma Planı`,
    bloklar: [
      { t: 'baslik', metin: okulUst(p) },
      { t: 'baslik', metin: `${m(v, 'egitimYili')} EĞİTİM ÖĞRETİM YILI ${buyukHarfTR(m(v, 'kulup'))} YILLIK ÇALIŞMA PLANI`, seviye: 2 },
      { t: 'bilgi', ikiSutun: true, satirlar: [['Danışman öğretmen', m(v, 'danismanlar')], ['Kulüp başkanı', m(v, 'baskan')], ['Üye sayısı', m(v, 'uyeSayisi')], ['Eğitim yılı', m(v, 'egitimYili')]] },
      { t: 'tablo', satirlar: [[{ metin: 'Kulübün amacı', kalin: true }, m(v, 'amac')]], genislikler: [22, 78] },
      { t: 'tablo', basliklar: ['AY', 'YAPILACAK ÇALIŞMALAR', 'AÇIKLAMA'], genislikler: [14, 62, 24], satirlar: l(v, 'aylar').map(a => [{ metin: buyukHarfTR(a.ay), kalin: true }, a.calisma, a.aciklama]) },
      ...imzaGruplari([
        ...m(v, 'danismanlar').split(',').map(s => s.trim()).filter(Boolean).map(ad => ({ ad, gorev: 'Danışman Öğretmen' })),
        { ad: m(v, 'baskan'), gorev: 'Kulüp Başkanı' }
      ]),
      { t: 'onay', mudur: p.mudurAdi }
    ]
  })
};

export const kulupRapor: Sablon = {
  id: 'kulup-rapor',
  ad: 'Kulüp dönem / yıl sonu raporu',
  aciklama: 'Yapılan çalışmalar, katılım ve değerlendirme.',
  kategori: 'Kulüp ve etkinlik',
  bicimler: ['docx', 'pdf'],
  alanlar: [
    { tip: 'metin', ad: 'kulup', etiket: 'Kulübün adı', yarim: true, zorunlu: true },
    { tip: 'secim', ad: 'donem', etiket: 'Rapor dönemi', secenekler: ['1. Dönem', 'Yıl sonu'], yarim: true },
    { tip: 'metin', ad: 'egitimYili', etiket: 'Eğitim öğretim yılı', yarim: true },
    { tip: 'metin', ad: 'danismanlar', etiket: 'Danışman öğretmen(ler)', yarim: true },
    { tip: 'liste', ad: 'calismalar', etiket: 'Yapılan çalışmalar', ekleMetni: 'Çalışma ekle', alanlar: [{ ad: 'tarih', etiket: 'Tarih', tip: 'tarih' }, { ad: 'calisma', etiket: 'Çalışma', tip: 'uzunMetin' }, { ad: 'katilim', etiket: 'Katılan öğrenci' }] },
    { tip: 'uzunMetin', ad: 'degerlendirme', etiket: 'Genel değerlendirme' },
    { tip: 'uzunMetin', ad: 'oneri', etiket: 'Öneriler' }
  ],
  varsayilan: p => ({ kulup: '', donem: '1. Dönem', egitimYili: yil(), danismanlar: p.adSoyad, calismalar: [{ tarih: bugun(), calisma: '', katilim: '' }], degerlendirme: 'Kulüp çalışmaları yıllık plana uygun olarak yürütülmüş, öğrencilerin etkinliklere katılımı sağlanmıştır.', oneri: '' }),
  baslik: v => `${m(v, 'egitimYili')} ${m(v, 'kulup')} ${m(v, 'donem')} Raporu`,
  belge: (v, p) => ({
    baslik: `${m(v, 'egitimYili')} ${m(v, 'kulup')} ${m(v, 'donem')} Raporu`,
    bloklar: [
      { t: 'baslik', metin: okulUst(p) },
      { t: 'baslik', metin: `${m(v, 'egitimYili')} ${buyukHarfTR(m(v, 'kulup'))} ${buyukHarfTR(m(v, 'donem'))} RAPORU`, seviye: 2 },
      { t: 'tablo', basliklar: ['S.No', 'TARİH', 'YAPILAN ÇALIŞMA', 'KATILIM'], genislikler: [7, 15, 60, 18], satirlar: l(v, 'calismalar').map((c, i) => [{ metin: String(i + 1), hiza: 'orta' }, tarihTR(c.tarih), c.calisma, c.katilim]) },
      { t: 'tablo', genislikler: [25, 75], satirlar: [[{ metin: 'Genel değerlendirme', kalin: true }, m(v, 'degerlendirme')], [{ metin: 'Öneriler', kalin: true }, m(v, 'oneri') || '—']] },
      ...imzaGruplari(m(v, 'danismanlar').split(',').map(s => s.trim()).filter(Boolean).map(ad => ({ ad, gorev: 'Danışman Öğretmen' }))),
      { t: 'onay', mudur: p.mudurAdi }
    ]
  })
};

export const sosyalEtkinlik: Sablon = {
  id: 'sosyal-etkinlik',
  ad: 'Sosyal etkinlik formu',
  aciklama: 'Etkinliğin amacı, yeri, tarihi, sorumluları ve değerlendirmesi.',
  kategori: 'Kulüp ve etkinlik',
  bicimler: ['docx', 'pdf'],
  alanlar: [
    { tip: 'metin', ad: 'etkinlik', etiket: 'Etkinliğin adı', zorunlu: true },
    { tip: 'tarih', ad: 'tarih', etiket: 'Tarih', yarim: true },
    { tip: 'metin', ad: 'saat', etiket: 'Saat / süre', yarim: true },
    { tip: 'metin', ad: 'yer', etiket: 'Yer', yarim: true },
    { tip: 'metin', ad: 'katilimci', etiket: 'Katılan sınıf / öğrenci sayısı', yarim: true },
    { tip: 'metin', ad: 'sorumlular', etiket: 'Sorumlu öğretmen(ler)', ipucu: 'Virgülle ayırın' },
    { tip: 'uzunMetin', ad: 'amac', etiket: 'Etkinliğin amacı' },
    { tip: 'uzunMetin', ad: 'surec', etiket: 'Uygulama süreci' },
    { tip: 'uzunMetin', ad: 'degerlendirme', etiket: 'Değerlendirme' }
  ],
  varsayilan: p => ({ etkinlik: '', tarih: bugun(), saat: '', yer: 'Okul konferans salonu', katilimci: '', sorumlular: p.adSoyad, amac: '', surec: '', degerlendirme: '' }),
  baslik: v => `${tarihTR(m(v, 'tarih'))} ${m(v, 'etkinlik')} Sosyal Etkinlik Formu`,
  belge: (v, p) => ({
    baslik: `${tarihTR(m(v, 'tarih'))} ${m(v, 'etkinlik')} Sosyal Etkinlik Formu`,
    bloklar: [
      { t: 'baslik', metin: okulUst(p) },
      { t: 'baslik', metin: 'SOSYAL ETKİNLİK FORMU', seviye: 2 },
      { t: 'bilgi', satirlar: [['Etkinliğin adı', m(v, 'etkinlik')], ['Tarih / saat', `${tarihTR(m(v, 'tarih'))} ${m(v, 'saat')}`], ['Yer', m(v, 'yer')], ['Katılımcılar', m(v, 'katilimci')], ['Sorumlu öğretmen(ler)', m(v, 'sorumlular')]] },
      { t: 'tablo', genislikler: [25, 75], satirlar: [[{ metin: 'Amaç', kalin: true }, m(v, 'amac')], [{ metin: 'Uygulama süreci', kalin: true }, m(v, 'surec')], [{ metin: 'Değerlendirme', kalin: true }, m(v, 'degerlendirme')]] },
      ...imzaGruplari(m(v, 'sorumlular').split(',').map(s => s.trim()).filter(Boolean).map(ad => ({ ad, gorev: 'Sorumlu Öğretmen' }))),
      { t: 'onay', mudur: p.mudurAdi, tarih: tarihTR(m(v, 'tarih')) }
    ]
  })
};

export const aylikRehberlik: Sablon = {
  id: 'aylik-rehberlik',
  ad: 'Aylık sınıf rehberlik raporu',
  aciklama: 'Sınıf rehber öğretmeninin ay içinde yaptığı rehberlik çalışmaları.',
  kategori: 'Rehberlik',
  bicimler: ['docx', 'pdf'],
  alanlar: [
    { tip: 'metin', ad: 'sube', etiket: 'Sınıf / şube', yarim: true, zorunlu: true },
    { tip: 'secim', ad: 'ay', etiket: 'Ay', secenekler: AYLAR, yarim: true },
    { tip: 'metin', ad: 'egitimYili', etiket: 'Eğitim öğretim yılı', yarim: true },
    { tip: 'metin', ad: 'okulRehber', etiket: 'Okul rehber öğretmeni', yarim: true },
    { tip: 'liste', ad: 'calismalar', etiket: 'Yapılan çalışmalar', ekleMetni: 'Çalışma ekle', alanlar: [{ ad: 'tarih', etiket: 'Tarih', tip: 'tarih' }, { ad: 'calisma', etiket: 'Kazanım / etkinlik', tip: 'uzunMetin' }, { ad: 'yontem', etiket: 'Yöntem' }] },
    { tip: 'sayi', ad: 'ogrenciGorusme', etiket: 'Bireysel öğrenci görüşmesi', yarim: true },
    { tip: 'sayi', ad: 'veliGorusme', etiket: 'Veli görüşmesi', yarim: true },
    { tip: 'maddeler', ad: 'yonlendirme', etiket: 'Rehberlik servisine yönlendirilen öğrenciler', ipucu: 'Her satıra bir öğrenci ve kısa gerekçe (isteğe bağlı).' },
    { tip: 'uzunMetin', ad: 'degerlendirme', etiket: 'Genel değerlendirme' }
  ],
  varsayilan: () => ({
    sube: '', ay: AYLAR[new Date().getMonth()], egitimYili: yil(), okulRehber: '',
    calismalar: [{ tarih: bugun(), calisma: '', yontem: 'Sınıf içi etkinlik' }], ogrenciGorusme: '0', veliGorusme: '0', yonlendirme: '',
    degerlendirme: 'Ay içinde sınıf rehberlik programındaki etkinlikler planlandığı şekilde uygulanmış, öğrencilerin etkinliklere katılımı sağlanmıştır.'
  }),
  baslik: v => `${m(v, 'egitimYili')} ${m(v, 'sube')} ${m(v, 'ay')} Ayı Rehberlik Raporu`,
  belge: (v, p) => {
    const yon = maddeler(v, 'yonlendirme');
    return {
      baslik: `${m(v, 'egitimYili')} ${m(v, 'sube')} ${m(v, 'ay')} Ayı Rehberlik Raporu`,
      bloklar: [
        { t: 'baslik', metin: okulUst(p) },
        { t: 'baslik', metin: `${m(v, 'egitimYili')} ${buyukHarfTR(m(v, 'sube'))} SINIFI ${buyukHarfTR(m(v, 'ay'))} AYI SINIF REHBERLİK ÇALIŞMALARI RAPORU`, seviye: 2 },
        { t: 'tablo', basliklar: ['S.No', 'TARİH', 'KAZANIM / ETKİNLİK', 'YÖNTEM'], genislikler: [7, 15, 58, 20], satirlar: l(v, 'calismalar').map((c, i) => [{ metin: String(i + 1), hiza: 'orta' }, tarihTR(c.tarih), c.calisma, c.yontem]) },
        { t: 'bilgi', ikiSutun: true, satirlar: [['Bireysel öğrenci görüşmesi', m(v, 'ogrenciGorusme')], ['Veli görüşmesi', m(v, 'veliGorusme')]] },
        { t: 'tablo', genislikler: [25, 75], satirlar: [[{ metin: 'Yönlendirilen öğrenciler', kalin: true }, yon.length ? yon.join('\n') : 'Yok'], [{ metin: 'Genel değerlendirme', kalin: true }, m(v, 'degerlendirme')]] },
        { t: 'imza', kisiler: [{ ad: p.adSoyad, gorev: 'Sınıf Rehber Öğretmeni' }, { ad: m(v, 'okulRehber'), gorev: 'Okul Rehber Öğretmeni' }] },
        { t: 'onay', mudur: p.mudurAdi }
      ]
    };
  }
};

export const okulTemelli: Sablon = {
  id: 'okul-temelli',
  ad: 'Okul temelli planlama',
  aciklama: 'Yıllık planda okul temelli planlamaya ayrılan sürelerde yapılacak çalışmaların zümre kararıyla planlanması.',
  kategori: 'Planlama',
  bicimler: ['docx', 'pdf', 'xlsx'],
  alanlar: [
    { tip: 'metin', ad: 'ders', etiket: 'Ders', yarim: true, zorunlu: true },
    { tip: 'metin', ad: 'sinif', etiket: 'Sınıf düzeyi', yarim: true },
    { tip: 'metin', ad: 'egitimYili', etiket: 'Eğitim öğretim yılı', yarim: true },
    { tip: 'metin', ad: 'ogretmenler', etiket: 'Zümre öğretmenleri', yarim: true, ipucu: 'Virgülle ayırın' },
    { tip: 'liste', ad: 'etkinlikler', etiket: 'Planlanan çalışmalar', ekleMetni: 'Çalışma ekle', alanlar: [
      { ad: 'zaman', etiket: 'Hafta / tarih' }, { ad: 'sure', etiket: 'Süre (ders saati)' }, { ad: 'etkinlik', etiket: 'Etkinlik', tip: 'uzunMetin' }, { ad: 'amac', etiket: 'Amaç / ilişkili ünite', tip: 'uzunMetin' }
    ] },
    { tip: 'uzunMetin', ad: 'aciklama', etiket: 'Açıklamalar' }
  ],
  varsayilan: p => ({
    ders: '', sinif: '', egitimYili: yil(), ogretmenler: p.adSoyad,
    etkinlikler: [
      { zaman: '', sure: '2', etkinlik: 'Okul dışı öğrenme etkinliği (kurum/işletme ziyareti)', amac: 'Öğrenilenleri gerçek ortamda gözlemleme' },
      { zaman: '', sure: '2', etkinlik: 'Proje ve ürün sergisi', amac: 'Dönem içinde hazırlanan çalışmaların paylaşılması' },
      { zaman: '', sure: '2', etkinlik: 'Okuma ve araştırma etkinliği', amac: 'Ders konularıyla ilgili kaynak inceleme' }
    ],
    aciklama: 'Çalışmalar zümre öğretmenler kurulunda alınan karar doğrultusunda okulun imkânlarına göre uygulanacaktır.'
  }),
  baslik: v => `${m(v, 'egitimYili')} ${m(v, 'sinif')} ${m(v, 'ders')} Okul Temelli Planlama`,
  belge: (v, p) => ({
    baslik: `${m(v, 'egitimYili')} ${m(v, 'sinif')} ${m(v, 'ders')} Okul Temelli Planlama`,
    bloklar: [
      { t: 'baslik', metin: okulUst(p) },
      { t: 'baslik', metin: `${m(v, 'egitimYili')} EĞİTİM ÖĞRETİM YILI ${buyukHarfTR(m(v, 'sinif'))} ${buyukHarfTR(m(v, 'ders'))} DERSİ OKUL TEMELLİ PLANLAMA`, seviye: 2 },
      { t: 'tablo', basliklar: ['S.No', 'HAFTA / TARİH', 'SÜRE', 'ETKİNLİK', 'AMAÇ / İLİŞKİLİ ÜNİTE'], genislikler: [6, 16, 8, 38, 32], satirlar: l(v, 'etkinlikler').map((e, i) => [{ metin: String(i + 1), hiza: 'orta' }, e.zaman, { metin: e.sure, hiza: 'orta' }, e.etkinlik, e.amac]) },
      { t: 'paragraf', metin: m(v, 'aciklama') },
      ...imzaGruplari(m(v, 'ogretmenler').split(',').map(s => s.trim()).filter(Boolean).map(ad => ({ ad, gorev: 'Ders Öğretmeni' }))),
      { t: 'onay', mudur: p.mudurAdi }
    ]
  })
};
