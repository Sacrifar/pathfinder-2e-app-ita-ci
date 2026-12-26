import { beforeEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { backgrounds } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { englishLoreSubject } from '../data/translations';
import { getFeats, getHeritages } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { normalizeLoreName, savedSkillName } from './ancestryBackgroundEffects';
import { loreBonusSelector } from './customItems';
import { getKnownLoreNames, getLoreLabel } from './knownLore';
import { applyFeatSelection } from './featSelection';
import { parseGrantedItems } from './featChoices';
import { getFeatPlanChoices } from './featPlanChoices';
import { resetPlanRecalcMemo } from './planRecalc';
import type { PlanChoiceLabels } from './planChoiceTypes';
import { getIntBonusUnavailableSkills } from './intBonusSkills';
import { getFeatsByLevel } from './printLevels';
import { buildLevelSections } from '../components/desktop/levelSections';

/**
 * QA n265 KO-2: una Sapienza scritta in italiano nella casella libera («Spionaggio») è la stessa di «Espionage Lore»: una riga
 * sola sulla scheda, e chi la concede la riconosce già addestrata.
 */
const labels: PlanChoiceLabels = { language: 'it', t: key => key, getName: x => x.name };
const feat = (name: string) => getFeats().find(f => f.name === name)!;
const entry = (name: string, level: number, choices: string[] = [], slotType = 'skill'): CharacterFeat =>
    ({ featId: feat(name).rawId || feat(name).id, level, source: slotType, slotType, choices } as CharacterFeat);
const build = (patch: Partial<Character>): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 4, ...patch } as Character);
/** Le righe che a schermo si chiamano «Sapienza (X)» */
const rows = (c: Character, label: string) => c.skills.filter(s => getLoreLabel(s.name, 'it') === label).map(s => `${s.name}:${s.proficiency}`);
const SPY = 'Sapienza (Spionaggio)';

const takeLionBlade = (c: Character, level = 2) => {
    const ded = feat('Lion Blade Dedication');
    return applyFeatSelection(c, { feat: ded, source: 'class', slotType: 'class', level, grantedItems: parseGrantedItems(ded) }, 0)!;
};
/** La casella «Sapienza a tua scelta» (testo libero) della Dedizione */
const replacement = (c: Character) => {
    const index = c.feats.findIndex(f => f.featId === feat('Lion Blade Dedication').rawId);
    return getFeatPlanChoices(c, labels, index).filter(s => s.text);
};

beforeEach(resetPlanRecalcMemo);

