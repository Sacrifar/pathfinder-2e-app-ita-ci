/**
 * Tradizione degli incantesimi qi del Monaco (Player Core 2, riquadro «Qi Spells», p. 119: «When you gain your first qi spell, you
 * decide whether your qi spells are divine or occult spells»; Saggezza). La scelta sta nel piano di Creazione, sotto il primo talento
 * qi, e vale per il Monaco come prima o seconda classe. Senza scelta (personaggi già salvati) restano divini.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getFocusSpellSource, getSpellSources } from './spellSources';
import { getFocusSpellStats, spellRowTradition } from './spellPanelStats';
import { initializeSpellcastingForClass, updateSpellSlotsForLevel } from './spellcastingInitializer';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { applyFeatSelection, applyGrantedFeats } from './featSelection';
import { parseGrantedItems } from './featChoiceParsing';
import { buildLevelSections } from '../components/desktop/levelSections';

const spellId = (name: string) => getSpells().find(s => s.name === name)!.id;
const feat = (name: string, level: number, slotType: 'class' | 'secondClass', choiceMap?: Record<string, string>): CharacterFeat => {
    const found = getFeats().find(f => f.name === name)!;
    return { featId: found.rawId || found.id, level, source: 'class', slotType, ...(choiceMap ? { choiceMap, choices: Object.values(choiceMap) } : {}) };
};
const qi = (slot: 'class' | 'secondClass' = 'class', level = 1) => feat('Qi Spells', level, slot, { qiSpell: 'Inner Upheaval' });

const build = (c: Character) => recalculateCharacter(updateSpellSlotsForLevel(initializeSpellcastingForClass(c)));

function monk(level: number, extra: Partial<Character> = {}): Character {
    return build({ ...createEmptyCharacter(), id: 'qi-monk', level, classId: getClassIdByName('Monk')!, feats: [qi()], ...extra } as Character);
}

function dual(first: string, level: number, extra: Partial<Character> = {}, on = true): Character {
    const c = createEmptyCharacter();
    return build({
        ...c, id: `qi-${first}-Monk`, level, classId: getClassIdByName(first)!, secondaryClassId: getClassIdByName('Monk')!,
        variantRules: { ...c.variantRules, dualClass: on }, feats: [qi('secondClass')], ...extra,
    } as Character);
}

const UPHEAVAL = () => spellId('Inner Upheaval');
const tradition = (c: Character) => getFocusSpellSource(c, UPHEAVAL())?.tradition;
const numbers = (c: Character) => {
    const s = getFocusSpellStats(c, UPHEAVAL());
    return [s.spellDC, s.spellAttack];
};

const slot = (c: Character, language: 'en' | 'it' = 'en') =>
    getFeaturePlanChoices(c, { t: key => key, language, getName: e => (language === 'it' && (e as { nameIt?: string }).nameIt) || e.name })
        .filter(s => s.id === 'monk-qi-tradition');

describe('tradizione degli incantesimi qi: scheda, CD e attacco', () => {
    it.each<{ caso: string; make: (extra: Partial<Character>) => Character }>([
        { caso: 'Monaco', make: extra => monk(5, extra) },
        { caso: 'Guerriero + Monaco', make: extra => dual('Fighter', 5, extra) },
        { caso: 'Mago + Monaco', make: extra => dual('Wizard', 5, extra) },
        { caso: 'Monaco + Mago', make: extra => monk(5, { ...extra, secondaryClassId: getClassIdByName('Wizard')!, variantRules: { ...createEmptyCharacter().variantRules, dualClass: true } }) },
    ])('$caso: senza scelta divina, poi occulta, poi di nuovo divina; CD e attacco invariati', ({ make }) => {
        const saved = make({});
        expect(tradition(saved)).toBe('divine');
        const occult = make({ monkQiTradition: 'occult' });
        expect(tradition(occult)).toBe('occult');
        expect(spellRowTradition(occult, UPHEAVAL(), true)).toBe('occult');
        expect(getFocusSpellSource(occult, UPHEAVAL())).toMatchObject({ keyAbility: 'wis', proficiency: getFocusSpellSource(saved, UPHEAVAL())!.proficiency });
        expect(numbers(occult)).toEqual(numbers(saved));
        expect(tradition(recalculateCharacter({ ...occult, monkQiTradition: 'divine' }))).toBe('divine');
        // il secondo ricalcolo non cambia nulla
        expect(getSpellSources(recalculateCharacter(occult))).toEqual(getSpellSources(occult));
    });

    it('Monaco e Guerriero + Monaco: anche il blocco incantesimi (intestazione, stampa) segue la scelta', () => {
        expect(monk(5, { monkQiTradition: 'occult' }).spellcasting).toMatchObject({ tradition: 'occult', keyAbility: 'wis' });
        expect(dual('Fighter', 5, { monkQiTradition: 'occult' }).spellcasting).toMatchObject({ tradition: 'occult', keyAbility: 'wis' });
    });

    it('Mago + Monaco: il blocco del Mago resta arcano', () => {
        expect(dual('Wizard', 5, { monkQiTradition: 'occult' }).spellcasting).toMatchObject({ tradition: 'arcane', keyAbility: 'int' });
    });

    it('cambiata dal piano su una scheda già calcolata', () => {
        const c = monk(5);
        const [choice] = slot(c);
        const next = choice.select(c, 'occult');
        expect(next.monkQiTradition).toBe('occult');
        expect(tradition(next)).toBe('occult');
        expect(next.spellcasting?.tradition).toBe('occult');
    });

    it('con una dedica da incantatore il blocco è della dedica e l\'incantesimo qi resta occulto; tolta la dedica anche il blocco', () => {
        const dedication = feat('Cleric Dedication', 2, 'class');
        const c = monk(5, { feats: [qi(), dedication], monkQiTradition: 'occult', abilityScores: { ...createEmptyCharacter().abilityScores, wis: 16 } });
        expect(c.spellcasting?.archetypeCasting).toBeTruthy();
        expect(tradition(c)).toBe('occult');
        const without = recalculateCharacter({ ...c, feats: [qi()] });
        expect(without.spellcasting?.tradition).toBe('occult');
        expect(tradition(without)).toBe('occult');
    });

    it('con una dedica di devozione (Blessed One) la scelta vale ancora, anche cambiata dopo', () => {
        const feats = [qi(), feat('Blessed One Dedication', 2, 'class')];
        const c = monk(5, { feats });
        expect(tradition(c)).toBe('divine');
        const occult = recalculateCharacter({ ...c, monkQiTradition: 'occult' });
        expect(tradition(occult)).toBe('occult');
        expect(occult.spellcasting?.tradition).toBe('occult');
        expect(getFocusSpellSource(occult, UPHEAVAL())?.keyAbility).toBe('wis');
    });

    it('builder: sotto il livello del talento e poi su, e Classe Doppia spenta e riaccesa, la scelta resta', () => {
        const up = monk(5, { feats: [qi('class', 4)], monkQiTradition: 'occult' });
        const down = recalculateCharacter({ ...up, level: 3 });
        expect(down.monkQiTradition).toBe('occult');
        expect(tradition(recalculateCharacter({ ...down, level: 5 }))).toBe('occult');

        const two = dual('Fighter', 5, { monkQiTradition: 'occult' });
        const off = recalculateCharacter({ ...two, variantRules: { ...two.variantRules, dualClass: false } });
        expect(off.monkQiTradition).toBe('occult');
        expect(tradition(recalculateCharacter({ ...off, variantRules: { ...off.variantRules, dualClass: true } }))).toBe('occult');
    });
});

describe('tradizione degli incantesimi qi: la scelta nel piano di Creazione', () => {
    it('un Monaco con Incantesimi del Qi ha una scelta, senza valore, sotto il talento e al suo livello', () => {
        const c = monk(5, { feats: [feat('Elemental Fist', 2, 'class'), qi('class', 4)] });
        const [choice, ...more] = slot(c);
        expect(more).toEqual([]);
        expect(choice).toMatchObject({ parentId: 'feat-1', level: 4, value: '', prompt: 'spellcasting.tradition' });
        expect(choice.options.map(o => o.value)).toEqual(['divine', 'occult']);
    });

    it('preso due volte, la scelta è una sola, sotto la copia di livello più basso', () => {
        const c = monk(8, { feats: [feat('Qi Spells', 6, 'class', { qiSpell: 'Qi Rush' }), qi('class', 1)] });
        expect(slot(c).map(s => s.parentId)).toEqual(['feat-1']);
    });

    it('anche come seconda classe; non con la variante spenta o senza talento qi', () => {
        expect(slot(dual('Wizard', 5))).toHaveLength(1);
        expect(slot(dual('Wizard', 5, {}, false))).toEqual([]);
        expect(slot(monk(5, { feats: [] }))).toEqual([]);
    });
});

/** Un non Monaco con Monk Dedication e Kata di Base -> Incantesimi del Qi, concessi come li concede la scelta del talento. */
function archetype(cls: string, extra: Partial<Character> = {}): Character {
    const base = createEmptyCharacter();
    const c = { ...base, id: `qi-arch-${cls}`, level: 6, classId: getClassIdByName(cls)!, variantRules: { ...base.variantRules, freeArchetype: true }, ...extra } as Character;
    const inSlot = (name: string, level: number, choiceMap?: Record<string, string>): CharacterFeat =>
        ({ ...feat(name, level, 'class', choiceMap), slotType: 'archetype' });
    const kata = getFeats().find(f => f.name === 'Basic Kata')!;
    const picked = [inSlot('Monk Dedication', 2), inSlot('Basic Kata', 4, { basicKata: 'qi-spells' })];
    const granted = applyGrantedFeats({ ...c, feats: picked }, picked, kata, parseGrantedItems(kata), { basicKata: 'qi-spells' }, 4, 'archetype', undefined)
        .map(f => (f.grantedBy === 'basic-kata' ? { ...f, choiceMap: { qiSpell: 'Inner Upheaval' }, choices: ['Inner Upheaval'] } : f));
    return build({ ...c, feats: granted });
}

