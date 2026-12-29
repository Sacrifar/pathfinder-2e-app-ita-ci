// @vitest-environment happy-dom
/**
 * Spunte sul tiro dei Colpi dei compagni: le capacità scritte solo nel testo (precisione del gatto contro un bersaglio impreparato, Furia del Tasso,
 * cariche, Avvitamento Mortale, Colpo Furioso, i colpi spirituali degli eidolon) si accendono a mano sul tiro, spente di partenza. Una spunta
 * «per un Colpo» si spegne col tiro che la usa; le altre restano finché il giocatore le spegne. Lo stato è del compagno, non della riga.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createAnimalCompanion, createEidolon, getAnimalCompanionAbilities, getAnimalCompanionById, getEidolonAbilities, getEidolonById } from '../../data/pets';
import { createEmptyCharacter, migrateCharacter, type Character, type Pet } from '../../types/character';
import type { DiceRoll } from '../../types/dice';
import { calculateCompanionStats, calculateEidolonStats } from '../../utils/petStats';
import { clearPetStrikeTicks } from '../../utils/petStrikeTicks';
import type { PetStrikeSource } from '../../utils/petStrikeOptions';
import { readFileSync } from 'node:fs';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { PetsPanel } from './PetsPanel';
import { ClassCompanionPanel } from './ClassCompanionPanel';
import { PetAttackRolls, type PetAttackRollsProps } from '../common/PetAttackRolls';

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
    clearPetStrikeTicks();
});

const tickRows = () => [...document.querySelectorAll('.pet-strike-ticks')] as HTMLElement[];
const damageRows = () => [...document.querySelectorAll('.pet-damage-rolls')] as HTMLElement[];
const attackRows = () => [...document.querySelectorAll('.pet-attack-rolls')] as HTMLElement[];
/** La casella della riga `row` (0 = primo Colpo) il cui testo contiene `name` */
const box = (name: string, row = 0): HTMLInputElement => {
    const label = [...tickRows()[row].querySelectorAll('label')].find(l => l.textContent?.includes(name));
    if (!label) throw new Error(`nessuna spunta «${name}» nella riga ${row}`);
    return label.querySelector('input') as HTMLInputElement;
};
const toggle = async (name: string, row = 0) => { await act(async () => { box(name, row).click(); }); };
const pressDamage = async (row: number, nth: number): Promise<DiceRoll> => {
    await act(async () => { (damageRows()[row].querySelectorAll(':scope > button')[nth] as HTMLButtonElement).click(); });
    return api.rolls.at(-1)!;
};
const pressAttack = async (row: number, nth: number): Promise<DiceRoll> => {
    await act(async () => { (attackRows()[row].querySelectorAll(':scope > button')[nth] as HTMLButtonElement).click(); });
    return api.rolls.at(-1)!;
};

type Attack = PetAttackRollsProps['attack'];
const rolls = (pet: string, key: string, abilities: PetStrikeSource['abilities'], attacks: Attack[], level = 8, notes: string[] = []) => (
    <>{attacks.map(attack => <PetAttackRolls key={attack.name} pet={{ name: pet }} attack={attack} level={level} companion={{ key, abilities, notes }} />)}</>
);
const acAbilities = (type: string, stage: 'young' | 'nimble') => getAnimalCompanionAbilities(getAnimalCompanionById(type)!, stage);
const eidAbilities = (type: string, level: number) => getEidolonAbilities(getEidolonById(type)!, level);

