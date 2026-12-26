/**
 * Fixture QA degli oggetti impugnati o portati che lanciano incantesimi (fix-oggetti-altri, docs/report/fix-oggetti-altri.md).
 * Si generano con `QA_FIXTURES_WRITE=1 npx vitest run src/utils/qaFixtures.test.ts`.
 */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import { getItemGrantedSpellEntries } from '../itemGrantedSpellList';
import { getSummonItemSources } from '../summonSources';
import { getSpellById } from '../../data/pf2e-loader';

export const QA_SPECS_OGGETTI_ALTRI: QaSpec[] = [
    {
        file: 'OA1-mago-oggetti-altri-L12', no: 271, name: 'Mago Oggetti Altri QA L12', cls: 'Wizard', level: 12, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'],
        note: "Oggetti che lanciano (fix-oggetti-altri): Ventaglio dei Venti Lenitivi, Luce dell'Alba (Superiore), Dadi di Jabali, Stella Cava, Mantello del Pipistrello investito; runa Tremolante sulla spada impugnata, runa Invisibilità sull'armatura indossata; Sigillo del Signore delle Bestie applicato all'armatura",
        items: [
            { name: 'Longsword', kind: 'weapon', hands: 1, runes: { potencyRune: 1, strikingRune: 'striking', propertyRunes: ['flickering'] } },
            { name: 'Leather Armor', kind: 'armor', equip: true, runes: { potencyRune: 1, resilientRune: 1, propertyRunes: ['invisibility'] } },
            { name: 'Fan of Soothing Winds', kind: 'gear' },
            { name: 'Dawnlight (Greater)', kind: 'gear' },
            { name: "Jabali's Dice", kind: 'gear' },
            { name: 'The Hollow Star', kind: 'gear' },
            { name: 'Cloak of the Bat', kind: 'gear', equip: true },
            { name: "Beastmaster's Sigil", kind: 'gear', affixTo: 'Leather Armor' },
        ],
        check: c => {
            const rows = getItemGrantedSpellEntries(c).map(e => `${e.itemName}: ${getSpellById(e.spellId)?.name} ${e.rank}`);
            expect(rows.sort()).toEqual([
                "Beastmaster's Sigil: Summon Animal 2",
                "Beastmaster's Sigil: Tame 0",
                'Cloak of the Bat: Pest Form 4',
                'Dawnlight (Greater): Light 3',
                'Dawnlight (Greater): Vitality Lash 3',
                'Fan of Soothing Winds: Heal 2',
                'Fan of Soothing Winds: Heal 3',
                'Fan of Soothing Winds: Heal 4',
                'Flickering (Longsword): Blur 2',
                'Invisibility (Leather Armor): Invisibility 2',
                "Jabali's Dice: Grasping Earth 4",
                "Jabali's Dice: Mountain Resilience 4",
                "Jabali's Dice: Petrify 6",
                "Jabali's Dice: Wall of Stone 5",
                'The Hollow Star: Phantasmal Killer 4',
                'The Hollow Star: Summon Animal 1',
            ]);
            expect(getSummonItemSources(c).map(s => s.sourceId).sort()).toEqual(['beastmasters-sigil', 'the-hollow-star']);
        },
    },
];
