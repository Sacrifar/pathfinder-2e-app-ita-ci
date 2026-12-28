/**
 * Lotto 3b di sf2-spellshape: la FREQUENZA dei plasmaggi della barra. Cinque talenti hanno `system.frequency` nei dati: Quickened Casting e Heraldic Proclamation
 * (1/giorno), Seneschal Spell e Spiritual Secret (1/ora), Grasping Spirits Spell (1 ogni 10 minuti). L'uso si CONTA (`Character.spellshapeUses`, slug del talento →
 * quante volte) al lancio che consuma il plasmaggio armato, senza bloccare mai: armare un plasmaggio già speso è permesso e la scheda avvisa. Il riposo lungo azzera tutto
 * (come ogni uso giornaliero); per le ore e i 10 minuti, che l'app non misura (nessun orologio), c'è il ripristino a mano «Disponibile di nuovo».
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter, type Character } from '../types/character';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import {
    SPELLSHAPE_BAR_SLUGS, SPELLSHAPE_FREQUENCY, applySpellshapesOnCast, armBarSpellshape, consumeArmedSpellshape, getAvailableBarSpellshapes, getSpellshapeFrequency, getSpellshapeUses, isSpellshapeSpent,
    resetSpellshapeUsesOnRest, restoreSpellshapeUse,
} from './spellshapeBar';

const entry = (slug: string, level: number) => {
    const f = getFeats().find(x => x.id === slug)!;
    return { featId: f.rawId || f.id, level, source: 'class' as const, slotType: 'class' as const };
};
const hero = (feats: Array<ReturnType<typeof entry>>, level = 16, over: Partial<Character> = {}): Character =>
    ({ ...createEmptyCharacter(), classId: getClassIdByName('Sorcerer')!, level, feats, ...over }) as Character;
const ALL = ['quickened-casting', 'heraldic-proclamation', 'seneschal-spell', 'spiritual-secret', 'grasping-spirits-spell'];
/** Con le Dedizioni richieste: Mortal Herald (12°) per Heraldic Proclamation, Seneschal Witch (2°) per Seneschal Spell e Spiritual Secret */
const withAll = () => hero([entry('mortal-herald-dedication', 12), entry('seneschal-witch-dedication', 2), entry('quickened-casting', 10), entry('heraldic-proclamation', 16), entry('seneschal-spell', 4), entry('spiritual-secret', 6), entry('grasping-spirits-spell', 2), entry('widen-spell', 2)]);
const cast = (c: Character, slug: string): Character => consumeArmedSpellshape(armBarSpellshape(c, slug));

