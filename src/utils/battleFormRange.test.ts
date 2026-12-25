import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getBattleForms, getBattleFormAtRank, type BattleFormSelection } from '../data/battleForms';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { computeBattleFormView, battleFormRangePenalty } from './battleFormView';

/**
 * Gittata dei Colpi a distanza delle forme da battaglia. Regola (testo dei manuali): «range increment N feet» = incremento (−2 per ogni incremento oltre il
 * primo, fino a 6: fire mote 60, lightning lash 80, rock 40, metal shard 40, water spout 60, seed 40, bone shard 30, web 20: Secrets of Magic, Impossible Magic,
 * Howl of the Wild); «range N feet» senza incremento = gittata MASSIMA, niente incrementi né penalità (piercing hymn 90, moonbeam 90, thorns 100). Composite
 * shortbow 60 (Angel) e longbow 100 (Daemon, Erinys): valori dei JSON Foundry, il testo dei manuali li nomina soltanto. Valori dei JSON delle forme.
 */
const ANGEL = 'Fi66csT9OiBGmPZ0';
const COSMIC = 'tfdDpf9xSWgQer5g';
const DAEMON = 'IKdTcUwGtnkvrCed';
const ERINYS = 'BDMEqBsumguTrMXa';
const OSYLUTH = 'HEbbxKtBzsLhFead';
const FIRE = 'lmAwCy7isFvLYdGd';
const SPIDER = '782NyomkDHyfsUn6';
const NATURE_INCARNATE = 'hfcFc8cV5wF2evWP';

const wizard = (): Character => ({
    ...createEmptyCharacter(), level: 9,
    abilityScores: { str: 10, dex: 16, con: 12, int: 18, wis: 10, cha: 10 },
    weaponProficiencies: [{ category: 'unarmed', proficiency: 'trained' }],
    hitPoints: { current: 50, max: 50, temporary: 0 },
} as Character);

const view = (formId: string, rank: number, choices?: Record<string, string>) =>
    computeBattleFormView(wizard(), { formId, rank, source: 'spell', ...(choices ? { choices } : {}) } as BattleFormSelection)!;
const strike = (formId: string, rank: number, slug: string, choices?: Record<string, string>) => view(formId, rank, choices).strikes.find(s => s.slug === slug);

describe('gittata dei Colpi a distanza: incremento o massimo', () => {
    it('Angel Form (kuribu): composite shortbow con incremento 60 (massimo 6 incrementi = 360), il pugno non ha gittata; stesso a due ranghi (bracket dei danni)', () => {
        for (const rank of [7, 9]) {
            expect(strike(ANGEL, rank, 'composite-shortbow', { 'angel-form': 'kuribu' })?.range).toEqual({ incrementFt: 60, maxFt: 360 });
            expect(strike(ANGEL, rank, 'fist', { 'angel-form': 'kuribu' })?.range).toBeUndefined();
        }
    });

    it('Angel Form (coro): piercing hymn ha solo la gittata massima 90: niente incremento', () => {
        const hymn = strike(ANGEL, 7, 'piercing-hymn', { 'angel-form': 'choral' });
        expect(hymn?.range).toEqual({ maxFt: 90 });
        expect(hymn?.range?.incrementFt).toBeUndefined();
    });

    it('un Colpo con incremento: Insect Form (ragno) web 20 (senza danni), Element Embodied (fuoco) fire mote 60, Daemon (leukodaemon) e Devil (Erinys) longbow 100, Devil (Osyluth) bone shard 30', () => {
        expect(strike(SPIDER, 3, 'web')?.range).toEqual({ incrementFt: 20, maxFt: 120 });
        expect(strike(FIRE, 6, 'fire-mote')?.range).toEqual({ incrementFt: 60, maxFt: 360 });
        expect(strike(DAEMON, 7, 'composite-longbow', { 'daemon-form': 'leukodaemon' })?.range).toEqual({ incrementFt: 100, maxFt: 600 });
        expect(strike(ERINYS, 7, 'composite-longbow')?.range).toEqual({ incrementFt: 100, maxFt: 600 });
        expect(strike(OSYLUTH, 7, 'bone-shard')?.range).toEqual({ incrementFt: 30, maxFt: 180 });
    });

    it('Cosmic Form (sole): sunbeam ha la gittata massima 90 come moonbeam (i Colpi a distanza sono 15: 11 con incremento, 4 con solo massimo)', () => {
        const flag = getBattleForms().find(d => d.id === COSMIC)!.choices[0].flag;
        expect(strike(COSMIC, 8, 'sunbeam', { [flag]: 'sun' })?.range).toEqual({ maxFt: 90 });
        expect(strike(COSMIC, 8, 'moonbeam', { [flag]: 'moon' })?.range).toEqual({ maxFt: 90 });
    });

    it('solo gittata massima: Cosmic Form moonbeam 90, Nature Incarnate thorns 100', () => {
        // le scelte della forma (primo valore di ognuna) come l'anteprima della tab
        const firstPicks = (id: string) => Object.fromEntries((getBattleForms().find(d => d.id === id)?.choices ?? []).map(c => [c.flag, c.options[0].key]));
        expect(strike(COSMIC, 8, 'moonbeam', firstPicks(COSMIC))?.range).toEqual({ maxFt: 90 });
        expect(strike(NATURE_INCARNATE, 8, 'thorns', firstPicks(NATURE_INCARNATE))?.range).toEqual({ maxFt: 100 });
    });

    it('i Colpi corpo a corpo non hanno gittata; i Colpi a distanza non cambiano il bonus d\'attacco (la penalita\' e\' una dichiarazione al tiro)', () => {
        expect(strike(FIRE, 6, 'fire-mote')?.attack).toBe(view(FIRE, 6).strikes.find(s => s.slug === 'fire-mote')?.formBonus);
        const melee = view(ANGEL, 7, { 'angel-form': 'balisse' }).strikes.find(s => s.slug === 'scimitar');
        expect(melee).toBeDefined();
        expect(melee?.range).toBeUndefined();
    });

    it('tutte le forme: ogni Colpo con `range` nei dati ha la gittata nella vista a ogni rango (nessun bracket la perde), e solo quelli', () => {
        let ranged = 0;
        for (const def of getBattleForms()) {
            const picks = def.choices.length > 0 ? def.choices[0].options.map(o => ({ [def.choices[0].flag]: o.key })) : [{}];
            for (const pick of picks) for (const rank of [1, 4, 7, 10]) {
                const resolved = getBattleFormAtRank(def, rank, pick as Record<string, string>);
                const v = computeBattleFormView(wizard(), { formId: def.id, rank, source: 'spell', choices: pick } as BattleFormSelection);
                if (!v) continue;
                for (const s of v.strikes) {
                    const data = resolved.strikes[s.slug]?.range;
                    if (!data) { expect(s.range, `${def.name} ${s.slug}`).toBeUndefined(); continue; }
                    ranged++;
                    expect(s.range, `${def.name} ${s.slug} @${rank}`).toBeDefined();
                    expect(s.range!.maxFt).toBe(data.max ?? (data.increment ?? 0) * 6);
                    expect(s.range!.incrementFt).toBe(data.increment);
                }
            }
        }
        expect(ranged).toBeGreaterThan(40);
    });
});

