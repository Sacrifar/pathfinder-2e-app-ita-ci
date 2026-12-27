/**
 * Carte finte per i predicati dell'audit «compagni» (compagniCarteLib.ts): una regola si riconosce dal VALORE atteso. Una carta che ha solo il nome
 * (un'intestazione, un cartellino, un numero in un altro posto) non deve far sparire la riga del difetto.
 */
import { describe, expect, it } from 'vitest';
import {
    cardStat, classCompanionShown, companionSenses, companionSkill, companionSpeed, companionSupport, eidolonArmorClass, eidolonSkill,
    familiarCurrentHp, familiarScent, familiarSenses, familiarSkill, familiarSkilled, statesOtherSkills,
} from './compagniCarteLib';
import { expectedEidolonSkill } from './compagniEidolonLib';
import { master } from './compagniLib';
import type { Buff, Character } from '../types/character';
import { readSheet } from '../utils/__reference__/readSheet';

interface Case { rule: string; check: (card: string) => boolean; without: string[]; with: string[] }

const CASES: Case[] = [
    {
        rule: 'famiglio: visione crepuscolare tra i sensi',
        check: card => familiarSenses(card),
        without: ['Pip Familiar A familiar can gain low-light vision Speed 25 ft', 'Pip Familiar Senses Speed 25 ft'],
        with: ['Pip Familiar Senses: low-light vision Speed 25 ft', 'Pip Familiare Sensi: visione crepuscolare, olfatto'],
    },
    {
        rule: 'famiglio: Acrobazia con il suo modificatore',
        check: card => familiarSkill(card, 'Acrobatics', 11),
        without: ['Pip Familiar Acrobatics Stealth: 11 Speed 25 ft', 'Pip Familiar Acrobatics: 7', 'Pip Familiar Acrobatics: 110'],
        with: ['Pip Familiar Acrobatics: 11 Speed 25 ft', 'Pip Familiar Acrobatics +11'],
    },
    {
        rule: 'famiglio: le altre abilita\' con il livello del padrone',
        check: card => statesOtherSkills(card, 7),
        without: [
            'Pip Familiar Skills Acrobatics +10 Stealth +10 Speed 25 ft', 'Pip Familiar Other skills: see the rules Speed 25 ft',
            'Pip Familiar Other skills +10 Speed 25 ft', 'Pip Familiar Will: +7 Skills Speed 25 ft', 'Pip Familiare Altre abilità Velocità 7,5 m',
        ],
        with: ['Pip Familiar Other skills +7 Speed 25 ft', 'Pip Familiar Other skills: your level (+7) Speed 25 ft', 'Pip Familiare Altre abilità: +7 Velocità 7,5 m', 'Pip Familiar Other skills: 7'],
    },
    {
        rule: 'famiglio: PF correnti sul massimo, con un comando per cambiarli',
        check: card => familiarCurrentHp(card, 35),
        without: ['<div>HP: 35</div><button>Info</button>', '<div>HP: 30 / 35</div>', '<div>HP</div><input value="35">'],
        with: ['<div>HP: <input value="30"> / 35</div>', '<div>HP: 30 / 35</div><button>-1</button>'],
    },
    {
        rule: 'famiglio: Olfatto tra i sensi con la portata',
        check: card => familiarScent(card),
        without: ['Pip Familiar Familiar Abilities Scent Speed 25 ft', 'Pip Familiar Senses: low-light vision Familiar Abilities Scent'],
        with: ['Pip Familiar Senses: low-light vision, scent (imprecise) 30 ft Speed 25 ft', 'Pip Familiare Sensi: olfatto (impreciso) 9 m'],
    },
    {
        rule: 'famiglio: Abile dà un\'abilità col modificatore',
        check: card => familiarSkilled(card, 11),
        without: ['Pip Familiar Familiar Abilities Skilled Perception: 11 Stealth: 11', 'Pip Familiar Skilled Athletics', 'Pip Familiar Athletics: 7'],
        with: ['Pip Familiar Athletics: 11', 'Pip Familiar Arcana +11'],
    },
    {
        rule: 'compagno: Olfatto con la portata',
        check: card => companionSenses(card),
        without: ['Zanna Animal Companion Scent', 'Zanna Animal Companion Abilities Keen scent'],
        with: ['Zanna Animal Companion Scent (imprecise, 30 ft)'],
    },
    {
        rule: 'compagno: il Beneficio di Supporto del lupo con il suo effetto',
        check: card => companionSupport(card),
        without: ['Zanna Abilities Support Benefit Low-Light Vision Speed: 5 ft'],
        with: [
            'Zanna Support Benefit: Tearing Tendons [1] Your wolf tears tendons: –5-foot status penalty to its Speeds',
            'Zanna Support Benefit: Tearing Tendons –5 feet status penalty to Speeds', 'Zanna Support Benefit: Tearing Tendons -5 feet to Speeds',
        ],
    },
    {
        rule: 'compagno: Atletica con il modificatore atteso',
        check: card => companionSkill(card, 'Athletics', 8),
        without: ['Zanna Skills: Athletics', 'Zanna Skills: Athletics +5 (trained)', 'Zanna Skills: Athletics +81'],
        with: ['Zanna Skills: Athletics +8 (trained)'],
    },
    {
        rule: 'compagno: la Velocità del lupo accanto a «Speed»',
        check: card => companionSpeed(card, 40),
        without: ['Zanna Support Benefit within 40 ft Speed: 25 ft', 'Zanna Speed: 140 ft'],
        with: ['Zanna Speed: 40 ft'],
    },
    {
        rule: 'compagno di classe: nella scheda Compagni con il suo Colpo',
        check: card => classCompanionShown(card, 9),
        without: ['Pets & Companions Your Wolf is in the Ranger window', 'Pets & Companions Jaws', 'Pets & Companions Jaws [1] +6 • 1d8+2'],
        with: ['Pets & Companions Zanna Attacks Jaws [1] +9 • 2d8+3'],
    },
    {
        rule: 'eidolon: un\'abilità condivisa col modificatore atteso',
        check: card => eidolonSkill(card, 'Diplomacy', 6),
        without: ['Auriel Trained skills: Diplomacy, Religion', 'Auriel Diplomacy +9', 'Auriel Religion +6'],
        with: ['Auriel Skills: Diplomacy +6 (trained)'],
    },
    {
        rule: 'eidolon: la CA accanto a «AC»',
        check: card => eidolonArmorClass(card, 18),
        without: ['Auriel Level 18 HP 40 / 40 AC 15', 'Auriel AC 180'],
        with: ['Auriel Level 4 HP 40 / 40 AC 18', 'Auriel AC: 18'],
    },
    {
        rule: 'evocazione: il numero accanto alla sua etichetta',
        check: card => cardStat(card, 'AC', 15),
        without: ['Wolf Level 1 Rounds left: 15 AC 12', 'Wolf HP 15', 'Wolf AC 150'],
        with: ['Wolf AC 15 HP 24', 'Wolf AC: 15'],
    },
];

