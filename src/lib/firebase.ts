import { initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, initializeFirestore, persistentLocalCache, type Firestore } from 'firebase/firestore';
import { connectStorageEmulator, getStorage, type FirebaseStorage } from 'firebase/storage';
import { connectFunctionsEmulator, getFunctions, type Functions } from 'firebase/functions';

const env = import.meta.env;

const yapilandirma = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID
};

/** .env dosyası doldurulmadıysa uygulama açılır ama giriş gerektiren sayfalar kurulum uyarısı gösterir. */
export const firebaseHazir = Boolean(yapilandirma.apiKey && yapilandirma.projectId && yapilandirma.appId);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let storage: FirebaseStorage | null = null;
let functions: Functions | null = null;

if (firebaseHazir) {
  app = initializeApp(yapilandirma);
  auth = getAuth(app);
  auth.languageCode = 'tr';
  db = initializeFirestore(app, { localCache: persistentLocalCache() });
  storage = getStorage(app);
  functions = getFunctions(app, 'europe-west1');

  if (env.VITE_USE_EMULATORS === '1') {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
    connectStorageEmulator(storage, '127.0.0.1', 9199);
    connectFunctionsEmulator(functions, '127.0.0.1', 5001);
  }
}

function gerekli<T>(deger: T | null, ad: string): T {
  if (!deger) throw new Error(`Firebase yapılandırılmadı (${ad}). .env dosyasını doldurun.`);
  return deger;
}

export const fbAuth = () => gerekli(auth, 'auth');
export const fbDb = () => gerekli(db, 'firestore');
export const fbStorage = () => gerekli(storage, 'storage');
export const fbFunctions = () => gerekli(functions, 'functions');

export const googleSaglayici = new GoogleAuthProvider();
googleSaglayici.setCustomParameters({ prompt: 'select_account' });
