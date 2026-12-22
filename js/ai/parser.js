// Kabelkort Designer v3.0 – ai/parser
import { clamp, safeClone } from '../config.js';
import { resolveIcon } from '../icons/registry.js';
import { normalizeDesign } from '../storage/state.js';

export function parseLabelText(input,base){
    const txt=String(input||'').replace(/\r\n?/g,'\n').trim();
    if(!txt)throw Error('Lim inn en etikett først.');
    if(txt.length>50000)throw Error('Teksten er for lang (maks 50 000 tegn).');
    const block=txt.match(/\[KABELKORT\]([\s\S]*?)\[\/KABELKORT\]/i);
    const marked=!!block || /\[(?:\/)?KABELKORT\]/i.test(txt);
    const source=(block?block[1]:txt).split('\n').filter(l=>!/^\s*```/.test(l)&&!/^\s*\[\/?KABELKORT\]\s*$/i.test(l));
    const d=safeClone(base);d.lines=[];d.icon='none';d.previewBwRaster=false;
    const warnings=[];if(marked&&!block)warnings.push('Ufullstendig blokk: innholdet er tolket så langt som mulig.');
    let align='center';
    const sizes={OVERSKRIFT:[28,'800'],UNDERTITTEL:[22,'700'],STOR_FET:[30,'800'],FET:[22,'700'],NORMAL:[20,'600'],LITEN:[17,'600'],KONTAKT:[21,'700'],IKON_LINJE:[20,'600'],TEKST:[20,'400']};
    const add=(text,size=20,weight='400',font='sans',icon='none')=>{if(text.length>500)throw Error('En tekstlinje er over 500 tegn. Del den opp.');d.lines.push({type:'text',text,size,weight,font,align,icon,iconSize:28});};
    const iconFor=v=>{const k=resolveIcon(v);if(!k)warnings.push('Ukjent ikon: '+v);return k||'none';};
    for(let raw of source){
      const line=raw.trim();if(!line){if(!marked&&d.lines.length)d.lines.push({type:'spacer',height:8});continue;}
      const idx=line.indexOf(':');const key=(idx>=0?line.slice(0,idx):line).trim().toUpperCase();let value=idx>=0?line.slice(idx+1).trim():'';
      if(key==='IKON'){d.icon=iconFor(value);continue;}
      if(key==='RAMME'){if(['solid','dashed','double','none'].includes(value.toLowerCase()))d.borderStyle=value.toLowerCase();else warnings.push('Ukjent ramme: '+value);continue;}
      if(key==='JUSTEVENSTRE') {align='left';continue;}
      if(key==='JUSTering'.toUpperCase()){const a={venstre:'left',midt:'center',hoyre:'right','høyre':'right'}[value.toLowerCase()]||value.toLowerCase();if(['left','center','right'].includes(a))align=a;else warnings.push('Ukjent justering: '+value);continue;}
      if(key==='BREDDE_MM'){if(Number.isFinite(Number(value.replace(',','.'))))d.widthMm=clamp(value.replace(',','.'),15,100,d.widthMm);else warnings.push('Ugyldig bredde.');continue;}
      if(key==='SKILLELINJE'){d.lines.push({type:'divider',space:6,widthPct:85,thickness:2,style:'solid'});continue;}
      if(key==='OPPHOLD'){d.lines.push({type:'spacer',height:clamp(value,0,80,8)});continue;}
      const spec=key.match(/^TEKST\((\d+),\s*(400|600|700|800|NORMAL|FET),\s*(SANS|SERIF|MONO)\)$/);
      if(sizes[key]||spec){
        let icon='none';
        if(value.includes('|')){const p=value.indexOf('|');const candidate=value.slice(0,p).trim();const resolved=resolveIcon(candidate);if(resolved||['KONTAKT','IKON_LINJE'].includes(key)){icon=iconFor(candidate);value=value.slice(p+1).trim();if(icon==='none'&&!resolved)value=candidate+' | '+value;}}
        if(icon==='special4'||icon==='special3'||icon==='special2'){
          const lower=value.toLowerCase(),n=icon.slice(-1);
          if(/rund/.test(lower)&&/hann|male/.test(lower))icon='round_'+n+'_male';
          else if(/rund/.test(lower)&&/hunn|female/.test(lower))icon='round_'+n+'_female';
        }
        const [size,weight]=spec?[clamp(spec[1],8,64,20),({NORMAL:'400',FET:'700'}[spec[2]]||spec[2])]:sizes[key];
        add(value,size,weight,spec?spec[3].toLowerCase():'sans',icon);continue;
      }
      if(marked&&idx>=0)warnings.push('Ukjent instruksjon beholdt som tekst: '+key);
      add(line);
    }
    while(d.lines.at(-1)?.type==='spacer')d.lines.pop();
    if(!d.lines.length)throw Error('Ingen tekst eller linjer funnet.');
    if(d.lines.length>100)throw Error('Maks 100 linjer per etikett.');
    return {design:normalizeDesign(d),warnings};
  }
