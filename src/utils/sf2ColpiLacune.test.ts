/**
 * Lacune dei Colpi concessi (docs/report/sf2-colpi-concessi.md §4):
 *  (i)  Scalding Spit: il predicato `self:condition:persistent-damage:fire` la scheda non lo sa decidere (le condizioni non portano il tipo del danno persistente):
 *       e' una conferma manuale (riga del pannello situazionale, spenta di default): senza la spunta nessun Colpo.
 *  (ii) Core Cannon: «Effect: Core Cannon» e' nella libreria degli effetti (da' l'opzione `core-cannon`), i dadi di forza e il fuoco persistente sul critico sono
 *       tick del Colpo. Numeri dal manuale (Guns & Gears): 3d8 fuoco + 3d6 forza, al 20° 4d8 fuoco e SEMPRE 3d6 forza (il dato Foundry dice 4d6: sbagliato).
 *  (iii) Colpi concessi senza gittata con categoria martial/simple (Lion's Shield, Unholy Plate, Necklace of Knives, Eternal Torch, Sparkler): competenza
 *       dell'arma di quella categoria, non «senz'armi».
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { ancestries } from '../data';
import { getEffectByName } from '../data/effectLibrary';
import { getArmor, getFeats, getGear, getHeritages, getShields } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getRuleGrantedStrikes } from './grantedUnarmedStrikes';
import { classifyAtom, setSituationToggle } from './situationalToggles';
import { isPersistentWeaponRule } from './weaponFormula';
import { collectSituationalEffects } from './situationalEffects';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank, isPlainRollOption } from './effectInstances';
import { getEquippedStrikeItems } from './strikeData';
import { buildWeaponStrikeViews } from './weaponStrikeView';
import type { EquippedItem } from '../types';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { getWeaponProficiencyRankForWeapon } from './weaponFamiliarity';
import { getWeapons } from '../data/pf2e-loader';

const SPIT = 'self:condition:persistent-damage:fire';

const featEntry = (name: string): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level: Number(f.level) || 1, source: 'ancestry', slotType: 'ancestry' } as CharacterFeat;
};
const build = (opts: { ancestry?: string; heritage?: string; cls?: string; level?: number; feats?: CharacterFeat[]; effects?: string[]; items?: string[]; shield?: string; over?: Partial<Character> } = {}): Character => {
    const a = opts.ancestry ? ancestries.find(x => x.name === opts.ancestry) : undefined;
    const h = opts.heritage ? getHeritages().find(x => x.name === opts.heritage) : undefined;
    let armor: string | undefined;
    const equipment = (opts.items ?? []).map(name => {
        const item = getGear().find(x => x.name === name) ?? getArmor().find(x => x.name === name);
        if (!item) throw new Error(`item ${name} not found`);
        if (getArmor().some(x => x.id === item.id)) armor = item.id;
        return { id: item.id, name: item.name, quantity: 1, worn: true, invested: true, wielded: true };
    });
    const shieldItem = opts.shield ? getShields().find(s => s.name === opts.shield) : undefined;
    const shield = shieldItem?.id;
    if (shieldItem) equipment.push({ id: shieldItem.id, name: shieldItem.name, quantity: 1, worn: true, invested: true, wielded: true });
    const effects = (opts.effects ?? []).map(n => {
        const def = getEffectByName(n);
        if (!def) throw new Error(`effect ${n} missing`);
        return createActiveEffect(def, `inst-${def.id}`, { rank: defaultEffectRank(def), choices: defaultEffectChoices(def) });
    });
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName(opts.cls ?? 'Fighter')!, level: opts.level ?? 5, ancestryId: a?.id, heritageId: h?.id,
        feats: opts.feats ?? [], equipment, activeEffects: effects, ...(shield ? { equippedShield: shield } : {}), ...(armor ? { equippedArmor: armor } : {}), ...opts.over,
    } as unknown as Character);
};
const strikes = (c: Character) => getRuleGrantedStrikes(c);

beforeEach(() => { /* nessuno stato condiviso: ogni prova costruisce il suo personaggio */ });

