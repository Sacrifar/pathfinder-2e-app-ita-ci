/** L2 del banco: aumenti di caratteristica come funzioni (offerta e applicazione), su schede vere di scripts/qa/fixtures */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
    applyAbilityBoosts, applyLevelUpBoosts, boostsFromSources, getBoostSources, getLevelUpBoostRules, previewBoostScores,
    toggleBoostSource, toggleLevelUpBoost, toggleVoluntaryFlaw,
} from './boostActions';
import { ancestries, backgrounds } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, migrateCharacter } from '../types';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getAllRackets } from './rogueRacket';
import { getLevelOneBoostProgress } from './levelOneBoosts';
import { applyCharacterChoice } from './choiceActions';
import { applyClassSelection, applyClassSelectionWithBonusSkill } from './characterSelections';
import { calculateClassDC } from './classProficiency';
import { getDedicationSpellcastingList } from './dedicationSpellcasting';
import { secondaryClassModalView } from './secondaryClassView';
import { applyIntBonusSkills } from './intBonusSkills';
import { buildPrintPage1 } from './printSheet';
import { it as italian } from '../i18n/it';
import { en } from '../i18n/en';
import { recalculateCharacter } from './characterRecalculator';
import type { AbilityName, Character } from '../types';

const fixture = (name: string): Character => JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures', `${name}.json`), 'utf8'));

/** La scheda in ingresso non si tocca: con un oggetto congelato ogni scrittura è un errore */
function frozen<T>(value: T): T {
    if (value && typeof value === 'object') {
        Object.values(value).forEach(frozen);
        Object.freeze(value);
    }
    return value;
}

const trained = (character: Character, ...names: string[]): Character => ({
    ...character, skills: character.skills.map(s => names.includes(s.name) ? { ...s, proficiency: 'trained' as const } : s),
});
const rank = (character: Character, name: string) => character.skills.find(s => s.name === name)?.proficiency;

