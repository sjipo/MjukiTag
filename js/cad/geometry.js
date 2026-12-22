// Kabelkort Designer v3.0 – cad/geometry
import { num } from '../config.js';
import { runtime } from '../storage/state.js';

export function computeHolderGeom(cad) {
    const labelX = Math.max(1, num(cad.labelX, 30.5));
    const labelY = Math.max(1, num(cad.labelY, 48.0));
    const paperClear = Math.max(0, num(cad.paperClear, 0.6));
    const frameW = Math.max(1.2, num(cad.frameW, 2.5));
    const lipW = Math.max(0.8, num(cad.lipW, 1.8));
    const bottomH = Math.max(0.4, num(cad.bottomH, 0.8));
    const slotH = Math.max(0.2, num(cad.slotH, 0.4));
    const topH = Math.max(0.2, num(cad.topH, 0.6));
    const totalH = bottomH + slotH + topH;
    const solidBack = cad.solidBack !== false;
    const velcroW = Math.max(1, num(cad.velcroW, 9.0));
    const velcroClear = Math.max(0, num(cad.velcroClear, 1.5));
    const loopOpenW = velcroW + velcroClear;
    const loopWall = Math.max(1.2, num(cad.loopWall, 2.0));
    const loopDepth = Math.max(2.0, num(cad.loopDepth, 4.0));
    const loopCount = Math.min(4, Math.max(0, Math.round(num(cad.loopCount, 2))));

    const slotInnerY = labelY + paperClear;
    const slotInnerX = labelX + paperClear * 0.5;
    const bodyX = slotInnerX + frameW;
    const frameOuterY = slotInnerY + frameW * 2;
    // +X is the top/insertion edge of the upright label. Y is its width.
    const loopPlacement = ['ends','sides','top','bottom'].includes(cad.loopPlacement) ? cad.loopPlacement : 'ends';
    const onSides = loopPlacement === 'sides';
    const loopsNeg = loopPlacement === 'top' ? 0 : loopPlacement === 'bottom' ? loopCount : onSides ? Math.ceil(loopCount/2) : Math.floor(loopCount/2);
    const loopsPos = loopCount - loopsNeg;
    const earW = loopOpenW + loopWall * 2;
    const sideSpan = onSides ? bodyX - frameW : frameOuterY;
    const loopFits = Math.max(loopsNeg,loopsPos) * earW <= sideSpan + 0.00001;
    const offsetX = !onSides && loopsNeg ? loopDepth : 0;
    const offsetY = onSides && loopsNeg ? loopDepth : 0;
    return {
      labelX, labelY, paperClear, frameW, lipW, bottomH, slotH, topH, totalH, solidBack,
      velcroW, velcroClear, loopOpenW, loopWall, loopDepth, loopCount, loopPlacement, onSides,
      loopsNeg, loopsPos, earW, sideSpan, loopFits,
      slotInnerX, slotInnerY, bodyX, frameOuterY, offsetX, offsetY,
      outerX: bodyX + offsetX + (!onSides && loopsPos ? loopDepth : 0),
      outerY: frameOuterY + offsetY + (onSides && loopsPos ? loopDepth : 0),
      z0: 0, z1: bottomH, z2: bottomH + slotH, z3: totalH
    };
  }

export function uniqSorted(arr) {
    const r = arr.map(v => Number(v.toFixed(4))).sort((a, b) => a - b);
    const out = [];
    for (const v of r) if (!out.length || Math.abs(v - out[out.length - 1]) > 0.0005) out.push(v);
    return out;
  }

