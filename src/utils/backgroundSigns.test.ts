import { describe, expect, it } from 'vitest';
import { backgrounds, getSpells } from '../data';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { createEmptyCharacter, type Character } from '../types';
import { specialBackgroundBoostLabel } from './backgroundBoosts';
import { getBoostSources } from './boostActions';
import { recalculateCharacter } from './characterRecalculator';
import { applyBackgroundSelection } from './characterSelections';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { isPlanChoiceRequired } from './planChoiceRequired';
import { getInnateSourceName } from './innateSourceLabel';
import { getSpellDamageRank } from './spellRollModifiers';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getSpellPrintData } from './printSpells';
import { buildPrintPage1 } from './printSheet';

const bg = (name: string) => backgrounds.find(b => b.name === name)!;
const choose = (name: string, c = createEmptyCharacter()) =>
    recalculateCharacter(applyBackgroundSelection(c, bg(name).id, undefined, undefined)!);
const slots = (c: Character, language: 'it' | 'en' = 'en') => getFeaturePlanChoices(c, {
    language, t: k => (language === 'it' ? italian : en)[k] || k,
    getName: e => language === 'it' && e.nameIt || e.name,
}).filter(s => s.parentId === 'background');
const options = (c: Character) => getBoostSources(c).find(s => s.id === 'background')!.backgroundOptions;
const printed = (c: Character) => getSpellPrintData(c).innate.rows;
const saved = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const signs = [
    ['thrush', 'dex', 'Ghost Sound', 0], ['lantern-bearer', 'wis', 'Light', 0],
    ['newlyweds', 'cha', 'Charm', 1], ['bridge', 'con', 'Environmental Endurance', 2],
    ['daughter', 'cha', 'Guidance', 0], ['rider', 'str', 'Marvelous Mount', 2],
    ['patriarch', 'str', 'Know the Way', 0], ['wagon', 'con', 'Tailwind', 1],
    ['pack', 'dex', 'Speak with Animals', 2], ['mother', 'wis', 'Clear Mind', 2],
    ['star-gazer', 'int', 'Sure Strike', 1], ['stranger', 'cha', 'Message', 0],
    ['follower', 'int', 'Stabilize', 0],
] as const;
const suits = ['hammers', 'keys', 'shields', 'books', 'stars', 'crowns'];

