/**
 * Stampa degli incantesimi degli oggetti (fuori lista F2 della #700): una riga che non è «al giorno» dice il periodo accanto
 * alle caselle; le giornaliere restano caselle senza testo.
 */
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PrintPage4 } from '../components/print/PrintPage4';
import { makePrintTranslator } from './printSheet';
import { loadContentTranslations } from '../data/i18n';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { getGear, getSpells } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { getSpellPrintData } from './printSpells';
import { buildPrintPage4, buildSpellPageLines, type SpellPageLine } from './printSpellPage';
import type { PrintLanguage } from './printSheet';

await loadContentTranslations();

type SpellLine = Extract<SpellPageLine, { kind: 'spell' }>;

const wizardWith = (equipment: EquippedItem[]): Character =>
    recalculateCharacter(initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level: 20, equipment } as Character));

const official = (name: string): EquippedItem =>
    ({ id: getGear().find(i => i.name === name)!.id, instanceId: `i-${name}`, name, bulk: 0, quantity: 1, invested: true }) as EquippedItem;

const usageOf = (character: Character, spell: string, language: PrintLanguage = 'it') => {
    const found = getSpells().find(s => s.name === spell)!;
    const name = language === 'it' ? found.nameIt ?? found.name : found.name;
    const row = buildSpellPageLines(getSpellPrintData(character), language, character.level)
        .find((l): l is SpellLine => l.kind === 'spell' && l.name === name && !!l.usage);
    return row!.usage;
};
const counted = (left: number, max: number, period?: string) => ({ mode: 'counted', left, max, ...(period ? { period } : {}) });

describe('stampa: periodo degli incantesimi degli oggetti', () => {
    it("ogni ora e ogni 10 minuti si leggono accanto alla casella; al giorno no", () => {
        const character = wizardWith([official("Troubadour's Cap"), official('Primeval Mistletoe'), official('Passage Charm')]);
        expect(usageOf(character, 'Hypnotize')).toEqual(counted(1, 1, '1/ora'));
        expect(usageOf(character, 'Hypnotize', 'en')).toEqual(counted(1, 1, '1/hour'));
        expect(usageOf(character, 'Runic Weapon')).toEqual(counted(1, 1, '1/10 min'));
        expect(usageOf(character, 'Prismatic Spray')).toEqual(counted(1, 1));
        // due al giorno: due caselle
        expect(usageOf(character, 'Darkness')).toEqual(counted(2, 2));
    });

    it('la Verga della Negazione, che si ricarica in un tempo tirato, dice «ricarica» e non un periodo fisso', () => {
        const character = wizardWith([official('Rod of Negation')]);
        expect(usageOf(character, 'Dispel Magic')).toEqual(counted(1, 1, 'ricarica'));
        expect(usageOf(character, 'Dispel Magic', 'en')).toEqual(counted(1, 1, 'recharge'));
    });

    it('il periodo è scritto sulla pagina stampata', () => {
        const page = buildPrintPage4(wizardWith([official("Troubadour's Cap")]), 'it')!;
        const html = renderToStaticMarkup(createElement(PrintPage4, { data: page, subtitle: '', t: makePrintTranslator('it') }));
        // una sola riga oraria fra le due del berretto
        expect(html.split('1/ora')).toHaveLength(2);
    });

    it.each([
        ['once-per-week', '1/settimana', 1],
        ['twice-per-week', '2/settimana', 2],
        ['once-per-hour', '1/ora', 1],
    ] as const)('oggetto personalizzato %s: «%s»', (frequency, period, max) => {
        const light = getSpells().find(s => s.name === 'Light')!;
        const ring = {
            id: 'custom-ring', instanceId: 'i-ring', name: 'Anello', bulk: 0, quantity: 1, worn: true,
            custom: { grantedSpells: [{ spellId: light.id, frequency }] },
        } as unknown as EquippedItem;
        expect(usageOf(wizardWith([ring]), 'Light')).toEqual(counted(max, max, period));
    });
});
