/**
 * Dual Class: specializzazione della seconda classe (stirpe, dottrina, patrono, musa, scuola) scelta dal piano dei livelli sotto la riga della
 * seconda classe, salvata in `secondaryClassSpecializationId`. Si sceglie DOPO che il blocco della seconda classe esiste gia' (il caso reale):
 * tradizione e grado devono seguire la scelta, il ricalcolo restare stabile e il salvataggio ricaricarsi identico.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { applySecondaryClassSelection } from './characterSelections';
import { calculateMaxFocusPoints } from './focusCalculator';
import { classes } from '../data';
import { buildLevelSections } from '../components/desktop/levelSections';
import { ELEMENTAL_SCHOOL_ID } from './wizardArcaneSchool';
import { getSpellcastingStats } from './spellStats';
import { secondaryClassView } from './secondaryClassView';

const labels = { t: (k: string) => k, getName: (e: { name: string }) => e.name, language: 'en' } as Parameters<typeof getFeaturePlanChoices>[1];

function dual(first: string, second: string, level: number, extra: Partial<Character> = {}): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter(initializeSpellcastingForClass({
        ...c, id: `pg-${first}-${second}`, level, classId: getClassIdByName(first)!, secondaryClassId: getClassIdByName(second)!,
        variantRules: { ...c.variantRules, dualClass: true }, ...extra,
    }));
}

const secondRows = (c: Character) => getFeaturePlanChoices(c, labels).filter(p => p.id === 'secondaryClassSpecialization');
/** Sceglie come il piano: la funzione `select` della riga (che ricalcola) */
const choose = (c: Character, value: string): Character => {
    const row = secondRows(c)[0];
    expect(row, 'riga della specializzazione della seconda classe').toBeDefined();
    expect(row.options.map(o => o.value)).toContain(value);
    return row.select(c, value);
};
/** Stabile e ricaricabile: un secondo ricalcolo non cambia nulla, il salvataggio si ricarica identico */
const expectSettled = (c: Character) => {
    expect(recalculateCharacter(c)).toEqual(c);
    // salvato cosi' com'e' dopo la scelta: il blocco della seconda classe si ricarica identico
    expect(migrateCharacter(JSON.parse(JSON.stringify(c))).secondarySpellcasting).toEqual(JSON.parse(JSON.stringify(c.secondarySpellcasting)));
    const saved = JSON.parse(JSON.stringify(recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify(c))))));
    expect(migrateCharacter(JSON.parse(JSON.stringify(saved)))).toEqual(saved);
};

