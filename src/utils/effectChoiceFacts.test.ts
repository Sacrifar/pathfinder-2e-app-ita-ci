/**
 * Fatti del personaggio nelle scelte degli effetti della libreria (lotto «scelte degli effetti»).
 *
 * «Effect: Parry» ha una scelta `parry-bonus-upgrade` (no/yes) con predicato `weapon-parry`: la RollOption che Defensive Armaments (Pistolero 2)
 * imposta sempre («If an appropriate weapon already has the parry trait, increase the circumstance bonus to AC it grants when used to parry from +1 to +2»).
 * Prima la scelta non compariva a nessuno (la scheda non passava i suoi fatti a `choiceApplies`) e una scelta salvata non contava mai.
 * Con i fatti: il Pistolero con Defensive Armaments vede la scelta e con «yes» la Parata da +2; chi non ha il talento no.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { getEffectByName, getEffectLibrary, type EffectDef } from '../data/effectLibrary';
import { defaultEffectChoices, effectChoicesComplete, normalizeEffectChoices, visibleEffectChoices } from './effectInstances';
import { effectChoiceFacts } from './effectChoiceFacts';
import { recalculateCharacter } from './characterRecalculator';
import { calculateConditionPenalties } from './conditionModifiers';
import { getAC } from './sheetStats';
import { collectSituationalEffects } from './situationalEffects';
import { describeActiveEffect } from './effectDescribe';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';

const none = calculateConditionPenalties([]);
const feat = (name: string, level?: number, byId = false): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: byId ? (f.rawId || f.id) : f.id, level: level ?? (Number(f.level) || 1), source: 'class', slotType: 'class' };
};
const parry = () => getEffectByName('Parry')!;
const build = (cls: string, level: number, feats: CharacterFeat[], choices?: Record<string, string>, on = true): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, feats,
        activeEffects: on ? [{ id: 'e0', effectId: parry().id, ...(choices ? { choices } : {}) }] : [],
    } as Character);
const gunslinger = (level: number, choices?: Record<string, string>, featLevel = 2, byId = false) => build('Gunslinger', level, [feat('Defensive Armaments', featLevel, byId)], choices);
const fighter = (level: number, choices?: Record<string, string>) => build('Fighter', level, [], choices);
const ac = (c: Character) => getAC(c, none);
const base = (level = 8) => ac(build('Gunslinger', level, [], undefined, false));
const tr = (dict: Record<string, string>) => (key: string) => dict[key] ?? key;

describe('i fatti del personaggio decidono se la scelta della Parata si chiede', () => {
    it('Pistolero con Defensive Armaments: la scelta `parry-bonus-upgrade` (no/yes) compare, senza fatti non compare (comportamento invariato)', () => {
        const c = gunslinger(8);
        const facts = effectChoiceFacts(c);
        expect(facts.has('weapon-parry')).toBe(true);
        expect(visibleEffectChoices(parry(), undefined, facts).map(ch => [ch.flag, ch.options.map(o => o.value)])).toEqual([['parry-bonus-upgrade', ['no', 'yes']]]);
        expect(visibleEffectChoices(parry(), undefined)).toEqual([]);
        expect(visibleEffectChoices(parry(), undefined, new Set())).toEqual([]);
    });

    it('Guerriero senza il talento: la scelta non compare, nemmeno passando i suoi fatti', () => {
        const facts = effectChoiceFacts(fighter(8));
        expect(facts.has('weapon-parry')).toBe(false);
        expect(visibleEffectChoices(parry(), undefined, facts)).toEqual([]);
        expect(defaultEffectChoices(parry(), facts)).toEqual({});
        expect(effectChoicesComplete(parry(), undefined, facts)).toBe(true);
    });

    it('default e completezza con i fatti: la scelta parte da «no» e senza una scelta valida l\'effetto non è completo', () => {
        const facts = effectChoiceFacts(gunslinger(8));
        expect(defaultEffectChoices(parry(), facts)).toEqual({ 'parry-bonus-upgrade': 'no' });
        expect(effectChoicesComplete(parry(), undefined, facts)).toBe(false);
        expect(effectChoicesComplete(parry(), { 'parry-bonus-upgrade': 'yes' }, facts)).toBe(true);
        expect(normalizeEffectChoices(parry(), { 'parry-bonus-upgrade': 'yes' }, facts)).toEqual({ 'parry-bonus-upgrade': 'yes' });
        expect(normalizeEffectChoices(parry(), { 'parry-bonus-upgrade': 'yes' })).toEqual({});
    });
});

describe('sulla scheda: la scelta salvata arriva ai calcoli (con «yes» la Parata dà +2)', () => {
    it('Pistolero con Defensive Armaments: Parata +1 senza scelta e con «no», +2 con «yes»', () => {
        expect(ac(gunslinger(8))).toBe(base() + 1);
        expect(ac(gunslinger(8, { 'parry-bonus-upgrade': 'no' }))).toBe(base() + 1);
        expect(ac(gunslinger(8, { 'parry-bonus-upgrade': 'yes' }))).toBe(base() + 2);
    });

    it('un secondo ricalcolo dà lo stesso risultato (idempotente) e l\'effetto spento non dà nulla', () => {
        const c = gunslinger(8, { 'parry-bonus-upgrade': 'yes' });
        expect(ac(recalculateCharacter(c))).toBe(ac(c));
        expect(ac(recalculateCharacter({ ...c, activeEffects: [] }))).toBe(base());
    });

    it('Guerriero con una scelta «yes» salvata a mano: +1 (la scelta non è chiesta, non conta)', () => {
        expect(ac(fighter(8, { 'parry-bonus-upgrade': 'yes' }))).toBe(ac(fighter(8)));
    });

    it('il talento salvato per slug o per _id dà lo stesso +2', () => {
        const yes = { 'parry-bonus-upgrade': 'yes' };
        expect(ac(gunslinger(8, yes, 2, false))).toBe(base() + 2);
        expect(ac(gunslinger(8, yes, 2, true))).toBe(base() + 2);
    });

    it('talento sopra il livello della scheda: +1; salendo di livello torna +2 (la scelta salvata non si cancella)', () => {
        const yes = { 'parry-bonus-upgrade': 'yes' };
        const low = gunslinger(1, yes, 2);
        expect(ac(low)).toBe(base(1) + 1);
        const up = recalculateCharacter({ ...low, level: 2 } as Character);
        expect(up.activeEffects?.[0].choices).toEqual(yes);
        expect(ac(up)).toBe(base(2) + 2);
    });

    it('nessun interruttore né riga in più nel pannello situazionale per Defensive Armaments (l\'immunità agli schizzi resta come prima)', () => {
        const withYes = collectSituationalEffects(gunslinger(8, { 'parry-bonus-upgrade': 'yes' }));
        const without = collectSituationalEffects(gunslinger(8));
        expect(withYes.groups.map(g => g.toggle)).toEqual(without.groups.map(g => g.toggle));
        expect(withYes.rollModifiers.map(e => e.id)).toEqual(without.rollModifiers.map(e => e.id));
        expect(withYes.unresolved.map(e => e.id)).toEqual(without.unresolved.map(e => e.id));
        expect(withYes.groups.map(g => g.toggle).filter(t => /weapon-parry|parry-bonus/.test(t))).toEqual([]);
    });
});

describe('ratchet: i fatti non cambiano le scelte di nessun altro effetto per un personaggio che non li ha', () => {
    it('per ogni effetto della libreria con una scelta a predicato, un Guerriero vede le stesse scelte con e senza i suoi fatti', () => {
        const facts = effectChoiceFacts(fighter(10));
        const withPredicates = getEffectLibrary().filter((d: EffectDef) => d.choices.some(c => c.predicate !== undefined));
        expect(withPredicates.length).toBeGreaterThan(0);
        for (const d of withPredicates) {
            expect(visibleEffectChoices(d, undefined, facts).map(c => c.flag), d.name).toEqual(visibleEffectChoices(d, undefined).map(c => c.flag));
            expect(defaultEffectChoices(d, facts), d.name).toEqual(defaultEffectChoices(d));
        }
    });
});

describe('quello che vede il giocatore: la riga dell\'effetto con «yes»', () => {
    it('la riga dell\'effetto acceso con «yes» dice +2 alla CA (e +1 senza), in en e it', () => {
        const lines = (c: Character, lang: 'en' | 'it') => describeActiveEffect(c, c.activeEffects![0], tr((lang === 'it' ? itDict : en) as Record<string, string>), lang);
        const yes = gunslinger(8, { 'parry-bonus-upgrade': 'yes' });
        for (const lang of ['en', 'it'] as const) {
            expect(lines(yes, lang).some(l => /\+2/.test(l)), `yes ${lang}`).toBe(true);
            expect(lines(yes, lang).some(l => /\+1(?!\d)/.test(l)), `yes ${lang} niente +1`).toBe(false);
            expect(lines(gunslinger(8), lang).some(l => /\+1(?!\d)/.test(l)), `senza ${lang}`).toBe(true);
        }
    });

    it('la scelta ha un titolo e le opzioni no/yes sono tradotte (nessun «Choose» né chiave grezza)', () => {
        expect((en as Record<string, string>)['effects.choiceLabel.parryBonusUpgrade'], 'titolo en').toBeTruthy();
        expect((itDict as Record<string, string>)['effects.choiceLabel.parryBonusUpgrade'], 'titolo it').toBeTruthy();
        for (const v of ['no', 'yes']) {
            expect((en as Record<string, string>)[`effects.choiceValue.${v}`] ?? '', `valore ${v} en`).not.toBe('');
            expect((itDict as Record<string, string>)[`effects.choiceValue.${v}`] ?? '', `valore ${v} it`).not.toBe('');
        }
    });
});
