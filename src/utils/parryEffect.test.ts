/**
 * «Effect: Parry» (+1 circostanza alla CA, slug `parry-bonus`) nella libreria degli effetti e gli AdjustModifier dei talenti che lo alzano.
 * Protective Sheath (Nano 5, prerequisito Clan's Edge; Lost Omens Character Guide): «The circumstance bonus to your AC from parrying increases
 * to a +2 against any target you hit with a Strike this turn.»: il fodero e' la spunta `protective-sheath`; senza Parata accesa non c'e' bonus da alzare.
 * Il bonus di circostanza non si cumula: con piu' fonti (Parata da Duello, Alza l'Asta, scudo alzato) vale il piu' alto.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { ancestries } from '../data';
import { getFeats, getShields, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { getEffectByName, effectNameIt } from '../data/effectLibrary';
import { defaultEffectChoices, effectChoicesComplete, visibleEffectChoices } from './effectInstances';
import { effectChoiceFacts } from './effectChoiceFacts';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { calculateConditionPenalties } from './conditionModifiers';
import { getAC } from './sheetStats';
import { getHandsFreeCounts } from './handsFree';
import { FOURBERIE_STANCE, setStrikeStance } from './grantedUnarmedStrikes';
import { getEquippedStrikeItems } from './strikeData';
import { listEffectAdjustments } from './featAdjustModifiers';
import { collectSituationalEffects } from './situationalEffects';
import { it as itDict } from '../i18n/it';

const none = calculateConditionPenalties([]);
const featEntry = (name: string, level?: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level: level ?? (Number(f.level) || 1), source: 'class', slotType: 'class' };
};
const parryId = () => getEffectByName('Parry')!.id;
const dwarf = (level: number, feats: CharacterFeat[], effects: string[] = [], cls = 'Fighter'): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, feats, ancestryId: ancestries.find(a => a.name === 'Dwarf')!.id,
        activeEffects: effects.map((effectId, i) => ({ id: `e${i}`, effectId })),
    } as Character);
const ac = (c: Character) => getAC(c, none);
const holding = (c: Character, name: string) => ({
    ...c, equipment: [{ id: getWeapons().find(w => w.name === name)!.id, name, bulk: 1, wielded: { hands: 2 as const } }],
});
const withToggle = (c: Character, atom: string) => recalculateCharacter(setSituationToggle(c, atom, true));
const sheath = [featEntry("Clan's Edge"), featEntry('Protective Sheath')];

it('Parata del Duellante, anche in Danza e senza equipaggiamento: una sola fonte e un solo comando', () => {
    const atom = 'self:effect:dueling-parry';
    for (const feats of [[featEntry('Dueling Parry')], [featEntry('Dueling Parry'), featEntry('Dueling Dance (Fighter)')]]) {
        const base = dwarf(12, feats);
        const card = dwarf(12, feats, [getEffectByName('Dueling Parry')!.id]);
        for (const c of [withToggle(base, atom), card, withToggle(card, atom)]) {
            expect(ac(c)).toBe(ac(base) + 2);
            expect.soft(c.buffs.filter(b => b.name === 'Dueling Parry' && b.selector === 'ac').map(b => b.bonus)).toEqual([2]);
        }
        expect(collectSituationalEffects(card).groups.some(g => g.toggle === atom)).toBe(false);
        expect(ac(recalculateCharacter({ ...card, activeEffects: [] }))).toBe(ac(base));
    }
});

describe('Effect: Parry nella libreria', () => {
    it('c\'e\' (id Foundry), si chiama «Parata» e da +1 circostanza alla CA', () => {
        const def = getEffectByName('Parry')!;
        expect(def).toBeDefined();
        expect(effectNameIt(def)).toBe('Parata');
        const base = dwarf(5, []);
        const on = dwarf(5, [], [parryId()]);
        expect(on.buffs.filter(b => b.source === 'effect:Parry' && b.selector === 'ac').map(b => [b.bonus, b.type])).toEqual([[1, 'circumstance']]);
        expect(ac(on)).toBe(ac(base) + 1);
    });

    it('la scelta «arma con bonus +2» (`weapon-parry`) non c\'e\' su una scheda senza il fatto (senza Defensive Armaments): nessuna scelta da fare, nessuna spunta in piu\'', () => {
        const def = getEffectByName('Parry')!;
        // la ChoiceSet esiste nei dati (con il predicato `weapon-parry`) ma non viene mai chiesta: nessun «Scegli: no/yes», nessuna scelta salvata
        expect(def.choices.map(c => c.flag)).toEqual(['parry-bonus-upgrade']);
        expect(visibleEffectChoices(def, undefined)).toEqual([]);
        expect(defaultEffectChoices(def)).toEqual({});
        expect(effectChoicesComplete(def, undefined)).toBe(true);
    });

    it('un\'altra scelta con predicato «:» resta com\'e\' (Chromatic Armor: la terza resistenza solo con tre azioni)', () => {
        const def = getEffectByName('Chromatic Armor')!;
        expect(def.choices.some(c => c.predicate !== undefined)).toBe(true);
        expect(visibleEffectChoices(def, undefined).length).toBeGreaterThan(0);
    });

    it('Defensive Armaments (fatto `weapon-parry` della scheda): con la scelta `yes` la Parata da +2 (lotto «scelte degli effetti»: prima la scelta non era mai offerta); senza il talento una scelta salvata a mano non conta', () => {
        // Il talento: «If an appropriate weapon already has the parry trait, increase the circumstance bonus to AC it grants when used to parry from +1 to +2»
        const forced = recalculateCharacter({ ...dwarf(8, [featEntry('Defensive Armaments', 1)], [parryId()]), activeEffects: [{ id: 'e0', effectId: parryId(), choices: { 'parry-bonus-upgrade': 'yes' } }] } as Character);
        expect(ac(forced)).toBe(ac(dwarf(8, [], [parryId()])) + 1);
        const noFeat = recalculateCharacter({ ...dwarf(8, [], [parryId()]), activeEffects: [{ id: 'e0', effectId: parryId(), choices: { 'parry-bonus-upgrade': 'yes' } }] } as Character);
        expect(ac(noFeat)).toBe(ac(dwarf(8, [], [parryId()])));
    });
});

describe('Protective Sheath (con Clan\'s Edge): Parata +2 solo con la spunta del fodero', () => {
    it('Parata accesa: +1 senza spunta, +2 con la spunta `protective-sheath` («add» 1 sul +1); CA misurata con getAC', () => {
        const base = ac(dwarf(5, sheath));
        const parry = dwarf(5, sheath, [parryId()]);
        expect(ac(parry)).toBe(base + 1);
        expect(ac(withToggle(parry, 'protective-sheath'))).toBe(base + 2);
    });

    it('Parata spenta: la spunta da sola non cambia la CA', () => {
        const off = dwarf(5, sheath);
        expect(ac(withToggle(off, 'protective-sheath'))).toBe(ac(off));
    });

    it('senza il talento la spunta non conta: resta +1 (con Clan\'s Edge ma senza il fodero)', () => {
        const noSheath = dwarf(5, [featEntry("Clan's Edge")], [parryId()]);
        expect(ac(withToggle(noSheath, 'protective-sheath'))).toBe(ac(noSheath));
    });

    it('il talento sopra il livello del personaggio (5) non conta, e resta nella scheda', () => {
        const low = dwarf(4, [featEntry("Clan's Edge"), featEntry('Protective Sheath', 5)], [parryId()]);
        expect(low.feats?.some(f => f.level === 5)).toBe(true);
        expect(ac(withToggle(low, 'protective-sheath'))).toBe(ac(dwarf(4, [], [parryId()])));
    });

    it('doppio ricalcolo: identico', () => {
        const c = withToggle(dwarf(5, sheath, [parryId()]), 'protective-sheath');
        expect(ac(recalculateCharacter(recalculateCharacter(c)))).toBe(ac(c));
    });
});

describe('Defensive Armaments: l\'immunita\' agli schizzi (`self:effect:parry`) la porta l\'effetto Parata, nessuna seconda spunta «Parry»', () => {
    const gunslinger = (effects: string[]) => recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Gunslinger')!, level: 8, feats: [featEntry('Defensive Armaments', 2)],
        activeEffects: effects.map((effectId, i) => ({ id: `e${i}`, effectId })),
    } as Character);
    const immune = (c: Character) => (c.immunities ?? []).some(i => (typeof i === 'string' ? i : (i as { type?: string }).type) === 'splash');

    const group = (c: Character) => collectSituationalEffects(c).groups.filter(g => g.toggle === 'self:effect:parry');

    it('con l\'effetto Parata acceso: immune agli schizzi e nessuna seconda spunta; spento: la spunta resta nel pannello (come Evitare lo Sguardo) e senza immunita\'', () => {
        const withEffect = gunslinger([parryId()]);
        expect(immune(withEffect)).toBe(true);
        expect(group(withEffect)).toHaveLength(0);
        const without = gunslinger([]);
        expect(immune(without)).toBe(false);
        expect(group(without).map(g => [g.on, g.effects.map(e => e.type)])).toEqual([[false, ['splash']]]);
    });

    it('una scheda vecchia con `self:effect:parry` salvato nelle spunte: il gruppo c\'e\' ed e\' acceso, si puo\' spegnere e l\'immunita\' va via', () => {
        const old = recalculateCharacter({ ...gunslinger([]), activeToggles: ['self:effect:parry'] } as Character);
        expect(immune(old)).toBe(true);
        expect(group(old).map(g => g.on)).toEqual([true]);
        const cleared = recalculateCharacter(setSituationToggle(old, 'self:effect:parry', false));
        expect(immune(cleared)).toBe(false);
        expect(group(cleared).map(g => g.on)).toEqual([false]);
    });

    it('il nome della spunta e\' tradotto (nessun «Parry» inglese nel pannello italiano)', () => {
        expect(itDict['situational.situation.self:effect:parry']).toMatch(/^Parata attiva/);
    });
});

describe('pannello situazionale: la spunta del fodero', () => {
    it('Protective Sheath: con la Parata accesa un gruppo `protective-sheath` che aggiunge +1 circostanza alla CA (da +1 a +2); Alza l\'Asta non ne ha uno qui (sta nel modale del Guardiano)', () => {
        const groups = (c: Character) => collectSituationalEffects(c).groups;
        const g = groups(dwarf(5, sheath, [parryId()])).find(x => x.toggle === 'protective-sheath')!;
        expect(g.effects.map(e => [e.source.name, e.value, e.bonusType, e.bonusSelectors])).toEqual([['Protective Sheath', 1, 'circumstance', ['ac']]]);
        expect(g.on).toBe(false);
        expect(groups(withToggle(dwarf(5, sheath, [parryId()]), 'protective-sheath')).find(x => x.toggle === 'protective-sheath')!.on).toBe(true);
        expect(groups(dwarf(5, [featEntry('Raise Haft', 2)], [parryId()], 'Guardian')).some(x => x.toggle === 'raise-haft')).toBe(false);
        // senza il talento nessun gruppo
        expect(groups(dwarf(5, [], [parryId()])).some(x => x.toggle === 'protective-sheath')).toBe(false);
    });

    it('con la Parata spenta il gruppo non compare: la spunta non attiverebbe nulla (regola del pannello)', () => {
        expect(collectSituationalEffects(dwarf(5, sheath)).groups.some(x => x.toggle === 'protective-sheath')).toBe(false);
        expect(collectSituationalEffects(withToggle(dwarf(5, sheath), 'protective-sheath')).groups.some(x => x.toggle === 'protective-sheath')).toBe(false);
    });
});

describe('i bonus di circostanza non si cumulano: vale il piu\' alto', () => {
    it('Parata + Parata da Duello (effetto +2 circostanza): +2, non +3', () => {
        const dueling = getEffectByName('Dueling Parry')!;
        const base = ac(dwarf(5, []));
        const only = dwarf(5, [], [dueling.id]);
        expect(ac(only)).toBe(base + 2);
        expect(ac(dwarf(5, [], [dueling.id, parryId()]))).toBe(base + 2);
    });

    it('Parata + Alza l\'Asta (Guardiano): +2 con la spunta, non +3 ne\' +4 (la parte scritta a mano di sheetStats e l\'effetto concordano)', () => {
        const feats = [featEntry('Raise Haft', 2)];
        const base = ac(dwarf(5, feats, [], 'Guardian'));
        const parrying = dwarf(5, feats, [parryId()], 'Guardian');
        const on = withToggle(holding(parrying, 'Bo Staff'), 'raise-haft');
        expect(ac(on)).toBe(base + 2);
        expect(ac(withToggle(holding(parrying, 'Greatsword'), 'raise-haft'))).toBe(base + 1);
        expect(ac(withToggle(parrying, 'raise-haft'))).toBe(base + 1);
        expect(ac(dwarf(5, feats, [parryId()], 'Guardian'))).toBe(base + 1);
        expect(ac(withToggle(holding(dwarf(5, feats, [], 'Guardian'), 'Bo Staff'), 'raise-haft'))).toBe(base + 2);
    });

    it('Nano Guardiano con Clan\'s Edge, Protective Sheath e Alza l\'Asta, entrambe le spunte: +2 in entrambi gli ordini dei talenti (non +3)', () => {
        const haft = featEntry('Raise Haft', 2);
        const [edge, ps] = sheath;
        const base = ac(dwarf(5, [edge, ps, haft], [], 'Guardian'));
        for (const feats of [[edge, ps, haft], [haft, edge, ps], [haft, ps, edge], [ps, haft, edge]]) {
            const c = withToggle(withToggle(dwarf(5, feats, [parryId()], 'Guardian'), 'raise-haft'), 'protective-sheath');
            expect(ac(c)).toBe(base + 2);
            expect(c.buffs.filter(b => b.source === 'effect:Parry' && b.selector === 'ac').map(b => b.bonus)).toEqual([2]);
        }
    });

    it('Parata + scudo alzato (+2 circostanza): +2, non +3', () => {
        const base = dwarf(5, []);
        const shield = { ...base, shieldState: { raised: true, currentHp: 10 } } as Character;
        const shieldAc = ac(recalculateCharacter(shield));
        expect(ac(recalculateCharacter({ ...shield, activeEffects: [{ id: 'p', effectId: parryId() }] }))).toBe(shieldAc);
    });
});

describe('gli altri talenti `parry-bonus`: uno per tipo', () => {
    const adjustFor = (c: Character) => listEffectAdjustments(c).filter(a => a.slug === 'parry-bonus').map(a => [a.mode, a.value]);

    it('a spunta (Alza l\'Asta, Protective Sheath): entrano solo con la spunta accesa', () => {
        const haft = dwarf(5, [featEntry('Raise Haft', 2)], [], 'Guardian');
        expect(adjustFor(haft)).toEqual([]);
        expect(adjustFor(withToggle(haft, 'raise-haft'))).toEqual([]);
        expect(adjustFor(withToggle(holding(haft, 'Bo Staff'), 'raise-haft'))).toEqual([['upgrade', 2]]);
        expect(adjustFor(withToggle(dwarf(5, sheath), 'protective-sheath'))).toEqual([['add', 1]]);
    });

    it('Parata da Duello, Parata Aldori, Palmo Scorrevole, Parata Gemella: il bonus dipende dalle mani libere vere della scheda (vedi il blocco sotto)', () => {
        // a mani vuote (2 libere) Parata da Duello e Palmo Scorrevole alzano a +2; Parata Gemella (una mano libera) pure; Aldori resta +1 (serve la sua spada)
        const base = ac(dwarf(8, [], [parryId()]));
        expect(ac(dwarf(8, [featEntry('Dueling Parry', 2)], [parryId()]))).toBe(base + 1);
        expect(adjustFor(dwarf(8, [featEntry('Aldori Parry', 4)], [parryId()]))).toEqual([]);
    });

    it('a scelta dell\'effetto (Defensive Armaments: `parry-bonus-upgrade:yes`): finche\' la scelta non e\' fatta su «yes» resta +1 (con `yes` +2: vedi effectChoiceFacts.test.ts)', () => {
        const c = dwarf(8, [featEntry('Defensive Armaments', 1)], [parryId()]);
        expect(adjustFor(c)).toEqual([]);
        expect(ac(c)).toBe(ac(dwarf(8, [], [parryId()])));
    });
});

/**
 * Il `parry-bonus` dei talenti a mani libere con le mani libere VERE della scheda (handsFree.ts: armi impugnate e scudo equipaggiato).
 * Il valutatore non legge piu' `not hands-free:0` come «pass» su una spunta spenta: i quattro talenti non sono piu' esclusi da una guardia.
 */
