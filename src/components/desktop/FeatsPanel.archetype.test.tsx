import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../../types';
import type { Character, CharacterFeat } from '../../types';
import { getClassIdByName } from '../../data/classMetadata';
import { LanguageProvider } from '../../hooks/useLanguage';
import { isInactiveArchetypeFeat } from '../../utils/featSlotUsage';
import { FeatsPanel } from './FeatsPanel';

// Same setup as FeatsPanel.choices.test.tsx: real provider, language from a stubbed localStorage (isolate:false)
beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });

const INACTIVE_TEXT = 'Inactive: Free Archetype is off';
const hero = (feats: CharacterFeat[], freeArchetype = false): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 12,
    variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
    feats,
});
const render = (c: Character) => renderToStaticMarkup(<LanguageProvider><FeatsPanel character={c} onFeatClick={vi.fn()} hideBrowse /></LanguageProvider>);
const inactiveCount = (markup: string) => (markup.match(/feat-inactive/g) ?? []).length;

// Eldritch Trickster grant (rogueEldritchTrickster.ts) and a hand-picked Dedication in a Free Archetype slot
const granted = (): CharacterFeat => ({ featId: 'wizard-dedication', level: 1, source: 'bonus', slotType: 'archetype', grantedBy: 'eldritch-trickster' });
const handPicked = (): CharacterFeat => ({ featId: 'wizard-dedication', level: 2, source: 'class', slotType: 'archetype' });

describe('P1: voci d\'archetipo concesse non sono «Inattivo»', () => {
    it('Dedizione concessa (grantedBy) con Archetipo Gratuito spento: ne\' barrata ne\' con la nota', () => {
        const markup = render(hero([granted()]));
        expect(markup).toContain('Wizard Dedication');
        expect(inactiveCount(markup)).toBe(0);
        expect(markup).not.toContain(INACTIVE_TEXT);
        expect(markup).not.toContain('line-through');
    });

    it('Dedizione presa a mano nello slot archetipo con Archetipo Gratuito spento: resta «Inattivo»', () => {
        const markup = render(hero([handPicked()]));
        expect(inactiveCount(markup)).toBe(1);
        expect(markup).toContain(INACTIVE_TEXT);
        expect(markup).toContain('line-through');
    });

    it('concessa + a mano insieme: solo quella a mano e\' inattiva', () => {
        const markup = render(hero([granted(), handPicked()]));
        expect(inactiveCount(markup)).toBe(1);
    });

    it('con Archetipo Gratuito acceso nessuna delle due e\' inattiva', () => {
        expect(inactiveCount(render(hero([granted(), handPicked()], true)))).toBe(0);
    });

    it('la stessa regola ovunque (helper): slug o grantedBy qualunque, slotType diverso da archetype', () => {
        const off = hero([]);
        expect(isInactiveArchetypeFeat(off, granted())).toBe(false);
        expect(isInactiveArchetypeFeat(off, { slotType: 'archetype', grantedBy: 'classarch:whatever' })).toBe(false);
        expect(isInactiveArchetypeFeat(off, handPicked())).toBe(true);
        expect(isInactiveArchetypeFeat(off, { slotType: 'class' })).toBe(false);
        expect(isInactiveArchetypeFeat(off, {})).toBe(false);
        expect(isInactiveArchetypeFeat(hero([], true), handPicked())).toBe(false);
    });
});

describe('P2: `source` non valido non manda in crash il pannello', () => {
    const bad = (source: unknown, slotType?: CharacterFeat['slotType']): CharacterFeat =>
        ({ featId: 'wizard-dedication', level: 2, source, ...(slotType ? { slotType } : {}) } as unknown as CharacterFeat);

    it('source \'archetype\' (con slotType archetype): render senza errori, la voce e\' visibile nel gruppo Class', () => {
        const markup = render(hero([bad('archetype', 'archetype')], true));
        expect(markup).toContain('Wizard Dedication');
        expect(markup).toContain('Class Feats');
    });

    it('source mancante o fuori elenco senza slotType: gruppo di ripiego Class', () => {
        for (const source of [undefined, 'foo', 'constructor', 42]) {
            const markup = render(hero([bad(source)], true));
            expect(markup).toContain('Wizard Dedication');
            expect(markup).toContain('Class Feats');
        }
    });

    it('source non valido ma slotType noto (general): finisce nel gruppo dello slot', () => {
        const markup = render(hero([bad('zzz', 'general')], true));
        expect(markup).toContain('General Feats');
        expect(markup).not.toContain('Class Feats');
    });

    it('migrateCharacter normalizza source: \'archetype\' -> class e tiene lo slot archetype', () => {
        const migrated = migrateCharacter({ ...hero([]), feats: [bad('archetype')] });
        expect(migrated.feats[0].source).toBe('class');
        expect(migrated.feats[0].slotType).toBe('archetype');
        // stessa scelta del pannello: source non valido + slotType noto -> gruppo dello slot; senza source la voce non cambia
        expect(migrateCharacter({ ...hero([]), feats: [bad('zzz', 'general')] }).feats[0].source).toBe('general');
        const noSource = migrateCharacter({ ...hero([]), feats: [bad(undefined)] }).feats[0];
        expect(noSource.source).toBeUndefined();
        // sorgenti valide invariate
        const ok = migrateCharacter({ ...hero([]), feats: [granted()] });
        expect(ok.feats[0]).toMatchObject({ source: 'bonus', slotType: 'archetype', grantedBy: 'eldritch-trickster' });
    });
});
