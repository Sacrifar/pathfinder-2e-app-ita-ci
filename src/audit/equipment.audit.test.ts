import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes, ancestries, getGear } from '../data';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { getAC, calculateSkills, getPerceptionMod } from '../utils/sheetStats';
import { calculateSavingThrow } from '../utils/pf2e-math';
import { getItemRuleChoices } from '../utils/itemRuleChoices';

const OUT = process.env.AUDIT_OUT ?? 'audit-out';
const cls = classes.find(c => c.name === 'Fighter')!;
const anc = ancestries.find(a => a.name === 'Human')!;
function base(level: number): Character {
    return recalculateCharacter({ ...createEmptyCharacter(), classId: cls.id, ancestryId: anc.id, level,
        abilityScores: { str: 14, dex: 14, con: 14, int: 12, wis: 12, cha: 10 } } as Character);
}
const strip = (h: string) => (h || '').replace(/<[^>]+>/g, ' ');

describe('equipment audit', () => {
    it('invested gear', () => {
        const gear = getGear().filter(g => g.category === 'equipment' && g.level <= 20);
        const b = base(20);
        const rows: any[] = [];
        for (const g of gear) {
            const rules: any[] = (g.rules as any[]) || [];
            const desc = strip(g.rawDescription || g.description);
            const hasText = /\+\d+ (item )?bonus|resistance \d|darkvision|low-light|scent|Speed|spell|cast/i.test(desc);
            if (!g.investable && rules.length === 0 && !g.apex && !g.acBonus && !/\+\d+ item bonus/i.test(desc)) continue;
            let after: Character = b; let err = '';
            const picks: Record<string, string> = {};
            for (const c of getItemRuleChoices(rules)) picks[c.flag] = c.options[0]; // first option of each ChoiceSet
            const item = { id: g.id, name: g.name, bulk: 0, worn: true, invested: true, ...(Object.keys(picks).length ? { ruleChoices: picks } : {}) } as any;
            try { after = recalculateCharacter({ ...b, equipment: [item] }); } catch (e: any) { err = String(e?.message || e); }
            const newBuffs = (after.buffs || []).filter(x => (x.source || '').startsWith('equipment:')).map(x => `${x.selector}:${x.type}:${x.bonus}`);
            const ruleSummary = rules.map(r => r.key + (r.selector ? ':' + (Array.isArray(r.selector) ? r.selector.join('|') : r.selector) : '') + (r.path ? ':' + r.path : '') + (r.predicate?.length ? '[pred]' : '') + (typeof r.value !== 'number' && r.value !== undefined ? '[nonnum]' : ''));
            const diff: string[] = [];
            for (const k of ['resistances', 'senses', 'speed', 'immunities', 'languages'] as const) {
                if (JSON.stringify((b as any)[k]) !== JSON.stringify((after as any)[k])) diff.push(k);
            }
            if (JSON.stringify(b.abilityScores) !== JSON.stringify(after.abilityScores)) diff.push('abilityScores');
            if (JSON.stringify(b.spellcasting) !== JSON.stringify(after.spellcasting)) diff.push('spellcasting');
            rows.push({ name: g.name, id: g.id, level: g.level, traits: g.traits, apex: g.apex, acBonus: g.acBonus, rules: ruleSummary, newBuffs, diff, err,
                textHints: (desc.match(/\+\d+ (item )?bonus[^.]{0,80}|resistance \d+[^.]{0,40}|darkvision|low-light vision|scent|[Ss]peed[^.]{0,40}|cast [^.]{0,40}/gi) || []).slice(0, 4), hasText });
        }
        fs.writeFileSync(OUT + '/equipment-raw.json', JSON.stringify(rows, null, 1));
        expect(rows.length).toBeGreaterThan(100);
    });
});

import { getArmor, getShields, getWeapons } from '../data';
import { calculateWeaponAttack, calculateWeaponDamage } from '../utils/pf2e-math';
import { getArmorPenalties } from '../utils/armorPenalties';

