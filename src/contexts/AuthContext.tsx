import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  createUserWithEmailAndPassword, getIdTokenResult, GoogleAuthProvider, onAuthStateChanged, sendPasswordResetEmail, signInWithCredential,
  signInWithEmailAndPassword, signInWithPopup, signOut, updateProfile, type User
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { fbAuth, fbDb, firebaseHazir, googleSaglayici } from '@/lib/firebase';
import { androidGoogleJetonu, uygulamaIcinde } from '@/lib/platform';
import { profilEksikleri, type KullaniciProfili, type ProfilAlanlari } from '@/types/kullanici';

interface AuthDegeri {
  kullanici: User | null;
  /** Sunucudan verilen admin yetkisi (custom claim) */
  admin: boolean;
  profil: KullaniciProfili | null;
  yukleniyor: boolean;
  girisYap: (eposta: string, sifre: string) => Promise<void>;
  kayitOl: (eposta: string, sifre: string, alanlar: ProfilAlanlari) => Promise<void>;
  googleIleGiris: () => Promise<void>;
  sifreSifirla: (eposta: string) => Promise<void>;
  profilKaydet: (alanlar: ProfilAlanlari) => Promise<void>;
  cikisYap: () => Promise<void>;
}

const YONETICILER = (import.meta.env.VITE_YONETICI_EPOSTALARI ?? '').split(',').map(e => e.trim().toLowerCase()).filter(Boolean);

const AuthCtx = createContext<AuthDegeri | null>(null);

function temizle(a: ProfilAlanlari): ProfilAlanlari {
  return {
    adSoyad: a.adSoyad.trim().replace(/\s+/g, ' '),
    brans: a.brans.trim(),
    kademe: a.kademe,
    il: a.il,
    ilce: a.ilce,
    okulId: a.okulId,
    okulAdi: a.okulAdi.trim(),
    mudurAdi: a.mudurAdi.trim().replace(/\s+/g, ' ')
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [kullanici, setKullanici] = useState<User | null>(null);
  const [profil, setProfil] = useState<KullaniciProfili | null>(null);
  const [yukleniyor, setYukleniyor] = useState(firebaseHazir);
  const [admin, setAdmin] = useState(false);

  useEffect(() => {
    if (!firebaseHazir) return;
    let profilAboneligi: (() => void) | undefined;
    const iptal = onAuthStateChanged(fbAuth(), async u => {
      profilAboneligi?.();
      setKullanici(u);
      if (!u) { setProfil(null); setAdmin(false); setYukleniyor(false); return; }
      setYukleniyor(true);
      const claims = (await getIdTokenResult(u)).claims;
      // Yönetici: sunucudan verilen admin yetkisi ya da .env'deki doğrulanmış yönetici e-postası (firestore.rules ile aynı liste)
      setAdmin(claims.admin === true || (claims.email_verified === true && YONETICILER.includes(String(claims.email ?? '').toLowerCase())));
      profilAboneligi = onSnapshot(doc(fbDb(), 'users', u.uid), snap => {
        setProfil(snap.exists() ? ({ ...(snap.data() as KullaniciProfili), uid: u.uid }) : null);
        setYukleniyor(false);
      }, () => setYukleniyor(false));
    });
    return () => { profilAboneligi?.(); iptal(); };
  }, []);

  const girisYap = useCallback(async (eposta: string, sifre: string) => {
    await signInWithEmailAndPassword(fbAuth(), eposta.trim(), sifre);
  }, []);

  const kayitOl = useCallback(async (eposta: string, sifre: string, alanlar: ProfilAlanlari) => {
    const a = temizle(alanlar);
    const { user } = await createUserWithEmailAndPassword(fbAuth(), eposta.trim(), sifre);
    await updateProfile(user, { displayName: a.adSoyad });
    await setDoc(doc(fbDb(), 'users', user.uid), {
      ...a, uid: user.uid, eposta: user.email ?? eposta.trim(), rol: 'ogretmen',
      profilTamam: profilEksikleri(a).length === 0, olusturma: serverTimestamp(), guncelleme: serverTimestamp()
    });
  }, []);

  const googleIleGiris = useCallback(async () => {
    // APK'da Google penceresi WebView içinde açılamaz; Android'in kendi hesap seçicisi kullanılır.
    const { user } = uygulamaIcinde
      ? await signInWithCredential(fbAuth(), GoogleAuthProvider.credential(await androidGoogleJetonu()))
      : await signInWithPopup(fbAuth(), googleSaglayici);
    const ref = doc(fbDb(), 'users', user.uid);
    if (!(await getDoc(ref)).exists()) {
      await setDoc(ref, {
        uid: user.uid, eposta: user.email ?? '', adSoyad: user.displayName ?? '', brans: '', kademe: '', il: '', ilce: '',
        okulId: null, okulAdi: '', mudurAdi: '', rol: 'ogretmen', profilTamam: false,
        olusturma: serverTimestamp(), guncelleme: serverTimestamp()
      });
    }
  }, []);

  const sifreSifirla = useCallback(async (eposta: string) => {
    await sendPasswordResetEmail(fbAuth(), eposta.trim());
  }, []);

  const profilKaydet = useCallback(async (alanlar: ProfilAlanlari) => {
    const u = fbAuth().currentUser;
    if (!u) throw new Error('Oturum bulunamadı.');
    const a = temizle(alanlar);
    await updateDoc(doc(fbDb(), 'users', u.uid), { ...a, profilTamam: profilEksikleri(a).length === 0, guncelleme: serverTimestamp() });
    if (u.displayName !== a.adSoyad) await updateProfile(u, { displayName: a.adSoyad });
  }, []);

  const cikisYap = useCallback(async () => { await signOut(fbAuth()); }, []);

  const deger = useMemo<AuthDegeri>(() => ({ kullanici, admin, profil, yukleniyor, girisYap, kayitOl, googleIleGiris, sifreSifirla, profilKaydet, cikisYap }),
    [kullanici, admin, profil, yukleniyor, girisYap, kayitOl, googleIleGiris, sifreSifirla, profilKaydet, cikisYap]);

  return <AuthCtx.Provider value={deger}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const v = useContext(AuthCtx);
  if (!v) throw new Error('useAuth, AuthProvider içinde kullanılmalı');
  return v;
}
