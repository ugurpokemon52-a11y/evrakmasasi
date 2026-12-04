import { FirebaseError } from 'firebase/app';

const MESAJLAR: Record<string, string> = {
  'auth/invalid-email': 'E-posta adresi geçersiz.',
  'auth/missing-email': 'E-posta adresini yazın.',
  'auth/missing-password': 'Şifreyi yazın.',
  'auth/invalid-credential': 'E-posta ya da şifre hatalı.',
  'auth/wrong-password': 'E-posta ya da şifre hatalı.',
  'auth/user-not-found': 'Bu e-postayla kayıtlı hesap yok.',
  'auth/user-disabled': 'Bu hesap devre dışı bırakılmış.',
  'auth/email-already-in-use': 'Bu e-postayla zaten bir hesap var. Giriş yapmayı deneyin.',
  'auth/weak-password': 'Şifre en az 6 karakter olmalı.',
  'auth/too-many-requests': 'Çok fazla deneme yapıldı. Biraz sonra tekrar deneyin.',
  'auth/network-request-failed': 'İnternet bağlantısı kurulamadı.',
  'auth/popup-closed-by-user': 'Google penceresi kapatıldı.',
  'auth/cancelled-popup-request': 'Google penceresi kapatıldı.',
  'auth/popup-blocked': 'Tarayıcı açılır pencereyi engelledi. İzin verip tekrar deneyin.',
  'auth/account-exists-with-different-credential': 'Bu e-posta başka bir giriş yöntemiyle kayıtlı.',
  'auth/requires-recent-login': 'Bu işlem için yeniden giriş yapmanız gerekiyor.',
  'permission-denied': 'Bu işlem için yetkiniz yok.',
  'functions/not-found': 'Kod geçersiz. Öğretmeninden aldığın kodu kontrol et.',
  'functions/failed-precondition': 'Bu kodun süresi dolmuş. Öğretmeninden yeni kod iste.',
  'functions/resource-exhausted': 'Çok fazla hatalı deneme yapıldı. 15 dakika sonra tekrar dene.',
  'functions/invalid-argument': 'Kod 10 haneli olmalı.',
  'functions/internal': 'Sunucuda bir hata oluştu. Biraz sonra tekrar dene.',
  'storage/unauthorized': 'Dosya yükleme izni yok.',
  'storage/unknown': 'Dosya yüklenemedi.',
  'unavailable': 'Sunucuya ulaşılamadı. Bağlantınızı kontrol edin.'
};

export function hataMesaji(e: unknown): string {
  if (e instanceof FirebaseError) return MESAJLAR[e.code] ?? (e.code.startsWith('functions/') && e.message ? e.message : `Bir hata oluştu (${e.code}).`);
  if (e instanceof Error) return e.message;
  return 'Beklenmeyen bir hata oluştu.';
}
