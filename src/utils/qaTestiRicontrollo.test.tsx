/** Testi trovati fuori lista nel QA di ricontrollo su 49c708b65 (B2, FL-A7, FL-A12, a, i): il test guarda ciò che il giocatore legge. */
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { OptionalModifierTicks } from '../components/common/OptionalModifierTicks';
import { PersistentStrikeButtons } from '../components/common/PersistentStrikeButtons';
import { SurvivalHeader } from '../components/desktop/SurvivalHeader';
import { getFeats, getSpells, getWeapons } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import featsIt from '../data/i18n/feats.it.json';
import { loadContentTranslations } from '../data/i18n';
import { LanguageProvider } from '../hooks/useLanguage';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { createEmptyCharacter, type Character } from '../types';
import { getFeatModifiers } from './activeFeatBonuses';
import { startRaging } from './barbarianRage';
import { recalculateCharacter } from './characterRecalculator';
import { setActiveLanguage } from './defaultLanguage';
import { descriptionWithEffectiveFrequency } from './featFrequency';
import { FAMILIAR_ABILITIES_IT } from '../data/familiarAbilitiesIt';
import { blocksToPlainText, parseDescriptionBlocks } from './richDescription';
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

function verificaDescrizioni(
    { descriptionIt, rawDescriptionIt }: { descriptionIt?: string; rawDescriptionIt?: string },
    expected: readonly string[], english: RegExp,
) {
    expect(descriptionIt).toBeTruthy();
    expect(rawDescriptionIt).toBeTruthy();
    const dettaglio = blocksToPlainText(parseDescriptionBlocks(rawDescriptionIt!, 'it'));
    for (const text of [descriptionIt, dettaglio]) {
        for (const frase of expected) expect.soft(text).toContain(frase);
        expect.soft(text).not.toMatch(english);
    }
}

describe('banco: richiami italiani nella scheda e nel dettaglio', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('Lightning Needles dura fino alla fine del turno della vittima e solo con acqua aggiunge il persistente', () => {
        const text = FAMILIAR_ABILITIES_IT['lightning-needles'][1];
        expect(text).toContain('fino alla fine del loro prossimo turno');
        expect(text).toMatch(/acqua.*1d4 danni persistenti da elettricità/);
    });

    it.each([[9, 2], [10, 3], [13, 4], [17, 5], [20, 6]])('Impose Order al livello %i, primo tiro nel dettaglio', (level, dice) => {
        const feat = getFeats().find(f => f.name === 'Impose Order (Infernal Pactbreaker)')!;
        const text = blocksToPlainText(parseDescriptionBlocks(feat.rawDescriptionIt!, 'it', level, feat.level));
        expect(text.match(/\d+d6/)?.[0]).toBe(`${dice}d6`);
    });

    it('Whirling Throw mostra la distanza calcolata dalla Forza in metri e in piedi', () => {
        const feat = getFeats().find(f => f.name === 'Whirling Throw')!;
        const pg = createEmptyCharacter();
        pg.level = 8;
        for (const featId of [feat.id, feat.rawId!]) {
            pg.feats = [{ featId, level: 6, source: 'class' }];
            for (const [str, it, en] of [[18, '9 m', '30 feet'], [12, '4,5 m', '15 feet']] as const) {
                pg.abilityScores.str = str;
                const detail = (html: string, lang: 'it' | 'en') => blocksToPlainText(parseDescriptionBlocks(descriptionWithEffectiveFrequency(html, pg, { featId }), lang));
                expect(detail(feat.rawDescriptionIt!, 'it')).toContain(`(${it})`);
                expect(detail(feat.rawDescription!, 'en')).toContain(`(${en})`);
            }
        }
    });

    // Gli UUID possono contenere nomi inglesi. Controlliamo i testi che arrivano alla scheda e al dettaglio.
    it.each([
        ['Masquerade of Seasons Stance', ['i passi iniziali della Mascherata delle Stagioni'], /Masquerade of Seasons/],
        ['Bon Mot', ['una replica alla tua Battuta Pungente', 'Termina dopo 1 minuto o se usi di nuovo Battuta Pungente con successo.'], /Bon Mot/],
        ['Quick Repair', ['perde il tratto esplorazione'], /exploration/],
        ['Swift Sneak', ['Puoi usare Furtività Rapida'], /Swift Sneak/],
        ['Improved Poison Weapon', ['il veleno applicato con Avvelenare Arma'], /Poison Weapon/],
        ['Educate Allies', ['bonus di circostanza personale da Ben Ferrato'], /Well-Versed/],
        ['Impossible Polymath', ['usando Cultore dell\'Esoterismo'], /Esoteric Polymath/],
        ['Reactive Distraction', ["Diversivo Perfetto pronto all'uso", 'Usi Diversivo Perfetto'], /Perfect Distraction/],
        ['Ricochet Stance (Rogue)', ['per Colpi aggiuntivi', 'per una distanza pari al suo incremento di gittata e poi cade a terra'], /\bft\b/],
        ['Ricochet Stance (Fighter)', ['per ulteriori Colpi.', 'per una distanza pari al suo incremento di gittata indicato, quindi cade a terra'], /\bft\b/],
        ['Whirling Throw', ['fino a 3 m, più 1,5 m × il tuo modificatore di Forza', '1d6 per ogni 3 m', 'di almeno 3 m e contro un ostacolo solido'], /\bft\b/],
        ["Witch's Armaments", ['Capelli Viventi', 'i baffi fino a circa un metro'], /\bft\b/],
    ] as const)('%s', (name, expected, english) => {
        verificaDescrizioni(getFeats().find(f => f.name === name)!, expected, english);
    });

    it.each([
        ['Phantasmal Minion', ['Evochi un Servitore Fantasmatico']],
        ['Persistent Servant', ['Richiami un Servitore Fantasmatico', 'Il servo non ha il tratto servitore']],
    ] as const)('%s: nome della creatura evocata', (name, expected) => {
        verificaDescrizioni(getSpells().find(s => s.name === name)!, expected, /Phantasmal Minion/);
    });
});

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
        for (const [language, name] of [['it', 'Ben Ferrato'], ['en', 'Well-Versed']] as const) {
            const title = header(language).match(/class="save-modifier-badge" title="([^"]+)"/)?.[1];
            expect(title).toContain(name);
            expect(title).not.toMatch(/\bWV\b/);
        }
    });
});
