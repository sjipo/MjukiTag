// Kabelkort Designer v3.0 – printer/bluetooth
import { $, clamp, num } from '../config.js';
import { runtime } from '../storage/state.js';
import { BLE_CHARS_KNOWN, BLE_SERVICES, catPacket, crc8Cat } from './cat.js';
import { showStatus } from '../ui.js';

export function printerWidth() { return Math.round(clamp(runtime.state.printer.widthPx,192,576,384)/8)*8; }

export const logBt = msg => { const el = $('btLog'); if (el) el.textContent = `[${new Date().toLocaleTimeString()}] ${msg}\n` + el.textContent.slice(0, 2200); };

export const setBtStatus = (msg, cls = '') => { $('btStatus').textContent = msg; $('btStatus').className = 'status' + (cls ? ' ' + cls : ''); };

// X6h protocol: AE30/AE01/AE02, raw 384-dot rows.
// References: https://parzivail.github.io/ble-thermal-printer/
// https://github.com/cicloid/printable/blob/main/docs/PROTOCOL.md (§11).
const WRITE_TIMEOUT = 6000, CONNECT_TIMEOUT = 12000;
const RX_UUID = '0000ae02-0000-1000-8000-00805f9b34fb';
let notifyChar = null, paused = false, rx = [], hideTimer;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const x6 = () => /^0000ae01-/.test(runtime.btWriteChar?.uuid || '');
function bounded(promise, label, ms, abortable = false) {
    return new Promise((resolve, reject) => {
      const finish = (fn, value) => { clearTimeout(timer); clearInterval(poll); fn(value); };
      const timer = setTimeout(() => finish(reject, new Error(label + ': tidsavbrudd')), ms);
      const poll = abortable ? setInterval(() => {
        if (runtime.btAbort) finish(reject, new Error('Utskrift stoppet av bruker.'));
        else if (!runtime.btDevice?.gatt?.connected) finish(reject, new Error('Skriveren ble frakoblet.'));
      }, 75) : null;
      Promise.resolve(promise).then(v => finish(resolve, v), e => finish(reject, e));
    });
}
function clearLink() {
    notifyChar?.removeEventListener('characteristicvaluechanged', onNotify);
    notifyChar = null; paused = false; rx = [];
    runtime.btWriteChar = null; runtime.btServer = null;
}
function disconnect() {
    clearLink();
    if (runtime.btDevice?.gatt?.connected) runtime.btDevice.gatt.disconnect();
}
function onNotify(event) {
    const v = event.target.value;
    rx.push(...new Uint8Array(v.buffer, v.byteOffset, v.byteLength));
    while(rx.length >= 2) {
      if(rx[0]!==0x51 || rx[1]!==0x78) { rx.shift(); continue; }
      if(rx.length<6) break;
      const len=rx[4]+256*rx[5];
      if(len>4096) { rx.shift(); continue; }
      if(rx.length<len+8) break;
      const frame=rx.splice(0,len+8), payload=frame.slice(6,6+len);
      if(frame.at(-1)!==255 || crc8Cat(payload)!==frame[6+len]) continue;
      if(frame[2]===0xAE && frame[3]===1 && len===1) {
        if(payload[0]===16 && !paused) { paused=true; logBt('Skriverbuffer full – venter.'); }
        if(payload[0]===0 && paused) { paused=false; logBt('Skriverbuffer klar.'); }
      }
    }
}
async function waitReady() {
    const start=Date.now();
    while(paused) {
      if(runtime.btAbort) throw new Error('Utskrift stoppet av bruker.');
      if(!runtime.btDevice?.gatt?.connected) throw new Error('Skriveren ble frakoblet.');
      if(Date.now()-start>12000) throw new Error('Skriverbuffer full – ingen klarsignal innen 12 s.');
      await sleep(50);
    }
}
// Search by advertised services, not by model/device name. Each filter is OR-ed.
const DISCOVERY_SERVICES = [...BLE_SERVICES, '0000ae00-0000-1000-8000-00805f9b34fb'];
export function printerDiscoveryOptions(allDevices = false) {
    const optionalServices = [...DISCOVERY_SERVICES];
    return allDevices ? {acceptAllDevices:true, optionalServices} : {filters:DISCOVERY_SERVICES.map(uuid=>({services:[uuid]})), optionalServices};
}
export async function btConnect(allDevices = false) {
    if (!navigator.bluetooth) { setBtStatus('Web Bluetooth er ikke tilgjengelig (bruk Google Chrome).', 'err'); return false; }
    if(runtime.btConnecting) return false;
    if(runtime.btWriteChar && runtime.btDevice?.gatt?.connected) return true;
    runtime.btConnecting=true; clearLink();
    try {
      setBtStatus(allDevices ? 'Søker etter alle Bluetooth-enheter ...' : 'Søker etter etikettskrivere ...');
      runtime.btDevice = await navigator.bluetooth.requestDevice(printerDiscoveryOptions(allDevices));
      const device=runtime.btDevice;
      device.addEventListener('gattserverdisconnected', () => {
        if(runtime.btDevice!==device || device.gatt.connected || !runtime.btWriteChar) return;
        clearLink(); setBtStatus('Frakoblet', 'warn'); logBt('Frakoblet.');
      }, {once:true});
      runtime.btServer = await bounded(device.gatt.connect(), 'GATT-tilkobling', CONNECT_TIMEOUT);
      let chosenSvc = null, chosenChars = [];
      for (const service of await bounded(runtime.btServer.getPrimaryServices(), 'BLE-tjenester', CONNECT_TIMEOUT)) {
        const chars=await bounded(service.getCharacteristics(), 'BLE-karakteristikker', CONNECT_TIMEOUT);
        const c=chars.find(c => BLE_CHARS_KNOWN.includes(c.uuid.toLowerCase()) && (c.properties.writeWithoutResponse || c.properties.write));
        if(c) {runtime.btWriteChar=c; chosenSvc=service.uuid; chosenChars=chars; break;}
      }
      if (!runtime.btWriteChar) throw new Error('Fant ingen kjent skriver-karakteristikk (ae01 / ff02 / fec7).');
      logBt(`Tilkoblet: ${device.name || 'ukjent'} | Svc: ${chosenSvc} | Char: ${runtime.btWriteChar.uuid}`);
      if(x6()) {
        notifyChar=chosenChars.find(c=>c.uuid.toLowerCase()===RX_UUID && (c.properties.notify || c.properties.indicate));
        if(!notifyChar) throw new Error('AE02 mangler – kan ikke motta bufferstatus fra X6h.');
        notifyChar.addEventListener('characteristicvaluechanged',onNotify);
        await bounded(notifyChar.startNotifications(),'Starter AE02-varsler',WRITE_TIMEOUT);
        logBt('AE02-varsler aktivert. X6h-profil: hele pakker, 384 piksler.');
      }
      logBt('Skrivemodus: '+(runtime.btWriteChar.properties.writeWithoutResponse?'uten svar':'med svar'));
      setBtStatus(`Tilkoblet: ${device.name || 'CLK017'}`, 'ok');
      return true;
    } catch (e) {
      disconnect();
      const hint = allDevices ? ' Kontroller at du valgte riktig etikettskriver.' : ' Prøv «Vis alle enheter» i Skriver-fanen hvis skriveren ikke vises.';
      setBtStatus((e.name==='NotFoundError' ? 'Ingen skriver valgt.' : 'Bluetooth-feil: ' + e.message) + hint, e.name==='NotFoundError' ? 'warn' : 'err');
      logBt('Feil: ' + e.message); return false;
    }
    finally {runtime.btConnecting=false;}
}
export async function btWrite(bytes) {
    const c=runtime.btWriteChar;
    if (!c) throw new Error('Ikke tilkoblet skriver.');
    const chunkSize = x6() ? bytes.length : Math.min(180, Math.max(20, Math.round(num(runtime.state.printer.chunkSize, 20))));
    const delay = Math.max(x6()?15:4, num(runtime.state.printer.delayMs, 18));
    const cmd='0x'+bytes[2].toString(16).toUpperCase();
    for (let i = 0; i < bytes.length; i += chunkSize) {
      if (runtime.btAbort) throw new Error('Utskrift stoppet av bruker.');
      await waitReady();
      if(runtime.btAbort)throw new Error('Utskrift stoppet av bruker.');
      const chunk = bytes.slice(i, i + chunkSize);
      if(c!==runtime.btWriteChar || !runtime.btDevice?.gatt?.connected) throw new Error('Skriveren ble frakoblet.');
      try {
        const write=c.properties.writeWithoutResponse ? c.writeValueWithoutResponse(chunk) : c.properties.write ? c.writeValueWithResponse(chunk) : Promise.reject(new Error('Karakteristikken er ikke skrivbar.'));
        await bounded(write, 'BLE '+cmd, WRITE_TIMEOUT, true);
      } catch(e) { throw new Error(cmd+' – '+e.message); }
      await sleep(delay);
    }
}
export function setProgress(pct) {
    [$('progWrap'), $('progWrapQuick')].forEach(w => { if (w) w.style.display = pct >= 0 ? 'block' : 'none'; });
    [$('progBar'), $('progBarQuick')].forEach(b => { if (b) b.style.width = `${Math.max(0, Math.min(100, pct))}%`; });
  }

