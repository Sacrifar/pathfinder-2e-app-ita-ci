/**
 * Effetti di fortuna e sfortuna attivabili (lotto «effetti di fortuna»): gli effetti della libreria con RollTwice che un personaggio può avere
 * addosso. Acceso l'effetto, il tiro del suo selettore offre la spunta «tira due volte»; armata, il tiro lancia due d20 e tiene il migliore
 * (fortuna) o il peggiore (sfortuna); una fortuna e una sfortuna si annullano; un effetto di un solo uso si spegne quando il tiro consuma la spunta.
 * Regole di gioco: Player Core, «Fortune and misfortune».
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { effectNameIt, getEffectByName, getEffectLibrary, type EffectDef } from '../data/effectLibrary';
import { loadContentTranslations } from '../data/i18n';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { generalPanelModifiers, getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getSuggestedEffects } from './effectSuggestions';
import { recalculateCharacter } from './characterRecalculator';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from './effectInstances';
import { collectSituationalEffects, listOptionalRollModifiers, modifierAppliesToRoll, type OptionalRollModifier } from './situationalEffects';
import { buildSaveRollDegree } from './saveRollDegree';
import { applyArmedModifiers, clearArmedModifiers, getArmedModifiers, setArmedModifier } from './optionalRollStore';
import { buildCheckRollDegree, staticCheckDegreeRules } from './checkRollDegree';
import { rollTwiceOf } from './rollTwice';
import { armedTicksOfGoneEffects, effectsSpentBy, spendEffects } from './spentEffects';
import { describeActiveEffect } from './effectDescribe';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';

type Keep = 'higher' | 'lower';
interface Row {
    name: string;
    keep: Keep;
    /** Selettori dei tiri su cui l'effetto è una spunta (selettori «di tiro» della scheda) */
    applies: string[];
    /** Tiri su cui NON deve comparire */
    notApplies: string[];
    /** Scelta dell'effetto (ChoiceSet): flag -> valore */
    pick?: Record<string, string>;
    /** Le condizioni da confermare sul tiro (atomi) */
    conditions?: string[];
    /** Si spegne quando il tiro consuma la spunta */
    oneUse: boolean;
    /** L'effetto è subìto (maledizione, incantesimo di un nemico): `received` nella libreria */
    received?: boolean;
}