describe('Dual Class: riga della specializzazione della seconda classe nel piano', () => {
    it('sta sotto la riga della seconda classe, con le opzioni della seconda classe (Mago + Stregone: stirpi)', () => {
        const rows = secondRows(dual('Wizard', 'Sorcerer', 5));
        expect(rows).toHaveLength(1);
        expect(rows[0]).toMatchObject({ parentId: 'secondaryClass', level: 1, value: '' });
        expect(rows[0].options.map(o => o.value)).toEqual(expect.arrayContaining(['bloodline_aberrant', 'bloodline_angelic']));
        // la riga della prima classe resta quella del Mago (scuola), non diventa una stirpe
        expect(getFeaturePlanChoices(dual('Wizard', 'Sorcerer', 5), labels).find(p => p.id === 'wizard-school')).toBeDefined();
    });

    it('nel piano disegnato (desktop e mobile usano buildLevelSections) la riga sta subito sotto la riga della seconda classe', () => {
        const c = dual('Wizard', 'Sorcerer', 5);
        const level1 = buildLevelSections({
            character: c, ...labels, choiceSummary: () => '', ancestryName: '', className: 'Wizard', secondaryClassName: 'Sorcerer',
            backgroundName: '', heritageName: '', selectedAncestry: undefined, selectedBackground: undefined, selectedClass: classes.find(x => x.id === c.classId),
            onOpenSelection: () => {}, openChoiceModal: () => {},
        }).find(s => s.level === 1)!.choices;
        const at = level1.findIndex(ch => ch.id === 'secondaryClass');
        expect(at).toBeGreaterThanOrEqual(0);
        expect(level1[at + 1]).toMatchObject({ id: 'secondaryClassSpecialization', parentId: 'secondaryClass' });
    });

    it('Doppia Classe spenta: la riga sparisce, il valore salvato resta (torna con la variante)', () => {
        const chosen = choose(dual('Wizard', 'Sorcerer', 5), 'bloodline_aberrant');
        const off = recalculateCharacter({ ...chosen, variantRules: { ...chosen.variantRules, dualClass: false } });
        expect(secondRows(off)).toEqual([]);
        expect(off.secondaryClassSpecializationId).toBe('bloodline_aberrant');
        const on = recalculateCharacter({ ...off, variantRules: { ...off.variantRules, dualClass: true } });
        expect(secondRows(on)[0].value).toBe('bloodline_aberrant');
        expect(on.secondarySpellcasting?.tradition).toBe('occult');
    });

    it('la scelta tocca solo la seconda classe: specializzazione e talenti della prima restano', () => {
        const base = dual('Cleric', 'Sorcerer', 5, { classSpecializationId: 'doctrine_warpriest' });
        const chosen = choose(base, 'bloodline_angelic');
        expect(chosen.classSpecializationId).toBe('doctrine_warpriest');
        expect(chosen.feats).toEqual(base.feats);
        expect(chosen.spellcasting?.tradition).toBe('divine');
    });
});

