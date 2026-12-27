// ============================================================
//  VRAŽDA V KINĚ — data hry (postavy, místnosti, případy)
// ============================================================

const DETECTIVES = [
 {id:'adam',  name:'Adam Král',      role:'Inspektor',        ini:'AK', color:'#31517d',
  desc:'Starý policejní vlk. Klidný, přesný, nenechá se rozhodit.',
  strong:'Silná stránka: finální dedukce', weak:'Slabina: nemá rád techniku',
  ability:'Přesná dedukce', abilityDesc:'+150 bodů za správné obvinění pachatele.'},
 {id:'sara',  name:'Sára Lindnerová', role:'Forenzní expertka', ini:'SL', color:'#5d7d31',
  desc:'Vidí stopy, které ostatní přehlédnou. Laboratoř je její království.',
  strong:'Silná stránka: forenzní stopy', weak:'Slabina: výslechy ji nebaví',
  ability:'Forenzní oko', abilityDesc:'+30 bodů za každý zajištěný důkaz.'},
 {id:'nina',  name:'Nina Černá',     role:'Profilerka',       ini:'NČ', color:'#6d3a7d',
  desc:'Čte v lidech jako v otevřené knize. Lháře pozná podle mrknutí.',
  strong:'Silná stránka: výslechy', weak:'Slabina: přeceňuje intuici',
  ability:'Detektor lži', abilityDesc:'2× za hru odhalí, zda výpověď podezřelého sedí.'},
 {id:'filip', name:'Filip Marek',    role:'Technik',          ini:'FM', color:'#7d5a31',
  desc:'Rozumí každému kabelu a každé promítačce v okruhu sta kilometrů.',
  strong:'Silná stránka: technické úkoly', weak:'Slabina: ztrácí se v papírech',
  ability:'Zlaté ruce', abilityDesc:'+30 bodů za každý splněný úkol.'},
 {id:'tereza',name:'Tereza Malá',    role:'Novinářka',        ini:'TM', color:'#7d3145',
  desc:'Píše pro kulturní rubriku a zná v kině úplně každého. I vás.',
  strong:'Silná stránka: drby a souvislosti', weak:'Slabina: občas píše dřív, než myslí',
  ability:'Novinářský nos', abilityDesc:'Nápovědy velitele jsou pro ni zdarma a podrobnější.'},
 {id:'viktor',name:'Viktor Šedý',    role:'Soukromé očko',    ini:'VŠ', color:'#4a4a55',
  desc:'Bývalý policista. Mlčí, kouká a na konci ví všechno.',
  strong:'Silná stránka: tajemství místností', weak:'Slabina: sdílí nerad',
  ability:'Šedá eminence', abilityDesc:'Odhalí tajemství místnosti bez hledání.'},
];

const SUSPECTS = [
 {id:'veronika', name:'Veronika Slavíková', role:'Herečka hlavní role', ini:'VS', color:'#a63a5e',
  desc:'Hvězda premiérovaného filmu. S producentem se pohádala před celým foyerem.'},
 {id:'oldrich',  name:'Oldřich Malý',       role:'Promítač',            ini:'OM', color:'#5e6b7a',
  desc:'Promítá v kině třicet let. Kabinu opouští nerad a nikoho do ní nepouští.'},
 {id:'bedrich',  name:'Bedřich Kratochvíl', role:'Majitel kina',        ini:'BK', color:'#8a6d2f',
  desc:'Kino zdědil po otci. Producent mu dlužil peníze za nájem sálu.'},
 {id:'helena',   name:'Helena Vostrá',      role:'Filmová kritička',    ini:'HV', color:'#3f6d6a',
  desc:'Její recenze umí film pohřbít i vynést do nebes. Producenta nesnášela.'},
 {id:'marta',    name:'Marta Dvořáková',    role:'Pokladní',            ini:'MD', color:'#7a4a8c',
  desc:'Prodává lístky a ví o každém, kdo do kina přišel a kdy odešel.'},
 {id:'radim',    name:'Radim Sova',         role:'Režisér filmu',       ini:'RS', color:'#486b3a',
  desc:'Jeho film měl dnes premiéru. Producent mu do střihu mluvil až do poslední chvíle.'},
];