export async function printCanvas(canvas, copies = 1) {
    if (runtime.btBusy) return false; copies=Math.round(clamp(copies,1,50,1)); runtime.btBusy = true; runtime.btAbort = false; clearTimeout(hideTimer);
    try {
      if (canvas.width>printerWidth()) throw new Error('Etiketten er bredere enn skrivehodet.');
      if ((!runtime.btWriteChar || !runtime.btDevice?.gatt?.connected) && !(await btConnect())) throw new Error($('btStatus').textContent);
      if(x6() && printerWidth()!==384) throw new Error('X6h krever skrivehodebredde 384 px. Endre i Skriver.');
      setProgress(0);
      const w = canvas.width, h = canvas.height, head = printerWidth(), bytesPerRow = head / 8, offset=Math.floor((head-w)/2);
      if(w>head) throw new Error('Etiketten er bredere enn skrivehodet.');
      const imgData = canvas.getContext('2d').getImageData(0, 0, w, h).data;
      const thr = num(runtime.state.printer.threshold, 140), lsb = x6() || !!runtime.state.printer.lsbFirst;
      const energy = Math.min(65535, Math.max(0, num(runtime.state.printer.energy, 35000)));
      for (let copy = 0; copy < copies; copy++) {
        if (runtime.btAbort) throw new Error('Utskrift stoppet.');
        showStatus('quickStatus', `Skriver ut ${copy + 1} / ${copies}...`); setBtStatus(`Klargjør utskrift ${copy+1}/${copies} ...`);
        logBt(`Utskrift ${copy+1}/${copies}: ${w} × ${h} px, energi ${energy}.`);
        if(x6()) { logBt('Setter hastighet (BD).'); await btWrite(catPacket(0xBD, Uint8Array.of(16))); }
        logBt('Setter energi (AF).');
        await btWrite(catPacket(0xAF, new Uint8Array([energy & 0xFF, (energy >> 8) & 0xFF])));
        if(x6()) { logBt('Aktiverer energi (BE).'); await btWrite(catPacket(0xBE, Uint8Array.of(1))); }
        if (num(runtime.state.printer.feedBefore, 0) > 0) await btWrite(catPacket(0xA1, new Uint8Array([num(runtime.state.printer.feedBefore, 0) & 0xFF, (num(runtime.state.printer.feedBefore,0)>>8)&0xFF])));
        if(x6()) { logBt('Sender hvit startlinje (A2).'); await btWrite(catPacket(0xA2, new Uint8Array(bytesPerRow))); }
        logBt('Sender raster (A2).');setBtStatus('Sender raster til skriver ...');
        for (let y = 0; y < h; y++) {
          if (runtime.btAbort) throw new Error('Utskrift stoppet.');
          const row = new Uint8Array(bytesPerRow);
          for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            if ((imgData[i]*0.299 + imgData[i+1]*0.587 + imgData[i+2]*0.114) < thr) row[(x+offset) >> 3] |= (1 << (lsb ? ((x+offset) % 8) : (7 - ((x+offset) % 8))));
          }
          await btWrite(catPacket(0xA2, row));
          if (y===0 || (y+1)%100===0 || y===h-1) logBt(`Raster: ${y+1}/${h} linjer sendt.`);
          if (y % 8 === 0 || y===h-1) setProgress(((copy + (y+1) / h) / copies) * 100);
        }
        const feed = (copy < copies - 1) ? num(runtime.state.printer.feedBetween, 40) : num(runtime.state.printer.feedAfter, 60);
        if (feed > 0) { logBt('Mater papir (A1).'); await btWrite(catPacket(0xA1, new Uint8Array([feed & 0xFF, (feed >> 8) & 0xFF]))); }
        if(x6()) {
          logBt('Venter på utskriftsbuffer (5 s).');
          for(let i=0;i<50;i++){if(runtime.btAbort) throw new Error('Utskrift stoppet av bruker.'); if(!runtime.btDevice?.gatt?.connected) throw new Error('Skriveren ble frakoblet.'); await sleep(100);}
          await waitReady();
        }
      }
      if(runtime.btAbort) throw new Error('Utskrift stoppet.');
      setProgress(100); showStatus('quickStatus', 'Data sendt til skriver.', 'ok'); setBtStatus('Data sendt til skriver.', 'ok');
      return true;
    } catch (e) { disconnect(); showStatus('quickStatus', 'Feil: ' + e.message, 'err'); setBtStatus('Feil: ' + e.message, 'err'); logBt(e.message); return false; }
    finally { runtime.btBusy = false; hideTimer=setTimeout(() => setProgress(-1), 1500); }
  }