const SAVES = ['fortitude', 'reflex', 'will'];
const row = (r: Row): Row => r;
const ROWS: Row[] = [
    // Incantesimi
    row({ name: 'Sure Strike', keep: 'higher', applies: ['attack'], notApplies: ['will', 'skill-athletics', 'perception'], oneUse: true }),
    row({ name: 'True Target', keep: 'higher', applies: ['attack'], notApplies: ['will', 'skill-athletics'], conditions: ['target:mark:true-target'], oneUse: true }),
    row({ name: 'Bit of Luck', keep: 'higher', applies: SAVES, notApplies: ['attack', 'skill-athletics', 'perception'], oneUse: true }),
    row({ name: "Loremaster's Etude", keep: 'higher', applies: ['skill-society', 'skill-arcana'], notApplies: ['will', 'attack', 'perception'], conditions: ['action:recall-knowledge'], oneUse: true }),
    row({ name: 'Ill Omen', keep: 'lower', applies: ['attack', 'skill-athletics'], notApplies: ['will', 'perception'], pick: { illOmen: 'failure' }, oneUse: true, received: true }),
    row({ name: 'Albatross Curse (Failure)', keep: 'lower', applies: ['will'], notApplies: ['fortitude', 'reflex', 'attack'], oneUse: true, received: true }),
    row({ name: 'Albatross Curse (Critical Failure)', keep: 'lower', applies: ['will'], notApplies: ['fortitude', 'reflex', 'attack'], oneUse: true, received: true }),
    row({ name: 'Discomfiting Whispers', keep: 'lower', applies: ['attack'], notApplies: ['will', 'skill-athletics'], oneUse: true, received: true }),
    row({ name: 'Expel Maelstrom (Misfortune)', keep: 'lower', applies: [...SAVES, 'skill-athletics'], notApplies: ['attack', 'perception'], oneUse: true, received: true }),
    // (Outcast's Curse, Sage's Curse e Ill Omen «Critical Failure» valgono per OGNI tiro del loro selettore e senza condizioni: si applicano da soli, tabella AUTO sotto)
    // Talenti e azioni
    // Effetti che l'autore sceglie per un ALTRO (un alleato, «la prossima creatura diversa da te»): `received`, mai suggeriti a chi ha il talento
    row({ name: 'Bless Ally', keep: 'higher', applies: ['will'], notApplies: ['fortitude', 'reflex', 'attack'], oneUse: true, received: true }),
    row({ name: 'Fortunate Blow', keep: 'higher', applies: ['attack'], notApplies: ['will', 'skill-athletics'], conditions: ['target:mark:fortunate-blow'], oneUse: true, received: true }),
    row({ name: 'Guide the Timeline', keep: 'higher', applies: ['attack', 'skill-athletics'], notApplies: ['will', 'perception'], pick: { 'guide-the-timeline': 'fortune' }, oneUse: true, received: true }),
    row({ name: 'Guide the Timeline', keep: 'lower', applies: ['attack', 'skill-athletics'], notApplies: ['will', 'perception'], pick: { 'guide-the-timeline': 'misfortune' }, oneUse: true, received: true }),
    row({ name: 'Guided by the Stars', keep: 'higher', applies: ['skill-athletics', 'skill-stealth'], notApplies: ['will', 'attack'], pick: { effectGuidedByTheStars: 'skill-check' }, oneUse: true }),
    row({ name: 'Guided by the Stars', keep: 'higher', applies: SAVES, notApplies: ['skill-athletics', 'attack'], pick: { effectGuidedByTheStars: 'saving-throw' }, oneUse: true }),
    row({ name: 'Guiding Words', keep: 'higher', applies: ['attack'], notApplies: ['will', 'skill-athletics'], oneUse: true, received: true }),
    row({ name: 'Inspired Stratagem', keep: 'higher', applies: ['attack', 'skill-athletics'], notApplies: ['will', 'perception'], oneUse: true, received: true }),
    row({ name: 'Roll the Bones of Fate (Good)', keep: 'higher', applies: ['attack', 'skill-athletics'], notApplies: ['will', 'perception'], oneUse: true }),
    row({ name: 'Tap the Past', keep: 'higher', applies: ['skill-society', 'skill-occultism'], notApplies: ['will', 'attack'], conditions: ['action:recall-knowledge'], oneUse: true }),
    row({ name: 'The Truth As I See It', keep: 'higher', applies: ['skill-deception'], notApplies: ['skill-athletics', 'will', 'attack'], conditions: ['action:lie'], oneUse: true }),
    row({ name: 'Wish for Luck', keep: 'higher', applies: ['attack', 'will', 'skill-athletics'], notApplies: ['perception'], oneUse: true }),
    // Oggetti
    row({ name: 'Bottled Omen', keep: 'higher', applies: SAVES, notApplies: ['attack', 'skill-athletics'], oneUse: true }),
    row({ name: 'Whispering Staff (Ally)', keep: 'higher', applies: ['will'], notApplies: ['attack'], conditions: ['item:trait:mental'], oneUse: false }),
];

/** Esclusi di proposito (docs/report/sf2-effetti-fortuna.md): nessuna voce della libreria con questi nomi */
const EXCLUDED = [
    'Chosen Ward', 'Cinder Gaze', 'Deck of Destiny','Instinct Crown', 'Sash of Books (Recall Knowledge)', 'Critical Moment', 'Strike True',
    'Lesson of the Splintered Aegis', 'Combat Premonition', 'Fluttering Distraction', 'Lepidstadt Surgeon Dedication (Stop Bleeding)',
];

const fighter = getClassIdByName('Fighter')!;
const build = (def: EffectDef, pick?: Record<string, string>): { character: Character; instanceId: string } => {
    const id = `inst-${def.id}`;
    const choices = { ...defaultEffectChoices(def), ...(pick ?? {}) };
    const character = recalculateCharacter({ ...createEmptyCharacter(), classId: fighter, level: 10, activeEffects: [createActiveEffect(def, id, { rank: defaultEffectRank(def), choices })] } as Character);
    return { character, instanceId: id };
};
const ticksOf = (c: Character, def: EffectDef): OptionalRollModifier[] => listOptionalRollModifiers(c).filter(m => m.rollTwice && m.source === def.name);
const label = (r: Row) => `${r.name}${r.pick ? ` [${Object.values(r.pick).join(',')}]` : ''}`;