describe('spunte delle capacità sul tiro del compagno', () => {
    it('spente di partenza: il tiro resta quello della carta finché il giocatore non accende la spunta', async () => {
        await mount(rolls('Rino', 'rino', acAbilities('rhinoceros', 'nimble'), [{ name: 'Horn', nameIt: 'Corno', attackBonus: 12, damageType: 'piercing', damage: '2d8+4', traits: [] }]));
        expect(box('Carica del Rinoceronte').checked).toBe(false);
        expect((await pressDamage(0, 0)).formula).toBe('2d8+4');
    });

    it('Carica del Rinoceronte: +2d8 perforanti nel tiro e nell\'etichetta, raddoppiati dal critico; si spegne dopo il tiro', async () => {
        await mount(rolls('Rino', 'rino', acAbilities('rhinoceros', 'nimble'), [{ name: 'Horn', nameIt: 'Corno', attackBonus: 12, damageType: 'piercing', damage: '2d8+4', traits: [] }]));
        await toggle('Carica del Rinoceronte');
        const roll = await pressDamage(0, 0);
        expect(roll.formula).toBe('2d8+4+2d8');
        expect(roll.label).toBe('Rino - Corno: Danno (perforante) (+2d8 Carica del Rinoceronte)');
        expect(box('Carica del Rinoceronte').checked).toBe(false);
        await toggle('Carica del Rinoceronte');
        const crit = await pressDamage(0, 1);
        expect(crit.formula).toBe('2d8+4+2d8');
        expect(crit.doubled).toBe(true);
        expect(crit.label).toBe('Rino - Corno: Danno critico (×2) (perforante) (+2d8 Carica del Rinoceronte)');
    });

    it('Colpo mancato: la spunta di danno accesa al tiro per colpire si spegne al tiro per colpire seguente, il danno del nuovo Colpo è quello della carta', async () => {
        await mount(rolls('Rino', 'rino', acAbilities('rhinoceros', 'nimble'), [{ name: 'Horn', nameIt: 'Corno', attackBonus: 12, damageType: 'piercing', damage: '2d8+4', traits: [] }]));
        await toggle('Carica del Rinoceronte');
        await pressAttack(0, 0);
        // colpito: il danno di questo Colpo ha ancora la carica
        expect(box('Carica del Rinoceronte').checked).toBe(true);
        await pressAttack(0, 1);
        expect(box('Carica del Rinoceronte').checked).toBe(false);
        expect((await pressDamage(0, 0)).formula).toBe('2d8+4');
        // accesa dopo il tiro per colpire: è per il Colpo che segue e il danno la usa
        await pressAttack(0, 0);
        await toggle('Carica del Rinoceronte');
        await pressAttack(0, 1);
        expect(box('Carica del Rinoceronte').checked).toBe(true);
        expect((await pressDamage(0, 0)).formula).toBe('2d8+4+2d8');
    });

    it('Furia del Tasso: una spunta sola per il compagno, accesa su fauci (+4) e artiglio (+2); resta accesa dopo i tiri', async () => {
        await mount(rolls('Tasso', 'tasso', acAbilities('badger', 'nimble'), [
            { name: 'Jaws', nameIt: 'Fauci', attackBonus: 12, damageType: 'piercing', damage: '2d8+4', traits: [] },
            { name: 'Claw', nameIt: 'Artiglio', attackBonus: 12, damageType: 'slashing', damage: '2d6+4', traits: ['agile'] },
        ]));
        await toggle('Furia del Tasso', 0);
        expect(box('Furia del Tasso', 1).checked).toBe(true);
        const jaws = await pressDamage(0, 0);
        expect(jaws.formula).toBe('2d8+4+4');
        expect(jaws.label).toBe('Tasso - Fauci: Danno (perforante) (+4 Furia del Tasso)');
        expect((await pressDamage(1, 0)).formula).toBe('2d6+4+2');
        expect(box('Furia del Tasso', 0).checked).toBe(true);
    });

    it('Carica del Cinghiale: +2 su tutti e tre i tiri per colpire mostrati; il tiro la nomina e la spegne', async () => {
        await mount(rolls('Zanna', 'cinghiale', acAbilities('boar', 'nimble'), [{ name: 'Tusk', nameIt: 'Zanna', attackBonus: 12, damageType: 'piercing', damage: '2d8+4', traits: [] }]));
        await toggle('Carica del Cinghiale');
        expect([...attackRows()[0].querySelectorAll(':scope > button')].map(b => b.textContent)).toEqual(['+14', '+9', '+4']);
        const roll = await pressAttack(0, 0);
        expect(roll.formula).toBe('1d20+14');
        expect(roll.label).toBe('Zanna - Zanna: Tiro per colpire (1° attacco) (+2 Carica del Cinghiale)');
        expect(box('Carica del Cinghiale').checked).toBe(false);
        expect((await pressAttack(0, 0)).formula).toBe('1d20+12');
    });

    it('gatto: la precisione del Predatore da Imboscata si somma alla precisione contro la preda e raddoppia col critico', async () => {
        await mount(<PetAttackRolls pet={{ name: 'Micio' }} attack={{ name: 'Jaws', nameIt: 'Fauci', attackBonus: 9, damageType: 'piercing', damage: '1d6+3', traits: ['finesse'] }}
            preyPrecision={{ first: '1d8' }} level={5} companion={{ key: 'gatto', abilities: acAbilities('cat', 'young') }} />);
        await toggle('Predatore da Imboscata');
        const roll = await pressDamage(0, 0);
        expect(roll.formula).toBe('1d6+3+1d4');
        expect(roll.label).toBe('Micio - Fauci: Danno (perforante) (+1d4 precisione Predatore da Imboscata)');
        await act(async () => { (document.querySelector('.pet-damage-rolls-prey')!.querySelectorAll('button')[1] as HTMLButtonElement).click(); });
        const crit = api.rolls.at(-1)!;
        expect(crit.formula).toBe('1d6+3+1d8+1d4');
        expect(crit.doubled).toBe(true);
    });

    it('Colpi Consacrati dell\'angelo: +1 spirituale fuori dal totale, ×2 sul critico e ×3 sul triplo', async () => {
        await mount(rolls('Auriel', 'angelo', eidAbilities('angel', 1), [{ name: 'Fist', nameIt: 'Pugno', attackBonus: 9, damageType: 'bludgeoning', damage: '1d8+4', traits: [] }]));
        await toggle('Colpi Consacrati');
        const roll = await pressDamage(0, 0);
        expect(roll.formula).toBe('1d8+4');
        expect(roll.typedExtras).toEqual([{ damageType: 'spirit', value: 1 }]);
        expect(roll.label).toBe('Auriel - Pugno: Danno (contundente) (+1 spirituale Colpi Consacrati)');
        expect((await pressDamage(0, 1)).typedExtras).toEqual([{ damageType: 'spirit', value: 2 }]);
        expect((await pressDamage(0, 2)).typedExtras).toEqual([{ damageType: 'spirit', value: 3 }]);
    });

    it('Tocco Spirituale dello psicopompo: vivente o non morto, mai tutte e due', async () => {
        await mount(rolls('Vesper', 'psicopompo', eidAbilities('psychopomp', 1), [{ name: 'Claw', nameIt: 'Artiglio', attackBonus: 9, damageType: 'slashing', damage: '1d8+4', traits: [] }]));
        await toggle('vivente');
        await toggle('non morto');
        expect(box('vivente').checked).toBe(false);
        expect(box('non morto').checked).toBe(true);
        expect((await pressDamage(0, 0)).typedExtras).toEqual([{ damageType: 'vitality', value: 1 }]);
    });

    it('Colpo Furioso al 10°: +2d8 +2 nel tiro dei danni, poi si spegne; nessuna spunta sull\'attacco a distanza', async () => {
        await mount(rolls('Ira', 'rabbia', eidAbilities('anger-phantom', 10), [
            { name: 'Fist', nameIt: 'Pugno', attackBonus: 18, damageType: 'bludgeoning', damage: '2d8+5', traits: [] },
            { name: 'Ranged', nameIt: 'A distanza', attackBonus: 18, damageType: 'fire', damage: '1d4+2', traits: ['magical', 'propulsive', 'range-increment-30'] },
        ], 10));
        expect(tickRows()).toHaveLength(1);
        await toggle('Colpo Furioso');
        const roll = await pressDamage(0, 0);
        expect(roll.formula).toBe('2d8+5+2d8+2');
        expect(roll.label).toBe('Ira - Pugno: Danno (contundente) (+2d8 +2 Colpo Furioso)');
        expect(box('Colpo Furioso').checked).toBe(false);
    });

    it('squalo: «Dilaniare» è un pulsante a parte nella riga delle fauci (2d8 taglienti), fuori dai tre pulsanti del danno', async () => {
        await mount(rolls('Pinna', 'squalo', acAbilities('shark', 'nimble'), [{ name: 'Jaws', nameIt: 'Fauci', attackBonus: 12, damageType: 'piercing', damage: '2d8+4', traits: [] }]));
        expect(damageRows()[0].querySelectorAll(':scope > button')).toHaveLength(3);
        await act(async () => { (document.querySelector('.pet-damage-rolls-separate button') as HTMLButtonElement).click(); });
        const roll = api.rolls.at(-1)!;
        expect(roll.formula).toBe('2d8');
        expect(roll.damage).toBe(true);
        expect(roll.label).toBe('Pinna - Dilaniare: Danno (tagliente)');
    });

    it('eidolon elementale del fuoco: +1 fuoco in ogni tiro dei danni, senza spunta; Nimble Form: -3/-6 con l\'attacco agile', async () => {
        await mount(rolls('Brace', 'fuoco', eidAbilities('elemental', 10), [
            { name: 'Claw', nameIt: 'Artiglio', attackBonus: 18, damageType: 'slashing', damage: '1d6+5', traits: ['agile', 'fire'] },
        ], 10, ['eidolon.note.nimbleForm']));
        expect(tickRows()).toHaveLength(0);
        const roll = await pressDamage(0, 1);
        expect(roll.typedExtras).toEqual([{ damageType: 'fire', value: 2 }]);
        expect(roll.label).toBe('Brace - Artiglio: Danno critico (×2) (tagliente) (+1 fuoco Nucleo Elementale)');
        expect([...attackRows()[0].querySelectorAll(':scope > button')].map(b => b.textContent)).toEqual(['+18', '+15', '+12']);
    });

    it('in inglese: nome inglese della capacità nella spunta e nell\'etichetta', async () => {
        await mount(rolls('Rhino', 'rino-en', acAbilities('rhinoceros', 'nimble'), [{ name: 'Horn', attackBonus: 12, damageType: 'piercing', damage: '2d8+4', traits: [] }]), 'en');
        await toggle('Rhinoceros Charge');
        expect((await pressDamage(0, 0)).label).toBe('Rhino - Horn: Damage (piercing) (+2d8 Rhinoceros Charge)');
    });
});

