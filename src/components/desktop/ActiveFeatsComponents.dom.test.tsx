/**
 * Lotto 5 «talenti attivi» (componenti desktop): con Archetipo Gratuito spento un talento in uno slot 'archetype' è inattivo
 * e le modali / i selettori non lo vedono; con freeArchetype:true lo vedono (getActiveFeats in src/utils/featSlotUsage.ts).
 */
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter } from '../../types';
import type { Character, CharacterFeat } from '../../types/character';
import { getFeats } from '../../data/pf2e-loader';
import { getClassIdByName } from '../../data/classSpecializations';
import { KineticistModal } from './KineticistModal';
import { RunesmithModal } from './RunesmithModal';
import { getAvailableClassModals } from './ClassModalHost';
import { getOfferableAllyBuffs } from './MyAllyOffersSection';
import { getActiveExtraSummonSources } from './SummonPickerModal';
import { characterHasImpulses } from './DesktopCharacterLayout';

// Provider vero, lingua letta da un localStorage finto (isolate:false: niente vi.mock di useLanguage).
beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });
const render = (node: React.ReactElement) => renderToStaticMarkup(<LanguageProvider>{node}</LanguageProvider>).replace(/<!-- -->/g, '');
const noop = () => undefined;

const archetypeFeat = (featId: string, level = 2): CharacterFeat => ({ featId, level, source: 'class', slotType: 'archetype' });

function withFeat(base: Character, feat: CharacterFeat, freeArchetype: boolean): Character {
    return { ...base, feats: [feat], variantRules: { ...base.variantRules, freeArchetype } };
}

describe('KineticistModal: impulsi conosciuti', () => {
    const impulse = getFeats().find(f => f.traits.includes('impulse') && f.level <= 4)!;
    const base = { ...createEmptyCharacter(), classId: getClassIdByName('Kineticist')!, level: 6 } as Character;
    const badge = (c: Character) => /Impulses\s*<span class="badge">\((\d+)\)/.exec(render(
        <KineticistModal isOpen onClose={noop} character={c} onCharacterUpdate={noop} />,
    ))?.[1];

    it('Archetipo Gratuito spento: un impulso in slot d\'archetipo non conta (0)', () => {
        expect(impulse).toBeTruthy();
        expect(badge(withFeat(base, archetypeFeat(impulse.id), false))).toBe('0');
    });

    it('Archetipo Gratuito acceso: lo stesso impulso conta (1)', () => {
        expect(badge(withFeat(base, archetypeFeat(impulse.id), true))).toBe('1');
    });
});

describe('RunesmithModal: talenti del Runesmith', () => {
    const feat = getFeats().find(f => f.traits.includes('runesmith') && f.level <= 4 && f.level >= 1)!;
    const base = { ...createEmptyCharacter(), classId: getClassIdByName('Runesmith')!, level: 6 } as Character;
    // Pulsante della scheda «Feats»: l'etichetta è seguita dal badge «(n)»
    const featsBadge = (c: Character) => /Feats<span class="badge">\((\d+)\)/.exec(render(
        <RunesmithModal isOpen onClose={noop} character={c} onCharacterUpdate={noop} />,
    ))?.[1];

    it('Archetipo Gratuito spento: talento in slot d\'archetipo non conteggiato (0)', () => {
        expect(feat).toBeTruthy();
        expect(featsBadge(withFeat(base, archetypeFeat(feat.id), false))).toBe('0');
    });

    it('Archetipo Gratuito acceso: talento conteggiato (1)', () => {
        expect(featsBadge(withFeat(base, archetypeFeat(feat.id), true))).toBe('1');
    });
});

describe('ClassModalHost: modali d\'archetipo', () => {
    const dedication = getFeats().find(f => f.name === 'Psychic Dedication')!;
    const base = { ...createEmptyCharacter(), level: 4 } as Character;
    const keys = (c: Character) => getAvailableClassModals(c).map(e => e.key);

    it('Archetipo Gratuito spento: la Dedizione in slot d\'archetipo non apre la modale Psichico', () => {
        expect(dedication).toBeTruthy();
        expect(keys(withFeat(base, archetypeFeat(dedication.id, 2), false))).not.toContain('psychic-arch');
    });

    it('Archetipo Gratuito acceso: la modale Psichico c\'è', () => {
        expect(keys(withFeat(base, archetypeFeat(dedication.id, 2), true))).toContain('psychic-arch');
    });

    it('Dedizione presa in uno slot di classe (non archetipo): la modale c\'è anche con la variante spenta', () => {
        const classSlot: CharacterFeat = { featId: dedication.id, level: 2, source: 'class', slotType: 'class' };
        expect(keys(withFeat(base, classSlot, false))).toContain('psychic-arch');
    });
});

describe('SummonPickerModal: fonti da talento (Fearsome Familiar)', () => {
    const feat = getFeats().find(f => f.name === 'Fearsome Familiar')!;
    const base = { ...createEmptyCharacter(), classId: getClassIdByName('Kineticist')!, level: 6 } as Character;
    const hasFamiliar = (c: Character) => getActiveExtraSummonSources(c).some(s => s.sourceId === 'fearsome-familiar');

    it('Archetipo Gratuito spento: il talento in slot d\'archetipo non offre la fonte', () => {
        expect(feat).toBeTruthy();
        expect(hasFamiliar(withFeat(base, archetypeFeat(feat.id, 6), false))).toBe(false);
    });

    it('Archetipo Gratuito acceso: la fonte c\'è', () => {
        expect(hasFamiliar(withFeat(base, archetypeFeat(feat.id, 6), true))).toBe(true);
    });
});

describe('DesktopCharacterLayout: scheda Impulsi (characterHasImpulses)', () => {
    const dedication = getFeats().find(f => f.name.toLowerCase().includes('kineticist dedication'))!;
    const base = { ...createEmptyCharacter(), level: 4 } as Character;

    it('Archetipo Gratuito spento: la Dedizione del Cineticista in slot d\'archetipo non dà impulsi', () => {
        expect(dedication).toBeTruthy();
        expect(characterHasImpulses(withFeat(base, archetypeFeat(dedication.id, 2), false))).toBe(false);
    });

    it('Archetipo Gratuito acceso: la stessa Dedizione dà la scheda Impulsi', () => {
        expect(characterHasImpulses(withFeat(base, archetypeFeat(dedication.id, 2), true))).toBe(true);
    });

    it('il Cineticista di classe ha sempre gli impulsi; un personaggio senza classe no', () => {
        expect(characterHasImpulses({ ...base, classId: getClassIdByName('Kineticist')!, feats: [] })).toBe(true);
        expect(characterHasImpulses({ ...base, classId: '', feats: [] })).toBe(false);
    });
});

describe('MyAllyOffersSection: offerte da talento', () => {
    const feat = getFeats().find(f => f.name === 'Ectoplasmic Aura')!;
    const base = { ...createEmptyCharacter(), classId: getClassIdByName('Necromancer')!, level: 18 } as Character;
    const offered = (c: Character) => getOfferableAllyBuffs(c).some(o => o.entry.key === 'ability:necromancer:ectoplasmic-aura');

    it('Archetipo Gratuito spento: il talento in slot d\'archetipo non offre nulla', () => {
        expect(feat).toBeTruthy();
        expect(offered(withFeat(base, archetypeFeat(feat.id, 18), false))).toBe(false);
    });

    it('Archetipo Gratuito acceso: l\'offerta c\'è', () => {
        expect(offered(withFeat(base, archetypeFeat(feat.id, 18), true))).toBe(true);
    });
});
