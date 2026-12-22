// Kabelkort Designer v3.0 – config


export const STORAGE_KEY = 'kabelkort_designer_v4';

export const OLD_KEYS = ['kabelkort_designer_v3', 'kabelkort_designer_v21', 'kabelkort_designer_v2', 'kabelkort_templates_v1'];

export const DEFAULT_PX_PER_MM = 8;

export const num = (v, def) => {
    if (v === '' || v === null || v === undefined) return def;
    const n = Number(v);
    return Number.isFinite(n) ? n : def;
  };

export const safeClone = obj => JSON.parse(JSON.stringify(obj));

export const $ = id => document.getElementById(id);

export const clamp = (v, lo, hi, def) => Math.min(hi, Math.max(lo, num(v, def)));
