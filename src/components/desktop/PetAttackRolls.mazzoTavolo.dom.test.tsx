// @vitest-environment happy-dom
/**
 * Colpi di compagno animale, eidolon, compagno di classe e costrutto dell'Inventore: prima erano solo testo, ora si tirano (con la
 * penalità per attacchi multipli) e il tiro porta le righe dei mazzi dei critici (attacco senz'armi). Il famiglio non fa Colpi.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createAnimalCompanion, createEidolon, createFamiliar } from '../../data/pets';
import { classes } from '../../data';
import { getClassFeatureByName } from '../../data/classFeatures';
import { createEmptyCharacter, type Character, type Pet } from '../../types/character';
import { calculateCompanionStats, calculateEidolonStats, isAnimalCompanionPet, isEidolonPet } from '../../utils/petStats';
import { getPetPreyView } from '../../utils/rangerFeatEffects';
import { COMPANION_FEAT_IDS, resolveCompanion } from '../../utils/animalCompanion';
import { calculateConstructStats } from '../../utils/inventorConstruct';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { petAttackBonuses } from '../../utils/petAttackBonuses';
import { DC_ADJUSTMENTS, dcByLevel } from '../../data/gmCheatSheet';
import { PetsPanel } from './PetsPanel';
import { ClassCompanionPanel } from './ClassCompanionPanel';
import { InventorModal } from './InventorModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Api = ReturnType<typeof useDiceRoller>;
let api: Api;
let container: HTMLDivElement;
let root: Root;
const Probe = () => { api = useDiceRoller(); return null; };

const mount = async (node: ReactNode, language: 'en' | 'it' = 'it') => {
    localStorage.setItem('pf2e-language', language);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe />{node}</DiceRollerProvider></LanguageProvider>); });
};
afterEach(async () => {
    if (container?.isConnected) {
        await act(async () => { root.unmount(); });
        container.remove();
    }
    document.body.innerHTML = '';
    localStorage.clear();
});

const rows = () => [...document.querySelectorAll('.pet-attack-rolls')] as HTMLElement[];
const press = async (row: HTMLElement, nth: number) => {
    await act(async () => { (row.querySelectorAll('button')[nth] as HTMLButtonElement).click(); });
    return api.rolls.at(-1)!;
};
const signed = (n: number) => (n >= 0 ? `+${n}` : `${n}`);
const withPet = (pet: Pet, level = 5): Character => ({ ...createEmptyCharacter(), level, pets: [pet] });

describe('penalità per attacchi multipli dei compagni', () => {
    it('-5/-10, con un Colpo agile -4/-8', () => {
        expect(petAttackBonuses(11, [])).toEqual([11, 6, 1]);
        expect(petAttackBonuses(11, ['agile', 'finesse'])).toEqual([11, 7, 3]);
        expect(petAttackBonuses(3, undefined)).toEqual([3, -2, -7]);
    });
});

describe('tiro per colpire dei compagni nella scheda', () => {
    it('compagno animale: tre tiri per Colpo, con il bonus della scheda e la riga «senz\'armi»', async () => {
        const pet = createAnimalCompanion('Lupo', 'wolf', 5);
        if (!isAnimalCompanionPet(pet)) throw new Error('expected companion');
        const character = withPet(pet);
        const stats = calculateCompanionStats(pet, character)!;
        await mount(<PetsPanel character={character} onCharacterUpdate={() => undefined} />);
        expect(rows()).toHaveLength(stats.attacks.length);
        const attack = stats.attacks[0];
        const bonuses = petAttackBonuses(attack.attackBonus, attack.traits);
        expect([...rows()[0].querySelectorAll('button')].map(b => b.textContent)).toEqual(bonuses.map(signed));
        const second = await press(rows()[0], 1);
        expect(second.label).not.toContain('preda');
        expect(second.formula).toBe(`1d20${signed(bonuses[1])}`);
        expect(second.deckAttack).toEqual({ hit: attack.damageType, fumble: 'unarmed' });
        expect(second.label).toContain('Lupo');
        expect(second.label).toContain(attack.nameIt ?? attack.name);
        expect(second.label).toContain('2° attacco');
    });

    it('eidolon: si tira come il compagno', async () => {
        const pet = createEidolon('Auriel', 'angel', 7);
        if (!isEidolonPet(pet)) throw new Error('expected eidolon');
        const character = withPet(pet, 7);
        const stats = calculateEidolonStats(pet, character)!;
        await mount(<PetsPanel character={character} onCharacterUpdate={() => undefined} />);
        expect(rows()).toHaveLength(stats.attacks.length);
        const roll = await press(rows()[0], 0);
        expect(roll.formula).toBe(`1d20${signed(stats.attacks[0].attackBonus)}`);
        expect(roll.deckAttack?.fumble).toBe('unarmed');
    });

    it('Ranger con la Fitta: contro la preda il secondo e il terzo attacco hanno i loro tasti, con la penalità ridotta', async () => {
        const pet = createAnimalCompanion('Lupo', 'wolf', 8);
        if (!isAnimalCompanionPet(pet)) throw new Error('expected companion');
        const character = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Ranger')!.id, level: 8, classSpecializationId: 'edge_flurry', pets: [pet],
            feats: [{ featId: 'animal-companion-ranger', level: 1, source: 'class', slotType: 'class' }],
        } as unknown as Character);
        const stats = calculateCompanionStats(pet, character)!;
        const flurry = getPetPreyView(character, stats)!.flurry!;
        await mount(<PetsPanel character={character} onCharacterUpdate={() => undefined} />);
        const attack = stats.attacks[0];
        const agile = (attack.traits ?? []).includes('agile');
        const prey = rows()[0].querySelectorAll('.pet-attack-rolls-prey button');
        expect([...prey].map(b => b.textContent)).toEqual([
            signed(attack.attackBonus - (agile ? flurry.secondAgile : flurry.second)),
            signed(attack.attackBonus - (agile ? flurry.thirdAgile : flurry.third)),
        ]);
        await act(async () => { (prey[1] as HTMLButtonElement).click(); });
        const roll = api.rolls.at(-1)!;
        expect(roll.formula).toBe(`1d20${signed(attack.attackBonus - (agile ? flurry.thirdAgile : flurry.third))}`);
        expect(roll.label).toContain('contro la preda');
        expect(roll.deckAttack?.fumble).toBe('unarmed');
    });

    it('senza la Fitta non c\'è la riga contro la preda', async () => {
        await mount(<PetsPanel character={withPet(createAnimalCompanion('Lupo', 'wolf', 5))} onCharacterUpdate={() => undefined} />);
        expect(document.querySelector('.pet-attack-rolls-prey')).toBeNull();
    });

    it('famiglio: nessun Colpo, nessun tiro per colpire', async () => {
        await mount(<PetsPanel character={withPet(createFamiliar('Pip', []))} onCharacterUpdate={() => undefined} />);
        expect(rows()).toHaveLength(0);
    });

    it('compagno animale nelle finestre di classe (Ranger)', async () => {
        const character: Character = {
            ...createEmptyCharacter(), level: 5,
            feats: [{ featId: COMPANION_FEAT_IDS.ranger.companion, level: 1, source: 'class' }],
            rangerCompanion: { companionTypeId: 'wolf', hitPoints: { current: 1, max: 1 } },
        };
        const companion = resolveCompanion(character, 'ranger')!;
        await mount(<ClassCompanionPanel character={character} onCharacterUpdate={() => undefined} source="ranger" />);
        expect(rows()).toHaveLength(companion.combat.attacks.length);
        const roll = await press(rows()[0], 0);
        expect(roll.formula).toBe(`1d20${signed(companion.combat.attacks[0].attackBonus)}`);
        expect(roll.deckAttack).toEqual({ hit: companion.combat.attacks[0].damageType, fumble: 'unarmed' });
    });

    // Carta «The Rules»: «For creatures and hazards, use a hard DC for their level». Il compagno è una creatura e il suo livello è quello del PG
    // (Player Core: «Your animal companion's level is equal to yours»; eidolon e costrutto lo stesso): CD difficile del livello del PG, come le evocazioni
    // (casi mai coperti, caso 1: prima il tiro non portava nessuna CD e la carta restava senza)
    it('CD delle carte: il Colpo del compagno porta il livello del PG e la CD difficile di quel livello (compagno 5° → 22, eidolon 7° → 25)', async () => {
        const wolf = createAnimalCompanion('Lupo', 'wolf', 5);
        await mount(<PetsPanel character={withPet(wolf)} onCharacterUpdate={() => undefined} />);
        expect((await press(rows()[0], 0)).deckAttacker).toEqual({ level: 5, dc: 22 });
        await act(async () => { root.unmount(); });
        container.remove();
        const eidolon = createEidolon('Auriel', 'angel', 7);
        await mount(<PetsPanel character={withPet(eidolon, 7)} onCharacterUpdate={() => undefined} />);
        expect((await press(rows()[0], 0)).deckAttacker).toEqual({ level: 7, dc: dcByLevel(7) + DC_ADJUSTMENTS.hard });
    });

    it('CD delle carte anche nella finestra di classe (Ranger 5° → 22) e per il costrutto dell\'Inventore (3° → 20)', async () => {
        const ranger: Character = {
            ...createEmptyCharacter(), level: 5,
            feats: [{ featId: COMPANION_FEAT_IDS.ranger.companion, level: 1, source: 'class' }],
            rangerCompanion: { companionTypeId: 'wolf', hitPoints: { current: 1, max: 1 } },
        };
        await mount(<ClassCompanionPanel character={ranger} onCharacterUpdate={() => undefined} source="ranger" />);
        expect((await press(rows()[0], 0)).deckAttacker).toEqual({ level: 5, dc: 22 });
        await act(async () => { root.unmount(); });
        container.remove();
        const inventor = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Inventor')!.id, level: 3,
            classSpecializationId: getClassFeatureByName('Construct Innovation')!.id,
        } as Character);
        await mount(<InventorModal isOpen onClose={() => undefined} character={inventor} onCharacterUpdate={() => undefined} initialTab="innovation" />);
        expect((await press(rows()[0], 0)).deckAttacker).toEqual({ level: 3, dc: 20 });
    });

    // FL-D1 (qa-ondata3-deploy.md): un compagno senza nome titolava «- Fauci: …» dalla linguetta Compagni e «Lupo - Fauci: …» dalla finestra di classe.
    // Ora un solo ripiego per entrambe: il nome dato dal giocatore, altrimenti il nome del tipo nella lingua dell'interfaccia
    const unnamedRanger = (name?: string): Character => ({
        ...createEmptyCharacter(), level: 5,
        feats: [{ featId: COMPANION_FEAT_IDS.ranger.companion, level: 1, source: 'class' }],
        rangerCompanion: { companionTypeId: 'wolf', hitPoints: { current: 1, max: 1 }, ...(name !== undefined ? { name } : {}) },
    });
    const firstAttackIt = (character: Character) => {
        const attack = resolveCompanion(character, 'ranger')!.combat.attacks[0];
        return attack.nameIt ?? attack.name;
    };

    it('compagno di classe senza nome, linguetta Compagni: il titolo comincia dal tipo («Lupo - …»), mai da «- »', async () => {
        const character = unnamedRanger();
        await mount(<PetsPanel character={character} onCharacterUpdate={() => undefined} />);
        const roll = await press(rows()[0], 0);
        expect(roll.label.startsWith(`Lupo - ${firstAttackIt(character)}: `)).toBe(true);
        expect(roll.labelParts?.[0]).toEqual({ en: 'Wolf', it: 'Lupo' });
    });

    it('compagno di classe senza nome (anche solo spazi): stesso titolo dalla finestra di classe', async () => {
        for (const name of [undefined, '   ']) {
            const character = unnamedRanger(name);
            await mount(<ClassCompanionPanel character={character} onCharacterUpdate={() => undefined} source="ranger" />);
            const roll = await press(rows()[0], 0);
            expect(roll.label.startsWith(`Lupo - ${firstAttackIt(character)}: `)).toBe(true);
            await act(async () => { root.unmount(); });
            container.remove();
        }
    });

    it('compagno di classe con un nome: lo stesso nome nella linguetta Compagni e nella finestra di classe', async () => {
        const character = unnamedRanger('Zanna');
        await mount(<PetsPanel character={character} onCharacterUpdate={() => undefined} />);
        const fromTab = await press(rows()[0], 0);
        await act(async () => { root.unmount(); });
        container.remove();
        await mount(<ClassCompanionPanel character={character} onCharacterUpdate={() => undefined} source="ranger" />);
        const fromClass = await press(rows()[0], 0);
        expect(fromTab.label.startsWith(`Zanna - ${firstAttackIt(character)}: `)).toBe(true);
        expect(fromClass.label).toBe(fromTab.label);
    });

    it('compagno animale aggiunto a mano senza nome, in inglese: «Wolf - …»', async () => {
        const pet = createAnimalCompanion('', 'wolf', 5);
        await mount(<PetsPanel character={withPet(pet)} onCharacterUpdate={() => undefined} />, 'en');
        const roll = await press(rows()[0], 0);
        expect(roll.label.startsWith('Wolf - ')).toBe(true);
    });

    it('eidolon senza nome: il titolo comincia dal tipo di eidolon', async () => {
        const eidolon = createEidolon('', 'angel', 7);
        await mount(<PetsPanel character={withPet(eidolon, 7)} onCharacterUpdate={() => undefined} />);
        const roll = await press(rows()[0], 0);
        expect(roll.label.startsWith('Angelo - ')).toBe(true);
    });

    it('costrutto dell\'Inventore: ogni suo Colpo si tira', async () => {
        const character = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Inventor')!.id, level: 3,
            classSpecializationId: getClassFeatureByName('Construct Innovation')!.id,
        } as Character);
        const construct = calculateConstructStats(character)!;
        await mount(<InventorModal isOpen onClose={() => undefined} character={character} onCharacterUpdate={() => undefined} initialTab="innovation" />);
        expect(rows()).toHaveLength(construct.attacks.length);
        const slam = await press(rows()[0], 0);
        expect(slam.formula).toBe(`1d20${signed(construct.attacks[0].attackBonus)}`);
        expect(slam.deckAttack).toEqual({ hit: 'bludgeoning', fumble: 'unarmed' });
        expect(slam.label).toContain('Schianto');
    });
});