describe('L2-7: costellazioni e semi', () => {
    it('Sign Bound: tutte le costellazioni cambiano insieme vincolo, incantesimo, frequenza e stampa', () => {
        let c = saved(choose('Sign Bound'));
        expect(slots(c)).toHaveLength(1);
        expect(slots(c)[0].options.map(o => o.value)).toEqual(signs.map(([sign]) => sign));
        expect(slots(c, 'it')[0].options[0].label).toContain('Il Tordo');
        expect(printed(c)).toEqual([]);
        for (const [sign, ability, name, rank] of signs) {
            c = slots(c)[0].select(c, sign);
            expect(c.backgroundChoice).toBe(sign);
            expect(options(c)).toEqual([ability]);
            const week = rank && sign !== 'newlyweds' ? 'week' : undefined;
            expect(c.spellcasting?.innateSpells).toMatchObject([{ tradition: 'occult', sourceType: 'background', maxUses: rank ? 1 : 999 }]);
            expect(c.spellcasting?.innateSpells?.[0].period).toBe(week);
            const rows = printed(saved({ ...c, level: 20 }));
            for (const level of [1, 7, 20]) expect(getSpellDamageRank({ level }, rows[0].spell, rows[0].heightenedRank))
                .toBe(rank || Math.ceil(level / 2));
            expect(rows).toMatchObject([{ spell: { name }, rank, isUnlimited: !rank, tradition: 'occult' }]);
            expect(rows[0].frequency).toBe(week);
        }
    });

    it('Harrow-Chosen: il trucchetto comune occulto e il seme si modificano separatamente', () => {
        let c = choose('Harrow-Chosen');
        const picks = slots(c);
        expect(picks).toHaveLength(2);
        const suit = picks.find(s => s.options.some(o => o.value === 'keys'))!;
        const spell = picks.find(s => s !== suit)!;
        const allowed = getSpells().filter(s => s.rank === 0 && s.rarity === 'common' && s.traditions.includes('occult'));
        expect(new Set(spell.options.map(o => o.value))).toEqual(new Set(allowed.map(s => s.id)));
        expect(allowed.length).toBeGreaterThan(1);
        c = spell.select(c, allowed[0].id);
        for (const [i, key] of suits.entries()) {
            c = suit.select(c, key);
            expect(c.backgroundChoice).toBe(key);
            expect(options(c)).toEqual([['str', 'dex', 'con', 'int', 'wis', 'cha'][i]]);
            expect(printed(c)).toMatchObject([{ spell: { id: allowed[0].id }, tradition: 'occult', isUnlimited: true }]);
        }
        c = saved(spell.select(c, allowed[1].id));
        expect(printed(c)).toMatchObject([{ spell: { id: allowed[1].id }, rank: 0 }]);
        expect(c.backgroundChoice).toBe('crowns');
        const bad = saved({ ...c, backgroundChoices: { spell: getSpells().find(s => s.name === 'Charm')!.id } });
        expect(printed(bad)).toEqual([]);
        expect(slots(bad).find(s => s.id === spell.id)?.value).toBe('');
    });

    it('Harrow-Led: due scelte indipendenti, anche uguali, accanto all’abilità esistente', () => {
        const c = choose('Harrow-Led');
        const picks = slots(c, 'it').filter(s => s.options.some(o => o.value === 'keys'));
        expect(picks.map(s => s.options.map(o => o.value))).toEqual([suits, suits]);
        expect(picks[0].options.map(o => o.label)).toEqual(['Martelli', 'Chiavi', 'Scudi', 'Libri', 'Stelle', 'Corone']);
        const one = picks[1].select(c, 'keys');
        const both = saved(picks[0].select(one, 'keys'));
        expect(both.backgroundChoices).toMatchObject({ alignedSuit: 'keys', misalignedSuit: 'keys' });
        expect(options(both)).toEqual(['dex']);
        expect(options(picks[0].select(both, 'stars'))).toEqual(['wis', 'dex']);
        expect(printed(both)).toEqual([]);
    });

    for (const [name, count] of [['Sign Bound', 1], ['Harrow-Chosen', 2], ['Harrow-Led', 2]] as const) {
        it(name + ': piano incompleto al 1° anche per vecchie schede e regola nei due cataloghi', () => {
            let c = saved({ ...choose(name), level: 15, backgroundChoice: 'ox' });
            const pending = () => slots(c).filter(s => isPlanChoiceRequired(s, c.level));
            expect(pending()).toHaveLength(count);
            for (const s of pending()) {
                expect(s.level).toBe(1);
                expect(slots(c, 'it').find(p => p.id === s.id)?.prompt).not.toBe(s.prompt);
                c = s.select(c, s.options[0].value);
            }
            expect(pending()).toHaveLength(0);
            for (const dict of [en, italian]) expect(specialBackgroundBoostLabel(bg(name), k => dict[k])).toBeTruthy();
        });
    }

    it('Zodiac Bound: id Foundry e slug restano intatti e danno la stessa riga divina settimanale', () => {
        for (const id of [bg('Zodiac Bound').id, 'zodiac-bound']) {
            const c = saved({ ...createEmptyCharacter(), backgroundId: id, backgroundChoice: 'sea-dragon' });
            expect(c.backgroundId).toBe(id);
            expect(printed(c)).toMatchObject([{ spell: { name: 'Water Breathing' }, tradition: 'divine', frequency: 'week', rank: 2 }]);
            expect(buildPrintPage1(c, 'en').header.background).toBe('Zodiac Bound');
        }
    });

    it('riconfermare Zodiac Bound dal catalogo non sostituisce lo slug, gli aumenti o gli usi spesi', () => {
        const c = createEmptyCharacter();
        c.abilityBoosts.background = ['str', 'int'];
        const old = saved({ ...c, backgroundId: 'zodiac-bound', backgroundChoice: 'ox' });
        old.spellcasting!.innateSpells![0].uses = 0;
        const confirmed = saved(choose('Zodiac Bound', old));
        expect(confirmed.backgroundId).toBe('zodiac-bound');
        expect(confirmed.backgroundChoice).toBe('ox');
        expect(confirmed.abilityBoosts.background).toEqual(['str', 'int']);
        expect(printed(confirmed)).toMatchObject([{ uses: 0 }]);
    });

    it('Zodiac Bound: anche sullo slug salvato la Sapienza resta cambiando segno e sparisce cambiando background', () => {
        const c = saved({ ...createEmptyCharacter(), backgroundId: 'zodiac-bound' });
        const astrology = (ch: Character) => ch.skills.filter(s => s.name === 'Astrology Lore' && s.proficiency === 'trained');
        const changed = saved(slots(c)[0].select(c, 'dog'));
        expect(astrology(changed)).toHaveLength(1);
        expect(astrology(choose('Sign Bound', changed))).toHaveLength(1);
        expect(astrology(choose('Harrow-Led', changed))).toHaveLength(0);
    });

    it('la fonte di una riga innata duplicata ha lo stesso nome localizzato del background', () => {
        for (const [name, sign] of [['Sign Bound', 'mother'], ['Zodiac Bound', 'dog']]) {
            const c = saved({ ...choose(name), backgroundChoice: sign });
            const row = c.spellcasting!.innateSpells![0];
            expect(getInnateSourceName(row, 'en')).toBe(name);
            expect(getInnateSourceName(row, 'it')).toBe(bg(name).nameIt);
        }
    });

    it('valori importati non testuali lasciano le domande aperte e non danno benefici', () => {
        const bad = saved({ ...choose('Harrow-Chosen'), ...JSON.parse('{"backgroundChoice":["stars"],"backgroundChoices":{"spell":12}}') });
        expect(slots(bad).map(s => s.value)).toEqual(['', '']);
        expect(printed(bad)).toEqual([]);
        expect(options(bad)).toBeUndefined();
    });

    it('cambio e ritorno non trascinano scelte o incantesimi, nemmeno da una casella rimasta aperta', () => {
        let c = choose('Zodiac Bound');
        for (const name of ['Sign Bound', 'Harrow-Chosen', 'Harrow-Led', 'Zodiac Bound', 'Acolyte']) {
            const old = slots(c);
            for (const s of old) c = s.select(c, s.options[0].value);
            c = choose(name, c);
            expect(c.backgroundChoice).toBeUndefined();
            expect(c.backgroundChoices).toBeUndefined();
            expect(printed(c)).toEqual([]);
            for (const s of old) expect(s.select(c, s.options[0].value)).toBe(c);
        }
    });
});
