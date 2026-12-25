import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Copertura degli effetti degli impulsi del Cinetista: ogni item Foundry di `feat-effects` che appartiene a un talento con tratto
// `impulse` deve essere una voce di `effect-library.json` oppure stare in ESCLUSIONI con il motivo. Un impulso nuovo nei dati
// (aggiornamento Foundry) senza voce rende rosso il test. Analisi di partenza: docs/report/analisi-effetti-impulsi.md.
//
// Legame effetto -> impulso (nei dati non c'e' un campo): il nome dell'item, tolto il prefisso «Effect: »/«Stance: » e un eventuale
// suffisso «(...)», e' il nome di un talento-impulso, oppure la descrizione dell'item cita il talento (`feats-srd.Item.<nome>`).

const POOL = join(dirname(fileURLToPath(import.meta.url)), 'pf2e');

interface RawItem { name: string; system: { description?: { value?: string }; traits?: { value?: string[] } } }
const readJson = (p: string): RawItem => JSON.parse(readFileSync(p, 'utf8')) as RawItem;
const walk = (dir: string): string[] => readdirSync(dir).flatMap(n => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.json') && !n.startsWith('_') ? [p] : [];
});

/** File degli effetti non in libreria, con il motivo (chiave = nome del file in `feat-effects/`). */
export const ESCLUSIONI: Record<string, string> = {
    // Gia' gestiti altrove (kineticistBlast / ImpulsePanel / Reminders): regole Strike, DamageDice, Immunity ecc. fuori dal modello effetti.
    'effect-alloy-flesh-and-steel.json': 'gestito altrove: kineticistBlast/ImpulsePanel/Reminders (Immunity, Resistance, Strike, DamageDice)',
    'effect-consume-power.json': 'gestito altrove: ImpulsePanel (+meta livello al prossimo impulso di metallo, stato locale)',
    'effect-furnace-form.json': 'gestito altrove: kineticistBlast/Reminders (Immunity, Resistance, Weakness, BaseSpeed, DamageDice)',
    'effect-rebirth-in-living-stone.json': 'gestito altrove: kineticistBlast/Reminders (TempHP, Immunity, DamageDice)',
    'stance-crowned-in-tempests-fury.json': 'gestito altrove: toggle velocita (featSupplementRules) + ImpulsePanel; volo 6 m non modellato',
    // Regole non realizzabili come effetto di scheda.
    'effect-eternal-torch.json': 'non realizzabile: torcia = Strike improvvisato + TokenLight, fuori modello',
    'effect-ghosts-in-the-storm-move.json': 'non realizzabile: variante «(Move)» con GrantItem/AdjustStrike (la versione base e\' in libreria)',
    'stance-assume-earths-mantle.json': 'non realizzabile: CreatureSize (taglia) non supportata',
    'stance-air-shroud.json': 'solo testo: -1 agli attacchi a distanza che attraversano l\'aura, dipende dai bersagli (descrittivo)',
    'stance-magnetic-field.json': 'nessuna regola: effetti sui nemici nell\'aura (descrittivo)',
    'stance-ravel-of-thorns.json': 'nessuna regola: effetti sui nemici nell\'aura (descrittivo)',
    'stance-winter-sleet.json': 'nessuna regola: effetti sui nemici nell\'aura (descrittivo)',
    'stance-drifting-pollen.json': 'nessuna regola: aura descrittiva',
    'stance-desert-wind.json': 'non realizzabile: RollOption/AdjustModifier, danno extra e occultamento non modellabili',
    // Parziali: serve lavoro oltre la sola voce di libreria.
    'effect-conductive-sphere.json': 'parziale: Resistance elettricita\' = livello (serve @item.origin.level) + AdjustStrike (runa shock) non applicabile',
    'stance-geologic-attunement.json': 'parziale: tremorsense con raggio = raggio dell\'aura cinetica, non fornito da nessun codice',
    // Item «Stance» contenitore dell'aura: la voce utile e' l'«Effect» propagato, gia' in libreria (o tracciato sopra).
    'stance-ghosts-in-the-storm.json': 'contenitore dell\'aura: l\'effetto propagato «Effect: Ghosts in the Storm» e\' in libreria',
    'stance-kindle-inner-flames.json': 'contenitore dell\'aura: l\'effetto propagato «Effect: Kindle Inner Flames» e\' in libreria',
    'stance-orchards-endurance.json': 'contenitore dell\'aura: l\'effetto propagato «Effect: Orchard\'s Endurance» e\' in libreria (RollTwice resta nota; KNOWN_GAPS dell\'audit di fedelta\')',
    'stance-sea-glass-guardians.json': 'contenitore dell\'aura: l\'effetto propagato «Effect: Sea Glass Guardians» e\' in libreria',
    'stance-shattershields.json': 'contenitore dell\'aura: l\'effetto propagato «Effect: Shattershields» e\' in libreria',
    'stance-thermal-nimbus.json': 'contenitore dell\'aura: l\'effetto propagato «Effect: Thermal Nimbus» e\' in libreria',
};

