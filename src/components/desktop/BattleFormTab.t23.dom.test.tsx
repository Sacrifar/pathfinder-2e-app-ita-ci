// @vitest-environment happy-dom
/**
 * T23 (lotto 2N): in italiano i nomi dei Colpi delle forme e i tipi di resistenze, debolezze e immunita' non restano in inglese
 * ne' escono come slug Foundry («cold-iron», «critical-hits»). Gli id interni e la forma salvata non cambiano. Pragma valido solo per questo file.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { it as itStrings } from '../../i18n/it';
import { en as enStrings } from '../../i18n/en';
import { loadContentTranslations } from '../../data/i18n';
import creaturesIt from '../../data/i18n/creatures-summon.json';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getBattleFormAtRank, getBattleForms, type BattleFormDef } from '../../data/battleForms';
import { activateBattleForm } from '../../utils/battleFormState';
import { getBattleFormStrikeName, getBattleFormTypeLabel } from '../../utils/battleFormTab';
import { BattleFormTab } from './BattleFormTab';

vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (k: string) => itStrings[k] ?? k, language: 'it' }) }));
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice: vi.fn() }) }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const tIt = (k: string) => itStrings[k] ?? k;
const tEn = (k: string) => enStrings[k] ?? k;

/** [chiave nei dati della forma, etichetta Foundry, nome italiano] */
const STRIKES: Array<[string, string | undefined, string]> = [
    // Approvati dall'utente (2N)
    ['boot', undefined, 'Stivale'],
    ['hurled debris', undefined, 'Detriti Scagliati'],
    ['longsword', 'PF2E.BattleForm.Attack.FlamingSword', 'Spada Fiammeggiante'],
    ['metal-shard', undefined, 'Scheggia di Metallo'],
    ['sacred-armament', undefined, 'Armamento Sacro'],
    ['sunbeam', undefined, 'Raggio di Sole'],
    ['water-spout', undefined, 'Getto d\'Acqua'],
    ['piercing-hymn', 'PF2E.BattleForm.Attack.PiercingHymn', 'Inno Penetrante'],
    ['piercing-hymn', undefined, 'Inno Penetrante'],
    // Rese gia' nell'app (creatures-summon.json, spells.it.json, equipment.it.json)
    ['aqueous-fist', undefined, 'Pugno Acquoso'],
    ['beard', undefined, 'Barba'],
    ['bone-shard', undefined, 'Scheggia d\'Osso'],
    ['fire-mote', undefined, 'Granello di Fuoco'],
    ['glaive', 'PF2E.Weapon.Base.glaive', 'Falcione'],
    ['lightning-lash', undefined, 'Frusta di Fulmini'],
    ['moonbeam', undefined, 'Raggio Lunare'],
    ['rock', undefined, 'Roccia'],
    ['seed', undefined, 'Seme'],
    // La spada d'arme vera (Erinni) non e' la Spada Fiammeggiante
    ['longsword', 'PF2E.Weapon.Base.longsword', 'Spada d\'Arme'],
];

/** Ogni forma con ogni opzione di ogni scelta, al rango massimo: i tipi che la scheda puo' mostrare */
function allShownTypes(): string[] {
    const out = new Set<string>();
    for (const def of getBattleForms() as BattleFormDef[]) {
        const picks: Array<Record<string, string>> = [{}];
        for (const choice of def.choices) {
            const next = picks.flatMap(p => choice.options.map(o => ({ ...p, [choice.flag]: o.key })));
            picks.splice(0, picks.length, ...next);
        }
        for (const pick of picks) {
            const form = getBattleFormAtRank(def, 10, pick);
            for (const r of form.resistances) { out.add(r.type); r.exceptions?.forEach(e => out.add(e)); }
            for (const w of form.weaknesses) out.add(w.type);
            for (const i of form.immunities) out.add(i.type);
        }
    }
    return [...out].sort();
}

let container: HTMLDivElement;
let root: Root;

