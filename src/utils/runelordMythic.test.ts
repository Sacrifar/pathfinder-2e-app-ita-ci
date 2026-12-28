/**
 * Avenging Runelord (War of Immortals): «Use mythic proficiency to determine any attack rolls or spell DCs», e la competenza mitica vale
 * 10 + il livello. Dedica, Expanded e Advanced Runelord Magic.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes } from '../data';
import { INNATE_SINS } from '../data/innateSpellPools';
import { en } from '../i18n/en';
import { recalculateCharacter } from './characterRecalculator';
import { getFeatPlanChoices } from './featPlanChoices';
import { getSpellBySlug } from './spellSlug';
import { getSpellcastingStats } from './spellStats';
import { getInnateOwnStripRows, getInnateStripRows } from './spellPanelStats';
import { innateStatsMatchHeader } from './innateSpellStats';

const RUNELORD = 'Af7vcTToxetHThj4';
const EXPANDED = 'UTgVD8LwSjFVMlqc';
const ADVANCED = 'JL8t7JFnv1xygVrU';
const spellId = (slug: string) => getSpellBySlug(slug)!.id;

const feat = (featId: string, level: number, choiceMap: Record<string, string>) => ({ featId, level, source: 'class', slotType: 'class', choices: [], choiceMap } as unknown as CharacterFeat);
const runelord = (level: number, ...feats: CharacterFeat[]): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level, feats,
} as Character);
const all = () => runelord(18,
    feat(RUNELORD, 12, { sin: 'sloth', spell: spellId('slow') }),
    feat(EXPANDED, 14, { spell: spellId('spell-riposte') }),
    feat(ADVANCED, 18, { spell: spellId('foresight') }));

describe('Avenging Runelord: competenza mitica', () => {
    it('le righe dei tre talenti sono mitiche; Advanced Runelord Magic dà Foresight al 9°', () => {
        const rows = all().spellcasting!.innateSpells!;
        expect(rows.map(r => [r.spellId, r.heightenedRank, r.mythicProficiency])).toEqual(
            [[spellId('slow'), 9, true], [spellId('spell-riposte'), 9, true], [spellId('foresight'), 9, true]]);
    });

    it('CD e attacco: caratteristica + 10 + livello, senza toccare gli altri innati', () => {
        const c = all();
        const mod = getSpellcastingStats(c, { kind: 'innate' }).keyMod;
        const mythic = getSpellcastingStats(c, { kind: 'innate', tradition: 'arcane', mythicProficiency: true });
        expect([mythic.spellAttack, mythic.spellDC]).toEqual([mod + 28, 10 + mod + 28]);
        expect(getSpellcastingStats(c, { kind: 'innate', tradition: 'arcane' }).spellDC).toBeLessThan(mythic.spellDC);
    });

    it('striscia a sé col nome del talento; con soli innati mitici non c\'è la striscia comune', () => {
        const c = all();
        const rows = c.spellcasting!.innateSpells!;
        expect(getInnateStripRows(c, rows)).toEqual([]);
        const mod = getSpellcastingStats(c, { kind: 'innate' }).keyMod;
        expect(getInnateOwnStripRows(c, rows).map(s => [s.tradition, s.mythic, s.stats.spellDC])).toEqual([['arcane', true, 38 + mod]]);
        // le righe mitiche non fanno dire che l'intestazione è sbagliata per le altre
        expect(innateStatsMatchHeader(c, rows)).toBe(innateStatsMatchHeader(c, []));
    });

    it('la scelta di Advanced Runelord Magic: lista di Expanded, Foresight, Unrelenting Observation e il peccato fino al 9°', () => {
        const c = runelord(18, feat(RUNELORD, 12, { sin: 'sloth' }), feat(ADVANCED, 18, {}));
        const choices = getFeatPlanChoices(c, { language: 'en', t: key => en[key] || key, getName: e => e.name });
        const options = choices.find(s => s.id === 'feat-1-spell')!.options.map(o => o.value);
        for (const slug of ['foresight', 'unrelenting-observation', 'contingency', 'spell-riposte', 'resplendent-mansion', 'quandary', 'slow']) {
            expect(options, slug).toContain(spellId(slug));
        }
        expect(options).not.toContain(spellId('falling-stars'));
    });

    it('ogni peccato ha nove ranghi, e tutti gli slug esistono', () => {
        for (const [sin, { ranks }] of Object.entries(INNATE_SINS)) {
            expect(ranks, sin).toHaveLength(9);
            for (const slug of ranks.join(' ').split(' ')) expect(getSpellBySlug(slug), `${sin} ${slug}`).toBeDefined();
        }
    });
});