const ROOMS = [
 {id:'foyer', name:'Foyer', icon:'🎭', scene:'scene-foyer', props:'🪑 🖼️ 🪴',
  desc:'Mramor, červené koberce a dozvuky premiérového potlesku.',
  hotspots:[
   {x:18,y:34,icon:'🖼️',text:'Na stěně visí plakáty starých premiér. Pod jedním je čerstvý škrábanec — někdo tu dnes spěchal.'},
   {x:82,y:30,icon:'🪑',text:'V křesle spí kritik z krajského deníku. Premiéra ho evidentně nezaujala. Nebo předstírá spánek?'},
   {x:50,y:22,icon:'📋',text:'Seznam hostů premiéry. Šest jmen je zaškrtnutých dvakrát. Zajímavé.'}],
  task:{type:'diffs', title:'Seznamy hostů se neshodují',
   intro:'Seznam hostů u vstupu a seznam v kanceláři se liší. Najdi v pravém seznamu 3 položky, které nesedí s levým.',
   a:['Veronika Slavíková','Oldřich Malý','Bedřich Kratochvíl','Helena Vostrá','Marta Dvořáková','Radim Sova','+ 212 diváků'],
   b:['Veronika Slavíková','Oldřich Malý','Bedřich Kratochvíl','Helena Vostrá','Marta Dvořáková','Radim Sova','+ 212 diváků'],
   diffs:[1,3,6], bAlt:{1:'Oldřich Malý (příchod 19:52)',3:'Helena Vostrá (2× prosecco)',6:'+ 211 diváků'}},
  secret:'Za křeslem je zastrčený program premiéry s ručně psanou poznámkou: „21:00 — kabina. Přijď sám."'},
 {id:'pokladna', name:'Pokladna', icon:'🎟️', scene:'scene-pokladna', props:'🎟️ 🧾 💺',
  desc:'Vůně popcornu a tikot tiskárny vstupenek.',
  hotspots:[
   {x:20,y:36,icon:'🧾',text:'Účtenky za dnešní večer. Jedna je vytištěná dvakrát — ve 21:05 a znovu ve 21:31.'},
   {x:80,y:32,icon:'💺',text:'Plán sálu. Sedadlo 13 v sedmé řadě zůstalo prázdné, i když bylo prodané.'},
   {x:50,y:20,icon:'🗄️',text:'Šuplík s drobnými je zamčený. Na rozdíl od včerejška.'}],
  task:{type:'lock', title:'Zámek pokladny',
   intro:'Pokladna je zamčená třímístným kódem. Marta si kódy píše jako hádanky: „První číslice je počet řad v sále dělený dvěma. Druhá je číslo prázdného sedadla z plánku minus 9. Třetí je počet podezřelých." Sál má 8 řad.',
   code:'446', ok:'Zámek cvakl. Pokladna je otevřená.'},
  secret:'V pokladně je obálka s nápisem „Nevyhazovat — důkaz" — a uvnitř jen prázdný lístek do kina.'},
 {id:'bar', name:'Filmový bar', icon:'🍸', scene:'scene-bar', props:'🍷 🥂 🍿',
  desc:'Prosecco, tiché hlasy a led, který taje rychleji než alibi.',
  hotspots:[
   {x:16,y:34,icon:'🍷',text:'Na baru stojí nedopitá sklenka červeného. Rtěnka na okraji není ničí z personálu.'},
   {x:84,y:30,icon:'🧊',text:'V ledu je zamrzlý klíček. Malý, od šatní skříňky.'},
   {x:50,y:20,icon:'📱',text:'Na baru leží cizí telefon. Zamčený. Na displeji svítí „1 zmeškaný hovor: PRODUCENT".'}],
  task:{type:'pairs', title:'Kdo pil co',
   intro:'Barman si pamatuje nápoje, ale ne tváře. Propoj, kdo si co objednal — barman ti po správném propojení prozradí, co slyšel.',
   pairs:[['Veronika','Prosecco'],['Helena','Červené víno'],['Radim','Whisky'],['Bedřich','Tonic'],['Marta','Káva']], shuffle:['Káva','Tonic','Červené víno','Prosecco','Whisky']},
  secret:'Barman šeptá: „Ve 21:10 šel někdo zadním schodištěm ke kabině. Nesl něco lesklého."'},
 {id:'sal', name:'Kinosál', icon:'🎬', scene:'scene-sal', props:'💺 💺 💺',
  desc:'Tma, samet a plátno, na kterém se film zastavil ve 21:14.',
  hotspots:[
   {x:18,y:40,icon:'💺',text:'Sedadlo producenta — řada 7, místo 14. Na zemi leží program a brýle.'},
   {x:82,y:38,icon:'🧥',text:'Na sedadle 13 visí zapomenutý šál. Ještě voní parfémem.'},
   {x:50,y:24,icon:'🔦',text:'Mezi řadami leží uvaděččina baterka. Je zapnutá a míří k nouzovému východu.'}],
  task:{type:'order', title:'Časová osa premiéry',
   intro:'Seřaď události večera do správného pořadí. Klepni na ně od nejstarší po nejnovější.',
   items:['Hosté přicházejí na premiéru','Producent vítá diváky z pódia','Film začíná','Film se zastavuje ve 21:14','V sále se rozsvítí','Policie uzavírá kino'], },
  secret:'Pod sedadlem 13 je přilepená žvýkačka — a v ní otisk malého klíče.'},
 {id:'kabina', name:'Promítací kabina', icon:'🎞️', scene:'scene-kabina', props:'🎞️ 📽️ 🕯️',
  desc:'Místo činu. Vůně ozónu, filmový pás a ticho, které tu nebývá.',
  hotspots:[
   {x:16,y:34,icon:'📽️',text:'Promítačka je ještě teplá. Pás je přetržený přesně u scény, která se nikdy nepromítla.'},
   {x:84,y:30,icon:'🪟',text:'Okénko do sálu. Odsud je vidět na producentovo sedadlo. Příliš dobře.'},
   {x:50,y:20,icon:'🧰',text:'Nářadí je srovnané podle velikosti. Jedna věc tu ale chybí — pozná se podle prázdného místa v prachu.'}],
  task:{type:'memory', title:'Sekvence promítačky',
   intro:'Promítačka si pamatuje poslední spuštění. Zopakuj pořadí kontrolek přesně tak, jak zablikají.', len:5},
  secret:'Za promítačkou je do zdi vyrytý letopočet 1968 — a čerstvá rýha vedle něj.'},
 {id:'satna', name:'Šatna', icon:'🧥', scene:'scene-satna', props:'🗄️ 🧣 👒',
  desc:'Kabáty, klobouky a třináct skříněk pro personál.',
  hotspots:[
   {x:18,y:36,icon:'👒',text:'Klobouk s peřím patří Veronice. Ještě se z něj sype třpytka.'},
   {x:82,y:32,icon:'🧣',text:'Na věšáku visí cizí šála. Nikdo z personálu se k ní nehlásí.'},
   {x:50,y:22,icon:'🔑',text:'Tabule s klíči. Háček číslo 9 — klíč od technického zázemí — je prázdný.'}],
  task:{type:'grid', title:'Třináct skříněk',
   intro:'Jedna ze skříněk personálu ukrývá něco, co tam nepatří. Otevírej skříňky a najdi ji. Pozor — některé skříňky obsahují jen trapné věci kolegů.',
   cells:12, target:7, funny:['Svačina z minulého úterý. Raději zavřít.','Rezervní ponožky. Jedna.','Fotka z vánočního večírku. Tohle nikdo neměl vidět.','Učebnice italštiny a slovník výmluv.','Prázdná krabička od cigaret z roku 1998.']},
  secret:'Ve skříňce číslo 13 je složený lístek: „Kdyby se něco stalo, hledejte v technickém zázemí."'},
 {id:'kancelar', name:'Kancelář', icon:'🗂️', scene:'scene-kancelar', props:'🖥️ 📚 ☎️',
  desc:'Papíry, smlouvy a jeden velmi nervózní kaktus.',
  hotspots:[
   {x:16,y:34,icon:'📄',text:'Na stole leží smlouva o prodeji kina. Chybí poslední podpis — producentův.'},
   {x:84,y:30,icon:'☎️',text:'Záznamník bliká. Poslední vzkaz je jen ticho a vzdálené kroky.'},
   {x:50,y:20,icon:'🖥️',text:'Počítač je zamčený, ale poznámkový blok na monitoru říká: „Heslo je to, co hledáte."'}],
  task:{type:'cipher', title:'Šifra na monitoru',
   intro:'Na papírku je zašifrované slovo. Posouvej posun Caesarovy šifry, dokud se neobjeví smysluplné slovo — je to místo, kde producent schoval zálohu záznamů.',
   plain:'TREZOR', shift:4},
  secret:'V zásuvce je druhý klíč od kina — s visačkou „NÁHRADNÍ — NEPŮJČOVAT".'},
 {id:'sklad', name:'Sklad', icon:'📦', scene:'scene-sklad', props:'📦 🪜 🧹',
  desc:'Krabice s plakáty, náhradní žárovky a prach pamatující tři režiséry.',
  hotspots:[
   {x:18,y:36,icon:'📦',text:'Krabice „REKLAMA — NEVYHAZOVAT" je otevřená. Uvnitř chybí jedna filmová cívka.'},
   {x:82,y:32,icon:'🪜',text:'Žebřík je opřený o regál. Stál tu vždycky? Na příčkách je čerstvý prach narušený otisky.'},
   {x:50,y:20,icon:'🧹',text:'Koště je mokré. Ve skladu se přece nevytírá.'}],
  task:{type:'tiles', title:'Roztrhaná fotografie',
   intro:'Fotografie z premiéry je roztrhaná na 6 dílků očíslovaných podle pořadí, jak mají ležet. Klepni na dílky ve správném pořadí od 1 do 6.',
   order:[4,1,6,2,5,3]},
  secret:'Za regálem je schovaný starý plakát — a na jeho rubu rukou psaný rozpis, kdo měl dnes večer službu. Přepsaný.'},
 {id:'technicke', name:'Technické zázemí', icon:'⚙️', scene:'scene-technicke', props:'🔌 🧯 🔧',
  desc:'Rozvodna, hasicí přístroj a hučení, které nikdy nespí.',
  hotspots:[
   {x:16,y:34,icon:'🔌',text:'Hlavní jistič sálu. Ve 21:14 někdo na 40 vteřin vypnul světla v celém kině.'},
   {x:84,y:30,icon:'🧯',text:'Hasicí přístroj je lehčí, než má být. Někdo ho dnes držel v ruce.'},
   {x:50,y:20,icon:'🕐',text:'Hodiny na zdi jdou o 6 minut pozadu. Nebo nejdou — vteřinovka stojí.'}],
  task:{type:'switches', title:'Rozvodna nelže',
   intro:'Nastav přepínače rozvodny přesně podle schématu zapojení z premiérové noci: ZAP – VYP – ZAP – ZAP – VYP. Pak potvrď.',
   target:[1,0,1,1,0]},
  secret:'Na zemi u rozvodny je kapka vosku. Červeného. Takové svíčky jsou jen v kabině.'},
 {id:'chodby', name:'Chodby', icon:'🚪', scene:'scene-chodby', props:'🚪 🖼️ 🧯',
  desc:'Úzké chodby za plátnem. Tudy chodí jen personál — a vrah.',
  hotspots:[
   {x:18,y:36,icon:'👣',text:'V prachu je stopa malé boty. Míří od kabiny k technickému zázemí.'},
   {x:82,y:32,icon:'🚪',text:'Dveře nouzového východu jsou pootevřené. Alarm ale mlčel — někdo ho vypnul zevnitř.'},
   {x:50,y:20,icon:'🖼️',text:'Obraz na stěně visí křivě. Ještě včera visel rovně, tvrdí uklízečka.'}],
  task:{type:'order', title:'Cesta stínu',
   intro:'Kamera zachytila stín jen v odlescích. Seřaď místa podle toho, kudy stín prošel — od kabiny ven.',
   items:['Promítací kabina','Chodby','Technické zázemí','Sklad','Nouzový východ']},
  secret:'Za obrazem je přilepený klíček od šatní skříňky číslo 9.'},
 {id:'zakulisi', name:'Zákulisí', icon:'🎤', scene:'scene-zakulisi', props:'🎤 💐 🪞',
  desc:'Květiny pro herečku, zrcadlo a nervozita před výstupem.',
  hotspots:[
   {x:16,y:34,icon:'💐',text:'Kytice pro Veroniku. V ní je kartička — ale beze jména odesílatele.'},
   {x:84,y:30,icon:'🪞',text:'V zrcadle je přilepený lísteček: „Neboj, dnes to skončí." Písmo je úhledné. Až moc.'},
   {x:50,y:20,icon:'🎤',text:'Mikrofon z úvodního proslovu. Baterie je vybitá — producent si musel půjčit druhý.'}],
  task:{type:'contradiction', title:'Výpovědi nesedí',
   intro:'Uvaděčka tvrdí tři věci. Jedna z nich odporuje zajištěnému důkazu: hodiny v technickém zázemí ukazují, že vteřinovka stojí na 21:14 a světla v kině ve 21:14 na 40 vteřin zhasla. Která výpověď lže?',
   options:['„Celý večer svítilo bez jediného výpadku."','„Producent mluvil do mikrofonu asi pět minut."','„Po zastavení filmu jsem běžela pro promítače."'], correct:0},
  secret:'Pod květinami je složený program s podtrženým jménem. Podtržení je čerstvé — propiskou ze zákulisí.'},
];

