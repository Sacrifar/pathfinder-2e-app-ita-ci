/**
 * E3 punto 4: etichette leggibili e localizzate al posto di chiavi grezze ({item|...}, {actor|...}, {Item|Name})
 * e di stringhe inglesi nei modificatori situazionali e nelle resistenze degli archetipi.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects, listOptionalRollModifiers, resolveAtomChoices } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
import { formatRollAtom, formatRollAtoms } from './rollAtomLabel';
import { formatSelector, formatSelectors } from './selectorLabel';
import { definitionText } from './recalcDefenses';
import { localizeDefenseType } from './defenseTypeLabel';
import { resolveAtomEntityName } from '../hooks/useRollAtomFormatter';
import { loadContentTranslations } from '../data/i18n';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';

const tIt = (k: string) => (itDict as Record<string, string>)[k] ?? k;
const tEn = (k: string) => (enDict as Record<string, string>)[k] ?? k;
const ctxIt = { t: tIt, language: 'it' };

const wizard = classes.find(c => c.name === 'Wizard')!;
const feat = (name: string, level: number, choices?: string[]): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat not found: ${name}`);
    return { featId: f.rawId || f.id, level, source: 'class', ...(choices ? { choices } : {}) } as CharacterFeat;
};
const build = (feats: CharacterFeat[], level = 8): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: wizard.id, level, ancestryId: ancestries.find(a => a.name === 'Human')!.id, feats } as Character);

describe('riferimenti {item|...} negli atomi di predicato', () => {
    it("risolve la scelta fatta (Spellmaster's Resilience: tradizione)", () => {
        const atom = '{item|flags.system.rulesSelections.featSpellmastersResilience}';
        expect(resolveAtomChoices(atom, { featSpellmastersResilience: 'arcane' })).toBe('arcane');
        // scelta non fatta: il riferimento resta, il formatter lo scarta
        expect(resolveAtomChoices(atom, {})).toBe(atom);
        expect(formatRollAtom(atom, ctxIt)).toBe('');
        expect(formatRollAtoms([atom, 'action:coerce'], ctxIt)).not.toContain('{');
    });

    it("Spellmaster's Resilience: la condizione mostra la tradizione, mai la chiave grezza", () => {
        const ch = build([feat('Spellmaster Dedication', 2), feat("Spellmaster's Resilience", 8, ['arcane'])]);
        const mod = listOptionalRollModifiers(ch).find(m => m.source === "Spellmaster's Resilience");
        expect(mod).toBeDefined();
        expect(mod!.conditions).toEqual(['arcane']);
        const label = formatRollAtoms(mod!.conditions, { ...ctxIt, entityName: (k, s) => (k === 'knownTrait' && s === 'arcane' ? 'Arcano' : undefined) }, mod!.source);
        expect(label).toBe('Arcano');
    });

    it('Vindicator Dedication: divinita e preda hanno un testo IT, senza graffe', () => {
        const ch = build([feat('Vindicator Dedication', 2)], 2);
        const mod = listOptionalRollModifiers(ch).find(m => m.source === 'Vindicator Dedication');
        expect(mod).toBeDefined();
        const label = formatRollAtoms(mod!.conditions, ctxIt, mod!.source);
        expect(label).not.toMatch(/[{}|]/);
        expect(label).toContain('Il bersaglio venera la tua divinità');
        expect(label).toContain('Bersaglio marcato: Preda cacciata');
        expect(label).not.toContain('Hunted');
    });
});

describe('tipo di danno non risolto (Secrets of Steel)', () => {
    // Dal lotto R5 il +1d8 sul critico di Secrets of Steel è la spunta di bespellStrikes.ts (con il tipo di Colpi Incantati, forza di default): la riga generica della regola del talento
    // (`{actor|flags.system.bespellStrikesDamage}`, tipo variabile) non esiste più (FEATS_WITH_TICK_ELSEWHERE) e nessun testo della spunta mostra un riferimento grezzo.
    it('la riga generica della regola non esiste più, nemmeno con l\'interruttore acceso', () => {
        for (const on of [false, true]) {
            const base = build([feat('War Mage Dedication', 2), feat('Secrets of Steel', 6)], 6);
            const ch = on ? setSituationToggle(base, 'self:effect:bespell-strikes', true) : base;
            const eff = collectSituationalEffects(ch);
            const generic = [...eff.groups.flatMap(g => g.effects), ...eff.unresolved, ...eff.rollModifiers].filter(e => e.source.name === 'Secrets of Steel');
            expect(generic, `interruttore ${on ? 'acceso' : 'spento'}`).toEqual([]);
            expect(listOptionalRollModifiers(ch).filter(m => m.source === 'Secrets of Steel' && m.dice)).toEqual([]);
        }
    });
    it('la spunta di Colpi Incantati / Secrets of Steel non mostra {…}: il tipo è risolto (forza) in inglese e in italiano', () => {
        const ch = build([feat('War Mage Dedication', 2), feat('Bespell Strikes', 4), feat('Secrets of Steel', 6)], 6);
        const ticks = getWeaponOptionalModifiers(ch, getWeapons().find(w => w.name === 'Longsword')!, undefined, undefined, 'k-1').filter(m => /bespell-strikes/.test(m.id));
        expect(ticks).toHaveLength(2);
        for (const m of ticks) {
            for (const text of [m.name, m.nameIt ?? '', m.source, m.sourceIt ?? '', m.reminderText ?? '', m.reminderTextIt ?? '', m.diceType ?? '', ...m.conditions.map(a => formatRollAtom(a, ctxIt))]) {
                expect(text).not.toMatch(/[{}|]/);
            }
            expect(m.diceType).toBe('force');
        }
    });
});

describe('selettori situazionali localizzati', () => {
    it.each([
        ['melee-strike-damage', 'Danni dei Colpi in mischia'],
        ['unarmed-damage', "Danni degli attacchi senz'armi"],
        ['weapon-damage', 'Danni delle armi'],
        ['melee-damage', 'Danni in mischia'],
        ['spell-attack', 'Attacco con incantesimo'],
        ['check', 'Prove'],
        ['fly-speed', 'Velocità di volo'],
        ['jaws-attack', 'Attacco con le mascelle'],
        ['will-dc', 'CD su Volontà'],
    ])('%s -> %s', (selector, expected) => {
        expect(formatSelector(selector, { t: tIt })).toBe(expected);
    });

    it('selettori di armi specifiche e gruppi non restano grezzi', () => {
        expect(formatSelector('spectral-dagger-damage', { t: tIt })).toBe('Danni: Pugnale Spettrale');
        expect(formatSelector('bow-group-attack-roll', { t: tIt })).toBe('Tiri per colpire con armi del gruppo: Archi');
    });

    it('un selettore con riferimento a una scelta non viene mostrato', () => {
        expect(formatSelectors(['{item|id}-damage', 'damage'], { t: tIt })).toBe('Danni');
    });
});

describe('atomi di predicato propri del talento e atomi nudi', () => {
    it("scarta l'opzione del talento stesso anche con suffisso (Agile Hand, Winged Warrior)", () => {
        expect(formatRollAtoms(['agile-hand-penalty', 'action:pick-a-lock'], ctxIt, 'Agile Hand')).not.toContain('Penalty');
        expect(formatRollAtoms(['winged-warrior-dedication-fly-bonus'], ctxIt, 'Winged Warrior Dedication')).toBe('');
    });

    it('atomi nudi: dizionario, talento per slug, tratto noto', () => {
        const ctx = { ...ctxIt, entityName: (k: string, s: string) => (k === 'feat' && s === 'duelists-edge' ? 'Vantaggio del Duellante' : k === 'knownTrait' && s === 'necromancy' ? 'Necromanzia' : undefined) };
        expect(formatRollAtom('duelists-edge', ctx)).toBe('Vantaggio del Duellante');
        expect(formatRollAtom('necromancy', ctx)).toBe('Necromanzia');
        expect(formatRollAtom('spirit-warrior-spirit-damage', ctx)).toBe('Danni spirituali del Guerriero Spirituale');
        expect(formatRollAtom('terrain:forest', ctx)).toBe('Terreno: Foresta');
        expect(formatRollAtom('werecreature:werewolf', ctx)).toBe('Forma di mannaro: Lupo mannaro');
    });

    it('stesse chiavi in inglese e italiano per i nuovi testi', () => {
        for (const key of Object.keys(itDict)) {
            if (/^(situational\.(situation|terrain|mark|werecreature|devilForm|speedType|senseType)\.|defense\.(pattern|custom)\.)/.test(key)) {
                expect(Object.prototype.hasOwnProperty.call(enDict, key), key).toBe(true);
            }
        }
    });
});

describe('resistenze personalizzate (Defense panel)', () => {
    it('definition con "not damage:type:{actor|flag}" (Only My Doom May Claim Me) usa il tipo maledetto', () => {
        const definition = [{ or: ['item:type:melee', 'item:type:weapon'] }, { not: 'damage:type:{actor|flags.system.warriorOfLegendCursedWeakness}' }];
        expect(definitionText(definition, { 'system.warriorOfLegendCursedWeakness': 'Fire' })).toBe('weapon damage other than fire');
        expect(definitionText(definition, {})).toBeUndefined();
    });

    it('Scholarly Defense: danni fisici da aberrazioni e melme (nessun {Item|Name})', () => {
        const definition = ['damage:category:physical', 'melee', { or: ['origin:trait:aberration', 'origin:trait:ooze'] }];
        expect(definitionText(definition)).toBe('physical damage from aberration/ooze');
    });

    it('localizza le frasi in IT e EN', () => {
        expect(localizeDefenseType('weapon damage other than fire', tIt, 'it')).toBe('Danni delle armi diversi da fuoco');
        expect(localizeDefenseType('physical damage from aberration/ooze', tIt, 'it')).toBe('Danni fisici da aberrazione / melma');
        expect(localizeDefenseType('physical damage from aberration/ooze', tEn, 'en')).toBe('Physical damage from aberration / ooze');
        expect(localizeDefenseType('fire damage', tIt, 'it')).toBe('Danni da fuoco');
        expect(localizeDefenseType('damage from fire effects', tIt, 'it')).toBe('Danni da effetti fuoco');
        expect(localizeDefenseType('damage from fire effects', tEn, 'en')).toBe('Damage from fire effects');
        expect(localizeDefenseType('inhaled poisons', tIt, 'it')).toBe('Veleni inalati');
        expect(localizeDefenseType('haunts / spirits', tIt, 'it')).toBe('Infestazioni e spiriti');
        expect(localizeDefenseType('fire', tIt, 'it')).toBe('Fuoco');
        expect(localizeDefenseType('something-else', tIt, 'it')).toBe('something else');
    });
});

describe('atomi rari di taglia e azioni con nome solo nei JSON di contenuto (E3 punto 4)', () => {
    it('self:size:N / target:size: taglie localizzate, mai il numero grezzo', () => {
        expect(formatRollAtom('self:size:0', ctxIt)).toBe('Tua taglia: Minuscola');
        expect(formatRollAtom('target:size:5', ctxIt)).toBe('Taglia del bersaglio: Mastodontica');
        expect(formatRollAtom('target:size', ctxIt)).toBe('Taglia del bersaglio');
        expect(formatRollAtom('self:size:1', { t: tEn, language: 'en' })).toBe('Your size: Small');
        expect(formatRollAtom('target:size:5', { t: tEn, language: 'en' })).toBe('Target size: Gargantuan');
    });
    it('Kaiju Defense Oath: nessuna condizione e solo un numero', () => {
        const ch = build([feat('Kaiju Defense Oath', 2)], 2);
        const mods = listOptionalRollModifiers(ch).filter(m => m.source === 'Kaiju Defense Oath');
        for (const m of mods) {
            for (const label of m.conditions.map(c => formatRollAtom(c, ctxIt))) expect(label).not.toMatch(/^\d+$/);
        }
    });
    it('Identify Magic (Eldritch Researcher): nome italiano dall\'elenco delle azioni di contenuto', async () => {
        await loadContentTranslations();
        expect(resolveAtomEntityName('action', 'identify-magic', 'it', tIt)).toBe('Identificare Magia');
        expect(resolveAtomEntityName('action', 'identify-magic', 'en', tEn)).toBe('Identify Magic');
        expect(formatRollAtom('action:identify-magic', { ...ctxIt, entityName: (k, s) => resolveAtomEntityName(k, s, 'it', tIt) })).toBe('Azione: Identificare Magia');
    });
});