describe('normalizeLoreName: l\'italiano dà il nome inglese salvato', () => {
    it.each([
        ['Spionaggio', 'Espionage Lore'],
        ['  spionaggio  ', 'Espionage Lore'],
        ['Spionaggio Lore', 'Espionage Lore'],
        ['Sapienza (Spionaggio)', 'Espionage Lore'],
        ['Sapienza di Spionaggio', 'Espionage Lore'],
        ['Guerra', 'Warfare Lore'],
        ['Lore della Guerra', 'Warfare Lore'],
        ['Sapienza della Guerra', 'Warfare Lore'],
        ['Piano dell’Aria', 'Plane Of Air Lore'],
        ['Non Morti', 'Undead Lore'],
        ['Tradizione Bardica', 'Bardic Lore'],
        ['Sapienza Esoterica', 'Esoteric Lore'],
        // Il solo aggettivo delle Sapienze con un nome proprio, e l'identificativo col trattino
        ['Sapienza Bardica', 'Bardic Lore'],
        ['Sapienza (Bardica)', 'Bardic Lore'],
        ['Bardica Lore', 'Bardic Lore'],
        ['Sapienza (Esoterica)', 'Esoteric Lore'],
        ['Esoterica Lore', 'Esoteric Lore'],
        ['bardic-lore', 'Bardic Lore'],
        ['wild-mimic-lore', 'Wild Mimic Lore'],
        ['leggende-popolari-lore', 'Folktales Lore'],
        ['fortune-telling-lore', 'Fortune-Telling Lore'],
        ['Fortune-Telling Lore', 'Fortune-Telling Lore'],
        ['Fortune-Telling', 'Fortune-Telling Lore'],
        // Due chiavi inglesi per la stessa parola: vince quella che i dati usano di più
        ['Nani', 'Dwarf Lore'],
        ['Alchimia', 'Alchemical Lore'],
        ['Montagne', 'Mountain Lore'],
        ['Gladiatori', 'Gladiatorial Lore'],
        ['Meteorologia', 'Weather Lore'],
        ['Vuoto', 'Void Lore'],
        // Inglese e testo libero restano com'erano
        ['warfare', 'Warfare Lore'],
        ['Warfare Lore', 'Warfare Lore'],
        ['Plane of Air', 'Plane Of Air Lore'],
        ['Goblin', 'Goblin Lore'],
        ['Gelato QA', 'Gelato QA Lore'],
        ['Scuola di Prova', 'Scuola Di Prova Lore'],
        ['Sapienza del Gelato', 'Gelato Lore'],
        // L'apostrofo di «dell'»
        ['Sapienza dell\'Inferno', 'Hell Lore'],
        ['Sapienza dell’Abisso', 'Abyssal Lore'],
        ['Lore dell\'Arte', 'Art Lore'],
        ['Sapienza dell\'Uncinetto', 'Uncinetto Lore'],
        ['Fatati', 'Fey Lore'],
        ['Sapienza (Fatati)', 'Fey Lore'],
        ['Sapienza dei Fatati', 'Fey Lore'],
        ['Sapienza (Nefandi)', 'Fiend Lore'],
        // Nomi di prima del lotto 3b, scritti sulle schede salvate. «Fate» da sola è la parola inglese; detta in italiano era la Sapienza sui Fatati
        ['Sapienza (Immondi)', 'Fiend Lore'],
        ['Fate', 'Fate Lore'],
        ['Fate Lore', 'Fate Lore'],
        ['Sapienza (Fate)', 'Fey Lore'],
        ['Sapienza delle Fate', 'Fey Lore'],
        // «Caverne»: la chiave che i terreni salvano
        ['Caverne', 'Cavern Lore'],
        ['una a scelta', 'Una A Scelta Lore'],
        ['Sapienza (Mutageno)', 'Mutagen Lore'],
        ['', ''],
    ])('«%s» → «%s»', (typed, expected) => {
        expect(normalizeLoreName(typed)).toBe(expected);
    });

    it('nome salvato in un aumento: le Sapienze danno il nome inglese, il resto non cambia', () => {
        expect(['Sapienza (Guerra)', 'Sapienza Bardica', 'Tradizione Bardica', 'warfare-lore'].map(savedSkillName))
            .toEqual(['Warfare Lore', 'Bardic Lore', 'Bardic Lore', 'Warfare Lore']);
        const same = ['Arcana', 'Nature', 'Sapienza', 'Lore', 'Lore: Guerra', 'Tradizione Orale', 'plane of earth Lore', 'Guerra'];
        expect(same.map(savedSkillName)).toEqual(same);
    });

    // Le sole Sapienze che, riscritte in italiano, danno un altro nome salvato: la gemella con la stessa parola italiana,
    // e il segnaposto «una a scelta»
    const TWINS: Record<string, string> = {
        'Alchemy Lore': 'Alchemical Lore', 'Cave Lore': 'Cavern Lore', 'Dwarven Lore': 'Dwarf Lore', 'Fortune Telling Lore': 'Fortune-Telling Lore',
        'Herbology Lore': 'Herbalism Lore', 'Meteorology Lore': 'Weather Lore', 'Mountains Lore': 'Mountain Lore', 'The Void Lore': 'Void Lore',
    };
    const NOT_REVERSED = ['Any One Lore: Sapienza (una a scelta)', 'Any One Lore: una a scelta'];

    it('ogni Sapienza nota, riscritta come la mostra l\'italiano, dà lo stesso nome salvato', () => {
        const broken = getKnownLoreNames().flatMap(name => {
            const saved = normalizeLoreName(name);
            const shown = getLoreLabel(saved, 'it');
            const inner = /^Sapienza \((.*)\)$/.exec(shown)?.[1] ?? shown;
            return [shown, inner].filter(typed => normalizeLoreName(typed) !== (TWINS[saved] ?? saved)).map(typed => `${saved}: ${typed}`);
        });
        expect([...new Set(broken)].sort()).toEqual(NOT_REVERSED);
    });

    it('nessun nome inglese noto o concesso da un background viene riletto come italiano', () => {
        const granted = backgrounds.flatMap(b => [b.trainedLore, ...(b.loreOptions ?? [])]).filter((n): n is string => !!n);
        expect(granted.length).toBeGreaterThan(100);
        expect([...getKnownLoreNames(), ...granted].filter(name => englishLoreSubject(name) !== undefined)).toEqual([]);
    });

    it('il bonus di un oggetto sulla Sapienza scritta in italiano mira la stessa abilità', () => {
        expect(['Spionaggio', 'Spionaggio Lore', 'Sapienza (Spionaggio)', 'Meteorologia'].map(loreBonusSelector))
            .toEqual(['skill-espionage-lore', 'skill-espionage-lore', 'skill-espionage-lore', 'skill-weather-lore']);
    });
});

