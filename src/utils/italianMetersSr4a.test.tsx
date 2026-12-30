import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../hooks/useLanguage';
import { DiceRollerProvider } from '../hooks/useDiceRoller';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types/character';
import { classes } from '../data';
import { getClassFeatureByName } from '../data/classFeatures';
import { it as itDict } from '../i18n/it';
import { InventorModal } from '../components/desktop/InventorModal';
import { getClassFeatureDescriptionIt } from '../data/classFeatureDescriptionsIt';
import { damageMarkupText } from '../components/common/damageFormulaText';
import { getImplementBenefitText } from './thaumaturgeImplement';
import { formatEidolonSense } from './eidolonSenses';
import { eidolonTemplates } from '../data/eidolonTemplates';

// Decisione utente 2026-11-15 (B432): in italiano le distanze sono in metri, mai ft / piedi.
const ui = { language: 'en' as 'en' | 'it' };
beforeEach(() => { ui.language = 'en'; vi.stubGlobal('localStorage', { getItem: () => ui.language, setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });
// DiceRollerProvider: i Colpi del costrutto hanno i tasti di tiro, come nell'app (che lo mette sopra a tutto)
const render = (node: React.ReactElement) => renderToStaticMarkup(<LanguageProvider><DiceRollerProvider>{node}</DiceRollerProvider></LanguageProvider>);
const noop = () => undefined;
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ');

describe('B432 dizionario italiano senza piedi', () => {
    it('nessun valore di it.ts contiene «N ft» o «piedi» con numero', () => {
        const bad = Object.entries(itDict as Record<string, string>)
            .filter(([, v]) => /\d\s?-?(ft|feet|foot)\b/i.test(v) || /\d\s?piedi\b/i.test(v))
            .map(([k]) => k);
        expect(bad).toEqual([]);
    });

    it('le etichette-unità italiane non sono più «ft»', () => {
        for (const key of ['unit.ft', 'champion.feet', 'monk.feet', 'monk.ft', 'runesmith.feet', 'impulse.feetShort', 'alchemist.feet', 'effects.feet']) {
            expect((itDict as Record<string, string>)[key]).toBe('m');
        }
    });
});

describe('B432 descrizioni italiane convertite al punto d\'uso', () => {
    it('privilegio di classe italiano (Movimento Incredibile): metri, non ft', () => {
        const d = getClassFeatureDescriptionIt('Incredible Movement');
        expect(d).toBeTruthy();
        expect(d).not.toMatch(/\d\s?ft\b/);
        expect(d).toContain('3 m');
    });

    it('beneficio implemento Taumaturgo (Calice, adepto) in italiano', () => {
        const d = getImplementBenefitText('chalice', 'adept', 'it');
        expect(d).not.toMatch(/\d\s?ft\b/);
        expect(d).toContain('9 m');
    });

    it('sensi eidolon: 60 ft → 18 m in italiano, invariato in inglese', () => {
        const t = (k: string) => ({ 'senses.motion-sense': 'Percezione del Movimento', 'senses.precise': 'preciso' } as Record<string, string>)[k] ?? k;
        expect(formatEidolonSense('motion sense (precise) 60 ft', t, 'it')).toBe('Percezione del Movimento (preciso) 18 m');
        expect(formatEidolonSense('motion sense (precise) 60 ft', t, 'en')).toBe('Percezione del Movimento (preciso) 60 ft');
    });
});

// SR4c: i testi italiani scritti a mano nei moduli di classe non hanno più «N ft» / «N piedi».
describe('SR4c testi italiani dei moduli di classe in metri', () => {
    const FEET = /\d[-\s]*(?:ft|piedi)\b/i;
    const IT_MARKER = /\b(?:\w+It|it)\s*[:=]\s*/g;
    // Residui voluti: nessuno nei file elencati (le distanze in piedi anatomici non portano un numero).
    const FILES = [
        'src/utils/exemplarEpithets.ts', 'src/data/eidolonTemplates.ts', 'src/utils/witchPatron.ts',
        'src/utils/exemplarIkons.ts', 'src/utils/clericReminders.ts', 'src/utils/monkStances.ts',
        'src/utils/wizardSpellshape.ts', 'src/utils/kineticistBlast.ts', 'src/utils/inventorInnovation.ts',
        'src/utils/graveSpellEffects.ts', 'src/utils/psychicAmpData.ts', 'src/utils/oracleCurseEffects.ts',
        'src/utils/necromancerThralls.ts', 'src/utils/necromancerThrallModel.ts', 'src/utils/necromancerSimpleFeats.ts',
        'src/data/armorRunes.ts', 'src/utils/thaumaturgeImplement.ts', 'src/utils/sorcererEvolutions.ts',
        'src/utils/runesmithFamiliar.ts', 'src/utils/rogueDebilitations.ts', 'src/utils/gunslingerWay.ts',
        'src/utils/guardianTaunt.ts', 'src/utils/fighterStanceSystem.ts', 'src/utils/championBlessingSystem.ts',
        'src/utils/barbarianTotems.ts', 'src/utils/animistApparitions.ts', 'src/utils/alchemistPoisons.ts',
        'src/utils/alchemistElixirs.ts', 'src/utils/alchemistBombs.ts', 'src/utils/inventorLightMortar.ts',
        'src/components/desktop/ActionsPanel.tsx',
    ];
    const itPart = (line: string): string | null => {
        if (/^\s*(\/\/|\*|\/\*)/.test(line)) return null; // commenti
        const epithet = /\badd\((?:'[^']*'|`[^`]*`),\s*(.*)$/.exec(line); // add('EN', "IT", …) di exemplarEpithets
        if (epithet) return epithet[1];
        let last: RegExpExecArray | null = null;
        for (let m = IT_MARKER.exec(line); m; m = IT_MARKER.exec(line)) last = m;
        return last ? line.slice(last.index + last[0].length) : null;
    };

    it.each(FILES)('%s: nessun «N ft» / «N piedi» nei campi italiani', file => {
        const lines = readFileSync(file, 'utf8').split(/\r?\n/);
        const bad = lines.map((l, i) => ({ n: i + 1, part: itPart(l) })).filter(x => x.part && FEET.test(x.part)).map(x => x.n);
        expect(bad).toEqual([]);
    });

    it('eidolonTemplates: nomi e descrizioni italiani delle abilità in metri', () => {
        const bad: string[] = [];
        for (const tpl of eidolonTemplates) {
            for (const a of tpl.abilities ?? []) {
                if (FEET.test(a.descriptionIt ?? '')) bad.push(`${tpl.name}/${a.id}`);
            }
        }
        expect(bad).toEqual([]);
    });
});

describe('B431/B432 Inventore: costrutto con tipi di danno e velocità in italiano', () => {
    const inventor = (level: number): Character => ({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Inventor')!.id, level,
        classSpecializationId: getClassFeatureByName('Construct Innovation')!.id, feats: [],
    } as unknown as Character);

    it('italiano: «Contundente» e velocità in metri, niente «bludgeoning» né «N ft»', () => {
        ui.language = 'it';
        // i tipi di danno sono icone (DamageTypeIcon): valgono la loro parola (aria-label/title), come per un lettore di schermo
        const plain = text(damageMarkupText(render(<InventorModal isOpen onClose={noop} character={inventor(5)} onCharacterUpdate={noop} initialTab="innovation" />)));
        expect(plain).toContain('Contundente');
        expect(plain).not.toMatch(/bludgeoning/i);
        expect(plain).not.toMatch(/\d\s?ft\b/);
        expect(plain).toMatch(/Velocità [\d,]+ m/);
    });

    it('inglese: resta in ft', () => {
        const plain = text(render(<InventorModal isOpen onClose={noop} character={inventor(5)} onCharacterUpdate={noop} initialTab="innovation" />));
        expect(plain).toMatch(/Speed \d+ ft/);
    });
});