afterEach(() => clearArmedModifiers());

describe('effetti di fortuna e sfortuna: ogni regola RollTwice della libreria con selettore letto diventa una voce (lotto E2)', () => {
    // Un effetto con selettore che il tiro non legge (iniziativa, recupero) non e' coperto: Orchard's Endurance, ignorato con motivo in ruleCoverage.json
    const withRule = getEffectLibrary().filter(e => e.rules.some(r => (r as { key?: string }).key === 'RollTwice'));
    it('la libreria ha gli effetti con RollTwice (nessuno sparisce senza che il rilevatore K16 lo veda)', () => {
        expect(withRule.length).toBeGreaterThanOrEqual(20);
    });
    it.each(withRule.map(e => [e.name, e] as const))('%s: acceso con le scelte predefinite offre una spunta o si applica da solo, mai nulla', (_n, def) => {
        const selectors = def.rules.filter(r => (r as { key?: string }).key === 'RollTwice').flatMap(r => [(r as { selector?: unknown }).selector].flat()).filter((s): s is string => typeof s === 'string');
        const read = selectors.some(s => ['attack', 'attack-roll', 'saving-throw', 'will', 'skill-check', 'deception', 'diplomacy', 'intimidation', 'performance', 'arcana', 'occultism', 'society', 'lore-skill-check', 'perception'].includes(s));
        // Commanding Draw: the selector is the picked weapon's, read by that Strike (weaponChoiceEffects.lasciatiFuori.test.ts)
        if (!read) { expect(["Orchard's Endurance", 'Commanding Draw']).toContain(def.name); return; }
        // un ramo per ogni scelta: la scelta predefinita puo' mostrare solo un ramo (Ill Omen, Guide the Timeline, Guided by the Stars)
        const { character } = build(def);
        const offered = ticksOf(character, def).length > 0 || collectSituationalEffects(character).staticRollTwice.some(e => e.source.name === def.name);
        const picks = (def.choices ?? []).length > 0;
        expect(offered || picks, `${def.name}: nessuna spunta e nessuna applicazione da sola`).toBe(true);
    });
});

describe('effetti di fortuna e sfortuna: libreria', () => {
    it.each(ROWS.map(r => [label(r), r] as const))('%s: è nella libreria, con il flag `received` giusto', (_n, r) => {
        const def = getEffectByName(r.name);
        expect(def, `${r.name} manca dalla libreria`).toBeTruthy();
        expect(def!.received === true).toBe(r.received === true);
    });
    it('gli effetti esclusi (tabella del report) non sono nella libreria', () => {
        const names = new Set(getEffectLibrary().map(e => e.name));
        expect(EXCLUDED.filter(n => names.has(n) && n !== 'Orchard\'s Endurance')).toEqual([]);
    });
});

