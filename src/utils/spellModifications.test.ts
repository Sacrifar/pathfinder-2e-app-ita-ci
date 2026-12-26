/**
 * Lotto 2 di sf2-spellshape: le modifiche di un incantesimo dell'archetipo Spell Trickster (24 talenti su 16 incantesimi, più Agile Hand, già una spunta di
 * Furto). Dedica: «Each time you Cast the Spell corresponding to the feat you chose, you decide whether to cast its normal or modified version. You can only
 * apply one modification to a spell at a time, even if you know more than one modification for that spell.» Quindi per ogni incantesimo: «Normale» o UNA modifica,
 * scelta persistente sul personaggio (per incantesimo, non per riga), mai consumata. Questo file: i dati, la chiave dell'incantesimo, il possesso, lo stato.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter, type Character } from '../types/character';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getSpellBySlug, spellNameSlug } from './spellSlug';
import { getSpellDamageRank } from './spellRollModifiers';
import { getOptionalRollModifiers } from './situationalEffects';
import {
    SPELL_MODIFICATIONS, SPELL_SLUG_ALIASES, getActiveSpellModification, getChosenSpellModification, getSpellModificationsFor, setSpellModification,
    spellModificationAppliesAtRank, spellModificationKey,
} from './spellModifications';

const featEntry = (slug: string, level = 4, over: Record<string, unknown> = {}) => {
    const f = getFeats().find(x => x.id === slug)!;
    return { featId: f.rawId || f.id, level, source: 'class' as const, slotType: 'class' as const, ...over };
};
/** Con Spell Trickster Dedication al 2° in un posto di classe (i talenti la richiedono), salvo che la prova metta la propria (concessa, o nello slot d'archetipo). */
const build = (feats: Array<ReturnType<typeof featEntry>>, over: Partial<Character> = {}, level = 12): Character => {
    const dedication = featEntry('spell-trickster-dedication', 2);
    const all = feats.some(f => f.featId === dedication.featId) ? feats : [dedication, ...feats];
    return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level, feats: all, ...over } as Character);
};
const spell = (name: string) => getSpells().find(s => s.name === name)!;
const slugs = (c: Character, name: string) => getSpellModificationsFor(c, spell(name)).map(m => m.feat).sort();

interface Rule { key?: string; option?: string; property?: string; predicate?: unknown }
/** Dalla dato: i talenti con la RollOption `spell-trickster` legata a UN incantesimo (`item:slug:<slug>` nel predicato di una ItemAlteration) */
function slugBoundFromData(): Array<{ feat: string; spell: string }> {
    const out: Array<{ feat: string; spell: string }> = [];
    for (const f of getFeats()) {
        const rules = (f.rules ?? []) as Rule[];
        if (!rules.some(r => r?.key === 'RollOption' && r.option === 'spell-trickster')) continue;
        const found = new Set<string>();
        for (const r of rules) if (r?.key === 'ItemAlteration') for (const m of JSON.stringify(r.predicate ?? '').matchAll(/item:slug:([a-z0-9-]+)/g)) found.add(m[1]);
        if (found.size === 1) out.push({ feat: f.id, spell: SPELL_SLUG_ALIASES[[...found][0]] ?? [...found][0] });
    }
    return out;
}

