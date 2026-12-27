/**
 * «Arma designata» (lotto D8, punto 1): Aristocratic Arms e la spada del Tengu.
 * Dalla description di Aristocratic Arms: «You have familiarity with either one martial weapon of your choice; two simple or martial weapons of your choice from your
 * house's preferred weapons list; or one advanced weapon of your choice from your house's preferred weapons list... If you're at least an expert in one of the
 * selected weapons, you get the critical specialization effect of that weapon when you get a critical hit with it. Thrune: Clubs and crossbows».
 * Tengu Weapon Familiarity: «During your daily preparations, you can practice with a weapon from the sword group that's in your possession... At 5th level, whenever
 * you get a critical hit with one of these weapons, you get its critical specialization effect».
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeAttackBonus, getStrikeLine } from './strikeData';
import { getWeaponProficiencyRankForWeapon } from './weaponFamiliarity';
import { getWeaponDamageParts } from './pf2e-math';
import { getSpiritStrikingBonus } from './exemplarStrikes';
import { aristocraticArmsOptions, designatedAristocraticArms, houseListPredicate } from './aristocraticArms';
import { getChoiceOptions } from './featChoiceOptions';
import { parseFeatChoices } from './featChoiceParsing';
import { getFeatPlanChoices, setFeatPlanChoice } from './featPlanChoices';
import { en as enDict } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { listFeatDailyPicks, setFeatDailyPick, TENGU_SWORD_FLAG } from './featDailyPicks';

const weaponByName = (name: string) => {
    const w = getWeapons().find(x => x.name === name);
    if (!w) throw new Error(`weapon ${name} not found`);
    return w;
};
const entry = (name: string, instanceId: string): EquippedItem => ({ id: weaponByName(name).id, instanceId, name, bulk: 1, quantity: 1, wielded: { hands: 1 as const } });
const feat = (name: string, level: number, extra: Partial<CharacterFeat> = {}): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level, source: 'ancestry', slotType: 'ancestry', ...extra } as CharacterFeat;
};
const build = (cls: string, level: number, feats: CharacterFeat[], equipment: EquippedItem[]): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, feats, equipment } as unknown as Character);
const crit = (c: Character, instanceId: string): boolean => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === instanceId);
    if (!item) throw new Error(`Strike ${instanceId} not found`);
    return getStrikeLine(c, item, { language: 'en', t: (k: string) => k }).critSpecEnabled;
};

const gear = [entry('Longsword', 'i-ls'), entry('Club', 'i-club'), entry('Club', 'i-club2'), entry('Crossbow', 'i-xbow'), entry('Dagger', 'i-dag')];
const scion = (house = 'thrune') => feat('Chelaxian Scion Dedication', 2, { choices: [house], choiceMap: { chelaxianNobleHouse: house } });
const arms = (first?: string, second?: string, level = 4) => feat('Aristocratic Arms', level, {
    ...(first ? { choices: [first, second ?? ''], choiceMap: { arms1: first, ...(second ? { arms2: second } : {}) } } : {}),
});

describe('arma designata: Aristocratic Arms', () => {
    it('la casata dice la lista: Thrune = mazze e balestre', () => {
        const c = build('Fighter', 5, [scion(), arms()], gear);
        const list = houseListPredicate(c);
        expect(list, 'lista della casata Thrune').toBeTruthy();
        expect(aristocraticArmsOptions(c, 0)).toEqual(expect.arrayContaining(['i-ls', 'i-club', 'i-club2', 'i-xbow']));
        expect(aristocraticArmsOptions(c, 0)).not.toContain('i-dag');
    });

    it('prima arma: una marziale qualsiasi (spada lunga fuori lista) o una della lista; la seconda solo se la prima e\' della lista', () => {
        const c = build('Fighter', 5, [scion(), arms()], gear);
        expect(aristocraticArmsOptions(c, 1, 'i-ls')).toEqual([]);
        // «two ... weapons»: la seconda e' un'arma di un ALTRO tipo, l'altra mazza non aggiunge niente
        expect(aristocraticArmsOptions(c, 1, 'i-club')).toEqual(['i-xbow']);
        expect(aristocraticArmsOptions(c, 1, undefined)).toEqual([]);
    });

    it('designata un\'arma sola (marziale): ha l\'effetto il suo TIPO, le altre armi no', () => {
        const c = build('Fighter', 5, [scion(), arms('i-ls')], [...gear, entry('Longsword', 'i-ls2')]);
        expect(crit(c, 'i-ls')).toBe(true);
        // «familiarity with either one martial weapon of your choice»: l'altra spada lunga e' la stessa arma
        expect(crit(c, 'i-ls2')).toBe(true);
        for (const id of ['i-club', 'i-xbow', 'i-dag']) expect(crit(c, id), id).toBe(false);
    });

    it('due armi della lista: i due tipi, anche sulla seconda mazza', () => {
        const c = build('Fighter', 5, [scion(), arms('i-club', 'i-xbow')], gear);
        expect(crit(c, 'i-club')).toBe(true);
        expect(crit(c, 'i-xbow')).toBe(true);
        expect(crit(c, 'i-club2')).toBe(true);
        expect(crit(c, 'i-ls')).toBe(false);
    });

    it('il tipo e\' l\'arma base: un\'arma specifica con base spadone conta come lo spadone', () => {
        const base = weaponByName('Greatsword');
        const specific = getWeapons().find(w => w.baseItem === base.baseItem && w.id !== base.id)!;
        expect(specific, 'arma specifica con base spadone').toBeTruthy();
        const c = build('Fighter', 5, [scion(), arms('i-gs')], [entry('Greatsword', 'i-gs'), entry(specific.name, 'i-spec'), entry('Longsword', 'i-ls')]);
        expect(crit(c, 'i-spec')).toBe(true);
        expect(crit(c, 'i-ls')).toBe(false);
    });

    it('la seconda scelta non vale se la prima e\' una marziale fuori lista', () => {
        const c = build('Fighter', 5, [scion(), arms('i-ls', 'i-club')], gear);
        expect(designatedAristocraticArms(c, c.feats.find(f => f.choiceMap?.arms1)!)).toEqual(['i-ls']);
        expect(crit(c, 'i-club')).toBe(false);
    });

    it('serve almeno essere esperti: un Mago (addestrato) non ottiene l\'effetto', () => {
        const c = build('Wizard', 5, [scion(), arms('i-club')], gear);
        expect(crit(c, 'i-club')).toBe(false);
    });

    // La scelta e' un TIPO («familiarity with either one martial weapon of your choice»): non finisce con la copia da cui e' stato scelto
    it('copia scelta tolta dallo zaino: le scelte restano e i due tipi restano', () => {
        const c = build('Fighter', 5, [scion(), arms('i-club', 'i-xbow')], gear);
        const without = recalculateCharacter({ ...c, equipment: c.equipment.filter(e => e.instanceId !== 'i-club') } as Character);
        const kept = without.feats.find(f => f.choiceMap?.arms1 === 'i-club');
        expect(kept).toBeTruthy();
        expect(kept!.choiceMap?.arms2).toBe('i-xbow');
        expect(crit(without, 'i-xbow')).toBe(true);
        expect(crit(without, 'i-club2')).toBe(true);
        expect(crit(without, 'i-dag')).toBe(false);
    });

    it('spada venduta e ricomprata: la voce nuova ha familiarita\' e bonus d\'attacco come la vecchia', () => {
        const attack = (c: Character, instanceId: string) => getStrikeAttackBonus(c, getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === instanceId)!.weaponData);
        const c = build('Wizard', 5, [scion(), arms('i-ls')], gear);
        const sold = recalculateCharacter({ ...c, equipment: c.equipment.filter(e => e.instanceId !== 'i-ls') } as Character);
        const bought = recalculateCharacter({ ...sold, equipment: [...sold.equipment, entry('Longsword', 'nuova')] } as Character);
        expect(attack(bought, 'nuova')).toBe(attack(c, 'i-ls'));
        expect(attack(bought, 'nuova')).toBeGreaterThan(attack(build('Wizard', 5, [scion(), arms()], [entry('Longsword', 'x')]), 'x'));
    });

    it('la riga del piano dice il tipo anche senza la copia, in italiano e in inglese', () => {
        const c = build('Fighter', 5, [scion(), arms('i-ls')], gear);
        const without = recalculateCharacter({ ...c, equipment: c.equipment.filter(e => e.instanceId !== 'i-ls') } as Character);
        const row = (language: 'en' | 'it') => {
            const dict = language === 'it' ? itDict : enDict;
            const choice = getFeatPlanChoices(without, { language, t: (k: string) => (dict as Record<string, string>)[k] ?? k, getName: (e: { name: string; nameIt?: string }) => (language === 'it' ? e.nameIt || e.name : e.name) } as unknown as Parameters<typeof getFeatPlanChoices>[1])
                .find(p => p.value === 'i-ls')!;
            return choice.options.find(o => o.value === 'i-ls')!.label;
        };
        expect(row('it')).toBe(`Tipo: ${weaponByName('Longsword').nameIt}`);
        expect(row('en')).toBe('Type: Longsword');
    });

    it('la stessa spada scelta anche per Arma Distintiva: la sua riga, che vale per l\'oggetto, non dice un tipo', () => {
        const signature = feat('Signature Weapon', 2, { choices: ['i-ls'], choiceMap: { signatureWeapon: 'i-ls' } });
        const c = build('Fighter', 5, [scion(), arms('i-ls'), signature], gear);
        const without = recalculateCharacter({ ...c, equipment: c.equipment.filter(e => e.instanceId !== 'i-ls') } as Character);
        const labels = getFeatPlanChoices(without, { language: 'it', t: (k: string) => (itDict as Record<string, string>)[k] ?? k, getName: (e: { name: string }) => e.name } as unknown as Parameters<typeof getFeatPlanChoices>[1])
            .filter(p => p.value === 'i-ls').map(p => p.options.find(o => o.value === 'i-ls')!.label);
        expect(labels.sort()).toEqual([itDict['designated.none'], `Tipo: ${weaponByName('Longsword').nameIt}`].sort());
    });

    it('scheda salvata senza il tipo: si ricava dalla voce che c\'e\', e resta quando poi la voce si toglie', () => {
        const c = build('Fighter', 5, [scion(), arms('i-ls')], [...gear, entry('Longsword', 'i-ls2')]);
        const old = { ...c, feats: c.feats.map(f => { const { designatedWeapons: _gone, ...rest } = f; return rest as CharacterFeat; }) };
        const reread = recalculateCharacter(old as Character);
        const without = recalculateCharacter({ ...reread, equipment: reread.equipment.filter(e => e.instanceId !== 'i-ls') } as Character);
        expect(crit(without, 'i-ls2')).toBe(true);
    });

    it('scelta cambiata: il tipo salvato segue la scelta nuova', () => {
        const c = build('Fighter', 5, [scion(), arms('i-ls')], gear);
        const index = c.feats.findIndex(f => f.choiceMap?.arms1 === 'i-ls');
        const changed = setFeatPlanChoice(c, index, 'arms1', 'i-dag');
        const without = recalculateCharacter({ ...changed, equipment: [...changed.equipment.filter(e => e.instanceId !== 'i-dag'), entry('Dagger', 'd2')] } as Character);
        expect(Object.keys(without.feats[index].designatedWeapons ?? {})).toEqual(['i-dag']);
        expect(crit(without, 'i-ls')).toBe(false);
    });

    it('non attivo prima del livello del talento e con il featId slug e _id', () => {
        const f = getFeats().find(x => x.name === 'Aristocratic Arms')!;
        for (const featId of [f.id, f.rawId!]) {
            const c = build('Fighter', 5, [scion(), { ...arms('i-ls'), featId }], gear);
            expect(crit(c, 'i-ls'), featId).toBe(true);
        }
        const low = build('Fighter', 3, [scion(), arms('i-ls')], gear);
        expect(crit(low, 'i-ls')).toBe(false);
    });

    it('le scelte del talento sono due armi designate, con opzioni dall\'inventario', () => {
        const f = getFeats().find(x => x.name === 'Aristocratic Arms')!;
        const choices = parseFeatChoices(f).filter(c => c.optionsSource === 'designatedWeapon');
        expect(choices.map(c => c.flag)).toEqual(['arms1', 'arms2']);
        const c = build('Fighter', 5, [scion(), arms()], gear);
        expect(getChoiceOptions(choices[0], c)).toContain('i-ls');
        expect(getChoiceOptions(choices[1], c, { arms1: 'i-club' })).toEqual(['i-xbow']);
    });
});

describe('Aristocratic Arms: familiarita\' delle armi designate', () => {
    // «For the purpose of proficiency, treat any of these selections that are martial weapons as simple weapons and any that are advanced weapons as martial weapons»
    const sword = (name: string, instanceId: string) => entry(name, instanceId);
    // f-ls2 / f-al2: seconde copie dello stesso tipo; f-ax / f-fa: altre armi marziale e avanzata, per il confronto
    const gearF = [sword('Longsword', 'f-ls'), sword('Longsword', 'f-ls2'), sword('Aldori Dueling Sword', 'f-al'), sword('Aldori Dueling Sword', 'f-al2'),
        sword('Battle Axe', 'f-ax'), sword('Falcata', 'f-fa')];
    const rankOf = (c: Character, instanceId: string): number => {
        const e = c.equipment.find(x => x.instanceId === instanceId)!;
        const w = weaponByName(e.name);
        return getWeaponProficiencyRankForWeapon(c, { name: w.name, category: String(w.category), traits: w.traits, group: w.group, hands: w.hands, range: w.range, instanceId });
    };
    const attackOf = (c: Character, instanceId: string): number => {
        const e = c.equipment.find(x => x.instanceId === instanceId)!;
        return getStrikeAttackBonus(c, weaponByName(e.name), 0, undefined, e);
    };
    const jeggare = () => scion('jeggare');

    it('un\'arma MARZIALE scelta usa la proficienza delle armi semplici (Mago: addestrato), per ogni copia del tipo; un\'altra marziale resta non addestrata', () => {
        const c = build('Wizard', 5, [scion('thrune'), arms('f-ls')], gearF);
        expect(rankOf(c, 'f-ls')).toBe(2);
        expect(rankOf(c, 'f-ls2')).toBe(2);
        expect(rankOf(c, 'f-ax')).toBe(0);
        // nel tiro per colpire: la seconda spada lunga come la prima; +livello (5) +addestrato (2) in piu' dell'ascia da battaglia
        expect(attackOf(c, 'f-ls2')).toBe(attackOf(c, 'f-ls'));
        expect(attackOf(c, 'f-ls') - attackOf(c, 'f-ax')).toBe(7);
    });

    it('un\'arma AVANZATA scelta usa la proficienza delle armi marziali (Campione: addestrato nelle marziali, non addestrato nelle avanzate)', () => {
        const c = build('Champion', 3, [jeggare(), arms('f-al', undefined, 2)], gearF);
        expect(rankOf(c, 'f-al')).toBe(2);
        expect(rankOf(c, 'f-al2')).toBe(2);
        expect(rankOf(c, 'f-fa')).toBe(0);
    });

    it('conta anche per «almeno esperti»: un Guerriero con una marziale scelta (semplice = esperto) ha la specializzazione critica su ogni copia, non sulle altre armi', () => {
        const c = build('Fighter', 5, [scion('thrune'), arms('f-ls')], gearF);
        expect(rankOf(c, 'f-ls')).toBe(4);
        expect(crit(c, 'f-ls')).toBe(true);
        expect(crit(c, 'f-ls2')).toBe(true);
        expect(crit(c, 'f-fa')).toBe(false);
    });

    it('la seconda arma designata (semplice o marziale della lista) segue la stessa regola', () => {
        const c = build('Wizard', 5, [scion('thrune'), arms('i-club', 'i-xbow')], gear);
        // semplici: rank invariato (addestrato), nessun salto
        expect(rankOf(c, 'i-club')).toBe(2);
        expect(rankOf(c, 'i-xbow')).toBe(2);
    });

    it('talento sopra il livello o tolto: la proficienza torna normale, le scelte restano salvate', () => {
        const high = build('Wizard', 3, [scion('thrune'), arms('f-ls')], gearF);
        expect(rankOf(high, 'f-ls')).toBe(0);
        const c = build('Wizard', 5, [scion('thrune'), arms('f-ls')], gearF);
        expect(rankOf(c, 'f-ls')).toBe(2);
        const removed = recalculateCharacter({ ...c, feats: c.feats.filter(f => !f.choiceMap?.arms1) } as Character);
        expect(rankOf(removed, 'f-ls')).toBe(0);
        // la copia scelta tolta: la scelta resta e il tipo resta sull'altra copia
        const noObject = recalculateCharacter({ ...c, equipment: c.equipment.filter(e => e.instanceId !== 'f-ls') } as Character);
        expect(noObject.feats.find(f => f.choiceMap?.arms1 === 'f-ls')).toBeTruthy();
        expect(rankOf(noObject, 'f-ls2')).toBe(2);
    });

    it('featId slug e Foundry _id', () => {
        const f = getFeats().find(x => x.name === 'Aristocratic Arms')!;
        for (const featId of [f.id, f.rawId!]) {
            const c = build('Wizard', 5, [scion('thrune'), { ...arms('f-ls'), featId }], gearF);
            expect(rankOf(c, 'f-ls'), featId).toBe(2);
            expect(rankOf(c, 'f-ax'), featId).toBe(0);
        }
    });

    it('un\'arma di un altro tipo resta invariata con il talento presente', () => {
        const without = build('Wizard', 5, [scion('thrune')], gearF);
        const withFeat = build('Wizard', 5, [scion('thrune'), arms('i-club')], [...gearF, ...gear.slice(1)]);
        expect(rankOf(withFeat, 'f-ls2')).toBe(rankOf(without, 'f-ls2'));
    });

    it('il tipo vale anche per un lettore senza la voce (catalogo: Sfoglia, finestra delle armi)', () => {
        const c = build('Wizard', 5, [scion('thrune'), arms('f-ls')], gearF);
        const w = weaponByName('Longsword');
        expect(getWeaponProficiencyRankForWeapon(c, { name: w.name, category: String(w.category), traits: w.traits, group: w.group, baseItem: w.baseItem })).toBe(2);
    });
});

describe('Aristocratic Arms: la familiarita\' arriva a tutti i lettori del grado (danno, Spirit Striking, MAP, gittata...)', () => {
    // il confronto e' con un'altra arma avanzata (falcata): due copie della scelta avrebbero lo stesso grado
    const gearA = [entry('Aldori Dueling Sword', 'a-al'), entry('Falcata', 'a-al2')];
    const weaponData = (c: Character, instanceId: string) => getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === instanceId)!.weaponData;

    it('il danno: la specializzazione delle armi (esperto) conta per l\'arma avanzata designata, non per la copia (Campione 7°)', () => {
        const c = build('Champion', 7, [scion('jeggare'), arms('a-al')], gearA);
        const view = (id: string) => {
            const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === id)!;
            return { parts: getWeaponDamageParts(c, item.weaponData, false), line: getStrikeLine(c, item, { language: 'en', t: (k: string) => k }) };
        };
        const designated = view('a-al');
        const other = view('a-al2');
        // la designata e' esperta (marziale) -> +2 di Weapon Specialization; la copia e' addestrata (avanzata) -> niente
        expect(designated.parts!.fixed - other.parts!.fixed).toBe(2);
        // la riga del Colpo (riassunto del danno, stessa fonte) concorda con i numeri
        expect(designated.line.damageText).not.toBe(other.line.damageText);
        // e passando l'oggetto a mano al calcolo del danno (come fanno le viste che non hanno la weaponData del Colpo) il risultato e' lo stesso
        expect(getWeaponDamageParts(c, weaponByName('Aldori Dueling Sword'), false, { instanceId: 'a-al' })!.fixed).toBe(designated.parts!.fixed);
    });

    it('Spirit Striking (Esemplare 7°): serve un\'arma esperta, e la designata lo e\' solo grazie alla familiarita\'', () => {
        const c = build('Exemplar', 7, [scion('jeggare'), arms('a-al')], gearA);
        expect(getSpiritStrikingBonus(c, weaponData(c, 'a-al'))).toEqual({ name: 'Spirit Striking', value: 2 });
        expect(getSpiritStrikingBonus(c, weaponData(c, 'a-al2'))).toBeUndefined();
    });

    it('la weaponData del Colpo porta l\'instanceId (MAP, gittata, Comandante, Privateer lo leggono da li\')', () => {
        const c = build('Champion', 7, [scion('jeggare'), arms('a-al')], gearA);
        expect(weaponData(c, 'a-al').instanceId).toBe('a-al');
        expect(weaponData(c, 'a-al2').instanceId).toBe('a-al2');
        expect(getWeaponProficiencyRankForWeapon(c, weaponData(c, 'a-al'))).toBe(4);
        expect(getWeaponProficiencyRankForWeapon(c, weaponData(c, 'a-al2'))).toBe(0);
    });
});

describe('arma designata: la spada esercitata del Tengu (scelta giornaliera)', () => {
    const tengu = (level = 1) => feat('Tengu Weapon Familiarity', level);
    const swords = [entry('Longsword', 'i-l1'), entry('Longsword', 'i-l2'), entry('Katana', 'i-k'), entry('Club', 'i-c')];
    const picked = (c: Character, id?: string): Character => {
        const f = c.feats.find(x => getFeats().find(g => g.name === 'Tengu Weapon Familiarity')!.rawId === x.featId || x.featId === 'tengu-weapon-familiarity')!;
        return id ? setFeatDailyPick(c, f.featId, TENGU_SWORD_FLAG, id) : c;
    };

    it('la scelta giornaliera offre le spade dell\'inventario, una per copia', () => {
        const c = build('Fighter', 5, [tengu()], swords);
        const pick = listFeatDailyPicks(c).find(p => p.flag === TENGU_SWORD_FLAG)!;
        expect(pick.options.sort()).toEqual(['i-k', 'i-l1', 'i-l2']);
        expect(pick.value).toBeUndefined();
    });

    it('«You gain familiarity with that weapon as well»: la spada esercitata usa la proficienza semplice anche al 3° livello (Mago); l\'altra copia no', () => {
        const rank = (c: Character, instanceId: string): number => {
            const e = c.equipment.find(x => x.instanceId === instanceId)!;
            const w = weaponByName(e.name);
            return getWeaponProficiencyRankForWeapon(c, { name: w.name, category: String(w.category), traits: w.traits, group: w.group, hands: w.hands, range: w.range, instanceId });
        };
        const c = picked(build('Wizard', 3, [tengu()], swords), 'i-l1');
        expect(rank(c, 'i-l1')).toBe(2);
        expect(rank(c, 'i-l2')).toBe(0);
        // senza scelta, o cambiando spada, la familiarita' segue la scelta
        expect(rank(build('Wizard', 3, [tengu()], swords), 'i-l1')).toBe(0);
        expect(rank(picked(c, 'i-l2'), 'i-l1')).toBe(0);
        expect(rank(picked(c, 'i-l2'), 'i-l2')).toBe(2);
        // oggetto tolto: la scelta resta e nessuna spada comune prende la familiarita'
        const without = recalculateCharacter({ ...c, equipment: c.equipment.filter(e => e.instanceId !== 'i-l1') } as Character);
        expect(without.feats.find(f => f.choiceMap?.[TENGU_SWORD_FLAG] === 'i-l1')).toBeTruthy();
        expect(rank(without, 'i-l2')).toBe(0);
    });

    it('errata: il wakizashi (base `wakizashi`, il Foundry scrive `wakazashi`) riceve la familiarita\' e la specializzazione critica del Tengu', () => {
        const w = weaponByName('Wakizashi');
        expect(w.baseItem).toBe('wakizashi');
        const c = build('Wizard', 5, [tengu()], [entry('Wakizashi', 'i-w'), entry('Longsword', 'i-l1')]);
        const rank = (id: string) => {
            const e = c.equipment.find(x => x.instanceId === id)!;
            const wp = weaponByName(e.name);
            return getWeaponProficiencyRankForWeapon(c, { name: wp.name, category: String(wp.category), traits: wp.traits, group: wp.group, hands: wp.hands, range: wp.range, instanceId: id });
        };
        // marziale, non designata: la familiarita' della stirpe la tratta come semplice (Mago addestrato); una spada lunga qualunque no
        expect(rank('i-w')).toBe(2);
        expect(rank('i-l1')).toBe(0);
        // e dal 5° livello ha la specializzazione critica (Guerriero esperto)
        const f = build('Fighter', 5, [tengu()], [entry('Wakizashi', 'i-w'), entry('Longsword', 'i-l1')]);
        expect(crit(f, 'i-w')).toBe(true);
        expect(crit(f, 'i-l1')).toBe(false);
    });

    it('senza spade nell\'inventario e senza scelta salvata la riga non compare; con una scelta salvata (oggetto tolto) si', () => {
        const noSwords = build('Fighter', 5, [tengu()], [entry('Club', 'i-c')]);
        expect(listFeatDailyPicks(noSwords).some(p => p.flag === TENGU_SWORD_FLAG)).toBe(false);
        const stale = setFeatDailyPick(noSwords, tengu().featId, TENGU_SWORD_FLAG, 'i-gone');
        expect(listFeatDailyPicks(stale).some(p => p.flag === TENGU_SWORD_FLAG)).toBe(true);
    });

    it('con la spada esercitata (5° livello) solo quell\'oggetto ha l\'effetto; la katana lo ha comunque per base', () => {
        const c = picked(build('Fighter', 5, [tengu()], swords), 'i-l2');
        expect(crit(c, 'i-l2')).toBe(true);
        expect(crit(c, 'i-l1')).toBe(false);
        expect(crit(c, 'i-k')).toBe(true);
        expect(crit(c, 'i-c')).toBe(false);
    });

    it('senza scelta o prima del 5° livello nessuna spada comune ha l\'effetto', () => {
        expect(crit(build('Fighter', 5, [tengu()], swords), 'i-l1')).toBe(false);
        expect(crit(picked(build('Fighter', 4, [tengu()], swords), 'i-l1'), 'i-l1')).toBe(false);
    });

    it('oggetto rimosso: la scelta resta salvata e non fa nulla, la lista la mostra come «nessuna arma designata»', () => {
        const c = picked(build('Fighter', 5, [tengu()], swords), 'i-l2');
        const without = recalculateCharacter({ ...c, equipment: c.equipment.filter(e => e.instanceId !== 'i-l2') } as Character);
        expect(without.feats.find(f => f.choiceMap?.[TENGU_SWORD_FLAG] === 'i-l2')).toBeTruthy();
        expect(crit(without, 'i-l1')).toBe(false);
        const pick = listFeatDailyPicks(without).find(p => p.flag === TENGU_SWORD_FLAG)!;
        expect(pick.value).toBe('i-l2');
        expect(pick.optionLabels?.['i-l2']?.it).toBe('Nessuna arma designata');
    });

    it('featId slug e Foundry _id', () => {
        const g = getFeats().find(x => x.name === 'Tengu Weapon Familiarity')!;
        for (const featId of [g.id, g.rawId!]) {
            const base = build('Fighter', 5, [{ ...tengu(), featId }], swords);
            const c = setFeatDailyPick(base, featId, TENGU_SWORD_FLAG, 'i-l1');
            expect(crit(c, 'i-l1'), featId).toBe(true);
            expect(crit(c, 'i-l2'), featId).toBe(false);
        }
    });
});
