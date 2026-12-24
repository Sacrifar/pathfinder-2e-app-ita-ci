/**
 * Keen Follower (talento generale, livello 3) e l'effetto «Follow the Expert» della libreria.
 *
 * Testo: «When using the Follow the Expert activity in exploration mode, you gain a +3 circumstance bonus if the ally you are following is an expert and a
 * +4 circumstance bonus if your ally is a master.» Senza il talento il bonus dell'effetto è +2 / +3 / +4 (esperto / maestro / leggendario).
 * Foundry: il talento ha un AdjustModifier (upgrade, +1) sullo slug `follow-the-expert-circumstance` con valore `@actor.flags.system.followTheExpertProficiency + 1`,
 * valido per i gradi 2 e 3: il flag lo scrive la ChoiceSet `actorFlag` dell'effetto stesso. La scheda non legge quel flag: il bonus dell'effetto cambia con
 * il talento (`feat:keen-follower`), una regola per grado, mutuamente esclusive.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getEffectByName } from '../data/effectLibrary';
import { getFeats } from '../data/pf2e-loader';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { recalculateCharacter } from './characterRecalculator';
import { calculateSkills } from './sheetStats';
import { calculateConditionPenalties } from './conditionModifiers';
import { getArmorPenalties } from './armorPenalties';
import { createActiveEffect } from './effectInstances';
import { describeActiveEffect, previewEffect } from './effectDescribe';
import { effectChoiceOptions } from './effectChoiceLabels';
import { collectSituationalEffects, listOptionalRollModifiers } from './situationalEffects';
import { listFeatAdjustments } from './featAdjustModifiers';

const fighter = classes.find(c => c.name === 'Fighter')!;
const keen = () => getFeats().find(f => f.id === 'keen-follower')!;
const feat = (id: string, level = 3) => ({ featId: id, level, source: 'general', slotType: 'general' });
const build = (level: number, feats: Array<ReturnType<typeof feat>>, rank: string, skill = 'thievery', skillIncreases: Record<number, string> = {}): Character => {
    const def = getEffectByName('Follow The Expert')!;
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: fighter.id, level, feats, skillIncreases,
        activeEffects: [createActiveEffect(def, 'fte', { choices: { followTheExpertSkill: skill, followTheExpertProficiency: `fte-${rank}` } })],
    } as Character);
};
const circumstance = (c: Character, selector = 'skill-thievery') => c.buffs.filter(b => b.source?.startsWith('effect:') && b.selector === selector && b.type === 'circumstance');
const thievery = (c: Character) => calculateSkills(c, calculateConditionPenalties([]), getArmorPenalties(0, null)).find(s => s.name === 'Thievery')!;
const tr = (dict: Record<string, string>) => (key: string) => dict[key] ?? key;

describe('Keen Follower: il bonus di circostanza di Follow the Expert', () => {
    it('le opzioni del grado dell\'alleato non portano un numero (con Keen Follower i valori sono +3 / +4): «Esperto» / «Maestro» / «Leggendario», il numero lo dice l\'anteprima', () => {
        const def = getEffectByName('Follow The Expert')!;
        const choice = def.choices.find(c => c.flag === 'followTheExpertProficiency')!;
        for (const [lang, dict] of [['en', en], ['it', itDict]] as const) {
            const labels = effectChoiceOptions(choice, tr(dict as Record<string, string>), lang).map(o => o.label);
            expect(labels, lang).toEqual(lang === 'en' ? ['Expert', 'Master', 'Legendary'] : ['Esperto', 'Maestro', 'Leggendario']);
            expect(labels.some(l => /\d/.test(l)), `${lang}: nessun numero`).toBe(false);
        }
        // il numero vero lo mostra l'anteprima: +3 per l'esperto con il talento
        const c = build(10, [feat(keen().rawId || keen().id)], 'expert');
        const without = recalculateCharacter({ ...c, activeEffects: [] });
        const preview = previewEffect(without, createActiveEffect(def, 'p', { choices: { followTheExpertSkill: 'thievery', followTheExpertProficiency: 'fte-expert' } }), tr(en as Record<string, string>), 'en');
        expect(preview.some(l => /\+3/.test(l))).toBe(true);
    });

    it('i dati: il talento esiste ed è generale di livello 3 (slug keen-follower)', () => {
        expect(keen()).toBeTruthy();
        expect(keen().level).toBe(3);
    });

    it.each([['expert', 3], ['master', 4], ['legendary', 4]] as const)('con il talento, alleato %s: +%i di circostanza (il leggendario resta +4: l\'upgrade vale per i gradi 2 e 3)', (rank, bonus) => {
        const c = build(10, [feat(keen().rawId || keen().id)], rank);
        expect(circumstance(c).map(b => b.bonus)).toEqual([bonus]);
    });

    it.each([['expert', 2], ['master', 3], ['legendary', 4]] as const)('senza il talento, alleato %s: +%i (invariato)', (rank, bonus) => {
        expect(circumstance(build(10, [], rank)).map(b => b.bonus)).toEqual([bonus]);
    });

    it('il talento salvato per slug o per _id dà lo stesso bonus', () => {
        const bySlug = build(10, [feat('keen-follower')], 'expert');
        const byId = build(10, [feat(keen().rawId || 'x')], 'expert');
        expect(circumstance(bySlug).map(b => b.bonus)).toEqual([3]);
        expect(circumstance(byId).map(b => b.bonus)).toEqual([3]);
    });

    it('il talento sopra il livello del personaggio non conta (il talento resta nella scheda, il bonus no)', () => {
        const c = build(2, [feat(keen().rawId || keen().id, 3)], 'expert');
        expect(c.feats?.some(f => f.featId === (keen().rawId || keen().id))).toBe(true);
        expect(circumstance(c).map(b => b.bonus)).toEqual([2]);
    });

    it('mutuamente esclusive: un solo bonus di circostanza dell\'effetto, mai +2 e +3 insieme (nessun cumulo)', () => {
        const c = build(10, [feat(keen().rawId || keen().id)], 'master');
        expect(circumstance(c)).toHaveLength(1);
        expect(circumstance(c)[0].bonus).toBe(4);
    });

    it('il totale dell\'abilità: livello come competenza (non addestrata) + il bonus col talento; spento tutto torna', () => {
        const base = build(10, [], 'expert');
        const withFeat = build(10, [feat(keen().rawId || keen().id)], 'expert');
        expect(thievery(withFeat).modifier).toBe(thievery(base).modifier + 1);
        expect(thievery(recalculateCharacter({ ...withFeat, activeEffects: [] })).modifier).toBe(thievery(recalculateCharacter({ ...base, activeEffects: [] })).modifier);
    });

    it('abilità addestrata: solo il bonus di circostanza cambia (+3 contro +2)', () => {
        const trained = { 3: 'thievery' };
        const base = build(10, [], 'expert', 'thievery', trained);
        const withFeat = build(10, [feat(keen().rawId || keen().id)], 'expert', 'thievery', trained);
        expect(thievery(withFeat).modifier).toBe(thievery(base).modifier + 1);
    });

    it('la riga dell\'effetto (selettore, anteprima) è una sola, col numero giusto, in en e it', () => {
        const def = getEffectByName('Follow The Expert')!;
        const c = build(10, [feat(keen().rawId || keen().id)], 'expert');
        const circ = (lines: string[]) => lines.filter(l => /\+\d/.test(l));
        const en_ = circ(describeActiveEffect(c, c.activeEffects![0], tr(en as Record<string, string>), 'en'));
        const it_ = circ(describeActiveEffect(c, c.activeEffects![0], tr(itDict as Record<string, string>), 'it'));
        // una riga di competenza (livello) e UNA di circostanza, +3 (non +2)
        expect(en_.filter(l => /circumstance|\+3/i.test(l) && /\+3/.test(l))).toHaveLength(1);
        expect(en_.some(l => /\+2/.test(l))).toBe(false);
        expect(it_.some(l => /\+2/.test(l))).toBe(false);
        // l'anteprima del selettore (effetto non ancora acceso) mostra lo stesso
        const without = recalculateCharacter({ ...c, activeEffects: [] });
        const preview = previewEffect(without, createActiveEffect(def, 'p', { choices: { followTheExpertSkill: 'thievery', followTheExpertProficiency: 'fte-expert' } }), tr(en as Record<string, string>), 'en');
        expect(preview.some(l => /\+3/.test(l))).toBe(true);
        expect(preview.some(l => /\+2/.test(l))).toBe(false);
    });

    it('l\'AdjustModifier del talento non lascia righe, interruttori né spunte nel pannello situazionale (la sua regola resta letta qui, non lì)', () => {
        const c = build(10, [feat(keen().rawId || keen().id)], 'expert');
        const sit = collectSituationalEffects(c);
        expect(sit.groups.map(g => g.toggle).filter(t => /follow-the-expert|keen/i.test(t))).toEqual([]);
        expect([...sit.rollModifiers, ...sit.unresolved].filter(e => /Keen Follower|Follow The Expert/.test(e.source.name))).toEqual([]);
        expect(listOptionalRollModifiers(c).filter(m => /Keen Follower|Follow The Expert/.test(m.source))).toEqual([]);
        expect(listFeatAdjustments(c).filter(a => a.slug === 'follow-the-expert-circumstance')).toEqual([]);
        // prima e dopo: la stessa cosa senza il talento
        const without = build(10, [], 'expert');
        expect(collectSituationalEffects(without).groups.map(g => g.toggle)).toEqual(sit.groups.map(g => g.toggle));
    });
});