describe('equipment scenarios', () => {
    it('numbers', () => {
        const out: Record<string, unknown> = {};
        const b = base(5);
        const sheetAC = (c: Character) => getAC(c, { } as any);
        const armors = getArmor();
        const fp = armors.find(a => /^Full Plate/.test(a.name))!;
        const sl = armors.find(a => /^Studded Leather/.test(a.name))!;
        out.noArmorAC = sheetAC(b);
        const eq = (a: any, runes: any, extra: any[] = []) => recalculateCharacter({ ...b, equippedArmor: a.id,
            armorClass: { ...b.armorClass, acBonus: a.acBonus, dexCap: a.dexCap, itemBonus: 0 },
            equipment: [{ id: a.id, name: a.name, bulk: 1, runes }, ...extra] } as any);
        const c1 = eq(sl, { potencyRune: 1, resilientRune: 1 });
        out.studdedPlusRunesAC = sheetAC(c1); out.studdedNoRuneAC = sheetAC(eq(sl, {}));
        out.fortNoRune = calculateSavingThrow(eq(sl, {}), 'fortitude'); out.fortResilient = calculateSavingThrow(c1, 'fortitude');
        const c2 = eq(fp, {});
        out.fullPlate = { ac: sheetAC(c2), speed: c2.speed, fp: { str: (fp as any).strength, cp: (fp as any).checkPenalty, sp: (fp as any).speedPenalty, dexCap: fp.dexCap } };
        out.penalties = getArmorPenalties(2, fp as any);
        // item bonus stacking: resilient rune + saving-throw item (Boots of the Dead has predicate; find plain one)
        const gear = getGear();
        const plainSave = gear.find(g => (g.rules as any[] || []).some(r => r.key === 'FlatModifier' && r.selector === 'saving-throw' && typeof r.value === 'number' && !r.predicate?.length) && g.level <= 10);
        out.plainSaveItem = plainSave?.name;
        if (plainSave) { const c3 = recalculateCharacter({ ...c1, equipment: [...c1.equipment!, { id: plainSave.id, name: plainSave.name, bulk: 0, worn: true, invested: true } as any] });
            out.fortResilientPlusSaveItem = calculateSavingThrow(c3, 'fortitude'); out.saveItemBuffs = c3.buffs; }
        // apex
        const belt = gear.find(g => g.name === 'Belt of Giant Strength')!;
        const c4 = recalculateCharacter({ ...base(17), equipment: [{ id: belt.id, name: belt.name, bulk: 1, worn: true, invested: true } as any] });
        out.beltApex = { str: c4.abilityScores.str, buffs: c4.buffs?.map(x => x.selector + x.bonus), apex: belt.apex };
        // weapons
        const lb = getWeapons().find(w => /^Longsword$/.test(w.name))!;
        const att = (r: any) => calculateWeaponAttack(b, lb, { runes: r });
        out.longswordAtk = [att({})[0], att({ potencyRune: 2 })[0]];
        out.longswordDmg = [calculateWeaponDamage(b, lb, false, { runes: {} }), calculateWeaponDamage(b, lb, false, { runes: { strikingRune: 'greaterStriking' } })];
        // shield
        const sh = getShields().find(s => /^Steel Shield/.test(s.name))!;
        out.shield = { ac: sh.acBonus, hardness: sh.hardness, hp: (sh as any).hp, maxHp: (sh as any).maxHp, bt: (sh as any).breakThreshold, keys: Object.keys(sh) };
        const c5 = recalculateCharacter({ ...b, equippedShield: sh.id, shieldState: { raised: true, currentHp: 20 }, equipment: [{ id: sh.id, name: sh.name, bulk: 1, runes: { reinforcingRune: 'lesser' } } as any] });
        out.raisedShieldAC = sheetAC(c5);
        // resistances from armor property rune
        const c6 = eq(sl, { propertyRunes: ['fireResistant'] });
        out.runeResist = c6.resistances;
        // Goggles of night
        const gn = gear.filter(g => /Goggles of Night|Hat of Disguise|Bracers of Armor|Ring of Energy/.test(g.name)).map(g => g.name + ':' + g.investable + ':' + g.traits.join('/'));
        out.names = gn;
        // hp item
        const bg = gear.find(g => g.name === 'Belt of Good Health')!;
        out.beltHP = [b.hitPoints.max, recalculateCharacter({ ...b, equipment: [{ id: bg.id, name: bg.name, bulk: 1, worn: true, invested: true } as any] }).hitPoints.max];
        // not invested, worn only
        const ee = gear.find(g => g.name === 'Boots of Elvenkind')!;
        out.bootsNotInvested = recalculateCharacter({ ...b, equipment: [{ id: ee.id, name: ee.name, bulk: 1, worn: true, invested: false } as any] }).buffs;
        out.bootsInvestedOnly = recalculateCharacter({ ...b, equipment: [{ id: ee.id, name: ee.name, bulk: 1, worn: false, invested: true } as any] }).buffs;
        fs.writeFileSync(OUT + '/equipment-scen.json', JSON.stringify(out, null, 1));
        expect(true).toBe(true);
    });
});
