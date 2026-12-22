// Kabelkort Designer v3.0 – cad/preview
import { generateHolderMesh, validateHolder } from './geometry.js';
import { runtime } from '../storage/state.js';
import { $, num } from '../config.js';
import { buildPlateJobList, packPlates } from './packing.js';

export function renderCadAll() {
    const mesh = generateHolderMesh(runtime.state.cad), g = mesh.geom;
    $('cadSummary').textContent = `${g.solidBack?'Hel bakplate':'Åpen ramme'} | Utvendig: ${g.outerX.toFixed(1)} × ${g.outerY.toFixed(1)} × ${g.totalH.toFixed(1)} mm | Etikett: ${g.labelX.toFixed(1)} × ${g.labelY.toFixed(1)} mm | Borrelåsåpning: ${g.loopOpenW.toFixed(1)} mm (${g.loopCount} hemper, ${{ends:"topp/bunn",sides:"langsider",top:"topp",bottom:"bunn"}[g.loopPlacement]}) | Volum: ${(mesh.volumeMm3 / 1000).toFixed(2)} cm³ (~${mesh.weightG.toFixed(1)} g)`;
    const { errors, warnings } = validateHolder(mesh), valEl = $('cadValidation');
    const canExport = errors.length === 0;
    ['btnDownload3mf', 'btnShare3mf', 'btnShareZip', 'btnDownloadZip', 'btnDownloadStl'].forEach(id => { $(id).disabled = !canExport; });
    if (errors.length) { valEl.className = 'status err'; valEl.textContent = 'Feil (eksport blokkert):\n• ' + errors.join('\n• '); }
    else if (warnings.length) { valEl.className = 'status warn'; valEl.textContent = `OK manifold (${mesh.indices.length} trekanter, 0 kant-/hjørnefeil), men merk:\n• ` + warnings.join('\n• '); }
    else { valEl.className = 'status ok'; valEl.textContent = `OK: Manifold mesh (${mesh.indices.length} trekanter, 0 kant-/hjørnefeil), Z = 0.`; }

    const pack = packPlates(buildPlateJobList()), sel = $('plateSelect'); sel.innerHTML = '';
    const jobErrors=[...pack.errors]; if(pack.unplaced.length) jobErrors.push(pack.unplaced.length+' modeller får ikke plass.'); if(!pack.plates.length) jobErrors.push('Ingen modeller på byggeplaten.');
    ['btnDownload3mf','btnShare3mf','btnShareZip','btnDownloadZip'].forEach(id=>$(id).disabled=jobErrors.length>0);
    if(jobErrors.length){valEl.className='status err';valEl.textContent+='\nProduksjonsliste (eksport blokkert):\n'+jobErrors.join('\n');}
    pack.plates.forEach((_, idx) => { const opt = document.createElement('option'); opt.value = idx; opt.textContent = `Plate ${idx + 1} (${pack.plates[idx].length} stk)`; sel.appendChild(opt); });
    if (runtime.state.plate.selectedPlateIdx >= pack.plates.length) runtime.state.plate.selectedPlateIdx = 0;
    sel.value = runtime.state.plate.selectedPlateIdx;
    const curPlate = pack.plates[runtime.state.plate.selectedPlateIdx] || [];
    const pct = ((curPlate.reduce((s, p) => s + p.useW * p.useH, 0) / (runtime.state.plate.bedX * runtime.state.plate.bedY)) * 100).toFixed(1);
    $('plateStats').textContent = `Antall plater: ${pack.plates.length} | På valgt plate: ${curPlate.length} stk | Utnyttet areal: ${pct}%` + (pack.unplaced.length ? ` | Får ikke plass: ${pack.unplaced.length}` : '');

    const canvas = $('cadCanvas');
    if (runtime.cadViewMode === '2d') drawCad2D(canvas, mesh);
    else if (runtime.cadViewMode === '3d') drawCad3D(canvas, mesh);
    else drawPlate2D(canvas, curPlate);
  }

