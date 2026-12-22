// Kabelkort Designer v3.0 – cad/packing
import { runtime } from '../storage/state.js';
import { num, safeClone } from '../config.js';
import { designWidth, measureLabel } from '../design/layout.js';
import { generateHolderMesh, validateHolder } from './geometry.js';

export function buildPlateJobList() {
    const mode = runtime.state.plate.mode, items = [];
    if (mode === 'single') items.push({ name: 'Kabelkort', cad: safeClone(runtime.state.cad), qty: 1 });
    else if (mode === 'multi_same') items.push({ name: 'Kabelkort', cad: safeClone(runtime.state.cad), qty: Math.max(1, num(runtime.state.plate.qty, 1)) });
    else {
      runtime.state.templates.forEach(t => {
        if (t.prod3mf && num(t.prodQtyHolder, 0) > 0) {
          const widthPx = designWidth(t.design);
          const m = measureLabel(t.design, widthPx,t.cad||runtime.state.cad);
          const c = t.cad ? safeClone(t.cad) : safeClone(runtime.state.cad);
          if (!t.cad) { c.labelX = Number(m.heightMm.toFixed(1)); c.labelY = Number(m.widthMm.toFixed(1)); }
          items.push({ name: t.name, cad: c, qty: num(t.prodQtyHolder, 1) });
        }
      });
    }
    return items;
  }

export function packPlates(jobItems) {
    const bedX = num(runtime.state.plate.bedX, 256), bedY = num(runtime.state.plate.bedY, 256);
    const gap = Math.max(0, num(runtime.state.plate.gap, 5)), margin = Math.max(0, num(runtime.state.plate.margin, 5)), brim = Math.max(0, num(runtime.state.plate.brim, 0));
    const effGap = gap + brim * 2, usableX = bedX - margin * 2 - brim * 2, usableY = bedY - margin * 2 - brim * 2;
    const instances = [], errors=[];
    jobItems.forEach((it, meshIdx) => {
      const mesh = generateHolderMesh(it.cad);
      const check=validateHolder(mesh); if(check.errors.length){errors.push(it.name+": "+check.errors.join(" "));return;}
      for (let k = 0; k < Math.min(200,Math.max(0,Math.round(it.qty))); k++) instances.push({ meshIdx, name: it.name, w: mesh.geom.outerX, h: mesh.geom.outerY, mesh });
    });
    instances.sort((a, b) => (b.w * b.h) - (a.w * a.h));
    const plates = [], unplaced = [], remaining = instances.slice();
    while (remaining.length > 0 && plates.length < 25) {
      const placed = []; let curX = 0, curY = 0, rowH = 0;
      for (let i = 0; i < remaining.length;) {
        const inst = remaining[i]; let useW = inst.w, useH = inst.h, rot = 0;
        if (curX > 0 && curX + useW > usableX && curX + useH <= usableX && curY + useW <= usableY) { useW = inst.h; useH = inst.w; rot = 90; }
        if (useW > usableX || useH > usableY) {
          if (inst.h <= usableX && inst.w <= usableY) { useW = inst.h; useH = inst.w; rot = 90; }
          else { unplaced.push(inst); remaining.splice(i, 1); continue; }
        }
        if (curX > 0 && curX + useW > usableX) { curX = 0; curY += rowH + effGap; rowH = 0; }
        if (curY + useH <= usableY) { placed.push({ ...inst, x: curX, y: curY, useW, useH, rot }); curX += useW + effGap; rowH = Math.max(rowH, useH); remaining.splice(i, 1); }
        else i++;
      }
      if (!placed.length) { break; }
      let maxX = 0, maxY = 0;
      placed.forEach(p => { maxX = Math.max(maxX, p.x + p.useW); maxY = Math.max(maxY, p.y + p.useH); });
      const ox = (bedX - maxX) / 2, oy = (bedY - maxY) / 2;
      placed.forEach(p => { p.x += ox; p.y += oy; });
      plates.push(placed);
    }
    if(remaining.length && plates.length>=25)errors.push('Grensen på 25 byggeplater er nådd. Reduser antall modeller eller del opp jobben.');
    unplaced.push(...remaining);
    return { plates, unplaced, errors };
  }
