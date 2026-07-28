/* ═══════════════════════════════════════════════════════════════
   BACKEND EN LÍNEA — Firebase Auth (Google) + Firestore
   ---------------------------------------------------------------
   Se activa solo si firebase-config.js tiene datos reales. Si no,
   no hace nada y el juego se queda con la tabla local.

   Módulo ES: sólo funciona servido por http/https, no con doble
   clic (file://). Ya hospedado en GitHub Pages funciona.

   Modelo de datos: un documento por usuario en la colección
   `scores`, con su MEJOR intento. Las reglas de firestore.rules
   sólo permiten sobrescribirlo con un puntaje mayor y validan que
   los números sean coherentes entre sí.
   ═══════════════════════════════════════════════════════════════ */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged }
  from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';
import { getFirestore, collection, doc, setDoc, getDocs, query, orderBy, limit, serverTimestamp }
  from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';

const cfg = window.FIREBASE_CONFIG;
const configurado = cfg && cfg.apiKey && cfg.apiKey.indexOf('PON-AQUI') !== 0;

if (!configurado) {
  console.info('[four Loko] Firebase sin configurar: se usa la tabla local.');
} else {
  const app  = initializeApp(cfg);
  const auth = getAuth(app);
  const db   = getFirestore(app);
  const prov = new GoogleAuthProvider();

  /* adaptador con la misma forma que BACKEND_LOCAL */
  const BACKEND_FIREBASE = {
    name: 'firebase',
    user: null,

    async top(n) {
      const q = query(collection(db, 'scores'), orderBy('score', 'desc'), limit(n || 20));
      const snap = await getDocs(q);
      return snap.docs.map(d => d.data());
    },

    async add(entry) {
      const u = this.user;
      if (!u) throw new Error('sin sesión');
      // un doc por usuario: las reglas rechazan si el puntaje no supera al guardado
      await setDoc(doc(db, 'scores', u.uid), {
        name:   entry.name.slice(0, 12),
        score:  Math.floor(entry.score),
        cans:   entry.cans | 0,
        dist:   entry.dist | 0,
        stage:  entry.stage | 0,
        maxBpm: Math.round(entry.maxBpm) || 0,
        win:    !!entry.win,
        photo:  u.photoURL || '',
        ts:     serverTimestamp()
      });
      return true;
    },

    async signIn()  { await signInWithPopup(auth, prov); },
    async signOut() { await signOut(auth); }
  };

  /* al entrar o salir de la sesión, sincroniza perfil y tabla */
  onAuthStateChanged(auth, async (u) => {
    BACKEND_FIREBASE.user = u;
    if (u) {
      PROFILE.set((u.displayName || 'REY').split(' ')[0]);
      PROFILE.data.photo = u.photoURL || '';
      PROFILE.data.uid   = u.uid;
      setBackend(BACKEND_FIREBASE);
      cerrarLogin();
    } else {
      setBackend(null);          // vuelve a la tabla local
    }
    await BOARD.refresh();
  });

  /* el juego expone estos ganchos; el botón de Google vive en el overlay */
  window.GOOGLE_AUTH = {
    disponible: true,
    entrar:  () => BACKEND_FIREBASE.signIn().catch(e => {
      console.warn('[four Loko] no se pudo entrar:', e.code || e.message);
      mostrarErrorLogin('No se pudo entrar con Google');
    }),
    salir:   () => BACKEND_FIREBASE.signOut()
  };
  activarBotonGoogle();
}