const stats = (c: Character) => {
    const source = getFocusSpellSource(c, UPHEAVAL());
    return source && [source.tradition, source.keyAbility, source.proficiency];
};

describe('incantesimi qi presi con l\'archetipo (non Monaco)', () => {
    // Punteggi di partenza (il ricalcolo ricostruisce le caratteristiche da qui e dagli aumenti): Int 18, Sag 16, Car 14
    const wise = { abilityBaseScores: { int: 18, wis: 16, cha: 14 } };

    it.each(['Fighter', 'Wizard', 'Sorcerer', 'Champion', 'Ranger'])('%s: fonte propria su Saggezza, divina finché non si sceglie, poi occulta', cls => {
        const c = archetype(cls, wise);
        expect(stats(c)).toEqual(['divine', 'wis', 'trained']);
        expect(stats(recalculateCharacter({ ...c, monkQiTradition: 'occult' }))).toEqual(['occult', 'wis', 'trained']);
    });

    it('CD e attacco usano la Saggezza, non la caratteristica della classe', () => {
        // Sag 16 (+3), addestrato a L6 (+8); l'Intelligenza del Mago (+4) non c'entra
        expect(numbers(archetype('Wizard', wise))).toEqual([21, 11]);
    });

    it('Guerriero: anche il blocco (intestazione, stampa) è quello degli incantesimi qi; il Mago tiene il suo', () => {
        const fighter = archetype('Fighter', wise);
        expect([fighter.spellcasting?.tradition, fighter.spellcasting?.keyAbility]).toEqual(['divine', 'wis']);
        expect(recalculateCharacter({ ...fighter, monkQiTradition: 'occult' }).spellcasting?.tradition).toBe('occult');
        const wizard = archetype('Wizard', wise);
        expect([wizard.spellcasting?.tradition, wizard.spellcasting?.keyAbility]).toEqual(['arcane', 'int']);
        // tolto il talento, il blocco del Guerriero torna neutro
        const gone = recalculateCharacter({ ...fighter, feats: fighter.feats.filter(f => f.slotType !== 'archetype') });
        expect(gone.spellcasting?.focusSpells ?? []).toEqual([]);
        expect(gone.spellcasting?.keyAbility).not.toBe('wis');
    });

    it('nel piano la scelta è una e sta sotto Kata di Base, dopo l\'incantesimo qi', () => {
        const c = archetype('Fighter', wise);
        expect(slot(c)).toHaveLength(1);
        const rows = buildLevelSections({
            character: c, t: (k: string) => k, language: 'en', getName: (e: { name: string }) => e.name, choiceSummary: () => '',
            ancestryName: '', className: 'Fighter', secondaryClassName: '', backgroundName: '', heritageName: '',
            onOpenSelection: () => undefined, onOpenFeatBrowser: () => undefined,
        } as unknown as Parameters<typeof buildLevelSections>[0]).find(s => s.level === 4)!.choices.map(r => r.id);
        const pick = rows.findIndex(id => id.endsWith('-basicKata'));
        expect(rows.slice(pick + 1, pick + 3)).toEqual([expect.stringMatching(/-qiSpell$/), 'monk-qi-tradition']);
    });

    it('Student of Perfection: occulti per regola, nessuna scelta', () => {
        // Gli Incantesimi del Qi sono quelli che concede la Dedizione stessa: Kata di Base richiede la Dedizione da Monaco
        const dedication = getFeats().find(f => f.name === 'Student of Perfection Dedication')!;
        const fighter = { ...createEmptyCharacter(), id: 'qi-student', level: 6, classId: getClassIdByName('Fighter')!, ...wise } as unknown as Character;
        const picked = applyFeatSelection(fighter, {
            feat: dedication, source: 'class', slotType: 'class', level: 2,
            choices: { houseOfPerfectionElement: 'fire' }, grantedItems: parseGrantedItems(dedication),
        }, 0)!;
        const c = build({
            ...picked,
            feats: picked.feats.map(f => (f.grantedBy === dedication.id ? { ...f, choiceMap: { qiSpell: 'Inner Upheaval' }, choices: ['Inner Upheaval'] } : f)),
        });
        expect(stats(c)).toEqual(['occult', 'wis', 'trained']);
        expect(slot(c)).toEqual([]);
    });
});