const impulseFeatNames = (): Set<string> => {
    const names = new Set<string>();
    for (const p of walk(join(POOL, 'feats'))) {
        const j = readJson(p);
        if (j.system.traits?.value?.includes('impulse')) names.add(j.name);
    }
    return names;
};

/** File di `feat-effects` legati a un talento-impulso. */
const impulseEffectFiles = (): string[] => {
    const feats = impulseFeatNames();
    const out: string[] = [];
    for (const p of walk(join(POOL, 'feat-effects'))) {
        const j = readJson(p);
        const base = j.name.replace(/^(Effect|Stance): /, '').replace(/ \(.*\)$/, '');
        const cited = [...(j.system.description?.value ?? '').matchAll(/feats-srd\.Item\.([^\]]+)\]/g)].some(m => feats.has(m[1]));
        if (feats.has(base) || cited) out.push(p.slice(p.lastIndexOf('feat-effects') + 'feat-effects/'.length).replace(/\\/g, '/'));
    }
    return out.sort();
};

const libraryFiles = (): Set<string> => {
    const lib = JSON.parse(readFileSync(join(POOL, '..', 'effect-library.json'), 'utf8')) as Array<{ path: string }>;
    return new Set(lib.filter(e => e.path.startsWith('feat-effects/')).map(e => e.path.slice('feat-effects/'.length)));
};

describe('copertura effetti degli impulsi del Cinetista', () => {
    const files = impulseEffectFiles();
    const inLibrary = libraryFiles();

    it('i dati contengono gli effetti degli impulsi (il rilevatore non e\' vuoto)', () => {
        expect(files.length).toBeGreaterThanOrEqual(30);
    });

    it('ogni effetto di impulso e\' in effect-library.json o in ESCLUSIONI', () => {
        const senzaVoce = files.filter(f => !inLibrary.has(f) && !(f in ESCLUSIONI));
        expect(
            senzaVoce,
            `Effetti di impulso senza voce: ${senzaVoce.join(', ')}. Aggiungi la voce a src/data/effect-library.json `
            + '(category + path feat-effects/<file>, come Cyclonic Ascent) con un test in impulseEffects*.test.ts, '
            + 'oppure elencala in ESCLUSIONI di questo file con il motivo.',
        ).toEqual([]);
    });

    it('ESCLUSIONI non e\' obsoleta: ogni voce esiste nei dati, non e\' gia\' in libreria e ha un motivo', () => {
        for (const [f, why] of Object.entries(ESCLUSIONI)) {
            expect(existsSync(join(POOL, 'feat-effects', f)), `${f} non esiste piu' in feat-effects`).toBe(true);
            expect(files, `${f} non e' piu' legato a un impulso`).toContain(f);
            expect(inLibrary.has(f), `${f} ora e' in libreria: toglilo da ESCLUSIONI`).toBe(false);
            expect(why.length, `${f}: motivo mancante`).toBeGreaterThan(10);
        }
    });

    it('le voci di libreria degli impulsi puntano a file esistenti', () => {
        for (const f of files.filter(x => inLibrary.has(x))) {
            expect(existsSync(join(POOL, 'feat-effects', f)), f).toBe(true);
        }
    });
});