describe('penalita\' di gittata di un Colpo di forma (−2 per ogni incremento oltre il primo, fino al 6°: Player Core)', () => {
    const increment = { incrementFt: 60, maxFt: 360 };
    it('incremento 1..6 = 0, −2, −4, −6, −8, −10', () => {
        expect([1, 2, 3, 4, 5, 6].map(n => battleFormRangePenalty(increment, n))).toEqual([0, -2, -4, -6, -8, -10]);
    });
    it('oltre il 6° o prima del 1°: impossibile (null)', () => {
        expect(battleFormRangePenalty(increment, 7)).toBeNull();
        expect(battleFormRangePenalty(increment, 0)).toBeNull();
    });
    it('solo gittata massima o nessuna gittata: nessuna penalita\' (0)', () => {
        expect(battleFormRangePenalty({ maxFt: 90 }, 3)).toBe(0);
        expect(battleFormRangePenalty(undefined, 3)).toBe(0);
    });
    it('le regole di gittata delle ARMI del PG (Far Shot: incremento ×2) non toccano un Colpo di forma: stessa gittata con o senza il talento', () => {
        const farShot = getFeats().find(f => f.name === 'Far Shot')!;
        const withFarShot = { ...wizard(), feats: [{ featId: farShot.rawId || farShot.id, level: 1, source: 'class' }] } as unknown as Character;
        const a = computeBattleFormView(withFarShot, { formId: FIRE, rank: 6, source: 'spell' } as BattleFormSelection)!;
        const b = view(FIRE, 6);
        expect(a.strikes.find(s => s.slug === 'fire-mote')?.range).toEqual(b.strikes.find(s => s.slug === 'fire-mote')?.range);
        expect(battleFormRangePenalty(a.strikes.find(s => s.slug === 'fire-mote')?.range, 3, withFarShot)).toBe(-4);
    });

    it('Hunt Prey (Player Core: «ignore the penalty for … ranged attacks within your second range increment against the prey») vale anche sul Colpo della forma: Ranger in Insect Form (ragno), web al 2° incremento = 0; il 3° costa ancora −4 (la scala non si sposta)', () => {
        const web = view(SPIDER, 3).strikes.find(s => s.slug === 'web')!.range;
        const ranger = { ...wizard(), classId: getClassIdByName('Ranger'), activeToggles: ['self:effect:hunt-prey'] } as unknown as Character;
        expect(battleFormRangePenalty(web, 1, ranger)).toBe(0);
        expect(battleFormRangePenalty(web, 2, ranger)).toBe(0);
        expect(battleFormRangePenalty(web, 3, ranger)).toBe(-4);
        // senza l'interruttore, o senza essere un Ranger, il 2° incremento costa −2
        expect(battleFormRangePenalty(web, 2, { ...ranger, activeToggles: [] } as Character)).toBe(-2);
        expect(battleFormRangePenalty(web, 2, { ...wizard(), activeToggles: ['self:effect:hunt-prey'] } as unknown as Character)).toBe(-2);
        expect(battleFormRangePenalty(web, 2)).toBe(-2);
    });
});