describe('Dual Class: la specializzazione scelta dopo, su un blocco che esiste gia', () => {
    it('Stregone: senza stirpe, poi aberrante (occulto), poi angelica (divino)', () => {
        let c = dual('Wizard', 'Sorcerer', 5);
        expect(c.secondarySpellcasting).toBeDefined();
        c = choose(c, 'bloodline_aberrant');
        expect(c.secondarySpellcasting?.tradition).toBe('occult');
        expectSettled(c);
        c = choose(c, 'bloodline_angelic');
        expect(c.secondarySpellcasting?.tradition).toBe('divine');
        expect(c.spellcasting?.tradition).toBe('arcane');
        expectSettled(c);
    });

    it('Strega: il patrono decide la tradizione (Guerriero + Strega: Tessitore occulto, poi Fiamma della Fede divino)', () => {
        let c = choose(dual('Fighter', 'Witch', 3), 'spinner-of-threads');
        expect(c.secondarySpellcasting?.tradition).toBe('occult');
        c = choose(c, 'faiths-flamekeeper');
        expect(c.secondarySpellcasting?.tradition).toBe('divine');
        expectSettled(c);
    });

    it('Chierico L7: la dottrina decide il grado (Combattente addestrato, Claustrale esperto)', () => {
        // Saggezza 10 (+0), come la fixture DC2 della ricetta: CD 10 + 7 + 2 = 19 addestrato, 10 + 7 + 4 = 21 esperto
        const dcOf = (x: Character) => getSpellcastingStats(secondaryClassView(x)!).spellDC;
        let c = choose(dual('Fighter', 'Cleric', 7), 'doctrine_warpriest');
        expect(c.secondarySpellcasting?.proficiency).toBe('trained');
        expect(dcOf(c)).toBe(19);
        c = choose(c, 'doctrine_cloistered');
        expect(c.secondarySpellcasting?.proficiency).toBe('expert');
        expect(dcOf(c)).toBe(21);
        expectSettled(c);
    });

    // Lingering Composition della musa insegna un incantesimo di focalizzazione: un punto in più, contato una volta (Player Core p. 298)
    it('Bardo: la musa del Maestro aggiunge un punto solo alla Riserva (Mago + Bardo)', () => {
        const before = dual('Wizard', 'Bard', 3);
        const c = choose(before, 'muse_maestro');
        expect(calculateMaxFocusPoints(c)).toBe(calculateMaxFocusPoints(before) + 1);
        expect(c.spellcasting?.focusPool?.max).toBe((before.spellcasting?.focusPool?.max ?? 0) + 1);
        expectSettled(c);
    });

    it('Mago come seconda classe: la scuola si sceglie con lo stesso campo (Guerriero + Mago)', () => {
        const c = dual('Fighter', 'Wizard', 3);
        const row = secondRows(c)[0];
        expect(row).toBeDefined();
        const school = row.options.find(o => o.value !== ELEMENTAL_SCHOOL_ID)!.value;
        const chosen = choose(c, school);
        expect(chosen.secondaryClassSpecializationId).toBe(school);
        // la scuola da' uno slot in piu' per rango e il suo incantesimo di focalizzazione, nel blocco della seconda classe
        expect(chosen.secondarySpellcasting?.spellSlots[1]?.max).toBe((c.secondarySpellcasting?.spellSlots[1]?.max ?? 0) + 1);
        expect(chosen.secondarySpellcasting?.spellSlots[2]?.max).toBe((c.secondarySpellcasting?.spellSlots[2]?.max ?? 0) + 1);
        expect(chosen.secondarySpellcasting?.classFocusSpells?.length).toBe(1);
        expect(chosen.spellcasting?.focusSpells).toEqual(chosen.secondarySpellcasting?.classFocusSpells);
        expect(chosen.classSpecializationId).toBe(c.classSpecializationId);
        expectSettled(chosen);
    });

    it('Stregone draconico come seconda classe: l\'esemplare (sotto la stirpe) decide la tradizione, primeva', () => {
        const c = choose(dual('Wizard', 'Sorcerer', 5), 'bloodline_draconic');
        const exemplar = getFeaturePlanChoices(c, labels).find(p => p.id === 'second-sorcerer-exemplar');
        expect(exemplar).toMatchObject({ parentId: 'secondaryClassSpecialization' });
        expect(exemplar!.options.map(o => o.value)).toEqual(['arcane', 'divine', 'occult', 'primal']);
        const primal = exemplar!.select(c, 'primal');
        expect(primal.sorcererExemplar).toBe('primal');
        expect(primal.secondarySpellcasting?.tradition).toBe('primal');
        expect(primal.spellcasting?.tradition).toBe('arcane');
        expectSettled(primal);
        // la riga dell'esemplare della prima classe non c'e' (la prima classe e' il Mago)
        expect(getFeaturePlanChoices(primal, labels).some(p => p.id === 'sorcerer-exemplar')).toBe(false);
    });

    it('Mago con la scuola elementale come seconda classe: la riga dell\'elemento compare sotto la scuola', () => {
        expect(secondRows(dual('Fighter', 'Wizard', 3))[0].options.map(o => o.value)).not.toContain(ELEMENTAL_SCHOOL_ID);
        const c = choose(dual('Fighter', 'Wizard', 3, {
            feats: [{ featId: 'elementalist-dedication', source: 'class', level: 2 }],
        }), ELEMENTAL_SCHOOL_ID);
        const element = getFeaturePlanChoices(c, labels).find(p => p.id === 'second-wizard-element');
        expect(element).toMatchObject({ parentId: 'secondaryClassSpecialization' });
        const fire = element!.select(c, 'fire');
        expect(fire.wizardElement).toBe('fire');
        expectSettled(fire);
    });

    it('Psichico come seconda classe: la mente subconscia si sceglie sotto la mente cosciente e porta CD e attacco su Carisma', () => {
        const start = dual('Fighter', 'Psychic', 5, { abilityBaseScores: { int: 14, cha: 18 } });
        const conscious = choose(start, secondRows(start)[0].options[0].value);
        const row = getFeaturePlanChoices(conscious, labels).find(p => p.id === 'second-psychic-subconscious');
        expect(row).toMatchObject({ parentId: 'secondaryClassSpecialization', level: 1, value: '' });
        expect(row!.options.map(o => o.value)).toEqual(['emotional-acceptance', 'gathered-lore', 'precise-discipline', 'wandering-reverie']);
        const before = getSpellcastingStats(secondaryClassView(conscious)!);
        expect(before.keyAbility).toBe('int');
        const cha = row!.select(conscious, 'emotional-acceptance');
        expect(cha.psychicSubconsciousMind).toBe('emotional-acceptance');
        expect(cha.secondarySpellcasting?.keyAbility).toBe('cha');
        const after = getSpellcastingStats(secondaryClassView(cha)!);
        expect(after.keyAbility).toBe('cha');
        // Carisma 18 contro Intelligenza 14 (punteggi di partenza): +2 su CD e attacco
        expect(after.keyMod - before.keyMod).toBe(2);
        expect(after.spellDC - before.spellDC).toBe(2);
        expect(after.spellAttack - before.spellAttack).toBe(2);
        // il potenziamento di classe resta della prima classe (Guerriero)
        expect(cha.abilityBoosts).toEqual(conscious.abilityBoosts);
        expect(getFeaturePlanChoices(cha, labels).find(p => p.id === 'second-psychic-subconscious')?.value).toBe('emotional-acceptance');
        expectSettled(cha);
        // nessuna riga della mente subconscia con un'altra seconda classe
        expect(getFeaturePlanChoices(dual('Fighter', 'Druid', 5), labels).some(p => p.id === 'second-psychic-subconscious')).toBe(false);
    });

    it('Animista, Necromante e Cineticista come seconda classe: nessuna riga (scelte in più parti, PR successiva)', () => {
        for (const second of ['Animist', 'Necromancer', 'Kineticist']) expect(secondRows(dual('Fighter', second, 3)), second).toEqual([]);
    });
});