const inForm = (name: string, rank: number, choices: Record<string, string> = {}): Character => {
    const wizard = {
        ...createEmptyCharacter(), level: 19,
        abilityScores: { str: 18, dex: 10, con: 10, int: 18, wis: 10, cha: 10 },
        hitPoints: { current: 100, max: 100, temporary: 0 },
    } as Character;
    return activateBattleForm(wizard, { formId: getBattleForms().find(f => f.name === name)!.id, rank, choices });
};

const show = async (character: Character) => act(async () => { root.render(<BattleFormTab character={character} onCharacterUpdate={() => undefined} />); });
const stat = (name: string) => container.querySelector(`[data-stat="${name}"] .battle-form-stat-text`)?.textContent ?? '';
const strikeName = (slug: string) => container.querySelector(`[data-strike="${slug}"] .battle-form-row-name`)?.textContent;

beforeAll(async () => { await loadContentTranslations(); }, 120_000);
beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
});

describe('T23: nomi dei Colpi', () => {
    it.each(STRIKES)('%s (%s) → %s', (slug, label, expected) => {
        expect(getBattleFormStrikeName(slug, 'it', label)).toBe(expected);
    });

    it('in inglese i nomi non cambiano', () => {
        expect(getBattleFormStrikeName('hurled debris', 'en')).toBe('Hurled Debris');
        expect(getBattleFormStrikeName('longsword', 'en', 'PF2E.BattleForm.Attack.FlamingSword')).toBe('Flaming Sword');
    });

    it('i nomi gia\' usati dalle creature evocate restano uguali in tutte e due le tabelle', () => {
        const creatures = (creaturesIt as { strikes: Record<string, string> }).strikes;
        for (const name of ['Aqueous Fist', 'Beard', 'Bone Shard', 'Fire Mote', 'Lightning Lash', 'Rock', 'Seed']) {
            expect(getBattleFormStrikeName(name.toLowerCase().replace(/ /g, '-'), 'it'), name).toBe(creatures[name]);
        }
    });
});

describe('T23: tipi di resistenze, debolezze, immunita\'', () => {
    it('nessun tipo mostrato da una forma resta uno slug o una parola inglese', () => {
        const types = allShownTypes();
        expect(types).toEqual(expect.arrayContaining(['cold-iron', 'critical-hits', 'visual', 'axe-vulnerability', 'water', 'immobilized', 'all-damage', 'ghost-touch']));
        const raw = types.filter(type => {
            const label = getBattleFormTypeLabel(type, 'it', tIt);
            return label === type || /[a-z]-[a-z]|damage\.|battleForm\.|gmCheat\./.test(label);
        });
        expect(raw).toEqual([]);
        const rawEn = types.filter(type => /[a-z]-[a-z]{4,}|damage\.|battleForm\.|gmCheat\./.test(getBattleFormTypeLabel(type, 'en', tEn).replace('Non-magical', '')));
        expect(rawEn).toEqual([]);
    });

    it('Melma: immunita\' ai colpi critici e visiva in italiano', async () => {
        await show(inForm('Ooze Form', 7, { 'ooze-form': 'black-pudding' }));
        expect(stat('immunities')).toContain('Colpi critici');
        expect(stat('immunities')).toContain('Visivo');
        expect(stat('immunities')).not.toMatch(/critical|visual/i);
    });

    it('Babau: debolezza al ferro freddo', async () => {
        await show(inForm('Demon Form (Babau)', 6));
        expect(stat('weaknesses')).toContain('Ferro freddo');
        expect(stat('weaknesses')).not.toMatch(/cold-iron/i);
    });

    it('Forma Angelica: il Colpo del coro si legge «Inno Penetrante», la forma salvata tiene i suoi id', async () => {
        const character = inForm('Angel Form', 7, { 'angel-form': 'choral' });
        await show(character);
        expect(strikeName('piercing-hymn')).toBe('Inno Penetrante');
        expect(JSON.stringify(character.battleForm)).not.toContain('Inno');
    });
});
