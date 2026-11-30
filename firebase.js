import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-analytics.js";
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore, doc, setDoc, getDoc, addDoc, getDocs, updateDoc,
  collection, collectionGroup, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDERZrElGBKPjeU5StAsp5gX9O9QE3scqg",
  authDomain: "cave-petshop.firebaseapp.com",
  projectId: "cave-petshop",
  storageBucket: "cave-petshop.firebasestorage.app",
  messagingSenderId: "1016983221472",
  appId: "1:1016983221472:web:0d59110ebea6b60fd1cc85",
  measurementId: "G-EF6HJ5DQJ0"
};

// >>> TROQUE pelo e-mail do administrador (o mesmo nas regras do Firestore) <<<
const ADMIN_EMAIL = 'julianascimento123123@gmail.com';
const isAdminEmail = e => (e || '').trim().toLowerCase() === ADMIN_EMAIL;

const app = initializeApp(firebaseConfig);
try { getAnalytics(app); } catch (e) { /* analytics falha em file:// — ignorar */ }
const auth = getAuth(app);
const db = getFirestore(app);

let profileCache = null;

// Traduz os códigos de erro do Firebase Auth
function friendly(err) {
  const map = {
    'auth/email-already-in-use': 'Este e-mail já está cadastrado.',
    'auth/invalid-email': 'E-mail inválido.',
    'auth/weak-password': 'A senha precisa ter ao menos 6 caracteres.',
    'auth/invalid-credential': 'E-mail ou senha incorretos.',
    'auth/user-not-found': 'E-mail ou senha incorretos.',
    'auth/wrong-password': 'E-mail ou senha incorretos.',
    'auth/too-many-requests': 'Muitas tentativas. Tente novamente em alguns minutos.',
    'auth/network-request-failed': 'Sem conexão com a internet.',
    'permission-denied': 'Sem permissão. Verifique as regras do Firestore.'
  };
  return new Error(map[err.code] || err.message || 'Erro inesperado.');
}

const uid = () => {
  if (!auth.currentUser) throw new Error('Você precisa estar logado.');
  return auth.currentUser.uid;
};

window.CaveDB = {
  enabled: true,

  async register({ nome, sobrenome, cpf, telefone, email, senha }) {
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, senha);
      const profile = { nome, sobrenome, cpf, telefone, email };
      await setDoc(doc(db, 'users', cred.user.uid), { ...profile, criadoEm: serverTimestamp() });
      profileCache = profile;
      return { ...profile, isAdmin: isAdminEmail(email) };
    } catch (err) { throw friendly(err); }
  },

  async login(email, senha) {
    try {
      const cred = await signInWithEmailAndPassword(auth, email, senha);
      const snap = await getDoc(doc(db, 'users', cred.user.uid));
      const profile = snap.exists() ? snap.data() : { nome: email.split('@')[0], email };
      profileCache = profile;
      return { ...profile, isAdmin: isAdminEmail(cred.user.email) };
    } catch (err) { throw friendly(err); }
  },

  async logout() { profileCache = null; await signOut(auth); },

  async resetPassword(email) {
    try { await sendPasswordResetEmail(auth, email); }
    catch (err) { throw friendly(err); }
  },

  async loadPets() {
    try {
      const snap = await getDocs(collection(db, 'users', uid(), 'pets'));
      return snap.docs.map(d => {
        const name = d.data().name;
        return { id: d.id, name, initial: name[0].toUpperCase() };
      });
    } catch (err) { throw friendly(err); }
  },

  async addPet(name) {
    try {
      const ref = await addDoc(collection(db, 'users', uid(), 'pets'), {
        name, criadoEm: serverTimestamp()
      });
      return ref.id;
    } catch (err) { throw friendly(err); }
  },

  async loadBookings() {
    try {
      const snap = await getDocs(collection(db, 'users', uid(), 'bookings'));
      return snap.docs.map(d => ({ ...d.data(), id: d.id }));
    } catch (err) { throw friendly(err); }
  },

  async addBooking(booking) {
    try {
      const { id, ...data } = booking; // o id vem do Firestore
      if (!profileCache) {
        const snap = await getDoc(doc(db, 'users', uid()));
        profileCache = snap.exists() ? snap.data() : {};
      }
      const p = profileCache;
      const ref = await addDoc(collection(db, 'users', uid(), 'bookings'), {
        ...data,
        userId: uid(),
        cliente: ((p.nome || '') + ' ' + (p.sobrenome || '')).trim() || 'Cliente',
        telefone: p.telefone || '',
        criadoEm: serverTimestamp()
      });
      return ref.id;
    } catch (err) { throw friendly(err); }
  },

  // ---------- ADMIN ----------
  // Todos os agendamentos de todos os clientes
  async loadAllBookings() {
    try {
      const snap = await getDocs(collectionGroup(db, 'bookings'));
      return snap.docs.map(d => ({
        ...d.data(),
        id: d.id,
        userId: d.ref.parent.parent.id
      }));
    } catch (err) { throw friendly(err); }
  },

  async setBookingStatus(userId, bookingId, status) {
    try {
      await updateDoc(doc(db, 'users', userId, 'bookings', bookingId), {
        status, atualizadoEm: serverTimestamp()
      });
    } catch (err) { throw friendly(err); }
  }
};