describe('Dual Class: cambio della seconda classe', () => {
    it('Stregone → Chierico: la stirpe non passa al Chierico e l\'esemplare dello Stregone se ne va', () => {
        const sorcerer = { ...choose(dual('Wizard', 'Sorcerer', 5), 'bloodline_angelic'), sorcererExemplar: 'divine' };
        const cleric = applySecondaryClassSelection(sorcerer, getClassIdByName('Cleric')!);
        expect(cleric.secondaryClassId).toBe(getClassIdByName('Cleric'));
        expect(cleric.secondaryClassSpecializationId).toBeUndefined();
        expect(cleric.sorcererExemplar).toBeUndefined();
        expect(cleric.secondarySpellcasting?.tradition).toBe('divine');
        expect(cleric.secondarySpellcasting?.keyAbility).toBe('wis');
    });

    it('Mago → Druido come seconda classe: i campi del Mago se ne vanno; quelli della prima classe restano', () => {
        const wizard = { ...dual('Fighter', 'Wizard', 3), wizardArcaneThesis: 'spell-blending', wizardSpellbook: { spells: [{ spellId: 'x', rank: 1, source: 'learned' }] } } as Character;
        const druid = applySecondaryClassSelection(wizard, getClassIdByName('Druid')!);
        expect(druid.wizardArcaneThesis).toBeUndefined();
        expect(druid.wizardSpellbook).toBeUndefined();
        expect(druid.classId).toBe(wizard.classId);
        expect(druid.secondarySpellcasting?.tradition).toBe('primal');
    });

    it('Psichico → Druido come seconda classe: la mente subconscia se ne va', () => {
        const psychic = dual('Fighter', 'Psychic', 5, { psychicSubconsciousMind: 'emotional-acceptance' });
        expect(psychic.secondarySpellcasting?.keyAbility).toBe('cha');
        const druid = applySecondaryClassSelection(psychic, getClassIdByName('Druid')!);
        expect(druid.psychicSubconsciousMind).toBeUndefined();
        expect(druid.secondarySpellcasting?.keyAbility).toBe('wis');
    });

    it('stessa seconda classe riscelta: nulla cambia', () => {
        const c = choose(dual('Wizard', 'Sorcerer', 5), 'bloodline_aberrant');
        expect(applySecondaryClassSelection(c, c.secondaryClassId!)).toEqual(c);
    });
});
