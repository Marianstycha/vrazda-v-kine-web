# Vražda v kině — samostatná webová hra

Kreslená detektivní párty hra pro 2–6 hráčů. Producent byl zavražděn během
premiéry — šest podezřelých, jedenáct místností kina, tři varianty případu.
Kompletně bez dabingu, dialogy jen v textových bublinách.

**Hraje se tady:** https://marianstycha.github.io/vrazda-v-kine-web/

## Co hra umí (bez serveru, celé v prohlížeči)

- Hlavní menu, galerie detektivů, archiv případů, nastavení zvuku
- **Společná obrazovka (pass-and-play)** pro 2–6 hráčů na jednom zařízení —
  telefon si hráči předávají, tajné obvinění probíhá za „předávací" obrazovkou
- **Trénink** pro jednoho hráče s bezplatnými nápovědami
- 6 detektivů s vlastními schopnostmi, 6 podezřelých, 11 místností
- Hledání předmětů (hotspoty), tajemství místností, 10 typů úkolů/miniher
  (hledání rozdílů, číselný zámek, páry, časová osa, paměťová sekvence,
  skříňky, Caesarova šifra, skládání fotografie, přepínače rozvodny,
  hledání lživé výpovědi)
- Výslechy s bublinami, detektor lži, konfrontace s klíčovým důkazem
- Důkazní nástěnka 2.0 — karty důkazů, červené provázky, přiřazení
  podezřelým, časová osa, společný zápisník a nápovědy velitele
- Příběhový zvrat uprostřed hry, finále s tajným obviněním (pachatel +
  motiv + klíčový důkaz), odhalení, bodování, pořadí a archiv výsledků
- 3 kompletní varianty případu — vrah, motiv i důkazní řetězec se mění

## Online hra (více telefonů) — zatím nepřipojeno

Online multiplayer potřebuje sdílenou databázi. Statický GitHub Pages web
sám o sobě žádnou nemá, proto je online režim v `config.js` vypnutý
(`ONLINE_BACKEND = null`) a hra to na obrazovce „Online hra" poctivě říká.

**Zapnutí (jednorázově, zdarma):**

1. Na https://console.firebase.google.com se přihlásit Google účtem kin
   a založit projekt (plán Spark = zdarma).
2. V projektu otevřít **Realtime Database → Create database**.
3. V **Project settings → Your apps → Web** zaregistrovat webovou aplikaci
   a zkopírovat objekt `firebaseConfig`.
4. Vložit ho do `config.js` místo `null` a nahrát novou verzi na GitHub.

Pak se online lobby aktivuje — klientská část na konfiguraci čeká.
Do té doby hra běží plnohodnotně na jednom zařízení.

## Struktura souborů

- `index.html` — stránka
- `style.css` — noir/Polda vzhled, mobil-first, tlačítka ≥ 56 px
- `data.js` — detektivové, podezřelí, místnosti, úkoly, 3 varianty případu
- `game.js` — herní engine
- `config.js` — konfigurace online backendu

Nasazeno přes GitHub Pages z větve `gh-pages`, stejně jako filmový kvíz.
