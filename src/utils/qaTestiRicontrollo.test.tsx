/** Testi trovati fuori lista nel QA di ricontrollo su 49c708b65 (B2, FL-A7, FL-A12, a, i): il test guarda ciò che il giocatore legge. */
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OptionalModifierTicks } from '../components/common/OptionalModifierTicks';
import { PersistentStrikeButtons } from '../components/common/PersistentStrikeButtons';
import { SurvivalHeader } from '../components/desktop/SurvivalHeader';
import { getClassIdByName } from '../data/classMetadata';
import featsIt from '../data/i18n/feats.it.json';
import { getWeapons } from '../data/pf2e-loader';
import { LanguageProvider } from '../hooks/useLanguage';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { createEmptyCharacter, type Character } from '../types';
import { getFeatModifiers } from './activeFeatBonuses';
import { startRaging } from './barbarianRage';
import { recalculateCharacter } from './characterRecalculator';
import { setActiveLanguage } from './defaultLanguage';
import { getRogueCriticalSpecializationModifiers } from './rogueSneakAttack';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';

vi.mock('../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice: vi.fn() }) }));

afterEach(() => {
    vi.unstubAllGlobals();
    setActiveLanguage(null);
});

const render = (language: 'en' | 'it', node: ReactElement) => {
    vi.stubGlobal('localStorage', { getItem: () => language, setItem: () => undefined, removeItem: () => undefined });
    setActiveLanguage(language);
    return renderToStaticMarkup(createElement(LanguageProvider, null, node));
};

const featNames = JSON.stringify(featsIt);

describe('B2: finestra del Monaco, voce degli incantesimi qi', () => {
    it('porta il nome del talento («Incantesimi del Qi»); l\'inglese resta «Qi Spells»', () => {
        expect(itDict['monk.qiSpells']).toBe('Incantesimi del Qi');
        expect(en['monk.qiSpells']).toBe('Qi Spells');
        expect(featNames).toContain('"Qi Spells":"Incantesimi del Qi"');
    });
});

describe('FL-A7: tasto del persistente della Furia di Sangue', () => {
    const raging = () => startRaging(recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Barbarian')!, classSpecializationId: 'instinct_bloodrager', level: 7,
    } as unknown as Character));
    const buttons = (language: 'en' | 'it') => {
        const mods = getWeaponOptionalModifiers(raging(), getWeapons().find(w => w.name === 'Longsword')!, undefined, undefined, 'w1');
        return render(language, <PersistentStrikeButtons mods={mods} strikeName="Spada" />);
    };

    it('in italiano il sanguinamento e l\'importo compaiono una volta sola', () => {
        expect(buttons('it')).toContain('aria-label="Danno persistente 2 sanguinamento - Furia di Sangue"');
    });

    it('in inglese resta com\'era', () => {
        expect(buttons('en')).toContain('aria-label="Persistent damage 2 bleed - Blood Rage"');
    });
});

describe('FL-A12: spunta della specializzazione critica del Ladro', () => {
    const rogue = (level: number, racket: string) => ({ level, classId: getClassIdByName('Rogue')!, classSpecializationId: racket, feats: [] } as unknown as Character);
    const cases = [
        ['Trucchi con le Armi', rogue(5, 'racket_thief'), { traits: ['agile'], range: null }],
        ['Furfante', rogue(1, 'racket_ruffian'), { traits: [] as string[], range: null, damage: '1d6', category: 'martial' }],
    ] as const;

    it.each(cases)('da %s le due lingue dicono la stessa cosa: la specializzazione critica', (_from, character, weapon) => {
        const mods = getRogueCriticalSpecializationModifiers(character, { ...weapon, traits: [...weapon.traits] });
        const english = render('en', <OptionalModifierTicks mods={mods} />);
        expect(english).toContain('Critical Specialization');
        expect(english).not.toMatch(/Weapon Tricks|Ruffian/);
        expect(render('it', <OptionalModifierTicks mods={mods} />)).toContain('Specializzazione critica');
    });
});

describe('a: Raging Intimidation', () => {
    it('il nome italiano concorda', () => {
        expect(featNames).toContain('"Raging Intimidation":"Intimidazione Furiosa"');
    });
});

describe('i: Well-Versed sui tiri salvezza', () => {
    const bard = () => ({
        ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 3, feats: [{ featId: 'well-versed', level: 1, source: 'class' }],
    } as unknown as Character);
    // A 1440 l'intestazione disegnata è SurvivalHeader: il distintivo mostra «+1» e la fonte è nel suo suggerimento
    const header = (language: 'en' | 'it') => render(language, (
        <SurvivalHeader hp={{ current: 10, max: 10 }} ac={18} fortitude={5} reflex={6} will={7}
            willModifiers={getFeatModifiers(bard(), 'will')}
            onRest={() => undefined} onAddCondition={() => undefined} onAddBuff={() => undefined} />
    ));

    it('il distintivo porta il nome del talento nella lingua scelta, non la sigla', () => {
        expect(header('it')).toContain('class="save-modifier-badge" title="Esperto di Spettacoli"');
        expect(header('en')).toContain('class="save-modifier-badge" title="Well-Versed"');
    });
});
