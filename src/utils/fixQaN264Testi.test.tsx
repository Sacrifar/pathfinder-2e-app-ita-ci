/**
 * QA n264, «testi delle condizioni e dei modificatori»: si legge ciò che legge il giocatore (le spunte vere, le righe della carta).
 *  1. T FL-2: «solo se: Equipped …» (lanterna del Taumaturgo).
 *  2. W F1: «solo se: …, To Avoid Danger» (Spiritello Kanchil).
 *  3. V3: «solo se: non: Effetto con tratto: Senz'armi» (Mutageno Energetico).
 *  5. V1: «Competenza Mutagen Lore» sulla carta del Mutageno Cognitivo.
 *  6. V: «Curare Condizione» nella descrizione di un talento.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createEmptyCharacter, type Character } from '../types/character';
import { ancestries, classes } from '../data';
import { getFeats, getHeritages } from '../data/pf2e-loader';
import { getEffectByName, getEffectLibrary } from '../data/effectLibrary';
import { loadContentTranslations } from '../data/i18n';
import featsIt from '../data/i18n/feats.it.json';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';
import { LanguageProvider } from '../hooks/useLanguage';
import { OptionalModifierTicks } from '../components/common/OptionalModifierTicks';
import { setActiveLanguage } from './defaultLanguage';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { collectSituationalEffects, listOptionalRollModifiers, type OptionalRollModifier } from './situationalEffects';
import { activateLibraryEffect } from './compositionDuration';
import { createActiveEffect, defaultEffectChoices } from './effectInstances';
import { describeActiveEffect } from './effectDescribe';
import { formatSelector } from './selectorLabel';

beforeAll(async () => { await loadContentTranslations(); });

let stored = 'it';
beforeEach(() => { stored = 'it'; setActiveLanguage(null); vi.stubGlobal('localStorage', { getItem: () => stored, setItem: () => undefined }); });
afterEach(() => { setActiveLanguage(null); vi.unstubAllGlobals(); });

/** La spunta come si legge a schermo */
const testo = (mod: OptionalRollModifier, lang: 'it' | 'en') => {
    stored = lang;
    return renderToStaticMarkup(<LanguageProvider><OptionalModifierTicks mods={[mod]} /></LanguageProvider>)
        .replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'");
};
const tr = (lang: 'it' | 'en') => (key: string) => ((lang === 'it' ? itDict : enDict) as Record<string, string>)[key] ?? key;

const build = (className: string, level: number, extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), level,
    classId: classes.find(c => c.name === className)!.id,
    ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    ...extra,
} as Character);
const toggle = (c: Character, atom: string) => recalculateCharacter(setSituationToggle(c, atom, true));

describe('punto 1: l\'implemento impugnato del Taumaturgo', () => {
    const lantern = () => {
        const c = build('Thaumaturge', 9, { thaumaturgeImplements: { implements: ['lantern'] } } as Partial<Character>);
        return toggle(toggle(c, 'implement-held'), 'self:effect:lantern-aura');
    };
    const recall = () => listOptionalRollModifiers(lantern()).find(m => m.conditions.includes('implement:lantern:equipped') && m.conditions.includes('action:recall-knowledge'))!;

    it('in italiano dice quale implemento si impugna, senza «Equipped»', () => {
        const riga = testo(recall(), 'it');
        expect(riga).toContain('Implemento impugnato: Lanterna');
        expect(riga).not.toContain('Equipped');
    });
    it('anche in inglese dice quale implemento', () => {
        expect(testo(recall(), 'en')).toContain('Implement held: Lantern');
    });
    // The class features of the data write the shield and the weapon the other way round (`weapon-implement:equipped`)
    it.each([['weapon-implement:equipped', 'Arma', 'Weapon'], ['shield-implement:equipped', 'Scudo', 'Shield']])('anche «%s» dice quale implemento', (atom, nameIt, nameEn) => {
        const mod: OptionalRollModifier = { id: 'x', name: 'x', bonus: 1, bonusType: 'untyped', selectors: ['attack'], conditions: [atom], source: 'x' };
        expect(testo(mod, 'it')).toContain(`Implemento impugnato: ${nameIt}`);
        expect(testo(mod, 'it')).not.toContain('Equipped');
        expect(testo(mod, 'en')).toContain(`Implement held: ${nameEn}`);
    });
    // Effect: Lantern (`lantern-implement-bonus`, `check:statistic:perception`) is covered by hand-written rules: its atoms never reach the sheet
    it('nelle righe opzionali e nel pannello non arrivano gli atomi della regola di Effect: Lantern', () => {
        const c = lantern();
        const atoms = [
            ...listOptionalRollModifiers(c).flatMap(m => m.conditions),
            ...collectSituationalEffects(c).groups.flatMap(g => g.effects.flatMap(e => ('rollAtoms' in e ? e.rollAtoms ?? [] : []))),
        ];
        expect([...new Set(atoms)].sort()).toEqual(['action:recall-knowledge', 'implement:lantern:equipped', 'item:trait:visual']);
        expect(getEffectLibrary().some(e => e.id === '6hrbTLlSyhL2W9Nf')).toBe(false);
    });
});

