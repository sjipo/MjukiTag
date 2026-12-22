import {validIconBits,iconResolution} from './bitmap.js';
// Kabelkort Designer v3.0 – icons/registry


export const ICONS = {
    none: { label: 'Ingen', d: '' },
    power: { label: 'Strøm', d: 'M13 2L3 14h7l-1 8 10-12h-7l1-8z' },
    plug: { label: 'Støpsel', d: 'M8 3v5M16 3v5M6 8h12v4a6 6 0 0 1-12 0V8zM12 18v4' },
    barrel: { label: 'Barrel', d: 'M4 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0M7 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M12 12h9' },
    ac: { label: 'AC ~', d: 'M3 12c2.5-6 5.5-6 9 0s6.5 6 9 0' },
    dc: { label: 'DC =', d: 'M3 9h18M3 15h4M10 15h4M17 15h4' },
    router: { label: 'Ruter', d: 'M5 13h14a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2zM7 13V8M17 13V8M7 16h.1M11 16h.1' },
    wifi: { label: 'Wi-Fi', d: 'M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19h.1' },
    lan: { label: 'LAN', d: 'M6 5h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM8 9h2M14 9h2M10 17v3h4v-3' },
    rj45: { label: 'RJ45', d: 'M6 4h12v10l-3 3v3H9v-3l-3-3V4zM9 7v4M12 7v4M15 7v4' },
    usb: { label: 'USB', d: 'M12 20V5M12 5l-3 3M12 5l3 3M12 14l-4-3V8M12 11l4-2v2' },
    usbc: { label: 'USB-C', d: 'M6 9h12a3 3 0 0 1 0 6H6a3 3 0 0 1 0-6zM7 12h10' },
    hdmi: { label: 'HDMI', d: 'M4 8h16v6l-3 3H7l-3-3V8zM8 12h8' },
    dp: { label: 'DisplayP', d: 'M4 7h13l3 3v7H4V7zM8 12h8' },
    rpi: { label: 'RPi', d: 'M6 6h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM7 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M14 10h3M14 14h3' },
    nas: { label: 'NAS', d: 'M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM4 10h16M4 16h16M8 7h.1M8 13h.1' },
    server: { label: 'Server', d: 'M4 3h16v5H4zM4 10h16v5H4zM4 17h16v4H4z' },
    tv: { label: 'TV', d: 'M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM8 21h8M12 17v4' },
    cast: { label: 'Cast', d: 'M2 16a5 5 0 0 1 5 5M2 12a9 9 0 0 1 9 9M2 8V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6' },
    audio: { label: 'Lyd', d: 'M11 5L6 9H3v6h3l5 4V5zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13' },
    mic: { label: 'Mikrofon', d: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v4M8 22h8' },
    battery: { label: 'Batteri', d: 'M5 7h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM21 10v4M7 10v4M11 10v4' },
    laptop: { label: 'Laptop', d: 'M6 5h12a2 2 0 0 1 2 2v9H4V7a2 2 0 0 1 2-2zM2 19h20' },
    pc: { label: 'Mini-PC', d: 'M5 8h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2zM7 12.5h.1M12 12.5h6' },
    disk: { label: 'Disk', d: 'M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M12 4v6' },
    phone: { label: 'Mobil', d: 'M9 2h6a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM12 18h.1' },
    printer: { label: 'Printer', d: 'M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v7H6z' },
    lamp: { label: 'Lys', d: 'M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.7.5 1 1.3 1 2.3h6c0-1 .3-1.8 1-2.3A7 7 0 0 0 12 2z' },
    camera: { label: 'Kamera', d: 'M4 7h4l2-2h4l2 2h4v12H4V7zM9 13a3 3 0 1 0 6 0a3 3 0 1 0-6 0' },
    warning: { label: 'Varsel', d: 'M12 3l10 18H2L12 3zM12 9v5M12 17h.1' }
  };

export const EXTRA_ICONS = {
    adapter:['Strømadapter','Strøm','M3 12H6V7H18V17H6V12M9 10h6M9 14h6M18 12h4'],
    charger:['Lader','Strøm','M7 6h10v12H7zM9 2v4M15 2v4M12 18v4M13 8l-3 5h3l-2 3'],
    controlbox:['Kontrollboks','Strøm','M4 5h16v14H4zM7 9h10M8 13h.1M12 13h.1M16 13h.1M12 19v3'],
    transformer:['Transformator','Strøm','M2 12h2q0-10 4 0q0-10 4 0M13 3v18M15 3v18M16 12q0-10 4 0h2'],
    hev_senk_bord:['Hev-/senkebord','Utstyr','M3 6h18M6 6v14M18 6v14M3 20h6M15 20h6M12 9v8M9 12l3-3 3 3M9 14l3 3 3-3'],
    desk:['Skrivebord','Utstyr','M2 6h20M5 6v15M19 6v15M5 11h14'],
    tool:['Verktøy','Utstyr','M4 19L15 8M13 4l4 4 4-4v6l-4 4L6 23l-3-3 9-11z'],
    washing:['Vaskemaskin','Utstyr','M4 2h16v20H4zM4 7h16M8 4h.1M13 4h3M8 14a4 4 0 1 0 8 0a4 4 0 1 0-8 0'],
    console:['Spillkonsoll','Utstyr','M5 8h14l3 10-4 2-4-5h-4l-4 5-4-2zM6 10v4M4 12h4M17 11h.1M19 13h.1'],
    printer3d:['3D-printer','Utstyr','M3 3h18v18H3zM3 7h18M10 7v5h4V7M12 12v3M6 18h12'],
    hdd_box:['Harddisk / mediespiller','Utstyr','M3 4h18v16H3zM8 11a4 4 0 1 0 8 0a4 4 0 1 0-8 0M12 11l6 5M17 17h.1'],
    cable:['Kabel','Kontakter','M3 4v5h4V4zM5 9v7q0 5 5 5h4q5 0 5-5v-2M17 9h4v5h-4z'],
    usb_a:['USB-A','Kontakter','M6 4h12v12H6zM9 7h2v3H9zM13 7h2v3h-2zM12 16v6'],
    usb_b:['USB-B','Kontakter','M7 4h10l2 3v9H5V7zM9 8h6v4H9zM12 16v6'],
    mini_usb:['Mini-USB','Kontakter','M5 7h14l-2 7H7zM8 10h8M12 14v8'],
    micro_usb:['Micro-USB','Kontakter','M4 9h16l-3 5H7zM7 11h10M12 14v8'],
    lightning:['Lightning','Kontakter','M8 4h8v11H8zM10 7v5M12 7v5M14 7v5M12 15v7'],
    vga:['VGA (15 pinner)','Kontakter','M5 6h14l-2 12H7zM2 9v6M22 9v6M8 9h8M8 12h8M9 15h6'],
    dvi:['DVI','Kontakter','M5 5h14v14H5zM2 9v6M22 9v6M8 8h5M8 11h5M8 14h5M16 8v7'],
    rs232:['RS-232 / DE9','Kontakter','M5 7h14l-2 10H7zM2 10v4M22 10v4M8 10h8M9 14h6'],
    db25:['DB25','Kontakter','M4 6h16l-2 12H6zM1 9v6M23 9v6M6 9h12M7 12h10M7 15h10'],
    ps2:['PS/2','Kontakter','M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M8 8h.1M12 7h.1M16 8h.1M8 14h.1M16 14h.1M12 15v3'],
    firewire:['FireWire','Kontakter','M5 7h14v6l-4 4H5zM8 10h8M8 14h6'],
    jack35:['Jack 3,5 mm','Lyd','M10 3l2-2 2 2v11h-4zM10 6h4M10 10h4M8 14h8v5H8zM12 19v3'],
    jack635:['Jack 6,35 mm','Lyd','M9 3l3-2 3 2v11H9zM9 7h6M9 10h6M6 14h12v6H6zM12 20v2'],
    rca:['RCA / phono','Lyd','M10 2h4v6h-4zM7 8h10v5H7zM6 13h12v6H6zM12 19v3'],
    xlr:['XLR','Lyd','M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M8 9h.1M16 9h.1M12 15h.1M12 19v2'],
    toslink:['Optisk Toslink','Lyd','M7 3h10l2 4v10H5V7zM9 7h6v6H9zM12 17v5'],
    speakon:['Speakon','Lyd','M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M10 5h4v5h-4zM8 14h8M12 14v4'],
    banana:['Bananplugg','Lyd','M10 2h4v12h-4zM8 4v8M16 4v8M6 14h12v5H6zM12 19v3'],
    spade:['Spade / gaffel','Lyd','M7 3v8l3 3h4l3-3V3M10 3v7h4V3M12 14v8'],
    iec_c7_rett:['IEC C7 rett / 8-tall','Strøm','M7 3a4 4 0 0 1 5 2 4 4 0 1 1 5 6H7a4 4 0 1 1 0-8zM8 7h.1M16 7h.1M6 11v7h12v-7M12 18v4'],
    iec_c7_vinklet:['IEC C7 vinklet','Strøm','M7 3a4 4 0 0 1 5 2 4 4 0 1 1 5 6H7a4 4 0 1 1 0-8zM8 7h.1M16 7h.1M6 11v7h12v-7M18 15h4'],
    iec_c5:['IEC C5 / kløver','Strøm','M5 7a4 4 0 0 1 7-3 4 4 0 0 1 7 3l2 7-9 6-9-6zM8 9h.1M16 9h.1M12 15h.1'],
    iec_c13:['IEC C13','Strøm','M5 4h14l2 6v10H3V10zM8 13v3M16 13v3M12 7v3'],
    iec_c19:['IEC C19','Strøm','M3 5h18v14H3zM6 12h4M14 12h4M10 8h4'],
    schuko:['Schuko','Strøm','M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M8 8v3M16 8v3M12 4v2M12 18v2'],
    special2:['Spesialkontakt 2-polet','Kontakter','M4 6h16v12H4zM8 10h.1M16 10h.1M12 6V2'],
    special3:['Firkantet spesialkontakt 3-polet','Kontakter','M3 6h18v12H3zM6 10h3v4H6zM11 10h3v4h-3zM16 10h3v4h-3zM12 6V2'],
    special4:['Firkantet spesialkontakt 4-polet','Kontakter','M4 5h16v14H4zM8 9h.1M16 9h.1M8 15h.1M16 15h.1M12 5V2'],
    rj11:['RJ11','Kontakter','M7 4h10v10l-2 3v3H9v-3l-2-3zM10 7v5M14 7v5'],
    coax:['Koaksial / antenne','Kontakter','M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0M12 12h.1'],
    bnc:['BNC','Kontakter','M6 5h12v14H6zM3 9h3M18 9h3M9 7h6v9H9zM12 19v3'],
    fconnector:['F-kontakt','Kontakter','M6 5h12v14H6zM6 8h12M6 11h12M6 14h12M12 2v3M12 19v3'],
    scart:['SCART','Kontakter','M3 6h14l4 4v8H3zM6 9h10M6 12h12M6 15h12'],
    fiber:['Fiber','Kontakter','M5 6h6v12H5zM13 6h6v12h-6zM8 6V3M16 6V3M8 18v3M16 18v3'],
    sata:['SATA','PC internt','M3 7h18v10H3zM6 10h12v4H6zM17 10v2h-4'],
    molex:['Molex','PC internt','M3 7h18v10H3zM6 12h.1M10 12h.1M14 12h.1M18 12h.1'],
    pcie:['PCIe strøm','PC internt','M3 6h18v12H3zM6 10h.1M10 10h.1M14 10h.1M18 10h.1M6 14h.1M10 14h.1M14 14h.1M18 14h.1'],
    atx:['ATX strøm','PC internt','M2 7h20v10H2zM5 10h14M5 14h14M12 7V4'],
    eps:['EPS strøm','PC internt','M3 5h18v14H3zM7 9h.1M12 9h.1M17 9h.1M7 15h.1M12 15h.1M17 15h.1'],
    jst:['JST','Kontakter','M5 5h14v14H5zM8 8h8v8H8zM10 10v4M14 10v4'],
    ethernet:['Ethernet-kabel','Kontakter','M3 8h6v8H3zM15 8h6v8h-6zM9 12h6'],
    fan:['Vifte','Utstyr','M3 3h18v18H3zM12 12c-9-9 6-10 0 0c9-9 10 6 0 0c9 9-6 10 0 0c-9 9-10-6 0 0']
  };

export function addBuiltinIcons(){
    // Original generic plant symbols; not a plant label layout.
    Object.assign(ICONS,{
      plant_leaf:{label:'Blad',category:'Planter',d:'M4 19C4 5 14 3 21 3C21 13 16 21 7 19M3 22L16 9'},
      plant_water:{label:'Vanning',category:'Planter',d:'M12 2C9 7 5 11 5 15a7 7 0 0 0 14 0C19 11 15 7 12 2'},
      plant_sun:{label:'Lys',category:'Planter',d:'M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0M12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2'},
      plant_pot:{label:'Plantepotte',category:'Planter',d:'M5 12h14l-2 9H7zM12 12V5M12 8C5 8 4 3 4 3C10 3 12 5 12 8M12 9C18 9 21 4 21 4C15 4 12 6 12 9'},
      plant_flower:{label:'Blomst',category:'Planter',d:'M12 10C7 3 1 10 8 13C1 18 10 22 12 15C16 22 23 17 16 13C23 8 16 3 12 10M12 15v7'}
    });
    for(const [key,[label,category,d]] of Object.entries(EXTRA_ICONS))ICONS[key]={label,category,d};
    // Generic shapes only; pin placement is schematic, not an electrical pinout.
    for(const n of [2,3,4,5,6,7,8]) for(const shape of ['round','square','mini_din']) for(const sex of ['male','female']){
      const ring=shape==='square'?'M3 3h18v18H3z':'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0';
      const pts=Array.from({length:n},(_,i)=>{const a=2*Math.PI*i/n-Math.PI/2+Math.PI/n;const x=12+5.4*Math.cos(a),y=12+5.4*Math.sin(a);return sex==='male'?'M'+x.toFixed(2)+' '+y.toFixed(2)+'h.1':'M'+(x-1.2).toFixed(2)+' '+y.toFixed(2)+'a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0-2.4 0';}).join('');
      const name=(shape==='round'?'Rund spesialkontakt':shape==='square'?'Firkantet spesialkontakt':'Mini-DIN (symbol)')+' '+n+'-pins '+(sex==='male'?'hann':'hunn');
      ICONS[shape+'_'+n+'_'+sex]={label:name,category:'Kontakter',d:ring+(shape==='mini_din'?'M10 20v-3h4v3':'')+pts};
    }
    for(const n of [3,4,5,6,7,8]){
      const points=Array.from({length:n},(_,i)=>{const a=Math.PI*(0.15+1.7*i/(n-1));return 'M'+(12+5*Math.cos(a)).toFixed(2)+' '+(12-5*Math.sin(a)).toFixed(2)+'h.1';}).join('');
      ICONS['din'+n]={label:'DIN '+n+'-pins (symbol)',category:'Kontakter',d:'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M10 20v-3h4v3'+points};
    }
  }

export const ICON_ALIASES={chromecast:'cast',speaker:'audio',bolt:'power',minipc:'pc',hdd:'disk',ethernet:'rj45',switch:'lan',led:'lamp',cam:'camera',usb_c:'usbc',displayport:'dp',hev_senk:'hev_senk_bord',hevesenkebord:'hev_senk_bord',iec_c7:'iec_c7_rett',c7:'iec_c7_rett',c7_vinklet:'iec_c7_vinklet',din3_spesial:'special3',midi:'din5',power_supply:'adapter',stroemforsyning:'adapter'};

export function resolveIcon(value){
    const raw=String(value||'none').trim().toLowerCase();
    const key=raw.replace(/[- /]+/g,'_').replace(/ø/g,'o').replace(/å/g,'a').replace(/æ/g,'ae');
    if(Object.hasOwn(ICONS,key))return key;
    if(Object.hasOwn(ICON_ALIASES,key))return ICON_ALIASES[key];
    return Object.keys(ICONS).find(k=>ICONS[k].label.toLowerCase()===raw||(ICONS[k].aliases||[]).some(a=>a.toLowerCase()===raw))||null;
  }

export function loadCustomRegistry(raw){
    for(const k of Object.keys(ICONS))if(k.startsWith('custom_'))delete ICONS[k];
    if(!raw||typeof raw!=='object')return;
    for(const [key,ic] of Object.entries(raw).slice(0,150)){
      if(!/^custom_[a-z0-9_]{1,80}$/.test(key)||!validIconBits(ic))continue;
      ICONS[key]={label:String(ic.label||key).slice(0,80),category:String(ic.category||'Egne').slice(0,80),bits:ic.bits,resolution:iconResolution(ic),aliases:Array.isArray(ic.aliases)?ic.aliases.map(x=>String(x).slice(0,80)).slice(0,10):[]};
    }
  }

export function exportCustomRegistry(){return Object.fromEntries(Object.entries(ICONS).filter(([k])=>k.startsWith('custom_')));}

export function fillIconSelect(select,selected){
    select.replaceChildren();
    for(const [key,ic] of Object.entries(ICONS))select.add(new Option(ic.label,key));
    select.value=resolveIcon(selected)||'none';
  }
