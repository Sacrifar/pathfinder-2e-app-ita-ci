import { describe, expect, it } from 'vitest';
import { MANUAL_ROLL_TEXT, localizedRollLabel, manualRollLabel, nameLabelParts, renderRollLabel, rollLabel, withoutSkillParts } from './rollLabel';
import { en as enDict } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { localizeMonsterForDisplay } from './summonLocalization';
import type { GMMonster } from '../data/gmMonsters';

describe('MANUAL_ROLL_TEXT (copia dei testi fuori dal chunk di avvio)', () => {
    it('coincide con ui.manualRoll dei due dizionari', () => {
        expect(MANUAL_ROLL_TEXT.en).toBe(enDict['ui.manualRoll']);
        expect(MANUAL_ROLL_TEXT.it).toBe(itDict['ui.manualRoll']);
    });
});

describe('etichetta del tiro con il nome italiano di un Colpo', () => {
    it('{en, it} se il nome italiano esiste e differisce, altrimenti testo letterale', () => {
        expect(nameLabelParts('Fangs', 'Zanne', 'Zanne')).toEqual([{ en: 'Fangs', it: 'Zanne' }]);
        expect(nameLabelParts('Dagger', 'Dagger', 'Dagger')).toEqual([{ s: 'Dagger' }]);
        expect(nameLabelParts('Fangs', undefined, 'Fangs')).toEqual([{ s: 'Fangs' }]);
        expect(nameLabelParts(undefined, undefined, 'Attacco')).toEqual([{ s: 'Attacco' }]);
    });

    it('da attack.nameIt di una creatura evocata: ogni lettore vede la propria lingua', () => {
        const monster = { name: 'Wolf', attacks: [{ name: 'Jaws', bonus: 7, damage: '1d8 piercing' }], actions: [] } as unknown as GMMonster;
        const attack = localizeMonsterForDisplay(monster, 'it').attacks[0];
        const parts = nameLabelParts(attack.name, attack.nameIt, attack.nameIt ?? attack.name);
        expect(parts).toEqual([{ en: 'Jaws', it: attack.nameIt }]);
        expect(renderRollLabel(parts, tr('en'), 'en')).toBe('Jaws');
        expect(renderRollLabel(parts, tr('it'), 'it')).toBe(attack.nameIt);
        expect(attack.nameIt).not.toBe('Jaws');
    });
});

describe('B486: titolo del tiro rapido (d4 del danno extra di una creatura evocata)', () => {
    const real = (dict: Record<string, string>) => (key: string) => dict[key] ?? key;

    it('in italiano il titolo non è «Manual Roll d4» e le parti restano localizzabili', () => {
        const { label, labelParts } = manualRollLabel(4, real(itDict), 'it');
        expect(label).toBe('Tiro manuale d4');
        expect(label).not.toContain('Manual');
        // il registro di sessione di un lettore inglese rende le stesse parti in inglese
        expect(renderRollLabel(labelParts, real(enDict), 'en')).toBe('Manual Roll d4');
    });

    it('B486: la parte inviata in sessione e\' testo {en, it}, mai la chiave grezza: leggibile anche da un client che non conosce la chiave', () => {
        const { labelParts } = manualRollLabel(4, real(itDict), 'it');
        expect(labelParts).toEqual([{ en: 'Manual Roll', it: 'Tiro manuale' }, { s: ' d4' }]);
        expect(labelParts.some(p => 'k' in p)).toBe(false);
        // client vecchio: nessuna chiave nel dizionario (t restituisce la chiave), il titolo si legge comunque in ogni lingua
        const noKeys = (key: string) => key;
        expect(renderRollLabel(labelParts, noKeys, 'en')).toBe('Manual Roll d4');
        expect(renderRollLabel(labelParts, noKeys, 'it')).toBe('Tiro manuale d4');
        // client nuovo: il titolo segue la lingua corrente di chi guarda
        expect(localizedRollLabel({ label: 'Tiro manuale d4', labelParts }, real(enDict), 'en')).toBe('Manual Roll d4');
        expect(localizedRollLabel({ label: 'Manual Roll d4', labelParts }, real(itDict), 'it')).toBe('Tiro manuale d4');
    });

    it('in inglese resta «Manual Roll d4»', () => {
        expect(manualRollLabel(4, real(enDict), 'en').label).toBe('Manual Roll d4');
        expect(manualRollLabel(20, real(itDict), 'it').label).toBe('Tiro manuale d20');
    });
});