describe('le spunte nella scheda dei compagni', () => {
    const withPet = (pet: Pet, level: number): Character => ({ ...createEmptyCharacter(), level, pets: [pet] });

    it('gatto giovane nel pannello dei compagni: la spunta del Predatore da Imboscata su ogni Colpo', async () => {
        const pet = createAnimalCompanion('Micio', 'cat', 1);
        const character = withPet(pet, 1);
        const stats = calculateCompanionStats(pet as never, character)!;
        await mount(<PetsPanel character={character} onCharacterUpdate={() => undefined} />);
        expect(tickRows()).toHaveLength(stats.attacks.length);
        await toggle('Predatore da Imboscata', 0);
        expect(box('Predatore da Imboscata', 1).checked).toBe(true);
        expect((await pressDamage(0, 0)).formula).toBe(`${stats.attacks[0].damage}+1d4`);
    });

    it('rinoceronte della megafauna indomito nel pannello dei compagni: la Carica aggiunge 1d8, non 2d8', async () => {
        const base = createAnimalCompanion('Corno', 'rhinoceros', 8);
        const pet = { ...base, data: { ...base.data, megafauna: true } } as Pet;
        const feats = (['mammoth-lord-dedication', 'mature-megafauna-companion', 'incredible-megafauna-companion'])
            .map((featId, index) => ({ featId, level: 4 + index * 2, source: 'class' as const }));
        const character = { ...withPet(pet, 8), feats };
        const stats = calculateCompanionStats(pet as never, character)!;
        expect(stats.stage).toBe('indomitable');
        await mount(<PetsPanel character={character} onCharacterUpdate={() => undefined} />);
        const horn = stats.attacks.findIndex(attack => attack.name === 'Horn');
        const row = tickRows().findIndex(r => r.textContent?.includes('Carica del Rinoceronte'));
        await toggle('Carica del Rinoceronte', row);
        expect((await pressDamage(horn, 0)).formula).toBe(`${stats.attacks[horn].damage}+1d8`);
    });

    // Fixture DCP3 (Ranger L10, tasso selvaggio): la carta di classe è nella linguetta Compagni e nella finestra del Ranger
    const dcp3 = (id?: string): Character => {
        const loaded = recalculateCharacter(migrateCharacter(JSON.parse(readFileSync('scripts/qa/fixtures/DCP3-ranger-tasso-selvaggio-L10.json', 'utf8')) as Character));
        return id ? { ...loaded, id } : loaded;
    };

    it('finestra di classe: la Furia del Tasso c\'è, ed è la stessa spunta della linguetta Compagni', async () => {
        const character = dcp3();
        await mount(<><ClassCompanionPanel character={character} onCharacterUpdate={() => undefined} source="ranger" /><PetsPanel character={character} onCharacterUpdate={() => undefined} /></>);
        // due Colpi nella finestra, due nella linguetta
        expect(tickRows()).toHaveLength(4);
        await toggle('Furia del Tasso', 0);
        expect(tickRows().map(row => (row.querySelector('input') as HTMLInputElement).checked)).toEqual([true, true, true, true]);
        expect((await pressDamage(2, 0)).formula).toBe('2d8+8+4');
    });

    it('due schede con lo stesso compagno di classe: la spunta accesa su una non è accesa sull\'altra', async () => {
        await mount(<ClassCompanionPanel character={dcp3('scheda-a')} onCharacterUpdate={() => undefined} source="ranger" />);
        await toggle('Furia del Tasso', 0);
        await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><ClassCompanionPanel character={dcp3('scheda-b')} onCharacterUpdate={() => undefined} source="ranger" /></DiceRollerProvider></LanguageProvider>); });
        expect(box('Furia del Tasso', 0).checked).toBe(false);
        expect((await pressDamage(0, 0)).formula).toBe('2d8+8');
    });

    // Elemental Core: «all their unarmed attacks gain the trait of the chosen element»; fire: «1 additional fire damage».
    // Il +1 fuoco si legge nella riga dell'attacco della carta (non solo nel tiro), anche sull'attacco a distanza di Ranged Combatant
    it('eidolon elementale del fuoco con Ranged Combatant: «+ 1 fuoco» nella riga di ogni attacco e nel tiro del terzo', async () => {
        const eidolon = createEidolon('Brace', 'elemental', 4);
        const pet = { ...eidolon, data: { ...eidolon.data, evolution: { element: 'fire', rangedDamageType: 'bludgeoning' } } } as Pet;
        const character: Character = { ...withPet(pet, 4), feats: [{ featId: 'ranged-combatant', level: 1, source: 'class' }] };
        const stats = calculateEidolonStats(pet as never, character)!;
        expect(stats.attacks).toHaveLength(3);
        await mount(<PetsPanel character={character} onCharacterUpdate={() => undefined} />);
        const always = [...document.querySelectorAll('.pet-attack-always-damage')] as HTMLElement[];
        expect(always).toHaveLength(3);
        for (const line of always) {
            expect(line.textContent).toContain('+ 1');
            expect(line.querySelector('.damage-type-icon')!.getAttribute('title')).toBe('fuoco');
        }
        const roll = await pressDamage(2, 0);
        expect(roll.formula).toBe(stats.attacks[2].damage);
        expect(roll.label).toContain('(+1 fuoco Nucleo Elementale)');
    });

    it('fantasma della rabbia al 10° nel pannello: la spunta del Colpo Furioso', async () => {
        const pet = createEidolon('Ira', 'anger-phantom', 10);
        const character = withPet(pet, 10);
        const stats = calculateEidolonStats(pet as never, character)!;
        await mount(<PetsPanel character={character} onCharacterUpdate={() => undefined} />);
        await toggle('Colpo Furioso', 0);
        const die = /^\d+(d\d+)/.exec(stats.attacks[0].damage)![1];
        expect((await pressDamage(0, 0)).formula).toBe(`${stats.attacks[0].damage.replace(/\s+/g, '')}+2${die}+2`);
    });
});