describe('parry-bonus a mani libere: dalle armi impugnate e dallo scudo', () => {
    const weapon = (name: string, hands: 1 | 2) => {
        const w = getWeapons().find(x => x.name === name)!;
        return { id: w.id, instanceId: `p-${w.id}-${hands}`, name: w.name, bulk: 1, wielded: { hands } };
    };
    const shieldId = (name: string) => getShields().find(s => s.name === name)!.id;
    /** The same character with the weapons in hand (and optionally a shield: `true` = Steel Shield, or its name) and the Parry effect on / off */
    const armed = (feats: CharacterFeat[], equipment: ReturnType<typeof weapon>[], opts: { shield?: boolean | string; parry?: boolean; cls?: string } = {}): Character =>
        recalculateCharacter({
            ...dwarf(8, feats, opts.parry === false ? [] : [parryId()], opts.cls), equipment,
            equippedShield: opts.shield ? shieldId(typeof opts.shield === 'string' ? opts.shield : 'Steel Shield') : '',
        } as Character);
    /** Bonus the Parry effect gives to the AC with these feats: AC with the effect minus AC without it, same equipment */
    const parryBonus = (feats: CharacterFeat[], equipment: ReturnType<typeof weapon>[], shield: boolean | string = false, cls?: string) =>
        ac(armed(feats, equipment, { shield, cls })) - ac(armed(feats, equipment, { shield, parry: false, cls }));
    const dueling = () => [featEntry('Dueling Parry', 2)];
    const sword = () => [weapon('Longsword', 1)];

    it('carta della Parata del Duellante con spada, con e senza la seconda mano libera', () => {
        for (const shield of [true, false]) {
            const c = armed(dueling(), sword(), { shield, parry: false });
            const on = recalculateCharacter({ ...c, activeEffects: [{ id: 'card', effectId: getEffectByName('Dueling Parry')!.id }] });
            expect(ac(on) - ac(c)).toBe(shield ? 0 : 2);
            expect(on.buffs.filter(b => b.name === 'Dueling Parry').map(b => b.source)).toEqual(shield ? [] : ['effect:Dueling Parry']);
        }
    });

    it.each([['Buckler', 1], ['Steel Shield', 2]] as const)('Scudo Riflesso con %s alzato: lo stesso bonus con e senza carta', (shield, bonus) => {
        const c = armed([featEntry('Reflexive Shield')], [], { shield, parry: false });
        const raised = recalculateCharacter({ ...c, shieldState: { ...c.shieldState!, raised: true } });
        const card = recalculateCharacter({ ...raised, activeEffects: [{ id: 'card', effectId: getEffectByName('Reflexive Shield')!.id }] });
        const reflex = (pg: Character) => pg.buffs.filter(b => b.name === 'Reflexive Shield' && b.selector === 'reflex').map(b => b.bonus);
        expect(reflex(c)).toEqual([]);
        expect.soft(reflex(raised)).toEqual([bonus]);
        expect.soft(reflex(card)).toEqual([bonus]);
    });

    it.each([['dagger', "fane's-fourberie"], ['dart', '80CEAB05TP5ki9iW']])('R21 Fourberie %s occupa la seconda mano solo durante la posizione', (choice, featId) => {
        const deck = { id: 'EsqFTJXcmzfngRgL', name: 'Playing Cards', bulk: 0 };
        const feats: CharacterFeat[] = [...dueling(), { featId, level: 2, source: 'class', choiceMap: { cardWeapon: choice } }];
        const before = recalculateCharacter({ ...dwarf(8, feats, [parryId()]), equipment: [weapon('Rapier', 1), deck] });
        const base = ac(recalculateCharacter({ ...before, activeEffects: [] }));
        const during = recalculateCharacter(setStrikeStance(before, FOURBERIE_STANCE, true));
        const after = recalculateCharacter(setStrikeStance(during, FOURBERIE_STANCE, false));
        expect([ac(before), ac(during), ac(after)]).toEqual([base + 2, base, base + 2]);
        expect(getHandsFreeCounts(during)).toEqual({ free: 0, really: 0 });
        expect(getEquippedStrikeItems(during, getWeapons()).find(i => i.id === deck.id)).toMatchObject({ wielded: { hands: 1 } });
        expect(during.equipment[1]).toEqual(deck);
        expect(getHandsFreeCounts(after).free).toBe(1);
    });

    it('Parata da Duello: +2 con una sola arma a una mano (mano libera) o a mani vuote', () => {
        expect(parryBonus(dueling(), sword())).toBe(2);
        expect(parryBonus(dueling(), [])).toBe(2);
        // senza il talento la Parata resta +1
        expect(parryBonus([], sword())).toBe(1);
    });

    it('Parata da Duello: nessun bonus con spada + scudo (nessuna mano libera) né con un\'arma a due mani', () => {
        expect(parryBonus(dueling(), sword(), true)).toBe(0);
        expect(parryBonus(dueling(), [weapon('Greatsword', 2)])).toBe(0);
        expect(parryBonus(dueling(), [weapon('Longsword', 2)])).toBe(0);
    });

    it('Parata da Duello: la spunta «oggetto in mano» (−1 mano libera) azzera il bonus con la spada sola, tolta lo riporta a +2', () => {
        const noParry = ac(armed(dueling(), sword(), { parry: false }));
        const withHand = armed(dueling(), sword());
        const holding = recalculateCharacter(setSituationToggle(withHand, 'held-object', true));
        expect(ac(holding) - noParry).toBe(0);
        // la riga c'è (la Parata da Duello legge le mani libere) ed è accesa
        expect(collectSituationalEffects(holding).groups.filter(g => g.toggle === 'held-object').map(g => g.on)).toEqual([true]);
        expect(ac(recalculateCharacter(setSituationToggle(holding, 'held-object', false))) - noParry).toBe(2);
    });

    it('Parata Gemella: +2 con una mano libera; con due armi (nessuna mano libera) +1 finche\' non si sceglie «Sì» sulla domanda del tratto parry (vedi «Parata Gemella: la scelta…» sotto)', () => {
        const twin = [featEntry('Twin Parry', 4)];
        expect(parryBonus(twin, [weapon('Shortsword', 1)])).toBe(2);
        expect(parryBonus(twin, [weapon('Shortsword', 1), weapon('Dagger', 1)])).toBe(1);
    });

    /**
     * Twin Parry (Guerriero 4) ha la RollOption `weapon-parry`: con i fatti della scheda (lotto «scelte degli effetti») la domanda `parry-bonus-upgrade`
     * (no/yes) compare e il suo AdjustModifier `{or: [{gte: [hands-free, 1]}, 'parry-bonus-upgrade:yes']}` si risolve sulle mani libere VERE (handsFree.ts):
     * due armi a una mano = 0 mani libere, quindi conta solo la scelta («either weapon has the parry trait»).
     */
    describe('Parata Gemella: la scelta «l\'arma ha il tratto parata» sopra le mani libere (Guerriero 8)', () => {
        const twin = () => [featEntry('Twin Parry', 4)];
        const twoWeapons = () => [weapon('Shortsword', 1), weapon('Dagger', 1)];
        const withPick = (equipment: ReturnType<typeof weapon>[], choices?: Record<string, string>, on = true) => recalculateCharacter({
            ...armed(twin(), equipment, { parry: false }),
            activeEffects: on ? [{ id: 'e0', effectId: parryId(), ...(choices ? { choices } : {}) }] : [],
        } as Character);
        const bonus = (equipment: ReturnType<typeof weapon>[], choices?: Record<string, string>) => ac(withPick(equipment, choices)) - ac(withPick(equipment, undefined, false));

        it('la scelta compare (no/yes) per il Guerriero con Parata Gemella e non per quello senza il talento', () => {
            const parry = getEffectByName('Parry')!;
            expect(visibleEffectChoices(parry, undefined, effectChoiceFacts(withPick(twoWeapons()))).map(c => [c.flag, c.options.map(o => o.value)])).toEqual([['parry-bonus-upgrade', ['no', 'yes']]]);
            expect(visibleEffectChoices(parry, undefined, effectChoiceFacts(armed([], twoWeapons(), { parry: false })))).toEqual([]);
        });

        it('due armi a una mano (nessuna mano libera): Sì → +2, No → +1, nessuna scelta → +1', () => {
            expect(bonus(twoWeapons(), { 'parry-bonus-upgrade': 'yes' })).toBe(2);
            expect(bonus(twoWeapons(), { 'parry-bonus-upgrade': 'no' })).toBe(1);
            expect(bonus(twoWeapons())).toBe(1);
        });

        it('una sola arma (una mano libera): +2 comunque, anche con «No»', () => {
            expect(bonus([weapon('Shortsword', 1)], { 'parry-bonus-upgrade': 'no' })).toBe(2);
            expect(bonus([weapon('Shortsword', 1)], { 'parry-bonus-upgrade': 'yes' })).toBe(2);
        });

        it('la spunta «oggetto in mano» toglie la mano libera: con una sola arma + oggetto in mano, No → +1 e Sì → +2', () => {
            const holding = (choices: Record<string, string>) => recalculateCharacter(setSituationToggle(withPick([weapon('Shortsword', 1)], choices), 'held-object', true));
            expect(ac(holding({ 'parry-bonus-upgrade': 'no' })) - ac(withPick([weapon('Shortsword', 1)], undefined, false))).toBe(1);
            expect(ac(holding({ 'parry-bonus-upgrade': 'yes' })) - ac(withPick([weapon('Shortsword', 1)], undefined, false))).toBe(2);
        });

        it('mai +3: Parata Gemella con «Sì» e Parata da Duello (una mano libera) restano +2 (un solo bonus di circostanza), e il ricalcolo è idempotente', () => {
            const both = recalculateCharacter({ ...withPick([weapon('Shortsword', 1)], { 'parry-bonus-upgrade': 'yes' }), feats: [...dueling(), ...twin()].map(f => ({ ...f })) } as Character);
            expect(ac(both) - ac(withPick([weapon('Shortsword', 1)], undefined, false))).toBe(2);
            expect(ac(recalculateCharacter(withPick(twoWeapons(), { 'parry-bonus-upgrade': 'yes' })))).toBe(ac(withPick(twoWeapons(), { 'parry-bonus-upgrade': 'yes' })));
        });
    });

    /**
     * L'«override» a 0 di Parata da Duello (nessuna mano libera) toglie il SUO contributo, non la Parata di un'altra fonte: l'effetto Parata e' uno
     * solo sulla scheda, ma una Parata arriva anche dal tratto parry dell'arma e da Parata Gemella (Foundry applica l'override al singolo
     * modificatore `parry-bonus` senza guardare la fonte: qui la scheda si scosta apposta).
     */
    it('Scenario A: Parata da Duello + Parata Gemella con due armi a una mano: +1 (la Gemella), non +0', () => {
        const feats = [...dueling(), featEntry('Twin Parry', 4)];
        expect(parryBonus(feats, [weapon('Shortsword', 1), weapon('Dagger', 1)])).toBe(1);
        // solo Parata da Duello con le stesse due armi: nessuna Parata da Duello valida, nessun bonus
        expect(parryBonus(dueling(), [weapon('Shortsword', 1), weapon('Dagger', 1)])).toBe(0);
    });

    it('Scenario B: Parata da Duello con un\'arma con il tratto parry + scudo: +1 (il tratto parry dell\'arma), non +0', () => {
        const mainGauche = () => [weapon('Main-Gauche', 1)];
        expect(parryBonus(dueling(), mainGauche(), true)).toBe(1);
        // con una mano libera la Parata da Duello alza a +2; l'oggetto in mano (nessuna mano libera) lascia il +1 del tratto parry
        expect(parryBonus(dueling(), mainGauche())).toBe(2);
        const holding = recalculateCharacter(setSituationToggle(armed(dueling(), mainGauche()), 'held-object', true));
        expect(ac(holding) - ac(armed(dueling(), mainGauche(), { parry: false }))).toBe(1);
        // la stessa spada senza il tratto parry + scudo: nessuna Parata da Duello, nessun bonus
        expect(parryBonus(dueling(), sword(), true)).toBe(0);
    });

    it('negativo su un consumatore reale: Klar, Heavy Rondache e gli altri scudi +1 che si impugnano occupano la mano, Parata da Duello con spada: +0 (solo il buckler lascia +2)', () => {
        for (const shield of ['Klar', 'Heavy Rondache', 'Dart Shield', 'Caster\'s Targe']) expect(parryBonus(dueling(), sword(), shield), shield).toBe(0);
        expect(parryBonus(dueling(), sword(), 'Buckler')).toBe(2);
        expect(parryBonus(dueling(), sword(), 'Sapling Shield (Minor)')).toBe(2);
    });

    it('il tratto parry dato da un\'ItemAlteration conta come altra Parata: Guardiano con Raise Haft, Parata da Duello e spadone a due mani → +1, non +0', () => {
        const feats = [...dueling(), featEntry('Raise Haft', 2)];
        const greatsword = () => [weapon('Greatsword', 2)];
        expect(parryBonus(feats, greatsword(), false, 'Guardian')).toBe(1);
        // senza Raise Haft lo spadone a due mani non ha il tratto parry: nessuna Parata da Duello valida, nessun bonus
        expect(parryBonus(dueling(), greatsword(), false, 'Guardian')).toBe(0);
        // Raise Haft vale solo con l'arma tenuta a due mani: a una mano (spada lunga) niente tratto, la mano è occupata → 0 con lo scudo
        expect(parryBonus(feats, [weapon('Longsword', 1)], true, 'Guardian')).toBe(0);
    });

    it('Warrior of Legend Dedication: lancia (gruppo spear) a una mano senza scudo né armatura pesante ha il tratto parry; con l\'oggetto in mano e Parata da Duello → +1, con uno scudo imbracciato → 0', () => {
        const feats = [...dueling(), featEntry('Warrior of Legend Dedication', 2)];
        const spear = () => [weapon('Spear', 1)];
        const noParry = (shield: boolean) => ac(armed(feats, spear(), { shield, parry: false }));
        const withObject = (shield: boolean) => recalculateCharacter(setSituationToggle(armed(feats, spear(), { shield }), 'held-object', true));
        // lancia sola, oggetto in mano (nessuna mano libera): la Parata da Duello non vale, il tratto parry della Warrior of Legend sì
        expect(ac(withObject(false)) - noParry(false)).toBe(1);
        // con uno scudo imbracciato la dedica non dà il parry (nor self:shield:equipped): nessuna Parata, 0
        expect(ac(withObject(true)) - noParry(true)).toBe(0);
        expect(parryBonus(feats, spear(), true)).toBe(0);
    });

    it('ramo Aldori: Parata Aldori + Parata da Duello, spada da duello Aldori + scudo → +1 (il tratto parry della spada); senza Parata Aldori → 0', () => {
        const feats = [...dueling(), featEntry('Aldori Duelist Dedication', 2), featEntry('Aldori Parry', 4)];
        const aldori = () => [weapon('Aldori Dueling Sword', 1)];
        expect(parryBonus(feats, aldori(), true)).toBe(1);
        // senza Parata Aldori la spada non ha il tratto parry: scudo → 0
        expect(parryBonus(dueling(), aldori(), true)).toBe(0);
    });

    it('Palmo Scorrevole: +2 se la scheda non dice «nessuna mano libera», +1 a due mani occupate', () => {
        const palm = [featEntry('Spirit Warrior Dedication', 2), featEntry('Flowing Palm Deflection', 6)];
        expect(parryBonus(palm, [])).toBe(2);
        expect(parryBonus(palm, sword())).toBe(2);
        expect(parryBonus(palm, [weapon('Greatsword', 2)])).toBe(1);
        expect(parryBonus(palm, sword(), true)).toBe(1);
    });

    it('Parata Aldori: resta +1 (la sua spada, `aldori-dueling-sword`, non e\' un fatto della scheda)', () => {
        const aldori = [featEntry('Aldori Duelist Dedication', 2), featEntry('Aldori Parry', 4)];
        expect(parryBonus(aldori, sword())).toBe(1);
        expect(parryBonus(aldori, [])).toBe(1);
    });

    it('un solo bonus di circostanza: Parata da Duello + Parata Gemella con una mano libera restano +2, non +4', () => {
        expect(parryBonus([...dueling(), featEntry('Twin Parry', 4)], sword())).toBe(2);
    });

    it('doppio ricalcolo: stesso AC', () => {
        const c = armed(dueling(), sword());
        expect(ac(recalculateCharacter(c))).toBe(ac(c));
    });
});