describe('punto 2: Spiritello Kanchil', () => {
    const kanchil = () => build('Fighter', 1, { ancestryId: ancestries.find(a => a.name === 'Sprite')!.id, heritageId: getHeritages().find(h => h.name === 'Kanchil')!.id });
    const lie = () => listOptionalRollModifiers(kanchil()).find(m => m.name === 'Kanchil' && m.conditions.includes('to-avoid-danger'))!;

    it('il pericolo è detto in italiano, con le parole della descrizione del retaggio', () => {
        const riga = testo(lie(), 'it');
        expect(riga).toContain('per evitare un pericolo o una punizione');
        expect(riga).not.toMatch(/avoid|danger/i);
    });
    it('in inglese resta leggibile', () => {
        expect(testo(lie(), 'en')).toContain('To Avoid Danger');
    });
});

describe('punto 3: la condizione negata del Mutageno Energetico', () => {
    const spunta = () => {
        const def = getEffectByName('Energy Mutagen (Major)')!;
        const base = build('Alchemist', 20);
        const on = recalculateCharacter(activateLibraryEffect(base, createActiveEffect(def, 'm', { choices: defaultEffectChoices(def) })));
        return listOptionalRollModifiers(on).find(m => m.conditions.includes('not:item:trait:unarmed'))!;
    };

    it('in italiano si legge «non è un attacco senz\'armi»', () => {
        const riga = testo(spunta(), 'it');
        expect(riga).toContain("solo se: non è un attacco senz'armi");
        expect(riga).not.toContain('non:');
    });
    it('in inglese «not an unarmed attack»', () => {
        expect(testo(spunta(), 'en')).toContain('only if: not an unarmed attack');
    });
    it('gli altri tratti negati di un effetto: «Effetto senza tratto: …»', () => {
        const mod: OptionalRollModifier = { id: 'x', name: 'x', bonus: 1, bonusType: 'untyped', selectors: ['damage'], conditions: ['not:item:trait:agile'], source: 'x' };
        expect(testo(mod, 'it')).toContain('Effetto senza tratto: Agile');
        expect(testo(mod, 'en')).toContain('Effect without trait: Agile');
    });
});

describe('punto 5: Mutageno Cognitivo, abilità «Sapienza»', () => {
    const drink = () => {
        const def = getEffectByName('Cognitive Mutagen (Major)')!;
        const choices = { ...defaultEffectChoices(def) };
        for (const key of Object.keys(choices)) choices[key] = 'mutagen-lore';
        const on = recalculateCharacter(activateLibraryEffect(build('Alchemist', 17), createActiveEffect(def, 'm', { choices })));
        return { on, effect: on.activeEffects![0] };
    };

    it('la carta dice «Competenza Sapienza», come la scelta dell\'effetto, mai «Mutagen Lore»', () => {
        const { on, effect } = drink();
        const righe = describeActiveEffect(on, effect, tr('it'), 'it').join(' | ');
        expect(righe).toContain('Competenza Sapienza');
        expect(righe).not.toMatch(/Mutagen Lore|\(mutageno\)/i);
    });
    it('in inglese «Lore»', () => {
        const { on, effect } = drink();
        const righe = describeActiveEffect(on, effect, tr('en'), 'en').join(' | ');
        expect(righe).toContain('Lore');
        expect(righe).not.toMatch(/Mutagen Lore/i);
    });
    it('anche il nome del selettore nel pannello situazionale', () => {
        for (const selector of ['mutagen-lore', 'skill-mutagen-lore']) {
            expect(formatSelector(selector, { t: tr('it') })).toBe('Sapienza');
            expect(formatSelector(selector, { t: tr('en') })).toBe('Lore');
        }
    });
});

describe('punto 6: il nome di Treat Condition', () => {
    it('nei testi dei talenti è sempre «Curare una Condizione»', () => {
        const testi = JSON.stringify(featsIt);
        expect(testi).not.toMatch(/Curare Condizione/);
        expect(testi).toContain('Curare una Condizione');
        expect(getFeats().some(f => f.name === 'Treat Condition')).toBe(true);
    });
});
