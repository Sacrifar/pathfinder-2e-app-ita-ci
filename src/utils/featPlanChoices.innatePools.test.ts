import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getSpellById } from '../data/pf2e-loader';
import { getAllInnateSpellsForCharacter } from '../data/innateSpellSources';
import { DRAGON_SPELLCASTERS } from '../data/dragonSpellcasterSpells';
import { INNATE_SINS } from '../data/innateSpellPools';
import { en } from '../i18n/en';
import { it as itStrings } from '../i18n/it';
import { getFeatPlanChoices } from './featPlanChoices';
import { recalculateCharacter } from './characterRecalculator';
import { getSpellBySlug } from './spellSlug';
import type { PlanChoiceLabels } from './planChoiceTypes';

// Gli incantesimi presi da un elenco che dipende da una risposta: il drago del benefattore (Dracomancer) e il peccato (Runelord)
const DRACOMANCER = 'lbiFj4At5BxotaNY';
const ELITE_DRACOMANCER = 'I9cJYC7anz7HmpcJ';
const RUNELORD = 'Af7vcTToxetHThj4';
const EXPANDED_RUNELORD = 'UTgVD8LwSjFVMlqc';

const labels: PlanChoiceLabels = { language: 'en', t: key => en[key] || key, getName: entity => entity.name };
const id = (slug: string) => getSpellBySlug(slug)!.id;
const ids = (...slugs: string[]) => slugs.map(id).sort();

const character = (...feats: { featId: string; choiceMap?: Record<string, string>; choices?: string[] }[]): Character => ({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 14,
    feats: feats.map(f => ({ level: 12, source: 'class' as const, ...f })),
});
const slots = (c: Character) => getFeatPlanChoices(c, labels);
const slot = (c: Character, entry: number, key: string) => slots(c).find(s => s.id === `feat-${entry}-${key}`);
const values = (c: Character, entry: number, key: string) => slot(c, entry, key)!.options.map(o => o.value).sort();
const innate = (c: Character) => getAllInnateSpellsForCharacter(c).map(s => `${getSpellById(s.spellId)?.name}|${s.tradition}|${s.heightenedRank ?? ''}`).sort();
const answer = (c: Character, entry: number, key: string, value: string) => slot(c, entry, key)!.select(c, value);

describe('Dracomancer: gli incantesimi del drago del benefattore', () => {
    const base = () => answer(character({ featId: DRACOMANCER }), 0, 'dragon', 'conspirator');

    it('chiede il drago (uno per ogni voce della tabella) e non più la tradizione', () => {
        const c = base();
        expect(slot(c, 0, 'dragon')!.options).toHaveLength(Object.keys(DRAGON_SPELLCASTERS).length);
        expect(slot(c, 0, 'dragon')!.options.find(o => o.value === 'conspirator')!.label).toBe('Conspirator Dragon');
        expect(slot(c, 0, 'tradition')).toBeUndefined();
        expect(values(c, 0, 'rank1')).toEqual(ids('bane', 'fear', 'phantom-pain'));
        expect(values(c, 0, 'rank2')).toEqual(ids('calm', 'invisibility', 'paranoia'));
    });

    it('le scelte si lanciano con la tradizione del drago', () => {
        let c = base();
        c = answer(c, 0, 'rank1', id('fear'));
        c = answer(c, 0, 'rank2', id('invisibility'));
        expect(innate(c)).toEqual(['Fear|occult|', 'Invisibility|occult|']);
    });

    it('cambiando drago la scelta fuori elenco resta salvata ma non vale, e torna col drago di prima', () => {
        let c = answer(base(), 0, 'rank1', id('fear'));
        c = answer(c, 0, 'dragon', 'sky');
        expect(slot(c, 0, 'rank1')).toMatchObject({ value: '', staleLabel: 'Fear' });
        expect(innate(c)).toEqual([]);
        expect(Object.values(c.feats[0].choiceMap!)).toContain(id('fear'));
        c = answer(c, 0, 'dragon', 'conspirator');
        expect(slot(c, 0, 'rank1')!.value).toBe(id('fear'));
        expect(innate(c)).toEqual(['Fear|occult|']);
    });

    it('una scelta salvata prima della domanda sul drago continua a valere', () => {
        const c = character({ featId: DRACOMANCER, choiceMap: { rank1: id('bless'), tradition: 'divine' } });
        expect(innate(c)).toEqual(['Bless|divine|']);
        expect(slot(c, 0, 'rank1')!.value).toBe(id('bless'));
        expect(slot(c, 0, 'tradition')!.value).toBe('divine');
    });

    it('Elite Dracomancer segue il drago del Dracomancer, senza richiederlo', () => {
        const c = answer(character({ featId: DRACOMANCER }, { featId: ELITE_DRACOMANCER }), 0, 'dragon', 'conspirator');
        expect(slot(c, 1, 'dragon')).toBeUndefined();
        expect(values(c, 1, 'rank3')).toEqual(ids('clairaudience', 'paralyze', 'veil-of-privacy'));
        expect(innate(answer(c, 1, 'rank4', id('clairvoyance')))).toEqual(['Clairvoyance|occult|']);
    });

    it('il nome del drago in italiano', () => {
        const c = base();
        const itLabels: PlanChoiceLabels = { language: 'it', t: key => itStrings[key] || key, getName: e => e.nameIt || e.name };
        expect(getFeatPlanChoices(c, itLabels).find(s => s.id === 'feat-0-dragon')!.options.find(o => o.value === 'conspirator')!.label).toBe('Drago Cospiratore');
    });
});