describe('L2-5/6/7: aumenti del background', () => {
    const sheet = (name: string, background: AbilityName[], choices: Partial<Character> = {}) => {
        const c = createEmptyCharacter();
        return { ...c, backgroundId: backgrounds.find(b => b.name === name)!.id,
            abilityBoosts: { ...c.abilityBoosts, background }, ...choices };
    };
    const source = (c: Character) => getBoostSources(c).find(s => s.id === 'background')!;
    const confirm = (c: Character) => {
        const boosts = boostsFromSources(getBoostSources(c), c.abilityBoosts.levelUp);
        const preview = previewBoostScores(c, boosts, { alternateAncestryBoosts: false, voluntaryFlaws: [] });
        const result = applyAbilityBoosts(c, preview, boosts);
        expect(result.abilityScores).toEqual(preview);
        return prepareStoredCharacter(JSON.parse(JSON.stringify(result)));
    };
    function check(c: Character, applied: string[]) {
        const bg = backgrounds.find(b => b.id === c.backgroundId)!;
        const current = getLevelOneBoostProgress(c, undefined, bg);
        expect(current).toEqual({ current: applied.length + Number(!!c.abilityBoosts.class), max: 9 });
        expect(source(c).selected.filter(Boolean).sort()).toEqual([...applied].sort());
        const scores = recalculateCharacter(c);
        for (const { key, score } of buildPrintPage1(scores, 'it').abilities) {
            const value = 10 + (applied.includes(key) ? 2 : 0) + (c.level >= 5 && key === 'dex' ? 2 : 0);
            expect(scores.abilityScores[key], key).toBe(value);
            expect(score, key).toBe(value);
        }
    }

    it('The Hunted offre due volte la terna, mai una caratteristica estranea o un doppione', () => {
        const c = sheet('The Hunted', []);
        const bg = source(c);
        expect(bg.required).toBe(2);
        expect(bg.backgroundOptions).toEqual(['con', 'dex', 'wis']);
        for (const first of bg.backgroundOptions!) {
            const one = toggleBoostSource(bg, first, 0);
            expect(toggleBoostSource(one, first, 1)).toBe(one);
            expect(toggleBoostSource(one, 'cha', 1)).toBe(one);
            for (const other of bg.backgroundOptions!.filter(a => a !== first)) {
                const two = toggleBoostSource(one, other, 1);
                const reverse = toggleBoostSource(toggleBoostSource(bg, other, 1), first, 0);
                expect(two.selected).toEqual([first, other]);
                expect(reverse.selected).toEqual(two.selected);
                check(confirm(sheet('The Hunted', two.selected)), [first, other]);
            }
        }
    });

    it('The Hunted conserva la coppia importata anche quando una scelta non è più nella terna', () => {
        const c = prepareStoredCharacter(sheet('The Hunted', ['cha', 'wis']));
        expect(c.abilityBoosts.background).toEqual(['cha', 'wis']);
        check(c, ['wis']);
        expect(confirm(c).abilityBoosts.background).toEqual(['cha', 'wis']);
        check(sheet('The Hunted', ['dex', 'dex']), ['dex']);
    });

    for (const [name, choice, changed, options] of [
        ['Zodiac Bound', { backgroundChoice: 'sky-dragon' }, { backgroundChoice: 'ox' }, ['int']],
        ['Sign Bound', { backgroundChoice: 'star-gazer' }, { backgroundChoice: 'rider' }, ['int']],
        ['Harrow-Chosen', { backgroundChoice: 'books' }, { backgroundChoice: 'hammers' }, ['int']],
        ['Harrow-Led', { backgroundChoices: { alignedSuit: 'stars', misalignedSuit: 'books' } },
            { backgroundChoices: { alignedSuit: 'stars', misalignedSuit: 'hammers' } }, ['wis', 'int']],
        ['Raised by Belief', { deityId: 'deity-abadar' }, { deityId: 'deity-shelyn' }, ['con', 'int']],
    ] as const) {
        it(`${name}: la coppia in entrambi gli ordini resta salvata quando cambia il vincolo e torna attiva al ripristino`, () => {
            for (const pair of [['dex', 'int'], ['int', 'dex']] as AbilityName[][]) {
                const c = sheet(name, pair);
                c.abilityBoosts.levelUp = { 5: ['dex'] };
                expect(source(c).backgroundOptions).toBeUndefined();
                check(c, pair);
                const valid = { ...c, ...choice };
                expect(source(valid).backgroundOptions).toEqual(options);
                expect(source(valid).selected).toEqual(['int', 'dex']);
                expect(confirm(valid).abilityBoosts.background).toEqual(pair);
                const stale = prepareStoredCharacter({ ...valid, ...changed, level: 20 });
                check(stale, [pair[1]]);
                const saved = confirm(stale);
                expect(saved.abilityBoosts.background).toEqual(pair);
                check({ ...saved, ...choice, level: 1 }, pair);
                check({ ...saved, ...choice, level: 20 }, pair);
            }
        });
    }

    it('Harrow-Led: un seme solo o ripetuto restringe una casella, due diversi ammettono entrambi gli aumenti', () => {
        const c = sheet('Harrow-Led', ['dex', 'int']);
        const cases: Record<string, string>[] = [{ alignedSuit: 'stars' }, { misalignedSuit: 'stars' }, { alignedSuit: 'stars', misalignedSuit: 'stars' }];
        for (const backgroundChoices of cases) {
            const one = confirm({ ...c, backgroundChoices });
            expect(source(one).backgroundOptions).toEqual(['wis']);
            check(one, ['int']);
        }
        check(confirm({ ...c, backgroundChoices: { alignedSuit: 'books', misalignedSuit: 'keys' } }), ['dex', 'int']);
        check(sheet('Harrow-Led', ['int', 'int'], { backgroundChoices: { alignedSuit: 'books' } }), ['int']);
    });

    it('Raised by Belief riconosce anche l’id Foundry e accetta entrambe le caratteristiche divine', () => {
        const c = sheet('Raised by Belief', ['int', 'con'], { deityId: 'd56paSkcwvll2OhR' });
        expect(source(c).backgroundOptions).toEqual(['con', 'int']);
        check(c, ['int', 'con']);
        expect(confirm(c).abilityBoosts.background).toEqual(['int', 'con']);
    });

    it('The Hunted: sostituire solo la prima scelta non cancella la seconda inattiva', () => {
        const c = sheet('The Hunted', ['dex', 'int']);
        const edited = toggleBoostSource(source(c), 'con', 0);
        const boosts = boostsFromSources([edited], {});
        expect(boosts.background).toEqual(['con', 'int']);
        check(confirm({ ...c, abilityBoosts: boosts }), ['con']);
    });

    it('Raised by Belief: confermare solo la libera e riaprire non la sposta tra le opzioni', () => {
        const c = sheet('Raised by Belief', [], { deityId: 'deity-abadar' });
        const free = toggleBoostSource(source(c), 'con', 1);
        const reopened = confirm({ ...c, abilityBoosts: boostsFromSources([free], {}) });
        expect(source(reopened).selected).toEqual(['', 'con']);
        const both = toggleBoostSource(source(reopened), 'int', 0);
        check(confirm({ ...reopened, abilityBoosts: boostsFromSources([both], {}) }), ['int', 'con']);
    });

    it('Zodiac Bound: una scheda con lo slug usato dagli incantesimi innati applica lo stesso vincolo', () => {
        const c = prepareStoredCharacter(sheet('Zodiac Bound', ['dex', 'int'], { backgroundId: 'zodiac-bound', backgroundChoice: 'ox' }));
        expect(c.abilityScores.int).toBe(12);
        expect(c.abilityScores.dex).toBe(10);
        check(c, ['int']);
        const restored = confirm({ ...c, backgroundChoice: 'sky-dragon' });
        expect(restored.abilityBoosts.background).toEqual(['dex', 'int']);
        check(restored, ['dex', 'int']);
    });

    for (const [name, original, changed, eligible] of [
        ['Zodiac Bound', { backgroundChoice: 'swallow' }, { backgroundChoice: 'ox' }, 'str'],
        ['Raised by Belief', { deityId: 'deity-calistria' }, { deityId: 'deity-abadar' }, 'con'],
    ] as const) {
        it(`${name}: un clic valido per il vincolo nella libera conserva la scelta visibile e sostituisce quella inattiva`, () => {
            const c = { ...confirm(sheet(name, ['dex', 'cha'], original)), ...changed };
            expect(source(c).selected).toEqual(['', 'cha']);
            const edited = toggleBoostSource(source(c), eligible, 1);
            expect(edited.selected).toEqual([eligible, 'cha']);
            const saved = confirm({ ...c, abilityBoosts: boostsFromSources([edited], {}) });
            expect(saved.abilityBoosts.background).toEqual([eligible, 'cha']);
            check(saved, [eligible, 'cha']);
            expect(source({ ...saved, ...original }).selected).not.toContain('dex');
        });

        it(`${name}: modificare due volte la libera passando per la caratteristica inattiva non cancella il vincolo salvato`, () => {
            const c = sheet(name, ['dex', 'cha'], changed);
            const same = toggleBoostSource(source(c), 'dex', 1);
            const reopened = confirm({ ...c, abilityBoosts: boostsFromSources([same], {}) });
            check(reopened, ['dex']);
            const edited = toggleBoostSource(source(reopened), 'wis', 1);
            const saved = confirm({ ...reopened, abilityBoosts: boostsFromSources([edited], {}) });
            check(saved, ['wis']);
            check({ ...saved, ...original }, ['dex', 'wis']);
            const replaced = toggleBoostSource(source(saved), eligible, 0);
            expect(boostsFromSources([replaced], {}).background).toEqual([eligible, 'wis']);
        });
    }

    it('Harrow-Led: confermare con il seme cambiato conserva l’abilità legata al mezzo aumento', () => {
        const c = sheet('Harrow-Led', ['int', 'dex'], { backgroundChoices: { misalignedSuit: 'books' },
            abilityBaseScores: { int: 16 }, level: 5, intBonusSkills: { 5: ['Thievery'] } });
        c.abilityBoosts.levelUp = { 5: ['int'] };
        const saved = confirm(c);
        expect(rank(saved, 'Thievery')).toBe('untrained');
        expect(saved.intBonusSkills).toEqual(c.intBonusSkills);
        expect(rank(confirm({ ...saved, backgroundChoices: { misalignedSuit: 'stars' } }), 'Thievery')).toBe('trained');
    });

    it('il mezzo aumento del 5° non cancella l’abilità quando il segno sposta il guadagno di Intelligenza', () => {
        const c = sheet('Zodiac Bound', ['int', 'dex'], { backgroundChoice: 'ox', abilityBaseScores: { int: 16 },
            level: 5, intBonusSkills: { 5: ['Thievery'] } });
        c.abilityBoosts.levelUp = { 5: ['int'] };
        expect(rank(recalculateCharacter(c), 'Thievery')).toBe('trained');
        const other = recalculateCharacter({ ...c, backgroundChoice: 'sky-dragon' });
        expect(other.abilityScores.int).toBe(19);
        expect(rank(other, 'Thievery')).toBe('untrained');
        const saved = confirm({ ...other, level: 1 });
        expect(saved.intBonusSkills).toEqual(c.intBonusSkills);
        expect(applyIntBonusSkills(other, other.intBonusSkills).intBonusSkills).toEqual(c.intBonusSkills);
        expect(rank(recalculateCharacter({ ...saved, backgroundChoice: 'ox', level: 5 }), 'Thievery')).toBe('trained');
    });
});