// ------------------- VARIANTY PŘÍPADŮ -------------------
// Vždy: 1 důkaz v každé místnosti (id = ev_<místnost>), vrah má ve
// výslechu lež, kterou vyvrací klíčový důkaz (keyEvidence).

const VARIANTS = [
{ id:'kamera', title:'Případ: Kamerový záznam',
  murderer:'oldrich', motiveId:'vydirani', keyEvidence:'ev_kabina',
  motives:[
    {id:'vydirani', text:'Vydírání — producent vraha vydíral kvůli staré krádeži filmových kopií'},
    {id:'penize',   text:'Peníze — vrah dlužil producentovi velkou částku'},
    {id:'zarlivost',text:'Žárlivost — vrah miloval producentovu ženu'},
    {id:'kritika',  text:'Pomsta za zdrcující recenzi filmu'}],
  introExtra:'Kamera nad foyerem zachytila ve 21:14 stín mířící ke kabině. Obličej vidět není — ale postava kulhá na levou nohu.',
  twist:{title:'Zvrat: záznam z kamery', lines:[
    'Technik zprovoznil zálohu kamer. Ve 21:14 prochází chodbou postava v dlouhém kabátě.',
    'Ve 21:16 se vrací — bez kabátu. A v ruce nese filmovou cívku.',
    'Záznam je rozmazaný, ale jedno je jisté: postava zná kino nazpaměť. Chodí bez zaváhání.'],
    hint:'Kruh se zužuje: vrah je někdo, kdo se v kině pohybuje jako doma.'},
  explanation:'Oldřich Malý před třiceti lety ukradl vzácné filmové kopie a producent na to přišel. Vydíral ho a po premiéře ho chtěl udát policii. Oldřich ve 21:14 vypnul v technickém zázemí světla, producenta v kabině zabil jeho vlastním nářadím a rozpis služeb přepsal, aby to vypadalo, že měl volno. Utržený knoflík z jeho vesty ho usvědčil.',
  evidence:{
   foyer:{name:'Roztrhaný program', icon:'🎫', desc:'Program premiéry roztrhaný vejpůl. Na rubu je rukou psáno: „Dnes to skončí."', key:false},
   pokladna:{name:'Dvojitá účtenka', icon:'🧾', desc:'Účtenka za producentovo sedadlo vytištěná dvakrát — podruhé ve 21:31, dávno po jeho smrti.', key:false},
   bar:{name:'Telefon producenta', icon:'📱', desc:'Telefon z baru. Poslední odchozí hovor ve 21:02 mířil na číslo uložené jen jako „O."', key:true},
   sal:{name:'Šál v sedmé řadě', icon:'🧣', desc:'Šál na prázdném sedadle 13. Patří uvaděčce — seděla vedle producenta a ve 21:10 odešla.', key:false},
   kabina:{name:'Knoflík z vesty', icon:'🔘', desc:'Utržený knoflík s tmavou nití. Takové knoflíky má jen vesta promítače Oldřicha.', key:true},
   satna:{name:'Klíček č. 9', icon:'🗝️', desc:'Klíček od skříňky technického zázemí. Večer chyběl na tabuli — a teď se našel v šatně.', key:true},
   kancelar:{name:'Nepodepsaná smlouva', icon:'📄', desc:'Smlouva o prodeji kina. Producent ji odmítl podepsat — kino se prodávat nebude.', key:false},
   sklad:{name:'Přepsaný rozpis služeb', icon:'📋', desc:'Rozpis, kdo měl dnes službu. Jméno promítače je přepsané jinou propiskou.', key:true},
   technicke:{name:'Kapka červeného vosku', icon:'🕯️', desc:'Vosk ze svíčky, jaké svítí jen v promítací kabině. Někdo ji nesl chodbou ve tmě.', key:true},
   chodby:{name:'Stopa malé boty', icon:'👣', desc:'Stopa míří od kabiny k technickému zázemí. Velikost 41 — a levá bota má opotřebovanou špičku.', key:true},
   zakulisi:{name:'Lísteček v zrcadle', icon:'🪞', desc:'„Neboj, dnes to skončí." Písmo úhledné, psané levou rukou.', key:false}},
  interrogations:{
   veronika:[
     {q:'Kde jste byla ve 21:14?', a:'Na pódiu. Tedy… měla jsem být. Film se zastavil a já čekala, co bude. Pak zhasla světla a někdo křičel.'},
     {q:'Pohádala jste se s producentem?', a:'Před celým foyerem, ano. Chtěl po mně, abych na premiéře lhala novinářům o rozpočtu. To nedělám. Ani pro něj.'},
     {q:'Viděla jste někoho u kabiny?', a:'Oldřicha. Ale ten je u kabiny pořád. Je to jeho království — a běda, kdo mu tam leze.'}],
   oldrich:[
     {q:'Kde jste byl ve 21:14?', a:'V kabině, kde jinde. Film se zasekl, což se mi za třicet let nestalo. Někdo musel s pásem manipulovat.'},
     {q:'Opustil jste kabinu?', a:'Ani na krok. A vestu jsem měl na sobě celý večer, všechny knoflíky na místě.', lie:true},
     {q:'Jaký jste měl vztah s producentem?', a:'Pracovní. On chtěl šetřit na kopiích, já na kvalitě. Občas to jiskřilo, ale zabíjet? Prosím vás.'}],
   bedrich:[
     {q:'Kde jste byl ve 21:14?', a:'V kanceláři. Počítal jsem tržbu a nadával na smlouvu, kterou mi producent odmítl podepsat.'},
     {q:'Dlužil vám producent?', a:'On mně? Naopak — já jemu nájem za sál. Kdyby zemřel, dluh nezmizí, jen se dědí. Smrt mi nic nepřinesla.'},
     {q:'Kdo má klíče od kina?', a:'Já, Marta a Oldřich. A náhradní v kanceláři. Ten je na místě, kontroloval jsem.'}],
   helena:[
     {q:'Kde jste byla ve 21:14?', a:'V sále, řada 5. Psala jsem si poznámky. Film byl mimochodem příšerný — ale to není trestný čin.'},
     {q:'Nesnášela jste producenta?', a:'Profesně. Před lety mi nabízel peníze za dobrou recenzi. Odmítla jsem a napsala pravdu. On to nikdy nezapomněl.'},
     {q:'Šla jste někdy ke kabině?', a:'Jednou, před představením. Chtěla jsem vědět, proč je kopie poškrábaná. Oldřich mě vyhnal.'}],
   marta:[
     {q:'Kde jste byla ve 21:14?', a:'U pokladny. Prodávala jsem posledním opozdilcům lístky na půlnoční představení.'},
     {q:'Kdo přišel po 21:00 ke kabině?', a:'Nikdo. Tedy… kromě Oldřicha, ale ten tam patří. A světla zhasla, to si pamatuju, lidi se lekli.'},
     {q:'Sedí dnešní tržba?', a:'Do koruny. Můžete si to přepočítat. Já počítám všechno dvakrát, tak jsem vychovaná.'}],
   radim:[
     {q:'Kde jste byl ve 21:14?', a:'V první řadě. Můj film, moje premiéra. Když se to zastavilo, myslel jsem, že je to konec kariéry. Bylo to horší.'},
     {q:'Hádal jste se s producentem o střih?', a:'Každý den. Chtěl vystřihnout finále. Ale kvůli střihu se nevraždí, kvůli střihu se brečí do polštáře.'},
     {q:'Viděl jste něco podezřelého?', a:'Ve 21:10 šla uvaděčka rychle ze sálu. A Oldřich nebyl v kabině — okénko bylo tmavé. To si pamatuju přesně.'}]},
  confront:{
   oldrich:'Knoflík z vaší vesty, pane Malý. Našel se v kabině u těla. A rozpis služeb jste přepsal vlastní propiskou. Oldřich dlouho mlčí… pak jen řekne: „Třicet let. A on to chtěl všechno zničit kvůli jedné chybě z mládí."',
   veronika:'Veronika se na důkaz podívá a klidně řekne: „Tohle na mě nesedí. A vy to víte." Má pravdu — stopa míří jinam.',
   bedrich:'Bedřich zbledne, ale pak se narovná: „Kdybych vraždil kvůli smlouvě, udělám to před podpisem, ne po něm." Logické.',
   helena:'Helena si důkaz prohlédne přes brýle: „Zajímavé. Ale píšící ruka byla levá. Já jsem pravák. Bohužel pro vaši teorii."',
   marta:'Marta se rozpláče: „Já bych nikdy… já jen prodávám lístky." Její slzy vypadají upřímně — a tržba sedí.',
   radim:'Radim pokrčí rameny: „Hezký důkaz. Jen ne na mě. Já byl v první řadě před dvěma sty svědky."'}},

{ id:'svědek', title:'Případ: Svědectví uvaděčky',
  murderer:'helena', motiveId:'pomsta', keyEvidence:'ev_sal',
  motives:[
    {id:'pomsta',  text:'Pomsta — producent před lety zničil vrahovu kariéru podvodem'},
    {id:'penize',  text:'Peníze — vrah chtěl dědictví po producentovi'},
    {id:'laska',   text:'Láska — vrah a producent byli milenci'},
    {id:'konkurence', text:'Konkurence — vrah chtěl koupit kino za polovic'}],
  introExtra:'Uvaděčka přísahá, že ve 21:12 viděla u kabiny „ženu s brýlemi". Pak si to ale rozmyslela. Nebo jí někdo poradil, aby si to rozmyslela?',
  twist:{title:'Zvrat: uvaděčka promluvila', lines:[
    'Uvaděčka si vás bere stranou. „Někdo mi po premiéře volal. Prý mám říct, že jsem nic neviděla."',
    'Číslo, ze kterého volala, je z pokladny kina. Ale hlas byl ženský a mluvil spisovně. Až moc spisovně.',
    '„A ta žena u kabiny," dodá uvaděčka, „měla na nose brýle. A v ruce sklenku červeného."'],
    hint:'Vrah je žena, která byla večer u baru — a umí mluvit velmi spisovně.'},
  explanation:'Helena Vostrá před lety přišla o místo šéfredaktorky, když producent podplatil svědka, aby lhal o jejím údajném plagiátorství. Dnes se mu pomstila: ve 21:12 vešla zadní chodbou do kabiny, kde producent kontroloval kopii, a zabila ho. Zlomená čočka z jejích brýlí zůstala pod jeho sedadlem v sále, kam si předtím sedla, aby měla přehled. A pak z pokladny volala uvaděčce, aby mlčela.',
  evidence:{
   foyer:{name:'Roztrhaný program', icon:'🎫', desc:'Program s podtrženým jménem kritičky. Podtržení je tak silné, až se papír protrhl.', key:false},
   pokladna:{name:'Záznam hovorů', icon:'☎️', desc:'Z pokladny se ve 21:40 volalo na číslo uvaděčky. Marta tvrdí, že v tu dobu pokladnu zamykala.', key:true},
   bar:{name:'Sklenka se rtěnkou', icon:'🍷', desc:'Sklenka červeného vína s tmavě rudou rtěnkou. Takovou nosí jen jedna z hostů.', key:true},
   sal:{name:'Zlomená čočka brýlí', icon:'👓', desc:'Čočka z dámských brýlí pod producentovým sedadlem. Rozbitá čerstvě — sklo je ostré.', key:true},
   kabina:{name:'Popelník v kabině', icon:'🚬', desc:'V kabině se nekouří. Přesto tu je popel s otiskem rtěnky. Promítač kouří dýmku.', key:true},
   satna:{name:'Klíček č. 9', icon:'🗝️', desc:'Klíček od technického zázemí. Chyběl na tabuli mezi 21:00 a 21:30.', key:false},
   kancelar:{name:'Starý článek', icon:'📰', desc:'Vystřižený článek starý 9 let: „Kritička Vostrá obviněna z plagiátorství." Obvinění se nikdy neprokázalo.', key:true},
   sklad:{name:'Chybějící cívka', icon:'🎞️', desc:'Z krabice chybí cívka s producentovým proslovem. Někdo nechtěl, aby se proslov dochoval.', key:false},
   technicke:{name:'Kapka červeného vosku', icon:'🕯️', desc:'Vosk z kabiny. Někdo si ve tmě svítil cestu zpět.', key:false},
   chodby:{name:'Stopa malé boty', icon:'👣', desc:'Dámská bota, velikost 38. Podpatek zanechal v prachu výraznou rýhu.', key:true},
   zakulisi:{name:'Kytice bez kartičky', icon:'💐', desc:'Kytice pro herečku — kartička byla stržená. Zůstal jen kousek se slovem „…promiň".', key:false}},
  interrogations:{
   veronika:[
     {q:'Kde jste byla ve 21:14?', a:'V zákulisí. Čekala jsem na svůj výstup po filmu. Kytici mi dal poslíček, kartička chyběla.'},
     {q:'Jaký byl váš vztah s producentem?', a:'Napjatý, ale pracovní. On chtěl senzaci, já klid na hraní. Vražda není ani jedno.'},
     {q:'Viděla jste Helenu?', a:'U baru, s červeným vínem. Řekla mi: „Dnes večer se bude psát historie." Myslela jsem, že myslí film.'}],
   oldrich:[
     {q:'Kde jste byl ve 21:14?', a:'V kabině do 21:10. Pak jsem šel pro náhradní žárovku do skladu. Kabina byla chvíli prázdná — bohužel.'},
     {q:'Kouří se v kabině?', a:'Nikdy! Já kouřím dýmku, a to venku. Kdo tam nechal popel, nevkročil do mé kabiny s respektem.'},
     {q:'Kdo byl večer v kabině?', a:'Producent, před filmem. A pak… dveře byly ve 21:20 pootevřené. Já je zavírám vždycky. Vždycky.'}],
   bedrich:[
     {q:'Kde jste byl ve 21:14?', a:'Mezi hosty ve foyeru. Dvě stě lidí mě vidělo. Jsem majitel, musím se usmívat, i když se mi nechce.'},
     {q:'Producent chtěl prodat kino?', a:'Chtěl. Já ne. Ale teď se kino prodávat nebude vůbec — dědicové chtějí čas. Jeho smrt mi prodej zkomplikovala, ne usnadnila.'},
     {q:'Znáte starý článek o Heleně?', a:'Kdo by neznal. Tehdy to byla aféra. Svědek pak zmizel do ciziny. Prý mu někdo zaplatil. Prý producent.'}],
   helena:[
     {q:'Kde jste byla ve 21:14?', a:'Ve svém sedadle v páté řadě. Od začátku filmu jsem se nehnula, můžete se zeptat sousedů.', lie:true},
     {q:'Co jste pila večer?', a:'Červené víno. Jednu sklenku. Na baru, ještě před filmem. Pak už nic.'},
     {q:'Obvinění z plagiátorství před lety?', a:'Lež, kterou někdo zaplatil. Kariéra v troskách. Ale já se mstím recenzemi, ne vraždou. Recenze bolí déle.'}],
   marta:[
     {q:'Kde jste byla ve 21:14?', a:'U pokladny. A ve 21:40 jsem pokladnu zamykala — z jejího telefonu jsem určitě nevolala já.'},
     {q:'Kdo měl přístup k pokladně?', a:'Jenom já a… no, klíč visí v šatně na tabuli. Teoreticky kdokoli z personálu. Prakticky kdokoli, kdo umí otevřít šatnu.'},
     {q:'Viděla jste Helenu večer?', a:'Kupovala si program. Měla nové brýle, pochválila jsem jí je. Večer pak měla… vlastně jiné? Nebo žádné. Nevím.'}],
   radim:[
     {q:'Kde jste byl ve 21:14?', a:'V sále. Seděl jsem vedle prázdného sedadla 13 a modlil se, aby film dojel. Nedojel.'},
     {q:'Kdo seděl v páté řadě?', a:'Helena. Tedy… na začátku. Když se film zastavil, její sedadlo bylo prázdné. Všiml jsem si, protože jsem čekal její reakci.'},
     {q:'Váš vztah s Helenou?', a:'Bojím se jí jako každý režisér. Jednou větou umí zabít film. Film, ne člověka. Doufám.'}]},
  confront:{
   helena:'Čočka z vašich brýlí, paní Vostrá. Pod producentovým sedadlem. A v kabině popel s vaší rtěnkou. Helena si sundá náhradní brýle a tiše řekne: „Devět let jsem čekala, až se mi podívá do očí. Dnes se podíval."',
   veronika:'Veronika zavrtí hlavou: „Brýle nenosím. A rtěnku mám růžovou, ne rudou. Zeptejte se v šatně." Má pravdu.',
   oldrich:'Oldřich se zamračí: „Já mám oči jako rys. Brýle nosí v tomhle kině jediný člověk — a nepíše scénáře, píše recenze."',
   bedrich:'Bedřich ukáže na své brýle na čtení: „Tyhle jsou celé. A seděl jsem ve foyeru před dvěma sty svědky."',
   marta:'Marta vyhrkne: „Já volala jen domů, že přijdu pozdě! Z mého mobilu! Podívejte se!" Její hovor souhlasí.',
   radim:'Radim si povzdechne: „Já Helenu viděl odcházet ze sálu. Kdybych vraždil já, neřeknu vám to."'}}
];

