import { describe, it, expect, beforeAll } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getActions, getActionsByClass, getFeats } from '../data/pf2e-loader';
import { getActionNamesGrantedByRules, findGrantedAction } from './featGrantedActions';
import { ancestries } from '../data';
import { getInvalidAncestryFeats } from './characterRecalculator';
import { getUnmetDedicationFeats } from './unmetFeatPrereqs';
import { getClassIdByName } from '../data/classMetadata';
import { BASIC_ACTION_NAMES, findFeatForActionName, getCharacterActions, isOwnedClassFeatAction } from './characterActions';
import { extractActionTrigger, getPrintActions, truncateText } from './printActions';

const feat = (featId: string, level: number, source: CharacterFeat['source']): CharacterFeat => ({ featId, level, source, slotType: source as CharacterFeat['slotType'] });

describe('getCharacterActions / getPrintActions (print sheet: actions)', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('azioni e stampa della Canaglia seguono privilegi e talento attivi, anche tornando indietro', () => {
        const c = { ...createEmptyCharacter(), classId: getClassIdByName('Rogue')! };
        for (const id of ['inspired-stratagem', getFeats().find(f => f.id === 'inspired-stratagem')!.rawId!]) {
            for (const level of [4, 5, 8, 9, 19, 5, 19]) {
                const sheet = { ...c, level, feats: [feat(id, 8, 'class')] };
                for (const rows of [getCharacterActions(sheet, 'en'), getPrintActions(sheet, 'en')]) {
                    for (const [name, min] of [['Debilitating Strike', 9], ['Master Strike', 19], ['Inspired Stratagem', 8]] as const) {
                        expect(rows.filter(a => a.name === name), name).toHaveLength(Number(level >= min));
                    }
                }
            }
        }
        expect(getPrintActions({ ...c, level: 20 }, 'en').map(a => a.name)).not.toContain('Inspired Stratagem');
    });

    it.each([
        ['Alchemist', 'Mutagenic Flashback'], ['Kineticist', 'Pacifying Infusion'], ['Druid', 'Verdant Rest'],
        ['Barbarian', 'Mighty Rage'], ['Champion', 'Iron Command'], ['Gunslinger', 'Vital Shot'],
        ['Psychic', 'Calculate Threats'], ['Thaumaturge', 'Ring Bell'], ['Swashbuckler', 'Opportune Riposte'],
        ['Exemplar', 'Crash Against Me'], ['Magus', 'Double Spellstrike'], ['Summoner', 'Draconic Frenzy'],
        ['Witch', 'Stitching Strike'], ['Inventor', 'Command a Construct'], ['Oracle', 'Nudging Whisper'],
        ['Kineticist', 'Extract Element'], ['Necromancer', 'Inevitable Return'], ['Thaumaturge', 'Intensify Vulnerability'],
    ])('%s non riceve %s dalla sola cartella', (cls, action) => {
        const sheet = { ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level: 1 };
        expect(getPrintActions(sheet, 'en').map(a => a.name)).not.toContain(action);
    });

    it.each<[string, number, Partial<Character>, string]>([
        ['Champion', 1, { classSpecializationId: 'obedience' }, 'Iron Command'],
        ['Gunslinger', 9, { classSpecializationId: 'way_sniper' }, 'Vital Shot'],
        ['Psychic', 1, { psychicSubconsciousMind: 'precise-discipline' }, 'Calculate Threats'],
        ['Thaumaturge', 1, { thaumaturgeImplements: { implements: ['bell'] } }, 'Ring Bell'],
        ['Thaumaturge', 7, { thaumaturgeImplements: { implements: ['censer'] } }, 'Swing the Censer'],
        ['Swashbuckler', 3, {}, 'Opportune Riposte'],
        ['Kineticist', 3, {}, 'Extract Element'],
        ['Magus', 19, {}, 'Double Spellstrike'],
        ['Magus', 1, { classSpecializationId: 'aRDNtB0mh6MMRSKf' }, 'Reloading Cascade'],
        ['Exemplar', 1, { exemplarIkons: { selectedIkons: ['GyvVXuL0fDaNsa93'] } }, 'Crash Against Me'],
        ['Inventor', 1, { classSpecializationId: 'o70O2FysDd7BS9e0' }, 'Command a Construct'],
        ['Necromancer', 3, {}, 'Inevitable Return'],
        ['Thaumaturge', 9, {}, 'Intensify Vulnerability'],
        ['Necromancer', 1, { classSpecializationId: 'vt0idZAV9EDD1UN1' }, 'Consume Thrall'],
        ['Summoner', 7, { classSpecializationId: 'JttI3raKFGG4C8up' }, 'Draconic Frenzy'],
        ['Summoner', 1, { classSpecializationId: 'RyHp6642poxvehjy' }, 'Haunting Visage'],
        ['Summoner', 7, { classSpecializationId: 'RyHp6642poxvehjy' }, 'Redistribute'],
        ['Summoner', 17, { classSpecializationId: 'RyHp6642poxvehjy' }, 'Sickening Assault'],
    ])('%s al livello %i con %j conserva %s', (cls, level, choices, action) => {
        const sheet = { ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, ...choices };
        expect(getPrintActions(sheet, 'en').filter(a => a.name === action), action).toHaveLength(1);
    });

    it.each([
        ['Alchemist', 'Demolition Charge', 'Fire in the Hole'],
        ['Druid', 'Primal Howl', 'Primal Howl'],
        ['Kineticist', 'Safe Elements', 'Pacifying Infusion'],
        ['Witch', "Patron's Claim", "Patron's Claim"],
        ['Witch', "Patron's Presence", "Patron's Presence"],
        ['Witch', 'Spirit Familiar (Witch)', 'Shed Spirit'],
        ['Witch', 'Stitched Familiar', 'Stitching Strike'],
    ])('%s, %s concede %s nel testo', (cls, source, action) => {
        const grant = getFeats().find(f => f.name === source)!;
        const base = { ...createEmptyCharacter(), classId: getClassIdByName(cls)! };
        for (const id of [grant.id, grant.rawId!]) {
            for (const level of [grant.level - 1, grant.level]) {
                const sheet = { ...base, level, feats: [feat(id, grant.level, 'class')] };
                expect(getPrintActions(sheet, 'en').filter(a => a.name === action), source).toHaveLength(Number(level === grant.level));
            }
        }
    });

    it('basic actions are always in the panel list; skill actions need the rank; the print list leaves both out', () => {
        const base: Character = { ...createEmptyCharacter(), classId: getClassIdByName('Cleric')!, level: 3 };
        const untrained = getCharacterActions(base, 'en');
        expect(untrained.find(a => a.name === 'Stride')?.source).toBe('basic');
        // Disarm needs Trained in Athletics: absent for an untrained character, present once Athletics is trained
        expect(untrained.some(a => a.name === 'Disarm')).toBe(false);
        const trained = getCharacterActions({ ...base, skills: [{ name: 'athletics', proficiency: 'trained' }] as Character['skills'] }, 'en');
        expect(trained.find(a => a.name === 'Disarm')?.source).toBe('skill');
        // The print list keeps only class / feat-granted / pet actions
        const printed = getPrintActions({ ...base, skills: [{ name: 'athletics', proficiency: 'trained' }] as Character['skills'] }, 'en').map(a => a.name);
        for (const basic of BASIC_ACTION_NAMES) expect(printed).not.toContain(basic);
        expect(printed).not.toContain('Disarm');
    });

    it('every intrinsic class action of the class has a row (Alchemist: Quick Alchemy among them)', () => {
        for (const className of ['alchemist', 'fighter', 'cleric', 'kineticist']) {
            const c: Character = { ...createEmptyCharacter(), classId: getClassIdByName(className.charAt(0).toUpperCase() + className.slice(1))!, level: 5 };
            const rows = getPrintActions(c, 'en').map(r => r.id);
            const classActions = getActionsByClass(className).filter(a => !BASIC_ACTION_NAMES.includes(a.name));
            for (const action of classActions) expect(rows).toContain(action.id);
        }
        const alchemist: Character = { ...createEmptyCharacter(), classId: getClassIdByName('Alchemist')!, level: 5 };
        expect(getActionsByClass('alchemist').length).toBeGreaterThan(0);
        expect(getPrintActions(alchemist, 'en').map(r => r.name)).toContain('Quick Alchemy');
    });

    it('a reaction feat (Shield Block): one row, cost Reaction / Reazione, the Trigger line apart from the effect text', () => {
        const c: Character = { ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 1, feats: [feat('shield-block', 1, 'general')] };
        const en = getPrintActions(c, 'en').find(r => r.name === 'Shield Block')!;
        expect(en).toBeDefined();
        expect(en.cost).toBe('reaction');
        expect(en.costLabel).toBe('Reaction');
        expect(en.trigger).toMatch(/^While you have your shield raised/);
        expect(en.descriptionPlain).not.toMatch(/^Trigger/);
        // the effect text is the one of the feat (not just non-empty): it talks about the shield's Hardness, and holds no trigger text
        expect(en.descriptionPlain).toMatch(/Hardness/);
        expect(en.descriptionPlain).not.toContain(en.trigger!);
        const itRow = getPrintActions(c, 'it').find(r => r.cost === 'reaction' && /Scudo/i.test(r.name))!;
        expect(itRow).toBeDefined();
        expect(itRow.costLabel).toBe('Reazione');
        expect(itRow.trigger).toMatch(/scudo/i);
        expect(itRow.descriptionPlain).not.toMatch(/^Innesco/);
        expect(itRow.descriptionPlain).toMatch(/Durezza/i);
    });

    it('a feat saved with its Foundry _id and one with its slug both give their action', () => {
        // Shield Block: _id jM72TjJ965jocBV8, slug shield-block
        const byId: Character = { ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 1, feats: [feat('jM72TjJ965jocBV8', 1, 'general')] };
        const bySlug: Character = { ...byId, feats: [feat('shield-block', 1, 'general')] };
        expect(getPrintActions(byId, 'en').map(r => r.name)).toContain('Shield Block');
        expect(getPrintActions(bySlug, 'en').map(r => r.name)).toContain('Shield Block');
    });

    it('a feat entry above the character level gives no action; back at its level it comes back (builder invariant)', () => {
        const c: Character = { ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 3, feats: [feat('shield-block', 4, 'general')] };
        expect(getPrintActions(c, 'en').map(r => r.name)).not.toContain('Shield Block');
        expect(getCharacterActions(c, 'en').map(a => a.name)).not.toContain('Shield Block');
        // the entry was never deleted
        expect(c.feats).toHaveLength(1);
        const atLevel4 = { ...c, level: 4 };
        expect(getPrintActions(atLevel4, 'en').map(r => r.name)).toContain('Shield Block');
        // one entry at level 1 and one above: the one at or below the level is enough
        const twice: Character = { ...c, feats: [feat('shield-block', 4, 'general'), feat('shield-block', 1, 'general')] };
        expect(getPrintActions(twice, 'en').map(r => r.name)).toContain('Shield Block');
    });

    it('an ancestry feat of another ancestry (flagged invalid in the sidebar) gives no action', () => {
        const ancestry = ancestries.find(a => a.name === 'Dwarf')!;
        // Goblin Scuttle: level 1 goblin ancestry feat with an action
        const goblinFeat = getFeats().find(f => f.name === 'Goblin Scuttle' && f.category === 'ancestry')!;
        expect(goblinFeat).toBeDefined();
        const c: Character = { ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, ancestryId: ancestry.id, level: 5, feats: [feat(goblinFeat.id, 1, 'ancestry')] };
        expect(getInvalidAncestryFeats(c)).toHaveLength(1);
        expect(getPrintActions(c, 'en').map(r => r.name)).not.toContain('Goblin Scuttle');
        // the same feat is fine for a goblin
        const goblin = ancestries.find(a => a.name === 'Goblin')!;
        expect(getPrintActions({ ...c, ancestryId: goblin.id }, 'en').map(r => r.name)).toContain('Goblin Scuttle');
    });

    it('an archetype feat whose Dedication is missing gives no action; with the Dedication it does', () => {
        const archFeat = getFeats().find(f => f.traits.includes('archetype') && !f.traits.includes('dedication') && f.actionType !== 'passive'
            && f.level <= 4 && f.prerequisites.some(p => /Dedication/.test(p)));
        expect(archFeat).toBeDefined();
        const dedicationName = archFeat!.prerequisites.find(p => /Dedication/.test(p))!.split(/ or /)[0].trim();
        const dedication = getFeats().find(f => f.name === dedicationName);
        expect(dedication).toBeDefined();
        // Free Archetype on: the feats are hand-picked in archetype slots (inactive while it is off)
        const base: Character = { ...createEmptyCharacter(), variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true }, classId: getClassIdByName('Fighter')!, level: 6 };
        const orphan: Character = { ...base, feats: [{ ...feat(archFeat!.id, 4, 'class'), slotType: 'archetype' }] };
        expect(getUnmetDedicationFeats(orphan)).toHaveLength(1);
        expect(getPrintActions(orphan, 'en').map(r => r.name)).not.toContain(archFeat!.name);
        const withDedication: Character = { ...orphan, feats: [{ ...feat(dedication!.id, 2, 'class'), slotType: 'archetype' }, ...orphan.feats!] };
        expect(getPrintActions(withDedication, 'en').map(r => r.name)).toContain(archFeat!.name);
    });

    it('a feat hand-picked in an archetype slot with Free Archetype off is inactive: no action; with it on, the action is there', () => {
        const archFeat = getFeats().find(f => f.traits.includes('archetype') && !f.traits.includes('dedication') && f.actionType !== 'passive'
            && f.level <= 4 && f.prerequisites.some(p => /Dedication/.test(p)));
        const dedication = getFeats().find(f => f.name === archFeat!.prerequisites.find(p => /Dedication/.test(p))!.split(/ or /)[0].trim())!;
        const feats = [{ ...feat(dedication.id, 2, 'class'), slotType: 'archetype' as const }, { ...feat(archFeat!.id, 4, 'class'), slotType: 'archetype' as const }];
        const base: Character = { ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 6, feats };
        expect(getCharacterActions(base, 'en').map(a => a.name)).not.toContain(archFeat!.name);
        const on: Character = { ...base, variantRules: { ...base.variantRules, freeArchetype: true } };
        expect(getCharacterActions(on, 'en').map(a => a.name)).toContain(archFeat!.name);
        expect(base.feats).toHaveLength(2); // kept
    });

    it('an action granted by rule (GrantItem) from a passive archetype feat follows the same validity: no Dedication, no action', () => {
        const archFeat = getFeats().find(f => f.traits.includes('archetype') && !f.traits.includes('dedication') && f.level <= 4
            && f.prerequisites.some(p => /Dedication/.test(p)) && getActionNamesGrantedByRules(f.rules).some(n => findGrantedAction(n)));
        expect(archFeat).toBeDefined();
        const grantedName = getActionNamesGrantedByRules(archFeat!.rules).find(n => findGrantedAction(n))!;
        const dedicationName = archFeat!.prerequisites.find(p => /Dedication/.test(p))!.split(/ or /)[0].trim();
        const dedication = getFeats().find(f => f.name === dedicationName)!;
        const base: Character = { ...createEmptyCharacter(), variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true }, classId: getClassIdByName('Fighter')!, level: 6 };
        const orphan: Character = { ...base, feats: [{ ...feat(archFeat!.id, 4, 'class'), slotType: 'archetype' }] };
        const has = (c: Character) => getCharacterActions(c, 'en').some(a => a.name.toLowerCase() === grantedName.toLowerCase());
        expect(has(orphan)).toBe(false);
        expect(has({ ...orphan, feats: [{ ...feat(dedication.id, 2, 'class'), slotType: 'archetype' }, ...orphan.feats!] })).toBe(true);
        // above the level: absent as well
        expect(has({ ...orphan, feats: [{ ...feat(dedication.id, 2, 'class'), slotType: 'archetype' }, { ...feat(archFeat!.id, 8, 'class'), slotType: 'archetype' }] })).toBe(false);
    });

    it('the panel\'s "Class" filter counts a class feat action only while the feat counts (not above the level)', () => {
        // an action of the database whose name is also the name of a class feat
        // (not an archetype feat: those are also flagged when their Dedication is missing)
        const action = getActions().find(a => { const f = findFeatForActionName(a.name); return f?.category === 'class' && !f.traits.includes('archetype'); });
        const classFeat = action ? findFeatForActionName(action.name) : undefined;
        if (!classFeat) throw new Error(`no class feat shares a name with an action (${getActions().length} actions, ${getFeats().filter(f => f.category === 'class').length} class feats)`);
        // isOwnedClassFeatAction reads only the feat entries and the level, not the class
        const base: Character = { ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 3 };
        const owned: Character = { ...base, feats: [feat(classFeat!.id, 6, 'class')] };
        expect(isOwnedClassFeatAction(owned, classFeat!.name)).toBe(false);
        expect(isOwnedClassFeatAction({ ...owned, level: 6 }, classFeat!.name)).toBe(true);
        expect(isOwnedClassFeatAction({ ...owned, level: 6, feats: [feat(classFeat!.id, 2, 'class')] }, classFeat!.name)).toBe(true);
    });

    it('the effect text is cut to the box with an ellipsis; short texts stay whole', () => {
        const c: Character = { ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 1, feats: [feat('shield-block', 1, 'general')] };
        const cut = getPrintActions(c, 'en', 40).find(r => r.name === 'Shield Block')!;
        expect(cut.descriptionPlain.length).toBeLessThanOrEqual(41);
        expect(cut.descriptionPlain.endsWith('…')).toBe(true);
        expect(truncateText('breve', 40)).toBe('breve');
        // 12 characters fit "uno due tre" (11): cut at the last space before the limit, then "…"
        expect(truncateText('uno due tre quattro cinque', 12)).toBe('uno due tre…');
    });

    it('trigger extraction: EN "Trigger", IT "Innesco", none when the text has no trigger line', () => {
        expect(extractActionTrigger('Trigger An enemy attacks you \n \nYou react.')).toBe('An enemy attacks you');
        expect(extractActionTrigger('Frequency once per day\nInnesco Un nemico ti attacca\nEffetto')).toBe('Un nemico ti attacca');
        expect(extractActionTrigger('You Stride twice.')).toBeUndefined();
    });
});