describe('aumenti al 1°', () => {
    it('L2-8: una vecchia scheda dello Psichico usa la mente anche con aumento opposto o vuoto', () => {
        const sheet = applyClassSelection(createEmptyCharacter(), getClassIdByName('Psychic')!);
        for (const [mind, key] of [
            ['gathered-lore', 'int'], ['precise-discipline', 'int'],
            ['emotional-acceptance', 'cha'], ['EMErBnhrgUHEKAsZ', 'cha'],
        ] as const) {
            const opposite = key === 'int' ? 'cha' : 'int';
            const expected = { [key]: 12, [opposite]: 10 };
            const stored: Character = { ...sheet, psychicSubconsciousMind: mind,
                abilityBoosts: { ...sheet.abilityBoosts, class: opposite } };
            const source = getBoostSources(stored).find(s => s.id === 'class')!;
            expect.soft(source.selected).toEqual([key]);
            expect.soft(toggleBoostSource(source, opposite)).toBe(source);
            expect.soft(toggleBoostSource(source, key)).toBe(source);
            const preview = previewBoostScores(stored, stored.abilityBoosts, { alternateAncestryBoosts: false, voluntaryFlaws: [] });
            expect.soft(preview).toMatchObject(expected);
            const loaded = prepareStoredCharacter(structuredClone(stored));
            expect.soft(loaded.abilityScores).toMatchObject(expected);
            expect.soft(loaded.abilityBoosts.class).toBe(key);
            expect(loaded.classKeyAbility).toBe(key);
            expect(loaded.spellcasting?.keyAbility).toBe(key);
            expect.soft(buildPrintPage1(loaded, 'it').classDCs[0].value).toBe(14);
            const empty = { ...sheet, psychicSubconsciousMind: mind };
            expect.soft(getLevelOneBoostProgress(empty).current).toBe(1);
            expect.soft(recalculateCharacter(frozen(empty)).abilityScores).toMatchObject(expected);
            expect.soft(applyAbilityBoosts(loaded, preview, stored.abilityBoosts).abilityBoosts.class).toBe(key);
        }
    });

    it('L2-8: senza mente valida nessun aumento, nemmeno dal Mago o da una vecchia scheda', () => {
        const wizard = applyClassSelection(createEmptyCharacter(), getClassIdByName('Wizard')!);
        for (const select of [applyClassSelection, applyClassSelectionWithBonusSkill]) {
            const psychic = select(wizard, getClassIdByName('Psychic')!);
            expect.soft(psychic.abilityBoosts.class).toBe('');
            const stale = { ...psychic, psychicSubconsciousMind: 'unknown', abilityBoosts: wizard.abilityBoosts };
            expect.soft(getLevelOneBoostProgress(stale).current).toBe(0);
            const source = getBoostSources(stale).find(s => s.id === 'class')!;
            expect.soft(source.selected).toEqual([]);
            expect.soft(source.boosts).toEqual([]);
            const loaded = prepareStoredCharacter(stale);
            expect.soft(loaded.abilityScores.int).toBe(10);
            // Senza mente la CD di classe resta d'accordo con quella degli incantesimi
            expect.soft(loaded.spellcasting?.keyAbility).toBe('int');
            expect.soft(loaded.classKeyAbility).toBe('int');
            expect.soft(calculateClassDC(loaded, [])).toMatchObject({ value: 13, keyAbility: 'int' });
            const chosen = applyCharacterChoice(psychic, 'psychicSubconscious', undefined, ['emotional-acceptance']);
            const cleared = applyCharacterChoice(chosen, 'psychicSubconscious', undefined, []);
            expect.soft(cleared.abilityBoosts.class).toBe('');
            expect.soft(cleared.abilityScores.cha).toBe(10);
            const back = select(chosen, wizard.classId);
            expect(back.psychicSubconsciousMind).toBeUndefined();
            expect(back.abilityScores).toEqual(wizard.abilityScores);
        }
    });

    it('L2-8: la mente sposta il mezzo aumento di Int, la scelta del 5° sopravvive alle conferme', () => {
        const c = applyClassSelection(createEmptyCharacter(), getClassIdByName('Psychic')!);
        const start: Character = { ...c, level: 5, abilityBaseScores: { int: 16 },
            abilityBoosts: { ...c.abilityBoosts, levelUp: { 5: ['int'] } }, intBonusSkills: { 5: ['Thievery'] } };
        const change = (sheet: Character, mind: string) => applyCharacterChoice(frozen(sheet), 'psychicSubconscious', undefined, [mind]);
        const active = change(start, 'wandering-reverie');
        expect(rank(active, 'Thievery')).toBe('trained');
        const dormant = change(active, 'gathered-lore');
        expect(dormant.abilityScores.int).toBe(19);
        expect(rank(dormant, 'Thievery')).toBe('untrained');
        const low = recalculateCharacter({ ...dormant, level: 1 });
        const saved = applyAbilityBoosts(low, low.abilityScores, boostsFromSources(getBoostSources(low), low.abilityBoosts.levelUp));
        expect.soft(saved.intBonusSkills).toEqual(start.intBonusSkills);
        expect.soft(applyIntBonusSkills(low, low.intBonusSkills).intBonusSkills).toEqual(start.intBonusSkills);
        const restored = change(prepareStoredCharacter({ ...saved, level: 5 }), 'emotional-acceptance');
        expect(rank(restored, 'Thievery')).toBe('trained');
    });

    describe('L2-8: Classe Doppia', () => {
        const dual = (first: string, second: string, saved: 'str' | 'int') => recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName(first)!, secondaryClassId: getClassIdByName(second)!, level: 1,
            psychicSubconsciousMind: 'emotional-acceptance',
            abilityBoosts: { ancestry: [], background: [], class: saved, free: [], levelUp: {} },
            variantRules: { ...createEmptyCharacter().variantRules, dualClass: true },
        });
        const dedicationKey = (sheet: Character) => getDedicationSpellcastingList({
            ...sheet, feats: [{ featId: 'psychic-dedication', level: 1, source: 'class', slotType: 'class' }],
        }).find(d => d.archetypeSlug === 'psychic')?.keyAbility;

        it('la mente della seconda classe non tocca l\'aumento della prima', () => {
            const c = dual('Fighter', 'Psychic', 'str');
            expect(c.abilityScores).toMatchObject({ str: 12, int: 10, cha: 10 });
            expect(getBoostSources(c).find(s => s.id === 'class')!.selected).toEqual(['str']);
            const view = secondaryClassModalView(c)!;
            expect(view.classId).toBe(getClassIdByName('Psychic'));
            // Int e Car sono pari: un aumento dato per errore alla proiezione cambierebbe la chiave
            expect(dedicationKey(c)).toBe('int');
            expect(dedicationKey(view)).toBe('int');
        });

        it('con lo Psichico come prima classe la proiezione della seconda usa l\'aumento della mente', () => {
            expect(dedicationKey(secondaryClassModalView(dual('Psychic', 'Fighter', 'int'))!)).toBe('cha');
        });
    });

    it('il suggerimento del Truffatore Mistico indica dove scegliere la chiave in IT ed EN', () => {
        for (const strings of [italian, en]) {
            expect(strings['rogue.eldritchArchetypeHint']).toContain(strings['builder.abilityBoosts']);
        }
    });
    it.each([
        ['ruffian', '', 'str'], ['avenger', '', 'str'], ['mastermind', '', 'int'], ['scoundrel', '', 'cha'],
        ...['animist', 'cleric', 'druid'].map(id => ['eldritch_trickster', id, 'wis']),
        ...['magus', 'witch', 'wizard'].map(id => ['eldritch_trickster', id, 'int']),
        ...['bard', 'oracle', 'sorcerer', 'summoner'].map(id => ['eldritch_trickster', id, 'cha']),
        ['eldritch_trickster', 'psychic', 'int'], ['eldritch_trickster', 'psychic', 'cha'],
    ])('Ladro %s %s offre %s e la usa per la CD in stampa', (racket, archetype, key) => {
        const sheet = { ...fixture('Q29-ladro-rissoso-L5'), level: 1, classSpecializationId: 'racket_' + racket,
            eldritchTricksterArchetype: archetype };
        const sources = getBoostSources(sheet);
        const source = sources.find(s => s.id === 'class')!;
        expect(source.choices).toEqual(archetype === 'psychic' ? ['dex', 'int', 'cha'] : ['dex', key]);
        const picked = toggleBoostSource(source, key as keyof Character['abilityScores']);
        const boosts = boostsFromSources(sources.map(s => s === source ? picked : s), {});
        const result = applyAbilityBoosts(sheet, sheet.abilityScores, boosts);
        expect(result.classKeyAbility).toBe(key);
        const base = { str: 14, dex: 16, con: 12, int: 14, wis: 10, cha: 10 };
        const expected = base[key as keyof typeof base] + 2;
        expect(result.abilityScores).toEqual({ ...base, [key]: expected });
        expect(buildPrintPage1(result, 'it').classDCs[0].value).toBe(13 + (expected - 10) / 2);
    });

    it('al cambio di racket o Dedizione ignora la vecchia chiave anche nei punteggi', () => {
        const sheet = fixture('Q29-ladro-rissoso-L5');
        for (const [racket, archetype] of [['thief', 'wizard'], ['eldritch_trickster', ''], ['eldritch_trickster', 'hedge-mage'], ['mastermind', '']]) {
            const changed = { ...sheet, classSpecializationId: 'racket_' + racket, eldritchTricksterArchetype: archetype };
            const stale = recalculateCharacter({ ...changed, abilityBoosts: { ...sheet.abilityBoosts, class: 'str' } });
            expect(stale.abilityScores).toEqual(recalculateCharacter(changed).abilityScores);
            expect(stale.classKeyAbility).toBe('dex');
            const sources = getBoostSources(stale);
            const boosts = boostsFromSources(sources, stale.abilityBoosts.levelUp);
            const preview = previewBoostScores(stale, boosts, { alternateAncestryBoosts: false, voluntaryFlaws: [] });
            const applied = applyAbilityBoosts(stale, preview, boosts);
            expect.soft(getLevelOneBoostProgress(stale).current).toBe(8);
            expect.soft(sources.find(s => s.id === 'class')?.selected).toEqual(['dex']);
            expect.soft(preview.dex).toBe(19);
            expect.soft(applied.abilityBoosts.class).toBe('dex');
            expect.soft(applied.abilityScores.dex).toBe(19);
            expect(getLevelOneBoostProgress(applied).current).toBe(9);
        }
    });

    it('Truffatore importato con racket in array: offre Int e concede la Dedizione del Mago', () => {
        const c = recalculateCharacter(migrateCharacter({ ...fixture('Q29-ladro-rissoso-L5'),
            classSpecializationId: ['racket_eldritch_trickster'], eldritchTricksterArchetype: 'wizard' }));
        expect(getBoostSources(c).find(s => s.id === 'class')?.choices).toEqual(['dex', 'int']);
        expect(c.spellcasting?.archetypeCasting).toBe('Wizard Archetype');
    });

    it('Truffatore Psichico con Int 16 e Car 14 si qualifica con il Carisma scelto', () => {
        const sheet = fixture('Q29-ladro-rissoso-L5');
        const c = recalculateCharacter({ ...sheet, classSpecializationId: 'racket_eldritch_trickster',
            eldritchTricksterArchetype: 'psychic', abilityBoosts: { ...sheet.abilityBoosts, class: 'cha', free: ['int', 'dex', 'str', 'cha'] } });
        expect(c.abilityScores).toMatchObject({ int: 16, cha: 14 });
        expect(c.classKeyAbility).toBe('cha');
        expect(c.spellcasting?.keyAbility).toBe('cha');
        expect(recalculateCharacter({ ...c, abilityBoosts: { ...c.abilityBoosts, class: 'dex' } }).spellcasting?.keyAbility).toBe('int');
    });

    it.each(getAllRackets())('Guerriero For, seconda classe Ladro $name: CD sempre su Des', ({ id }) => {
        const sheet = fixture('DC2-guerriero-mago-L5');
        const c = recalculateCharacter({ ...sheet, secondaryClassId: getClassIdByName('Rogue')!,
            secondaryClassSpecializationId: id, abilityBoosts: { ...sheet.abilityBoosts, class: 'str' },
        });
        expect(c.classKeyAbility).toBe('str');
        expect(c.classDCs?.find(d => d.classType === 'Rogue')?.ability).toBe('dex');
    });

    it('le fonti: stirpe con i fissi bloccati, background, classe con le sole caratteristiche chiave, quattro liberi', () => {
        const sources = getBoostSources(fixture('DC2-guerriero-mago-L5'));
        expect(sources.map(s => s.id)).toEqual(['ancestry', 'background', 'class', 'free']);
        expect([...sources[2].choices!].sort()).toEqual(['dex', 'str']);
        expect(sources[3].required).toBe(4);
    });

    it('stirpe con aumenti fissi (Elfo: Destrezza e Intelligenza): bloccati, uno libero, il difetto in vista', () => {
        const elf = ancestries.find(a => a.name === 'Elf')!;
        const sheet = { ...fixture('Q19b-investigatore-L9'), ancestryId: elf.id };
        const ancestry = getBoostSources({ ...sheet, abilityBoosts: { ...sheet.abilityBoosts, ancestry: ['wis'] } })[0];
        expect(ancestry.locked).toEqual(['dex', 'int']);
        expect(ancestry.selected).toEqual(['dex', 'int', 'wis']);
        expect(ancestry.required).toBe(3);
        expect(ancestry.flaws).toEqual(['con']);
        // i fissi non si tolgono né si sostituiscono con un clic
        expect(toggleBoostSource(ancestry, 'dex').selected).toEqual(['dex', 'int', 'wis']);
        expect(toggleBoostSource(ancestry, 'cha').selected).toEqual(['dex', 'int', 'cha']);
    });

    it('i clic fuori dalle regole della fonte non cambiano nulla (come i pulsanti spenti della finestra)', () => {
        // fonti congelate e copiate prima: una funzione che le cambiasse e le restituisse non passerebbe
        const fighter = frozen(getBoostSources(fixture('DC2-guerriero-mago-L5')).find(s => s.id === 'class')!);
        const fighterBefore = structuredClone(fighter);
        expect(fighter.choices).toBeDefined();
        expect(toggleBoostSource(fighter, 'int')).toEqual(fighterBefore);
        expect(fighter).toEqual(fighterBefore);
        const investigator = frozen(getBoostSources(fixture('Q19b-investigatore-L9')).find(s => s.id === 'class')!);
        expect(investigator.selected).toEqual(['int']);
        expect(toggleBoostSource(investigator, 'int').selected).toEqual(['int']);
        expect(toggleBoostSource(investigator, 'str').selected).toEqual(['int']);
        expect(investigator.selected).toEqual(['int']);
        // dentro le regole il clic funziona
        const dex = fighter.choices!.find(a => !fighter.selected.includes(a))!;
        expect(toggleBoostSource(fighter, dex).selected).toEqual([dex]);
    });

    it('le fonti restituite sono copie: modificarle non cambia le chiamate successive né la scheda', () => {
        const sheet = fixture('DC2-guerriero-mago-L5');
        const clean = structuredClone(getBoostSources(sheet));
        const picked = structuredClone(sheet.abilityBoosts);
        const spoiled = getBoostSources(sheet);
        const lists = ['selected', 'boosts', 'choices', 'locked', 'backgroundOptions', 'flaws'] as const;
        try {
            for (const source of spoiled) {
                source.selected.push('cha');
                source.boosts.push('free');
                source.choices?.pop();
                source.locked?.push('cha');
                source.backgroundOptions?.pop();
                source.flaws?.push('cha');
            }
            expect(getBoostSources(sheet)).toEqual(clean);
            expect(sheet.abilityBoosts).toEqual(picked);
        } finally {
            // i dati sono condivisi (isolate: false): se un riferimento tornasse, le liste si rimettono a posto anche con la prova rossa
            spoiled.forEach((source, i) => lists.forEach(key => {
                const list = source[key] as unknown[] | undefined;
                if (list) { list.length = 0; list.push(...((clean[i][key] as unknown[] | undefined) ?? [])); }
            }));
        }
    });

    it('rilievo L2-2: background con opzioni, la prima casella uguale alla seconda svuota la seconda (mai due aumenti uguali)', () => {
        const acolyte = backgrounds.find(b => b.name === 'Acolyte')!;
        const base = fixture('Q19b-investigatore-L9');
        const sheet = frozen({ ...base, backgroundId: acolyte.id, abilityBoosts: { ...base.abilityBoosts, background: [] } });
        let bg = getBoostSources(sheet).find(s => s.id === 'background')!;
        expect([...bg.backgroundOptions!].sort()).toEqual(['int', 'wis']);
        bg = toggleBoostSource(bg, 'int', 0);
        bg = toggleBoostSource(bg, 'wis', 1);
        expect(bg.selected).toEqual(['int', 'wis']);
        // Saggezza nella prima casella: la seconda (libera) non può restare Saggezza
        bg = toggleBoostSource(bg, 'wis', 0);
        expect(bg.selected).toEqual(['wis', '']);
        const sources = getBoostSources(sheet).map(s => s.id === 'background' ? bg : s);
        const boosts = boostsFromSources(sources, sheet.abilityBoosts.levelUp);
        const result = applyAbilityBoosts(sheet, previewBoostScores(sheet, boosts, { alternateAncestryBoosts: false, voluntaryFlaws: [] }), boosts);
        // Saggezza: 10 + background + libero = 14 al 1°, 16 con l'aumento del 4° (con due aumenti dal background sarebbe 18)
        expect(result.abilityScores.wis).toBe(16);
    });

    it('il clic su una fonte piena scarta la scelta più vecchia; ripremuta la toglie', () => {
        const free = { id: 'free' as const, boosts: ['free' as const, 'free' as const, 'free' as const, 'free' as const], selected: ['str', 'dex', 'con', 'int'] as const, required: 4 };
        const source = { ...free, selected: [...free.selected] };
        expect(toggleBoostSource(source, 'wis').selected).toEqual(['dex', 'con', 'int', 'wis']);
        expect(toggleBoostSource(source, 'str').selected).toEqual(['dex', 'con', 'int']);
    });

    it('il difetto volontario si mette e si toglie', () => {
        expect(toggleVoluntaryFlaw(['str'], 'dex', [])).toEqual(['str', 'dex']);
        expect(toggleVoluntaryFlaw(['str', 'dex'], 'str', [])).toEqual(['dex']);
        expect(toggleVoluntaryFlaw([], 'con', ['con'])).toEqual([]);
    });

    it('applicare salva aumenti e regole facoltative, senza toccare la scheda in ingresso', () => {
        const sheet = frozen(fixture('DC2-guerriero-mago-L5'));
        const sources = getBoostSources(sheet).map(s => s.id === 'free' ? toggleBoostSource(s, 'cha') : s);
        const boosts = boostsFromSources(sources, sheet.abilityBoosts.levelUp);
        const options = { alternateAncestryBoosts: false, voluntaryFlaws: ['cha' as const] };
        const result = applyAbilityBoosts(sheet, previewBoostScores(sheet, boosts, options), boosts, options);
        expect(result.abilityBoosts).toEqual(boosts);
        expect(result.voluntaryFlaws).toEqual(['cha']);
        expect(result.alternateAncestryBoosts).toBeUndefined();
        expect(result.abilityScores).toEqual(previewBoostScores(sheet, boosts, options));
    });

    it('le abilità di Intelligenza di un livello senza posti vanno via, quelle di classe restano addestrate', () => {
        const base = fixture('Q19b-investigatore-L9');
        const sheet = frozen(trained({ ...base, intBonusSkills: { ...base.intBonusSkills, 2: ['Performance', 'Society'] } }, 'Performance', 'Society'));
        const result = applyAbilityBoosts(sheet, sheet.abilityScores, sheet.abilityBoosts);
        expect(result.intBonusSkills).toEqual({ 7: ['Crafting'] });
        expect(rank(result, 'Performance')).toBe('untrained');
        expect(rank(result, 'Society')).not.toBe('untrained');
        expect(rank(sheet, 'Performance')).toBe('trained');
    });

    it('rilievo L2-1: i posti di Intelligenza si contano con il difetto volontario messo nella stessa conferma', () => {
        // Int 16 al 1° (base 12, background, libero), 18 al 5°: il +1 del modificatore paga Natura
        const base = fixture('DC2-guerriero-mago-L5');
        const sheet = frozen(trained({
            ...base, abilityBaseScores: { int: 12 }, intBonusSkills: { 5: ['Nature'] },
            abilityBoosts: { ...base.abilityBoosts, ancestry: ['str', 'wis'] },
        }, 'Nature'));
        expect(recalculateCharacter(sheet).abilityScores.int).toBe(18);
        // Nella stessa conferma: un aumento di Intelligenza in più dalla stirpe e un difetto volontario su Intelligenza.
        // Al 1° resta 16 (12 − 2 + 2 + 2 + 2), al 5° 18: Natura è ancora pagata
        const boosts = { ...sheet.abilityBoosts, ancestry: ['str', 'int'] as Character['abilityBoosts']['ancestry'] };
        const options = { alternateAncestryBoosts: false, voluntaryFlaws: ['int' as const] };
        const result = applyAbilityBoosts(sheet, previewBoostScores(sheet, boosts, options), boosts, options);
        expect(result.abilityScores.int).toBe(18);
        expect(result.intBonusSkills).toEqual({ 5: ['Nature'] });
        expect(rank(result, 'Nature')).toBe('trained');
    });

    it('rilievo L2-10: con gli aumenti graduali spenti, la conferma non cancella le abilità di Intelligenza dei livelli dormienti', () => {
        const base = fixture('Q19b-investigatore-L9');
        const off = frozen({ ...base, variantRules: { ...base.variantRules!, gradualAbilityBoosts: false } });
        const result = applyAbilityBoosts(off, off.abilityScores, off.abilityBoosts);
        // Il 7° non ha aumenti senza la variante: la scelta resta salvata, come l'aumento del 7°, ma non addestra
        expect(result.intBonusSkills).toEqual({ 7: ['Crafting'] });
        expect(result.abilityBoosts.levelUp[7]).toEqual(['int']);
        expect(rank(result, 'Crafting')).toBe('untrained');
        // Riaccesa la variante, l'abilità torna
        const back = recalculateCharacter({ ...result, variantRules: { ...result.variantRules!, gradualAbilityBoosts: true } });
        expect(rank(back, 'Crafting')).toBe('trained');
    });

    it('correttivo R2: la scelta del 10° pagata grazie all\'aumento graduale dormiente del 2° resta dopo conferma invariata e riapertura', () => {
        const empty = createEmptyCharacter();
        // Intelligenza 18 al 1°, aumenti graduali al 2° e al 10°: 19 poi 20, e il 10° paga Artigianato
        const on = recalculateCharacter({
            ...empty, level: 10, abilityBaseScores: { int: 18 }, intBonusSkills: { 10: ['Crafting'] },
            abilityBoosts: { ...empty.abilityBoosts, levelUp: { 2: ['int'], 10: ['int'] } },
            variantRules: { ...empty.variantRules!, gradualAbilityBoosts: true },
        });
        expect(on.abilityScores.int).toBe(20);
        expect(rank(on, 'Crafting')).toBe('trained');
        // variante spenta: il 2° dorme, al 10° 18 → 19 non paga nulla
        const off = recalculateCharacter({ ...on, variantRules: { ...on.variantRules!, gradualAbilityBoosts: false } });
        expect(rank(off, 'Crafting')).toBe('untrained');
        // conferma degli aumenti iniziali senza cambiare nulla, poi riapertura: la scelta resta salvata
        const confirmed = applyAbilityBoosts(off, off.abilityScores, off.abilityBoosts, { alternateAncestryBoosts: false, voluntaryFlaws: [] });
        expect(confirmed.intBonusSkills).toEqual({ 10: ['Crafting'] });
        expect(rank(confirmed, 'Crafting')).toBe('untrained');
        const reopened = prepareStoredCharacter(JSON.parse(JSON.stringify(confirmed)));
        expect(reopened.intBonusSkills).toEqual({ 10: ['Crafting'] });
        // riaccesa la variante, Artigianato torna addestrato
        const back = recalculateCharacter({ ...reopened, variantRules: { ...reopened.variantRules!, gradualAbilityBoosts: true } });
        expect(rank(back, 'Crafting')).toBe('trained');
    });
});