VARIANTS.push(
{ id:'ucty', title:'Případ: Dvojí účetnictví',
  murderer:'marta', motiveId:'zpronevera', keyEvidence:'ev_pokladna',
  motives:[
    {id:'zpronevera', text:'Zpronevěra — vrah si léta nechával část tržeb a producent na to přišel'},
    {id:'vydirani',   text:'Vydírání — producent vraha vydíral kvůli milostnému poměru'},
    {id:'dedictvi',   text:'Dědictví — vrah je producentův tajný příbuzný'},
    {id:'nehoda',     text:'Nehoda — smrt nikdo neplánoval, šlo o strkanici o peníze'}],
  introExtra:'Producent si na dnešní večer pozval účetního na zítřek. „Konečně uděláme pořádek v pokladně," řekl Martě odpoledne. Marta se od té chvíle neusmála.',
  twist:{title:'Zvrat: telefon z baru', lines:[
    'Telefon nalezený na baru patří producentovi. Odemkne ho účetní pomocí zálohy z kanceláře.',
    'Poslední textová zpráva, odeslaná ve 20:58, zní: „Zítra v 9:00 účetní. Přines sešit. Všechno."',
    'A pak záznam: ve 21:14 volal producent z kabiny na pokladnu. Hovor trval 12 vteřin.'],
    hint:'Vrah je někdo, kdo měl přístup k pokladně — a důvod bát se účetní kontroly.'},
  explanation:'Marta Dvořáková si osm let nechávala z každé premiéry „drobnou pozornost" — vedla dvojí účetnictví v sešitě schovaném v pokladně. Producent na nesrovnalosti přišel a na ráno pozval účetního. Marta ho ve 21:14 vylákala hovorem do kabiny, kde čekala, a zabila ho jeho vlastní promítačskou lampou. Dvojitá účtenka a sešit s dvojími čísly ji usvědčily.',
  evidence:{
   foyer:{name:'Roztrhaný program', icon:'🎫', desc:'Program s producentovým rukopisem: „Pokladna — zítra vyřešit!"', key:false},
   pokladna:{name:'Sešit s dvojím účetnictvím', icon:'📒', desc:'Dva sloupce čísel: jeden pro producenta, jeden skutečný. Rozdíl za 8 let: 412 000 Kč.', key:true},
   bar:{name:'Telefon producenta', icon:'📱', desc:'Telefon z baru. Ve 20:58 odeslal zprávu: „Zítra účetní. Přines sešit. Všechno."', key:true},
   sal:{name:'Prázdné sedadlo 13', icon:'💺', desc:'Prodané, ale prázdné. V pokladním systému je u něj ručně dopsáno „VIP — neobsazovat".', key:true},
   kabina:{name:'Promítačská lampa', icon:'🔦', desc:'Těžká lampa z kabiny. Je otřená dočista — ale držadlo voní po krému na ruce s levandulí.', key:true},
   satna:{name:'Krém na ruce', icon:'🧴', desc:'Levandulový krém ve skříňce pokladní. Stejná vůně jako na držadle lampy.', key:true},
   kancelar:{name:'Pozvánka účetnímu', icon:'✉️', desc:'E-mail účetnímu: „Prosím zítra v 9:00, diskrétně. Tuším nesrovnalosti v pokladně."', key:true},
   sklad:{name:'Krabice účtenek', icon:'📦', desc:'Staré účtenky za 8 let. U premiér chybí vždy pár lístků — pravidelně, jako hodiny.', key:true},
   technicke:{name:'Kapka červeného vosku', icon:'🕯️', desc:'Vosk z kabiny. Světla zhasla ve 21:14 na 40 vteřin — dost dlouho na cestu chodbou.', key:false},
   chodby:{name:'Stopa malé boty', icon:'👣', desc:'Dámská bota velikosti 37. Tak malé nohy má z personálu jediná osoba.', key:true},
   zakulisi:{name:'Kytice bez kartičky', icon:'💐', desc:'Kartička z kytice byla stržená a spálená v popelníku. Zbytek nese písmeno „M".', key:false}},
  interrogations:{
   veronika:[
     {q:'Kde jste byla ve 21:14?', a:'V zákulisí s kyticí bez kartičky. Trochu mě to rozhodilo. Pak zhasla světla a byl konec legrace.'},
     {q:'Všimla jste si Marty?', a:'Odpoledne plakala na záchodě. Říkala, že kvůli alergii. Na jaře? V lednu? No… každý pláčeme jinak.'},
     {q:'Producent a peníze?', a:'Producent peníze miloval a počítal je nahlas. Poslední týden pořád mluvil o „únicích". Myslela jsem, že o filmu.'}],
   oldrich:[
     {q:'Kde jste byl ve 21:14?', a:'V kabině. Tedy — producent mi ve 21:14 volal, ať přijdu… ne, volal ON mně, že mám zůstat. Pak se film zastavil.'},
     {q:'Kdo byl v kabině?', a:'Já a nikdo jiný. Když jsem ve 21:20 otevřel, producent ležel u promítačky. Lampa byla na zemi. Moje lampa.'},
     {q:'Svítí v kabině svíčky?', a:'Jedna, pro štěstí, od roku 1998. Dnes hořela. A někdo ji nesl ven — vosk v technickém zázemí to dokazuje.'}],
   bedrich:[
     {q:'Kde jste byl ve 21:14?', a:'V kanceláři nad smlouvou. Kino se mělo prodávat a já hledal chybu v číslech. Našel jsem ji — ale ne tu svou.'},
     {q:'O účetní kontrole jste věděl?', a:'Věděl. Producent ji objednal tajně, ale účetní volal mně, aby si ověřil adresu. Ironie, že?'},
     {q:'Dlužil vám producent?', a:'Nájem za sál, dva měsíce. Kdybych chtěl peníze, potřebuju ho živého. Mrtvý producent neplatí.'}],
   helena:[
     {q:'Kde jste byla ve 21:14?', a:'V páté řadě, s poznámkovým blokem. Film byl špatný, ale vražda se do recenze nevejde. Škoda.'},
     {q:'Viděla jste Martu?', a:'Šla chodbou k technickému zázemí asi ve 21:10. Nesla něco pod zástěrou. Myslela jsem, že rohlíky pro personál.'},
     {q:'Váš vztah s producentem?', a:'Nenáviděla jsem ho profesionálně a léta. Ale já zabíjím perem. Je to legální a bolí to víc.'}],
   marta:[
     {q:'Kde jste byla ve 21:14?', a:'Celou dobu u pokladny. Ani na krok jsem neodešla, přísahám na zdraví svých vnoučat.', lie:true},
     {q:'Producent vám volal ve 21:14?', a:'Volal… na pokladnu. Chtěl vědět tržbu. Řekla jsem mu číslo a on zavěsil. To bylo všechno, opravdu.'},
     {q:'Zítřejší účetní kontrola?', a:'(dlouhé ticho) …Producent měl podezření. Nespravedlivé. Já počítám všechno dvakrát. Dvakrát!'}],
   radim:[
     {q:'Kde jste byl ve 21:14?', a:'V sále, první řada. Když film stanul, běžel jsem za Oldřichem, ale chodba byla tmavá a prázdná. Skoro prázdná.'},
     {q:'Skoro?', a:'U technického zázemí jsem zaslechl klapnutí dveří. A cítil levanduli. V kině voní levandulí jen jedna osoba — pokladní.'},
     {q:'Producent a vy?', a:'Hádali jsme se o finále filmu. On chtěl happy end. Život mu ho nedopřál. To není moje vina.'}]},
  confront:{
   marta:'Sešit s dvojím účetnictvím, paní Dvořáková. 412 tisíc za osm let. A na lampě je váš levandulový krém. Marta se pomalu posadí. „Osm let," zašeptá. „A nikdo si ničeho nevšiml. Až on."',
   veronika:'Veronika se usměje: „Účty? Já neumím ani vlastní daně. Na tohle jsem moc herečka." Sedí to — stopy míří k pokladně.',
   oldrich:'Oldřich ukáže své ruce: „Žádný krém. Já mažu ruce vazelínou na promítačku. Zeptejte se kohokoli." Je to pravda.',
   bedrich:'Bedřich rozhodí rukama: „Kdybych kradl z pokladny, neobjednávám účetního. To dá rozum." Dává to smysl.',
   helena:'Helena pokrčí rameny: „Levanduli nesnáším. A do pokladny mě Marta nikdy nepustila. Nikdy nikoho."',
   radim:'Radim: „Já u pokladny byl naposledy… nikdy. Lístky dostávám zdarma. Režisérská výsada."'}}
);
