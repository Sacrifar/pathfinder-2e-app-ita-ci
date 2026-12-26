/**
 * RK-45 (secondo giro di QA): i modali d'archetipo in italiano non mostrano nomi di talenti, azioni o etichette in inglese
 * (Psychic Dedication, Thaumaturge DC, Glimpse Vulnerability, Thaumaturge Dedication) e usano i nomi di classe dei dati
 * (Pistolero, Psichico, Mannaro).
 */
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter } from '../../types';
import type { Character, CharacterFeat } from '../../types/character';
import { getFeats } from '../../data/pf2e-loader';
import { loadContentTranslations } from '../../data/i18n';
import { PsychicArchetypeModal } from './PsychicArchetypeModal';
import { ThaumaturgeArchetypeModal } from './ThaumaturgeArchetypeModal';
import { GunslingerArchetypeModal } from './GunslingerArchetypeModal';
import { getAvailableClassModals } from './ClassModalHost';
import { setArchetypeWay } from '../../utils/gunslingerArchetype';
import { ResourcesPanel } from './ResourcesPanel';
import { STUDIOUS_CAPACITY_RESOURCE_ID } from '../../utils/bardFeatEffects';
import { it as itDict } from '../../i18n/it';
import { readFileSync } from 'node:fs';

beforeAll(async () => { await loadContentTranslations(); });
beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });

const render = (node: React.ReactElement) => renderToStaticMarkup(<LanguageProvider>{node}</LanguageProvider>).replace(/<!-- -->/g, '');
const noop = () => undefined;

function withDedication(name: string): Character {
    const feat = getFeats().find(f => f.name === name)!;
    expect(feat, name).toBeTruthy();
    const cf: CharacterFeat = { featId: feat.id, level: 2, source: 'class', slotType: 'class' };
    return { ...createEmptyCharacter(), level: 4, feats: [cf] } as Character;
}

const ENGLISH = /Deed|Psychic Dedication|Thaumaturge Dedication|Gunslinger Dedication|Thaumaturge DC|Glimpse Vulnerability|Archetype Feats|Pistoliere|Frombolieri|Archetipo Pistolero|Psionic/;

describe('modali d\'archetipo in italiano (RK-45)', () => {
    it('Psichico: Dedizione tradotta, nessun inglese', () => {
        const html = render(<PsychicArchetypeModal isOpen onClose={noop} character={withDedication('Psychic Dedication')} onCharacterUpdate={noop} />);
        expect(html).toContain('Dedizione dello Psichico');
        expect(html).not.toMatch(ENGLISH);
    });

    it('Taumaturgo: Dedizione e CD tradotte, nessun inglese', () => {
        const html = render(<ThaumaturgeArchetypeModal isOpen onClose={noop} character={withDedication('Thaumaturge Dedication')} onCharacterUpdate={noop} />);
        expect(html).toContain('Dedizione del Taumaturgo');
        expect(html).toContain('CD del Taumaturgo');
        expect(html).not.toMatch(ENGLISH);
    });

    it('Tiratore: nessun inglese né «Pistoliere»', () => {
        const html = render(<GunslingerArchetypeModal isOpen onClose={noop} character={withDedication('Gunslinger Dedication')} onCharacterUpdate={noop} />);
        expect(html).toContain('Archetipo Tiratore');
        expect(html).not.toMatch(ENGLISH);
    });

    it('Tiratore a livello 10 con Via e imprese: «Impresa Iniziale» e «Ricarica del Tiratore», nessun «Deed»', () => {
        const featOf = (name: string): CharacterFeat => ({ featId: getFeats().find(f => f.name === name)!.id, level: 2, source: 'class', slotType: 'class' });
        const base = withDedication('Gunslinger Dedication');
        const withWay = setArchetypeWay({ ...base, level: 10, feats: [...base.feats, featOf('Slinger\'s Readiness'), featOf('Practiced Reloads')] } as Character, 'sniper');
        const html = render(<GunslingerArchetypeModal isOpen onClose={noop} character={withWay} onCharacterUpdate={noop} />);
        expect(html).toContain('Impresa Iniziale');
        expect(html).toContain('Ricarica del Tiratore');
        expect(html).not.toMatch(ENGLISH);
    });

    it('tab Risorse: «Vantaggio dell\'Erudito» e non «Studious Capacity» (QA2-08)', () => {
        const character = { ...createEmptyCharacter(), customResources: [{ id: STUDIOUS_CAPACITY_RESOURCE_ID, name: 'Studious Capacity', max: 1, current: 1, frequency: 'daily', description: '' }] } as unknown as Character;
        const html = render(<ResourcesPanel character={character} onCharacterUpdate={noop} />);
        expect(html).toContain('Vantaggio dell&#x27;Erudito');
        expect(html).not.toContain('Studious Capacity');
    });

    it('gradi del Comandante: «livello» sempre minuscolo', () => {
        const dict = itDict as Record<string, string>;
        for (const k of ['commander.basic', 'commander.expert', 'commander.master', 'commander.legendary']) expect(dict[k], k).toMatch(/\(livello \d+\+\)$/);
    });

    it('Ranger: «solo addestrato» non c\'è più, il grado è nominale e tradotto', () => {
        const dict = itDict as Record<string, string>;
        expect(dict['ranger.masterfulCompanion.flurry.no']).toContain('grado di competenza');
        expect(readFileSync('src/components/desktop/RangerModal.tsx', 'utf8')).toContain('proficiency.${b.flurry.attackRank}');
    });

    // Punti di UI non raggiungibili dal render di default (tab/riquadri chiusi): si verifica che l'espressione localizzata resti nel sorgente
    it.each([
        ['src/components/desktop/InventorModal.tsx', "'Modulazione Potenziata'"],
        ['src/components/desktop/RunesmithModal.tsx', "getContentNameIt('feat', f.name)"],
        ['src/components/desktop/GMMonsterStatBlock.tsx', 'shown(monsterSkillsTextIt, check.text)'],
        ['src/components/desktop/GunslingerArchetypeModal.tsx', 'featBySlug(deed.sourceFeat)'],
        ['src/components/desktop/GunslingerArchetypeModal.tsx', 'deedLabel(w.initialDeed)'],
    ])('%s contiene %s', (file, snippet) => {
        expect(readFileSync(file, 'utf8')).toContain(snippet);
    });

    it('menu: i nomi coincidono con i titoli dei modali', () => {
        const labels = (name: string) => getAvailableClassModals(withDedication(name)).map(e => e.labelIt);
        expect(labels('Gunslinger Dedication')).toContain('Archetipo Tiratore');
        expect(labels('Psychic Dedication')).toContain('Archetipo Psichico');
        expect(labels('Werecreature Dedication')).toContain('Mannaro');
    });
});