// Student of Perfection Dedication (Lost Omens World Guide): «Your ki spells from Student of Perfection are occult spells»
describe('Monaco + Student of Perfection: occulti solo gli incantesimi qi della dedizione', () => {
    const dedication = () => getFeats().find(f => f.name === 'Student of Perfection Dedication')!;
    const RUSH = () => spellId('Qi Rush');
    const of = (c: Character, id: string) => getFocusSpellSource(c, id)?.tradition;
    /** La dedizione presa nel builder: concede il suo Incantesimi del Qi, di cui si sceglie qui l'incantesimo (Qi Rush) */
    function takeDedication(c: Character, slotType: 'class' | 'secondClass' = 'class'): Character {
        const picked = applyFeatSelection(c, {
            feat: dedication(), source: 'class', slotType, level: 2,
            choices: { houseOfPerfectionElement: 'fire' }, grantedItems: parseGrantedItems(dedication()),
        }, 0)!;
        const feats = picked.feats.map(f => (f.grantedBy === dedication().id ? { ...f, choiceMap: { qiSpell: 'Qi Rush' }, choices: ['Qi Rush'] } : f));
        return recalculateCharacter({ ...picked, feats });
    }

    it('solo quello della dedizione: occulto anche con la scelta divina, blocco occulto, nessuna scelta da fare', () => {
        const c = takeDedication(monk(5, { feats: [], monkQiTradition: 'divine' }));
        expect(c.spellcasting?.focusSpells).toContain(RUSH());
        expect(getFocusSpellSource(c, RUSH())).toMatchObject({ tradition: 'occult', keyAbility: 'wis' });
        expect(c.spellcasting?.tradition).toBe('occult');
        expect(slot(c)).toEqual([]);
    });

    it('anche se la voce concessa ricorda la dedizione per _id Foundry', () => {
        const c = takeDedication(monk(5, { feats: [], monkQiTradition: 'divine' }));
        const byRawId = recalculateCharacter({ ...c, feats: c.feats.map(f => (f.grantedBy === dedication().id ? { ...f, grantedBy: dedication().rawId } : f)) });
        expect(byRawId.feats.some(f => f.grantedBy === dedication().rawId)).toBe(true);
        expect(of(byRawId, RUSH())).toBe('occult');
    });

    it('poi un Incantesimi del Qi del Monaco: quello segue la scelta, quello della dedizione resta occulto', () => {
        const withDedication = takeDedication(monk(8, { feats: [] }));
        const c = recalculateCharacter({ ...withDedication, feats: [...withDedication.feats, qi('class', 4)] });
        expect([of(c, UPHEAVAL()), of(c, RUSH())]).toEqual(['divine', 'occult']);
        expect(c.spellcasting?.tradition).toBe('divine');
        const [choice, ...more] = slot(c);
        expect(more).toEqual([]);
        expect(choice).toMatchObject({ level: 4, parentId: `feat-${c.feats.findIndex(f => f.level === 4)}` });
        expect([of(choice.select(c, 'occult'), UPHEAVAL()), of(choice.select(c, 'occult'), RUSH())]).toEqual(['occult', 'occult']);
    });

    it('Incantesimi del Qi preso prima della dedizione: resta com\'è scelto', () => {
        const c = takeDedication(monk(5));
        expect(of(c, UPHEAVAL())).toBe('divine');
        expect(c.spellcasting?.tradition).toBe('divine');
        expect(slot(c)).toHaveLength(1);
    });

    // Monaco: esperto al 9° e maestro al 17° negli attacchi e CD degli incantesimi qi, anche in quelli della dedizione
    it.each([[9, 'expert'], [17, 'master']] as const)('al %i° la fonte della dedizione ha il grado del Monaco (%s), con o senza un qi proprio', (level, rank) => {
        const only = takeDedication(monk(level, { feats: [] }));
        expect(getFocusSpellSource(only, RUSH())?.proficiency).toBe(rank);
        const both = recalculateCharacter({ ...only, feats: [...only.feats, qi('class', 4)] });
        expect(getFocusSpellSource(both, RUSH())?.proficiency).toBe(rank);
        const own = getFocusSpellStats(both, UPHEAVAL());
        const granted = getFocusSpellStats(both, RUSH());
        expect([granted.spellDC, granted.spellAttack]).toEqual([own.spellDC, own.spellAttack]);
        const alone = getFocusSpellStats(only, RUSH());
        expect([alone.spellDC, alone.spellAttack]).toEqual([own.spellDC, own.spellAttack]);
    });

    it('Monaco come seconda classe al 9°: la fonte della dedizione ha il grado del Monaco', () => {
        const c = takeDedication(dual('Fighter', 9), 'secondClass');
        expect(getFocusSpellSource(c, RUSH())?.proficiency).toBe(getFocusSpellSource(c, UPHEAVAL())?.proficiency);
        expect(getFocusSpellSource(c, RUSH())?.proficiency).toBe('expert');
    });

    it('Monaco come seconda classe: occulto quello della dedizione, il suo resta divino', () => {
        const only = takeDedication(dual('Fighter', 5, { feats: [], monkQiTradition: 'divine' }), 'secondClass');
        expect(of(only, RUSH())).toBe('occult');
        expect(only.spellcasting?.tradition).toBe('occult');
        const own = takeDedication(dual('Fighter', 5), 'secondClass');
        expect(of(own, UPHEAVAL())).toBe('divine');
        const both = recalculateCharacter({ ...only, level: 8, feats: [...only.feats, qi('secondClass', 4)] });
        expect([of(both, UPHEAVAL()), of(both, RUSH())]).toEqual(['divine', 'occult']);
    });
});
