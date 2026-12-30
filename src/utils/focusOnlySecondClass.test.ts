/**
 * Dual Class (Gamemastery Guide p. 193): le classi con soli incantesimi di focalizzazione (Campione, Monaco con incantesimi qi, Ranger con
 * incantesimi del guardiano) anche come SECONDA classe: l'incantesimo c'è, usa tradizione, caratteristica e grado della sua classe (come
 * da sola) e la riserva resta una. Con la variante spenta non c'è nulla.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getDeities } from '../data/deities';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getFocusSpellSource, getSpellSources } from './spellSources';
import { getFocusSpellStats, spellRowTradition } from './spellPanelStats';
import { initializeSpellcastingForClass, updateSpellSlotsForLevel } from './spellcastingInitializer';
import { getWizardArcaneSchools } from './wizardArcaneSchool';

const healDeity = () => getDeities().find(d => d.font === 'heal')!.id;
const spellId = (name: string) => getSpells().find(s => s.name === name)!.id;
const school = () => Object.values(getWizardArcaneSchools()).find(s => s.schoolSpells.initial)!.id;
const feat = (name: string, level: number, slotType: 'class' | 'secondClass', choiceMap?: Record<string, string>): CharacterFeat => {
    const found = getFeats().find(f => f.name === name)!;
    return { featId: found.rawId || found.id, level, source: 'class', slotType, ...(choiceMap ? { choiceMap, choices: Object.values(choiceMap) } : {}) };
};

/** Come il builder: alla scelta della classe nasce il blocco incantesimi, poi il ricalcolo. */
const build = (c: Character) => recalculateCharacter(updateSpellSlotsForLevel(initializeSpellcastingForClass(c)));

function solo(className: string, level: number, extra: Partial<Character> = {}): Character {
    const c = createEmptyCharacter();
    return build({ ...c, id: `solo-${className}`, level, classId: getClassIdByName(className)!, ...extra });
}

function dual(first: string, second: string, level: number, extra: Partial<Character> = {}, on = true): Character {
    const c = createEmptyCharacter();
    return build({
        ...c, id: `${first}-${second}`, level,
        classId: getClassIdByName(first)!,
        classSpecializationId: first === 'Wizard' ? school() : undefined,
        secondaryClassId: getClassIdByName(second)!,
        variantRules: { ...c.variantRules, dualClass: on },
        ...extra,
    });
}

const numbers = (c: Character, id: string) => {
    const s = getFocusSpellSource(c, id);
    return s && { tradition: s.tradition, keyAbility: s.keyAbility, proficiency: s.proficiency };
};
const knows = (c: Character, id: string) => !!c.spellcasting?.focusSpells?.includes(id);

describe('Campione come seconda classe', () => {
    it.each([1, 9, 19])('Guerriero + Campione al %i: Imposizione delle Mani coi numeri del Campione da solo; variante spenta, niente', (level) => {
        const extra = { deityId: healDeity() };
        const lay = spellId('Lay on Hands');
        const alone = solo('Champion', level, extra);
        const c = dual('Fighter', 'Champion', level, extra);
        expect(knows(alone, lay)).toBe(true);
        expect(knows(c, lay)).toBe(true);
        expect(numbers(c, lay)).toEqual(numbers(alone, lay));
        expect(c.spellcasting?.focusPool).toEqual(alone.spellcasting?.focusPool);
        expect({ t: c.spellcasting?.tradition, a: c.spellcasting?.keyAbility }).toEqual({ t: alone.spellcasting?.tradition, a: alone.spellcasting?.keyAbility });
        expect(knows(dual('Fighter', 'Champion', level, extra, false), lay)).toBe(false);
    });

    it('al 19 anche Hero\'s Defiance', () => {
        const extra = { deityId: healDeity() };
        const defiance = spellId('Hero\'s Defiance');
        expect(knows(solo('Champion', 19, extra), defiance)).toBe(true);
        expect(knows(dual('Fighter', 'Champion', 19, extra), defiance)).toBe(true);
        expect(knows(dual('Fighter', 'Champion', 19, extra, false), defiance)).toBe(false);
    });

    it('Mago + Campione: la devozione usa Carisma e tradizione divina, il blocco del Mago resta arcano su Intelligenza, riserva unica', () => {
        const c = dual('Wizard', 'Champion', 5, { deityId: healDeity() });
        expect(numbers(c, spellId('Lay on Hands'))).toMatchObject({ tradition: 'divine', keyAbility: 'cha' });
        expect(c.spellcasting).toMatchObject({ tradition: 'arcane', keyAbility: 'int' });
        expect(c.spellcasting?.focusPool?.max).toBe(2);
        // i numeri che la scheda Incantesimi mostra (CD e attacco), non solo la fonte
        const alone = solo('Champion', 5, { deityId: healDeity(), abilityScores: c.abilityScores });
        const shown = (sheet: Character) => { const s = getFocusSpellStats(sheet, spellId('Lay on Hands')); return [s.spellDC, s.spellAttack]; };
        expect(shown(c)).toEqual(shown(alone));
    });
});

