import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats, getWeapons, getBackgrounds } from '../data/pf2e-loader';
import { getWeaponProficiencyIndexForWeapon } from './weaponFamiliarity';
import { recalculateCharacter } from './characterRecalculator';

const classId = (name: string) => classes.find(c => c.name === name)!.id;
const featId = (name: string) => getFeats().find(f => f.name === name)!.id;

function make(level: number, feats: Character['feats'], cls = 'Fighter'): Character {
    return {
        ...createEmptyCharacter(),
        classId: classId(cls),
        level,
        feats,
    } as Character;
}

const rankOf = (c: Character, name: string) => c.skills.find(s => s.name === name)?.proficiency ?? 'untrained';

describe('skill ranks from feat rules', () => {
    it('Rogue Dedication trains Stealth through its path choice, without a junk skill', () => {
        const out = recalculateCharacter(make(2, [
            { featId: featId('Rogue Dedication'), level: 2, source: 'class', choices: ['system.skills.stealth.rank'] } as never,
        ], 'Wizard'));
        expect(rankOf(out, 'Stealth')).toBe('trained');
        expect(out.skills.some(s => /system|\.rank/i.test(s.name))).toBe(false);
    });

    it('Acrobat Dedication: expert, master at 7, legendary at 15', () => {
        const feats = [{ featId: featId('Acrobat Dedication'), level: 2, source: 'class' } as never];
        expect(rankOf(recalculateCharacter(make(2, feats)), 'Acrobatics')).toBe('expert');
        expect(rankOf(recalculateCharacter(make(7, feats)), 'Acrobatics')).toBe('master');
        expect(rankOf(recalculateCharacter(make(15, feats)), 'Acrobatics')).toBe('legendary');
    });

    it('Fan Dancer Dedication scales Performance with level', () => {
        const feats = [{ featId: featId('Fan Dancer Dedication'), level: 2, source: 'class' } as never];
        expect(rankOf(recalculateCharacter(make(7, feats)), 'Performance')).toBe('master');
    });

    it('"trained, or expert if already trained" uses the chosen rank (Linguist: Society)', () => {
        const feats = [{ featId: featId('Linguist Dedication'), level: 2, source: 'class', choices: ['2'] } as never];
        const ch = make(2, feats, 'Wizard');
        const out = recalculateCharacter(ch);

        expect(['expert']).toContain(rankOf(out, 'Society'));
        const trainedChoice = recalculateCharacter(make(2, [{ featId: featId('Linguist Dedication'), level: 2, source: 'class', choices: ['1'] } as never], 'Fighter'));
        expect(rankOf(trainedChoice, 'Society')).toBe('trained');
    });
});

describe('Captivator Dedication skill: trained, or expert if already trained', () => {
    const captivator = (choice: string, cls: string) => recalculateCharacter(make(2, [
        { featId: featId('Captivator Dedication'), level: 2, source: 'class', choices: [choice] } as never,
    ], cls));

    it('trains an untrained skill and makes a trained one expert (rule elements, no special code)', () => {
        expect(rankOf(captivator('deception-trained', 'Fighter'), 'Deception')).toBe('trained');
        // The "-expert" options are only offered for skills already trained; picking one gives rank 2
        expect(rankOf(captivator('diplomacy-expert', 'Fighter'), 'Diplomacy')).toBe('expert');
        expect(rankOf(captivator('diplomacy-trained', 'Fighter'), 'Diplomacy')).toBe('trained');
    });
});

describe('weapon and armor proficiencies from feat rules', () => {
    const prof = (c: Character, list: 'weaponProficiencies' | 'armorProficiencies', cat: string) =>
        c[list]?.find(p => p.category === cat)?.proficiency ?? 'untrained';

    it('Weapon Proficiency: Wizard L1 trained in martial, expert only from level 11', () => {
        const feats = [{ featId: featId('Weapon Proficiency'), level: 1, source: 'general' } as never];
        expect(prof(recalculateCharacter(make(1, feats, 'Wizard')), 'weaponProficiencies', 'martial')).toBe('trained');
        expect(prof(recalculateCharacter(make(11, feats, 'Wizard')), 'weaponProficiencies', 'martial')).toBe('expert');
    });

    it("Warpriest's Armor: heavy armor rank equals the medium rank", () => {
        const feats = [{ featId: featId("Warpriest's Armor"), level: 2, source: 'class' } as never];
        const warpriest = { ...make(2, feats, 'Cleric'), classSpecializationId: 'doctrine_warpriest' } as Character;
        const out = recalculateCharacter(warpriest);
        expect(prof(out, 'armorProficiencies', 'medium')).toBe('trained');
        expect(prof(out, 'armorProficiencies', 'heavy')).toBe('trained');
        expect(prof(recalculateCharacter({ ...warpriest, feats: [] } as Character), 'armorProficiencies', 'heavy')).toBe('untrained');
        // Divine Defense (L13): expert in medium armor and heavy armor too
        const l13 = recalculateCharacter({ ...warpriest, level: 13 } as Character);
        expect(prof(l13, 'armorProficiencies', 'medium')).toBe('expert');
        expect(prof(l13, 'armorProficiencies', 'heavy')).toBe('expert');
    });
});