export function drawCad2D(canvas, mesh) {
    const ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height, g = mesh.geom;
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = runtime.state.theme === 'dark' ? '#141820' : '#ffffff'; ctx.fillRect(0, 0, W, H);
    // Upright label view: +X is up, +Y is right.
    const scale = Math.min((W * 0.47) / g.outerY, (H * 0.68) / g.outerX);
    const ox = (W*0.6-g.outerY*scale)/2, oy=(H-g.outerX*scale)/2;
    const rect=(x0,x1,y0,y1)=>[ox+y0*scale,oy+(g.outerX-x1)*scale,(y1-y0)*scale,(x1-x0)*scale];
    // Draw back/bottom material first, then the actual front rim.
    mesh.boxes.forEach(([x0,x1,y0,y1,za,zb]) => {
      if(za>=g.z2) return;
      ctx.fillStyle = '#bfdbfe'; ctx.strokeStyle = '#93c5fd'; ctx.lineWidth = 1;
      ctx.fillRect(...rect(x0,x1,y0,y1));
    });
    mesh.boxes.forEach(([x0,x1,y0,y1,za,zb]) => {
      if(zb<g.z3) return;
      ctx.fillStyle = '#2563eb'; ctx.strokeStyle = '#1d4ed8'; ctx.lineWidth = 1;
      ctx.fillRect(...rect(x0,x1,y0,y1));ctx.strokeRect(...rect(x0,x1,y0,y1));
    });
    const paperX=g.offsetX+g.frameW,paperY=g.offsetY+g.frameW+g.paperClear/2;
    ctx.save(); ctx.strokeStyle = '#059669'; ctx.setLineDash([5,4]); ctx.lineWidth=2;
    ctx.strokeRect(...rect(paperX,paperX+g.labelX,paperY,paperY+g.labelY)); ctx.restore();
    ctx.fillStyle = runtime.state.theme === 'dark' ? '#f3f4f6' : '#111827'; ctx.font = 'bold 14px sans-serif';
    ctx.fillText('Ovenfra (etikett stående)',20,24);
    const arrowX=ox+g.outerY*scale/2;
    ctx.fillStyle='#059669';ctx.font='12px sans-serif';
    ctx.fillText('↓ Papir inn fra toppen (+X)',Math.max(12,arrowX-75),oy-8);
    ctx.fillText(`Etikett: ${g.labelY.toFixed(1)} × ${g.labelX.toFixed(1)} mm`,20,H-14);
    const sx = W * 0.66, sw = W * 0.28, sy = H * 0.55, zScale = 28;
    ctx.fillStyle = runtime.state.theme === 'dark' ? '#f3f4f6' : '#111827'; ctx.font = 'bold 14px sans-serif'; ctx.fillText('Tverrsnitt (Z-lag)', sx, 26);
    ctx.fillStyle = '#3b82f6'; if(g.solidBack)ctx.fillRect(sx, sy, sw, -g.bottomH * zScale);else{ctx.fillRect(sx,sy,36,-g.bottomH*zScale);ctx.fillRect(sx+sw-36,sy,36,-g.bottomH*zScale);}
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(sx + 10, sy - g.bottomH * zScale, sw - 20, -g.slotH * zScale);
    ctx.fillStyle = '#1d4ed8'; ctx.fillRect(sx, sy - g.bottomH * zScale, 12, -g.slotH * zScale); ctx.fillRect(sx + sw - 12, sy - g.bottomH * zScale, 12, -g.slotH * zScale);
    ctx.fillStyle = '#2563eb'; ctx.fillRect(sx, sy - (g.bottomH + g.slotH) * zScale, 36, -g.topH * zScale); ctx.fillRect(sx + sw - 36, sy - (g.bottomH + g.slotH) * zScale, 36, -g.topH * zScale);
    ctx.fillStyle = runtime.state.theme === 'dark' ? '#e5e7eb' : '#1f2937'; ctx.font = '12px monospace';
    ctx.fillText(`Total: ${g.totalH.toFixed(1)} mm`, sx, sy + 24);
    ctx.fillText(`Bunn:  ${g.bottomH.toFixed(1)} mm`, sx, sy + 42);
    ctx.fillText(`Spor:  ${g.slotH.toFixed(1)} mm`, sx, sy + 60);
    ctx.fillText(`Leppe: ${g.topH.toFixed(1)} mm`, sx, sy + 78);
  }

