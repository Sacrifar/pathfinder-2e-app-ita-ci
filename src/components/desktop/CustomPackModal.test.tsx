import { renderToStaticMarkup as renderStatic } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../../types/character';
import type { CustomEffect, CustomFeat } from '../../types/customPack';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classSpecializations';
import { getFeats } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import {
    emptyCustomPack, getCustomPackRevision, removeCustomDefinition, resetCustomPackCache, sanitizeCustomEffect, upsertCustomDefinition,
} from '../../utils/customPack';
import { CustomPackModal } from './CustomPackModal';
import { CustomEffectEditor, EFFECT_KIND_REGISTRY, describeCustomEffect, validateCustomEffects } from './CustomEffectEditor';

// Real provider (English: the stubbed localStorage below has no saved language): the suite runs with isolate:false, so a
// vi.mock of useLanguage does not reach modules (CustomPackModal, DetailModal) already cached by an earlier test file in the worker.
const renderToStaticMarkup = (element: React.ReactElement) => renderStatic(<LanguageProvider>{element}</LanguageProvider>);
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => undefined }));

const ALL_KINDS = ['bonus', 'temp-hp', 'set-proficiency', 'resistance', 'weakness', 'size', 'ability-modifier', 'max-dex-cap',
    'focus-point', 'focus-spell', 'innate-spell', 'sense', 'language', 'trained-skill', 'immunity', 'speed', 'extra-damage'];

const feat = (effects: CustomEffect[]): CustomFeat => ({
    id: 'custom:ui-test-feat', name: 'UI Test Feat', description: 'd', traits: ['general'], effects,
    actionType: 'passive', level: 1, timesTakable: 1, requirements: [],
});
const hero = (): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 3,
    feats: [{ featId: 'custom:ui-test-feat', level: 1, source: 'general' }],
} as Character);

beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
        getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); },
        removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(),
    });
    // Senza lingua salvata la lingua segue il browser (D7): fissata a en-US perche' il test non dipenda dal PC
    vi.stubGlobal('navigator', { language: 'en-US' });
    resetCustomPackCache();
});
afterEach(() => { vi.unstubAllGlobals(); resetCustomPackCache(); });

describe('effect kind registry', () => {
    it('covers every CustomEffect kind', () => {
        // later lots add kinds: the registry must at least cover the original ones
        expect(EFFECT_KIND_REGISTRY.map(d => d.kind)).toEqual(expect.arrayContaining(ALL_KINDS));
    });

    it('every default effect is accepted by the pack sanitizer and has a label in both languages', () => {
        for (const def of EFFECT_KIND_REGISTRY) {
            const effect = def.create();
            expect(effect.kind, def.kind).toBe(def.kind);
            // spell-based effects start empty on purpose: the user must choose a spell (validation flags it)
            if (def.kind !== 'focus-spell' && def.kind !== 'innate-spell' && def.kind !== 'language') {
                expect(def.validate(effect), def.kind).toBeNull();
                expect(sanitizeCustomEffect(effect), def.kind).not.toBeNull();
            } else {
                expect(def.validate(effect)).toBe(def.kind === 'language' ? 'customPackUi.fieldRequired' : 'customPackUi.spellRequired');
            }
            expect((en as Record<string, string>)[def.labelKey], def.labelKey).toBeTruthy();
            expect((itDict as Record<string, string>)[def.labelKey], def.labelKey).toBeTruthy();
        }
    });

    it('every customPackUi key exists in both dictionaries', () => {
        const enKeys = Object.keys(en).filter(k => k.startsWith('customPackUi.'));
        expect(enKeys.length).toBeGreaterThan(50);
        for (const k of enKeys) expect((itDict as Record<string, string>)[k], k).toBeTruthy();
    });

    it('editor markup lists a field set per effect and flags invalid values', () => {
        const effects = EFFECT_KIND_REGISTRY.map(d => d.create());
        const html = renderToStaticMarkup(<CustomEffectEditor effects={effects} onChange={() => undefined} />);
        for (const k of ALL_KINDS) expect(html).toContain(`data-kind="${k}"`);
        expect(validateCustomEffects([{ kind: 'bonus', target: 'ac', bonusType: 'status', value: '' }])).toBe('customPackUi.valueRequired');
        expect(describeCustomEffect({ kind: 'bonus', target: 'ac', bonusType: 'status', value: 2, condition: 'in melee' }, k => k)).toContain('in melee');
    });
});

describe('custom pack UI flow', () => {
    it('a saved feat shows in the modal list, appears in getFeats and changes the sheet after recalculation', () => {
        const before = recalculateCharacter(hero());
        const base = before.hitPoints.max;

        upsertCustomDefinition('feats', feat([{ kind: 'bonus', target: 'max-hp', bonusType: 'item', value: 2 }]));

        expect(getFeats().some(f => f.name === 'UI Test Feat')).toBe(true);
        const html = renderToStaticMarkup(<CustomPackModal onClose={() => undefined} />);
        expect(html).toContain('UI Test Feat');
        expect(html).toContain('Copy');
        expect(html).toContain('Delete');

        const after = recalculateCharacter(hero());
        expect(after.hitPoints.max).toBe(base + 2);

        removeCustomDefinition('feats', 'custom:ui-test-feat');
        expect(getFeats().some(f => f.name === 'UI Test Feat')).toBe(false);
        expect(recalculateCharacter(hero()).hitPoints.max).toBe(base);
    });

    it('the pack revision changes on every upsert/remove, so pickers memoised on it refresh', () => {
        const r0 = getCustomPackRevision();
        upsertCustomDefinition('feats', feat([]));
        const r1 = getCustomPackRevision();
        removeCustomDefinition('feats', 'custom:ui-test-feat');
        expect(r1).toBeGreaterThan(r0);
        expect(getCustomPackRevision()).toBeGreaterThan(r1);
    });

    it('empty pack renders the four tabs and the empty hint', () => {
        const html = renderToStaticMarkup(<CustomPackModal onClose={() => undefined} />);
        for (const label of ['Feats', 'Heritages', 'Special', 'Backgrounds']) expect(html).toContain(label);
        expect(html).toContain(en['customPackUi.empty']);
        expect(emptyCustomPack().feats).toEqual([]);
    });
});