describe('Monaco come seconda classe', () => {
    const qi = (slot: 'class' | 'secondClass') => [feat('Qi Spells', 1, slot, { qiSpell: 'Inner Upheaval' })];

    it.each([1, 9])('Mago + Monaco al %i: l\'incantesimo qi coi numeri del Monaco da solo (Saggezza), non del Mago', (level) => {
        const upheaval = spellId('Inner Upheaval');
        const alone = solo('Monk', level, { feats: qi('class') });
        const c = dual('Wizard', 'Monk', level, { feats: qi('secondClass') });
        expect(knows(c, upheaval)).toBe(true);
        expect(numbers(c, upheaval)).toEqual(numbers(alone, upheaval));
    });

    it('Guerriero + Monaco: tradizione e caratteristica del blocco come il Monaco da solo', () => {
        const alone = solo('Monk', 9, { feats: qi('class') });
        const c = dual('Fighter', 'Monk', 9, { feats: qi('secondClass') });
        expect(c.spellcasting).toMatchObject({ tradition: alone.spellcasting!.tradition, keyAbility: alone.spellcasting!.keyAbility });
    });
});

describe('Ranger come seconda classe', () => {
    const warden = (slot: 'class' | 'secondClass') => [feat('Initiate Warden', 1, slot, { wardenSpell: 'Gravity Weapon' })];

    it.each([1, 9])('Mago + Ranger al %i: l\'incantesimo del guardiano coi numeri del Ranger da solo (primevo, Saggezza)', (level) => {
        const gravity = spellId('Gravity Weapon');
        const alone = solo('Ranger', level, { feats: warden('class') });
        const c = dual('Wizard', 'Ranger', level, { feats: warden('secondClass') });
        expect(knows(c, gravity)).toBe(true);
        expect(numbers(c, gravity)).toEqual(numbers(alone, gravity));
    });

    it('Guerriero + Ranger Vindicator: il Marchio del Vendicatore, divino, con la sua riserva; variante spenta no', () => {
        const mark = spellId('Vindicator\'s Mark');
        const alone = solo('Ranger', 3, { classSpecializationId: 'ranger_vindication' });
        const c = dual('Fighter', 'Ranger', 3, { secondaryClassSpecializationId: 'ranger_vindication' });
        expect(knows(alone, mark)).toBe(true);
        expect(knows(c, mark)).toBe(true);
        expect(numbers(c, mark)).toEqual(numbers(alone, mark));
        expect(c.spellcasting?.focusPool).toEqual(alone.spellcasting?.focusPool);
        expect(c.spellcasting?.tradition).toBe(alone.spellcasting?.tradition);
        const off = dual('Fighter', 'Ranger', 3, { secondaryClassSpecializationId: 'ranger_vindication' }, false);
        expect(knows(off, mark)).toBe(false);
    });
});

describe('Talento del Campione che dà un incantesimo senza il tratto champion', () => {
    it('Mago + Campione: l\'incantesimo di dominio di Deity\'s Domain usa i numeri del Campione', () => {
        const extra = { deityId: healDeity() };
        const domain = (slot: 'class' | 'secondClass') => [feat('Deity\'s Domain', 1, slot, { deitysDomain: 'healing' })];
        const blessing = spellId('Healer\'s Blessing');
        const alone = solo('Champion', 5, { ...extra, feats: domain('class') });
        const c = dual('Wizard', 'Champion', 5, { ...extra, feats: domain('secondClass') });
        expect(knows(alone, blessing)).toBe(true);
        expect(knows(c, blessing)).toBe(true);
        expect(numbers(c, blessing)).toEqual(numbers(alone, blessing));
    });
});

