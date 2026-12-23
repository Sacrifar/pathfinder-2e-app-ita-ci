/**
 * Lotto F2: le rune finali di un Colpo (`item.runes` di getEquippedStrikeItems, marcate `runesResolved`) sono risolte UNA volta: Bendaggi per ogni voce di categoria senz'armi
 * (anche un'arma impugnata, Bloodknuckles), rune prese in prestito da Animal Strength (sostituiscono le altre fonti) e rune virtuali di una ItemAlteration (massimo, mai somma).
 * `getStrikeLine(...).weaponRunes` deve essere uguale a `item.runes` (nessuna seconda risoluzione).
 * Non letto: Runic Body (`runes-potency` con valore a formula `ternary(...)`: un effetto, non un oggetto del personaggio).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { classes } from '../data';
import { getFeats, getGear, getWeapons } from '../data/pf2e-loader';
import { buildSheetFacts, evaluateSheetPredicate } from './activeRules';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { HANDWRAPS_ID } from './fistStrike';
import { setAnimalFeature, setAnimalStrengthWeapon } from './rangerFeatEffects';

type Item = { id: string; runes?: unknown; runesResolved?: boolean } & Record<string, unknown>;
const items = (c: Character) => getEquippedStrikeItems(c, getWeapons()) as unknown as Item[];
const line = (c: Character, item: Item) => getStrikeLine(c, item as never, { language: 'en', t: k => k });
const wraps = (runes: Record<string, unknown>) => ({ id: HANDWRAPS_ID, instanceId: 'hw1', name: 'Handwraps of Mighty Blows', quantity: 1, worn: true, invested: true, bulk: 0, runes }) as unknown as EquippedItem;

describe('Bloodknuckles impugnati (arma di categoria senz\'armi) + Bendaggi', () => {
    it('prendono le rune dei Bendaggi: item.runes = weaponRunes = +1 striking', () => {
        // Un'arma senz'armi impugnata SENZA rune proprie (i Bloodknuckles hanno le loro di serie: le rune proprie di una voce vincono sui Bendaggi, come prima)
        const knuckles = getWeapons().find(w => w.category === 'unarmed' && !w.baseRunes)!;
        expect(knuckles, 'arma senz\'armi senza rune di serie').toBeDefined();
        expect(knuckles.category).toBe('unarmed');
        const c = recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 5,
            equipment: [{ id: knuckles.id, instanceId: 'bk1', name: knuckles.name, quantity: 1, worn: true, wielded: { hands: 1 } }, wraps({ potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: ['flaming'] })],
        } as unknown as Character);
        const item = items(c).find(i => i.id === knuckles.id)!;
        expect(item.runesResolved).toBe(true);
        // rune diverse da quelle di serie dei Bloodknuckles: sono quelle dei Bendaggi
        expect(item.runes).toEqual({ potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: ['flaming'] });
        expect(line(c, item).weaponRunes).toEqual(item.runes);
    });
});

// QA giro F, riga 12: i Bloodknuckles (+1 striking wounding di serie) con Bendaggi migliori: la carta prende le rune migliori (+2 greater striking), non solo le proprie
describe('Bloodknuckles con rune di serie + Bendaggi migliori', () => {
    it('la carta prende il set dei Bendaggi (potenza e striking migliori), non una fusione', () => {
        const knuckles = getWeapons().find(w => w.name === 'Bloodknuckles')!;
        expect(knuckles).toBeDefined();
        const c = recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 5,
            equipment: [{ id: knuckles.id, instanceId: 'bk2', name: knuckles.name, quantity: 1, worn: true, invested: true, wielded: { hands: 1 } }, wraps({ potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: [] })],
        } as unknown as Character);
        const item = items(c).find(i => i.id === knuckles.id)!;
        expect(item.runes).toMatchObject({ potencyRune: 2, strikingRune: 'greaterStriking' });
        // un solo set intero (due paia di guanti): senza il wounding dei Bloodknuckles, e la carta avvisa del secondo paio
        expect(JSON.stringify((item.runes as { propertyRunes?: unknown } | undefined)?.propertyRunes ?? [])).not.toContain('wounding');
        expect(line(c, item).weaponRunes).toEqual(item.runes);
        expect(line(c, item).secondGloves).toBe(true);
    });
});

// Revisione #163: l'avviso «secondo paio di guanti» e' per chi ha DAVVERO due oggetti `worngloves` indossati, non per chi porta solo i Bendaggi (Pugno, Colpi concessi)
describe('avviso del secondo paio di guanti, come lo vede il giocatore', () => {
    const knuckles = () => getWeapons().find(w => w.name === 'Bloodknuckles')!;
    const base = (equipment: unknown[]) => recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 5, equipment } as unknown as Character);
    it('un solo paio (Bendaggi): nessun avviso sul Pugno', () => {
        const c = base([wraps({ potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: [] })]);
        const fist = items(c).find(i => (i as { isFist?: boolean }).isFist)!;
        expect(fist).toBeDefined();
        expect(line(c, fist).secondGloves).toBe(false);
    });
    it('Bendaggi + Bloodknuckles indossati: avviso sulla carta dei Bloodknuckles, non sul Pugno', () => {
        const k = knuckles();
        const c = base([{ id: k.id, instanceId: 'bk3', name: k.name, quantity: 1, worn: true, invested: true, wielded: { hands: 1 } }, wraps({ potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: [] })]);
        expect(line(c, items(c).find(i => i.id === k.id)!).secondGloves).toBe(true);
        expect(line(c, items(c).find(i => (i as { isFist?: boolean }).isFist)!).secondGloves).toBe(false);
    });
    it('Bloodknuckles impugnati (wielded, senza worn) con i Bendaggi: avviso, come per la scelta del set di rune', () => {
        const k = knuckles();
        const c = base([{ id: k.id, instanceId: 'bk4', name: k.name, quantity: 1, wielded: { hands: 1 } }, wraps({ potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: [] })]);
        const card = items(c).find(i => i.id === k.id)!;
        expect(card).toBeDefined();
        expect(line(c, card).secondGloves).toBe(true);
    });
    it('Bloodknuckles solo in inventario (né impugnati né indossati) con i Bendaggi: nessuna carta, nessun avviso', () => {
        const k = knuckles();
        const c = base([{ id: k.id, instanceId: 'bk5', name: k.name, quantity: 1, worn: false }, wraps({ potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: [] })]);
        for (const i of items(c)) expect(line(c, i).secondGloves).toBe(false);
    });
});

describe('Animal Strength (Ranger): gli artigli prendono le rune dell\'arma scelta e non le altre', () => {
    it('item.runes = weaponRunes = rune in prestito (i Bendaggi non contano)', () => {
        const ranger = classes.find(c => c.name === 'Ranger')!;
        const sword = getWeapons().find(w => w.name === 'Longsword')!;
        const borrowed = { potencyRune: 2, strikingRune: 'greaterStriking' as const, propertyRunes: ['flaming'] };
        const base = setAnimalFeature(recalculateCharacter({
            ...createEmptyCharacter(), classId: ranger.id, level: 6, classSpecializationId: 'edge_precision',
            feats: [{ featId: 'animal-strength', level: 6, source: 'class', slotType: 'class' }],
        } as unknown as Character), 'claws', true);
        const c = setAnimalStrengthWeapon({
            ...base,
            equipment: [{ id: sword.id, instanceId: 'sw1', name: 'Longsword', quantity: 1, bulk: 1, runes: borrowed } as never, wraps({ potencyRune: 1 })],
        }, 'sw1');
        const claw = items(c).find(i => i.id === 'animal-feature-claw')!;
        expect(claw, 'artiglio di Animal Feature').toBeDefined();
        expect(claw.runesResolved).toBe(true);
        expect(claw.runes).toEqual(borrowed);
        expect(line(c, claw).weaponRunes).toEqual(borrowed);
    });
});

describe('Berserker\'s Cloak: denti e artigli concessi in Furia a un Barbaro senza istinto animale', () => {
    const barbarian = (instinct: string, rage = true): Character => {
        const cloak = getGear().find(g => g.name === "Berserker's Cloak")!;
        return recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Barbarian')!, level: 12, classSpecializationId: instinct,
            ...(rage ? { activeRage: { damageBonus: 2, tempHP: 0, acPenalty: 0 } } : {}),
            equipment: [{ id: cloak.id, name: cloak.name, quantity: 1, worn: true, invested: true }, wraps({ potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: ['flaming'] })],
        } as unknown as Character);
    };
    const expected = { potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: ['flaming'] };

    it('istinto Furia, in Furia: denti e artigli compaiono con le rune dei Bendaggi (item.runes = weaponRunes)', () => {
        const c = barbarian('instinct_fury');
        for (const part of ['jaws', 'claw']) {
            const item = items(c).find(i => i.id.includes(`granted-berserkers-cloak-${part}`));
            expect(item, `${part}; Colpi: ${items(c).map(i => i.id).join(', ')}`).toBeDefined();
            expect(item!.runesResolved).toBe(true);
            expect(item!.runes).toEqual(expected);
            expect(line(c, item!).weaponRunes).toEqual(expected);
        }
    });

    it('istinto animale: i denti del mantello non compaiono (gli attacchi dell\'istinto prendono altre regole); senza Furia nemmeno', () => {
        expect(items(barbarian('instinct_animal')).some(i => i.id.includes('granted-berserkers-cloak'))).toBe(false);
        expect(items(barbarian('instinct_fury', false)).some(i => i.id.includes('granted-berserkers-cloak'))).toBe(false);
        // l'atomo e' deciso: l'istinto della scheda e' `animal`, quindi `not feature:animal-instinct` e' falso
        const facts = buildSheetFacts(barbarian('instinct_animal'));
        expect(facts.rageInstinct).toBe('animal');
        expect(evaluateSheetPredicate({ not: 'feature:animal-instinct' }, facts)).toBe('fail');
        expect(evaluateSheetPredicate({ not: 'feature:animal-instinct' }, buildSheetFacts(barbarian('instinct_fury')))).toBe('pass');
    });

    it('senza Bendaggi: le rune dei denti sono quelle del mantello (+1 striking) in item.runes e in weaponRunes', () => {
        const cloak = getGear().find(g => g.name === "Berserker's Cloak")!;
        const c = recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Barbarian')!, level: 12, classSpecializationId: 'instinct_fury',
            activeRage: { damageBonus: 2, tempHP: 0, acPenalty: 0 },
            equipment: [{ id: cloak.id, name: cloak.name, quantity: 1, worn: true, invested: true }],
        } as unknown as Character);
        const jaws = items(c).find(i => i.id.includes('granted-berserkers-cloak-jaws'))!;
        expect(jaws).toBeDefined();
        expect(jaws.runes).toEqual({ potencyRune: 1, strikingRune: 'striking' });
        expect(line(c, jaws).weaponRunes).toEqual({ potencyRune: 1, strikingRune: 'striking' });
    });

    it('Berserker\'s Cloak (Greater): stessa errata del predicato nel dato caricato, denti e artigli con le rune del Greater (+2 greater striking) e regole di Bestial Rage', () => {
        const greater = getGear().find(g => g.name === "Berserker's Cloak (Greater)")!;
        const strikeRules = (greater.rules ?? []).filter(r => r.key === 'Strike');
        expect(strikeRules).toHaveLength(2);
        for (const r of strikeRules) expect(r.predicate).toEqual(['self:effect:rage', { not: { and: ['feature:animal-instinct', 'feature:bestial-rage'] } }]);
        // anche il mantello base
        for (const r of (getGear().find(g => g.name === "Berserker's Cloak")!.rules ?? []).filter(x => x.key === 'Strike')) expect(JSON.stringify(r.predicate)).toContain('feature:bestial-rage');
        const build = (spec: Partial<Character>): Character => recalculateCharacter({
            ...createEmptyCharacter(), level: 19, activeRage: { damageBonus: 2, tempHP: 0, acPenalty: 0 },
            equipment: [{ id: greater.id, name: greater.name, quantity: 1, worn: true, invested: true }], ...spec,
        } as unknown as Character);
        const fury = build({ classId: getClassIdByName('Barbarian')!, classSpecializationId: 'instinct_fury' });
        for (const part of ['jaws', 'claw']) {
            const item = items(fury).find(i => i.id.includes(`granted-berserkers-cloak-greater-${part}`))!;
            expect(item, `${part} del Greater; Colpi: ${items(fury).map(i => i.id).join(', ')}`).toBeDefined();
            // Greater: «+2 weapon potency rune and a greater striking rune» (il +3 major e' solo con istinto animale e Bestial Rage, sui suoi attacchi)
            expect(item.runes).toEqual({ potencyRune: 2, strikingRune: 'greaterStriking' });
            expect(line(fury, item).weaponRunes).toEqual({ potencyRune: 2, strikingRune: 'greaterStriking' });
        }
        // Barbaro animale (Bestial Rage dal 1°): nessun dente del Greater; Dedizione animale senza Instinct Ability: i denti ci sono
        expect(items(build({ classId: getClassIdByName('Barbarian')!, classSpecializationId: 'instinct_animal' })).some(i => i.id.includes('granted-berserkers-cloak'))).toBe(false);
        const dedication = getFeats().find(f => f.name === 'Barbarian Dedication')!;
        const dedicated = build({ classId: getClassIdByName('Fighter')!, feats: [{ featId: dedication.rawId, level: 2, source: 'class', slotType: 'class', choices: ['animal'] }] as never });
        expect(items(dedicated).some(i => i.id.includes('granted-berserkers-cloak-greater-jaws'))).toBe(true);
    });

    it('Guerriero con la Dedizione da Barbaro (istinto Furia scelto), in Furia, con il mantello: i denti compaiono; con istinto animale no', () => {
        const cloak = getGear().find(g => g.name === "Berserker's Cloak")!;
        const dedication = getFeats().find(f => f.name === 'Barbarian Dedication')!;
        const fighter = (pick: string, asSlug: boolean): Character => recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 12,
            feats: [{ featId: asSlug ? dedication.id : dedication.rawId, level: 2, source: 'class', slotType: 'class', choices: [pick] }],
            activeRage: { damageBonus: 2, tempHP: 0, acPenalty: 0 },
            equipment: [{ id: cloak.id, name: cloak.name, quantity: 1, worn: true, invested: true }],
        } as unknown as Character);
        for (const asSlug of [true, false]) {
            const c = fighter('fury', asSlug);
            expect(buildSheetFacts(c).rageInstinct).toBe('fury');
            expect(items(c).some(i => i.id.includes('granted-berserkers-cloak-jaws')), `featId come ${asSlug ? 'slug' : '_id'}`).toBe(true);
        }
        // istinto animale ma senza Instinct Ability: nessuna Bestial Rage, quindi il mantello da' i denti («animal instinct AND the bestial rage instinct ability»)
        const animal = fighter('animal', true);
        expect(buildSheetFacts(animal).rageInstinct).toBe('animal');
        expect(buildSheetFacts(animal).bestialRage).toBe(false);
        expect(items(animal).some(i => i.id.includes('granted-berserkers-cloak-jaws'))).toBe(true);
    });

    it('Guerriero dedicato con istinto animale E Instinct Ability (Bestial Rage): niente denti del mantello; sotto il livello dell\'abilita\' li ha', () => {
        const cloak = getGear().find(g => g.name === "Berserker's Cloak")!;
        const dedication = getFeats().find(f => f.name === 'Barbarian Dedication')!;
        const ability = getFeats().find(f => f.name === 'Instinct Ability')!;
        const withAbility = (level: number, asSlug: boolean): Character => recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level,
            feats: [
                { featId: asSlug ? dedication.id : dedication.rawId, level: 2, source: 'class', slotType: 'class', choices: ['animal'] },
                { featId: asSlug ? ability.id : ability.rawId, level: 6, source: 'class', slotType: 'class' },
            ],
            activeRage: { damageBonus: 2, tempHP: 0, acPenalty: 0 },
            equipment: [{ id: cloak.id, name: cloak.name, quantity: 1, worn: true, invested: true }],
        } as unknown as Character);
        for (const asSlug of [true, false]) {
            const c = withAbility(12, asSlug);
            expect(buildSheetFacts(c).bestialRage, `featId come ${asSlug ? 'slug' : '_id'}`).toBe(true);
            expect(items(c).some(i => i.id.includes('granted-berserkers-cloak'))).toBe(false);
        }
        expect(buildSheetFacts(withAbility(5, true)).bestialRage).toBe(false);
        expect(items(withAbility(5, true)).some(i => i.id.includes('granted-berserkers-cloak-jaws'))).toBe(true);
        // il Barbaro con istinto animale ha Bestial Rage dal 1° livello (istinto della classe)
        expect(buildSheetFacts(barbarian('instinct_animal')).bestialRage).toBe(true);
    });
});