const dict: Record<string, Record<string, string>> = {
    en: { 'dice.initiative': 'Initiative', 'dice.saveRoll': 'Save Roll', 'stats.fortitude': 'Fortitude', 'gm.manualDice': 'physical dice' },
    it: { 'dice.initiative': 'Iniziativa', 'dice.saveRoll': 'Tiro salvezza', 'stats.fortitude': 'Tempra', 'gm.manualDice': 'dadi fisici' },
};
const tr = (lang: string) => (key: string) => dict[lang][key] ?? key;

describe('roll labels in the viewer language', () => {
    const parts = [{ k: 'dice.initiative' }, { s: ' (' }, { skill: 'perception' }, { s: ') (' }, { k: 'gm.manualDice' }, { s: ')' }];
    it('the same published parts read in the language of whoever looks', () => {
        expect(renderRollLabel(parts, tr('it'), 'it')).toBe('Iniziativa (Percezione) (dadi fisici)');
        expect(renderRollLabel(parts, tr('en'), 'en')).toBe('Initiative (Perception) (physical dice)');
    });
    it('a roll published by an Italian player shows in English for an English GM', () => {
        const published = rollLabel([{ k: 'dice.saveRoll' }, { s: ': ' }, { k: 'stats.fortitude' }], tr('it'), 'it');
        expect(published.label).toBe('Tiro salvezza: Tempra');
        const roll = JSON.parse(JSON.stringify(published)) as typeof published;
        expect(localizedRollLabel(roll, tr('en'), 'en')).toBe('Save Roll: Fortitude');
        expect(localizedRollLabel(roll, tr('it'), 'it')).toBe('Tiro salvezza: Tempra');
    });
    it('bilingual parts (skill names) and literal text', () => {
        const parts2 = [{ en: 'Athletics', it: 'Atletica' }, { s: ' ' }, { k: 'dice.initiative' }, { s: ' +1 (item)' }];
        expect(renderRollLabel(parts2, tr('it'), 'it')).toBe('Atletica Iniziativa +1 (item)');
        expect(renderRollLabel(parts2, tr('en'), 'en')).toBe('Athletics Initiative +1 (item)');
    });
    it('old rolls without parts (or with malformed ones) keep their stored text', () => {
        expect(localizedRollLabel({ label: 'Tempra · Iniziativa' }, tr('en'), 'en')).toBe('Tempra · Iniziativa');
        expect(localizedRollLabel({ label: 'old', labelParts: [] }, tr('en'), 'en')).toBe('old');
        expect(localizedRollLabel({ label: 'old', labelParts: [{ x: 1 }] }, tr('en'), 'en')).toBe('old');
        expect(localizedRollLabel({ label: 'old', labelParts: 'nope' }, tr('en'), 'en')).toBe('old');
    });
});