describe('(i) Scalding Spit: conferma manuale «fuoco persistente», mai sempre attiva', () => {
    const goblin = () => build({ ancestry: 'Goblin', level: 9, feats: [featEntry('Scalding Spit')] });
    const spit = (c: Character) => strikes(c).filter(w => w.id.includes('scalding-spit'));

    it('senza la spunta nessun Colpo; con la spunta il Colpo (1d6 fuoco, gittata massima 30 ft)', () => {
        expect(spit(goblin())).toHaveLength(0);
        const on = recalculateCharacter(setSituationToggle(goblin(), SPIT, true));
        const [w] = spit(on);
        expect(spit(on)).toHaveLength(1);
        expect([w.damage, w.damageType, w.range, w.rangeIsMax]).toEqual(['1d6', 'fire', 30, true]);
        // la spunta spenta toglie il Colpo
        expect(spit(recalculateCharacter(setSituationToggle(on, SPIT, false)))).toHaveLength(0);
    });

    it('la riga esiste nel pannello situazionale solo con il talento, e attiva proprio quel Colpo (nessun duplicato altrove)', () => {
        const rows = (c: Character) => collectSituationalEffects(c).groups.filter(g => g.toggle === SPIT);
        expect(rows(goblin())).toHaveLength(1);
        expect(rows(goblin())[0].on).toBe(false);
        expect(rows(build({ ancestry: 'Goblin', level: 9 }))).toHaveLength(0);
        // non e' mai attiva da sola, nemmeno con la condizione generica «persistent-damage» sulla scheda (non porta il tipo)
        const withCondition = recalculateCharacter({ ...goblin(), conditions: [{ id: 'persistent-damage', value: 1 }] } as Character);
        expect(spit(withCondition)).toHaveLength(0);
    });
});

describe('(i-bis) Scalding Spit con il prerequisito vero (Torch Goblin, talento di 5°): una sola riga, un solo «solo se»', () => {
    const both = () => build({ ancestry: 'Goblin', level: 9, feats: [featEntry('Torch Goblin'), featEntry('Scalding Spit')] });

    it('l\'atomo e\' una spunta (toggle), non una condizione della barra', () => {
        expect(classifyAtom(SPIT)).toBe('toggle');
        expect(classifyAtom('self:condition:persistent-damage:bleed')).toBe('toggle');
        expect(classifyAtom('self:condition:frightened')).toBe('condition');
    });

    it('una sola riga per «fuoco persistente»: il Colpo e il bonus di Torch Goblin stanno nello stesso gruppo, ognuno una volta', () => {
        const sit = collectSituationalEffects(both());
        const groups = sit.groups.filter(g => g.toggle === SPIT);
        expect(groups).toHaveLength(1);
        const names = groups[0].effects.map(e => `${e.source.name}:${e.kind}`).sort();
        expect(names).toEqual(['Scalding Spit:damage-alteration', 'Torch Goblin:modifier']);
        // nessuna seconda conferma a parte per le stesse regole
        expect(sit.unresolved.filter(e => ['Scalding Spit', 'Torch Goblin'].includes(e.source.name))).toEqual([]);
        // il bonus di Torch Goblin resta limitato alla mischia e alla vicinanza (condizioni sul tiro), non e' sempre attivo
        const torch = groups[0].effects.find(e => e.source.name === 'Torch Goblin')!;
        expect(torch.needsRoll).toBe(true);
        expect(torch.rollAtoms.join(' ')).toMatch(/melee/);
        expect(torch.rollAtoms.join(' ')).toMatch(/target:distance/);
    });

    it('con il solo talento Torch Goblin (senza Scalding Spit): la riga «fuoco persistente» e\' sua, con il solo bonus, nessun Colpo', () => {
        const only = build({ ancestry: 'Goblin', level: 5, feats: [featEntry('Torch Goblin')] });
        const groups = collectSituationalEffects(only).groups.filter(g => g.toggle === SPIT);
        expect(groups).toHaveLength(1);
        expect(groups[0].effects.map(e => `${e.source.name}:${e.kind}`)).toEqual(['Torch Goblin:modifier']);
        expect(groups[0].on).toBe(false);
        const on = recalculateCharacter(setSituationToggle(only, SPIT, true));
        expect(collectSituationalEffects(on).groups.find(g => g.toggle === SPIT)?.on).toBe(true);
        expect(strikes(on).some(w => w.id.includes('scalding-spit'))).toBe(false);
    });

    it('la spunta accende il Colpo e il bonus insieme; spenta nessuno dei due', () => {
        const off = both();
        expect(strikes(off).some(w => w.id.includes('scalding-spit'))).toBe(false);
        const on = recalculateCharacter(setSituationToggle(off, SPIT, true));
        expect(strikes(on).some(w => w.id.includes('scalding-spit'))).toBe(true);
        expect(collectSituationalEffects(on).groups.find(g => g.toggle === SPIT)?.on).toBe(true);
    });

    it('il nome italiano del Colpo e\' «Sputo Bollente»', () => {
        const on = recalculateCharacter(setSituationToggle(both(), SPIT, true));
        const w = strikes(on).find(s => s.id.includes('scalding-spit'))!;
        expect([w.name, w.nameIt]).toEqual(['Boiling Spit', 'Sputo Bollente']);
    });
});

