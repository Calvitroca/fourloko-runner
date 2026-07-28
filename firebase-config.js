/* ═══════════════════════════════════════════════════════════════
   CONFIG DE FIREBASE
   Pega aquí los datos de tu proyecto. Los pasos exactos para
   sacarlos están en SETUP-FIREBASE.md.

   Mientras esto siga con los valores de ejemplo, el juego usa la
   tabla local y todo sigue funcionando igual.

   Ojo: estos datos NO son secretos. La config web de Firebase es
   pública por diseño; lo que protege los datos son las reglas de
   firestore.rules, no esconder estas llaves.
   ═══════════════════════════════════════════════════════════════ */
window.FIREBASE_CONFIG = {
  apiKey:            "PON-AQUI-TU-API-KEY",
  authDomain:        "TU-PROYECTO.firebaseapp.com",
  projectId:         "TU-PROYECTO",
  storageBucket:     "TU-PROYECTO.appspot.com",
  messagingSenderId: "000000000000",
  appId:             "1:000000000000:web:0000000000000000000000"
};