describe('aumenti ai livelli successivi', () => {
    it('quattro aumenti, oppure uno solo con gli aumenti graduali e il blocco', () => {
        expect(getLevelUpBoostRules(undefined, {}, 5)).toEqual({ gradual: false, required: 4, usedInBlock: [] });
        const gradual = { gradualAbilityBoosts: true } as Character['variantRules'];
        const levelUp = { 2: ['str' as const], 3: ['dex' as const], 5: ['con' as const], 7: ['int' as const] };
        expect(getLevelUpBoostRules(gradual, levelUp, 5).usedInBlock).toEqual(['str', 'dex']);
        expect(getLevelUpBoostRules(gradual, levelUp, 8).usedInBlock).toEqual(['int']);
        expect(getLevelUpBoostRules(gradual, levelUp, 12).usedInBlock).toEqual([]);
        expect(getLevelUpBoostRules(gradual, levelUp, 8).required).toBe(1);
    });

    it('rilievo L2-9: aumenti graduali, contano anche i livelli DOPO nello stesso blocco (non il livello aperto)', () => {
        const gradual = { gradualAbilityBoosts: true } as Character['variantRules'];
        const levelUp = { 2: ['con' as const], 3: ['str' as const], 4: ['wis' as const], 5: ['dex' as const], 7: ['int' as const] };
        expect([...getLevelUpBoostRules(gradual, levelUp, 4).usedInBlock].sort()).toEqual(['con', 'dex', 'str']);
        expect([...getLevelUpBoostRules(gradual, levelUp, 2).usedInBlock].sort()).toEqual(['dex', 'str', 'wis']);
        // riaperto il 4°, Destrezza (già al 5°) non si sceglie
        const { required, usedInBlock } = getLevelUpBoostRules(gradual, levelUp, 4);
        expect(toggleLevelUpBoost([], 'dex', required, usedInBlock)).toEqual([]);
        // sulla scheda del Cinetista (aumenti graduali): ogni caratteristica degli altri livelli del blocco è spenta al 4°
        const kineticist = fixture('E-cineta-weapon-infusion-L5');
        const rules = getLevelUpBoostRules(kineticist.variantRules, kineticist.abilityBoosts.levelUp, 4);
        const others = [2, 3, 5].flatMap(l => kineticist.abilityBoosts.levelUp[l as 2] ?? []);
        expect(others.length).toBeGreaterThan(0);
        expect([...rules.usedInBlock].sort()).toEqual([...others].sort());
    });

    it('il clic oltre il massimo non aggiunge', () => {
        expect(toggleLevelUpBoost(['str'], 'dex', 1)).toEqual(['str']);
        expect(toggleLevelUpBoost(['str'], 'str', 1)).toEqual([]);
        expect(toggleLevelUpBoost([], 'dex', 1)).toEqual(['dex']);
    });

    it('una caratteristica già usata nel blocco non si aggiunge, ma si può togliere', () => {
        expect(toggleLevelUpBoost([], 'str', 1, ['str'])).toEqual([]);
        expect(toggleLevelUpBoost([], 'dex', 1, ['str'])).toEqual(['dex']);
        expect(toggleLevelUpBoost(['str'], 'str', 1, ['str'])).toEqual([]);
    });

    it('tolta l\'Intelligenza del livello, va via l\'abilità che pagava; la scheda in ingresso resta intera', () => {
        const sheet = frozen(fixture('Q19b-investigatore-L9'));
        const result = applyLevelUpBoosts(sheet, 7, ['str']);
        expect(result.abilityBoosts.levelUp[7]).toEqual(['str']);
        expect(result.intBonusSkills).toEqual({});
        expect(sheet.intBonusSkills).toEqual({ 7: ['Crafting'] });
    });

    it('a quattro aumenti, l\'abilità tolta torna non addestrata', () => {
        const base = fixture('DC2-guerriero-mago-L5');
        const sheet = frozen(trained({ ...base, intBonusSkills: { 5: ['Nature'] } }, 'Nature'));
        const result = applyLevelUpBoosts(sheet, 5, sheet.abilityBoosts.levelUp[5]!.filter(a => a !== 'int'));
        expect(result.intBonusSkills).toEqual({});
        expect(rank(result, 'Nature')).toBe('untrained');
    });
});