describe.each(ROWS.map(r => [label(r), r] as const))('%s', (_n, r) => {
    it('acceso: la spunta «tira due volte» compare sui tiri del suo selettore e non sugli altri', () => {
        const def = getEffectByName(r.name)!;
        const { character } = build(def, r.pick);
        const ticks = ticksOf(character, def);
        expect(ticks.length, 'una spunta (o due per Whispering Staff)').toBeGreaterThan(0);
        expect(ticks.every(m => m.rollTwice === r.keep)).toBe(true);
        for (const sel of r.applies) expect(ticks.some(m => modifierAppliesToRoll(m, [sel])), `${r.name} su ${sel}`).toBe(true);
        for (const sel of r.notApplies) expect(ticks.some(m => modifierAppliesToRoll(m, [sel])), `${r.name} NON su ${sel}`).toBe(false);
        if (r.conditions) expect(ticks.some(m => JSON.stringify(m.conditions) === JSON.stringify(r.conditions))).toBe(true);
        else expect(ticks.every(m => m.conditions.length === 0)).toBe(true);
    });

    it('armata: il tiro tira due volte (migliore per la fortuna, peggiore per la sfortuna); non armata il tiro è normale', () => {
        const def = getEffectByName(r.name)!;
        const { character } = build(def, r.pick);
        const sel = r.applies[0];
        // non armata: tiro normale
        expect(rollTwiceOf(applyArmedModifiers(sel, 10, []).used)).toBeUndefined();
        const tick = ticksOf(character, def).find(m => modifierAppliesToRoll(m, [sel]))!;
        setArmedModifier(tick, true);
        const armed = applyArmedModifiers(sel, 10, []);
        expect(armed.used.map(m => m.id)).toContain(tick.id);
        expect(armed.modifier).toBe(10);
        expect(rollTwiceOf(armed.used)).toBe(r.keep);
        expect(buildCheckRollDegree(armed.used, 'dc').rollTwice).toBe(r.keep);
    });

    it('annullamento: con una spunta del segno opposto sullo stesso tiro il tiro è normale (Player Core)', () => {
        const def = getEffectByName(r.name)!;
        const { character } = build(def, r.pick);
        const sel = r.applies[0];
        const tick = ticksOf(character, def).find(m => modifierAppliesToRoll(m, [sel]))!;
        const opposite: OptionalRollModifier = { ...tick, id: 'test:opposite', name: 'Opposite', source: 'Opposite', rollTwice: r.keep === 'higher' ? 'lower' : 'higher', conditions: [] };
        setArmedModifier(tick, true);
        setArmedModifier(opposite, true);
        const armed = applyArmedModifiers(sel, 10, []);
        expect(rollTwiceOf(armed.used)).toBeUndefined();
        expect(armed.labelSuffix).toMatch(/cancel out/);
    });

    it(r.oneUse ? 'un solo uso: si spegne quando il tiro consuma la spunta' : 'non è di un solo uso: il tiro che consuma la spunta non spegne l\'effetto', () => {
        const def = getEffectByName(r.name)!;
        const { character, instanceId } = build(def, r.pick);
        const sel = r.applies[0];
        const tick = ticksOf(character, def).find(m => modifierAppliesToRoll(m, [sel]))!;
        setArmedModifier(tick, true);
        const spent = effectsSpentBy(applyArmedModifiers(sel, 10, []).used);
        if (r.oneUse) {
            expect(spent).toEqual([instanceId]);
            const after = spendEffects(character, spent);
            expect(after.activeEffects ?? []).toEqual([]);
            expect(ticksOf(after, def)).toEqual([]);
        } else {
            expect(spent).toEqual([]);
        }
    });
});

/**
 * Effetti che durano e valgono per OGNI tiro del loro selettore, senza condizioni (maledizioni, Ill Omen «Critical Failure»): accenderli è già la scelta
 * del giocatore, quindi si applicano da soli (come `staticDegree`: un solo punto, `staticDegreeRulesFor`); nessuna spunta da armare, non si spengono.
 */
interface AutoRow { name: string; keep: Keep; applies: string[]; notApplies: string[]; pick?: Record<string, string> }
const AUTO: AutoRow[] = [
    { name: "Outcast's Curse (Failure)", keep: 'lower', applies: ['skill-deception', 'skill-diplomacy', 'skill-intimidation', 'skill-performance'], notApplies: ['skill-athletics', 'will', 'attack', 'perception'] },
    { name: "Outcast's Curse (Success)", keep: 'lower', applies: ['skill-deception', 'skill-diplomacy', 'skill-intimidation', 'skill-performance'], notApplies: ['skill-athletics', 'will', 'attack', 'perception'] },
    { name: "Sage's Curse (Failure)", keep: 'lower', applies: ['skill-arcana', 'skill-occultism', 'skill-society', 'skill-sailing-lore'], notApplies: ['skill-athletics', 'will', 'attack', 'perception'], pick: { 'sages-curse-result': 'failure' } },
    { name: "Sage's Curse (Success)", keep: 'lower', applies: ['skill-arcana', 'skill-occultism', 'skill-society', 'skill-sailing-lore'], notApplies: ['skill-athletics', 'will', 'attack', 'perception'] },
    { name: 'Ill Omen', keep: 'lower', applies: ['attack', 'skill-athletics', 'skill-stealth'], notApplies: ['will', 'perception', 'fortitude'], pick: { illOmen: 'critical-failure' } },
];
const autoLabel = (r: AutoRow) => `${r.name}${r.pick ? ` [${Object.values(r.pick).join(',')}]` : ''}`;

