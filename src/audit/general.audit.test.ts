import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { backgrounds, classes, ancestries, getFeats } from '../data';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { applyBackgroundSelection } from '../utils/characterSelections';
import { parseFeatChoices } from '../utils/featChoiceParsing';

const OUT = process.env.AUDIT_OUT ?? 'audit-out';
const cls = classes.find(c => c.name === 'Fighter')!;
const anc = ancestries.find(a => a.name === 'Human')!;

function base(level: number): Character {
    const c = { ...createEmptyCharacter(), classId: cls.id, ancestryId: anc.id, level,
        abilityScores: { str: 14, dex: 14, con: 14, int: 12, wis: 12, cha: 10 } } as Character;
    return recalculateCharacter(c);
}
function snap(c: Character) {
    const o: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(c)) { if (k === 'feats') continue; o[k] = JSON.stringify(v); }
    o.featIds = (c.feats || []).map(f => f.featId).sort().join(',');
    return o;
}
function diffKeys(a: Record<string, unknown>, b: Record<string, unknown>) {
    return Object.keys({ ...a, ...b }).filter(k => a[k] !== b[k]);
}
function expectedFrom(rules: any[], desc: string) {
    const e: string[] = [];
    for (const r of rules || []) e.push(r.key + (r.selector ? ':' + r.selector : '') + (r.path ? ':' + r.path : ''));
    const d = desc.replace(/<[^>]+>/g, ' ');
    if (/\btrained in\b/i.test(d)) e.push('text:trained');
    if (/you gain the .* feat|gain a .* feat/i.test(d)) e.push('text:grantfeat');
    if (/[+]\d+ (circumstance|status|item) bonus/i.test(d)) e.push('text:bonus');
    if (/darkvision|low-light|scent|imprecise/i.test(d)) e.push('text:sense');
    if (/language/i.test(d)) e.push('text:language');
    if (/Speed/.test(d) && /\d+ feet/.test(d)) e.push('text:speed');
    if (/Hit Points/.test(d)) e.push('text:hp');
    if (/resistance/i.test(d)) e.push('text:resist');
    return e;
}

