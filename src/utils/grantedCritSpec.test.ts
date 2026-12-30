/**
 * Specializzazione critica concessa da una regola `CriticalSpecialization` di un talento (lotto C4, passo 2).
 * Numeri verificati sul testo dei talenti (JSON) e sul Foundry:
 *  - Dwarven Weapon Familiarity: dal 5° livello, asce da battaglia, picconi e martelli da guerra (e armi col tratto dwarf) hanno l'effetto del gruppo;
 *  - Archer Dedication: archi e balestre in cui si e' almeno esperti (rank >= 2);
 *  - Garuda's Squall: ogni arco, senza altre condizioni.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getAncestries, getFeats, getGear, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { getWeaponProficiencyRankForWeapon } from './weaponFamiliarity';
import { recalculateCharacter } from './characterRecalculator';
import { hasGrantedCriticalSpecialization, isReadableCritSpecRule, isOwnDamageCritSpecRule, getAlternateCritSpecGroup, evaluateCritSpecPredicate } from './grantedCritSpec';
import { buildPredicateWeapon } from './weaponOptionalModifiers';
import { setSituationToggle } from './situationalToggles';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';

const featEntry = (name: string): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level: 1, source: 'ancestry', slotType: 'ancestry' } as CharacterFeat;
};
const build = (cls: string, level: number, feats: string[], items: string[] = []): Character => {
    const equipment = items.map(name => {
        const item = [...getGear(), ...getWeapons()].find(x => x.name === name);
        if (!item) throw new Error(`item ${name} not found`);
        return { id: item.id, name: item.name, quantity: 1, worn: true, invested: true, wielded: true };
    });
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, feats: feats.map(featEntry), equipment,
    } as unknown as Character);
};
const granted = (c: Character, weaponName: string): boolean => {
    const w = getWeapons().find(x => x.name === weaponName);
    if (!w) throw new Error(`weapon ${weaponName} not found`);
    return hasGrantedCriticalSpecialization(c, buildPredicateWeapon(c, w, undefined));
};

it('Monastic Archer Stance richiede i privilegi del Monaco, non il grado senz’armi del Mago', () => {
    const bows = ['Shortbow', 'Longbow', 'Composite Shortbow', 'Composite Longbow'].map(n => getWeapons().find(w => w.name === n)!);
    for (const [cls, levels] of [['Wizard', [[10, 2], [11, 2], [13, 2], [10, 2]]], ['Monk', [[4, 2], [5, 4], [13, 6], [4, 2]]]] as const) {
        const feats: CharacterFeat[] = (cls === 'Wizard' ? ['Monk Dedication', 'Basic Kata', 'Monastic Archer Stance'] : ['Monastic Archer Stance'])
            .map((name, i) => ({ ...featEntry(name), source: 'class', slotType: 'class', level: cls === 'Monk' ? 1 : i === 0 ? 2 : 4 }));
        for (const [level, rank] of levels) {
            const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, feats });
            for (const bow of bows) expect.soft(getWeaponProficiencyRankForWeapon(c, bow), cls + ' ' + level + ' ' + bow.name).toBe(rank);
        }
    }
});

describe('specializzazione critica concessa da talenti', () => {
    for (const [feat, weapons, proficiency, critical] of [
        ['Elven Weapon Familiarity', ['Composite Longbow', 'Composite Shortbow'], true, true],
        ['Centaur Weapon Familiarity', ['Composite Longbow', 'Composite Shortbow'], true, true],
        ['Warrior Fadrim', ['Composite Longbow', 'Composite Shortbow'], true, false],
        ['Monastic Archer Stance', ['Composite Longbow', 'Composite Shortbow'], true, false],
        ['Conrasu Weapon Understanding', ['Composite Shortbow'], false, true],
        ['Wayang Weapon Familiarity', ['Kris'], true, true],
        ['Tengu Weapon Familiarity', ['Khakkhara', 'Wakizashi'], true, true],
    ] as const) {
        it(`${feat}: attacco e specializzazione sulle armi nominate`, () => {
            for (const weapon of weapons) {
                const line = (c: Character) => getStrikeLine(c, getEquippedStrikeItems(c, getWeapons())
                    .find(i => i.weaponData.name === weapon)!, { language: 'en', t: key => key });
                const c = build('Wizard', 5, [feat], [weapon]);
                const base = line(build('Wizard', 5, [], [weapon]));
                for (const featId of [c.feats[0].featId, getFeats().find(f => f.name === feat)!.id]) {
                    const pg = { ...c, feats: [{ ...c.feats[0], featId }] };
                    expect.soft(line(pg).baseAttackBonus, weapon).toBe(base.baseAttackBonus + (proficiency ? 7 : 0));
                    expect.soft(line(pg).critSpecEnabled, weapon).toBe(critical);
                    expect(line({ ...pg, level: 4, feats: [{ ...pg.feats[0], level: feat === 'Conrasu Weapon Understanding' ? 5 : 1 }] }).critSpecEnabled).toBe(false);
                }
            }
        });
    }
    it('Dwarven Weapon Familiarity: martello da guerra dal 5° livello, non prima, non una spada lunga', () => {
        expect(granted(build('Fighter', 5, ['Dwarven Weapon Familiarity']), 'Warhammer')).toBe(true);
        expect(granted(build('Fighter', 4, ['Dwarven Weapon Familiarity']), 'Warhammer')).toBe(false);
        expect(granted(build('Fighter', 5, ['Dwarven Weapon Familiarity']), 'Longsword')).toBe(false);
    });

    it('senza il talento nessuna arma lo ha', () => {
        expect(granted(build('Fighter', 5, []), 'Warhammer')).toBe(false);
    });

    it('Archer Dedication: arco solo se esperti (Guerriero si, Mago no)', () => {
        expect(granted(build('Fighter', 5, ['Archer Dedication']), 'Longbow')).toBe(true);
        expect(granted(build('Wizard', 5, ['Archer Dedication']), 'Longbow')).toBe(false);
        expect(granted(build('Fighter', 5, ['Archer Dedication']), 'Longsword')).toBe(false);
    });

    it("Garuda's Squall: ogni arco, nessun'altra arma", () => {
        const c = build('Fighter', 5, ["Garuda's Squall"]);
        expect(granted(c, 'Longbow')).toBe(true);
        expect(granted(c, 'Warhammer')).toBe(false);
    });

    it("una scelta non risolta (Samsaran, Signature Weapon) non e' decisa: nessuna arma ha l'effetto finche' non si sceglie", () => {
        expect(granted(build('Fighter', 5, ['Samsaran Weapon Memory']), 'Longsword')).toBe(false);
        expect(granted(build('Fighter', 5, ['Signature Weapon']), 'Longsword')).toBe(false);
        // la scelta, quando c'e', si legge: la regola e' decidibile dalla scheda
        expect(isReadableCritSpecRule({ predicate: ['item:id:{item|flags.system.rulesSelections.weapon}'] })).toBe(true);
        // il Tengu sceglie ogni giorno una spada «in possesso»: dal lotto D8 e' una scelta giornaliera di un oggetto (featDailyPicks, designatedArms.test.ts)
        expect(isReadableCritSpecRule({ predicate: [{ or: ['item:id:{actor|flags.system.tenguFamiliarSword}'] }] })).toBe(true);
        expect(isReadableCritSpecRule({ predicate: ['item:tag:improvised'] })).toBe(false);
        expect(isReadableCritSpecRule({ predicate: ['item:tag:bespell-strikes'] })).toBe(false);
        expect(isReadableCritSpecRule({ predicate: [{ gte: ['self:level', 5] }, { or: ['item:base:warhammer'] }] })).toBe(true);
        expect(isReadableCritSpecRule({ alternate: true, predicate: ['item:base:warhammer'] })).toBe(false);
    });

    it("un'alternativa non decidibile non cancella le altre: Tengu (spada del famiglio) e Oni (tag) concedono comunque le armi per base", () => {
        expect(granted(build('Fighter', 5, ['Tengu Weapon Familiarity']), 'Katana')).toBe(true);
        expect(granted(build('Fighter', 5, ['Tengu Weapon Familiarity']), 'Longsword')).toBe(false);
        expect(granted(build('Fighter', 5, ['Oni Weapon Familiarity']), 'Nodachi')).toBe(true);
        expect(granted(build('Fighter', 4, ['Oni Weapon Familiarity']), 'Nodachi')).toBe(false);
    });

    it('My Claws are Daggers: l\'artiglio concesso (Slag May) ha la specializzazione critica dal 5° livello', () => {
        const strikeLine = (c: Character) => {
            const item = getEquippedStrikeItems(c, getWeapons()).find(i => i.weaponData.name === 'Claw');
            expect(item, 'artiglio concesso').toBeTruthy();
            return getStrikeLine(c, item!, { language: 'en', t: (k: string) => k });
        };
        expect(strikeLine(build('Fighter', 5, ['Slag May', 'My Claws are Daggers'])).critSpecEnabled).toBe(true);
        expect(strikeLine(build('Fighter', 5, ['Slag May'])).critSpecEnabled).toBe(false);
    });

    it('Mauler Dedication: arma da mischia a due mani in cui si e\' esperti (item:usage:hands:2 e tratto two-hand)', () => {
        const rule = { predicate: ['item:melee', { or: ['item:usage:hands:2', 'item:trait:two-hand-d6'] }, { gte: ['item:proficiency:rank', 2] }] };
        expect(isReadableCritSpecRule(rule)).toBe(true);
        const c = build('Fighter', 5, ['Mauler Dedication']);
        expect(granted(c, 'Greatsword')).toBe(true);
        expect(granted(c, 'Dagger')).toBe(false);
        expect(granted(build('Wizard', 5, ['Mauler Dedication']), 'Greatsword')).toBe(false);
    });

    describe('scelte salvate e Strike concessi (lotto D3)', () => {
        const withChoices = (c: Character, featName: string, choices: string[]): Character => {
            const id = getFeats().find(x => x.name === featName)!;
            return recalculateCharacter({ ...c, feats: c.feats.map(f => (f.featId === (id.rawId || id.id) ? { ...f, choices } : f)) } as Character);
        };
        it('Samsaran Weapon Memory: le due armi scelte, dal 5° livello', () => {
            const c = withChoices(build('Fighter', 5, ['Samsaran Weapon Memory']), 'Samsaran Weapon Memory', ['longsword', 'warhammer']);
            expect(granted(c, 'Longsword')).toBe(true);
            expect(granted(c, 'Warhammer')).toBe(true);
            expect(granted(c, 'Rapier')).toBe(false);
            const low = withChoices(build('Fighter', 4, ['Samsaran Weapon Memory']), 'Samsaran Weapon Memory', ['longsword', 'warhammer']);
            expect(granted(low, 'Longsword')).toBe(false);
        });
        // Signature Weapon passa alla «arma designata» (lotto D8): la scelta e' l'instanceId di UN oggetto dell'inventario, non lo slug del nome.
        // Le prove (designata, non designata, oggetto rimosso, migrazione dello slug, featId slug e _id) sono in designatedItems.test.ts
        it('Signature Weapon: senza l\'instanceId dell\'oggetto il predicato non decide (nessuna arma del catalogo ha l\'effetto)', () => {
            const c = withChoices(build('Fighter', 5, ['Signature Weapon']), 'Signature Weapon', ['longsword']);
            expect(granted(c, 'Longsword')).toBe(false);
            expect(granted(c, 'Singing Sword')).toBe(false);
        });
        it('Surki Weapon Familiarity: arma scelta oltre a piccone, martello leggero, falcetto e falce', () => {
            const c = withChoices(build('Fighter', 5, ['Surki Weapon Familiarity']), 'Surki Weapon Familiarity', ['battle-axe']);
            expect(granted(c, 'Battle Axe')).toBe(true);
            expect(granted(c, 'Sickle')).toBe(true);
            expect(granted(c, 'Longsword')).toBe(false);
        });
        it('Gird Champion: l\'arma prediletta scelta', () => {
            const c = withChoices(build('Fighter', 16, ['Gird Champion']), 'Gird Champion', ['sickle']);
            expect(granted(c, 'Sickle')).toBe(true);
            expect(granted(c, 'Longsword')).toBe(false);
        });
        it('Brawling Focus: armi del gruppo brawling; le armi monk solo con anche Monastic Weaponry', () => {
            const brawling = getWeapons().find(w => w.group === 'brawling' && w.category !== 'unarmed' && !w.traits.includes('monk'))!;
            const monkSword = getWeapons().find(w => w.name === 'Temple Sword')!;
            const focusOnly = build('Monk', 5, ['Brawling Focus']);
            expect(granted(focusOnly, brawling.name), brawling.name).toBe(true);
            expect(granted(focusOnly, 'Longsword')).toBe(false);
            expect(granted(focusOnly, monkSword.name)).toBe(false);
            const both = build('Monk', 5, ['Brawling Focus', 'Monastic Weaponry']);
            expect(granted(both, brawling.name)).toBe(true);
            expect(granted(both, monkSword.name)).toBe(true);
            expect(granted(both, 'Longsword')).toBe(false);
        });
        it('Monastic Weaponry: armi monk dal Monaco con Colpi Esperti, non una spada lunga, non senza il talento', () => {
            const sword = 'Temple Sword';
            expect(granted(build('Monk', 5, ['Monastic Weaponry']), sword)).toBe(true);
            expect(granted(build('Monk', 5, ['Monastic Weaponry']), 'Longsword')).toBe(false);
            expect(granted(build('Monk', 5, []), sword)).toBe(false);
            // senza Colpi Esperti (un Guerriero con il talento) non c'e' effetto
            expect(granted(build('Fighter', 5, ['Monastic Weaponry']), sword)).toBe(false);
        });
        it('Aristocratic Arms: la casata copre tutta la lista ma il talento vale solo per le armi scelte (non nel modello): resta la spunta manuale', () => {
            // Chelaxian Scion Dedication con la casata Thrune (club e balestre): la casata e' scelta, ma l'effetto non e' automatico su tutta la lista
            const scion = build('Fighter', 5, ['Chelaxian Scion Dedication', 'Aristocratic Arms']);
            const c = withChoices(scion, 'Chelaxian Scion Dedication', ['thrune']);
            expect(granted(c, 'Crossbow')).toBe(false);
            expect(granted(c, 'Club')).toBe(false);
            for (const name of ['Longsword', 'Rapier', 'Shortbow', 'Warhammer']) expect(granted(c, name), name).toBe(false);
            expect(isReadableCritSpecRule({ predicate: ['chelaxian-noble-house:thrune', { gte: ['item:proficiency:rank', 2] }, 'item:group:bow'] })).toBe(false);
        });
        it('Screaming Pinion: l\'arma stessa, solo con l\'interruttore del colpo trascendente acceso', () => {
            const c = build('Fighter', 5, [], ['Screaming Pinion']);
            const pinion = getWeapons().find(w => w.name === 'Screaming Pinion')!;
            const check = (ch: Character, name: string) => hasGrantedCriticalSpecialization(ch, buildPredicateWeapon(ch, name === 'Screaming Pinion' ? pinion : getWeapons().find(w => w.name === name)!, undefined));
            expect(check(c, 'Screaming Pinion')).toBe(false);
            const on = setSituationToggle(c, 'screaming-pinion-transcendent-shot', true);
            expect(check(on, 'Screaming Pinion')).toBe(true);
            // l'interruttore non da' l'effetto a un'altra arma da fuoco
            expect(check(on, 'Flintlock Musket')).toBe(false);
        });
        it('Sun Sling con Sun\'s Fury: solo la Sun Sling, non una fionda normale', () => {
            const c = build('Fighter', 5, ['Sun\'s Fury'], ['Sun Sling']);
            expect(granted(c, 'Sun Sling')).toBe(true);
            expect(granted(c, 'Sling')).toBe(false);
            const without = build('Fighter', 5, [], ['Sun Sling']);
            expect(granted(without, 'Sun Sling')).toBe(false);
        });
        it('Bestial Manifestation con Bestial Brutality: lo Strike concesso ha l\'effetto, senza il talento no', () => {
            const line = (c: Character, name: string) => {
                const item = getEquippedStrikeItems(c, getWeapons()).find(i => i.weaponData.name === name);
                expect(item, name).toBeTruthy();
                return getStrikeLine(c, item!, { language: 'en', t: (k: string) => k }).critSpecEnabled;
            };
            const base = withChoices(build('Fighter', 5, ['Bestial Manifestation', 'Bestial Brutality']), 'Bestial Manifestation', ['claw']);
            expect(line(base, 'Claw')).toBe(true);
            const no = withChoices(build('Fighter', 5, ['Bestial Manifestation']), 'Bestial Manifestation', ['claw']);
            expect(line(no, 'Claw')).toBe(false);
        });
        it('Spike Launcher: usa la specializzazione critica dell\'arco, non quella delle armi da fuoco; Drake Rifle e Lavasoul sono danno proprio, non un effetto di gruppo', () => {
            const c = build('Fighter', 5, [], ['Spike Launcher']);
            const spike = getWeapons().find(w => w.name === 'Spike Launcher')!;
            expect(getAlternateCritSpecGroup(c, buildPredicateWeapon(c, spike, undefined))).toBe('bow');
            const sword = getWeapons().find(w => w.name === 'Longsword')!;
            expect(getAlternateCritSpecGroup(c, buildPredicateWeapon(c, sword, undefined))).toBeUndefined();
            expect(isReadableCritSpecRule({ alternate: true, text: 'PF2E.Item.Weapon.CriticalSpecialization.bow', predicate: ['item:id:{item|_id}'] })).toBe(true);
            const drake = { alternate: true, text: 'PF2E.SpecificRule.Equipment.DrakeRifle.CriticalSpecialization', predicate: ['item:id:{item|_id}'] };
            expect(isReadableCritSpecRule(drake)).toBe(false);
            expect(isOwnDamageCritSpecRule(drake)).toBe(true);
            expect(isOwnDamageCritSpecRule({ alternate: true, damageDice: { faces: 6 }, predicate: ['item:id:{item|id}'] })).toBe(true);
            expect(isOwnDamageCritSpecRule({ predicate: ['item:id:{item|id}'] })).toBe(false);
        });
        it('Iruxi Armaments (artigli): lo Strike concesso ha la specializzazione critica dal 5° livello', () => {
            const strike = (c: Character, name: string) => getEquippedStrikeItems(c, getWeapons()).find(i => i.weaponData.name === name);
            const lizardfolk = getAncestries().find(a => a.name === 'Lizardfolk')!;
            const asLizardfolk = (c: Character): Character => recalculateCharacter({ ...c, ancestryId: lizardfolk.id } as Character);
            const claws = asLizardfolk(withChoices(build('Fighter', 5, ['Iruxi Armaments']), 'Iruxi Armaments', ['claw']));
            const item = strike(claws, 'Claw');
            expect(item, 'artiglio concesso').toBeTruthy();
            expect(getStrikeLine(claws, item!, { language: 'en', t: (k: string) => k }).critSpecEnabled).toBe(true);
            const low = asLizardfolk(withChoices(build('Fighter', 4, ['Iruxi Armaments']), 'Iruxi Armaments', ['claw']));
            expect(getStrikeLine(low, strike(low, 'Claw')!, { language: 'en', t: (k: string) => k }).critSpecEnabled).toBe(false);
            const fangs = asLizardfolk(withChoices(build('Fighter', 5, ['Iruxi Armaments']), 'Iruxi Armaments', ['fangs']));
            expect(getStrikeLine(fangs, strike(fangs, 'Fangs')!, { language: 'en', t: (k: string) => k }).critSpecEnabled).toBe(true);
            // con le zanne scelte l'artiglio non e' quello dell'Iruxi: nessun effetto
            expect(getStrikeLine(fangs, strike(fangs, 'Claw')!, { language: 'en', t: (k: string) => k }).critSpecEnabled).toBe(false);
        });
    });

    it('valutazione tri-stato: livello e rank', () => {
        const w = { name: 'Warhammer', baseItem: 'warhammer', traits: [], range: null, proficiencyRank: 1 };
        expect(evaluateCritSpecPredicate([{ gte: ['self:level', 5] }, 'item:base:warhammer'], w, { level: 5 })).toBe('pass');
        expect(evaluateCritSpecPredicate([{ gte: ['self:level', 5] }], w, { level: 4 })).toBe('fail');
        expect(evaluateCritSpecPredicate([{ gte: ['item:proficiency:rank', 2] }], w, { level: 5 })).toBe('fail');
    });

    it('la riga del Colpo mostra effetto e «attiva» senza spunta manuale', () => {
        const c = build('Fighter', 5, ['Dwarven Weapon Familiarity'], ['Warhammer']);
        const item = getEquippedStrikeItems(c, getWeapons()).find(i => i.weaponData.name === 'Warhammer');
        expect(item).toBeTruthy();
        const line = getStrikeLine(c, item!, { language: 'en', t: (k: string) => k });
        expect(line.critSpecEnabled).toBe(true);
        expect(line.critSpecEffect).toBeTruthy();
        const noFeat = build('Fighter', 5, [], ['Warhammer']);
        const lineNo = getStrikeLine(noFeat, getEquippedStrikeItems(noFeat, getWeapons()).find(i => i.weaponData.name === 'Warhammer')!, { language: 'en', t: (k: string) => k });
        expect(lineNo.critSpecEnabled).toBe(false);
    });
});
