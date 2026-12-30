import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types/character';
import { classes, ancestries, backgrounds } from '../../data';
import { getClassFeatureByName } from '../../data/classFeatures';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { localizeTrait } from '../../utils/traitLabel';
import { en as enDict } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { buildLevelSections } from './levelSections';
import { RangerModal } from './RangerModal';
import { InventorModal } from './InventorModal';
import { RunesmithModal } from './RunesmithModal';
import { RUNESMITH_RUNES } from '../../data/runesmithRunes';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Real provider, language read from a stubbed localStorage (isolate:false: no vi.mock of useLanguage).
const ui = { language: 'en' as 'en' | 'it' };
beforeEach(() => { ui.language = 'en'; vi.stubGlobal('localStorage', { getItem: () => ui.language, setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });
const render = (node: React.ReactElement) => renderToStaticMarkup(<LanguageProvider>{node}</LanguageProvider>);
const noop = () => undefined;
const classId = (name: string) => classes.find(c => c.name === name)!.id;
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ');

describe('Ranger modal (CR13)', () => {
    const ranger = { ...createEmptyCharacter(), classId: classId('Ranger'), level: 10 } as unknown as Character;

    it('Italian overview: no doubled colon after the feat total, tab named «Vantaggio del Cacciatore»', () => {
        ui.language = 'it';
        const html = render(<RangerModal isOpen onClose={noop} character={ranger} onCharacterUpdate={noop} />);
        expect(html).toMatch(/Totale talenti Ranger: \d+/);
        expect(html).not.toContain('::');
        const plain = text(html);
        expect(plain).toContain('Vantaggio del Cacciatore');
        expect(plain).not.toContain("Hunter's Edge");
    });

    it('English overview keeps the English labels', () => {
        const html = render(<RangerModal isOpen onClose={noop} character={ranger} onCharacterUpdate={noop} />);
        expect(html).toMatch(/Total Ranger feats: \d+/);
        expect(text(html)).toContain("Hunter's Edge");
    });

    it('Hunt Prey summary: single colon in both languages ("Prede attive: 0/1" / "Active Prey: 0/1")', () => {
        const withPrey = { ...ranger, rangerHuntPrey: { prey: [], maxPrey: 1, activeAbilities: [] } } as unknown as Character;
        ui.language = 'it';
        const it = render(<RangerModal isOpen onClose={noop} character={withPrey} onCharacterUpdate={noop} />);
        expect(it).not.toContain('::');
        expect(text(it)).toContain('Prede attive: 0/1');
        ui.language = 'en';
        const en = render(<RangerModal isOpen onClose={noop} character={withPrey} onCharacterUpdate={noop} />);
        expect(en).not.toContain('::');
        expect(text(en)).toContain('Active Prey: 0/1');
    });

    it('edge tab without a chosen edge shows a guide line instead of an empty tab', () => {
        ui.language = 'it';
        const it = text(render(<RangerModal isOpen onClose={noop} character={ranger} onCharacterUpdate={noop} initialTab="edge" />));
        expect(it).toContain(itDict['ranger.edge.none']);
        ui.language = 'en';
        const en = text(render(<RangerModal isOpen onClose={noop} character={ranger} onCharacterUpdate={noop} initialTab="edge" />));
        expect(en).toContain(enDict['ranger.edge.none']);
    });
});

describe('Plan row titles of the Ranger companion (CR13)', () => {
    it('no trailing ":" or "." before the " — " separator in Italian', () => {
        const ch = recalculateCharacter({
            ...createEmptyCharacter(), level: 10, ancestryId: ancestries.find(a => a.name === 'Human')!.id, classId: classId('Ranger'),
            feats: [
                { featId: '1JnERVwnPtX620f2', level: 1, source: 'class', slotType: 'class' },
                { featId: 'U52NMdeSNbjSSRHE', level: 10, source: 'class', slotType: 'class' },
            ],
        });
        const sections = buildLevelSections({
            character: ch, t: (key: string) => (itDict as Record<string, string>)[key] ?? key, language: 'it' as const, getName: (e: { name: string }) => e.name,
            choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null, backgroundName: '', heritageName: '',
            selectedAncestry: ancestries.find(a => a.id === ch.ancestryId), selectedBackground: backgrounds.find(b => b.id === ch.backgroundId),
            selectedClass: classes.find(c => c.id === ch.classId), onOpenSelection: () => {}, openChoiceModal: () => {},
        });
        const labels = sections.flatMap(s => s.choices).filter(c => c.id.startsWith('companion-ranger')).map(c => c.label);
        expect(labels.length).toBeGreaterThanOrEqual(1);
        for (const label of labels) {
            expect(label).toContain(' — ');
            expect(label).not.toMatch(/[:.] — /);
        }
    });
});

describe('Inventor modal (CR13)', () => {
    const inventor = (innovation: string, level = 9): Character => ({
        ...createEmptyCharacter(), classId: classId('Inventor'), level, classSpecializationId: getClassFeatureByName(innovation)!.id, feats: [],
    } as unknown as Character);

    it('Italian Overdrive: «metà Int», no English «half», no «ft»', () => {
        ui.language = 'it';
        const plain = text(render(<InventorModal isOpen onClose={noop} character={inventor('Weapon Innovation', 3)} onCharacterUpdate={noop} />));
        expect(plain).toContain('metà Int +1 / Int +1');
        expect(plain).not.toMatch(/half Int/);
        expect(plain).not.toMatch(/\d ft\b/);
        expect(plain).not.toMatch(/\b1 danni\b/);
        expect(plain).toContain('1 danno da fuoco');
    });

    it('Italian light mortar: Potenziamento Offensivo / Maestro di Munizioni, no English residues', () => {
        ui.language = 'it';
        const ch = inventor('Light Mortar Innovation');
        const html = render(<InventorModal isOpen onClose={noop} character={ch} onCharacterUpdate={noop} initialTab="innovation" />);
        const plain = text(html);
        expect(plain).toContain('Potenziamento Offensivo');
        expect(plain).not.toContain('Offensive Boost');
        expect(plain).not.toContain('Munitions Master');
    });

    it('B431 Offensive Boost select: damage types localized in Italian, English unchanged', () => {
        const ch = inventor('Light Mortar Innovation');
        const options = (html: string) => {
            const select = html.split('<select').find(s => s.includes('value="acid"'))!;
            return [...select.matchAll(/<option[^>]*value="([^"]+)"[^>]*>([^<]*)<\/option>/g)].map(m => [m[1], m[2]]);
        };
        ui.language = 'it';
        const it = options(render(<InventorModal isOpen onClose={noop} character={ch} onCharacterUpdate={noop} initialTab="innovation" />));
        expect(Object.fromEntries(it)).toMatchObject({
            cold: 'Freddo', fire: 'Fuoco', electricity: 'Elettricità', bludgeoning: 'Contundente',
            slashing: 'Tagliente', piercing: 'Perforante', acid: 'Acido',
        });
        ui.language = 'en';
        const en = options(render(<InventorModal isOpen onClose={noop} character={ch} onCharacterUpdate={noop} initialTab="innovation" />));
        expect(Object.fromEntries(en)).toMatchObject({ cold: 'Cold', fire: 'Fire', acid: 'Acid', piercing: 'Piercing' });
    });
});

describe('B433 / B423 Italian spellings', () => {
    it('Runesmith rune names carry the accent: «Intensità», never «Intensita»', () => {
        const ur = RUNESMITH_RUNES.find(r => r.name.startsWith('Ur-'))!;
        expect(ur.nameIt).toContain('Intensità');
        for (const r of RUNESMITH_RUNES) expect(r.nameIt).not.toMatch(/Intensita\b/);
    });

    it('«Arrestare l\'Emorragia» is the single spelling of the Stop Bleeding action', () => {
        const dir = join(process.cwd(), 'src');
        for (const file of ['data/i18n/equipment.it.json', 'data/i18n/actions.it.json', 'utils/choiceLabel.ts']) {
            expect(readFileSync(join(dir, file), 'utf8')).not.toContain("Fermare l'Emorragia");
        }
    });
});

describe('B426 Infusion trait and Runesmith etched runes (CR13)', () => {
    it('the "infusion" trait is «Infusione» in Italian and «Infusion» in English', () => {
        expect(localizeTrait('infusion', 'it')).toBe('Infusione');
        // C2 (2I, T28): in English the label, never the slug
        expect(localizeTrait('infusion', 'en')).toBe('Infusion');
    });

    it('etched runes use the localized rune name in Italian', () => {
        const runesmith = {
            ...createEmptyCharacter(), classId: 'runesmith', level: 5,
            runesmithData: { repertoire: [{ name: 'Atryl, Rune of Fire', level: 5 }], etched: ['Atryl, Rune of Fire'], diacritics: {} },
        } as unknown as Character;
        ui.language = 'it';
        const it = text(render(<RunesmithModal isOpen onClose={noop} character={runesmith} onCharacterUpdate={noop} initialTab="runes" />));
        expect(it).toContain('Atryl, Runa del Fuoco');
        expect(it).not.toContain('Rune of Fire');
        ui.language = 'en';
        const en = text(render(<RunesmithModal isOpen onClose={noop} character={runesmith} onCharacterUpdate={noop} initialTab="runes" />));
        expect(en).toContain('Atryl, Rune of Fire');
    });
});
