/**
 * Schede QA degli incantesimi di focalizzazione dati dagli archetipi (docs/report/fix-incantesimi-archetipi.md). Si generano con
 * `QA_FIXTURES_WRITE=1 npx vitest run src/utils/qaFixtures.test.ts`.
 */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import { qaSpellId } from './qaFixtureBuilder';

export const QA_SPECS_ARCHETIPI_FOCUS: QaSpec[] = [
    {
        file: 'IA1-guerriero-bardo-controesibizione-L8', no: 730, name: 'QA Bardo Controesibizione L8', cls: 'Fighter', level: 8,
        boosts: ['str', 'dex', 'con', 'cha'], freeArchetype: true,
        feats: [
            { feat: 'Bard Dedication', level: 2, slot: 'archetype' },
            { feat: 'Counter Perform', level: 6, slot: 'archetype' },
            { feat: 'Anthemic Performance', level: 8, slot: 'archetype' },
        ],
        check: c => {
            expect(c.spellcasting!.focusPool).toEqual({ current: 1, max: 1 });
            expect(c.spellcasting!.focusSpells).toEqual([qaSpellId('Counter Performance'), qaSpellId('Courageous Anthem')]);
        },
        note: 'Controesibizione fra gli incantesimi di focalizzazione (spende 1 Punto), Inno Coraggioso fra i trucchetti (non spende)',
    },
    {
        file: 'IA2-guerriero-evocatore-druido-L10', no: 731, name: 'QA Evocatore Druido L10', cls: 'Fighter', level: 10,
        boosts: ['str', 'con', 'wis', 'cha'], freeArchetype: true,
        feats: [
            { feat: 'Summoner Dedication', level: 2, slot: 'archetype', choiceMap: { eidolonType: 'angel' }, choices: ['angel'] },
            { feat: 'Basic Synergy', level: 4, slot: 'archetype' },
            { feat: 'Extend Boost', level: 4, grantedBy: 'basic-synergy' },
            { feat: 'Druid Dedication', level: 6, slot: 'archetype', choiceMap: { druidicOrder: 'leaf-order' }, choices: ['leaf-order'] },
            { feat: 'Order Spell', level: 8, slot: 'archetype' },
            { feat: 'Advanced Wilding', level: 10, slot: 'archetype' },
            { feat: 'Order Magic', level: 10, grantedBy: 'advanced-wilding', choiceMap: { orderMagic: 'storm-order' }, choices: ['storm-order'] },
        ],
        check: c => {
            expect(c.spellcasting!.focusPool).toEqual({ current: 3, max: 3 });
            expect(c.spellcasting!.focusSpells).toContain(qaSpellId('Extend Boost'));
            expect(c.spellcasting!.focusSpells).toContain(qaSpellId('Tempest Surge'));
        },
        note: 'Estendere il Potenziamento (divino, Carisma), l\'incantesimo d\'ordine della Foglia e Ondata Tempestosa (primevi, Saggezza): Riserva 3/3',
    },
    {
        file: 'IA3-guerriero-skysage-L8', no: 732, name: 'QA Skysage L8', cls: 'Fighter', level: 8,
        boosts: ['str', 'dex', 'con', 'int'], freeArchetype: true,
        feats: [
            { feat: 'Oatia Skysage Dedication', level: 2, slot: 'archetype' },
            { feat: "Night's Glow", level: 6, slot: 'archetype' },
        ],
        check: c => expect(c.spellcasting?.focusPool?.max ?? 0).toBe(0),
        note: 'Bagliore Notturno senza scelta: nessun incantesimo. Scegliendo Moonbeam: Riserva 1/1, incantesimo occulto su Intelligenza',
    },
    {
        file: 'IA4-guerriero-mago-domatore-L10', no: 733, name: 'QA Mago Domatore L10', cls: 'Fighter', level: 10,
        boosts: ['str', 'con', 'int', 'wis'], freeArchetype: true, skillIncreases: { 3: 'nature' },
        feats: [
            { feat: 'Wizard Dedication', level: 2, slot: 'archetype', choiceMap: { school: 'E4GZDMn4DYk6qSEV' }, choices: ['E4GZDMn4DYk6qSEV'] },
            { feat: 'Arcane School Spell', level: 4, slot: 'archetype' },
            { feat: 'Basic Wizard Spellcasting', level: 6, slot: 'archetype' },
            { feat: 'Beastmaster Dedication', level: 8, slot: 'archetype' },
            { feat: 'Heal Animal', level: 10, slot: 'archetype' },
        ],
        check: c => {
            expect(c.spellcasting!.focusPool).toEqual({ current: 2, max: 2 });
            expect(c.spellcasting!.focusSpells).toHaveLength(2);
            expect(c.spellcasting!.focusSpells).toContain(qaSpellId('Heal Animal'));
        },
        note: 'Incantesimo di scuola (talento che dice «se non hai una Riserva») più Guarigione Animale: 2 incantesimi, Riserva 2/2',
    },
];
