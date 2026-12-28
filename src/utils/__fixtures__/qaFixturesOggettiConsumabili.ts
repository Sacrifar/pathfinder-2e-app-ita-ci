/**
 * Fixture QA di consumabili e talismani (fix-oggetti-consumabili, docs/report/fix-oggetti-consumabili.md).
 * Si generano con `QA_FIXTURES_WRITE=1 npx vitest run src/utils/qaFixtures.test.ts`.
 */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import { getItemGrantedSpellEntries } from '../itemGrantedSpellList';
import { getSummonItemSources } from '../summonSources';
import { getSpellById } from '../../data/pf2e-loader';

export const QA_SPECS_OGGETTI_CONSUMABILI: QaSpec[] = [
    {
        file: 'CT1-mago-consumabili-talismani-L16', no: 932, name: 'Mago Consumabili QA L16', cls: 'Wizard', level: 16, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'],
        note: "Consumabili e talismani (fix-oggetti-consumabili): Fascia Evanescente applicata all'armatura, Cristallo di Potenza sul pugnale, Artiglio del Wyrm (Superiore) sulla spada; due Pozioni dell'Invisibilità, Gemma Elementale, Frammenti Elementali di Acqua e di Fuoco, pietra runica Tremolante sciolta",
        items: [
            { name: 'Longsword', kind: 'weapon', hands: 1 },
            { name: 'Dagger', kind: 'weapon' },
            { name: 'Leather Armor', kind: 'armor', equip: true },
            { name: 'Fade Band', kind: 'gear', affixTo: 'Leather Armor' },
            { name: 'Potency Crystal', kind: 'gear', affixTo: 'Dagger' },
            { name: 'Wyrm Claw (Greater)', kind: 'gear', affixTo: 'Longsword' },
            { name: 'Ghost Dust', kind: 'gear' },
            { name: 'Invisibility Potion', kind: 'gear', quantity: 2 },
            { name: 'Elemental Gem', kind: 'gear' },
            { name: 'Elemental Fragment', kind: 'gear', grantChoice: 'water' },
            { name: 'Elemental Fragment', kind: 'gear', grantChoice: 'fire' },
            { name: 'Flickering', kind: 'gear' },
        ],
        check: c => {
            const rows = getItemGrantedSpellEntries(c).map(e => `${e.itemName}: ${getSpellById(e.spellId)?.name} ${e.rank}${e.consumed ? ' (consumato)' : ''}`);
            expect(rows).toContain('Fade Band: Invisibility 2 (consumato)');
            expect(rows).toContain('Invisibility Potion: Invisibility 2 (consumato)');
            expect(rows).toContain('Elemental Gem: Summon Elemental 5 (consumato)');
            expect(rows).toContain('Elemental Fragment (Water): Elemental Form 5 (consumato)');
            expect(rows).toContain('Elemental Fragment (Fire): Elemental Form 5 (consumato)');
            expect(rows.filter(r => r.startsWith('Ghost Dust') || r.startsWith('Flickering'))).toEqual([]);
            expect(getSummonItemSources(c).map(s => s.sourceId)).toEqual(expect.arrayContaining(['elemental-gem', 'wyrm-claw-greater']));
        },
    },
];