describe('Bleeding Canines: il bleed sul critico e\' danno persistente (promemoria, non nel totale)', () => {
    it('la regola `FlatModifier` bleed senza damageCategory e\' persistente', () => {
        expect(isPersistentWeaponRule({ key: 'FlatModifier', damageType: 'bleed', critical: true })).toBe(true);
        expect(isPersistentWeaponRule({ key: 'FlatModifier', damageType: 'fire', critical: true })).toBe(false);
    });
    it('sul Colpo dei canini il bleed non e\' un modificatore del totale ma un promemoria persistente sul critico', () => {
        const fangs = getGear().find(g => g.name === 'Bleeding Canines');
        expect(fangs).toBeDefined();
        const c = build({ level: 7, over: { equipment: [{ id: fangs!.id, name: fangs!.name, quantity: 1, worn: true, invested: true, wielded: true }] as never } });
        const w = strikes(c).find(s => s.id.includes('jaws'));
        expect(w, `Colpi: ${strikes(c).map(s => s.id).join(', ')}`).toBeDefined();
        const m = getWeaponOptionalModifiers(c, w!, undefined, undefined, `granted:${w!.id}`).filter(x => x.critical === true);
        expect(m.length).toBeGreaterThan(0);
        expect(m.every(x => x.bonus === 0 && /persistent bleed/.test(x.degreeNote ?? ''))).toBe(true);
    });
});