/** i nomi dei file dei 42 plasmaggi (41 + Ostentatious Arrival): lo slug del talento senza l'apostrofo (`familiar's-resolve` → `familiars-resolve.json`) */
const BAR_FILE_NAMES = new Set(SPELLSHAPE_BAR_SLUGS.map(s => s.replace(/'/g, '')));

describe('i dati: la tabella delle frequenze', () => {
    it('la scansione copre tutti i 46 plasmaggi della barra (nessuno perso per un nome di file con l\'apostrofo)', () => {
        expect(new Set(SPELLSHAPE_BAR_SLUGS).size, '46 slug distinti').toBe(46);
        let found = 0;
        const walk = (dir: string) => {
            for (const e of readdirSync(dir, { withFileTypes: true })) {
                const p = join(dir, e.name);
                if (e.isDirectory()) walk(p);
                else if (e.name.endsWith('.json') && BAR_FILE_NAMES.has(e.name.slice(0, -5))) found++;
            }
        };
        walk('src/data/pf2e/feats');
        expect(found, 'un file per slug').toBeGreaterThanOrEqual(46);
    });
    /** tutti i talenti dei dati con una `system.frequency`, per slug (nome del file) */
    function frequenciesFromData(): Record<string, { max: number; per: string }> {
        const out: Record<string, { max: number; per: string }> = {};
        const walk = (dir: string) => {
            for (const e of readdirSync(dir, { withFileTypes: true })) {
                const p = join(dir, e.name);
                if (e.isDirectory()) walk(p);
                else if (e.name.endsWith('.json') && !e.name.startsWith('_') && BAR_FILE_NAMES.has(e.name.slice(0, -5))) {
                    const j = JSON.parse(readFileSync(p, 'utf8')) as { system?: { frequency?: { max: number; per: string } } };
                    if (j.system?.frequency) out[e.name.slice(0, -5)] = j.system.frequency;
                }
            }
        };
        walk('src/data/pf2e/feats');
        return out;
    }
    it('i 5 plasmaggi con una frequenza nei dati (tra i 42 della barra) sono esattamente quelli della tabella, con lo stesso periodo', () => {
        const fromData = frequenciesFromData();
        expect(Object.keys(fromData).sort()).toEqual([...ALL].sort());
        expect(Object.keys(SPELLSHAPE_FREQUENCY).sort()).toEqual([...ALL].sort());
        const periodOf: Record<string, string> = { day: 'day', PT1H: 'hour', PT10M: '10min' };
        for (const [slug, f] of Object.entries(fromData)) {
            expect(f.max, `${slug}: una volta`).toBe(1);
            expect(SPELLSHAPE_FREQUENCY[slug], `${slug}: periodo`).toBe(periodOf[f.per]);
        }
        expect(getSpellshapeFrequency('quickened-casting')).toBe('day');
        expect(getSpellshapeFrequency('grasping-spirits-spell')).toBe('10min');
        expect(getSpellshapeFrequency('widen-spell')).toBeUndefined();
    });
});

describe('l\'uso si conta al lancio', () => {
    it('il lancio che consuma un plasmaggio con frequenza lo segna usato (1), nel chip resta l\'ultimo lancio', () => {
        const after = cast(withAll(), 'quickened-casting');
        expect(after.spellshapeUses).toEqual({ 'quickened-casting': 1 });
        expect(after.castSpellshape).toBe('quickened-casting');
        expect(isSpellshapeSpent(after, 'quickened-casting')).toBe(true);
        expect(isSpellshapeSpent(after, 'seneschal-spell')).toBe(false);
    });
    it('tutti e 5 si segnano al lancio, ciascuno col proprio slug', () => {
        let c = withAll();
        for (const slug of ALL) c = cast(c, slug);
        expect(c.spellshapeUses).toEqual(Object.fromEntries(ALL.map(s => [s, 1])));
    });
    it('un plasmaggio SENZA frequenza (Widen Spell) non segna niente, e non crea il campo', () => {
        const after = cast(withAll(), 'widen-spell');
        expect(after.spellshapeUses).toBeUndefined();
        expect(after.castSpellshape).toBe('widen-spell');
    });
    it('armare il plasmaggio solo (senza lanciare) non lo spende; un Lancia senza plasmaggio armato non spende niente', () => {
        const armed = armBarSpellshape(withAll(), 'quickened-casting');
        expect(armed.spellshapeUses).toBeUndefined();
        expect(consumeArmedSpellshape(withAll()).spellshapeUses).toBeUndefined();
    });
    it('MAI bloccante: un plasmaggio già speso si arma lo stesso, e un secondo lancio lo conta ancora (2)', () => {
        const spent = cast(withAll(), 'seneschal-spell');
        const armedAgain = armBarSpellshape(spent, 'seneschal-spell');
        expect(armedAgain.armedSpellshape).toBe('seneschal-spell');
        expect(consumeArmedSpellshape(armedAgain).spellshapeUses).toEqual({ 'seneschal-spell': 2 });
        expect(getSpellshapeUses(consumeArmedSpellshape(armedAgain), 'seneschal-spell')).toBe(2);
    });
    it('un talento perso o sopra il livello non si arma e non spende niente (il talento resta nell\'elenco, invariante del builder)', () => {
        const low = hero([entry('heraldic-proclamation', 16)], 10);
        expect(armBarSpellshape(low, 'heraldic-proclamation')).toBe(low);
        expect(cast(low, 'heraldic-proclamation').spellshapeUses).toBeUndefined();
        // armed, then the feat goes away before the cast: no chip, no use
        const armed = armBarSpellshape(withAll(), 'quickened-casting');
        const lost = { ...armed, feats: [] } as Character;
        expect(consumeArmedSpellshape(lost).spellshapeUses).toBeUndefined();
    });
    it('gli usi già segnati restano quando il livello cala e il talento sparisce dalla barra (nessuna cancellazione per livello)', () => {
        // through the real recalculation: down to level 10 (Heraldic Proclamation is level 16: gone from the bar, kept in the feats) and back up to 16
        const spent = recalculateCharacter(cast(withAll(), 'heraldic-proclamation'));
        expect(spent.spellshapeUses).toEqual({ 'heraldic-proclamation': 1 });
        const lowered = recalculateCharacter({ ...spent, level: 10 } as Character);
        expect(getAvailableBarSpellshapes(lowered).some(s => s.id === 'heraldic-proclamation'), 'sotto livello non compare').toBe(false);
        expect(lowered.feats?.some(f => f.featId === spent.feats?.find(x => x.level === 16)?.featId), 'il talento resta nell\'elenco').toBe(true);
        expect(lowered.spellshapeUses, 'l\'uso resta a livello 10').toEqual({ 'heraldic-proclamation': 1 });
        const raised = recalculateCharacter({ ...lowered, level: 16 } as Character);
        expect(getAvailableBarSpellshapes(raised).some(s => s.id === 'heraldic-proclamation'), 'risalendo compare di nuovo').toBe(true);
        expect(isSpellshapeSpent(raised, 'heraldic-proclamation'), 'e risulta ancora usato').toBe(true);
    });
});

describe('ripristino e riposo', () => {
    it('restoreSpellshapeUse toglie un solo slug (e il campo, se resta vuoto); senza uso restituisce lo stesso oggetto', () => {
        let c = cast(cast(withAll(), 'seneschal-spell'), 'spiritual-secret');
        c = restoreSpellshapeUse(c, 'seneschal-spell');
        expect(c.spellshapeUses).toEqual({ 'spiritual-secret': 1 });
        c = restoreSpellshapeUse(c, 'spiritual-secret');
        expect(c.spellshapeUses).toBeUndefined();
        expect('spellshapeUses' in c).toBe(false);
        expect(restoreSpellshapeUse(c, 'seneschal-spell')).toBe(c);
    });
    it('il riposo lungo azzera TUTTI gli usi (giornalieri, a ore e a 10 minuti); senza usi restituisce lo stesso oggetto', () => {
        let c = withAll();
        for (const slug of ALL) c = cast(c, slug);
        const rested = resetSpellshapeUsesOnRest(c);
        expect(rested.spellshapeUses).toBeUndefined();
        expect('spellshapeUses' in rested).toBe(false);
        expect(c.castSpellshape, 'prima del riposo c\'è il chip dell\'ultimo lancio').toBeTruthy();
        expect(rested.castSpellshape, 'il riposo lungo toglie anche il chip').toBeUndefined();
        expect(rested.castSpellshapeSpell, 'e il suo legame con l\'incantesimo').toBeUndefined();
        const none = withAll();
        expect(resetSpellshapeUsesOnRest(none)).toBe(none);
    });
    it('il riposo lungo toglie il chip anche senza usi (plasmaggio senza frequenza legato a un incantesimo); il plasmaggio ARMATO resta; senza chip e senza usi stesso oggetto', () => {
        const widen = applySpellshapesOnCast(armBarSpellshape(hero([entry('widen-spell', 1), entry('quickened-casting', 10)]), 'widen-spell'), { name: 'Fireball' }, 3);
        expect(widen.castSpellshape).toBe('widen-spell');
        expect(widen.castSpellshapeSpell).toBe('fireball@class');
        expect(widen.spellshapeUses).toBeUndefined();
        const rested = resetSpellshapeUsesOnRest(widen);
        expect(rested.castSpellshape).toBeUndefined();
        expect(rested.castSpellshapeSpell).toBeUndefined();
        const armed = armBarSpellshape(hero([entry('widen-spell', 1)]), 'widen-spell');
        expect(resetSpellshapeUsesOnRest(armed), 'armato, nessun chip: stesso oggetto').toBe(armed);
    });
    it('due personaggi sono indipendenti (nessuno stato condiviso)', () => {
        const a = cast(withAll(), 'quickened-casting');
        const b = withAll();
        expect(isSpellshapeSpent(a, 'quickened-casting')).toBe(true);
        expect(isSpellshapeSpent(b, 'quickened-casting')).toBe(false);
    });
});

describe('migrateCharacter', () => {
    it('tollera il campo mancante e conserva quello valido', () => {
        expect(migrateCharacter(createEmptyCharacter()).spellshapeUses).toBeUndefined();
        expect(migrateCharacter({ ...createEmptyCharacter(), spellshapeUses: { 'quickened-casting': 1, 'seneschal-spell': 2 } }).spellshapeUses)
            .toEqual({ 'quickened-casting': 1, 'seneschal-spell': 2 });
    });
    it('scarta i dati sporchi: non un oggetto, valori non numerici, zero o negativi', () => {
        for (const garbage of [null, 'x', 5, ['a'], true]) {
            expect(migrateCharacter({ ...createEmptyCharacter(), spellshapeUses: garbage } as never).spellshapeUses, JSON.stringify(garbage)).toBeUndefined();
        }
        expect(migrateCharacter({ ...createEmptyCharacter(), spellshapeUses: { a: 'x', b: 0, c: -1, d: 1, e: NaN } } as never).spellshapeUses).toEqual({ d: 1 });
        expect(migrateCharacter({ ...createEmptyCharacter(), spellshapeUses: { a: 'x' } } as never).spellshapeUses).toBeUndefined();
    });
});