describe('predicati delle carte dei compagni', () => {
    // L'eidolon condivide le COMPETENZE: un bonus d'oggetto del PG alza l'abilita' dell'evocatore, non quella che la carta dell'eidolon deve dare
    it('eidolon: la Diplomazia attesa viene dalla sola competenza, un +1 d\'oggetto del PG non la sposta', () => {
        const owner = master('summoner', 7);
        const item: Buff = { id: 'audit-item', name: 'Audit item', bonus: 1, type: 'item', selector: 'skill-diplomacy' };
        const withItem: Character = { ...owner, buffs: [...(owner.buffs ?? []), item] };
        expect(readSheet(withItem).skills.diplomacy, 'il bonus deve contare sulla scheda del PG').toBe(readSheet(owner).skills.diplomacy + 1);
        // 7°: Diplomazia da maestro (6 + 7) + Carisma 2 dell'eidolon angelo: la carta giusta fa sparire la riga
        const value = expectedEidolonSkill(withItem, 'Diplomacy', 2);
        expect(eidolonSkill('Auriel Skills: Diplomacy +15 (master)', 'Diplomacy', value), `atteso ${value}`).toBe(true);
    });

    it.each(CASES)('$rule', ({ check, without, with: complete }) => {
        for (const card of without) expect(check(card), `solo il nome: ${card}`).toBe(false);
        for (const card of complete) expect(check(card), `con il valore: ${card}`).toBe(true);
    });
});