describe('weapon, spell and monster labels (proper names from name/nameIt, fixed words by key)', () => {
    const d: Record<string, Record<string, string>> = {
        en: { 'weapons.attack': 'Attack', 'weapons.damageRoll': 'Damage Roll', 'gm.rollAttack': 'Attack roll' },
        it: { 'weapons.attack': 'Attacco', 'weapons.damageRoll': 'Tiro del danno', 'gm.rollAttack': 'Tiro per colpire' },
    };
    const t = (lang: string) => (key: string) => d[lang][key] ?? key;
    const attack = [{ k: 'weapons.attack' }, { s: ': ' }, { en: 'Longsword', it: 'Spada lunga' }, { s: ' (2)' }, { s: '' }];
    const crit = [{ k: 'weapons.damageRoll' }, { s: ': ' }, { en: 'Longsword', it: 'Spada lunga' }, { en: ' (Critical)', it: ' (Critico)' }, { s: '' }];
    it('an Italian player\'s weapon attack reads in English for an English GM, and the other way round', () => {
        expect(renderRollLabel(attack, t('en'), 'en')).toBe('Attack: Longsword (2)');
        expect(renderRollLabel(attack, t('it'), 'it')).toBe('Attacco: Spada lunga (2)');
        expect(renderRollLabel(crit, t('it'), 'it')).toBe('Tiro del danno: Spada lunga (Critico)');
        expect(renderRollLabel(crit, t('en'), 'en')).toBe('Damage Roll: Longsword (Critical)');
    });
    it('a monster stat-block roll keeps "Name: label" with the label translated', () => {
        const parts = [{ en: 'Wolf', it: 'Lupo' }, { s: ': ' }, { s: 'Jaws - ' }, { k: 'gm.rollAttack' }];
        expect(renderRollLabel(parts, t('en'), 'en')).toBe('Wolf: Jaws - Attack roll');
        expect(renderRollLabel(parts, t('it'), 'it')).toBe('Lupo: Jaws - Tiro per colpire');
    });
    it('a roll survives the Firestore round trip and keeps the empty suffix part valid', () => {
        const roll = JSON.parse(JSON.stringify({ label: 'Attack: Longsword (2)', labelParts: attack })) as { label: string; labelParts: unknown };
        expect(localizedRollLabel(roll, t('it'), 'it')).toBe('Attacco: Spada lunga (2)');
    });
});

describe('players never see the initiative skill (only the GM does)', () => {
    const player = [{ k: 'dice.initiative' }, { s: ' (' }, { skill: 'stealth' }, { s: ') (' }, { k: 'gm.manualDice' }, { s: ')' }];
    const group = [{ s: 'Lupo ×3: ' }, { k: 'dice.initiative' }, { s: ' · ' }, { skill: 'stealth' }, { s: ' (d20 #1)' }];
    it('GM view keeps the skill, player view drops it with its brackets or dot', () => {
        const roll = { label: 'x', labelParts: group };
        expect(localizedRollLabel(roll, tr('it'), 'it')).toBe('Lupo ×3: Iniziativa · Furtività (d20 #1)');
        expect(localizedRollLabel(roll, tr('it'), 'it', { hideSkill: true })).toBe('Lupo ×3: Iniziativa (d20 #1)');
        expect(localizedRollLabel({ label: 'x', labelParts: player }, tr('en'), 'en')).toBe('Initiative (Stealth) (physical dice)');
        expect(localizedRollLabel({ label: 'x', labelParts: player }, tr('en'), 'en', { hideSkill: true })).toBe('Initiative (physical dice)');
        expect(withoutSkillParts([{ k: 'dice.initiative' }, { s: ' (' }, { skill: 'perception' }, { s: ')' }])).toEqual([{ k: 'dice.initiative' }]);
    });
    it('rolls with no parts: the stored text loses the skill the roll carries, in both languages', () => {
        expect(localizedRollLabel({ label: 'Initiative (Perception)', initiativeSkill: 'perception' }, tr('en'), 'en', { hideSkill: true })).toBe('Initiative');
        expect(localizedRollLabel({ label: 'Iniziativa (Furtività) (dadi fisici)', initiativeSkill: 'stealth' }, tr('it'), 'it', { hideSkill: true })).toBe('Iniziativa (dadi fisici)');
        expect(localizedRollLabel({ label: 'Initiative (Perception)', initiativeSkill: 'perception' }, tr('en'), 'en')).toBe('Initiative (Perception)');
    });
});
