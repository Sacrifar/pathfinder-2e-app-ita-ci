import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types/character';
import { classes, getFeats } from '../../data';
import { getClassFeatureByName } from '../../data/classFeatures';
import { getFeatDisplayName } from '../../utils/featDisplayName';
import { getInventorFeats } from '../../utils/inventorSimpleFeats';

import { InventorModal } from './InventorModal';
import { InvestigatorModal } from './InvestigatorModal';

// Real provider, language read from a stubbed localStorage: the suite runs with isolate:false, so a vi.mock of
// useLanguage does not reach modules already cached by an earlier test file in the same worker.
// The real `t` returns the key itself for a missing string, so a missing translation shows up as a raw key in the markup.
const ui = { language: 'en' as 'en' | 'it' };
beforeEach(() => { ui.language = 'en'; vi.stubGlobal('localStorage', { getItem: () => ui.language, setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });
const render = (node: React.ReactElement) => renderToStaticMarkup(<LanguageProvider>{node}</LanguageProvider>);
const RAW_KEY = /\b(?:inv[A-Z]\w*|lightMortar|inventor|investigator)\.[\w.-]+/;

const classId = (name: string) => classes.find(c => c.name === name)!.id;
const noop = () => undefined;

/** An Inventor class feat of level 1 (any), taken from the data so the test does not hard-code ids. */
const classFeat = getFeats().find(f => f.level === 1 && f.traits.includes('inventor') && !!f.rawId)!;

const inventorWith = (innovation: string, feats: Character['feats']): Character => ({
    ...createEmptyCharacter(), classId: classId('Inventor'), level: 20, classSpecializationId: getClassFeatureByName(innovation)!.id, feats,
} as unknown as Character);

const grantedFeats = [
    { featId: 'shield-block', level: 1, source: 'class', slotType: 'general' },
    { featId: 'inventor', level: 20, source: 'class', slotType: 'skill' },
    { featId: classFeat.rawId, level: 1, source: 'class', slotType: 'class' },
] as unknown as Character['feats'];

describe('Inventor modal (B212)', () => {
    it('Feats tab lists the Inventor class feats by name, not the granted Shield Block / Inventor skill feat or raw ids', () => {
        expect(getInventorFeats(inventorWith('Weapon Innovation', grantedFeats))).toEqual([classFeat.rawId]);
        for (const language of ['en', 'it'] as const) {
            ui.language = language;
            const html = render(<InventorModal isOpen onClose={noop} character={inventorWith('Weapon Innovation', grantedFeats)} onCharacterUpdate={noop} initialTab="feats" />);
            const names = [...html.matchAll(/class="feat-name">([^<]*)</g)].map(m => m[1]);
            expect(names).toEqual([getFeatDisplayName(classFeat.rawId!, language).replace(/'/g, '&#x27;')]);
            expect(html).not.toContain('shield-block');
            expect(html).not.toMatch(RAW_KEY);
        }
    });

    it('Overview lists the initial modifications of the Construct innovation in Italian (Lanciaproiettili)', () => {
        ui.language = 'it';
        const it = render(<InventorModal isOpen onClose={noop} character={inventorWith('Construct Innovation', [])} onCharacterUpdate={noop} />);
        expect(it).toContain('Lanciaproiettili');
        expect(it).toContain('Mobilità Accelerata');
        expect(it).not.toContain('Projectile Launcher');
        ui.language = 'en';
        const en = render(<InventorModal isOpen onClose={noop} character={inventorWith('Construct Innovation', [])} onCharacterUpdate={noop} />);
        expect(en).toContain('Projectile Launcher');
    });
});

describe('Investigator modal (B212)', () => {
    const investigator = { ...createEmptyCharacter(), classId: classId('Investigator'), level: 5, investigatorMethodology: 'alchemical-sciences' } as unknown as Character;

    it('methodology skill labels are Italian, not Crafting / Medicine / Diplomacy', () => {
        ui.language = 'it';
        const html = render(<InvestigatorModal isOpen onClose={noop} character={investigator} onCharacterUpdate={noop} initialTab="methodology" />);
        const badges = [...html.matchAll(/methodology-skill-badge">([^<]*)</g)].map(m => m[1]);
        expect(badges).toEqual(expect.arrayContaining(['Artigianato', 'Medicina', 'Diplomazia']));
        expect(badges).not.toContain('Crafting');
        expect(html).not.toMatch(RAW_KEY);
        const overview = render(<InvestigatorModal isOpen onClose={noop} character={investigator} onCharacterUpdate={noop} />);
        expect(overview).toContain('Abilità: Artigianato');
    });
});
