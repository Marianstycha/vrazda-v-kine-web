// ============================================================
//  VRAŽDA V KINĚ — konfigurace samostatného webu
// ============================================================
//  Online backend: Firebase Realtime Database (projekt jen pro
//  tuto hru, plán Spark = zdarma). firebaseConfig je VEŘEJNÁ
//  konfigurace webové aplikace — není to heslo; patří do
//  klientského kódu stejně jako u každé Firebase webové hry.
//  Bezpečnost dat řeší pravidla databáze (database.rules.json)
//  a struktura dat — viz README.md.
// ============================================================
window.ONLINE_BACKEND = {
  firebaseConfig: {
    apiKey: "AIzaSyAcU7WsxlKKUGDwKff5Ghx_rb2wo6Wg5bc",
    authDomain: "vrazda-v-kine.firebaseapp.com",
    databaseURL: "https://vrazda-v-kine-default-rtdb.firebaseio.com",
    projectId: "vrazda-v-kine",
    storageBucket: "vrazda-v-kine.firebasestorage.app",
    messagingSenderId: "306346266264",
    appId: "1:306346266264:web:0771c592a524ea9d1d0aed"
  }
};