describe('weapon familiarity from MartialProficiency rules', () => {
    const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
    const idx = (c: Character, name: string) => getWeaponProficiencyIndexForWeapon(c, weapon(name));
    const feat = (name: string, level = 2, choices?: string[]) => ({ featId: featId(name), level, source: 'class', ...(choices ? { choices } : {}) }) as never;

    it('Weapon Proficiency: a class trained in martial weapons takes one advanced weapon (expert at 11)', () => {
        const feats = [feat('Weapon Proficiency', 1, ['Gnome Flickmace'])];
        const l1 = recalculateCharacter(make(1, feats, 'Rogue'));
        expect(idx(l1, 'Gnome Flickmace')).toBe(1);
        expect(idx(l1, 'Dwarven War Axe')).toBe(0);
        expect(l1.weaponProficiencies.find(p => p.category === 'martial')?.proficiency).toBe('trained');
        const l11 = recalculateCharacter(make(11, feats, 'Rogue'));
        expect(idx(l11, 'Gnome Flickmace')).toBe(2);
        expect(idx(l11, 'Dwarven War Axe')).toBe(0);
    });

    it('Archer Dedication: a Wizard treats martial bows and crossbows as simple weapons', () => {
        const without = recalculateCharacter(make(2, [], 'Wizard'));
        const withArcher = recalculateCharacter(make(2, [feat('Archer Dedication')], 'Wizard'));
        expect(idx(without, 'Longbow')).toBe(0);
        expect(idx(withArcher, 'Longbow')).toBeGreaterThanOrEqual(1);
        expect(idx(withArcher, 'Greatsword')).toBe(0);
    });

    it('Mauler Dedication: martial two-handed melee weapons count as simple', () => {
        const out = recalculateCharacter(make(2, [feat('Mauler Dedication')], 'Wizard'));
        expect(idx(out, 'Greatsword')).toBeGreaterThanOrEqual(1);
        expect(idx(out, 'Longbow')).toBe(0);
    });

    it('Gunslinger Dedication: martial firearms and crossbows count as simple', () => {
        const without = recalculateCharacter(make(2, [], 'Wizard'));
        const out = recalculateCharacter(make(2, [feat('Gunslinger Dedication', 2, ['way-of-the-drifter'])], 'Wizard'));
        const firearm = getWeapons().find(w => w.category === 'martial' && w.group === 'firearm')!;
        expect(getWeaponProficiencyIndexForWeapon(without, firearm)).toBe(0);
        expect(getWeaponProficiencyIndexForWeapon(out, firearm)).toBeGreaterThanOrEqual(1);
    });

    it('Sword Scion background: Aldori dueling sword counts as martial', () => {
        const bg = getBackgrounds().find(b => b.name === 'Sword Scion')!;
        const out = recalculateCharacter({ ...make(1, [], 'Fighter'), backgroundId: bg.id } as Character);
        const martial = out.weaponProficiencies.find(p => p.category === 'martial')?.proficiency;
        expect(martial).toBe('expert');
        const wiz = recalculateCharacter({ ...make(1, [], 'Wizard'), backgroundId: bg.id } as Character);
        expect(idx(wiz, 'Aldori Dueling Sword')).toBe(0);
    });

    it('Monastic Weaponry: simple and martial monk weapons use the unarmed rank', () => {
        const out = recalculateCharacter(make(1, [feat('Monastic Weaponry', 1)], 'Monk'));
        const monkMartial = getWeapons().find(w => w.category === 'martial' && w.traits.includes('monk'))!;
        expect(getWeaponProficiencyIndexForWeapon(out, monkMartial)).toBeGreaterThanOrEqual(1);
    });

    it('Advanced Weapon Training: advanced weapons of the chosen group use the martial rank', () => {
        const adv = getWeapons().find(w => w.category === 'advanced' && w.group === 'sword')!;
        const martialSword = getWeapons().find(w => w.category === 'martial' && w.group === 'sword')!;
        const out = recalculateCharacter(make(6, [feat('Advanced Weapon Training', 6, ['sword'])], 'Fighter'));
        const martialRank = getWeaponProficiencyIndexForWeapon(out, martialSword);
        expect(martialRank).toBeGreaterThan(1);
        expect(getWeaponProficiencyIndexForWeapon(out, adv)).toBe(martialRank);
        const other = getWeapons().find(w => w.category === 'advanced' && w.group === 'axe')!;
        expect(getWeaponProficiencyIndexForWeapon(out, other)).toBeLessThan(martialRank);
    });
});

