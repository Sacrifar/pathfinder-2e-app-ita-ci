import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { LanguageProvider } from '../../hooks/useLanguage';
import { RestModal } from './RestModal';

// Real provider, language read from a stubbed localStorage (suite with isolate:false, see RestModal.test.tsx)
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));
afterEach(() => { vi.unstubAllGlobals(); });

const noop = () => {};

const base = createEmptyCharacter() as Character;
const thaumaturge: Character = {
    ...base,
    level: 5,
    // Saved skill names are English, as in a real sheet
    skills: [
        { name: 'Athletics', ability: 'str', proficiency: 'trained' },
        { name: 'Stealth', ability: 'dex', proficiency: 'untrained' },
        { name: 'Warfare Lore', ability: 'int', proficiency: 'trained' },
        { name: 'Fortune-Telling Lore', ability: 'int', proficiency: 'trained' },
    ],
    thaumaturgeImplements: { implements: ['tome'], tomeSkills: ['Athletics', 'Warfare Lore'] } as Character['thaumaturgeImplements'],
};

/** Markup of the Tome block of the long rest (the two selects and the summary line). */
const tomeBlock = (language: 'en' | 'it', character = thaumaturge): string => {
    vi.stubGlobal('localStorage', { getItem: () => language, setItem: () => undefined });
    const markup = renderToStaticMarkup(
        <LanguageProvider><RestModal character={character} onClose={noop} onCharacterUpdate={noop} initialTab="long" /></LanguageProvider>);
    const block = markup.slice(markup.indexOf('class="rest-section rest-tome-skills"'), markup.indexOf('rest-action-btn success'));
    // the two fields are built like the Treat Wounds ones: no rule of their own in rest-modal.css
    expect(block.split('<div class="rest-form-group"><label for="rest-tome-skill-')).toHaveLength(3);
    expect(block.split('<select class="rest-select"')).toHaveLength(3);
    return block;
};

describe('RestModal - Tome skills of the long rest', () => {
    it('in Italian the two selects list the localized skill names and keep the saved English value', () => {
        const block = tomeBlock('it');
        expect(block).toContain('<option value="Athletics" selected="">Atletica</option>');
        expect(block).toContain('<option value="Warfare Lore" selected="">Sapienza (Guerra)</option>');
        expect(block).toContain('<option value="Stealth">Furtività</option>');
        // a hyphenated Lore keeps its subject («Fortune-Telling» is the key of the Italian name)
        expect(block).toContain('<option value="Fortune-Telling Lore">Sapienza (Predizione del Futuro)</option>');
        expect(block).not.toMatch(/>(Athletics|Stealth|Warfare Lore|Fortune-Telling Lore)</);
    });

    it('in Italian the summary line names the chosen skills in Italian', () => {
        expect(tomeBlock('it')).toContain('Atletica: Esperto · Sapienza (Guerra): Esperto');
    });

    it('in English the names stay as they are', () => {
        const block = tomeBlock('en');
        expect(block).toContain('<option value="Athletics" selected="">Athletics</option>');
        expect(block).toContain('Athletics: Expert · Warfare Lore: Expert');
    });

    // Rilievo L2 16: il grado di Pettegolezzi lo fissa il suo talento, il Tomo non lo cambia
    const gossip = (withFeat: boolean, tomeSkills: string[]): Character => ({
        ...thaumaturge,
        skills: [...thaumaturge.skills, { name: 'Gossip Lore', ability: 'int', proficiency: 'trained' }],
        feats: withFeat ? [
            { featId: 'dandy-dedication', level: 2, source: 'class', slotType: 'class' },
            { featId: 'gossip-lore', level: 4, source: 'class', slotType: 'class' },
        ] : [],
        thaumaturgeImplements: { ...thaumaturge.thaumaturgeImplements!, tomeSkills },
    });

    it('a Lore whose rank its feat fixes is not in the menus', () => {
        expect(tomeBlock('en', gossip(true, ['Athletics', '']))).not.toContain('Gossip Lore');
        expect(tomeBlock('en', gossip(false, ['Athletics', '']))).toContain('<option value="Gossip Lore">Gossip Lore</option>');
    });

    it('one already saved: the menu is empty, the note names it and no rank is announced', () => {
        const block = tomeBlock('it', gossip(true, ['Gossip Lore', 'Athletics']));
        expect(block).not.toContain('value="Gossip Lore"');
        expect(block).toContain('<option value="" selected="">');
        expect(block).toContain('Salvato: Sapienza (Pettegolezzi), non valido');
        expect(block).toContain('<p>Atletica: Esperto</p>');
        expect(tomeBlock('it', gossip(false, ['Gossip Lore', 'Athletics']))).toContain('Sapienza (Pettegolezzi): Esperto · Atletica: Esperto');
    });
});
