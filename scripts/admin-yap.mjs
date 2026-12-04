// Bir kullanıcıya admin yetkisi (custom claim) verir.
//   node scripts/admin-yap.mjs ogretmen@ornek.com
// Kullanıcı yetkinin geçerli olması için çıkış yapıp yeniden girmelidir.
import { readFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const eposta = process.argv[2];
if (!eposta) { console.error('Kullanım: node scripts/admin-yap.mjs <e-posta>'); process.exit(1); }
initializeApp({ credential: cert(JSON.parse(readFileSync('service-account.json', 'utf8'))) });
const u = await getAuth().getUserByEmail(eposta);
await getAuth().setCustomUserClaims(u.uid, { ...(u.customClaims ?? {}), admin: true });
await getFirestore().doc(`users/${u.uid}`).set({ rol: 'admin' }, { merge: true });
console.log(`${eposta} artık admin.`);
