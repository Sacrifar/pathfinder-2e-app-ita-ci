/**
 * Fixture QA degli oggetti che lanciano una forma di battaglia (fix-oggetti-forme, docs/report/fix-oggetti-forme.md).
 * Si generano con `QA_FIXTURES_WRITE=1 npx vitest run src/utils/qaFixtures.test.ts`.
 */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import { getItemFormGrants } from '../itemBattleForms';
import { getItemGrantedSpellEntries } from '../itemGrantedSpellList';
import { getSpellById } from '../../data/pf2e-loader';

const grants = (c: Parameters<typeof getItemFormGrants>[0]) => getItemFormGrants(c).map(g => `${g.itemName}: ${g.family} ${g.ranks.join('/')}${g.consumed ? ' (consumato)' : ''}`);

export const QA_SPECS_OGGETTI_FORME: QaSpec[] = [
    {
        file: 'OF1-guerriero-oggetti-forme-L12', no: 261, name: 'Guerriero Oggetti Forme QA L12', cls: 'Fighter', level: 12,
        note: 'Oggetti con forma (fix-oggetti-forme): Sacco di Gatti, Mantello del Pipistrello NON investito, 2 Frammenti Elementali (acqua), 1 Riserva Martellosangue e 1 Selezione',
        items: [
            { name: 'Bag of Cats', kind: 'gear' },
            { name: 'Cloak of the Bat', kind: 'gear' },
            { name: 'Elemental Fragment', kind: 'gear', quantity: 2, grantChoice: 'water' },
            { name: 'Bloodhammer Reserve', kind: 'gear' },
            { name: 'Bloodhammer Reserve Select', kind: 'gear' },
        ],
        check: c => {
            expect(grants(c).sort()).toEqual([
                'Bag of Cats: Animal Form 3',
                'Bloodhammer Reserve Select: Animal Form 2 (consumato)',
                'Bloodhammer Reserve: Animal Form 2 (consumato)',
                'Elemental Fragment (Water): Elemental Form 5 (consumato)',
            ]);
        },
    },
    {
        file: 'OF2-druido-bastoni-forme-L12', no: 262, name: 'Druido Bastoni Forme QA L12', cls: 'Druid', level: 12, classKey: 'wis', boosts: ['wis', 'dex', 'con', 'cha'],
        note: 'Bastoni con forme (fix-oggetti-forme): Animal Staff (Major) in mano e Atmospheric Staff (Greater) riposto; Saurian Spike (Greater) applicata al Bastone Animale',
        items: [
            { name: 'Animal Staff (Major)', kind: 'weapon', hands: 1 },
            { name: 'Atmospheric Staff (Greater)', kind: 'weapon' },
            { name: 'Saurian Spike (Greater)', kind: 'gear', affixTo: 'Animal Staff (Major)' },
        ],
        check: c => {
            expect(grants(c).sort()).toEqual([
                'Animal Staff (Major): Animal Form 3/5',
                'Atmospheric Staff (Greater): Elemental Form 5',
                'Saurian Spike (Greater): Dinosaur Form 5',
            ]);
        },
    },
    {
        file: 'OF3-mago-cuori-incantati-L12', no: 263, name: 'Mago Cuori Incantati QA L12', cls: 'Wizard', level: 12, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'],
        note: 'Cuori incantati e altri incantesimi degli oggetti (fix-oggetti-incantesimi): Bobina a Scossa (Maggiore) sulla spada impugnata, Goccia Perfetta (Superiore) sull\'armatura di cuoio indossata, Sigillo del Signore delle Bestie non applicato, Apertura Alare del Wyrm (Superiore) e Mantello del Pipistrello investiti',
        items: [
            { name: 'Longsword', kind: 'weapon', hands: 1 },
            { name: 'Leather Armor', kind: 'armor', equip: true },
            { name: 'Jolt Coil (Major)', kind: 'gear', affixTo: 'Longsword' },
            { name: 'Perfect Droplet (Greater)', kind: 'gear', affixTo: 'Leather Armor' },
            { name: "Beastmaster's Sigil", kind: 'gear' },
            { name: "Wyrm's Wingspan (Greater)", kind: 'gear', equip: true },
            { name: 'Cloak of the Bat', kind: 'gear', equip: true },
        ],
        check: c => {
            const rows = getItemGrantedSpellEntries(c).map(e => `${e.itemName}: ${getSpellById(e.spellId)?.name}`);
            expect(rows).toEqual([
                'Jolt Coil (Major): Electric Arc', 'Jolt Coil (Major): Lightning Bolt', 'Jolt Coil (Major): Draw the Lightning',
                'Perfect Droplet (Greater): Spout', 'Perfect Droplet (Greater): Aqueous Orb', 'Perfect Droplet (Greater): Feet to Fins',
                "Wyrm's Wingspan (Greater): Dragon Form", "Wyrm's Wingspan (Greater): Dragon Wings",
                'Cloak of the Bat: Pest Form',
            ]);
        },
    },
    {
        file: 'OF4-mago-cuori-passivi-L12', no: 267, name: 'Mago Cuori Passivi QA L12', cls: 'Wizard', level: 12, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'],
        note: 'Benefici sempre attivi dei cuori incantati (fix-oggetti-armi): Magnetite Spinosa (Superiore) sulla cotta di maglia indossata, Piuma di Jyoti sulla spada impugnata, Maniglia Fantasmagorica (Superiore) sul pugnale impugnato, Mano Soccorritrice non applicata',
        items: [
            { name: 'Longsword', kind: 'weapon', hands: 1 },
            { name: 'Dagger', kind: 'weapon', hands: 1 },
            { name: 'Chain Mail', kind: 'armor', equip: true },
            { name: 'Spiny Lodestone (Greater)', kind: 'gear', affixTo: 'Chain Mail' },
            { name: "Jyoti's Feather", kind: 'gear', affixTo: 'Longsword' },
            { name: 'Phantasmal Doorknob (Greater)', kind: 'gear', affixTo: 'Dagger' },
            { name: 'Helping Hand', kind: 'gear' },
        ],
        check: c => {
            expect((c.resistances ?? []).map(r => [r.type, r.value])).toEqual([['nonlethal damage', 5]]);
            expect((c.buffs ?? []).filter(b => b.selector === 'skill-athletics').map(b => [b.name, b.bonus, b.type])).toEqual([['Spiny Lodestone (Greater)', 1, 'item']]);
        },
    },
];
