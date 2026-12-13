/**
 * Schede QA di FL3 (tradizione degli incantesimi qi) e FL6 (talento di una variante spenta nel piano): la scelta e lo spegnimento li fa il QA
 * dalla UI. Si generano con `QA_FIXTURES_WRITE=1 npx vitest run src/utils/qaFixtures.test.ts`.
 */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import { getClassIdByName } from '../../data/classMetadata';

export const QA_SPECS_FL: QaSpec[] = [
    {
        file: 'FL3-monaco-qi-L5', no: 715, name: 'QA Monaco Qi L5', cls: 'Monk', level: 5, classKey: 'dex', boosts: ['dex', 'wis', 'con', 'str'],
        feats: [{ feat: 'Qi Spells', level: 1, choiceMap: { qiSpell: 'Inner Upheaval' }, choices: ['Inner Upheaval'] }],
        check: c => {
            expect(c.monkQiTradition).toBeUndefined();
            expect(c.spellcasting?.tradition).toBe('divine');
        },
        note: 'Monaco 5° con Incantesimi del Qi senza tradizione: in Creazione «Scelta richiesta» sotto il talento, linguetta degli incantesimi «(Divino)»; scegliendo Occulto diventa «(Occulto)»',
    },
    {
        file: 'FL3-guerriero-archetipo-qi-L6', no: 717, name: 'QA Guerriero Qi L6', cls: 'Fighter', level: 6, classKey: 'str', boosts: ['str', 'dex', 'wis', 'con'], freeArchetype: true,
        feats: [{ feat: 'Monk Dedication', slot: 'archetype', level: 2 }, { feat: 'Basic Kata', slot: 'archetype', level: 4, choiceMap: { basicKata: 'qi-spells' }, choices: ['qi-spells'] }],
        patch: c => ({ feats: c.feats.map(f => (f.grantedBy === 'basic-kata' ? { ...f, choiceMap: { qiSpell: 'Inner Upheaval' }, choices: ['Inner Upheaval'] } : f)) }),
        check: c => expect([c.spellcasting?.tradition, c.spellcasting?.keyAbility]).toEqual(['divine', 'wis']),
        note: 'Guerriero con Monk Dedication e Kata di Base (Incantesimi del Qi): sotto Kata di Base «Incantesimo qi» e «Tradizione» (Scelta richiesta); incantesimi di focalizzazione «(Divino)» su Saggezza, poi «(Occulto)»',
    },
    {
        file: 'FL6-guerriero-ladro-doppia-L6', no: 716, name: 'QA Guerriero Ladro L6', cls: 'Fighter', level: 6, classKey: 'str',
        feats: [{ feat: 'Assurance', slot: 'skill', level: 3 }],
        patch: c => ({ variantRules: { ...c.variantRules, dualClass: true }, secondaryClassId: getClassIdByName('Rogue') }),
        check: c => expect(c.variantRules?.dualClass).toBe(true),
        note: 'Doppia Classe Guerriero + Ladro con Sicurezza al 3° senza abilità scelta: spegnendo la Classe Doppia la riga diventa «Talento inattivo» e non chiede nulla',
    },
    {
        file: 'FL7-guerriero-strega-L6', no: 718, name: 'QA Guerriero Strega L6', cls: 'Fighter', level: 6, classKey: 'str', boosts: ['str', 'dex', 'int', 'con'], freeArchetype: true,
        feats: [
            { feat: 'Witch Dedication', slot: 'archetype', level: 2, choiceMap: { patron: 'paradox-of-opposites' }, choices: ['paradox-of-opposites'] },
            { feat: 'Basic Witchcraft', slot: 'archetype', level: 4, choiceMap: { basicWitchcraft: 'basic-lesson' }, choices: ['basic-lesson'] },
            { feat: 'Basic Witch Spellcasting', slot: 'archetype', level: 6 },
        ],
        patch: c => ({ feats: c.feats.map(f => (f.grantedBy === 'basic-witchcraft' ? { ...f, choiceMap: { lesson: 'lesson-of-life' }, choices: ['lesson-of-life'] } : f)) }),
        check: c => expect([c.spellcasting?.focusPool?.max, c.spellcasting?.focusSpells?.length]).toEqual([1, 1]),
        note: 'Guerriero con Witch Dedication (Paradosso degli Opposti, divino) e Stregoneria di Base → Lezione di Base (Lezione della Vita): un maleficio fra gli incantesimi di focalizzazione, Riserva 1/1, Intelligenza; l\'incantesimo del famiglio (di 1° rango) fra quelli dell\'archetipo',
    },
    {
        file: 'FL8-monaco-perfezione-L5', no: 719, name: 'QA Monaco Perfezione L5', cls: 'Monk', level: 5, classKey: 'dex', boosts: ['dex', 'wis', 'con', 'str'],
        feats: [
            { feat: 'Student of Perfection Dedication', slot: 'class', level: 2, choiceMap: { houseOfPerfectionElement: 'fire' }, choices: ['fire'] },
            { feat: 'Qi Spells', slot: 'class', level: 4, choiceMap: { qiSpell: 'Inner Upheaval' }, choices: ['Inner Upheaval'] },
        ],
        patch: c => ({ feats: c.feats.map(f => (f.grantedBy === 'student-of-perfection-dedication' ? { ...f, choiceMap: { qiSpell: 'Qi Rush' }, choices: ['Qi Rush'] } : f)) }),
        check: c => expect([c.spellcasting?.tradition, c.spellcasting?.focusSpells?.length, c.spellcasting?.focusPool?.max]).toEqual(['divine', 2, 2]),
        note: 'Monaco con Allievo della Perfezione (Impeto di Qi dalla dedizione) e un proprio Incantesimi del Qi: il primo occulto, il secondo segue la scelta (divino finché non si sceglie); Riserva 2/2',
    },
    {
        file: 'FL9-convocatore-L6', no: 720, name: 'QA Convocatore L6', cls: 'Summoner', level: 6, classKey: 'cha',
        feats: [{ feat: 'Extend Boost', level: 1 }, { feat: "Eidolon's Wrath", level: 6 }],
        patch: { classSpecializationId: 'hippAZGFRtFd26dd' }, // Eidolon angelico
        check: c => expect(c.spellcasting?.focusPool?.max).toBe(3),
        note: 'Convocatore con Prolungare il Potenziamento e Ira dell\'Eidolon: Riserva 3/3 e i tre incantesimi di legame; in Compagni, nell\'eidolon, la scelta del tipo di danno dell\'Ira',
    },
];