describe('general audit', () => {
    it('general + skill feats', () => {
        const feats = getFeats().filter(f => f.category === 'general' || f.category === 'skill');
        const rows: any[] = [];
        const baseCache: Record<number, Character> = {};
        for (const f of feats) {
            const lvl = Math.max(f.level, 1);
            const b = (baseCache[lvl] ||= base(lvl));
            const choices = parseFeatChoices(f);
            const picks: string[] = []; const choiceMap: Record<string, string> = {};
            const choiceInfo: string[] = [];
            for (const ch of choices) {
                let v = ch.options?.[0]?.value;
                if (ch.type === 'text') v = 'Warfare';
                if (ch.type === 'skill' && !v) v = 'acrobatics';
                if (ch.type === 'feat' || ch.type === 'spell') v = v ?? '';
                choiceInfo.push(`${ch.flag}:${ch.type}:${ch.options?.length ?? 0}`);
                if (v !== undefined) { picks.push(String(v)); choiceMap[ch.flag] = String(v); }
            }
            let after: Character; let err = '';
            try {
                after = recalculateCharacter({ ...b, feats: [...(b.feats || []), { featId: f.rawId || f.id, level: lvl, source: f.category as any, slotType: f.category as any, choices: picks, choiceMap }] });
            } catch (e: any) { err = String(e?.message || e); after = b; }
            const d = diffKeys(snap(b), snap(after)).filter(k => k !== 'featIds');
            const grantedFeats = snap(after).featIds !== snap(b).featIds ? (after.feats || []).filter(x => x.grantedBy).map(x => x.featId) : [];
            rows.push({ name: f.name, id: f.id, rawId: f.rawId, cat: f.category, level: f.level, action: f.actionType,
                ruleKeys: (f.rules || []).map((r: any) => r.key), expected: expectedFrom(f.rules || [], f.description || ''),
                choices: choiceInfo, diff: d, granted: grantedFeats, err });
        }
        fs.writeFileSync(OUT + '/general-feats-raw.json', JSON.stringify(rows, null, 1));
        expect(rows.length).toBeGreaterThan(100);
    });

    it('backgrounds', () => {
        const rows: any[] = [];
        for (const bg of backgrounds as any[]) {
            const b = base(1);
            let after: Character; let err = '';
            const skill = bg.skillChoices?.[0];
            try {
                after = applyBackgroundSelection(b, bg.id, bg.loreOptions?.[0], skill) || b;
            } catch (e: any) { err = String(e?.message || e); after = b; }
            const sk = after.skills.filter(s => s.proficiency !== 'untrained' && b.skills.find(x => x.name === s.name)?.proficiency === 'untrained').map(s => s.name);
            const trainedExpected = (bg.trainedSkills || []) as string[];
            const missingSkills = trainedExpected.filter(s => !sk.some(n => n.toLowerCase() === s.toLowerCase()));
            const feats = (after.feats || []).map(f => f.featId);
            const wantFeats: string[] = bg.featIds || [];
            const missingFeats = wantFeats.filter(id => !feats.includes(id));
            const unknownFeats = [...wantFeats, ...(Object.values(bg.skillFeatGrants||{}) as string[])].filter(id => !getFeats().some(x => x.id === id || x.rawId === id));
            rows.push({ name: bg.name, id: bg.id, skills: bg.trainedSkills, skillChoices: bg.skillChoices, lore: bg.trainedLore, loreOptions: bg.loreOptions,
                boosts: bg.boosts, featIds: wantFeats, gainedSkills: sk, missingSkills, missingFeats, unknownFeats, skillFeatGrants: bg.skillFeatGrants, grantedNow: feats, hasLore: JSON.stringify(after).includes('Lore'),
                diff: diffKeys(snap(b), snap(after)), err });
        }
        fs.writeFileSync(OUT + '/general-bg-raw.json', JSON.stringify(rows, null, 1));
        expect(rows.length).toBeGreaterThan(100);
    });

    it('targeted', () => {
        const out: any = {};
        const wiz = classes.find(c => c.name === 'Wizard')!;
        const mk = (cl: any, level: number, feats: any[], extra: any = {}) => recalculateCharacter({ ...createEmptyCharacter(), classId: cl.id, ancestryId: anc.id, level,
            abilityScores: { str: 10, dex: 14, con: 14, int: 18, wis: 12, cha: 10 }, feats, ...extra } as Character);
        const f = (name: string, level = 1, choices: string[] = [], source: any = 'general') => { const x = getFeats().find(y => y.name === name)!; return { featId: x.rawId || x.id, level, source, slotType: source, choices } as any; };
        const sum = (c: Character) => ({ hp: c.hitPoints.max, speed: c.speed, fort: c.savingThrows?.find((s: any) => s.name === 'fortitude')?.proficiency, perc: c.perception, skillsTrained: c.skills.filter(s => s.proficiency !== 'untrained').map(s => s.name + ':' + s.proficiency), langs: c.languages, wp: (c as any).weaponProficiencies, ap: (c as any).armorProficiencies, init: (c as any).initiative });
        for (const lv of [1, 5, 11, 15, 17]) {
            out['wiz_base_' + lv] = sum(mk(wiz, lv, []));
            out['wiz_tough_' + lv] = sum(mk(wiz, lv, [f('Toughness', lv)]));
            out['wiz_weaponprof_' + lv] = sum(mk(wiz, lv, [f('Weapon Proficiency', lv)]));
            out['wiz_armorprof_' + lv] = sum(mk(wiz, lv, [f('Armor Proficiency', lv)]));
            out['wiz_canny_' + lv] = sum(mk(wiz, lv, [f('Canny Acumen', lv, ['system.saves.reflex.rank'])]));
            out['wiz_fleet_' + lv] = sum(mk(wiz, lv, [f('Fleet', lv)]));
        }
        out.wiz_skilltrain = sum(mk(wiz, 3, [f('Skill Training', 3, ['stealth'])]));
        out.wiz_assurance = mk(wiz, 3, [f('Assurance', 3, ['arcana'], 'skill')]).skills.filter(s => s.assuranceRanks || s.name === 'Arcana');
        out.wiz_lore = mk(wiz, 3, [f('Additional Lore', 3, ['Warfare'], 'skill')]).skills.filter(s => /Lore/.test(s.name));
        out.wiz_multilingual = { langs: mk(wiz, 3, [f('Multilingual', 3, ['Dwarven'])]).languages, unassigned: (mk(wiz, 3, [f('Multilingual', 3, [])]) as any).unassignedLanguageSlots, base: (mk(wiz, 3, []) as any).unassignedLanguageSlots };
        out.paragon = mk(wiz, 3, [f('Ancestral Paragon', 3, [])]).feats.map(x => x.featId);
        const par = parseFeatChoices(getFeats().find(y => y.name === 'Ancestral Paragon')!);
        out.paragonChoices = par;
        out.adopted = parseFeatChoices(getFeats().find(y => y.name === 'Adopted Ancestry')!);
        out.untrainedImp = mk(wiz, 3, [f('Untrained Improvisation', 3)]).buffs;
        out.incrInit = mk(wiz, 1, [f('Incredible Initiative')]).buffs;
        out.fleetBuff = mk(wiz, 1, [f('Fleet')]).buffs;
        const fight = classes.find(c => c.name === 'Fighter')!;
        out.shieldblock = mk(fight, 1, [f('Shield Block')]).feats;
        out.featherstep = mk(wiz, 1, [f('Feather Step')]).buffs;
        out.charKeys = Object.keys(mk(wiz, 1, [])).filter(k => /dying|invest|bulk|recover|doom|wounded/i.test(k));
        out.ideReach = ['Sanguine Tenacity','Bloodsense'].map(n => { const c = mk(wiz, 11, [f(n, 11)]); return [n, c.resistances, (c as any).senses]; });
        fs.writeFileSync(OUT + '/general-targeted.json', JSON.stringify(out, null, 1));
    });

    it('targeted2', () => {
        const out: any = {};
        const wiz = classes.find(c => c.name === 'Wizard')!;
        const mk = (level: number, feats: any[], extra: any = {}) => recalculateCharacter({ ...createEmptyCharacter(), classId: wiz.id, ancestryId: anc.id, level,
            abilityScores: { str: 10, dex: 14, con: 14, int: 18, wis: 12, cha: 10 }, feats, ...extra } as Character);
        const f = (name: string, level = 1, choices: string[] = [], source: any = 'general', choiceMap: any = {}) => { const x = getFeats().find(y => y.name === name)!; return { featId: x.rawId || x.id, level, source, slotType: source, choices, choiceMap } as any; };
        const sv = (c: Character) => ({ saves: c.savingThrows, perc: c.perception, prof: (c as any).proficiencies });
        out.base3 = sv(mk(3, []));
        out.cannyRef = sv(mk(3, [f('Canny Acumen', 3, ['system.saves.reflex.rank'], 'general', { cannyAcumen: 'system.saves.reflex.rank' })]));
        out.cannyPerc = sv(mk(3, [f('Canny Acumen', 3, ['system.perception.rank'], 'general', { cannyAcumen: 'system.perception.rank' })]));
        out.armorLight = mk(3, [f('Armor Proficiency', 3, ['light'])]).armorProficiencies;
        out.armorLightMap = mk(3, [f('Armor Proficiency', 3, ['light'], 'general', { armorProficiency: 'light' })]).armorProficiencies;
        const gr = getFeats().find(y => y.name === 'Sudden Charge') || getFeats().filter(x => x.category === 'ancestry' && x.level === 1)[0];
        out.paragonGrant = mk(3, [f('Ancestral Paragon', 3, [gr.rawId || gr.id], 'general', { ancestralParagon: gr.rawId || gr.id })]).feats.map(x => x.featId + ':' + (x.grantedBy || ''));
        out.paragonWanted = gr.name;
        const bgs: any = {};
        for (const n of ['Feral Child', 'Energy Scarred', 'Magical Experiment', 'Sword Scion', 'Student of Archery', 'Isgeri Reclaimer', 'Osprey Spellcaster', 'Azlanti Researcher', 'Brevic Noble', 'Revenant', 'Corpse Stitcher', 'Dreams of Vengeance', 'Hermit', 'Mechanical Symbiosis']) {
            const bg: any = backgrounds.find(b => b.name === n); if (!bg) { bgs[n] = 'NOT FOUND'; continue; }
            const b = mk(1, []);
            const a = applyBackgroundSelection(b, bg.id, bg.loreOptions?.[0], bg.skillChoices?.[0]) as any;
            bgs[n] = { senses: a.senses, res: a.resistances, wp: a.weaponProficiencies?.map((w: any) => w.category + ':' + w.proficiency), langs: a.languages, unassigned: a.unassignedLanguageSlots, feats: a.feats.map((x: any) => x.featId), skills: a.skills.filter((s: any) => s.proficiency !== 'untrained').map((s: any) => s.name), choiceFeats: bg.featIds, skillChoices: bg.skillChoices };
        }
        out.bgs = bgs;
        fs.writeFileSync(OUT + '/general-targeted2.json', JSON.stringify(out, null, 1));
    });
});
