// ============================================================
//  VRAŽDA V KINĚ — konfigurace samostatného webu
// ============================================================
//  Online backend zatím NENÍ připojen (ONLINE_BACKEND = null).
//  Hra proto nabízí plnohodnotné režimy na jednom zařízení
//  (společná obrazovka / pass-and-play a trénink).
//
//  Pro zapnutí online hry pro 2–6 telefonů je potřeba:
//    1) Založit zdarma projekt na https://console.firebase.google.com
//       (přihlášení Google účtem kin) → „Add project".
//    2) V projektu zapnout „Realtime Database" (Create database,
//       režim „Start in test mode" pro soukromé hraní stačí,
//       pro veřejné hraní nastavit pravidla dle návodu v README).
//    3) Project settings → „Your apps" → Web app → zkopírovat
//       objekt firebaseConfig a vložit ho sem místo null.
//  Jakmile je konfigurace vyplněná, obrazovka „Online hra"
//  se sama přepne do funkčního režimu.
// ============================================================
window.ONLINE_BACKEND = null;