describe('i dati: la tabella delle modifiche', () => {
    it('25 voci (24 Spell Trickster + Agile Hand), 16 incantesimi, e coincide con i dati in entrambe le direzioni', () => {
        expect(SPELL_MODIFICATIONS).toHaveLength(25);
        expect(new Set(SPELL_MODIFICATIONS.map(m => m.spell)).size).toBe(16);
        const fromData = slugBoundFromData().map(x => `${x.feat}>${x.spell}`).sort();
        expect(SPELL_MODIFICATIONS.map(m => `${m.feat}>${m.spell}`).sort()).toEqual(fromData);
    });
    it('NESSUN talento con la RollOption `spell-trickster` resta fuori dalla tabella (anche uno con zero o due slug nel predicato)', () => {
        const all = getFeats().filter(f => ((f.rules ?? []) as Rule[]).some(r => r?.key === 'RollOption' && r.option === 'spell-trickster')).map(f => f.id).sort();
        expect(all.length).toBeGreaterThanOrEqual(25);
        expect(SPELL_MODIFICATIONS.map(m => m.feat).sort()).toEqual(all);
    });
    it('ogni talento esiste nei dati con nome e descrizione in italiano', () => {
        for (const m of SPELL_MODIFICATIONS) {
            const f = getFeats().find(x => x.id === m.feat);
            expect(f, `${m.feat}: talento nei dati`).toBeTruthy();
            expect(f!.nameIt, `${m.feat}: nome italiano`).toBeTruthy();
            expect((f!.descriptionIt ?? '').length, `${m.feat}: descrizione italiana`).toBeGreaterThan(50);
        }
    });
    it('ogni incantesimo si risolve con lo slug di Foundry (getSpellBySlug); `floating-disk` da solo no: l\'alias su Carryall è giustificato', () => {
        for (const m of SPELL_MODIFICATIONS) expect(getSpellBySlug(m.spell), `${m.spell}: incantesimo nei dati`).toBeTruthy();
        expect(getSpellBySlug('floating-disk')).toBeUndefined();
        expect(SPELL_SLUG_ALIASES).toEqual({ 'floating-disk': 'carryall', 'black-tentacles': 'slither' });
        expect(getSpellBySlug('carryall')!.name).toBe('Carryall');
        expect(SPELL_MODIFICATIONS.find(m => m.feat === 'disk-rider')!.spell).toBe('carryall');
    });
    it('Toppling Tentacles resta disponibile sulla copia Legacy e si può scegliere su Slither', () => {
        const c = build([featEntry('toppling-tentacles', 10)]);
        const old = setSpellModification(c, spell('Black Tentacles'), 'toppling-tentacles');
        expect(getChosenSpellModification(old, spell('Black Tentacles'))?.feat).toBe('toppling-tentacles');
        expect(slugs(old, 'Slither')).toEqual(['toppling-tentacles']);
        const both = setSpellModification(old, spell('Slither'), 'toppling-tentacles');
        expect(getChosenSpellModification(both, spell('Slither'))?.addsAttackRoll).toBe(true);
        expect(getChosenSpellModification(both, spell('Black Tentacles'))?.addsAttackRoll).toBeUndefined();
    });
    it('la chiave di un incantesimo è lo slug del nome (come `item:slug` di Foundry): stessa funzione di spellSlug.ts', () => {
        expect(spellNameSlug('Fireball')).toBe('fireball');
        expect(spellNameSlug('Summon Instrument')).toBe('summon-instrument');
        expect(spellNameSlug("Tanglefoot's Bane")).toBe('tanglefoots-bane'); // l'apostrofo cade, come in Foundry
        expect(spellModificationKey(spell('Fireball'))).toBe('fireball');
        expect(spellModificationKey(spell('Carryall'))).toBe('carryall');
    });
    it('quali modifiche cambiano i dadi: derivato dalla DamageAlteration `dice-number` dei dati (Choking Smoke, Lingering Flames), non da una seconda lista', () => {
        const c = build(['choking-smoke', 'lingering-flames', 'scattered-fire', 'smoldering-explosion'].map(s => featEntry(s)));
        const diceDifferent = getSpellModificationsFor(c, spell('Fireball')).filter(m => m.changesDice).map(m => m.feat).sort();
        expect(diceDifferent).toEqual(['choking-smoke', 'lingering-flames']);
        const fromData = getFeats().filter(f => ((f.rules ?? []) as Rule[]).some(r => r?.key === 'DamageAlteration' && r.property === 'dice-number')
            && SPELL_MODIFICATIONS.some(m => m.feat === f.id)).map(f => f.id).sort();
        expect(fromData).toEqual(['choking-smoke', 'lingering-flames']);
    });
    it('le 24 righe dell\'audit toggle dicono dove sono gestite (spellModifications.ts); Agile Hand resta gestita dalla spunta di Furto, le 4 Magia del Sangue sono gestite altrove (modale dello Stregone)', () => {
        const text = readFileSync('src/utils/situationalToggleCoverage.audit.test.ts', 'utf8');
        const row = (slug: string) => text.split('\n').find(l => l.includes(`'${slug}|spell-trickster'`)) ?? '';
        for (const m of SPELL_MODIFICATIONS.filter(x => x.feat !== 'agile-hand')) expect(row(m.feat), `${m.feat}: riga dell'audit`).toMatch(/gestito altrove \(src\/utils\/spellModifications\.ts/);
        expect(row('agile-hand')).toMatch(/gestito altrove \(src\/utils\/situationalEffects\.ts\)/); // la sua spunta di Furto resta dov'era
        expect(row('agile-hand')).toMatch(/selettore/); // e dice che sta anche nel selettore
        for (const slug of ['explosion-of-power', 'propelling-sorcery', 'reflect-harm', 'terraforming-trickery']) {
            expect(text.split('\n').find(l => l.includes(`'${slug}|blood-magic'`)), `${slug}: gestita altrove`).toMatch(/gestito altrove \(src\/utils\/sorcererBloodMagicEffects\.ts/);
        }
    });
});

describe('quali modifiche ha il personaggio (invariante del builder)', () => {
    it('solo quelle dei suoi talenti, per incantesimo: Fireball con due modifiche, nessuna per un altro incantesimo', () => {
        const c = build([featEntry('scattered-fire', 8), featEntry('lingering-flames', 8), featEntry('animate-net', 6)]);
        expect(slugs(c, 'Fireball')).toEqual(['lingering-flames', 'scattered-fire']);
        expect(slugs(c, 'Animate Rope')).toEqual(['animate-net']);
        expect(slugs(c, 'Shield')).toEqual([]);
        expect(slugs(build([]), 'Fireball')).toEqual([]);
    });
    it('un talento sopra il livello del personaggio non conta (resta nell\'elenco, torna salendo)', () => {
        const scattered = featEntry('scattered-fire', 8);
        const c = build([scattered], {}, 6);
        expect(slugs(c, 'Fireball')).toEqual([]);
        // la sola voce del talento: accanto c'e' la Dedizione che richiede
        expect(c.feats.filter(f => f.featId === scattered.featId)).toHaveLength(1);
        expect(slugs({ ...c, level: 8 }, 'Fireball')).toEqual(['scattered-fire']);
    });
    it('si riconosce per _id Foundry e per slug', () => {
        const f = getFeats().find(x => x.id === 'scattered-fire')!;
        expect(slugs(build([{ featId: f.rawId!, level: 8, source: 'class', slotType: 'class' }]), 'Fireball')).toEqual(['scattered-fire']);
        expect(slugs(build([{ featId: 'scattered-fire', level: 8, source: 'class', slotType: 'class' }]), 'Fireball')).toEqual(['scattered-fire']);
    });
    it('Free Archetype spento: un talento d\'archetipo preso a mano nello slot d\'archetipo non conta; acceso sì; concesso dalla Dedica (grantedBy) conta sempre', () => {
        const manual = featEntry('scattered-fire', 8, { slotType: 'archetype' });
        const off = build([manual], { variantRules: { freeArchetype: false } as Character['variantRules'] });
        expect(slugs(off, 'Fireball')).toEqual([]);
        expect(slugs({ ...off, variantRules: { freeArchetype: true } as Character['variantRules'] }, 'Fireball')).toEqual(['scattered-fire']);
        const granted = build([featEntry('spell-trickster-dedication', 2), featEntry('scattered-fire', 8, { slotType: 'archetype', grantedBy: 'spell-trickster-dedication' })],
            { variantRules: { freeArchetype: false } as Character['variantRules'] });
        expect(slugs(granted, 'Fireball')).toEqual(['scattered-fire']);
    });
    it('la Dedica concede due talenti di 4° livello al livello 2 («ignoring their level prerequisite»): la voce salvata ha il livello della Dedica, non quello del talento, e il selettore c\'è già al livello 2', () => {
        // Forma reale di una voce concessa, come la salva l'app (char-fighter-L20.json: titan-wrestler concesso da wrestler-dedication): level = livello della concessione,
        // source 'bonus', slotType 'archetype', grantedBy = il talento che concede. Barrier Shield è di 4° livello (Shield: 4° liv. nei dati), Animate Net di 6°.
        const real = (slug: string, grantedBy: string) => ({ featId: getFeats().find(x => x.id === slug)!.rawId!, level: 2, source: 'bonus' as const, slotType: 'archetype' as const, grantedBy });
        const c = build([featEntry('spell-trickster-dedication', 2), real('barrier-shield', 'spell-trickster-dedication')] as never,
            { variantRules: { freeArchetype: false } as Character['variantRules'] }, 2);
        expect(c.level).toBe(2);
        expect(getFeats().find(x => x.id === 'barrier-shield')!.level, 'talento di livello 4 concesso al livello 2').toBe(4);
        expect(slugs(c, 'Shield')).toEqual(['barrier-shield']);
        // la stessa voce con il livello del talento (4) sopra il livello della scheda NON conterebbe: è il livello della concessione a decidere
        const wrong = build([featEntry('spell-trickster-dedication', 2), { ...real('barrier-shield', 'spell-trickster-dedication'), level: 4 }] as never,
            { variantRules: { freeArchetype: false } as Character['variantRules'] }, 2);
        expect(slugs(wrong, 'Shield')).toEqual([]);
        // la Dedica presa in uno slot d'archetipo con Free Archetype spento è inattiva, e le sue concessioni la seguono
        const inactiveDedication = build([{ ...featEntry('spell-trickster-dedication', 2), slotType: 'archetype' as const }, real('barrier-shield', 'spell-trickster-dedication')] as never,
            { variantRules: { freeArchetype: false } as Character['variantRules'] }, 2);
        expect(slugs(inactiveDedication, 'Shield')).toEqual([]);
    });
    it('nome e descrizione nelle due lingue vengono dal talento; Agile Hand sta tra le modifiche di Telekinetic Hand', () => {
        const c = build([featEntry('forceful-push'), featEntry('larcenous-hand', 8), featEntry('agile-hand')]);
        const mods = getSpellModificationsFor(c, spell('Telekinetic Hand'));
        expect(mods.map(m => m.feat).sort()).toEqual(['agile-hand', 'forceful-push', 'larcenous-hand']);
        const push = mods.find(m => m.feat === 'forceful-push')!;
        expect(push.name).toBe('Forceful Push');
        expect(push.nameIt.length).toBeGreaterThan(3);
        expect(push.descriptionIt.length).toBeGreaterThan(50);
    });
});

describe('lo stato: Character.spellModification', () => {
    const c = () => build([featEntry('scattered-fire', 8), featEntry('lingering-flames', 8)]);
    it('si sceglie una modifica; la stessa chiave vale per tutte le righe dello stesso incantesimo', () => {
        const chosen = setSpellModification(c(), spell('Fireball'), 'scattered-fire');
        expect(chosen.spellModification).toEqual({ fireball: 'scattered-fire' });
        expect(getActiveSpellModification(chosen, spell('Fireball'))?.feat).toBe('scattered-fire');
        expect(getActiveSpellModification(chosen, spell('Shield'))).toBeUndefined();
    });
    it('una copia innalzata dello stesso incantesimo ha la stessa scelta (il nome non cambia)', () => {
        const chosen = setSpellModification(c(), spell('Fireball'), 'scattered-fire');
        const heightened = { ...spell('Fireball'), rank: 5, baseRank: 3, heightenedLevel: 5 };
        expect(getActiveSpellModification(chosen, heightened)?.feat).toBe('scattered-fire');
    });
    it('una sola per incantesimo: sceglierne un\'altra sostituisce la prima', () => {
        const next = setSpellModification(setSpellModification(c(), spell('Fireball'), 'scattered-fire'), spell('Fireball'), 'lingering-flames');
        expect(next.spellModification).toEqual({ fireball: 'lingering-flames' });
    });
    it('«Normale» toglie la chiave e un record vuoto toglie il campo', () => {
        const chosen = setSpellModification(c(), spell('Fireball'), 'scattered-fire');
        const normal = setSpellModification(chosen, spell('Fireball'), undefined);
        expect(normal.spellModification).toBeUndefined();
        expect('spellModification' in normal).toBe(false);
        const two = setSpellModification(setSpellModification(build([featEntry('scattered-fire', 8), featEntry('animate-net', 6)]), spell('Fireball'), 'scattered-fire'), spell('Animate Rope'), 'animate-net');
        expect(setSpellModification(two, spell('Fireball'), undefined).spellModification).toEqual({ 'animate-rope': 'animate-net' });
    });
    it('una modifica che il personaggio non ha non si sceglie (stesso oggetto); una per un altro incantesimo nemmeno', () => {
        const base = c();
        expect(setSpellModification(base, spell('Fireball'), 'choking-smoke')).toBe(base);
        expect(setSpellModification(base, spell('Shield'), 'scattered-fire')).toBe(base);
    });
    it('scelta stantia: se il talento si perde o sta sopra il livello si legge «Normale» e la scelta si conserva', () => {
        const chosen = setSpellModification(c(), spell('Fireball'), 'scattered-fire');
        const lost = { ...chosen, feats: [] };
        expect(getActiveSpellModification(lost, spell('Fireball'))).toBeUndefined();
        expect(lost.spellModification).toEqual({ fireball: 'scattered-fire' });
        const above = { ...chosen, level: 6 };
        expect(getActiveSpellModification(above, spell('Fireball'))).toBeUndefined();
        expect(getActiveSpellModification({ ...above, level: 12 }, spell('Fireball'))?.feat).toBe('scattered-fire');
    });
    it('rango minimo di lancio: sotto il minimo vale «Normale» ma la scelta resta; al minimo e sopra vale; senza rango (riga senza lancio) il filtro non c\'è', () => {
        const c0 = build([featEntry('smoldering-explosion', 8), featEntry('choking-smoke', 12)]);
        const smolder = setSpellModification(c0, spell('Fireball'), 'smoldering-explosion');
        expect(getActiveSpellModification(smolder, spell('Fireball'), 3)).toBeUndefined();
        expect(getActiveSpellModification(smolder, spell('Fireball'), 4)?.feat).toBe('smoldering-explosion');
        expect(getActiveSpellModification(smolder, spell('Fireball'), 9)?.feat).toBe('smoldering-explosion');
        expect(getActiveSpellModification(smolder, spell('Fireball'))?.feat, 'senza rango nessun filtro').toBe('smoldering-explosion');
        expect(smolder.spellModification, 'la scelta non si cancella').toEqual({ fireball: 'smoldering-explosion' });
        expect(getChosenSpellModification(smolder, spell('Fireball'))?.feat).toBe('smoldering-explosion');
        const choking = setSpellModification(c0, spell('Fireball'), 'choking-smoke');
        expect(getActiveSpellModification(choking, spell('Fireball'), 5)).toBeUndefined();
        expect(getActiveSpellModification(choking, spell('Fireball'), 6)?.feat).toBe('choking-smoke');
        expect(getChosenSpellModification(choking, spell('Fireball'))?.minRank).toBe(6);
        expect(spellModificationAppliesAtRank({ minRank: 4 }, 3)).toBe(false);
        expect(spellModificationAppliesAtRank({ minRank: 4 }, 4)).toBe(true);
        expect(spellModificationAppliesAtRank({}, 1)).toBe(true);
    });
    it('Beacon Mark (4) e Drenching Mist (3): tutta la modifica è la voce «Heightened» aggiunta, quindi sotto quel rango vale «Normale»; Mist a rango 2 e 3, Sigil a rango 3 e 4', () => {
        const c = build([featEntry('beacon-mark', 8), featEntry('drenching-mist', 6)]);
        const mist = setSpellModification(c, spell('Mist'), 'drenching-mist');
        expect(getActiveSpellModification(mist, spell('Mist'), 2), 'Mist a rango 2').toBeUndefined();
        expect(getActiveSpellModification(mist, spell('Mist'), 3)?.feat, 'Mist a rango 3').toBe('drenching-mist');
        expect(mist.spellModification, 'la scelta resta').toEqual({ mist: 'drenching-mist' });
        const sigil = setSpellModification(c, spell('Sigil'), 'beacon-mark');
        expect(getActiveSpellModification(sigil, spell('Sigil'), 3), 'Sigil a rango 3').toBeUndefined();
        expect(getActiveSpellModification(sigil, spell('Sigil'), 4)?.feat, 'Sigil a rango 4').toBe('beacon-mark');
    });
    it('Sigil è un trucchetto: il suo rango è quello automatico del livello (livello 6 → rango 3, livello 7 → rango 4), come getSpellDamageRank', () => {
        for (const [level, applies] of [[4, false], [6, false], [7, true], [8, true]] as const) {
            // the feat entry is taken at the level of the test (a feat above the character's level does not count)
            const owned = setSpellModification(build([featEntry('beacon-mark', Math.min(8, level))], {}, level), spell('Sigil'), 'beacon-mark');
            const rank = getSpellDamageRank(owned, spell('Sigil'));
            expect(getActiveSpellModification(owned, spell('Sigil'), rank) !== undefined, `Sigil a livello ${level} (rango ${rank})`).toBe(applies);
        }
    });
    it('Disk Rider NON ha rango minimo: la durata mantenuta vale a ogni rango (solo la voce «Heightened (3rd)» è condizionata)', () => {
        const c = setSpellModification(build([featEntry('disk-rider', 6)]), spell('Carryall'), 'disk-rider');
        expect(getActiveSpellModification(c, spell('Carryall'), 1)?.feat).toBe('disk-rider');
        expect(SPELL_MODIFICATIONS.find(m => m.feat === 'disk-rider')!.minRank).toBeUndefined();
    });
    it('i quattro rangi minimi (Beacon Mark 4, Choking Smoke 6, Drenching Mist 3, Smoldering Explosion 4) sono quelli dei dati (predicato `gte` su item:level / item:rank); Disk Rider ha il predicato ma non il minimo (scelta documentata)', () => {
        const rank = (slug: string): number | undefined => {
            const f = getFeats().find(x => x.id === slug)!;
            const m = JSON.stringify(f.rules ?? []).match(/\{"gte":\["item:(?:rank|level)",(\d+)\]\}/);
            return m ? Number(m[1]) : undefined;
        };
        const withMin = SPELL_MODIFICATIONS.filter(m => m.minRank);
        expect(withMin.map(m => `${m.feat}:${m.minRank}`).sort()).toEqual(['beacon-mark:4', 'choking-smoke:6', 'drenching-mist:3', 'smoldering-explosion:4']);
        for (const m of withMin) expect(rank(m.feat), `${m.feat}: predicato dei dati`).toBe(m.minRank);
        expect(rank('disk-rider'), 'Disk Rider ha il predicato, per la sola voce aggiunta').toBe(3);
        for (const m of SPELL_MODIFICATIONS.filter(x => !x.minRank && x.feat !== 'disk-rider')) expect(rank(m.feat), `${m.feat}: nessun predicato di rango`).toBeUndefined();
    });
    it('migrateCharacter tollera il campo mancante e conserva quello presente', () => {
        const base = createEmptyCharacter();
        expect(migrateCharacter(base).spellModification).toBeUndefined();
        expect(migrateCharacter({ ...base, spellModification: { fireball: 'scattered-fire' } }).spellModification).toEqual({ fireball: 'scattered-fire' });
    });
});

describe('Agile Hand: la sua spunta di Furto resta offerta qualunque sia la scelta', () => {
    it('con Larcenous Hand scelta (o Normale) la spunta di Furto di Agile Hand c\'è', () => {
        const base = build([featEntry('agile-hand'), featEntry('larcenous-hand', 8)]);
        const tick = (c: Character) => getOptionalRollModifiers(c, 'skill-thievery').filter(m => m.source === 'Agile Hand');
        expect(tick(base)).toHaveLength(1);
        const chosen = setSpellModification(base, spell('Telekinetic Hand'), 'larcenous-hand');
        expect(chosen.spellModification).toEqual({ 'telekinetic-hand': 'larcenous-hand' });
        expect(tick(chosen)).toHaveLength(1);
    });
});
