// @vitest-environment happy-dom
/**
 * Tiro dei danni dei Colpi di compagno animale (anche cavalcatura e compagno di classe), eidolon e costrutto dell'Inventore: prima il danno era
 * solo testo. Ora, accanto al tiro per colpire, «Danno», «Critico» (×2) e «Triplo (×3)», con la formula scritta sulla carta (dadi, specializzazione,
 * dado più grande di Apocalypse Rider già dentro `attack.damage`), come i Colpi del personaggio. Le evocazioni lo avevano già (statblock).
 */
import { afterEach, describe, expect, it } from 'vitest';
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createAnimalCompanion, createEidolon } from '../../data/pets';
import { classes } from '../../data';
import { getClassFeatureByName } from '../../data/classFeatures';
import { createEmptyCharacter, type Character, type Pet } from '../../types/character';
import type { DiceRoll } from '../../types/dice';
import { calculateCompanionStats, calculateEidolonStats, isAnimalCompanionPet, isEidolonPet } from '../../utils/petStats';
import { COMPANION_FEAT_IDS, resolveCompanion } from '../../utils/animalCompanion';
import { calculateConstructStats } from '../../utils/inventorConstruct';
import { CONSTRUCT_MODIFICATION_LIST } from '../../data/inventorConstructMods';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { multipliedTotal } from '../../utils/diceFormula';
import { PetsPanel } from './PetsPanel';
import { ClassCompanionPanel } from './ClassCompanionPanel';
import { InventorModal } from './InventorModal';
import { PetAttackRolls } from '../common/PetAttackRolls';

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
const unmount = async () => {
    await act(async () => { root.unmount(); });
    container.remove();
};
afterEach(async () => {
    if (container?.isConnected) await unmount();
    document.body.innerHTML = '';
    localStorage.clear();
});

const damageRows = () => [...document.querySelectorAll('.pet-damage-rolls')] as HTMLElement[];
/** I tre pulsanti di una riga: 0 danno, 1 critico, 2 triplo */
const press = async (row: Element, nth: number): Promise<DiceRoll> => {
    await act(async () => { (row.querySelectorAll(':scope > button')[nth] as HTMLButtonElement).click(); });
    return api.rolls.at(-1)!;
};
/** Il totale prima della moltiplicazione: dadi + modificatore */
const rawTotal = (roll: DiceRoll) => roll.rolls.reduce((sum, die) => sum + die.total, 0) + roll.modifier;
const withPet = (pet: Pet, level = 5): Character => ({ ...createEmptyCharacter(), level, pets: [pet] });

