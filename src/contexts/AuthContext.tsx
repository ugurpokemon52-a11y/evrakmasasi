import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  createUserWithEmailAndPassword, getIdTokenResult, onAuthStateChanged, signInWithCustomToken, sendPasswordResetEmail, signInWithEmailAndPassword,
  signInWithPopup, signOut, updateProfile, type User
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { fbAuth, fbDb, fbFunctions, firebaseHazir, googleSaglayici } from '@/lib/firebase';
import { profilEksikleri, type KullaniciProfili, type ProfilAlanlari } from '@/types/kullanici';

/** Öğrenci paneline kodla giren öğrencinin oturum bilgisi (öğretmen hesabı değildir). */
export interface OgrenciOturumu { ogretmenUid: string; ogrenciId: string; egitimYili: string }

interface AuthDegeri {
  kullanici: User | null;
  ogrenci: OgrenciOturumu | null;
  /** Sunucudan verilen admin yetkisi (custom claim) */
  admin: boolean;
  ogrenciGirisi: (kod: string) => Promise<void>;
  profil: KullaniciProfili | null;
  yukleniyor: boolean;
  girisYap: (eposta: string, sifre: string) => Promise<void>;
  kayitOl: (eposta: string, sifre: string, alanlar: ProfilAlanlari) => Promise<void>;
  googleIleGiris: () => Promise<void>;
  sifreSifirla: (eposta: string) => Promise<void>;
  profilKaydet: (alanlar: ProfilAlanlari) => Promise<void>;
  cikisYap: () => Promise<void>;
}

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
  const [ogrenci, setOgrenci] = useState<OgrenciOturumu | null>(null);
  const [admin, setAdmin] = useState(false);

  useEffect(() => {
    if (!firebaseHazir) return;
    let profilAboneligi: (() => void) | undefined;
    const iptal = onAuthStateChanged(fbAuth(), async u => {
      profilAboneligi?.();
      setKullanici(u);
      if (!u) { setProfil(null); setOgrenci(null); setAdmin(false); setYukleniyor(false); return; }
      setYukleniyor(true);
      const claims = (await getIdTokenResult(u)).claims;
      if (claims.rol === 'ogrenci') {
        setProfil(null);
        setOgrenci({ ogretmenUid: String(claims.ogretmenUid), ogrenciId: String(claims.ogrenciId), egitimYili: String(claims.egitimYili ?? '') });
        setYukleniyor(false);
        return;
      }
      setOgrenci(null);
      setAdmin(claims.admin === true);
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
      ...a, uid: user.uid, eposta: user.email ?? eposta.trim(), rol: 'ogretmen', paket: 'ucretsiz',
      profilTamam: profilEksikleri(a).length === 0, olusturma: serverTimestamp(), guncelleme: serverTimestamp()
    });
  }, []);

  const googleIleGiris = useCallback(async () => {
    const { user } = await signInWithPopup(fbAuth(), googleSaglayici);
    const ref = doc(fbDb(), 'users', user.uid);
    if (!(await getDoc(ref)).exists()) {
      await setDoc(ref, {
        uid: user.uid, eposta: user.email ?? '', adSoyad: user.displayName ?? '', brans: '', kademe: '', il: '', ilce: '',
        okulId: null, okulAdi: '', mudurAdi: '', rol: 'ogretmen', paket: 'ucretsiz', profilTamam: false,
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

  const ogrenciGirisi = useCallback(async (kod: string) => {
    const f = httpsCallable<{ kod: string }, { token: string }>(fbFunctions(), 'ogrenciGiris');
    const { data } = await f({ kod: kod.replace(/\D/g, '') });
    await signInWithCustomToken(fbAuth(), data.token);
  }, []);

  const deger = useMemo<AuthDegeri>(() => ({ kullanici, ogrenci, admin, ogrenciGirisi, profil, yukleniyor, girisYap, kayitOl, googleIleGiris, sifreSifirla, profilKaydet, cikisYap }),
    [kullanici, ogrenci, admin, ogrenciGirisi, profil, yukleniyor, girisYap, kayitOl, googleIleGiris, sifreSifirla, profilKaydet, cikisYap]);

  return <AuthCtx.Provider value={deger}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const v = useContext(AuthCtx);
  if (!v) throw new Error('useAuth, AuthProvider içinde kullanılmalı');
  return v;
}
