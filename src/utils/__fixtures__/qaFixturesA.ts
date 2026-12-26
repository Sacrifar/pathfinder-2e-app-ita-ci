/**
 * Fixture QA, sessione A «armi e combattimento» (PG-01…PG-07 della lista QA, docs/report/sf2-qa-fixture.md).
 * I numeri di `check` sono calcolati a mano dalle regole o presi dai report, non dall'output del costruttore. Le caratteristiche le controlla il test per tutte
 * le fixture (aumenti applicati con la regola +2 fino a 18, +1 oltre).
 */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import { qaFeatIs } from './qaFixtureBuilder';
import { getEquippedStrikeItems } from '../strikeData';
import { getArmor, getWeapons } from '../../data/pf2e-loader';
import { getAC } from '../sheetStats';
import { calculateConditionPenalties, getEffectiveConditions } from '../conditionModifiers';

type Check = NonNullable<QaSpec['check']>;
type C = Parameters<Check>[0];

const strikeNames = (c: C) => (getEquippedStrikeItems(c, getWeapons()) as unknown as Array<{ weaponData: { name: string } }>).map(s => s.weaponData.name);
const profOf = (c: C, category: string) => c.weaponProficiencies.find(p => p.category === category)?.proficiency;
const item = (c: C, name: string) => c.equipment.find(i => i.name === name);