describe('(ii) Core Cannon: effetto nella libreria, dadi dal manuale', () => {
    const cannon = (level: number, effects: string[] = ['Core Cannon']) => build({ ancestry: 'Automaton', level, feats: [featEntry('Core Cannon')], effects });
    const strikeOf = (c: Character) => strikes(c).find(w => w.id.includes('core-cannon'));

    it('l\'effetto «Core Cannon» e\' nella libreria; spento nessun Colpo, acceso il Colpo con 3d8 al 17° e 4d8 al 20°', () => {
        expect(getEffectByName('Core Cannon')).toBeDefined();
        expect(strikeOf(cannon(17, []))).toBeUndefined();
        expect([strikeOf(cannon(17))?.damage, strikeOf(cannon(17))?.damageType, strikeOf(cannon(17))?.range]).toEqual(['3d8', 'fire', 120]);
        expect(strikeOf(cannon(20))?.damage).toBe('4d8');
    });

    const mods = (c: Character) => {
        const w = strikeOf(c)!;
        return getWeaponOptionalModifiers(c, w, undefined, undefined, `granted:${w.id}`);
    };
    /** La vista del Colpo come la costruisce il pannello armi: l'oggetto di getEquippedStrikeItems (con la personalizzazione dei danni fissi) */
    const viewOf = (c: Character, id: string) => {
        const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id === id)!;
        return buildWeaponStrikeViews(c, (item as unknown as { weaponData: LoadedWeapon }).weaponData, item as unknown as EquippedItem, false, () => '').view;
    };
    it('i 3d6 di forza (SEMPRE 3d6, anche al 20°: il manuale, non il dato) sono nel danno del Colpo, sempre applicati (non una spunta); il fuoco persistente 10 sul critico e\' un promemoria sul critico', () => {
        for (const level of [17, 20]) {
            const c = cannon(level);
            const view = viewOf(c, strikeOf(c)!.id);
            // (+ il piatto della scheda: specializzazione dell'arma del Guerriero di prova)
            expect(view.damage, `danno al ${level}°`).toMatch(new RegExp(`^${level === 20 ? 4 : 3}d8.*\\+3d6$`));
            expect(view.extraTypedDice).toEqual([{ dice: '3d6', damageType: 'force' }]);
            const m = mods(c);
            // la forza non e' una spunta: nessun tick con i dadi di forza, ne' due volte il danno
            expect(m.some(x => x.dice && x.diceType === 'force')).toBe(false);
            // il fuoco persistente non entra nel totale: e' un promemoria sul critico (degreeNote), come per gli altri danni persistenti dei Colpi
            const crit = m.find(x => x.critical === true && /\+10 persistent fire damage/.test(x.degreeNote ?? ''));
            expect(crit, `fuoco persistente sul critico al ${level}°`).toBeDefined();
        }
    });

    it('un danno fisso di un altro Colpo di sorgente: Lavasoul (Naari) aggiunge 1 di fuoco sempre, il suo fuoco persistente sul critico resta un promemoria', () => {
        const c = build({ ancestry: 'Naari', level: 5, feats: [featEntry('Lavasoul')] });
        const w = strikes(c).find(s => s.ruleExtraDamage?.some(e => e.damageType === 'fire'));
        expect(w?.ruleExtraDamage).toEqual([{ amount: '1', damageType: 'fire' }]);
        expect(viewOf(c, w!.id).extraTypedDamage).toContainEqual({ damageType: 'fire', value: 1 });
    });

    it('isPlainRollOption: solo l\'opzione fissa per ogni tiro (senza valore, con dominio «all» o nessuno)', () => {
        const plain = { key: 'RollOption', option: 'core-cannon' };
        expect(isPlainRollOption(plain)).toBe(true);
        expect(isPlainRollOption({ ...plain, domain: 'all' })).toBe(true);
        expect(isPlainRollOption({ ...plain, value: false })).toBe(false);
        expect(isPlainRollOption({ ...plain, domain: 'attack-roll' })).toBe(false);
        expect(isPlainRollOption({ ...plain, toggleable: true })).toBe(false);
        expect(isPlainRollOption({ ...plain, predicate: ['x'] })).toBe(false);
        expect(isPlainRollOption({ ...plain, option: 'a:{item|id}' })).toBe(false);
    });

    it('niente doppioni nel pannello situazionale: le regole sul danno del Colpo non diventano righe a parte', () => {
        const sit = collectSituationalEffects(cannon(17));
        const listed = [...sit.groups.flatMap(g => g.effects), ...sit.rollModifiers, ...sit.unresolved].filter(e => e.source.name === 'Core Cannon');
        expect(listed).toEqual([]);
    });
});

describe('(iii) Colpi concessi senza gittata con una categoria marziale / semplice', () => {
    const rank = (c: Character, w: Parameters<typeof getWeaponProficiencyRankForWeapon>[1]) => getWeaponProficiencyRankForWeapon(c, w);
    const wizard = (items: string[], shield?: string) => build({ cls: 'Wizard', level: 5, items, shield });

    it('Unholy Plate (marziale) e Necklace of Knives (semplice): la categoria della regola, non «unarmed»', () => {
        const plate = strikes(wizard(['Unholy Plate'])).find(w => w.id.includes('horns'));
        expect(plate?.category).toBe('martial');
        expect(rank(wizard(['Unholy Plate']), plate!)).toBe(rank(wizard([]), getWeapons().find(x => x.name === 'Longsword')!));
        // Necklace of Knives: la regola Strike non ha dadi (`damage.base` solo con il tipo: sono pugnali veri, non un Colpo con un danno proprio): nessun Colpo concesso
        expect(strikes(wizard(['Necklace of Knives'])).filter(w => w.id.includes('dagger'))).toHaveLength(0);
    });

    it('Lion\'s Shield (marziale) con lo scudo in mano', () => {
        const c = wizard([], "Lion's Shield");
        const w = strikes(c).find(x => x.id.includes('lions-head'));
        expect(w, `Colpi: ${strikes(c).map(s => s.id).join(', ')}`).toBeDefined();
        expect(w!.category).toBe('martial');
    });

    it('un Colpo che dichiara `unarmed` o nessuna categoria resta senz\'armi (artigli, morsi, Pugno)', () => {
        const lizard = build({ ancestry: 'Lizardfolk', level: 1 });
        for (const w of strikes(lizard)) expect(w.category).toBe('unarmed');
    });
});