export function generateHolderMesh(cad) {
    const g = computeHolderGeom(cad);
    const { frameW, lipW, slotInnerY, bodyX, frameOuterY, z0, z1, z2, z3, loopsNeg, loopsPos, earW, loopWall, loopDepth, offsetX, offsetY } = g;
    const yA = frameW, yB = frameW + lipW, yC = frameW + slotInnerY - lipW, yD = frameW + slotInnerY;

    const boxes = [
      [0, frameW, 0, frameOuterY, z0, z3],
      [frameW, bodyX, 0, yA, z0, z3],
      [frameW, bodyX, yD, frameOuterY, z0, z3],
      [frameW, bodyX, yA, yB, z0, z1],
      [frameW, bodyX, yC, yD, z0, z1],
      [frameW, frameW + lipW, yB, yC, z0, z1],
      [frameW, bodyX, yA, yB, z2, z3],
      [frameW, bodyX, yC, yD, z2, z3]
    ];

    // Support the entire label within the existing Z=0..bottomH layer.
    if(g.solidBack) boxes.push([frameW,bodyX,yA,yD,z0,z1]);
    // Continuous front rim, including the insertion edge. The +X rim only
    // occupies bottom and top layers; the full-width paper slit remains at z1..z2.
    boxes.push([frameW,frameW+lipW,yA,yD,z2,z3]);
    boxes.push([bodyX-lipW,bodyX,yA,yD,z0,z1]);
    boxes.push([bodyX-lipW,bodyX,yA,yD,z2,z3]);
    const overlap = Math.min(frameW, loopWall, lipW, 1.5);
    const addLoops = (count, isPos) => {
      if (!count || !g.loopFits) return;
      const step = g.sideSpan / count;
      const start = g.onSides ? frameW : 0;
      // Keep the top ear below the insertion plane. All other ears use full Z.
      const height = !g.onSides && isPos ? z1 : z3;
      const edge = isPos ? (g.onSides ? frameOuterY : bodyX) : 0;
      const a = isPos ? edge-overlap : -loopDepth;
      const b = isPos ? edge+loopDepth : overlap;
      const barA = isPos ? edge+loopDepth-loopWall : -loopDepth;
      const barB = isPos ? edge+loopDepth : -loopDepth+loopWall;
      const add = (s0,s1,t0,t1) => boxes.push(g.onSides
        ? [s0,s1,t0,t1,z0,height] : [t0,t1,s0,s1,z0,height]);
      for(let i=0;i<count;i++){
        const center = start+step*(i+0.5);
        const lo=center-earW/2, hi=center+earW/2;
        add(lo,lo+loopWall,a,b);
        add(hi-loopWall,hi,a,b);
        add(lo+loopWall,hi-loopWall,barA,barB);
      }
    };
    if(loopDepth>loopWall){addLoops(loopsNeg,false);addLoops(loopsPos,true);}
    const shifted = boxes.map(([x0,x1,y0,y1,za,zb]) => [x0+offsetX,x1+offsetX,y0+offsetY,y1+offsetY,za,zb]);
    const xs = uniqSorted(shifted.flatMap(b => [b[0], b[1]]));
    const ys = uniqSorted(shifted.flatMap(b => [b[2], b[3]]));
    const zs = uniqSorted(shifted.flatMap(b => [b[4], b[5]]));
    const nx = xs.length - 1, ny = ys.length - 1, nz = zs.length - 1;

    const solid = new Uint8Array(nx * ny * nz);
    const idx3 = (i, j, k) => (k * ny + j) * nx + i;
    for (let k = 0; k < nz; k++) {
      const cz = (zs[k] + zs[k + 1]) / 2;
      for (let j = 0; j < ny; j++) {
        const cy = (ys[j] + ys[j + 1]) / 2;
        for (let i = 0; i < nx; i++) {
          const cx = (xs[i] + xs[i + 1]) / 2;
          for (let b = 0; b < shifted.length; b++) {
            const bx = shifted[b];
            if (cx >= bx[0] && cx <= bx[1] && cy >= bx[2] && cy <= bx[3] && cz >= bx[4] && cz <= bx[5]) { solid[idx3(i, j, k)] = 1; break; }
          }
        }
      }
    }

    const isSolid = (i, j, k) => (i >= 0 && i < nx && j >= 0 && j < ny && k >= 0 && k < nz) ? solid[idx3(i, j, k)] === 1 : false;
    const vMap = new Map(), vertices = [], indices = [];
    const getV = (x, y, z) => {
      const k = `${x},${y},${z}`;
      if (!vMap.has(k)) { vMap.set(k, vertices.length); vertices.push([x, y, z]); }
      return vMap.get(k);
    };
    const emitQuad = (p0, p1, p2, p3) => {
      const i0 = getV(...p0), i1 = getV(...p1), i2 = getV(...p2), i3 = getV(...p3);
      indices.push([i0, i1, i2], [i0, i2, i3]);
    };

    let volumeMm3 = 0;
    for (let k = 0; k < nz; k++) {
      const zA = zs[k], zB = zs[k + 1], dz = zB - zA;
      for (let j = 0; j < ny; j++) {
        const yA = ys[j], yB = ys[j + 1], dy = yB - yA;
        for (let i = 0; i < nx; i++) {
          if (!isSolid(i, j, k)) continue;
          const xA = xs[i], xB = xs[i + 1];
          volumeMm3 += (xB - xA) * dy * dz;
          if (!isSolid(i - 1, j, k)) emitQuad([xA,yA,zA],[xA,yA,zB],[xA,yB,zB],[xA,yB,zA]);
          if (!isSolid(i + 1, j, k)) emitQuad([xB,yA,zA],[xB,yB,zA],[xB,yB,zB],[xB,yA,zB]);
          if (!isSolid(i, j - 1, k)) emitQuad([xA,yA,zA],[xB,yA,zA],[xB,yA,zB],[xA,yA,zB]);
          if (!isSolid(i, j + 1, k)) emitQuad([xA,yB,zA],[xA,yB,zB],[xB,yB,zB],[xB,yB,zA]);
          if (!isSolid(i, j, k - 1)) emitQuad([xA,yA,zA],[xA,yB,zA],[xB,yB,zA],[xB,yA,zA]);
          if (!isSolid(i, j, k + 1)) emitQuad([xA,yA,zB],[xB,yA,zB],[xB,yB,zB],[xA,yB,zB]);
        }
      }
    }

    const edgeCount = new Map(), edgeDirection=new Map(); let signedVolume=0;
    const vertTris = Array.from({ length: vertices.length }, () => []);
    let degenerate = 0;
    indices.forEach((tri, tIdx) => {
      const [a, b, c] = tri;
      const A=vertices[a], B=vertices[b], C=vertices[c];
      const u=B.map((v,i)=>v-A[i]), v=C.map((v,i)=>v-A[i]);
      const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      if (Math.hypot(...cross)<1e-10) degenerate++;
      signedVolume+=(A[0]*(B[1]*C[2]-B[2]*C[1])+A[1]*(B[2]*C[0]-B[0]*C[2])+A[2]*(B[0]*C[1]-B[1]*C[0]))/6;
      vertTris[a].push(tIdx); vertTris[b].push(tIdx); vertTris[c].push(tIdx);
      [[a, b], [b, c], [c, a]].forEach(([u, v]) => {
        const key = u < v ? `${u}_${v}` : `${v}_${u}`;
        edgeCount.set(key, (edgeCount.get(key) || 0) + 1); edgeDirection.set(key,(edgeDirection.get(key)||0)+(u<v?1:-1));
      });
    });
    let nonManifoldEdges = 0;
    edgeCount.forEach(cnt => { if (cnt !== 2) nonManifoldEdges++; });

    let nonManifoldVertices = 0;
    for (let v = 0; v < vertices.length; v++) {
      const tris = vertTris[v];
      if (!tris.length) continue;
      const visited = new Set([tris[0]]);
      const q = [tris[0]];
      while (q.length) {
        const cur = q.pop();
        const ct = indices[cur];
        for (const nxt of tris) {
          if (visited.has(nxt)) continue;
          const nt = indices[nxt];
          let shared = 0;
          if (nt.includes(ct[0])) shared++;
          if (nt.includes(ct[1])) shared++;
          if (nt.includes(ct[2])) shared++;
          if (shared >= 2) { visited.add(nxt); q.push(nxt); }
        }
      }
      if (visited.size !== tris.length) nonManifoldVertices++;
    }

    return {
      geom: g, vertices, indices, volumeMm3,
      weightG: (volumeMm3 / 1000) * num(cad.density, 1.24),
      boxes: shifted, nonManifoldEdges, nonManifoldVertices, degenerate, signedVolume, orientationErrors:[...edgeDirection.values()].filter(v=>v!==0).length
    };
  }