describe('sulla scheda: una riga sola', () => {
    it.each(['Spionaggio', 'Spionaggio Lore', 'Sapienza (Spionaggio)', 'Espionage Lore'])(
        'riga 12: Sapienza Aggiuntiva «%s» al 1°, poi Lama del Leone: già addestrata, casella a scelta', typed => {
            const c = takeLionBlade(build({ feats: [entry('Additional Lore', 1, [typed])] }));
            expect(rows(c, SPY)).toEqual(['Espionage Lore:expert']);
            const boxes = replacement(c);
            expect(boxes).toHaveLength(1);
            const picked = recalculateCharacter(boxes[0].select(c, 'Guerra'));
            expect(rows(picked, 'Sapienza (Guerra)')).toEqual(['Warfare Lore:trained']);
        });

    it('riga 15: la Sapienza scelta nel retaggio, come quella scritta in inglese', () => {
        const heritageId = getHeritages().find(h => h.name === 'Lorekeeper Shisk')!.id;
        const taken = (lore: string) => takeLionBlade(build({ heritageId, heritageGrantPicks: [lore] }));
        const c = taken('Spionaggio');
        expect(rows(c, SPY)).toHaveLength(1);
        expect(rows(c, SPY)).toEqual(rows(taken('Espionage Lore'), SPY));
        expect(replacement(c)).toHaveLength(1);
    });

    it('riga 17: la sostitutiva resta attiva con la Sapienza Aggiuntiva in italiano, spenta senza', () => {
        const taken = takeLionBlade(build({}));
        const index = taken.feats.findIndex(f => f.featId === feat('Lion Blade Dedication').rawId);
        const withPick = { ...taken, feats: taken.feats.map((f, i) => (i === index ? { ...f, choices: ['deception', 'Pesca'] } : f)) };
        const on = recalculateCharacter({ ...withPick, feats: [...withPick.feats, entry('Additional Lore', 2, ['Spionaggio'])] });
        expect(rows(on, 'Sapienza (Pesca)')).toEqual(['Fishing Lore:trained']);
        expect(rows(recalculateCharacter(withPick), 'Sapienza (Pesca)')).toEqual([]);
    });

    it('scheda vecchia: aumento salvato con il nome italiano sulla Sapienza scritta in inglese', () => {
        const c = build({ level: 7, feats: [entry('Additional Lore', 1, ['Espionage Lore'])], skillIncreases: { 7: 'Spionaggio Lore' } });
        expect(rows(c, SPY)).toHaveLength(1);
    });

    it('scheda vecchia: due aumenti salvati, uno in italiano e uno in inglese, sulla stessa riga', () => {
        const c = build({ level: 5, skillIncreases: { 3: 'Spionaggio Lore', 5: 'Espionage Lore' } });
        expect(rows(c, SPY)).toEqual(['Espionage Lore:expert']);
    });

    it('scheda vecchia: aumento aggiuntivo (Custom) con il nome italiano', () => {
        const c = build({ level: 5, skillIncreases: { 5: 'Espionage Lore' }, extraSkillIncreases: { 3: 1 }, extraSkillIncreaseChoices: { 3: ['Spionaggio Lore'] } });
        expect(rows(c, SPY)).toEqual(['Espionage Lore:expert']);
    });

    // Il nome salvato è inglese anche quando è stato scritto in italiano: piano e stampa devono ritradurlo
    const increased = () => build({ level: 5, skillIncreases: { 5: 'Espionage Lore' }, extraSkillIncreases: { 3: 1 }, extraSkillIncreaseChoices: { 3: ['Espionage Lore'] } });

    // Una scheda vecchia tiene il nome italiano nell'aumento: piano e stampa lo leggono come la riga
    const oldSheet = () => ({ ...increased(), skillIncreases: { 5: 'Spionaggio Lore' }, extraSkillIncreaseChoices: { 3: ['Spionaggio Lore'] } });
    const planRows = (character: Character, language: 'it' | 'en') => {
        const sections = buildLevelSections({
            character, t: (key: string) => key, language, getName: (x: { name: string }) => x.name, choiceSummary: () => '',
            ancestryName: '', className: '', secondaryClassName: null, backgroundName: '', heritageName: '', selectedAncestry: undefined,
            selectedBackground: undefined, selectedClass: undefined, onOpenSelection: () => {}, openChoiceModal: () => {},
        });
        return (id: string) => sections.flatMap(s => s.choices).find(c => c.id === id)?.value;
    };
    const SHOWN = [['it', SPY], ['en', 'Espionage Lore']] as const;

    it.each(SHOWN)('piano dei livelli (%s): aumento e aumento aggiuntivo col nome nella lingua', (language, expected) => {
        for (const sheet of [increased(), oldSheet()]) {
            const value = planRows(sheet, language);
            expect([value('skillIncrease5'), value('extraSkillIncrease3-0')]).toEqual([expected, expected]);
        }
    });

    it.each(SHOWN)('piano dei livelli (%s): la riga delle abilità da Intelligenza', (language, expected) => {
        const abilityBoosts = { ...createEmptyCharacter().abilityBoosts, levelUp: { 5: ['int'] } } as Character['abilityBoosts'];
        for (const saved of ['Espionage Lore', 'Spionaggio Lore']) {
            const c = build({ level: 5, abilityBoosts, intBonusSkills: { 5: [saved] } });
            expect(planRows(c, language)('intBonusSkills5')).toBe(expected);
        }
    });

    it.each(SHOWN)('stampa (%s): l\'aumento col nome nella lingua', (language, expected) => {
        for (const sheet of [increased(), oldSheet()]) {
            expect(getFeatsByLevel(sheet, language).find(r => r.level === 5)!.skillIncrease).toBe(expected);
        }
    });

    it('la Sapienza scelta a un livello più alto col nome italiano non si può riprendere più in basso', () => {
        // (il 10° con un aumento di Intelligenza: una scelta che nessun aumento paga è dormiente e non occupa l'abilità, R3 della #824)
        const abilityBoosts = { ...createEmptyCharacter().abilityBoosts, levelUp: { 10: ['int', 'str', 'dex', 'con'] } } as Character['abilityBoosts'];
        const c = build({ level: 5, abilityBoosts, intBonusSkills: { 10: ['Spionaggio Lore'] } });
        expect(getIntBonusUnavailableSkills(c, 5).has('espionage lore')).toBe(true);
    });

    it('abilità in più dall\'Intelligenza salvata in italiano', () => {
        const abilityBoosts = { ...createEmptyCharacter().abilityBoosts, levelUp: { 5: ['int'] } } as Character['abilityBoosts'];
        const c = build({ level: 5, abilityBoosts, intBonusSkills: { 5: ['Spionaggio Lore'] } });
        expect(rows(c, SPY)).toEqual(['Espionage Lore:trained']);
    });
});
