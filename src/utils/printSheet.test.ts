import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { loadContentTranslations } from '../data/i18n';
import type { Character } from '../types';
import { getArmor, getShields } from '../data/pf2e-loader';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { calculateSkills } from './sheetStats';
import { buildPrintPage1, getSheetContext, localizedName } from './printSheet';

const FIXTURES = path.resolve(__dirname, '../../scripts/qa/fixtures');
function loadFixture(file: string): Character {
    const raw = JSON.parse(fs.readFileSync(path.join(FIXTURES, file), 'utf8'));
    return prepareStoredCharacter(Array.isArray(raw) ? raw[0] : raw);
}

describe('buildPrintPage1 (stampa, pagina 1)', () => {
    let cleric: Character;
    beforeAll(async () => {
        await loadContentTranslations();
        cleric = loadFixture('G-chierico-L5.json');
    });

    it('Chierico L5: CA 17, Tempra +9, Riflessi +7, Volonta +10, Percezione +10 (valori della scheda viva)', () => {
        const p = buildPrintPage1(cleric, 'en');
        expect(p.ac.total).toBe(17);
        expect(p.saves.map(s => [s.key, s.total])).toEqual([['fortitude', 9], ['reflex', 7], ['will', 10]]);
        expect(p.perception.total).toBe(10);
        expect(p.header.name).toBe('Chierico Protezione QA');
        expect(p.header.level).toBe(5);
    });

    it('scomposizione a mano: competenza e caratteristica del Chierico (senza armatura, senza condizioni)', () => {
        const p = buildPrintPage1(cleric, 'en');
        // competenza a mano: livello 5 + addestrato 2 = 7 (CA), esperto 4 = 9 (Tempra e Volonta), Percezione esperto 9
        expect(p.ac).toMatchObject({ ability: 0, proficiency: 7, condition: 0, other: 0 });
        expect(p.saves.find(s => s.key === 'fortitude')).toMatchObject({ ability: 0, proficiency: 9, condition: 0, other: 0 });
        expect(p.saves.find(s => s.key === 'will')).toMatchObject({ ability: 1, proficiency: 9, condition: 0, other: 0 });
        expect(p.perception).toMatchObject({ ability: 1, proficiency: 9, condition: 0, other: 0 });
        expect(p.ac.proficiency).toBe(7);
        expect(p.saves.find(s => s.key === 'fortitude')!.proficiency).toBe(9);
        expect(p.saves.find(s => s.key === 'reflex')!.proficiency).toBe(7);
        expect(p.perception.proficiency).toBe(9);
    });

    it('CA con cotta di maglia, scudo alzato e Spaventato 1 (a mano): Des limitata dal massimale, "Altro" = armatura + scudo, "Cond" = -1', () => {
        const chain = getArmor().find(a => a.name === 'Chain Mail')!;
        const shield = getShields().find(s => s.name === 'Steel Shield')!;
        expect(chain.acBonus).toBe(4);
        expect(shield.acBonus).toBe(2);
        // come fa il comando «Indossa» della scheda: massimale di Des e bonus dell'armatura vanno in `armorClass`
        const dressed = {
            ...cleric,
            abilityScores: { ...cleric.abilityScores, dex: 16 }, // Des +3, ma la cotta di maglia limita a +1
            armorClass: { ...cleric.armorClass, acBonus: chain.acBonus, dexCap: chain.dexCap },
            equippedArmor: chain.id,
            equipment: [{ id: chain.id, instanceId: 'arm-1', name: chain.name, worn: true, quantity: 1, bulk: chain.bulk, invested: false }],
            equippedShield: shield.id,
            shieldState: { raised: true, currentHp: 20 },
            conditions: [{ id: 'frightened', value: 1 }],
        } as unknown as Character;
        const p = buildPrintPage1(dressed, 'en');
        expect(p.ac.ability).toBe(chain.dexCap);
        expect(p.ac.proficiency).toBe(7);
        expect(p.ac.condition).toBe(-1);
        expect(p.ac.other).toBe(chain.acBonus + shield.acBonus);
        // 10 + Des(1) + competenza(7) + armatura(4) + scudo(2) - Spaventato(1)
        expect(p.ac.total).toBe(23);
        expect(p.ac.armorName).toBe('Chain Mail');
        expect(p.ac.shield?.name).toBe('Steel Shield');
        // Riflessi: Des +3 (non limitata dall'armatura per i tiri salvezza) + competenza 7 - Spaventato 1
        const reflex = p.saves.find(s => s.key === 'reflex')!;
        expect(reflex).toMatchObject({ ability: 3, proficiency: 7, condition: -1, other: 0, total: 9 });
    });

    it('Maldestro 2 (penalita\' di stato solo per le prove basate sulla Des): CA e Riflessi -2, Tempra e Volonta 0', () => {
        const clumsy = buildPrintPage1({ ...cleric, conditions: [{ id: 'clumsy', value: 2 }] } as Character, 'en');
        expect(clumsy.ac.condition).toBe(-2);
        expect(clumsy.ac.total).toBe(17 - 2);
        expect(clumsy.saves.find(s => s.key === 'reflex')!.condition).toBe(-2);
        expect(clumsy.saves.find(s => s.key === 'fortitude')!.condition).toBe(0);
        expect(clumsy.saves.find(s => s.key === 'will')!.condition).toBe(0);
        expect(clumsy.perception.condition).toBe(0);
        expect(clumsy.ac.other).toBe(0);
    });

    it('Strike del Chierico: Pugno +7 per 1d4 contundente (1d4 bludgeoning in inglese)', () => {
        const itPage = buildPrintPage1(cleric, 'it');
        const fist = itPage.strikes.melee.find(r => r.name === 'Pugno')!;
        expect(fist.attackBonus).toBe(7);
        expect(fist.damage).toBe('1d4 contundente');
        const enPage = buildPrintPage1(cleric, 'en');
        const enFist = enPage.strikes.melee.find(r => r.name === 'Fist')!;
        expect(enFist.attackBonus).toBe(7);
        expect(enFist.damage).toBe('1d4 bludgeoning');
        expect(enPage.strikes.ranged).toEqual([]);
    });

    it('ogni abilita della scheda c\'e\' nella stampa con lo stesso totale, rango e nome localizzato', () => {
        const { conditionPenalties, armorPenaltyInfo } = getSheetContext(cleric);
        const app = calculateSkills(cleric, conditionPenalties, armorPenaltyInfo);
        for (const language of ['en', 'it'] as const) {
            const rows = buildPrintPage1(cleric, language).skills;
            expect(rows.length).toBe(app.length);
            for (const s of app) {
                const row = rows.find(r => r.key === s.id)!;
                expect(row, s.id).toBeDefined();
                expect(row.total).toBe(s.modifier);
                expect(row.rank).toBe(s.proficiency);
                expect(row.name).toBe(localizedName(s, language));
            }
        }
        // a mano: Religione addestrata (livello 5 + 2) + Saggezza
        const wisMod = Math.floor((cleric.abilityScores.wis - 10) / 2);
        const religion = buildPrintPage1(cleric, 'en').skills.find(r => r.key === 'religion')!;
        expect(religion.rank).toBe('trained');
        expect(religion.total).toBe(7 + wisMod + religion.item + religion.armor);
        // in italiano i nomi sono tradotti (Acrobazia, Atletica...), non quelli inglesi
        const itNames = buildPrintPage1(cleric, 'it').skills.map(r => r.name);
        expect(itNames).toContain('Acrobazia');
        expect(itNames).not.toContain('Acrobatics');
    });

    it('le sapienze (Lore) stanno in fondo all\'elenco', () => {
        const rows = buildPrintPage1(cleric, 'en').skills;
        const firstLore = rows.findIndex(r => r.isLore);
        if (firstLore >= 0) expect(rows.slice(firstLore).every(r => r.isLore)).toBe(true);
    });

    it('caratteristiche: punteggio e modificatore di tutte e sei', () => {
        const abilities = buildPrintPage1(cleric, 'en').abilities;
        expect(abilities.map(a => a.key)).toEqual(['str', 'dex', 'con', 'int', 'wis', 'cha']);
        for (const a of abilities) expect(a.modifier).toBe(Math.floor((a.score - 10) / 2));
    });

    it('CD di classe: il nome della classe e\' localizzato (Cleric -> Chierico in italiano)', () => {
        expect(buildPrintPage1(cleric, 'en').classDCs[0].name).toBe('Cleric');
        expect(buildPrintPage1(cleric, 'it').classDCs[0].name).toBe('Chierico');
    });

    it('condizione salvata come slug ("frightened"): compare col nome localizzato e col valore', () => {
        const scared = { ...cleric, conditions: [{ id: 'frightened', value: 2 }] } as Character;
        expect(buildPrintPage1(scared, 'en').defenses.conditions).toEqual(['Frightened 2']);
        expect(buildPrintPage1(scared, 'it').defenses.conditions).toEqual(['Spaventato 2']);
        // la stessa condizione salvata col _id Foundry da' lo stesso testo
        const byId = { ...cleric, conditions: [{ id: 'TBSHQspnbcqxsmjL', value: 2 }] } as Character;
        expect(buildPrintPage1(byId, 'it').defenses.conditions).toEqual(['Spaventato 2']);
    });

    it('Spaventato 1 senza armatura: la penalita\' sta in "Cond" (-1) e "Altro" resta 0 (CA, salvezze, Percezione)', () => {
        const base = buildPrintPage1(cleric, 'en');
        const scared = buildPrintPage1({ ...cleric, conditions: [{ id: 'frightened', value: 1 }] } as Character, 'en');
        expect(scared.ac.condition).toBe(-1);
        expect(scared.ac.other).toBe(0);
        expect(scared.ac.total).toBe(base.ac.total - 1);
        for (const s of scared.saves) {
            expect(s.condition, s.key).toBe(-1);
            expect(s.other, s.key).toBe(0);
        }
        expect(scared.perception.condition).toBe(-1);
        expect(scared.perception.other).toBe(0);
        // senza condizioni nessuna penalita'
        expect(base.ac.condition).toBe(0);
        expect(base.saves.every(s => s.condition === 0)).toBe(true);
    });

    it('intestazione localizzata: stirpe, classe e taglia in italiano', () => {
        const en = buildPrintPage1(cleric, 'en').header;
        const it = buildPrintPage1(cleric, 'it').header;
        expect(en.className).toBe('Cleric');
        expect(it.className).toBe('Chierico');
        expect(en.size).toBe('Medium');
        expect(it.size).toBe('Medio');
    });
});