export function validateHolder(meshObj) {
    const g = meshObj.geom, errors = [], warnings = [], nozzle = num(runtime.state.plate.nozzle, 0.4);
    if(g.labelX<10||g.labelY<10)errors.push('Etikettmål under 10 mm får ikke en støttet holder.');
    if(g.labelX>150||g.labelY>150) errors.push('Etikettmål over 150 mm. Reduser mål eller bruk en annen holder.');
    if (g.loopCount && g.loopDepth-g.loopWall < Math.max(1,nozzle*2)) errors.push('Hempeåpningen i dybderetningen må være minst '+Math.max(1,nozzle*2).toFixed(1)+' mm. Øk hempedybden eller reduser veggtykkelsen.');
    if (g.lipW*2 >= g.slotInnerY || g.lipW*2 >= g.slotInnerX) errors.push('Toppleppene må ikke lukke papiråpningen.');
    if (!g.loopFits) errors.push(`Borrelåshempen (${g.loopOpenW.toFixed(1)} mm åpning) får ikke plass uten krymping.`);
    if (meshObj.indices.length === 0) errors.push('Ugyldig geometri (0 trekanter).');
    if (meshObj.orientationErrors || meshObj.signedVolume<=0 || Math.abs(meshObj.signedVolume-meshObj.volumeMm3)>0.001) errors.push('Feil i flateorientering eller volum.');
    if (meshObj.degenerate > 0) errors.push(`${meshObj.degenerate} degenererte trekanter funnet.`);
    if (meshObj.nonManifoldEdges > 0) errors.push(`Topologifeil: ${meshObj.nonManifoldEdges} ikke-manifold kanter.`);
    if (meshObj.nonManifoldVertices > 0) errors.push(`Topologifeil: ${meshObj.nonManifoldVertices} ikke-manifold hjørnepunkter.`);
    if ((g.outerX > runtime.state.plate.bedX || g.outerY > runtime.state.plate.bedY) && (g.outerY > runtime.state.plate.bedX || g.outerX > runtime.state.plate.bedY)) errors.push(`Holderen er større enn byggeplaten.`);
    if (g.frameW < nozzle * 2.5) warnings.push(`Tynn rammebredde (${g.frameW} mm) for ${nozzle} mm dyse.`);
    if (g.loopWall < nozzle * 2.5) warnings.push(`Tynn hempevegg (${g.loopWall} mm) for ${nozzle} mm dyse.`);
    if (g.slotH < 0.25) warnings.push(`Papirsporet (${g.slotH} mm) er veldig trangt.`);
    if (g.slotInnerY-2*g.lipW>20) warnings.push('Toppsporet har en lang bro over papiret. Kontroller brolegging i slicer; sig kan blokkere sporet.');
    if (!g.onSides && g.loopsPos && g.bottomH<1) warnings.push('Hempen ved innføringen bruker bare bunnlagets tykkelse. Øk bunnlaget ved behov for styrke.');
    return { errors, warnings };
  }
