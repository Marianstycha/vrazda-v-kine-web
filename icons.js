/* ===== VRAŽDA V KINĚ — kreslené SVG ikony (místo emoji) =====
   Jednotný tahový styl: viewBox 24, stroke=currentColor. Použití: ic('search') vloží SVG. */
(function(){
const P = {
home:'<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M9.5 19.5v-5h5v5"/>',
pin:'<path d="M12 21s-6.5-5.6-6.5-10.4A6.5 6.5 0 0 1 12 4.5a6.5 6.5 0 0 1 6.5 6.1C18.5 15.4 12 21 12 21Z"/><circle cx="12" cy="10.6" r="2.3"/>',
masks:'<path d="M2.8 6.2C5.6 5 9.4 5 12.2 6.2c-.4 4.9-2.2 8.3-4.7 8.3S3.2 11.1 2.8 6.2Z"/><path d="M5.4 9.3c.5-.6 1.3-.6 1.8 0M8.9 9.3c.5-.6 1.3-.6 1.8 0"/><path d="M5.6 12.1c1.2 1 2.6 1 3.8 0"/><path d="M21.2 9.6c-2.3-1-5.2-1.1-7.7-.3.3 4.1 1.8 6.9 3.9 6.9s3.6-2.7 3.8-6.6Z"/><path d="M15.7 12.6c.5-.5 1.2-.5 1.7 0M18.6 12.6c.5-.5 1.2-.5 1.7 0"/><path d="M16 15.9c1-.8 2.1-.8 3.1 0"/>',
case:'<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V6.5A1.5 1.5 0 0 1 10.5 5h3A1.5 1.5 0 0 1 15 6.5V8"/><path d="M3 13.5h18"/>',
notebook:'<path d="M6.5 3.5H19a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H6.5z"/><path d="M6.5 3.5v17"/><path d="M3.6 7h2.4M3.6 10.5h2.4M3.6 14h2.4M3.6 17.5h2.4"/><path d="M10.5 8.5h6M10.5 12h6M10.5 15.5h4"/>',
star:'<path d="m12 3.6 2.5 5.2 5.7.7-4.2 3.9 1.1 5.6L12 16.3 6.9 19l1.1-5.6L3.8 9.5l5.7-.7Z"/>',
search:'<circle cx="10.8" cy="10.8" r="6.3"/><path d="m15.5 15.5 5 5"/>',
check:'<path d="m4.5 12.5 5 5 10-11"/>',
x:'<path d="M5 5l14 14M19 5 5 19"/>',
lock:'<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7"/><circle cx="12" cy="15.2" r="1.4"/>',
unlock:'<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8 10.5V7.8a4 4 0 0 1 7.7-1.4"/><circle cx="12" cy="15.2" r="1.4"/>',
key:'<circle cx="8" cy="14.5" r="4.5"/><path d="M11.3 11.2 19.5 3M16.8 5.7l2.7 2.7M14.3 8.2l2.3 2.3"/>',
gear:'<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>',
globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.7 2.5 4 5.6 4 9s-1.3 6.5-4 9c-2.7-2.5-4-5.6-4-9s1.3-6.5 4-9Z"/>',
film:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7.5 4v16M16.5 4v16M3 9h4.5M3 15h4.5M16.5 9H21M16.5 15H21"/>',
projector:'<rect x="2.5" y="8" width="12.5" height="9" rx="1.5"/><circle cx="6.6" cy="12.5" r="2"/><circle cx="11.4" cy="12.5" r="1.1"/><path d="M15 11l6.5-2v7L15 14"/><path d="M6.5 17 5 20.5M11 17l1.5 3.5"/>',
puzzle:'<path d="M5 5h6.1a2.9 2.9 0 1 1 3.7 3.7h4.2v10.3H11v-4.1a2.9 2.9 0 1 0-3.7-3.7H5Z"/>',
scales:'<path d="M12 5.5V20M8.5 20.5h7"/><path d="M12 7 5.8 8.6M12 7l6.2 1.6"/><path d="M5.8 8.6 3.4 14a3.1 3.1 0 0 0 4.8 0L5.8 8.6ZM18.2 8.6 15.8 14a3.1 3.1 0 0 0 4.8 0L18.2 8.6Z"/><circle cx="12" cy="4" r="1.2"/>',
compass:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5Z"/><circle cx="12" cy="12" r=".8"/>',
archive:'<rect x="3" y="4" width="18" height="4.5" rx="1"/><path d="M5 8.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V8.5"/><path d="M10 12.5h4"/>',
phone:'<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M10.8 18.6h2.4"/>',
share:'<path d="M12 15V4M8 6.8 12 3.4l4 3.4"/><path d="M5 12.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-6.5"/>',
users:'<circle cx="9" cy="8.5" r="3.5"/><path d="M3 20c.6-3.4 2.8-5 6-5s5.4 1.6 6 5"/><path d="M15.8 5.3a3.5 3.5 0 0 1 0 6.5M17.8 15.4c1.8.7 2.9 2.1 3.3 4.6"/>',
detective:'<path d="M4 9.5C6 6.2 9 4.6 12 4.6s6 1.6 8 4.9c-2.7.8-5.3 1.2-8 1.2s-5.3-.4-8-1.2Z"/><path d="M6.6 10.2v2.6a5.4 5.4 0 0 0 9.4 3.9"/><circle cx="16.4" cy="16.6" r="2.7"/><path d="m18.3 18.5 2.2 2.2"/>',
clapper:'<path d="M3 10h18v9.5A1.5 1.5 0 0 1 19.5 21h-15A1.5 1.5 0 0 1 3 19.5Z"/><path d="M3.6 10 4.9 4.2l15.6 2.3-1 3.9"/><path d="m8.2 5.4 2.3 3.5M13.2 6.1l2.3 3.5M18.2 6.8l1.8 3.3"/>',
ticket:'<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h13A1.5 1.5 0 0 1 20 8.5v1.7a2.6 2.6 0 0 0 0 5.1v1.7a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17v-1.7a2.6 2.6 0 0 0 0-5.1Z"/><path d="M13.8 7.2v9.6" stroke-dasharray="0.1 2.8"/>',
popcorn:'<path d="M6.2 9.8 7.7 21h8.6l1.5-11.2"/><path d="M6.4 9.8a2.5 2.5 0 1 1 2.2-3.6A2.7 2.7 0 0 1 12 4.5a2.7 2.7 0 0 1 3.4 1.7 2.5 2.5 0 1 1 2.2 3.6"/><path d="m9.4 13.8.6 7.2M14.6 13.8 14 21"/>',
warn:'<path d="M12 4 2.8 20h18.4Z"/><path d="M12 10v4.2"/><path d="M12 17.3h.01"/>',
sos:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.6"/><path d="M5.9 5.9l3.3 3.3M14.8 14.8l3.3 3.3M18.1 5.9l-3.3 3.3M9.2 14.8l-3.3 3.3"/>',
idea:'<path d="M9.6 18.4a5.8 5.8 0 1 1 4.8 0c-.7.5-1 1-1 1.9h-2.8c0-.9-.3-1.4-1-1.9Z"/><path d="M9.9 21h4.2"/>',
hourglass:'<path d="M7 3.5h10M7 20.5h10"/><path d="M8.5 3.5v2.8c0 2.6 3.5 3.1 3.5 5.7s-3.5 3.1-3.5 5.7v2.8M15.5 3.5v2.8c0 2.6-3.5 3.1-3.5 5.7s3.5 3.1 3.5 5.7v2.8"/>',
crown:'<path d="m3 17.5 1.2-8L9 13l3-6.5L15 13l4.8-3.5L21 17.5Z"/><path d="M4 20.5h16"/>',
dagger:'<path d="M4 20c6.5-.5 12-6 14.5-13.5L20 3l-3.8 1.4C8.7 7 4.5 12.5 4 20Z"/><path d="m4 20 3.4-1.3 1.3-3.4"/>',
shield:'<path d="M12 3 5 5.5v5.7c0 4.6 3 8 7 9.8 4-1.8 7-5.2 7-9.8V5.5Z"/><path d="m9 11.8 2.2 2.2 3.8-4.2"/>',
box:'<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5Z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
list:'<rect x="5.5" y="4.5" width="13" height="17" rx="1.5"/><path d="M9.3 4.7a2.6 2.6 0 0 1 5.4 0"/><path d="M9 11h6M9 14.5h6M9 18h4"/>',
chat:'<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H13l-4.5 4v-4H5.5A1.5 1.5 0 0 1 4 14.5Z"/>',
eye:'<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
secret:'<circle cx="12" cy="9" r="4.2"/><path d="M10.9 12.3 9.9 19a2.15 2.15 0 0 0 4.2 0l-1-6.7"/>',
bell:'<path d="M6 16.5v-5.7a6 6 0 0 1 12 0v5.7l1.3 2.7H4.7Z"/><path d="M10.2 21a2 2 0 0 0 3.6 0"/>',
trophy:'<path d="M7 4h10v5.5a5 5 0 0 1-10 0Z"/><path d="M7 6.2H4.2A3.4 3.4 0 0 0 7.6 9.6M17 6.2h2.8a3.4 3.4 0 0 1-3.4 3.4"/><path d="M12 14.5V17M10 17h4l.7 3.5H9.3L10 17"/>',
save:'<path d="M5 3.5h11L20.5 8v12a1 1 0 0 1-1 1h-14a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z"/><path d="M8 3.5V9h7.5V3.5M8 20.5v-6h8v6"/>',
bolt:'<path d="M13 2.5 5 13.5h5.5L10 21.5l8-11h-5.5Z"/>',
target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.8"/><circle cx="12" cy="12" r="1.2"/>',
refresh:'<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20.2 3.4v4.4h-4.4"/>',
seat:'<path d="M7 3.5v8A3.5 3.5 0 0 0 10.5 15h7"/><path d="M7 12h10.8a1.7 1.7 0 0 1 1.7 1.7V16H10"/><path d="M9.5 16v4M17.5 16v4"/>',
chair:'<path d="M7 3v10.5M7 13.5h10.5M17.5 13.5v7M7 20.5v-7"/><path d="M7 17h10.5"/>',
picture:'<rect x="3.5" y="5" width="17" height="14" rx="1"/><circle cx="9" cy="10" r="1.6"/><path d="m5 17.5 4.5-4 3.5 3 2.5-2.3 3.5 3.3"/>',
candle:'<path d="M12 2.8c1.2 1.6 1.9 2.8 1.9 3.9a1.9 1.9 0 1 1-3.8 0c0-1.1.7-2.3 1.9-3.9Z"/><path d="M12 9.2v1.3"/><path d="M8.5 10.5h7V20h-7z"/><path d="M5 21h14"/>',
footprints:'<path d="M7.6 4.3c1.8-.3 3.3 1.7 3.1 4-.2 2-1.3 3.4-2.7 3.3-1.5-.1-2.4-1.9-2.2-4 .1-1.7.8-3 1.8-3.3Z"/><path d="M16.6 10.8c1.8-.3 3.3 1.7 3.1 4-.2 2-1.3 3.4-2.7 3.3-1.5-.1-2.4-1.9-2.2-4 .1-1.7.8-3 1.8-3.3Z"/><path d="M4.6 14.8c.8.1 1.3.9 1.1 1.7-.1.7-.8 1.2-1.4 1-.7-.1-1.1-.9-1-1.6.1-.7.7-1.2 1.3-1.1Z"/>',
flowers:'<path d="M12 12.5V21M12 12.5c-2.6.4-4.7-.8-5.7-3.2M12 12.5c2.6.4 4.7-.8 5.7-3.2"/><circle cx="6.8" cy="7.3" r="2.6"/><circle cx="12" cy="5.3" r="2.6"/><circle cx="17.2" cy="7.3" r="2.6"/>',
receipt:'<path d="M6 3.5h12V21l-2-1.4L14 21l-2-1.4L10 21l-2-1.4L6 21Z"/><path d="M9 8h6M9 11.5h6"/>',
wine:'<path d="M6.5 3.5h11c0 4.5-2.2 7-5.5 7s-5.5-2.5-5.5-7Z"/><path d="M6.9 6.3h10.2"/><path d="M12 10.5v8.5M8.5 20.5h7"/>',
cocktail:'<path d="M4 5h16l-8 9.5Z"/><path d="M12 14.5v4.5M8.5 20.5h7"/><path d="m15.5 5 2.3-2.8"/>',
ice:'<path d="M7 4.5h10L20 9l-8 10.5L4 9Z"/><path d="M4 9h16M12 19.5 8.8 9l2-4.5M12 19.5 15.2 9l-2-4.5"/>',
scarf:'<path d="M8 3.5c2.7 1.5 5.3 1.5 8 0v6c-2.7 1.5-5.3 1.5-8 0Z"/><path d="M8.2 9.6 7.2 15l-1 3.5M11.2 10.1 10.6 16l-.8 3M16 9.5v4.5"/>',
telephone:'<path d="M5.2 4h3l1.5 4.5L7.5 10a12.5 12.5 0 0 0 6.5 6.5l1.5-2.2L20 15.8v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 3.2 6.2 2 2 0 0 1 5.2 4Z"/>',
extinguisher:'<path d="M10 8.5h4v11A1.5 1.5 0 0 1 12.5 21h-1A1.5 1.5 0 0 1 10 19.5Z"/><path d="M12 8.5V6M9.5 6h5"/><path d="M14.2 6.4c1.8.3 2.9 1.4 3.3 3.1"/><circle cx="12" cy="14.5" r="1.6"/>',
door:'<path d="M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17"/><path d="M3.5 21h17"/><path d="M15 12.3h.01"/>',
mic:'<rect x="9" y="3" width="6" height="10" rx="3"/><path d="M6 11.5a6 6 0 0 0 12 0M12 17.5V21M8.5 21h7"/>',
mirror:'<ellipse cx="12" cy="9.5" rx="5.5" ry="6.5"/><path d="m9.6 6.3-1.4 4.4M12 16v2M8.5 21h7M12 18v3"/>',
cabinet:'<rect x="4" y="3.5" width="16" height="17" rx="1"/><path d="M4 9.2h16M4 14.9h16"/><path d="M12 6.3h.01M12 12h.01M12 17.7h.01"/>',
coat:'<path d="M9 4 4.5 7.5 6.5 12l2-1v9.5h7V11l2 1 2-4.5L15 4a3 3 0 0 1-6 0Z"/><path d="M12 7.5v13"/>',
flashlight:'<path d="M8 8.8h8l1.2 3H6.8Z"/><path d="M9.3 11.8v7.7A1.5 1.5 0 0 0 10.8 21h2.4a1.5 1.5 0 0 0 1.5-1.5v-7.7"/><path d="M12 8.8V6"/>',
hat:'<path d="M5.5 16.8a6.5 6.5 0 0 1 13 0"/><path d="M2.5 16.8h19"/><path d="M5.7 14.2h12.6"/>',
monitor:'<rect x="3" y="4.5" width="18" height="12" rx="1.5"/><path d="M12 16.5V20M8.5 20.5h7"/>',
doc:'<path d="M6 3.5h8L19 8.5V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z"/><path d="M13.5 3.5v5.5H19M8.5 13h7M8.5 16.5h7"/>',
ladder:'<path d="M7 3v18M17 3v18M7 8h10M7 13h10M7 18h10"/>',
broom:'<path d="M14.8 3.2 10.2 13"/><path d="M10.2 13 6.8 20.5M10.2 13l-.7 7.7M10.2 13l2.3 7.2M10.2 13l4.6 5.9"/><path d="M7.6 12.6h5"/>',
plug:'<path d="M9 3.5v5M15 3.5v5"/><path d="M6.5 8.5h11V12a5.5 5.5 0 0 1-11 0Z"/><path d="M12 17.5V21"/>',
plant:'<path d="M8 13.5h8l-1 7.5H9Z"/><path d="M12 13.5V9.6"/><path d="M12 9.6C12 6.6 10.1 4.9 7.1 4.9c0 3 1.8 4.7 4.9 4.7ZM12 8.6c.3-2.8 2-4.3 4.8-4.2-.2 2.8-1.9 4.3-4.8 4.2Z"/>',
window:'<rect x="5" y="3.5" width="14" height="17"/><path d="M12 3.5v17M5 12h14"/>',
toolbox:'<rect x="3.5" y="9" width="17" height="9.5" rx="1.5"/><path d="M9 9V7a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3.5 13.5h17"/>'
};
window.ic = function(name){
  const p = P[name] || P.search;
  return '<svg class="icn" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>';
};
/* mapování původních emoji z dat hry na kreslené ikony */
const EM = {
'🏠':'home','📌':'pin','🎭':'masks','🎒':'case','📓':'notebook','⭐':'star','🔎':'search','🔍':'search',
'🔒':'lock','🔓':'unlock','🗝️':'key','🔑':'key','⚙️':'gear','🌐':'globe','🎞️':'film','📽️':'projector',
'🧩':'puzzle','⚖️':'scales','🧭':'compass','🗂️':'archive','📱':'phone','📲':'share','🤝':'users','👥':'users',
'🕵️':'detective','🎬':'clapper','🎟️':'ticket','🎫':'ticket','🍿':'popcorn','⚠️':'warn','🆘':'sos','💡':'idea',
'⏳':'hourglass','👑':'crown','🗡️':'dagger','🛡️':'shield','📦':'box','📋':'list','💬':'chat','🔮':'eye',
'🤫':'secret','🚨':'bell','🏆':'trophy','💾':'save','⚡':'bolt','🎯':'target','💺':'seat','🪑':'chair',
'🖼️':'picture','🕯️':'candle','👣':'footprints','💐':'flowers','🧾':'receipt','🍷':'wine','🍸':'cocktail',
'🥂':'wine','🧊':'ice','🧣':'scarf','☎️':'telephone','🧯':'extinguisher','🚪':'door','🎤':'mic','🪞':'mirror',
'🗄️':'cabinet','🧥':'coat','🔦':'flashlight','👒':'hat','🖥️':'monitor','📄':'doc','🪜':'ladder','🧹':'broom',
'🔌':'plug','🪴':'plant','🪟':'window','🧰':'toolbox','🎞':'film','📽':'projector','✔':'check','✓':'check'
};
window.iconFor = function(e){
  if(!e) return 'search';
  const k = String(e).replace(/️/g,'').trim();
  for(const key in EM){ if(key.replace(/️/g,'')===k) return EM[key]; }
  return 'search';
};
/* posun pohledu na začátek obrazovky — #app je vlastní posuvná plocha */
window.goTop = function(){ const a=document.getElementById('app'); if(a) a.scrollTop=0; try{ window.scrollTo(0,0); }catch(e){} };
})();