describe('tiro dei danni dei compagni nella scheda', () => {
    it('compagno animale: una riga di danno per Colpo, con la formula della carta; il tiro è «di danno» e porta il tipo', async () => {
        const pet = createAnimalCompanion('Lupo', 'wolf', 5);
        if (!isAnimalCompanionPet(pet)) throw new Error('expected companion');
        const character = withPet(pet);
        const stats = calculateCompanionStats(pet, character)!;
        await mount(<PetsPanel character={character} onCharacterUpdate={() => undefined} />);
        expect(damageRows()).toHaveLength(stats.attacks.length);
        // le righe del tiro per colpire restano tre pulsanti (il danno sta in un gruppo a parte)
        expect(document.querySelectorAll('.pet-attack-rolls')[0].querySelectorAll('button')).toHaveLength(3);
        const attack = stats.attacks[0];
        const roll = await press(damageRows()[0], 0);
        expect(roll.formula).toBe(attack.damage);
        expect(roll.doubled).toBeUndefined();
        expect(roll.damage).toBe(true);
        expect(roll.label).toBe(`Lupo - ${attack.nameIt}: Danno (perforante)`);
        expect(roll.labelParts).toEqual([
            { en: 'Lupo', it: 'Lupo' }, { s: ' - ' }, { en: attack.name, it: attack.nameIt }, { s: ': ' }, { k: 'weapons.damage' },
            { s: ' (' }, { en: 'piercing', it: 'perforante' }, { s: ')' },
        ]);
    });

    it('critico ×2 e triplo ×3: stessa formula, totale moltiplicato, titolo del tiro come quello delle evocazioni', async () => {
        const pet = createAnimalCompanion('Lupo', 'wolf', 5);
        const character = withPet(pet);
        const attack = calculateCompanionStats(pet as never, character)!.attacks[0];
        await mount(<PetsPanel character={character} onCharacterUpdate={() => undefined} />);
        const crit = await press(damageRows()[0], 1);
        expect(crit.formula).toBe(attack.damage);
        expect(crit.doubled).toBe(true);
        expect(crit.damageFactor).toBeUndefined();
        expect(crit.total).toBe(multipliedTotal(rawTotal(crit), 0, 2));
        expect(crit.label).toBe(`Lupo - ${attack.nameIt}: Danno critico (×2) (perforante)`);
        const triple = await press(damageRows()[0], 2);
        expect(triple.damageFactor).toBe(3);
        expect(triple.total).toBe(multipliedTotal(rawTotal(triple), 0, 3));
        expect(triple.label).toBe(`Lupo - ${attack.nameIt}: Danno triplo (×3) (perforante)`);
    });

    it('i pulsanti dicono la formula: «2d8+4», «Critico», «Triplo (×3)»; il titolo scrive il conto', async () => {
        const pet = createAnimalCompanion('Lupo', 'wolf', 5);
        const character = withPet(pet);
        const attack = calculateCompanionStats(pet as never, character)!.attacks[0];
        await mount(<PetsPanel character={character} onCharacterUpdate={() => undefined} />);
        const buttons = [...damageRows()[0].querySelectorAll(':scope > button')];
        expect(buttons.map(b => b.textContent)).toEqual([attack.damage, 'Critico', 'Triplo (×3)']);
        expect(buttons[1].getAttribute('title')).toBe(`Danno critico (×2): (${attack.damage}) ×2`);
        expect(buttons[2].getAttribute('title')).toContain(`Danno triplo (×3): (${attack.damage}) ×3`);
    });

    it('scorpione: il veleno del pungiglione si tira insieme e il titolo lo nomina col suo tipo', async () => {
        const pet = createAnimalCompanion('Kraal', 'scorpion', 5);
        const character = withPet(pet);
        const attacks = calculateCompanionStats(pet as never, character)!.attacks;
        const index = attacks.findIndex(a => a.name === 'Stinger');
        const stinger = attacks[index];
        expect(stinger.damage).toMatch(/ \+ 1d4 poison$/);
        await mount(<PetsPanel character={character} onCharacterUpdate={() => undefined} />);
        const roll = await press(damageRows()[index], 0);
        expect(roll.formula).toBe(`${stinger.damage.replace(/ \+ 1d4 poison$/, '')}+1d4`);
        expect(roll.label).toBe(`Kraal - Pungiglione: Danno (perforante) (+1d4 veleno)`);
    });

    it('eidolon: si tira la sua formula', async () => {
        const pet = createEidolon('Auriel', 'angel', 7);
        if (!isEidolonPet(pet)) throw new Error('expected eidolon');
        const character = withPet(pet, 7);
        const stats = calculateEidolonStats(pet, character)!;
        await mount(<PetsPanel character={character} onCharacterUpdate={() => undefined} />);
        expect(damageRows()).toHaveLength(stats.attacks.length);
        const roll = await press(damageRows()[0], 0);
        expect(roll.formula).toBe(stats.attacks[0].damage.replace(/\s+/g, ''));
    });

    it('in inglese: «Damage», «Critical damage (×2)»', async () => {
        const pet = createAnimalCompanion('', 'wolf', 5);
        const character = withPet(pet);
        await mount(<PetsPanel character={character} onCharacterUpdate={() => undefined} />, 'en');
        expect((await press(damageRows()[0], 0)).label).toBe('Wolf - Jaws: Damage (piercing)');
        expect((await press(damageRows()[0], 1)).label).toBe('Wolf - Jaws: Critical damage (×2) (piercing)');
    });

    // Player Core, Ranger «Precision»: «The first time you hit your hunted prey in a round, you also deal 1d8 additional precision damage»
    // (2d8 all'11°, 3d8 al 19°); col talento Animal Companion il compagno ha il beneficio del vantaggio. Dipende dal bersaglio: riga a parte.
    it('Ranger con la Precisione: contro la preda una riga di danno col dado di precisione, anche sul critico', async () => {
        const pet = createAnimalCompanion('Lupo', 'wolf', 5);
        const character = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Ranger')!.id, level: 5, classSpecializationId: 'edge_precision', pets: [pet],
            feats: [{ featId: 'animal-companion-ranger', level: 1, source: 'class', slotType: 'class' }],
        } as unknown as Character);
        const attack = calculateCompanionStats(pet as never, character)!.attacks[0];
        await mount(<PetsPanel character={character} onCharacterUpdate={() => undefined} />);
        const prey = damageRows()[0].querySelectorAll('.pet-damage-rolls-prey');
        expect(prey).toHaveLength(1);
        const roll = await press(prey[0], 0);
        expect(roll.formula).toBe(`${attack.damage}+1d8`);
        expect(roll.label).toBe(`Lupo - ${attack.nameIt}: Danno (perforante), contro la preda (+1d8 precisione)`);
        const crit = await press(prey[0], 1);
        expect(crit.formula).toBe(`${attack.damage}+1d8`);
        expect(crit.total).toBe(multipliedTotal(rawTotal(crit), 0, 2));
    });

    // Masterful Companion (19°): «your second hit in a round against your hunted prey deals 2d8 precision damage», il terzo 1d8 (Player Core, masterful hunter)
    it('Masterful Companion: una riga per colpo a segno, nominato nell\'etichetta e nel titolo del tiro', async () => {
        await mount(<PetAttackRolls pet={{ name: 'Lupo' }} attack={{ name: 'Jaws', nameIt: 'Fauci', attackBonus: 30, damageType: 'piercing', damage: '3d8+9', traits: [] }}
            preyPrecision={{ first: '3d8', second: '2d8', third: '1d8' }} level={19} />);
        const prey = [...document.querySelectorAll('.pet-damage-rolls-prey')];
        expect(prey.map(row => row.querySelector('.pet-damage-rolls-label')?.textContent)).toEqual([
            'Contro la preda, 1° colpo a segno (+3d8)', 'Contro la preda, 2° colpo a segno (+2d8)', 'Contro la preda, 3° colpo a segno (+1d8)',
        ]);
        const second = await press(prey[1], 2);
        expect(second.formula).toBe('3d8+9+2d8');
        expect(second.damageFactor).toBe(3);
        expect(second.label).toBe('Lupo - Fauci: Danno triplo (×3) (perforante), contro la preda, 2° colpo a segno (+2d8 precisione)');
    });

    it('senza il vantaggio Precisione: nessuna riga di danno contro la preda', async () => {
        await mount(<PetsPanel character={withPet(createAnimalCompanion('Lupo', 'wolf', 5))} onCharacterUpdate={() => undefined} />);
        expect(document.querySelector('.pet-damage-rolls-prey')).toBeNull();
    });

    // Revisione #716: la finestra del Ranger non passava la Fitta e la Precisione contro la preda, che la linguetta Compagni aveva
    it.each([
        ['edge_precision', '.pet-damage-rolls-prey', 1],
        ['edge_flurry', '.pet-attack-rolls-prey', 1],
    ])('finestra del Ranger (%s): gli attacchi o i danni contro la preda ci sono, come nella linguetta Compagni', async (edge, selector, count) => {
        const character = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Ranger')!.id, level: 5, classSpecializationId: edge,
            feats: [{ featId: COMPANION_FEAT_IDS.ranger.companion, level: 1, source: 'class', slotType: 'class' }],
            rangerCompanion: { companionTypeId: 'wolf', hitPoints: { current: 1, max: 1 } },
        } as unknown as Character);
        await mount(<ClassCompanionPanel character={character} onCharacterUpdate={() => undefined} source="ranger" />);
        expect(document.querySelectorAll(selector)).toHaveLength(count);
        if (edge === 'edge_precision') {
            const attack = resolveCompanion(character, 'ranger')!.combat.attacks[0];
            const roll = await press(document.querySelector('.pet-damage-rolls-prey')!, 0);
            expect(roll.formula).toBe(`${attack.damage}+1d8`);
            expect(roll.label).toContain('contro la preda (+1d8 precisione)');
        }
    });

    it('compagno nella finestra di classe (Ranger) e cavalcatura: stesso tiro dei danni', async () => {
        const character: Character = {
            ...createEmptyCharacter(), level: 5,
            feats: [{ featId: COMPANION_FEAT_IDS.ranger.companion, level: 1, source: 'class' }],
            rangerCompanion: { companionTypeId: 'horse', hitPoints: { current: 1, max: 1 } },
        };
        const companion = resolveCompanion(character, 'ranger')!;
        await mount(<ClassCompanionPanel character={character} onCharacterUpdate={() => undefined} source="ranger" />);
        expect(damageRows()).toHaveLength(companion.combat.attacks.length);
        const roll = await press(damageRows()[0], 1);
        expect(roll.formula).toBe(companion.combat.attacks[0].damage);
        expect(roll.doubled).toBe(true);
    });

    // Apocalypse Rider Dedication, «Special»: un attacco della cavalcatura sale di un dado (menu della carta, `apocalypseAttack`, dal 12°)
    it('cavalcatura dell\'Apocalisse con lo Zoccolo scelto nel menu: il tiro dei danni usa il dado più grande, anche sul critico', async () => {
        const horse = createAnimalCompanion('Cavallo', 'horse', 16);
        const pet = { ...horse, data: { ...horse.data, apocalypseAttack: 'Hoof' } } as Pet;
        const character: Character = {
            ...createEmptyCharacter(), level: 16, pets: [pet],
            feats: [{ featId: 'apocalypse-rider-dedication', level: 12, source: 'class' }],
        };
        expect(calculateCompanionStats(pet as never, character)!.attacks[0].damage).toBe('2d8+7');
        await mount(<PetsPanel character={character} onCharacterUpdate={() => undefined} />);
        expect((await press(damageRows()[0], 0)).formula).toBe('2d8+7');
        const crit = await press(damageRows()[0], 1);
        expect(crit.formula).toBe('2d8+7');
        expect(crit.doubled).toBe(true);
        // senza la scelta il dado resta d6
        const plain: Character = { ...character, pets: [horse] };
        await unmount();
        await mount(<PetsPanel character={plain} onCharacterUpdate={() => undefined} />);
        expect((await press(damageRows()[0], 0)).formula).toBe('2d6+7');
    });

    it('costrutto dell\'Inventore: ogni suo Colpo ha il tiro dei danni', async () => {
        const character = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Inventor')!.id, level: 3,
            classSpecializationId: getClassFeatureByName('Construct Innovation')!.id,
        } as Character);
        const construct = calculateConstructStats(character)!;
        await mount(<InventorModal isOpen onClose={() => undefined} character={character} onCharacterUpdate={() => undefined} initialTab="innovation" />);
        expect(damageRows()).toHaveLength(construct.attacks.length);
        const slam = await press(damageRows()[0], 0);
        expect(slam.formula).toBe(construct.attacks[0].damage);
        expect(slam.label).toContain('Schianto');
        expect(slam.label).toContain('(contundente)');
    });

    // Guns & Gears, Projectile Launcher: «1d4 bludgeoning or piercing damage (you choose when you pick this modification)»
    describe('Lanciatore propulsivo: il tipo di danno si sceglie nel blocco del costrutto', () => {
        const inventor = (inventorConstruct?: Character['inventorConstruct'], mods = [{ name: 'Projectile Launcher', level: 1 }]) => recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Inventor')!.id, level: 3,
            classSpecializationId: getClassFeatureByName('Construct Innovation')!.id, inventorModifications: mods, inventorConstruct,
        } as Character);
        const launcherSelect = () => document.querySelector('select[data-construct-choice="launcher"]') as HTMLSelectElement | null;

        it('menu solo con la modifica; di partenza contundente; la scelta finisce sul costrutto', async () => {
            const updates: Character[] = [];
            await mount(<InventorModal isOpen onClose={() => undefined} character={inventor()} onCharacterUpdate={c => updates.push(c)} initialTab="innovation" />);
            const select = launcherSelect()!;
            expect(select.value).toBe('bludgeoning');
            expect([...select.options].map(o => [o.value, o.textContent])).toEqual([['bludgeoning', 'Contundente'], ['piercing', 'Perforante']]);
            await act(async () => {
                select.value = 'piercing';
                select.dispatchEvent(new Event('change', { bubbles: true }));
            });
            expect(updates.at(-1)!.inventorConstruct).toMatchObject({ launcherDamageType: 'piercing' });
            await unmount();
            await mount(<InventorModal isOpen onClose={() => undefined} character={inventor(undefined, [])} onCharacterUpdate={() => undefined} initialTab="innovation" />);
            expect(launcherSelect()).toBeNull();
        });

        // Guns & Gears: «a range increment of 30 feet». Stessa scritta della stampa (localizeTrait), non un numero senza nome
        it.each([
            ['it', 'Lanciatore +', 'Incremento di gittata 9 m'],
            ['en', 'Launcher +', 'Range Increment 30 ft'],
        ] as const)('la gittata del Lanciatore ha il suo nome (%s)', async (language, name, expected) => {
            await mount(<InventorModal isOpen onClose={() => undefined} character={inventor()} onCharacterUpdate={() => undefined} initialTab="innovation" />, language);
            const row = [...document.querySelectorAll('.inventor-construct li')].find(li => li.textContent!.startsWith(name));
            expect(row?.textContent).toContain(expected);
        });

        // Turret Configuration: si sceglie nello slot del 7°, la forma a torretta è una spunta del blocco del costrutto
        it('Configurazione a Torretta: si sceglie nello slot del 7°, la spunta porta il Lanciatore a 1d6 e 18 m e scrive Immobilizzato', async () => {
            const turretMods = [{ name: 'Projectile Launcher', level: 1 }, { name: 'Turret Configuration', level: 7 }];
            const at7 = (inventorConstruct?: Character['inventorConstruct'], mods = turretMods) => recalculateCharacter({ ...inventor(inventorConstruct, mods), level: 7 });
            const updates: Character[] = [];
            await mount(<InventorModal isOpen onClose={() => undefined} character={at7()} onCharacterUpdate={c => updates.push(c)} initialTab="innovation" />);
            const slots = [...document.querySelectorAll('.inventor-mod-slots select')] as HTMLSelectElement[];
            expect(slots[1].value).toBe('Turret Configuration');
            expect([...slots[1].options].map(o => o.textContent)).toContain('Configurazione a Torretta (liv. 7)');
            expect([...slots[0].options].map(o => o.textContent)).toContain('Lanciaproiettili');
            const launcherRow = () => [...document.querySelectorAll('.inventor-construct li')].find(li => li.textContent!.startsWith('Lanciatore +'))!.textContent!;
            expect(launcherRow()).toContain('Incremento di gittata 9 m) 1d4+1');
            expect(document.querySelector('.inventor-construct')!.textContent).not.toContain('(Immobilizzato)');
            const box = document.querySelector('input[data-construct-choice="turret"]') as HTMLInputElement;
            expect(box.checked).toBe(false);
            await act(async () => { box.click(); });
            expect(updates.at(-1)!.inventorConstruct).toMatchObject({ turretMode: true });
            await unmount();
            await mount(<InventorModal isOpen onClose={() => undefined} character={at7({ turretMode: true })} onCharacterUpdate={() => undefined} initialTab="innovation" />);
            expect(launcherRow()).toContain('Incremento di gittata 18 m) 1d6+1');
            expect(document.querySelector('.inventor-construct')!.textContent).toContain('Velocità 0 m (Immobilizzato)');
            expect((await press(damageRows()[2], 0)).formula).toBe('1d6+1');
        });

        it('Configurazione a Torretta: anche nuoto, scalata e volo restano scritti, a 0 m', async () => {
            const mods = ['Projectile Launcher', 'Amphibious Construction', 'Climbing Limbs', 'Flight Chassis', 'Turret Configuration']
                .map(name => ({ name, level: CONSTRUCT_MODIFICATION_LIST.find(m => m.name === name)!.level }));
            // Flight Chassis è di 15°
            const character = recalculateCharacter({ ...inventor({ turretMode: true }, mods), level: 15 });
            await mount(<InventorModal isOpen onClose={() => undefined} character={character} onCharacterUpdate={() => undefined} initialTab="innovation" />);
            expect(document.querySelector('.inventor-construct')!.textContent).toContain('Velocità 0 m, scalata 0 m, volo 0 m, nuoto 0 m (Immobilizzato)');
        });

        it('Configurazione a Muro: la carta scrive ogni Velocità a 0 m', async () => {
            const mods = ['Amphibious Construction', 'Climbing Limbs', 'Wall Configuration'].map(name => ({ name, level: CONSTRUCT_MODIFICATION_LIST.find(m => m.name === name)!.level }));
            const character = recalculateCharacter({ ...inventor({ wallMode: true }, mods), level: 15 });
            await mount(<InventorModal isOpen onClose={() => undefined} character={character} onCharacterUpdate={() => undefined} initialTab="innovation" />);
            expect(document.querySelector('.inventor-construct')!.textContent).toContain('Velocità 0 m, scalata 0 m, nuoto 0 m (forma a muro)');
        });

        // A muro il costrutto non fa azioni se non tornare normale (Wall Configuration): non colpisce, quindi nessuna riga di Colpo; resta la nota
        it.each([
            ['it', 'a muro', 15, { wallMode: true }, 0],
            ['en', 'a muro', 15, { wallMode: true }, 0],
            ['it', 'a muro con la torretta salvata', 15, { wallMode: true, turretMode: true }, 0],
            ['it', 'a torretta', 15, { turretMode: true }, 3],
            ['it', 'in forma normale', 15, {}, 3],
            ['en', 'in forma normale', 15, { wallMode: false }, 3],
            // la modifica è di 15°: sotto, il muro salvato non vale
            ['it', 'col muro salvato al 14°', 14, { wallMode: true }, 3],
        ] as const)('%s, costrutto %s (livello %i): righe dei Colpi e tiri', async (language, _form, level, state, rows) => {
            const mods = ['Projectile Launcher', 'Turret Configuration', 'Wall Configuration'].map(name => ({ name, level: CONSTRUCT_MODIFICATION_LIST.find(m => m.name === name)!.level }));
            const character = recalculateCharacter({ ...inventor(state, mods), level });
            await mount(<InventorModal isOpen onClose={() => undefined} character={character} onCharacterUpdate={() => undefined} initialTab="innovation" />, language);
            const block = document.querySelector('.inventor-construct')!;
            expect(block.querySelectorAll('.pet-attack-rolls')).toHaveLength(rows);
            expect(block.querySelectorAll('.pet-damage-rolls')).toHaveLength(rows);
            const strikes = language === 'it' ? ['Schianto +', 'Lanciatore +'] : ['Slam +', 'Launcher +'];
            for (const strike of strikes) expect(block.textContent!.includes(strike), strike).toBe(rows > 0);
            const note = language === 'it' ? 'Muro: nessuna azione se non tornare normale' : 'Wall: no actions except turning back';
            expect(block.textContent!.includes(note)).toBe(rows === 0);
        });

        it('Breakthrough e Revolutionary: i controlli compaiono con la modifica, scrivono la scelta e cambiano numeri e Colpi', async () => {
            const mods = [{ name: 'Wonder Gears', level: 1 }, { name: 'Climbing Limbs', level: 7 }, { name: 'Wall Configuration', level: 15 }];
            const at15 = (inventorConstruct?: Character['inventorConstruct'], chosen = mods) => recalculateCharacter({ ...inventor(inventorConstruct, chosen), level: 15 });
            const block = () => document.querySelector('.inventor-construct')!.textContent!;
            const updates: Character[] = [];
            await mount(<InventorModal isOpen onClose={() => undefined} character={at15()} onCharacterUpdate={c => updates.push(c)} initialTab="innovation" />);
            expect(block()).toContain('Velocità 7,5 m, scalata 3 m');
            expect(document.querySelector('[data-construct-mod="Climbing Limbs"]')!.textContent).toContain('Arti da Scalata');
            await act(async () => { (document.querySelector('input[data-construct-choice="wall"]') as HTMLInputElement).click(); });
            expect(updates.at(-1)!.inventorConstruct).toMatchObject({ wallMode: true, turretMode: false });
            expect(document.querySelector('[data-construct-choice="antimagic"]')).toBeNull();
            await unmount();

            const others = [{ name: 'Advanced Weaponry', level: 7 }, { name: 'Antimagic Construction', level: 7 }, { name: 'Runic Keystone', level: 15 }];
            const state = { advancedWeaponry: { attack: 'slam' as const, modification: 'Entangling Form' }, antimagicActive: true, runicRune: 'weapon:flaming', runicDamage: true };
            await mount(<InventorModal isOpen onClose={() => undefined} character={at15(state, others)} onCharacterUpdate={() => undefined} initialTab="innovation" />);
            expect((document.querySelector('select[data-construct-choice="advanced-mod"]') as HTMLSelectElement).value).toBe('Entangling Form');
            expect((document.querySelector('select[data-construct-choice="rune"]') as HTMLSelectElement).value).toBe('weapon:flaming');
            const slam = [...document.querySelectorAll('.inventor-construct li')].find(li => li.textContent!.startsWith('Schianto +'))!.textContent!;
            expect(slam).toContain('Lotta, Sbilanciare, Disarmare');
            expect((await press(damageRows()[0], 0)).formula).toContain('+1d6');
        });

        it('rune d\'armatura nella Chiave di Volta: la spunta della situazione e il tipo di energia scrivono la scelta', async () => {
            const keystone = [{ name: 'Runic Keystone', level: 15 }];
            const at15 = (inventorConstruct: Character['inventorConstruct']) => recalculateCharacter({ ...inventor(inventorConstruct, keystone), level: 15 });
            const updates: Character[] = [];
            await mount(<InventorModal isOpen onClose={() => undefined} character={at15({ runicRune: 'armor:slick' })} onCharacterUpdate={c => updates.push(c)} initialTab="innovation" />);
            const box = document.querySelector('input[data-construct-choice="rune-situation"]') as HTMLInputElement;
            expect(box.parentElement!.textContent).toContain('Scivolosità: per Sfuggire e Stringersi (bonus di oggetto +1 ad Acrobazia)');
            await act(async () => { box.click(); });
            expect(updates.at(-1)!.inventorConstruct).toMatchObject({ runicRune: 'armor:slick', runicSituational: true });
            await unmount();
            await mount(<InventorModal isOpen onClose={() => undefined} character={at15({ runicRune: 'armor:energyResistant', runicEnergy: 'cold' })} onCharacterUpdate={c => updates.push(c)} initialTab="innovation" />);
            expect(document.querySelector('.inventor-construct')!.textContent).toContain('Resistenza 5: Freddo');
            const energy = document.querySelector('select[data-construct-choice="rune-energy"]') as HTMLSelectElement;
            await act(async () => {
                energy.value = 'fire';
                energy.dispatchEvent(new Event('change', { bubbles: true }));
            });
            expect(updates.at(-1)!.inventorConstruct).toMatchObject({ runicEnergy: 'fire' });
        });

        it('senza il Lanciatore la forma a torretta non compare', async () => {
            const character = recalculateCharacter({ ...inventor({ turretMode: true }, []), level: 7 });
            await mount(<InventorModal isOpen onClose={() => undefined} character={character} onCharacterUpdate={() => undefined} initialTab="innovation" />);
            expect(document.querySelector('input[data-construct-choice="turret"]')).toBeNull();
            const slot7 = document.querySelectorAll('.inventor-mod-slots select')[1] as HTMLSelectElement;
            expect([...slot7.options].map(o => o.value)).not.toContain('Turret Configuration');
        });

        it('perforante scelto: il tiro dei danni e la carta del critico del Lanciatore sono perforanti', async () => {
            await mount(<InventorModal isOpen onClose={() => undefined} character={inventor({ launcherDamageType: 'piercing' })} onCharacterUpdate={() => undefined} initialTab="innovation" />);
            expect(launcherSelect()!.value).toBe('piercing');
            const rows = damageRows();
            expect(rows).toHaveLength(3);
            const damage = await press(rows[2], 0);
            expect(damage.formula).toBe('1d4+1');
            expect(damage.label).toContain('Lanciatore');
            expect(damage.label).toContain('(perforante)');
            const attackRow = [...document.querySelectorAll('.pet-attack-rolls')][2] as HTMLElement;
            await act(async () => { (attackRow.querySelector('button') as HTMLButtonElement).click(); });
            expect(api.rolls.at(-1)!.deckAttack).toEqual({ hit: 'piercing', fumble: 'unarmed' });
        });
    });
});
