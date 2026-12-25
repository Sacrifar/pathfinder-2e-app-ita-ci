/**
 * Quando la condizione di una spunta coincide col nome della riga, il nome si legge una volta sola («Spaventapasseri», non
 * «Spaventapasseri (solo se: Spaventapasseri)»). In più «Arma avvelenata», la cui condizione usciva in inglese («Injury Poison»).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { getGear } from '../../data/pf2e-loader';
import { LanguageProvider } from '../../hooks/useLanguage';
import { setActiveLanguage } from '../../utils/defaultLanguage';
import { formatRollAtoms, type RollAtomContext } from '../../utils/rollAtomLabel';
import { listOptionalRollModifiers, type OptionalRollModifier } from '../../utils/situationalEffects';
import { getPoisonWeaponModifiers } from '../../utils/rogueDailyResources';
import { applyArmedToFormula, clearArmedModifiers, setArmedModifier } from '../../utils/optionalRollStore';
import { OptionalModifierTicks } from './OptionalModifierTicks';

let stored = 'it';
beforeEach(() => { stored = 'it'; setActiveLanguage(null); vi.stubGlobal('localStorage', { getItem: () => stored, setItem: () => undefined }); });
afterEach(() => { setActiveLanguage(null); vi.unstubAllGlobals(); });

const testo = (mod: OptionalRollModifier, lang: 'it' | 'en') => {
    stored = lang;
    return renderToStaticMarkup(<LanguageProvider><OptionalModifierTicks mods={[mod]} /></LanguageProvider>)
        .replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'");
};
const conTalento = (featId: string, classe: string, extra: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(), level: 20, classId: getClassIdByName(classe)!,
    feats: [{ featId, level: 1, source: 'class', slotType: 'class' }], ...extra,
});
/** `dedizione`: quella che il talento d'archetipo richiede, senza la quale non ha effetto */
const spunta = (featId: string, fonte: string, dedizione?: string) => {
    const pg = conTalento(featId, 'Fighter');
    const feats = dedizione ? [{ featId: dedizione, level: 2, source: 'class' as const, slotType: 'class' as const }, ...pg.feats] : pg.feats;
    return listOptionalRollModifiers({ ...pg, feats }, { forStrike: true }).find(m => m.source === fonte)!;
};

describe('regola generale in formatRollAtoms', () => {
    const ctx = (shownName: string): RollAtomContext => ({
        t: k => ({ 'situational.situation.alfa': 'Alfa', 'situational.situation.beta': 'Beta', 'situational.situation.spell-effect:x': 'Alfa', 'situational.joinOr': 'o', 'situational.joinAnd': 'e' })[k] ?? k,
        language: 'it', shownName,
    });
    it('un atomo uguale al nome mostrato sparisce, anche con maiuscole diverse', () => {
        expect(formatRollAtoms(['alfa'], ctx('ALFA'), 'Altro')).toBe('');
        expect(formatRollAtoms(['alfa', 'beta'], ctx('Alfa'), 'Altro', 'and')).toBe('Beta');
    });
    it('un\'alternativa («o») non si toglie: cambierebbe la condizione', () => {
        expect(formatRollAtoms(['alfa', 'beta'], ctx('Alfa'), 'Altro', 'or')).toBe('Alfa o Beta');
    });
    it('l\'effetto di un incantesimo diverso con lo stesso nome resta', () => {
        expect(formatRollAtoms(['spell-effect:x'], ctx('Alfa'), 'Altro')).toBe('Alfa');
    });
    it('senza coincidenza non cambia nulla', () => {
        expect(formatRollAtoms(['alfa', 'beta'], ctx('Gamma'), 'Altro')).toBe('Alfa, Beta');
    });
});

describe('spunte vere', () => {
    it('Spaventapasseri: il nome una volta sola, senza «solo se» vuoto', () => {
        const mod = spunta('RivbJYEBUyfLwPh7', 'Scarecrow', 'bellflower-tiller-dedication');
        const it_ = testo(mod, 'it');
        expect(it_.match(/spaventapasseri/gi)).toHaveLength(1);
        expect(it_).not.toContain('solo se');
        const en_ = testo(mod, 'en');
        expect(en_.match(/scarecrow/gi)).toHaveLength(1);
        expect(en_).not.toContain('only if');
    });
    it('Lingua Primeva: l\'incantesimo richiesto ha lo stesso nome italiano e resta scritto', () => {
        const mod = spunta('gio13ryyv0SJFHPb', 'Truespeech');
        expect(testo(mod, 'it').match(/lingua primeva/gi)).toHaveLength(2);
    });
    it('Strumenti da Scasso nascondibili: «quale bersaglio» resta scritto anche se porta il nome dell\'oggetto', () => {
        const attrezzi = getGear().find(g => g.name === "Thieves' Tools (Concealable)")!;
        const personaggio: Character = {
            ...createEmptyCharacter(), level: 5,
            equipment: [{ id: attrezzi.id, name: attrezzi.name, bulk: 0, quantity: 1, invested: true, worn: true }] as Character['equipment'],
        };
        const mod = listOptionalRollModifiers(personaggio).find(m => m.conditions.includes('target:concealable-tools'))!;
        expect(testo(mod, 'it').match(/Strumenti da Scasso \(Nascondibili\)/g)).toHaveLength(2);
    });
    it('Arma avvelenata: la condizione è in italiano', () => {
        const ladro = conTalento('poison-weapon', 'Rogue', { roguePoisonWeaponApplied: true });
        const [mod] = getPoisonWeaponModifiers(ladro);
        expect(testo(mod, 'it')).toContain('(solo se: veleno da ferimento)');
        expect(testo(mod, 'it')).not.toMatch(/injury|poison/i);
        expect(testo(mod, 'en')).toContain('(only if: injury poison)');
    });
    it('Arma avvelenata: anche il registro dei tiri è in italiano', () => {
        const ladro = conTalento('poison-weapon', 'Rogue', { roguePoisonWeaponApplied: true });
        const [mod] = getPoisonWeaponModifiers(ladro);
        clearArmedModifiers();
        setArmedModifier(mod, true);
        const { labelSuffix } = applyArmedToFormula('damage', '1d8', [], undefined, true);
        clearArmedModifiers();
        expect(labelSuffix).toContain('Avvelenare Arma (1d4 veleno)');
        expect(labelSuffix).not.toMatch(/poison/i);
    });
});