describe.each(AUTO.map(r => [autoLabel(r), r] as const))('applicato da solo: %s', (_n, r) => {
    it('è nella libreria come effetto subìto e NON offre una spunta', () => {
        const def = getEffectByName(r.name)!;
        expect(def?.received).toBe(true);
        expect(ticksOf(build(def, r.pick).character, def)).toEqual([]);
    });
    it('acceso: ogni tiro del suo selettore tira due volte e tiene il peggiore, gli altri tiri no', () => {
        const def = getEffectByName(r.name)!;
        const { character } = build(def, r.pick);
        for (const sel of r.applies) expect(buildCheckRollDegree([], 'dc', staticCheckDegreeRules(character, sel)).rollTwice, `${r.name} su ${sel}`).toBe(r.keep);
        for (const sel of r.notApplies) expect(buildCheckRollDegree([], 'dc', staticCheckDegreeRules(character, sel)).rollTwice, `${r.name} NON su ${sel}`).toBeUndefined();
    });
    it('è di durata: un tiro che consuma una spunta armata sullo stesso selettore NON spegne l\'effetto, e la sfortuna resta dopo il tiro', () => {
        const def = getEffectByName(r.name)!;
        const { character } = build(def, r.pick);
        const sel = r.applies[0];
        // arma una spunta (di un'altra fonte) sullo stesso tiro: il tiro la consuma, l'effetto di durata non deve spegnersi
        const other: OptionalRollModifier = { id: 'test:other', name: 'Other', bonus: 0, bonusType: 'untyped', selectors: [sel], conditions: [], source: 'Other', rollTwice: 'higher' };
        setArmedModifier(other, true);
        const used = applyArmedModifiers(sel, 10, []).used;
        expect(used.map(m => m.id)).toEqual(['test:other']);
        expect(effectsSpentBy(used)).toEqual([]);
        const after = spendEffects(character, effectsSpentBy(used));
        expect(after).toBe(character);
        expect((after.activeEffects ?? []).map(e => e.effectId)).toEqual([def.id]);
        // dopo il tiro l'effetto dà ancora la sfortuna da solo
        expect(buildCheckRollDegree([], 'dc', staticCheckDegreeRules(after, sel)).rollTwice).toBe(r.keep);
    });
    it('una fortuna armata sullo stesso tiro si annulla con la sfortuna dell\'effetto: tiro normale (e il tiro lo dice)', () => {
        const def = getEffectByName(r.name)!;
        const { character } = build(def, r.pick);
        const sel = r.applies[0];
        const fortune: OptionalRollModifier = { id: 'test:fortune', name: 'Fortune', bonus: 0, bonusType: 'untyped', selectors: [sel], conditions: [], source: 'Fortune', rollTwice: 'higher' };
        setArmedModifier(fortune, true);
        const armed = applyArmedModifiers(sel, 10, []);
        const degree = buildCheckRollDegree(armed.used, 'dc', staticCheckDegreeRules(character, sel));
        expect(degree.rollTwice).toBeUndefined();
        expect(degree.rollTwiceCancelled).toBe(true);
    });
    it('una seconda sfortuna armata non aggiunge un terzo dado: sempre due d20, il peggiore', () => {
        const def = getEffectByName(r.name)!;
        const { character } = build(def, r.pick);
        const sel = r.applies[0];
        const misfortune: OptionalRollModifier = { id: 'test:misfortune', name: 'Misfortune', bonus: 0, bonusType: 'untyped', selectors: [sel], conditions: [], source: 'Misfortune', rollTwice: 'lower' };
        setArmedModifier(misfortune, true);
        const degree = buildCheckRollDegree(applyArmedModifiers(sel, 10, []).used, 'dc', staticCheckDegreeRules(character, sel));
        expect(degree.rollTwice).toBe('lower');
    });
});

describe.each(ROWS.map(r => [label(r), r] as const))('una sola sfortuna / fortuna: %s (con spunta) non è anche applicato da solo', (_n, r) => {
    it('nessuna regola statica «tira due volte» sui suoi selettori (né sul tiro d\'attacco, né sulle salvezze): il tiro non è raddoppiato senza armare la spunta', () => {
        const def = getEffectByName(r.name)!;
        const { character } = build(def, r.pick);
        for (const sel of r.applies) {
            expect(staticCheckDegreeRules(character, sel).filter(s => s.rollTwice), `${r.name} su ${sel}`).toEqual([]);
            expect(buildCheckRollDegree([], 'dc', staticCheckDegreeRules(character, sel)).rollTwice).toBeUndefined();
        }
        for (const save of SAVES) expect(buildSaveRollDegree(character, save as 'fortitude', []).rollTwice, `${r.name} salvezza ${save}`).toBeUndefined();
        expect(collectSituationalEffects(character).staticRollTwice).toEqual([]);
    });
});

