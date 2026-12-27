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

## Online hra (více telefonů) — připojeno přes Firebase

Online režim běží přes **Firebase Realtime Database** — samostatný bezplatný
projekt `vrazda-v-kine` určený jen pro tuto hru. Veřejná konfigurace webu je
v `config.js` (není to heslo — u webových Firebase aplikací je veřejná by design).

**Jak se hraje:**

1. Hostitel v menu zvolí **Online hra → Založit místnost**. Dostane 4místný
   kód a velký QR kód (odkazuje na adresu hry s parametrem `?mistnost=KÓD`).
2. Ostatní naskenují QR kód, nebo otevřou adresu hry a kód zadají ručně.
   Stačí jméno — žádná registrace.
3. Každý si vybere detektiva (detektiv může být v partii jen jednou —
   obsazenost hlídá databázová transakce), hostitel partii spustí.
4. Intro příběhu posouvá hostitel, pak všichni **pátrají současně** každý na
   svém telefonu. Jedinečné důkazy a předměty zajišťuje databázová transakce —
   stejný důkaz nemohou získat dva hráči. Hráči si mohou pomáhat (poslat
   předmět, prozradit obsah místnosti) a plnit společné úkoly.
5. Po zajištění aspoň 5 důkazů hostitel zahájí **tajné obvinění**: každý
   nejdřív odešle jen otisk (hash) svého obvinění, text se zveřejní až při
   odhalení — nikdo nemůže opisovat ani měnit.
6. **Odhalení a pořadí** vidí všichni současně; otisky se při odhalení ověří.
7. Režimy vraha: 2–4 hráči = vrahem je podezřelý z případu. 5–6 hráčů =
   jeden hráč je tajně vrah (roli vidí jen on).
8. Návrat do partie: na stejném zařízení hra nabídne pokračování sama;
   z jiného zařízení přes jméno + osobní 6místný návratový kód, který hra
   ukáže po připojení. Když hostitel vypadne na víc než 60 s, může vedení
   partie převzít jiný hráč.

**Ochrana tajných rolí — jak funguje a její limity:**

- Ve sdílených datech místnosti (`meta`, `players`, `claims`, `board`,
  `actions`) se identita vraha ani role hráčů **nikdy neukládají**. Sdílí se
  jen otisk řešení (SHA-256 se solí) — slouží k ověření, že hostitel řešení
  po startu nezměnil.
- Tajná role hráče-vraha leží v soukromém uzlu `pvt/{osobní token hráče}` —
  token je náhodný, zná ho jen zařízení hráče (a hostitelův klient, který
  role rozdává). V repozitáři je **`database.rules.json`** s pravidly, která
  čtení těchto uzlů omezují právě na držitele tokenu.
- **Poctivé limity:** hra nemá uživatelské účty. Dokud v databázi běží
  testovací režim (viz níže), pravidla se nevynucují a ochrana je jen
  strukturální (tajemství se do sdílených dat nepíše). I po vložení pravidel
  platí: data případů (včetně toho, kdo je v dané variantě vrah) jsou
  součástí veřejného `data.js`, stejně jako v lokální verzi — proti běžným
  hráčům a opisování je partie chráněná dobře; proti cílenému technickému
  „podvádění" by bylo potřeba přihlašování a serverová logika.
- Plné vynucení pravidel pro soukromé uzliny navíc vyžaduje zapnout
  **Anonymous Authentication** (krok 2 níže) — bez něj hra běží, ale v lobby
  to poctivě hlásí a role chrání jen struktura dat.

### ⚠️ DŮLEŽITÉ: databáze je v testovacím režimu — termín 26. 1. 2027

Realtime Database byla založena v **testovacím režimu**, který Firebase
**po 30 dnech automaticky uzavře** (založena 27. 12. 2026, tj. **do
26. 1. 2027**). Po tomto datu online hra přestane fungovat, dokud vlastník
nevloží trvalá pravidla. Postup (cca 3 minuty, jen jednou):

1. Otevři https://console.firebase.google.com → projekt **vrazda-v-kine**
   → vlevo **Build → Realtime Database → záložka Rules (Pravidla)**.
2. (Doporučeno pro plnou ochranu rolí) Nejdřív zapni anonymní přihlášení:
   **Build → Authentication → Sign-in method → Anonymous → Enable**.
3. Celý obsah editoru pravidel nahraď obsahem souboru
   **`database.rules.json`** z tohoto repozitáře a klikni **Publish**.

Vložením pravidel se databáze přepne z testovacího režimu na trvalý a hra
může běžet dál bez časového limitu (bezplatný tarif Spark stačí).

## Struktura souborů

- `index.html` — stránka, načítá Firebase SDK z CDN Googlu a skripty hry
- `style.css` — noir/Polda vzhled, mobil-first, tlačítka ≥ 56 px
- `data.js` — detektivové, podezřelí, místnosti, úkoly, 3 varianty případu
- `game.js` — lokální herní engine (jedno zařízení, trénink) a obrazovky
- `online.js` — online multiplayer přes Firebase (lobby, synchronizace, role)
- `config.js` — veřejná Firebase konfigurace online backendu
- `database.rules.json` — pravidla databáze k vložení do Firebase konzole

Nasazeno přes GitHub Pages z větve `gh-pages`, stejně jako filmový kvíz.
Aktualizace se nahrávají do větví `main` i `gh-pages` (obsah totožný).

## Grafika (malovaná verze)

Hra používá 28 originálních malovaných ilustrací: exteriér kina do menu,
11 místností, 12 postav (výřezy s průhledným pozadím přes GrabCut) a 4 příběhové
scény (premiéra, nález těla, konfrontace, odhalení). Zdroje jsou v `img/*.webp`
a v `img-src/` (původní generované soubory).

GitHub konektor neumí nahrávat binární soubory, proto jsou ilustrace na webu
vložené jako data URI: scény v `img.css`, postavy a náhledy v `imgdata.js`
(`window.IMG`). Kód hry preferuje data URI a jako zálohu používá cesty `img/…`.
Po úpravě obrázků v `img/` je potřeba `img.css` a `imgdata.js` přegenerovat.