export const QA_SPECS_A: QaSpec[] = [
    {
        file: 'Q01-guerriero-arsenale-L12', no: 1, name: 'Arsenale QA L12', cls: 'Fighter', level: 12, freeArchetype: true,
        note: 'PG-01: armi a una/due mani, spunte di danno, presa, Assalto Unito, Presa Agile dello Scudo, Shield Warfare + Everstand Stance',
        feats: [
            { feat: 'Vicious Swing' }, { feat: 'United Assault' }, { feat: 'Agile Shield Grip' }, { feat: 'Everstand Stance' },
            { feat: 'Shield Warfare' }, { feat: 'Brutal Finish' }, { feat: 'Shield Block', slot: 'general' },
        ],
        // F-12: le mani sono 2, lo Scudo d'acciaio equipaggiato ne prende una: impugnata solo la Spada d'arme (+1 striking, 1 mano). Lancia, Spada bastarda (+1 striking) e le altre armi sono in Pronto: per le righe sulla Lancia o sulla Spada bastarda impugnarle dall'Equipaggiamento (le mani contano lo scudo); Balestra, Umbone dello Scudo e Brocchiere nell'inventario; rune striking sulle armi
        items: [
            // niente Spadone, Arco corto e Pugnale: con la Full Plate (4) la scheda sarebbe ingombrata per peso (limite 5 + For = 10)
            { name: 'Lance', kind: 'weapon' }, { name: 'Bastard Sword', kind: 'weapon', runes: { potencyRune: 1, strikingRune: 'striking' } },
            { name: 'Longsword', kind: 'weapon', hands: 1, runes: { potencyRune: 1, strikingRune: 'striking' } }, { name: 'Crossbow', kind: 'weapon' },
            { name: 'Shield Boss', kind: 'weapon' }, // F-12: e' un'arma (Umbone), non un oggetto
            { name: 'Steel Shield', kind: 'shield', equip: true }, { name: 'Buckler', kind: 'shield' }, { name: 'Full Plate', kind: 'armor', equip: true },
        ],
        effective: ['Vicious Swing', 'United Assault', 'Agile Shield Grip', 'Everstand Stance', 'Shield Warfare', 'Brutal Finish', 'Shield Block'],
        check: c => {
            expect(profOf(c, 'martial')).toBe('expert'); // il Guerriero e' esperto nelle armi marziali dal 5°, maestro dal 13°
            expect(item(c, 'Longsword')?.wielded).toEqual({ hands: 1 });
            expect(item(c, 'Lance')?.wielded).toBeUndefined();
            expect(strikeNames(c)).toContain('Longsword');
            expect(c.equippedShield).toBe(item(c, 'Steel Shield')?.id);
            expect(c.encumberedByBulk, 'Q01 non e\' ingombrata per peso').toBeFalsy();
            // la CA coincide con quella che l'app calcola per la Full Plate equipaggiata: 10 + Des (entro il limite) + bonus + competenza (rango + livello)
            const plate = getArmor().find(a => a.name === 'Full Plate')!;
            expect(c.equippedArmor).toBe(plate.id);
            expect(c.armorClass.acBonus).toBe(plate.acBonus);
            expect(c.armorClass.dexCap).toBe(plate.dexCap);
            const rank = { untrained: 0, trained: 2, expert: 4, master: 6, legendary: 8 }[c.armorClass.proficiency] ?? 0;
            const dexMod = Math.floor((c.abilityScores.dex - 10) / 2);
            const expected = 10 + Math.min(dexMod, plate.dexCap) + plate.acBonus + rank + (rank > 0 ? c.level : 0);
            // le penalita' sono quelle vere, come le calcola la scheda (DesktopCharacterLayout): condizioni effettive, comprese quelle da ingombro
            const penalties = calculateConditionPenalties(getEffectiveConditions(c));
            expect(getAC(c, penalties), 'CA di Q01 = 10 + Des (limite) + bonus + competenza').toBe(expected);
        },
    },
    {
        file: 'Q02-guerriero-cavaliere-apocalisse-L14', no: 2, name: 'Cavaliere QA L14', cls: 'Fighter', level: 14, freeArchetype: true,
        note: 'PG-02: Cavalcatura da Giostra (Cavaliere dell\'Apocalisse): spunta nel pannello situazionale; spadone (impugnato a 2 mani), spada d\'arme, Lancia, Balestra (niente Spada bastarda: Volume)',
        feats: [{ feat: 'Apocalypse Rider Dedication', level: 12 }, { feat: 'Jousting Mount', level: 14 }],
        // senza Spada bastarda (quella e' in Q01): con la Full Plate (4) il limite di ingombro (5 + For = 10) sarebbe superato
        items: [{ name: 'Greatsword', kind: 'weapon', hands: 2 }, { name: 'Longsword', kind: 'weapon' }, { name: 'Lance', kind: 'weapon' }, { name: 'Crossbow', kind: 'weapon' }, { name: 'Full Plate', kind: 'armor', equip: true }],
        effective: ['Apocalypse Rider Dedication', 'Jousting Mount'],
        check: c => { expect(c.level).toBe(14); expect(profOf(c, 'martial')).toBe('master'); for (const n of ['Greatsword', 'Longsword', 'Lance', 'Crossbow']) expect(item(c, n), n).toBeDefined(); expect(c.encumberedByBulk).toBeFalsy(); },
    },
    {
        file: 'Q03-guerriero-dinamo-sterling-L12', no: 3, name: 'Dinamo QA L12', cls: 'Fighter', level: 12, freeArchetype: true,
        note: 'PG-03: Dedizione Dinamo Sterling (manuale) + Dinamo Modulare x2 (falce rotante, manganello) + Schianto Stasiano',
        feats: [
            { feat: 'Sterling Dynamo Dedication', choices: ['feature:dynamo:manual-power'] },
            { feat: 'Modular Dynamo', choices: ['rotating-sickle'] }, { feat: 'Modular Dynamo', level: 6, choices: ['extendable-baton'] },
            { feat: 'Stasian Smash' }, { feat: 'Construct Dynamo' }, // F-14: Dinamo Costrutto (12°): tratto magico dell'arma
        ],
        items: [{ name: 'Longsword', kind: 'weapon', hands: 1 }, { name: 'Full Plate', kind: 'armor', equip: true }],
        effective: ['Sterling Dynamo Dedication', 'Modular Dynamo', 'Stasian Smash', 'Construct Dynamo'],
        check: c => {
            expect(strikeNames(c)).toContain('Sterling Dynamo');
            const dyn = (getEquippedStrikeItems(c, getWeapons()) as unknown as Array<{ weaponData: { name: string; damage: string; traits: string[] } }>).find(s => s.weaponData.name === 'Sterling Dynamo')!.weaponData;
            expect(dyn.damage).toBe('1d8'); // configurazione iniziale a controllo manuale: leva di potenza 1d6 + un passo = 1d8 (sf2-modular-dynamo)
            expect(dyn.traits).toContain('modular');
            expect(c.feats.filter(f => qaFeatIs(f, 'Modular Dynamo')).map(f => f.choices?.[0])).toEqual(['rotating-sickle', 'extendable-baton']);
        },
    },
    {
        file: 'Q04-barbaro-guardia-ulfen-L18', no: 4, name: 'Barbaro QA L18', cls: 'Barbarian', level: 18, classKey: 'str', specialization: 'instinct_giant', freeArchetype: true, // F-04: istinto Gigante (Resistenza Furiosa per tipo: contundente 7 a L18)
        note: 'PG-04: Guard\'s Fury (Dedizione Guardia Ulfen), Assalto di Seguito, Raging Thrower; Unstoppable Juggernaut preso a L20 (inattivo a L18)',
        feats: [
            { feat: 'Raging Thrower' }, { feat: 'Ulfen Guard Dedication' }, { feat: "Guard's Fury" }, { feat: 'Follow-Up Assault' },
            { feat: 'Unstoppable Juggernaut', level: 20 },
        ],
        items: [{ name: 'Longsword', kind: 'weapon', hands: 1 }, { name: 'Shortbow', kind: 'weapon' }, { name: 'Javelin', kind: 'weapon' }],
        effective: ['Raging Thrower', 'Ulfen Guard Dedication', "Guard's Fury", 'Follow-Up Assault'],
        inactive: ['Unstoppable Juggernaut'],
        check: c => { expect(c.level).toBe(18); expect(c.feats.find(f => qaFeatIs(f, 'Unstoppable Juggernaut'))?.level).toBe(20); },
    },
    {
        file: 'Q05-monaco-posizioni-L14', no: 5, name: 'Monaco QA L14', cls: 'Monk', level: 14, classKey: 'dex', boosts: ['str', 'dex', 'con', 'wis'], freeArchetype: true,
        note: 'PG-05: Flood Stance + Culvert\'s Collapse, Tiger Stance + Tiger Slash, Dragon Stance + Dragon Roar, Ironblood Stance + Ironblood Surge, One-Inch Punch, bastone',
        feats: [
            { feat: 'Flood Stance' }, { feat: 'Tiger Stance' }, { feat: 'Dragon Stance' }, { feat: "Culvert's Collapse" }, { feat: 'Tiger Slash' }, { feat: 'Dragon Roar' },
            { feat: 'Ironblood Stance' }, { feat: 'Ironblood Surge' }, { feat: 'One-Inch Punch', slot: 'archetype' }, // 8 slot di classe pieni: il 9° va nello slot d'archetipo (Archetipo Gratuito acceso)
            { feat: 'Monastic Weaponry', slot: 'archetype', level: 2 }, // F-02: serve al Bastone per il Pugno da un Pollice (gli 8 slot di classe sono pieni)
        ],
        items: [{ name: 'Staff', kind: 'weapon', hands: 2 }],
        effective: ['Flood Stance', 'Tiger Stance', 'Dragon Stance', "Culvert's Collapse", 'Tiger Slash', 'Dragon Roar', 'Ironblood Stance', 'One-Inch Punch', 'Ironblood Surge', 'Monastic Weaponry'],
        check: c => { expect(c.classKeyAbility).toBe('dex'); expect(profOf(c, 'unarmed')).toBe('master'); }, // il Monaco e' maestro nei colpi senz'armi dal 13°
    },
    {
        file: 'Q06-ladro-presa-L16', no: 6, name: 'Ladro QA L16', cls: 'Rogue', level: 16, classKey: 'dex', boosts: ['dex', 'str', 'con', 'int'], freeArchetype: true,
        note: 'PG-06: Ladro con Katana, Lancia, Spada corta, Arco corto; Minor Magic, Dread Striker, Magical Trickster, Precise Debilitations; Lotta alla Gola',
        feats: [{ feat: 'Minor Magic' }, { feat: 'Dread Striker' }, { feat: 'Magical Trickster' }, { feat: 'Precise Debilitations' }, { feat: 'Execution', customSlot: true },
            { feat: 'Sawtooth Grapple' }, { feat: 'Cutthroat Grapple' }, // F-03: Presa a Sega (L8) e Lotta alla Gola (L16, prerequisito la prima)
        ],
        items: [{ name: 'Katana', kind: 'weapon', hands: 1 }, { name: 'Spear', kind: 'weapon' }, { name: 'Shortsword', kind: 'weapon' }, { name: 'Shortbow', kind: 'weapon' }, { name: 'Leather Armor', kind: 'armor', equip: true }],
        effective: ['Minor Magic', 'Dread Striker', 'Magical Trickster', 'Precise Debilitations', 'Execution', 'Sawtooth Grapple', 'Cutthroat Grapple'],
        check: c => { expect(c.classKeyAbility).toBe('dex'); expect(item(c, 'Katana')?.wielded).toEqual({ hands: 1 }); },
    },
    {
        file: 'Q07-campione-zelo-L16', no: 7, name: 'Campione QA L16', cls: 'Champion', level: 16, classKey: 'str', freeArchetype: true,
        note: 'PG-07: Campione con Strumento di Zelo, Presa Agile dello Scudo, Lancia e spada bastarda',
        feats: [{ feat: 'Agile Shield Grip' }, { feat: 'Instrument of Zeal' }],
        // le mani sono 2 e lo scudo ne prende una: impugnata la Spada bastarda (1 mano); la Lancia e' in Pronto (per 07-xx sulla Lancia impugnarla dall'Equipaggiamento)
        items: [{ name: 'Lance', kind: 'weapon' }, { name: 'Bastard Sword', kind: 'weapon', hands: 1 }, { name: 'Steel Shield', kind: 'shield', equip: true }, { name: 'Full Plate', kind: 'armor', equip: true }],
        effective: ['Agile Shield Grip', 'Instrument of Zeal'],
        check: c => { expect(c.level).toBe(16); expect(strikeNames(c)).toContain('Bastard Sword'); expect(item(c, 'Lance')).toBeDefined(); },
    },
];

// 01-04: variante di Q02 con la Spada bastarda (Q02 non la ha per l'ingombro: qui niente Spadone e niente Lancia, cosi' resta sotto il limite senza dichiarare `encumbered`)
const Q02 = QA_SPECS_A.find(s => s.file.startsWith('Q02-'))!;
QA_SPECS_A.push({
    ...Q02, file: 'Q02b-guerriero-cavaliere-bastarda-L14', no: 151, name: 'Cavaliere Bastarda QA L14',
    note: 'PG-02 (variante, 01-04): Cavalcatura da Giostra con Spada bastarda (2 mani) e Balestra; niente Spadone e Lancia (Volume)',
    items: [{ name: 'Bastard Sword', kind: 'weapon', hands: 2 }, { name: 'Crossbow', kind: 'weapon' }, { name: 'Full Plate', kind: 'armor', equip: true }],
    check: c => { expect(c.level).toBe(14); expect(item(c, 'Bastard Sword')?.wielded).toEqual({ hands: 2 }); expect(item(c, 'Crossbow')).toBeDefined(); expect(c.encumberedByBulk).toBeFalsy(); },
});