export function drawCad3D(canvas, mesh) {
    const ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height, g = mesh.geom;
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = runtime.state.theme === 'dark' ? '#141820' : '#f8fafc'; ctx.fillRect(0, 0, W, H);
    const cx = g.outerX / 2, cy = g.outerY / 2, cz = g.totalH / 2;
    const cosY = Math.cos(runtime.cam.yaw), sinY = Math.sin(runtime.cam.yaw), cosP = Math.cos(runtime.cam.pitch), sinP = Math.sin(runtime.cam.pitch);
    const scale = Math.min(W, H) * 0.011 * runtime.cam.zoom * (55 / Math.max(g.outerX, g.outerY));
    const proj = p => {
      const x = p[0] - cx, y = p[1] - cy, z = p[2] - cz;
      const rx = x * cosY - y * sinY, ry = x * sinY + y * cosY;
      return [W / 2 + rx * scale, H / 2 - (ry * sinP + z * cosP) * scale, ry * cosP - z * sinP];
    };
    const faces = mesh.indices.map(idx => {
      const a = mesh.vertices[idx[0]], b = mesh.vertices[idx[1]], c = mesh.vertices[idx[2]];
      const pa = proj(a), pb = proj(b), pc = proj(c);
      const ux = b[0]-a[0], uy = b[1]-a[1], uz = b[2]-a[2], vx = c[0]-a[0], vy = c[1]-a[1], vz = c[2]-a[2];
      let nx = uy*vz - uz*vy, ny = uz*vx - ux*vz, nz = ux*vy - uy*vx;
      const len = Math.hypot(nx, ny, nz) || 1;
      const shade = Math.max(0.25, Math.min(1, 0.55 + (nx/len)*0.25 + (ny/len)*0.15 + (nz/len)*0.45));
      return { pa, pb, pc, d: (pa[2] + pb[2] + pc[2]) / 3, shade };
    }).sort((a, b) => b.d - a.d);
    faces.forEach(f => {
      ctx.fillStyle = `rgb(${Math.round(37*f.shade)},${Math.round(99*f.shade)},${Math.round(235*f.shade)})`;
      ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.moveTo(f.pa[0], f.pa[1]); ctx.lineTo(f.pb[0], f.pb[1]); ctx.lineTo(f.pc[0], f.pc[1]); ctx.closePath(); ctx.fill(); ctx.stroke();
    });
    ctx.fillStyle = runtime.state.theme === 'dark' ? '#9ca3af' : '#4b5563'; ctx.font = '12px sans-serif';
    ctx.fillText('Dra for å rotere • Klyp / ＋－ for zoom', 12, H - 12);
  }

export function drawPlate2D(canvas, placed) {
    const ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = runtime.state.theme === 'dark' ? '#141820' : '#f1f5f9'; ctx.fillRect(0, 0, W, H);
    const bedX = num(runtime.state.plate.bedX, 256), bedY = num(runtime.state.plate.bedY, 256);
    const scale = Math.min((W - 40) / bedX, (H - 40) / bedY), ox = (W - bedX * scale) / 2, oy = (H - bedY * scale) / 2;
    ctx.fillStyle = runtime.state.theme === 'dark' ? '#1f2937' : '#ffffff'; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2;
    ctx.fillRect(ox, oy, bedX * scale, bedY * scale); ctx.strokeRect(ox, oy, bedX * scale, bedY * scale);
    placed.forEach((p, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(37,99,235,0.28)' : 'rgba(16,185,129,0.28)';
      ctx.strokeStyle = idx % 2 === 0 ? '#2563eb' : '#059669'; ctx.lineWidth = 1.5;
      ctx.fillRect(ox + p.x * scale, oy + p.y * scale, p.useW * scale, p.useH * scale);
      ctx.strokeRect(ox + p.x * scale, oy + p.y * scale, p.useW * scale, p.useH * scale);
      ctx.fillStyle = runtime.state.theme === 'dark' ? '#f3f4f6' : '#111827'; ctx.font = '10px sans-serif';
      ctx.fillText(p.name.slice(0, 10), ox + p.x * scale + 3, oy + p.y * scale + 12);
    });
  }