describe('guardia di setArmedModifier', () => {
    it('una spunta inesistente non entra nello store (e non rompe i tiri che lo leggono)', () => {
        setArmedModifier(undefined as never, true);
        expect(getArmedModifiers()).toEqual([]);
        expect(applyArmedModifiers('attack', 10, []).used).toEqual([]);
    });
});

describe('applicato da solo: l\'effetto spento', () => {
    it('effetto spento: niente più doppio tiro', () => {
        const def = getEffectByName("Outcast's Curse (Success)")!;
        const { character, instanceId } = build(def);
        expect(buildCheckRollDegree([], 'dc', staticCheckDegreeRules(character, 'skill-deception')).rollTwice).toBe('lower');
        const off = spendEffects(character, [instanceId]);
        expect(buildCheckRollDegree([], 'dc', staticCheckDegreeRules(off, 'skill-deception')).rollTwice).toBeUndefined();
    });
});

describe('attacchi: il percorso reale è la scheda dell\'arma (id delle spunte riscritti per arma)', () => {
    const longsword = () => getWeapons().find(w => w.name === 'Longsword')!;
    it('Sure Strike: la spunta sta sulla scheda dell\'arma con rollTwice ed endsEffect, armata dà l\'istanza da spegnere, non è nel pannello generale', () => {
        const def = getEffectByName('Sure Strike')!;
        const { character, instanceId } = build(def);
        const tick = getWeaponOptionalModifiers(character, longsword(), undefined, undefined, 'w1').find(m => m.rollTwice && m.source === 'Sure Strike')!;
        expect(tick).toBeTruthy();
        expect(tick.rollTwice).toBe('higher');
        expect(tick.endsEffect).toBe(instanceId);
        expect(generalPanelModifiers(listOptionalRollModifiers(character)).some(m => m.rollTwice)).toBe(false);
        setArmedModifier(tick, true);
        const armed = applyArmedModifiers('attack', 15, [], 'w1');
        expect(rollTwiceOf(armed.used)).toBe('higher');
        expect(effectsSpentBy(armed.used)).toEqual([instanceId]);
    });
    it('Wish for Luck (attacchi + salvezze + abilità): sta nel pannello generale e anche sulla scheda dell\'arma, con lo stesso endsEffect', () => {
        const def = getEffectByName('Wish for Luck')!;
        const { character, instanceId } = build(def);
        expect(generalPanelModifiers(listOptionalRollModifiers(character)).some(m => m.rollTwice && m.source === 'Wish for Luck')).toBe(true);
        const onWeapon = getWeaponOptionalModifiers(character, longsword(), undefined, undefined, 'w1').find(m => m.rollTwice && m.source === 'Wish for Luck')!;
        expect(onWeapon.endsEffect).toBe(instanceId);
    });
});

describe('fortuna e sfortuna reali sulla stessa salvezza (Player Core)', () => {
    const two = (a: string, b: string) => {
        const da = getEffectByName(a)!;
        const db = getEffectByName(b)!;
        const character = recalculateCharacter({ ...createEmptyCharacter(), classId: fighter, level: 10, activeEffects: [createActiveEffect(da, 'ia', { rank: defaultEffectRank(da) }), createActiveEffect(db, 'ib', { rank: defaultEffectRank(db) })] } as Character);
        return { character, ta: ticksOf(character, da)[0], tb: ticksOf(character, db)[0] };
    };
    it('Albatross Curse (sfortuna) + Bless Ally (fortuna) armate sulla Volontà: tiro normale; entrambe consumate, entrambi gli effetti si spengono', () => {
        const { character, ta, tb } = two('Albatross Curse (Failure)', 'Bless Ally');
        setArmedModifier(ta, true);
        setArmedModifier(tb, true);
        const armed = applyArmedModifiers('will', 10, []);
        expect(rollTwiceOf(armed.used)).toBeUndefined();
        expect(armed.labelSuffix).toMatch(/cancel out/);
        expect(effectsSpentBy(armed.used).sort()).toEqual(['ia', 'ib']);
        expect(spendEffects(character, effectsSpentBy(armed.used)).activeEffects ?? []).toEqual([]);
    });
    it('due fortune armate (Bless Ally + Bit of Luck): un solo doppio tiro, ma tutte e due le spunte sono consumate (e gli effetti spenti)', () => {
        const { ta, tb } = two('Bless Ally', 'Bit of Luck');
        setArmedModifier(ta, true);
        setArmedModifier(tb, true);
        const armed = applyArmedModifiers('will', 10, []);
        expect(rollTwiceOf(armed.used)).toBe('higher');
        expect(effectsSpentBy(armed.used).sort()).toEqual(['ia', 'ib']);
    });
    it('Tap the Past: la spunta di grado (crit. fallimento → fallimento, successo → critico) è una spunta a parte, da armare insieme a quella di fortuna', () => {
        const def = getEffectByName('Tap the Past')!;
        const { character } = build(def);
        const mods = listOptionalRollModifiers(character).filter(m => m.source === def.name);
        expect(mods.filter(m => m.rollTwice)).toHaveLength(1);
        expect(mods.filter(m => m.degreeRule)).toHaveLength(1);
        // armata solo la fortuna: l'effetto si spegne comunque e la spunta di grado non si applica
        setArmedModifier(mods.find(m => m.rollTwice)!, true);
        const armed = applyArmedModifiers('skill-society', 10, []);
        expect(effectsSpentBy(armed.used)).toEqual([`inst-${def.id}`]);
        expect(armed.used.some(m => m.degreeRule)).toBe(false);
    });
});

