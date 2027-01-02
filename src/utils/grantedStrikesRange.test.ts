/**
 * Colpi concessi con una gittata propria (regola `Strike` con `range`): audit della gittata, lacune trovate dalla sonda su getRuleGrantedStrikes.
 *  (a) una regola Strike senza baseType, slug ne' label non generava nessun Colpo (`if (!key) return null`): Seedpod, Energy Beam, Foxfire, Core Cannon,
 *      Throwing Shield. La chiave ora viene dal nome della sorgente.
 *  (b) `range: { max: N }` (un MASSIMO di gittata, senza incrementi) era letto come incremento (incremento N, massimo 6N, penalita' per incremento):
 *      Sprite's Spark, Wild Witch's Armaments (aculei), Scalding Spit, Rod of Razors. Ora il Colpo porta `rangeIsMax` e la scheda mostra solo il massimo.
 * Numeri verificati su JSON e manuali: Seedpod 1d4 contundente incremento 30; Energy Beam 1d4 fuoco incremento 20; Foxfire 1d4 gruppo fionda, gittata massima 20;
 * Core Cannon 3d8 fuoco (4d8 al 20°) incremento 120; Throwing Shield arma marziale da lancio 1d6 contundente, lanciata 20 ft; Sprite's Spark gittata
 * massima 20; aculei 1d4 perforante gittata 15 ft, gruppo dardo; Scalding Spit gittata 30 ft; Rod of Razors flechette massimo 100.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { ancestries } from '../data';
import { getFeats, getGear, getHeritages, getShields, getWeapons, type LoadedWeapon } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getRuleGrantedStrikes, grantedStrikeFromRule } from './grantedUnarmedStrikes';
import { buildWeaponRangeRoll, getWeaponRange } from './weaponRange';
import { isRangedWeapon } from './weaponIsRanged';
import { getWeaponProficiencyRankForWeapon } from './weaponFamiliarity';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { hasAutoCriticalSpecialization } from './monkStrikeAlterations';
import { getShieldDisplayStats } from './shieldStats';
import { hasThrowingShieldFitted } from './throwingShield';
import { getFistWeapon } from './fistStrike';
import { buildWeaponStrikeViews } from './weaponStrikeView';

const featEntry = (name: string, choice?: string, level?: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return {
        featId: f.rawId || f.id, level: level ?? (Number(f.level) || 1), source: 'ancestry', slotType: 'ancestry',
        ...(choice ? { choices: [choice], choiceMap: { damage: choice, 'witchs-armaments': choice } } : {}),
    } as CharacterFeat;
};
const shieldId = (name: string): string => {
    const s = getShields().find(x => x.name === name);
    if (!s) throw new Error(`shield ${name} not found`);
    return s.id;
};
const build = (opts: { ancestry?: string; heritage?: string; cls?: string; level?: number; feats?: CharacterFeat[]; items?: string[]; shield?: string; over?: Partial<Character> } = {}): Character => {
    const a = opts.ancestry ? ancestries.find(x => x.name === opts.ancestry) : undefined;
    if (opts.ancestry && !a) throw new Error(`ancestry ${opts.ancestry} not found`);
    const h = opts.heritage ? getHeritages().find(x => x.name === opts.heritage) : undefined;
    if (opts.heritage && !h) throw new Error(`heritage ${opts.heritage} not found`);
    const equipment = (opts.items ?? []).map(name => {
        const item = [...getGear(), ...getWeapons()].find(x => x.name === name);
        if (!item) throw new Error(`item ${name} not found`);
        return { id: item.id, name: item.name, quantity: 1, worn: true, invested: true, wielded: true };
    });
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName(opts.cls ?? 'Fighter')!, level: opts.level ?? 5, ancestryId: a?.id, heritageId: h?.id,
        feats: opts.feats ?? [], equipment, ...(opts.shield ? { equippedShield: shieldId(opts.shield) } : {}), ...opts.over,
    } as unknown as Character);
};
const strikes = (c: Character) => getRuleGrantedStrikes(c);
const only = (c: Character, id: string): LoadedWeapon => {
    const found = strikes(c).filter(w => w.id === id);
    expect(found, `Colpi con id ${id} tra ${strikes(c).map(s => s.id).join(', ')}`).toHaveLength(1);
    return found[0];
};
const featRule = (name: string) => (getFeats().find(f => f.name === name)!.rules as Array<Record<string, unknown>>).find(r => r.key === 'Strike')!;

describe('(a) una regola Strike senza baseType, slug ne\' label genera il Colpo con la chiave dal nome della sorgente', () => {
    it('Seedpod (Leshy): 1d4 contundente, incremento 30 ft, Baccello', () => {
        const w = only(build({ ancestry: 'Leshy', feats: [featEntry('Seedpod')] }), 'granted-seedpod-seedpod');
        expect([w.name, w.nameIt, w.damage, w.damageType, w.category, w.range]).toEqual(['Seedpod', 'Baccello', '1d4', 'bludgeoning', 'unarmed', 30]);
        expect(w.rangeIsMax).toBeUndefined();
        expect(w.traits).toContain('unarmed');
    });

    it('Seedpod ed Energy Beam non sono in nessun gruppo: «non aggiungono la specializzazione critica» (un Monaco 5° la darebbe a un Colpo del gruppo rissa)', () => {
        const monk = (ancestry: string, feat: string) => build({ ancestry, cls: 'Monk', level: 5, feats: [featEntry(feat)] });
        const seed = only(monk('Leshy', 'Seedpod'), 'granted-seedpod-seedpod');
        const beam = only(monk('Automaton', 'Energy Beam'), 'granted-energy-beam-energy-beam');
        expect([seed.group, beam.group]).toEqual(['', '']);
        expect(hasAutoCriticalSpecialization(monk('Leshy', 'Seedpod'), seed)).toBe(false);
        expect(hasAutoCriticalSpecialization(monk('Automaton', 'Energy Beam'), beam)).toBe(false);
        // controllo: un Colpo del gruppo rissa (il Pugno) la riceve, quindi il test non e' vuoto
        expect(hasAutoCriticalSpecialization(monk('Leshy', 'Seedpod'), getFistWeapon(monk('Leshy', 'Seedpod')))).toBe(true);
    });

    it('Energy Beam (Automa): 1d4 fuoco, incremento 20 ft', () => {
        const w = only(build({ ancestry: 'Automaton', feats: [featEntry('Energy Beam')] }), 'granted-energy-beam-energy-beam');
        expect([w.name, w.nameIt, w.damage, w.damageType, w.range]).toEqual(['Energy Beam', 'Raggio di Energia', '1d4', 'fire', 20]);
        expect(w.rangeIsMax).toBeUndefined();
    });

    it('Foxfire (Kitsune): 1d4 del tipo scelto, gruppo fionda, magico, gittata MASSIMA 20 ft', () => {
        const w = only(build({ ancestry: 'Kitsune', feats: [featEntry('Foxfire', 'fire')] }), 'granted-foxfire-foxfire');
        expect([w.name, w.nameIt, w.damage, w.damageType, w.group, w.range, w.rangeIsMax]).toEqual(['Foxfire', 'Fuoco Volpino', '1d4', 'fire', 'sling', 20, true]);
        expect(w.traits).toEqual(expect.arrayContaining(['unarmed', 'magical']));
    });

    it('Core Cannon (Automa, 17°): 3d8 fuoco, 4d8 al 20° (formula sul livello), incremento 120 ft; sulla scheda c\'e\' solo con l\'opzione core-cannon', () => {
        // L'opzione `core-cannon` la da' l'effetto «Effect: Core Cannon» (forma a cannone), che non e' nella libreria degli effetti: sulla scheda il Colpo
        // non compare mai (predicato non soddisfatto); la regola, con l'opzione, produce il Colpo giusto
        const off = build({ ancestry: 'Automaton', level: 17, feats: [featEntry('Core Cannon')] });
        expect(strikes(off).filter(w => w.id.includes('core-cannon'))).toHaveLength(0);
        const at = (level: number) => grantedStrikeFromRule(featRule('Core Cannon'), 'core-cannon', {}, level)!;
        expect([at(17).id, at(17).name, at(17).nameIt, at(17).damage, at(17).damageType, at(17).range]).toEqual(['granted-core-cannon-core-cannon', 'Core Cannon', 'Cannone del Nucleo', '3d8', 'fire', 120]);
        expect(at(20).damage).toBe('4d8');
    });

    it('Throwing Shield (oggetto indossato): arma MARZIALE da lancio, 1d6 contundente, gruppo scudo, incremento 20 ft', () => {
        const c = build({ items: ['Throwing Shield'], shield: 'Buckler' });
        const w = only(c, 'granted-throwing-shield-throwing-shield');
        expect([w.name, w.nameIt, w.damage, w.damageType, w.group, w.category, w.range]).toEqual(['Throwing Shield', 'Scudo da Lancio', '1d6', 'bludgeoning', 'shield', 'martial', 20]);
        expect(w.traits).toContain('thrown');
        // la competenza e' quella delle armi marziali (come una spada lunga), non quella a mani nude: un Mago e' addestrato a mani nude, non nelle marziali
        const wizard = build({ cls: 'Wizard', items: ['Throwing Shield'], shield: 'Buckler' });
        const shield = only(wizard, 'granted-throwing-shield-throwing-shield');
        const rank = (weapon: LoadedWeapon) => getWeaponProficiencyRankForWeapon(wizard, weapon);
        expect(rank(shield)).toBe(rank(getWeapons().find(x => x.name === 'Longsword')!));
        expect(rank(shield)).not.toBe(rank({ ...shield, category: 'unarmed' }));
        // senza l'oggetto nessun Colpo
        expect(strikes(build()).filter(s => s.id.includes('throwing-shield'))).toHaveLength(0);
    });

    it('Throwing Shield: il Colpo e\' lo scudo lanciato, quindi serve uno scudo imbracciato che non sia a torre: senza scudo e con lo Scudo a Torre nessun Colpo', () => {
        const id = 'granted-throwing-shield-throwing-shield';
        const has = (c: Character) => strikes(c).some(s => s.id === id);
        expect(has(build({ items: ['Throwing Shield'] }))).toBe(false); // l'adjustment da solo: nessuno scudo
        expect(has(build({ items: ['Throwing Shield'], shield: 'Tower Shield' }))).toBe(false); // «non uno scudo a torre»
        expect(has(build({ items: ['Throwing Shield'], shield: 'Buckler' }))).toBe(true);
        expect(has(build({ items: ['Throwing Shield'], shield: 'Steel Shield' }))).toBe(true);
        expect(has(build({ shield: 'Buckler' }))).toBe(false); // lo scudo senza l'adjustment
    });

    it('la gittata arriva alla finestra: incremento 30 / 20 con la scelta 1-6 (le armi con un incremento), massimo 6 incrementi', () => {
        const seed = only(build({ ancestry: 'Leshy', feats: [featEntry('Seedpod')] }), 'granted-seedpod-seedpod');
        const c = build({ ancestry: 'Leshy', feats: [featEntry('Seedpod')] });
        expect(getWeaponRange(c, seed)).toMatchObject({ base: 30, increment: 30, max: 180 });
        expect(buildWeaponRangeRoll(c, seed)?.incrementFt).toBe(30);
        expect(isRangedWeapon(seed)).toBe(true);
    });
});

describe('il percorso vero del pannello armi e della finestra dei dadi', () => {
    const abilities = (str: number, dex: number) => ({ abilityBaseScores: { str, dex, con: 10, int: 10, wis: 10, cha: 10 } });
    const rowOf = (c: Character, id: string) => {
        const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id === id)!;
        expect(item, `riga ${id}`).toBeDefined();
        return getStrikeLine(c, item, { language: 'en', t: k => k });
    };
    const viewsOf = (c: Character, w: LoadedWeapon) => buildWeaponStrikeViews(c, w, { id: w.id, instanceId: 'x', quantity: 1, wielded: true } as unknown as EquippedItem, false, () => '');

    it('Seedpod e` un Colpo a distanza: l\'attacco usa la Destrezza (come il Pugno con la Forza), il danno non aggiunge la Forza', () => {
        const dex = build({ ancestry: 'Leshy', feats: [featEntry('Seedpod')], over: abilities(10, 18) });
        const str = build({ ancestry: 'Leshy', feats: [featEntry('Seedpod')], over: abilities(18, 10) });
        const id = 'granted-seedpod-seedpod';
        // stessa competenza del Pugno (senz'armi): la differenza e' solo la caratteristica. Il Pugno e' accurato (Destrezza o Forza, la migliore): con Destrezza 18 sono pari;
        // con Forza 18 e Destrezza 10 il Pugno prende +4 e il Seedpod (a distanza: sempre Destrezza) 0
        expect(rowOf(dex, id).baseAttackBonus).toBe(rowOf(dex, 'fist').baseAttackBonus);
        expect(rowOf(dex, id).baseAttackBonus).toBeGreaterThanOrEqual(4);
        expect(rowOf(str, id).baseAttackBonus - rowOf(str, 'fist').baseAttackBonus).toBe(-4);
        expect(rowOf(str, id).damageText).toMatch(/^1d4(?!\s*\+)/);
    });

    it('Throwing Shield: non si monta su uno scudo temporaneo (la Barriera di Luce Solida di un Brocchiere di Luce Solida): nessun Colpo e nessuna Durezza in meno', () => {
        const temporary = getShields().find(s => s.temporary)!;
        expect(temporary, 'uno scudo temporaneo nei dati').toBeDefined();
        const c = build({ items: ['Throwing Shield'], over: { equippedShield: temporary.id } });
        expect(strikes(c).some(s => s.id.includes('throwing-shield'))).toBe(false);
        expect(hasThrowingShieldFitted(c)).toBe(false);
        expect(getShieldDisplayStats(c, temporary, undefined).hardness).toBe(temporary.hardness);
    });

    it('Throwing Shield: «reducing its Hardness by 1»: la Durezza dello scudo imbracciato scende di 1 con l\'adjustment e non sotto 0; senza adjustment, o su uno scudo a torre, invariata', () => {
        const hardness = (c: Character, name: string) => {
            const shield = getShields().find(s => s.name === name)!;
            return getShieldDisplayStats(c, shield, undefined).hardness;
        };
        const plain = build({ shield: 'Steel Shield' });
        const fitted = build({ items: ['Throwing Shield'], shield: 'Steel Shield' });
        expect(hardness(plain, 'Steel Shield')).toBeGreaterThan(0);
        expect(hardness(fitted, 'Steel Shield')).toBe(hardness(plain, 'Steel Shield') - 1);
        // lo scudo a torre non lo monta: Durezza invariata (e nessun Colpo)
        const tower = build({ items: ['Throwing Shield'], shield: 'Tower Shield' });
        expect(hardness(tower, 'Tower Shield')).toBe(hardness(build({ shield: 'Tower Shield' }), 'Tower Shield'));
        // un'altro scudo non equipaggiato non cambia
        expect(getShieldDisplayStats(fitted, getShields().find(s => s.name === 'Buckler')!, undefined).hardness).toBe(getShields().find(s => s.name === 'Buckler')!.hardness);
        // mai sotto 0
        expect(getShieldDisplayStats(fitted, { id: fitted.equippedShield!, hardness: 0, maxHp: 10 }, undefined).hardness).toBe(0);
    });

    it('Throwing Shield: arma marziale da lancio: competenza marziale (un Mago non e\' addestrato), attacco con la Destrezza, danno con la Forza intera', () => {
        const c = build({ cls: 'Wizard', items: ['Throwing Shield'], shield: 'Buckler', over: abilities(18, 18) });
        const line = rowOf(c, 'granted-throwing-shield-throwing-shield');
        expect(line.baseAttackBonus).toBe(4); // Destrezza +4, marziale non addestrato (nessun livello): non il +11 di un attacco a mani nude
        expect(line.damageText).toMatch(/1d6\s*\+\s*4/); // arma da lancio: Forza intera
    });

    it('la finestra: il Seedpod ha la scelta dell\'incremento (30 ft); Sprite\'s Spark, gli aculei e la Rod of Razors no (solo il massimo)', () => {
        const seed = build({ ancestry: 'Leshy', feats: [featEntry('Seedpod')] });
        expect(viewsOf(seed, only(seed, 'granted-seedpod-seedpod')).range).toMatchObject({ incrementFt: 30 });
        const sprite = build({ ancestry: 'Sprite', heritage: 'Firefly Sprite', feats: [featEntry("Sprite's Spark")] });
        expect(viewsOf(sprite, strikes(sprite).find(s => s.id.includes('sprites-spark'))!).range).toBeUndefined();
        const witch = build({ cls: 'Witch', level: 6, feats: [featEntry('Witch\'s Armaments', 'hair'), featEntry('Wild Witch\'s Armaments', undefined, 6)] });
        expect(viewsOf(witch, strikes(witch).find(s => s.id.includes('quills'))!).range).toBeUndefined();
        const rod = build({ items: ['Rod of Razors'], level: 15 });
        expect(viewsOf(rod, only(rod, 'granted-rod-of-razors-flechette')).range).toBeUndefined();
    });
});

describe('i Colpi concessi con un incremento e un nome (che gia\' funzionavano): ognuno col suo incremento, mai un massimo', () => {
    const inc = (w: LoadedWeapon | null | undefined) => [w?.range, w?.rangeIsMax];
    it('Venom Glands (oggetto indossato): incremento 10 ft, massimo 60', () => {
        const c = build({ items: ['Venom Glands'] });
        const w = strikes(c).find(s => s.id.includes('venom-glands'))!;
        expect(inc(w)).toEqual([10, undefined]);
        expect(getWeaponRange(c, w)).toMatchObject({ increment: 10, max: 60 });
    });
    it('Caustic Nectar (talento): incremento 20 ft; Spined Azarketi (retaggio): incremento 10 ft; Hooded Nagaji (retaggio): incremento 10 ft', () => {
        expect(inc(strikes(build({ feats: [featEntry('Caustic Nectar')] })).find(s => s.id.includes('nectar')))).toEqual([20, undefined]);
        expect(inc(strikes(build({ ancestry: 'Azarketi', heritage: 'Spined Azarketi' })).find(s => s.id.includes('spine')))).toEqual([10, undefined]);
        expect(inc(strikes(build({ ancestry: 'Nagaji', heritage: 'Hooded Nagaji' })).find(s => s.id.includes('venom-spit')))).toEqual([10, undefined]);
    });
    it('Fey Ascension (scelta Driade, dalla regola vera): incremento 20 ft', () => {
        expect(inc(grantedStrikeFromRule(featRule('Fey Ascension'), 'fey-ascension', {}, 9))).toEqual([20, undefined]);
    });
});

describe('(a) nessun Colpo doppio e nessuno in piu\' dove non serve', () => {
    it('le sorgenti che gia\' funzionavano danno lo stesso Colpo, uno solo', () => {
        const spit = strikes(build({ ancestry: 'Goblin', feats: [featEntry('Venom Spit')] })).map(s => s.id);
        expect(spit.filter(id => id.includes('venom-spit'))).toEqual(['granted-venom-spit-venom-spit']);
        const nagaji = strikes(build({ ancestry: 'Nagaji', heritage: 'Hooded Nagaji' })).map(s => s.id);
        expect(nagaji.filter(id => id.includes('venom-spit'))).toHaveLength(1);
        const witch = strikes(build({ cls: 'Witch', level: 6, feats: [featEntry('Witch\'s Armaments', 'hair'), featEntry('Wild Witch\'s Armaments', undefined, 6)] })).map(s => s.id);
        expect(witch.filter(id => id.includes('quills'))).toHaveLength(1);
        expect(witch.filter(id => id.includes('hair'))).toHaveLength(1);
    });

    // V02-c: la premessa di prima («la Torcia è già un'arma») non era vera: nel catalogo delle armi non c'è nessuna Torcia (è equipaggiamento) e impugnata non aveva nessun Colpo.
    // Ora le sue due regole (accesa / spenta, `otherTags: improvised`) danno UN Colpo improvvisato; il pugno della Pozione resta il Pugno
    it('la Torcia (regole Strike senza nome ne\' gittata, improvvisata) da\' un solo Colpo; la Pozione di Pugno di Pietra non ne da\' uno in piu\': il pugno e\' il Pugno', () => {
        expect(getWeapons().some(w => /torch/i.test(w.name))).toBe(false);
        const torch = build({ items: ['Torch'] });
        expect(strikes(torch).filter(s => /torch/i.test(s.id))).toHaveLength(1);
        const potion = build({ items: ['Stone Fist Elixir'] });
        expect(strikes(potion).filter(s => /stone-fist/i.test(s.id))).toHaveLength(0);
    });

    it('su tutti i dati: una regola Strike senza nome genera il Colpo SOLO se ha una gittata o è improvvisata (la Torcia); senza gittata (Pozione di Pugno di Pietra) resta fuori', () => {
        const sources = [...getFeats(), ...getHeritages(), ...getGear(), ...getWeapons()] as Array<{ name: string; id: string; rules?: Array<Record<string, unknown>> }>;
        const generated: string[] = [];
        const skipped: string[] = [];
        for (const s of sources) {
            for (const r of s.rules ?? []) {
                if (r.key !== 'Strike' || r.fist === true) continue;
                const labelTail = typeof r.label === 'string' ? r.label.split('.').pop() : '';
                if (r.baseType || r.slug || labelTail) continue; // le regole con un nome non sono cambiate
                const slug = s.name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
                const w = grantedStrikeFromRule(r, slug, {}, 20);
                const range = r.range as { increment?: number; max?: number } | null | undefined;
                const hasRange = typeof range?.increment === 'number' || typeof range?.max === 'number';
                const improvised = Array.isArray(r.otherTags) && (r.otherTags as unknown[]).includes('improvised');
                (w ? generated : skipped).push(`${s.name}${hasRange ? ' [gittata]' : improvised ? ' [improvvisata]' : ''}`);
                // la regola senza gittata mai un Colpo (salvo l'arma improvvisata); con gittata il Colpo c'e' (se il danno e' un dato valido)
                if (!hasRange && !improvised) expect(w, `${s.name} senza gittata non deve generare un Colpo`).toBeNull();
            }
        }
        // la Torcia ha due regole (accesa / spenta): un Colpo solo, la riga compare una volta
        expect([...new Set(generated)].sort()).toEqual(['Core Cannon [gittata]', 'Energy Beam [gittata]', 'Foxfire [gittata]', 'Seedpod [gittata]', 'Throwing Shield [gittata]', 'Torch [improvvisata]']);
        expect(skipped.every(n => !n.includes('[gittata]'))).toBe(true);
    });

    it('i dadi a formula: solo quelli sul livello del personaggio (Core Cannon); una formula sull\'oggetto (Moon Frenzy, `@item.level`) o che vale 0 non da\' nessun Colpo, come prima', () => {
        // Scansione di tutte le regole Strike dei dati (cartelle del personaggio): l'unica con dadi a formula e a gittata e' Core Cannon; Moon Frenzy (effetto di incantesimo) ha due regole con `@item.level`
        const moon = { key: 'Strike', baseType: 'claw', category: 'unarmed', damage: { base: { damageType: 'slashing', dice: 'ternary(gte(@item.level, 10), 4, ternary(gte(@item.level, 6), 3, 2))', die: 'd8' } } };
        expect(grantedStrikeFromRule(moon, 'moon-frenzy', {}, 10)).toBeNull();
        const zero = { key: 'Strike', slug: 'zero', category: 'unarmed', damage: { base: { damageType: 'fire', dice: 'ternary(lt(@actor.level,20),0,0)', die: 'd6' } } };
        expect(grantedStrikeFromRule(zero, 'zero', {}, 10)).toBeNull();
        const level = { key: 'Strike', slug: 'level', category: 'unarmed', damage: { base: { damageType: 'fire', dice: 'ternary(lt(@actor.level,20),2,3)', die: 'd6' } } };
        expect([grantedStrikeFromRule(level, 'level', {}, 10)!.damage, grantedStrikeFromRule(level, 'level', {}, 20)!.damage]).toEqual(['2d6', '3d6']);
    });

    it('un personaggio senza nessuna di queste sorgenti non ha Colpi concessi con gittata', () => {
        expect(strikes(build()).filter(s => (s.range ?? 0) > 0)).toEqual([]);
    });
});

describe('(b) range.max (massimo di gittata) distinto dall\'incremento', () => {
    it('Sprite\'s Spark (Spiritello): massimo 20 ft, nessun incremento: getWeaponRange mostra solo il massimo, nessuna scelta di incremento', () => {
        const c = build({ ancestry: 'Sprite', heritage: 'Firefly Sprite', feats: [featEntry("Sprite's Spark")] });
        const w = strikes(c).find(s => s.id.includes('sprites-spark'))!;
        expect(w, `Colpi: ${strikes(c).map(s => s.id).join(', ')}`).toBeDefined();
        expect([w.range, w.rangeIsMax]).toEqual([20, true]);
        expect(getWeaponRange(c, w)).toMatchObject({ base: null, increment: null, max: 20 });
        expect(buildWeaponRangeRoll(c, w)).toBeUndefined();
        expect(isRangedWeapon(w)).toBe(true);
    });

    it('Wild Witch\'s Armaments: gli aculei hanno gittata massima 15 ft (gruppo dardo), non un incremento 15', () => {
        const c = build({ cls: 'Witch', level: 6, feats: [featEntry('Witch\'s Armaments', 'hair'), featEntry('Wild Witch\'s Armaments', undefined, 6)] });
        const q = strikes(c).find(s => s.id.includes('quills'))!;
        expect([q.damage, q.damageType, q.group, q.range, q.rangeIsMax]).toEqual(['1d4', 'piercing', 'dart', 15, true]);
        expect(getWeaponRange(c, q)).toMatchObject({ base: null, increment: null, max: 15 });
        expect(buildWeaponRangeRoll(c, q)).toBeUndefined();
    });

    it('Rod of Razors (oggetto): la flechette ha gittata massima 100 ft, arma marziale, gruppo dardo; non incremento 100 / massimo 600', () => {
        const c = build({ items: ['Rod of Razors'], level: 15 });
        const f = strikes(c).find(s => s.id === 'granted-rod-of-razors-flechette')!;
        expect(f).toBeDefined();
        expect([f.range, f.rangeIsMax, f.category, f.group]).toEqual([100, true, 'martial', 'dart']);
        expect(getWeaponRange(c, f)).toMatchObject({ base: null, increment: null, max: 100 });
        expect(buildWeaponRangeRoll(c, f)).toBeUndefined();
    });

    it('Far Shot non raddoppia un massimo (non ci sono incrementi): resta 20; raddoppia invece l\'incremento di un Colpo con incremento', () => {
        const farShot = featEntry('Far Shot', undefined, 1);
        const sprite = build({ ancestry: 'Sprite', heritage: 'Firefly Sprite', feats: [featEntry("Sprite's Spark"), farShot] });
        const spark = strikes(sprite).find(s => s.id.includes('sprites-spark'))!;
        expect(getWeaponRange(sprite, spark)).toMatchObject({ increment: null, max: 20 });
        const leshy = build({ ancestry: 'Leshy', feats: [featEntry('Seedpod'), farShot] });
        expect(getWeaponRange(leshy, only(leshy, 'granted-seedpod-seedpod')).increment).toBe(60);
    });

    it('Scalding Spit (predicato sul fuoco persistente): la regola con solo `max` 30 diventa un Colpo con rangeIsMax, gittata 30 ft', () => {
        const w = grantedStrikeFromRule(featRule('Scalding Spit'), 'scalding-spit', {}, 9)!;
        expect(w).not.toBeNull();
        expect([w.id, w.damage, w.damageType, w.range, w.rangeIsMax]).toEqual(['granted-scalding-spit-boiling-spit', '1d6', 'fire', 30, true]);
    });

    it('una regola con un incremento NON e\' un massimo (Venom Spit: 10 ft di incremento, massimo 60)', () => {
        const w = grantedStrikeFromRule(featRule('Venom Spit'), 'venom-spit', {}, 1)!;
        expect([w.range, w.rangeIsMax]).toEqual([10, undefined]);
        const c = build({ ancestry: 'Goblin', feats: [featEntry('Venom Spit')] });
        expect(getWeaponRange(c, w)).toMatchObject({ base: 10, increment: 10, max: 60 });
    });
});
