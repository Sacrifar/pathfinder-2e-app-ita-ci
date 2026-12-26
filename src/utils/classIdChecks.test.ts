import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { isCommander } from './commanderTactics';
import { isGunslingerClass } from './gunslingerArchetype';
import { isGunslinger as isGunslingerWay } from './gunslingerWay';
import { isInventor } from './inventorSimpleFeats';
import { isSummoner } from './summonerEidolon';
import { isSwashbucklerClass } from './swashbucklerArchetype';
import { isSwashbuckler } from './swashbucklerSimpleFeats';
import { isPsychicClass } from './psychicArchetype';
import { isThaumaturgeClass } from './thaumaturgeArchetype';
import { isWitchClass } from './witchClass';
import { isGuardian } from './guardianTaunt';
import { isWizard } from './wizardSpellbook';
import { isAnimist } from './animistApparitions';

/**
 * Controlli «è questa classe?» con la scheda VERA: `classId` è l'id Foundry preso da `getClassIdByName` (mai il nome). Ognuno: vero con l'id della
 * sua classe, falso con quello di un'altra classe, con un testo («Inventor», «inventor»), con un id vuoto e senza classe. Audit: src/audit/classIdText.
 * Prima della correzione `isInventor`, `isSummoner`, `isGunslinger` (gunslingerSimpleFeats), `isGunslingerClass`, `isSwashbucklerClass`,
 * `isSwashbuckler` (swashbucklerSimpleFeats), `isPsychicClass` e `isThaumaturgeClass` erano sempre falsi (il classId passava per toLowerCase() e
 * poi veniva confrontato con un id a maiuscole miste, o solo con il nome).
 */
const CHECKS: Array<[string, (c: Character) => boolean, string]> = [
    ['isCommander', isCommander, 'Commander'],
    ['isGunslingerClass (gunslingerArchetype)', isGunslingerClass, 'Gunslinger'],
    ['isGunslinger (gunslingerWay)', isGunslingerWay, 'Gunslinger'],
    ['isInventor', isInventor, 'Inventor'],
    ['isSummoner', isSummoner, 'Summoner'],
    ['isSwashbucklerClass (swashbucklerArchetype)', isSwashbucklerClass, 'Swashbuckler'],
    ['isSwashbuckler (swashbucklerSimpleFeats)', isSwashbuckler, 'Swashbuckler'],
    ['isPsychicClass', isPsychicClass, 'Psychic'],
    ['isThaumaturgeClass', isThaumaturgeClass, 'Thaumaturge'],
    ['isWitchClass', isWitchClass, 'Witch'],
    ['isGuardian', isGuardian, 'Guardian'],
    ['isWizard', isWizard, 'Wizard'],
    ['isAnimist', isAnimist, 'Animist'],
];

const withClass = (classId: string | undefined): Character => ({ ...createEmptyCharacter(), level: 5, classId }) as unknown as Character;
const OTHER = getClassIdByName('Fighter')!;

describe('controlli di classe con la scheda vera (classId = id Foundry)', () => {
    it.each(CHECKS)('%s: vero con l\'id della classe, falso con un\'altra classe, con il nome, vuoto o senza classe', (_name, check, className) => {
        const id = getClassIdByName(className)!;
        expect(id, `${className} non è nei dati`).toBeTruthy();
        expect(check(withClass(id)), 'id della classe').toBe(true);
        expect(check(withClass(OTHER)), 'altra classe').toBe(false);
        expect(check(withClass(className)), 'nome «' + className + '»').toBe(false);
        expect(check(withClass(className.toLowerCase())), 'nome minuscolo').toBe(false);
        expect(check(withClass('')), 'id vuoto').toBe(false);
        expect(check(withClass(undefined)), 'senza classe').toBe(false);
    });
});