describe('Natural Skill picks', () => {
    const natural = (picks: string[]) => recalculateCharacter(make(1, [
        { featId: featId('Natural Skill'), level: 1, source: 'ancestry', choices: picks } as never,
    ], 'Fighter'));

    it('a standard skill pick is trained', () => {
        const out = natural(['Society', 'Medicine']);
        expect(rankOf(out, 'Society')).toBe('trained');
        expect(rankOf(out, 'Medicine')).toBe('trained');
    });

    it('a Lore pick ("Lore: T2") creates that Lore at trained, with Intelligence', () => {
        const out = natural(['Lore: T2', 'Society']);
        const lore = out.skills.find(s => s.name === 'T2');
        expect(lore?.proficiency).toBe('trained');
        expect(lore?.ability).toBe('int');
        expect(rankOf(out, 'Society')).toBe('trained');
        expect(out.skills.filter(s => s.name === 'T2')).toHaveLength(1);
    });
});

describe('Necromancer: Undead Lore', () => {
    it('is trained at 1 and rises to expert 3, master 7, legendary 15', () => {
        const rank = (level: number) => {
            const c = { ...createEmptyCharacter(), classId: classId('Necromancer'), level } as Character;
            return recalculateCharacter(c).skills.find(s => s.name === 'Undead Lore')?.proficiency;
        };
        expect([1, 3, 7, 15].map(rank)).toEqual(['trained', 'expert', 'master', 'legendary']);
    });
});

describe('B2: Lore speciali definiti dalla regola (system.skills.<x>-lore con oggetto)', () => {
    const feat = (name: string, level = 2) => ({ featId: featId(name), level, source: 'class' } as unknown as Character['feats'][number]);
    it('Hellbreaker Dedication: Devil Lore e Hellknight Lore trained, expert 3, master 7, legendary 15', () => {
        const at = (level: number) => {
            const out = recalculateCharacter(make(level, [feat('Hellbreaker Dedication')], 'Fighter'));
            return [rankOf(out, 'Devil Lore'), rankOf(out, 'Hellknight Lore')];
        };
        expect(at(2)).toEqual(['trained', 'trained']);
        expect(at(3)).toEqual(['expert', 'expert']);
        expect(at(7)).toEqual(['master', 'master']);
        expect(at(15)).toEqual(['legendary', 'legendary']);
    });
    it('Loremaster Dedication e Wild Mimic Dedication creano il proprio Lore (Int)', () => {
        const lm = recalculateCharacter(make(2, [feat('Loremaster Dedication')], 'Fighter'));
        expect(rankOf(lm, 'Loremaster Lore')).toBe('trained');
        expect(lm.skills.find(s => s.name === 'Loremaster Lore')?.ability).toBe('int');
        const wm = recalculateCharacter(make(2, [feat('Wild Mimic Dedication')], 'Fighter'));
        expect(rankOf(wm, 'Wild Mimic Lore')).toBe('trained');
    });
    it('sotto il livello del talento il Lore non c\'e\' (Gossip Lore, livello 4)', () => {
        const feats = [feat('Gossip Lore', 4)];
        expect(rankOf(recalculateCharacter(make(2, feats, 'Fighter')), 'Gossip Lore')).toBe('untrained');
        expect(rankOf(recalculateCharacter(make(4, feats, 'Fighter')), 'Gossip Lore')).toBe('trained');
    });
    it('Magic Warrior Dedication: Arcana/Natura scelta almeno trained', () => {
        const out = recalculateCharacter(make(2, [{ ...feat('Magic Warrior Dedication'), choices: ['nature'] }], 'Fighter'));
        expect(rankOf(out, 'Nature')).toBe('trained');
    });
});

describe('N2: Druid Dedication, lingua Wildsong', () => {
    it('una sola volta, ricalcolo idempotente e nessuna mutazione del personaggio precedente', () => {
        const base = recalculateCharacter(make(2, [], 'Wizard'));
        const before = [...(base.languages ?? [])];
        const withDed = recalculateCharacter({ ...base, feats: [{ featId: featId('Druid Dedication'), level: 2, source: 'class' } as never] });
        expect((withDed.languages ?? []).filter(l => l.toLowerCase() === 'wildsong')).toEqual(['Wildsong']);
        expect(base.languages).toEqual(before);
        const again = recalculateCharacter(withDed);
        expect(again.languages).toEqual(withDed.languages);
        expect(recalculateCharacter({ ...again, level: 20 }).languages).toEqual(withDed.languages);
    });
});

describe('B2: Eldritch Researcher Dedication (scelta con valore oggetto {name, value}, salvata come JSON)', () => {
    it('Occultism diventa expert dalla scelta', () => {
        const feats = [{ featId: featId('Eldritch Researcher Dedication'), level: 2, source: 'class', choices: ['{"name":"occultism","value":"occultism"}'] } as unknown as Character['feats'][number]];
        expect(rankOf(recalculateCharacter(make(2, feats, 'Fighter')), 'Occultism')).toBe('expert');
    });
});
