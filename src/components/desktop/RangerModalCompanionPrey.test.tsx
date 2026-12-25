/**
 * Condividi Cacciatore, parte C: nella scheda del Vantaggio del Cacciatore il compagno animale mostra i benefici di Hunt Prey e del vantaggio
 * (numeri e testo, nessun tiro), accanto al blocco del Compagno Maestro.
 */
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types/character';
import { classes, ancestries } from '../../data';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { initializeRangerCompanion } from '../../utils/rangerAnimalCompanion';
import { en as enDict } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { RangerModal } from './RangerModal';

const ui = { language: 'en' as 'en' | 'it' };
beforeEach(() => { ui.language = 'en'; vi.stubGlobal('localStorage', { getItem: () => ui.language, setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });
const render = (node: React.ReactElement) => renderToStaticMarkup(<LanguageProvider>{node}</LanguageProvider>);
const noop = () => undefined;
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ');

const rangerWith = (edge: string, level: number, companion: boolean): Character => {
    const base = {
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Ranger')!.id, level, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
        classSpecializationId: `edge_${edge}`,
        feats: companion ? [{ featId: '1JnERVwnPtX620f2', level: 1, source: 'class', slotType: 'class' }] : [],
    } as unknown as Character;
    const c = recalculateCharacter(base);
    return companion ? recalculateCharacter({ ...c, ...initializeRangerCompanion(c, 'wolf') } as Character) : c;
};
const edgeTab = (c: Character) => text(render(<RangerModal isOpen onClose={noop} character={c} onCharacterUpdate={noop} initialTab="edge" />));

describe('Vantaggio del Cacciatore: blocco del compagno animale', () => {
    it('italiano, Precisione di un Ranger di livello 14: Hunt Prey +2 e 2d8 di precisione alla prima botta', () => {
        ui.language = 'it';
        const plain = edgeTab(rangerWith('precision', 14, true));
        expect(plain).toContain(itDict['ranger.companionPrey.title']);
        expect(plain).toContain('bonus di circostanza +2 a Percezione per Individuare e a Sopravvivenza per Seguire Tracce');
        expect(plain).toContain('infligge 2d8 danni di precisione aggiuntivi');
    });

    it('inglese, Fitta: -3 (-2 agile) e -6 (-4 agile)', () => {
        const plain = edgeTab(rangerWith('flurry', 6, true));
        expect(plain).toContain(enDict['ranger.companionPrey.title']);
        expect(plain).toContain('-3 (-2 agile) on the second attack and -6 (-4 agile) on the third and later attacks');
    });

    it('Superare in Astuzia: +2 alle abilita\' e +1 alla CA', () => {
        ui.language = 'it';
        const plain = edgeTab(rangerWith('outwit', 6, true));
        expect(plain).toContain('bonus di circostanza +2 alle prove di Inganno, Intimidazione e Furtività');
        expect(plain).toContain('bonus di circostanza +1 alla CA contro i suoi attacchi');
    });

    it('senza il compagno animale il blocco non c\'e\'', () => {
        expect(edgeTab(rangerWith('precision', 14, false))).not.toContain(enDict['ranger.companionPrey.title']);
    });

    it('nessun segnaposto rimasto nel testo, in nessuna lingua', () => {
        for (const language of ['en', 'it'] as const) {
            ui.language = language;
            for (const edge of ['flurry', 'outwit', 'precision']) expect(edgeTab(rangerWith(edge, 19, true)), `${language} ${edge}`).not.toMatch(/\{(bonus|ac|dice|second|third|secondAgile|thirdAgile)\}/);
        }
    });
});