describe('Seconda classe incantatrice: gli incantesimi dei suoi talenti seguono la sua classe, non la prima', () => {
    const cases = [
        { second: 'Bard', featName: 'Hymn of Healing', spell: 'Hymn of Healing', choice: undefined },
        { second: 'Oracle', featName: 'Domain Acumen', spell: 'Healer\'s Blessing', choice: { domainAcumen: 'healing' } },
    ];

    it.each(cases)('Mago + $second ($featName): come il $second da solo; variante spenta niente', ({ second, featName, spell, choice }) => {
        const id = spellId(spell);
        const alone = solo(second, 5, { feats: [feat(featName, 4, 'class', choice)] });
        const c = dual('Wizard', second, 5, { feats: [feat(featName, 4, 'secondClass', choice)] });
        expect(knows(alone, id)).toBe(true);
        expect(knows(c, id)).toBe(true);
        expect(numbers(c, id)).toEqual(numbers(alone, id));
        expect(spellRowTradition(c, id, true)).toBe(spellRowTradition(alone, id, true));
        expect(knows(dual('Wizard', second, 5, { feats: [feat(featName, 4, 'secondClass', choice)] }, false), id)).toBe(false);
        // la voce «segue i tuoi incantesimi» dice la stessa cosa della fonte usata
        const followed = getSpellSources(c).filter(s => s.kind === 'devotion' || s.kind === 'focus-feat').filter(s => s.focusSpellIds?.includes(id));
        for (const source of followed) expect(source.tradition).toBe(numbers(alone, id)!.tradition);
    });

    // La prima classe senza incantesimi propri non prende i numeri del Mago per i talenti suoi
    it('Ranger + Mago (Initiate Warden): i numeri del Ranger da solo', () => {
        const id = spellId('Gravity Weapon');
        const feats = [feat('Initiate Warden', 4, 'class', { wardenSpell: 'Gravity Weapon' })];
        const alone = solo('Ranger', 5, { feats });
        expect(knows(alone, id)).toBe(true);
        const c = dual('Ranger', 'Wizard', 5, { feats });
        expect(numbers(c, id)).toEqual(numbers(alone, id));
        const named = getSpellSources(c).filter(s => s.focusSpellIds?.includes(id));
        expect(named.map(s => `${s.kind}:${s.tradition}`)).toEqual(named.map(s => `${s.kind}:primal`));
    });

    it.each(cases)('$second + Mago: nella prima posizione i numeri restano quelli del $second', ({ second, featName, spell, choice }) => {
        const id = spellId(spell);
        const alone = solo(second, 5, { feats: [feat(featName, 4, 'class', choice)] });
        const c = dual(second, 'Wizard', 5, { feats: [feat(featName, 4, 'class', choice)] });
        expect(numbers(c, id)).toEqual(numbers(alone, id));
    });
});

describe('Due classi con soli incantesimi di focalizzazione', () => {
    const extra = { deityId: healDeity() };
    const pick = {
        Champion: { spell: 'Lay on Hands', feats: () => [] as CharacterFeat[] },
        Monk: { spell: 'Inner Upheaval', feats: (slot: 'class' | 'secondClass') => [feat('Qi Spells', 1, slot, { qiSpell: 'Inner Upheaval' })] },
        Ranger: { spell: 'Gravity Weapon', feats: (slot: 'class' | 'secondClass') => [feat('Initiate Warden', 1, slot, { wardenSpell: 'Gravity Weapon' })] },
    };

    it.each([['Champion', 'Monk'], ['Monk', 'Champion'], ['Ranger', 'Champion'], ['Champion', 'Ranger']] as const)(
        '%s + %s: ogni incantesimo coi numeri della sua classe', (first, second) => {
            const c = dual(first, second, 5, { ...extra, feats: [...pick[first].feats('class'), ...pick[second].feats('secondClass')] });
            for (const name of [first, second]) {
                const alone = solo(name, 5, { ...extra, feats: pick[name].feats('class') });
                const id = spellId(pick[name].spell);
                expect(knows(c, id), name).toBe(true);
                expect(numbers(c, id), name).toEqual(numbers(alone, id));
            }
        });
});
