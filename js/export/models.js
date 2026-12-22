// Kabelkort Designer v3.0 – export/models
import { buildPlateJobList, packPlates } from '../cad/packing.js';
import { generateHolderMesh, validateHolder } from '../cad/geometry.js';
import { createZip, escapeXml } from './zip.js';
import { runtime } from '../storage/state.js';

export function checkedPack() {
    const p=packPlates(buildPlateJobList());
    if(p.errors.length || p.unplaced.length || !p.plates.length) throw new Error(p.errors.join(' / ') || 'Ingen gyldig fullstendig byggeplate.');
    return p;
  }

export function build3mfBlobForPlaced(placed, asBytes=false) {
    if(!placed.length) throw new Error('Tom byggeplate.');
    for(const p of placed) {const v=validateHolder(p.mesh); if(v.errors.length) throw new Error(v.errors.join(' / '));}
    const uniqueMeshes = new Map(), objectsXml = [], buildItemsXml = [];
    placed.forEach(p => {
      if (!uniqueMeshes.has(p.meshIdx)) {
        const objId = uniqueMeshes.size + 1; uniqueMeshes.set(p.meshIdx, objId);
        const vertsXml = p.mesh.vertices.map(v => `<vertex x="${v[0]}" y="${v[1]}" z="${v[2]}"/>`).join('');
        const trisXml = p.mesh.indices.map(t => `<triangle v1="${t[0]}" v2="${t[1]}" v3="${t[2]}"/>`).join('');
        objectsXml.push(`<object id="${objId}" name="${escapeXml(p.name)}" type="model"><mesh><vertices>${vertsXml}</vertices><triangles>${trisXml}</triangles></mesh></object>`);
      }
      const objId = uniqueMeshes.get(p.meshIdx);
      const transform = p.rot === 90 ? `0 1 0 -1 0 0 0 0 1 ${(p.x + p.useW).toFixed(3)} ${p.y.toFixed(3)} 0` : `1 0 0 0 1 0 0 0 1 ${p.x.toFixed(3)} ${p.y.toFixed(3)} 0`;
      buildItemsXml.push(`<item objectid="${objId}" transform="${transform}"/>`);
    });
    const contentTypes = `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>`;
    const rels = `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`;
    const model = `<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="no" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources>${objectsXml.join('')}</resources><build>${buildItemsXml.join('')}</build></model>`;
    const zip=createZip([{ name: '[Content_Types].xml', data: contentTypes }, { name: '_rels/.rels', data: rels }, { name: '3D/3dmodel.model', data: model }], asBytes);return asBytes?zip:new Blob([zip],{type:'model/3mf'});
  }

export function buildAllPlatesZip() {
    const { plates } = checkedPack();
    const files = [];
    for (let i = 0; i < plates.length; i++) {
      const m3 = build3mfBlobForPlaced(plates[i],true);
      files.push({ name: `kabelkort_plate${i + 1}.3mf`, data: m3 });
    }
    return createZip(files);
  }

export function buildStlBlob() {
    const mesh = generateHolderMesh(runtime.state.cad), lines = ['solid kabelkort']; const v=validateHolder(mesh); if(v.errors.length) throw new Error(v.errors.join(' / '));
    mesh.indices.forEach(([i1, i2, i3]) => {
      const a = mesh.vertices[i1], b = mesh.vertices[i2], c = mesh.vertices[i3];
      lines.push('facet normal 0 0 0', '  outer loop', `    vertex ${a[0]} ${a[1]} ${a[2]}`, `    vertex ${b[0]} ${b[1]} ${b[2]}`, `    vertex ${c[0]} ${c[1]} ${c[2]}`, '  endloop', 'endfacet');
    });
    lines.push('endsolid kabelkort');
    return new Blob([lines.join('\n')], { type: 'model/stl' });
  }