describe('effetto spento a mano con la spunta armata', () => {
    it('armedTicksOfGoneEffects: la spunta armata di un effetto non più sulla scheda è da togliere (anche per gli effetti che durano)', () => {
        for (const name of ['Sure Strike', 'Whispering Staff (Ally)']) {
            const def = getEffectByName(name)!;
            const { character } = build(def);
            const tick = ticksOf(character, def)[0];
            expect(tick.fromEffect).toBe(`inst-${def.id}`);
            setArmedModifier(tick, true);
            expect(armedTicksOfGoneEffects(getArmedModifiers(), character)).toEqual([]);
            const off = spendEffects(character, [`inst-${def.id}`]);
            expect(armedTicksOfGoneEffects(getArmedModifiers(), off).map(m => m.id)).toEqual([tick.id]);
            clearArmedModifiers();
        }
    });
});

describe('suggerimenti: gli effetti scelti per un altro non sono mai suggeriti a chi ha il talento', () => {
    it('chi ha Guiding Words non riceve il suggerimento «Guiding Words» (è `received`), chi ha Guided by the Stars sì', () => {
        const withFeat = (slug: string) => recalculateCharacter({ ...createEmptyCharacter(), classId: fighter, level: 20, feats: [{ featId: getFeats().find(f => f.id === slug)!.rawId || slug, level: 5, source: 'class', slotType: 'class' }] } as Character);
        expect(getSuggestedEffects(withFeat('guiding-words')).map(s => s.def.name)).not.toContain('Guiding Words');
        expect(getSuggestedEffects(withFeat('guided-by-the-stars')).map(s => s.def.name)).toContain('Guided by the Stars');
    });
});

describe('nomi italiani: tutti già nelle traduzioni di incantesimi, talenti e oggetti (nessun termine nuovo), nessun qualificatore in inglese', () => {
    it('ogni effetto di fortuna e sfortuna ha un nome italiano e nessuno tiene «(Good)» o altre parole inglesi tra parentesi', async () => {
        await loadContentTranslations();
        const names = [...ROWS.map(r => r.name), ...AUTO.map(r => r.name)];
        for (const n of names) {
            const it = effectNameIt(getEffectByName(n)!);
            expect(it, n).toBeTruthy();
            expect(it, n).not.toMatch(/\((?:Good|Bad|Success|Failure|Critical Success|Critical Failure)\)/);
        }
        expect(effectNameIt(getEffectByName('Roll the Bones of Fate (Good)')!)).toBe('Lanciare le Ossa del Destino (Buono)');
    });
});