describe('Avenging Runelord: gli incantesimi del peccato', () => {
    const NAMED = ['darkvision', 'mystic-armor', 'runic-body', 'runic-weapon', 'see-the-unseen', 'sending', 'truesight'];
    const withSin = (sin: string, ...more: { featId: string }[]) => answer(character({ featId: RUNELORD }, ...more), 0, 'sin', sin);

    it('chiede il peccato; senza peccato restano gli incantesimi nominati dal talento', () => {
        const c = character({ featId: RUNELORD });
        expect(slot(c, 0, 'sin')!.options.map(o => o.value)).toEqual(['envy', 'gluttony', 'greed', 'sloth', 'wrath']);
        expect(values(c, 0, 'spell')).toEqual(ids(...NAMED));
    });

    it('col peccato si aggiungono i suoi incantesimi fino al 6° rango, trucchetti esclusi', () => {
        const options = values(withSin('envy'), 0, 'spell');
        expect(options).toEqual(ids(...NAMED, 'schadenfreude', 'enfeeble', 'dispel-magic', 'stupefy', 'earthbind', 'thief-of-fortune',
            'containment', 'outcasts-curse', 'banishment', 'grisly-growths', 'cursed-metamorphosis', 'spellwrack'));
    });

    it('la scelta si lancia come arcana a metà livello; cambiando peccato non vale più e resta salvata', () => {
        let c = answer(withSin('envy'), 0, 'spell', id('enfeeble'));
        expect(innate(c)).toEqual(['Enfeeble|arcane|7']);
        c = answer(c, 0, 'sin', 'wrath');
        expect(slot(c, 0, 'spell')).toMatchObject({ value: '', staleLabel: 'Enfeeble' });
        expect(innate(c)).toEqual([]);
        expect(c.feats[0].choiceMap!.spell).toBe(id('enfeeble'));
    });

    it('Expanded Runelord Magic: stesso peccato, in più il 7° rango, Contingency e Spell Riposte', () => {
        const c = withSin('envy', { featId: EXPANDED_RUNELORD });
        expect(slot(c, 1, 'sin')).toBeUndefined();
        const options = values(c, 1, 'spell');
        for (const spellId of ids('contingency', 'spell-riposte', 'duplicate-foe', 'planar-seal', 'enfeeble')) expect(options).toContain(spellId);
        expect(options).not.toContain(id('quandary'));
        expect(innate(answer(c, 1, 'spell', id('duplicate-foe')))).toEqual(['Duplicate Foe|arcane|7']);
    });

    it('la scelta dell\'abilità del talento (Arcano già addestrato) non diventa l\'incantesimo', () => {
        const c = recalculateCharacter(character({ featId: RUNELORD, choices: ['stealth'] }));
        expect(slot(c, 0, 'spell')!.value).toBe('');
        expect((c.spellcasting?.innateSpells ?? []).filter(s => !getSpellById(s.spellId))).toEqual([]);
    });

    // Rival Academies p. 115: ogni peccato ha due incantesimi per ogni rango dal 1° al 7°, uno all'8° e al 9°
    it('due incantesimi per rango dal 1° al 7°, uno all\'8° e al 9°, ciascuno del suo rango', () => {
        for (const [sin, { ranks }] of Object.entries(INNATE_SINS)) {
            expect(ranks.map(r => r.split(' ').map(slug => getSpellBySlug(slug)!.rank)), sin)
                .toEqual([...[1, 2, 3, 4, 5, 6, 7].map(rank => [rank, rank]), [8], [9]]);
        }
    });

    it('Accidia offre Teletrasporto al 6° rango', () => {
        expect(values(withSin('sloth'), 0, 'spell')).toContain(id('teleport'));
    });

    it('gli elenchi dei peccati sono quelli dei privilegi di classe (1°-9° rango), più ciò che i dati omettono', async () => {
        // lista nota: i dati Foundry dell'Accidia hanno al 6° solo Collective Transposition, il manuale anche Teleport
        const missingInData: Record<string, Record<number, string>> = { sloth: { 6: 'teleport' } };
        const { readFileSync } = await import('node:fs');
        const path = await import('node:path');
        for (const [sin, { ranks }] of Object.entries(INNATE_SINS)) {
            const json = JSON.parse(readFileSync(path.resolve(__dirname, '../data/pf2e/class-features', `${sin}.json`), 'utf8'));
            const html: string = json.system.description.value;
            const listed = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(rank => {
                const item = html.slice(html.indexOf('Sin Spells')).match(new RegExp(`<strong>${rank}(?:st|nd|rd|th):</strong>(.*?)</li>`))![1];
                return [...item.matchAll(/Item\.([^\]]+)\]/g)].map(m => getSpellBySlug(m[1].toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-'))!.id);
            });
            for (const [rank, slug] of Object.entries(missingInData[sin] ?? {})) {
                expect(listed[Number(rank) - 1], `${sin}: i dati ora hanno ${slug}, togli la voce nota`).not.toContain(id(slug));
                listed[Number(rank) - 1].push(id(slug));
            }
            expect(ranks.map(r => r.split(' ').map(id)), sin).toEqual(listed);
        }
    });
});
