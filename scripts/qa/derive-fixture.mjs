// Deriva un fixture QA da un fixture base e una ricetta JSON (vedi docs/QA-PLAYBOOK.md).
//   node scripts/qa/derive-fixture.mjs scripts/qa/fixtures/recipes/taren-L8.json [altre ricette...]
// Ricetta: { base, out, set?: { "percorso.puntato": valore }, addFeats?: [{featId, level, source?, slotType?, choices?, choiceMap?, grantedBy?, planChoiceId?, choiceParentId?}], removeFeats?: [featId] }
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FEAT_KEYS = ['featId', 'level', 'source', 'slotType', 'choices', 'choiceMap', 'grantedBy', 'planChoiceId', 'choiceParentId', 'customSlot'];
const SOURCES = ['ancestry', 'class', 'general', 'skill', 'bonus', 'heritage'];
const SLOT_TYPES = ['ancestry', 'class', 'general', 'skill', 'archetype', 'impulse'];
const FORBIDDEN = new Set(['__proto__', 'constructor', 'prototype']);

const clone = v => JSON.parse(JSON.stringify(v));

/** Assegna `value` al percorso puntato (anche indici di array), creando gli oggetti mancanti. Muta `obj`. */
function setPath(obj, dotted, value) {
  const keys = dotted.split('.');
  if (keys.some(k => k === '' || FORBIDDEN.has(k))) throw new Error(`Percorso non valido: "${dotted}"`);
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i];
    if (cur[k] === null || typeof cur[k] !== 'object') cur[k] = /^\d+$/.test(keys[i + 1]) ? [] : {};
    cur = cur[k];
  }
  cur[keys[keys.length - 1]] = value;
}

/** Funzione pura: ritorna un nuovo personaggio, `base` non viene modificato. */
export function deriveCharacter(base, recipe) {
  const out = clone(base);
  for (const [p, v] of Object.entries(recipe.set ?? {})) setPath(out, p, clone(v));

  let feats = Array.isArray(out.feats) ? out.feats : [];
  const remove = new Set(recipe.removeFeats ?? []);
  feats = feats.filter(f => !remove.has(f.featId));
  for (const f of recipe.addFeats ?? []) {
    const extra = Object.keys(f).filter(k => !FEAT_KEYS.includes(k));
    if (extra.length) throw new Error(`addFeats: campi non previsti ${extra.join(', ')}`);
    if (!f.featId || typeof f.level !== 'number') throw new Error('addFeats: servono featId e level numerico');
    if (f.source !== undefined && !SOURCES.includes(f.source)) throw new Error(`addFeats: source non valido "${f.source}"`);
    if (f.slotType !== undefined && !SLOT_TYPES.includes(f.slotType)) throw new Error(`addFeats: slotType non valido "${f.slotType}"`);
    const source = f.source ?? (['ancestry', 'class', 'general', 'skill'].includes(f.slotType) ? f.slotType : 'bonus');
    feats.push(clone({ ...f, source }));
  }
  out.feats = feats;

  // Id distinto dalla base (il seed sostituisce per id): salvo che la ricetta lo imposti.
  if (recipe.out && !(recipe.set && 'id' in recipe.set)) out.id = `${base.id}-${String(recipe.out).replace(/\.json$/i, '')}`;
  return out;
}

function main(args) {
  if (!args.length) { console.error('Uso: node scripts/qa/derive-fixture.mjs <ricetta.json> [...]'); process.exit(2); }
  const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures');
  for (const rp of args) {
    const recipe = JSON.parse(fs.readFileSync(rp, 'utf8'));
    if (!recipe.base || !recipe.out) throw new Error(`${rp}: servono "base" e "out"`);
    const parsed = JSON.parse(fs.readFileSync(path.join(fixturesDir, recipe.base), 'utf8'));
    const base = Array.isArray(parsed) ? parsed[0] : parsed;
    const derived = deriveCharacter(base, recipe);
    const dest = path.join(fixturesDir, recipe.out);
    fs.writeFileSync(dest, JSON.stringify(derived, null, 2) + '\n');
    console.log(`${recipe.out}: livello ${derived.level}, ${derived.feats.length} talenti`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