describe('elenco degli effetti attivi: la riga dell\'effetto di fortuna / sfortuna', () => {
    const tr = (dict: Record<string, string>) => (key: string) => dict[key] ?? key;
    const lines = (name: string, lang: 'en' | 'it', pick?: Record<string, string>) => {
        const def = getEffectByName(name)!;
        const { character } = build(def, pick);
        return describeActiveEffect(character, character.activeEffects![0], tr((lang === 'it' ? itDict : en) as Record<string, string>), lang);
    };
    // Riscritto dal lotto «fortuna incantesimi»: la nota «per un attacco con incantesimo tira due volte a mano» non c'è più, perché le 10 voci con selettore
    // d'attacco valgono anche per gli attacchi con incantesimo e con impulso (fortunaIncantesimi.test.ts, GlobalDiceDisplay.fortunaIncantesimi.dom.test.tsx)
    it('nessuna delle 10 voci con un selettore d\'attacco ha più la nota «solo i Colpi» / «due volte a mano», in en e it', () => {
        for (const name of ['Sure Strike', 'True Target', 'Fortunate Blow', 'Guiding Words', 'Inspired Stratagem', 'Roll the Bones of Fate (Good)', 'Guide the Timeline', 'Wish for Luck', 'Ill Omen', 'Discomfiting Whispers']) {
            const { character } = build(getEffectByName(name)!, name === 'Ill Omen' ? { illOmen: 'critical-failure' } : name === 'Guide the Timeline' ? { 'guide-the-timeline': 'fortune' } : undefined);
            const en_ = describeActiveEffect(character, character.activeEffects![0], tr(en as Record<string, string>), 'en');
            const it_ = describeActiveEffect(character, character.activeEffects![0], tr(itDict as Record<string, string>), 'it');
            expect(en_.some(l => /Strikes only|by hand/.test(l)), `${name} en`).toBe(false);
            expect(it_.some(l => /solo per i Colpi|a mano/.test(l)), `${name} it`).toBe(false);
        }
    });
    it('Sure Strike: «tira due volte, migliore» sugli attacchi e «si spegne dopo quel tiro» (una riga sola)', () => {
        expect(lines('Sure Strike', 'en')).toEqual([expect.stringMatching(/^roll twice, take the higher result – .*\(switches off after that roll\)$/)]);
        expect(lines('Sure Strike', 'it')).toEqual([expect.stringMatching(/^tira due volte, tieni il risultato migliore – .*\(si spegne dopo quel tiro\)$/)]);
    });
    it('un effetto che dura (Outcast\'s Curse): niente «si spegne», sfortuna con le abilità sociali nominate', () => {
        const [line] = lines("Outcast's Curse (Success)", 'it');
        expect(line).toMatch(/^tira due volte, tieni il risultato peggiore – /);
        expect(line).not.toMatch(/si spegne/);
        expect(line).toMatch(/Inganno|Diplomazia/);
    });
    it('una scelta (Guide the Timeline): solo la riga del ramo scelto', () => {
        expect(lines('Guide the Timeline', 'en', { 'guide-the-timeline': 'misfortune' }).filter(l => /^roll twice, take/.test(l))).toEqual([expect.stringMatching(/lower/)]);
        expect(lines('Guide the Timeline', 'en', { 'guide-the-timeline': 'fortune' }).filter(l => /^roll twice, take/.test(l))).toEqual([expect.stringMatching(/higher/)]);
    });
});

describe('spentEffects: spegnimento degli effetti di un solo uso', () => {
    it('effectsSpentBy: ogni istanza una volta sola, anche con due spunte dello stesso effetto; le altre spunte non contano', () => {
        const mk = (id: string, endsEffect?: string): OptionalRollModifier => ({ id, name: id, bonus: 0, bonusType: 'untyped', selectors: ['attack'], conditions: [], source: id, ...(endsEffect ? { endsEffect } : {}) });
        expect(effectsSpentBy([mk('a', 'i1'), mk('b', 'i1'), mk('c', 'i2'), mk('d')]).sort()).toEqual(['i1', 'i2']);
        expect(effectsSpentBy([])).toEqual([]);
    });
    it('spendEffects: toglie solo le istanze nominate, lascia le altre e ricalcola', () => {
        const a = getEffectByName('Sure Strike')!;
        const b = getEffectByName('Bless Ally')!;
        const c0 = recalculateCharacter({ ...createEmptyCharacter(), classId: fighter, level: 10, activeEffects: [createActiveEffect(a, 'ia', { rank: defaultEffectRank(a) }), createActiveEffect(b, 'ib')] } as Character);
        const c1 = spendEffects(c0, ['ia']);
        expect((c1.activeEffects ?? []).map(e => e.id)).toEqual(['ib']);
        expect(spendEffects(c0, [])).toBe(c0);
    });
});
