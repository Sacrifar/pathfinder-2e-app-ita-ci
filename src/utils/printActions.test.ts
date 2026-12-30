import { describe, it, expect, beforeAll } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getActions, getActionsByClass, getFeats, getHeritages, getSpells } from '../data/pf2e-loader';
import { getRequiredDedications } from './dedicationRequirements';
import { parseFeatChoices } from './featChoiceParsing';
import { getFeatPlanChoices, setFeatPlanChoice } from './featPlanChoices';
import { spellNameSlug } from './spellSlug';
import { getActionNamesGrantedByRules, findGrantedAction, getGrantedActionRows } from './featGrantedActions';
import { ancestries } from '../data';
import { getInvalidAncestryFeats, recalculateCharacter } from './characterRecalculator';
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
        ['Exemplar', 'Mated Birds in Paired Flight', 'Rejoin in Flight'],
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

    const byName = (name: string) => getFeats().find(f => f.name === name)!;
    const owner = (level: number, feats: CharacterFeat[]): Character => ({
        ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level, feats,
    });
    it('Nudging Whisper costa un’azione anche in stampa in entrambe le lingue', () => {
        const kitsune = { ...owner(1, []), ancestryId: ancestries.find(a => a.name === 'Kitsune')!.id,
            heritageId: getHeritages().find(h => h.name === 'Palace Echoes Kitsune')!.id };
        for (const [language, name] of [['it', 'Sussurro Incitante'], ['en', 'Nudging Whisper']] as const) {
            const rows = getPrintActions(kitsune, language).filter(a => a.name === name);
            expect.soft(rows).toMatchObject([{ cost: '1', costLabel: '1' }]);
        }
    });

    it('le attività passive concesse hanno tempi propri e non costano una azione', () => {
        const check = (c: Character, name: string, key?: string) => {
            const row = getCharacterActions(c, 'it').find(a => a.name === name);
            expect.soft(row?.passive, name).toBe(true);
            expect.soft(row?.activityKey, name).toBe(key);
            const print = getPrintActions(c, 'en').find(a => a.name === name);
            expect.soft(print?.costLabel, name).toBe('');
        };
        check({ ...owner(1, []), classId: getClassIdByName('Investigator')! }, 'Pursue a Lead', 'activity.minute');
        for (const [source, name, key] of [
            ['Alter Ego Dedication', 'Assume a Role', 'activity.impersonate'],
            ['Mammoth Lord Dedication', 'Call Companion', 'activity.minute'],
            ['Additional Follower', 'Call Follower', 'activity.minute'],
            ['Cathartic Mage Dedication', 'Settle Emotions', 'activity.tenMinutesOnly'],
            ['Dandy Dedication', 'Influence Rumor', 'activity.atLeastDay'],
            ['Field Propagandist Dedication', 'Spread Propaganda', 'activity.gather'],
            ['Rivethun Emissary Dedication', 'Bond with Spirit', 'activity.tenMinutes'],
            ['Scrounger Dedication', 'Cobble Together', 'activity.tenMinutes'],
            ['Prophesied Monarch Dedication', 'Royal Grace', 'activity.tenMinutes'],
            ['Seat of Power', 'Enter Seat Of Power', 'activity.tenMinutes'],
            ['Craft Runewell', 'Enter Runewell', 'activity.tenMinutesOnly'],
            ['Soulforger Dedication', 'Cleanse Soul Path', 'activity.tenMinutes'],
        ]) {
            const grant = byName(source);
            const required = getRequiredDedications(grant);
            const ded = getFeats().find(f => required.includes(f.name));
            check(owner(20, [...(ded ? [feat(ded.id, ded.level, 'class')] : []), feat(grant.id, grant.level, 'class')]), name, key);
        }
    });

    const count = (sheet: Character, name: string, expected: number) => {
        for (const rows of [getCharacterActions(sheet, 'en'), getPrintActions(sheet, 'en')]) {
            expect(rows.filter(a => a.name === name), name + ' L' + sheet.level).toHaveLength(expected);
        }
    };

    it.each([
        ['Barbarian Dedication', 'Rage'],
        ['Investigator Dedication', 'Pursue a Lead', 'Clue In'],
        ['Necromancer Dedication', 'Command a Thrall'],
        ['Exemplar Dedication', 'Shift Immanence'],
        ['Kineticist Dedication', 'Elemental Blast'],
        ['Scrounger Dedication', 'Cobble Together'],
        ['Venture-Gossip Dedication', 'Tell Me More'],
        ['Curse Maelstrom Dedication', 'Expel Maelstrom'],
        ['Mammoth Lord Dedication', 'Call Companion'],
        ['Soulforger Dedication', 'Manifest Soulforged Armament', 'Cleanse Soul Path'],
        ['Captain Dedication', 'Direct Follower'],
        ['Additional Follower', 'Call Follower'],
        ['Infernal Magic', 'Invoke Infernal Potency'],
        ['Crescent Cross Training', 'Crescent Spray'],
        ['Winged Leap', 'Winged Leap'],
        ["Phoenix's Flight", 'Blazing Conflagration'],
        ['Defy Hell', 'Hellbreaker Strike'],
        ['Cruel Piercing', 'Puncture Flesh'],
        ["Talon's Mark", 'Twist Design', 'Adopt Persona'],
        ['Pack of the Beast Lord', 'Amassed Assault'],
        ['Mature Trained Companion', 'Mesmerizing Performance'],
        ['Crimson Shroud', 'Swirl Crimson Shroud'],
        ['Spellshield', 'Drain Bonded Item'],
    ])('azioni concesse da %s con Dedizione attiva', (name, ...actions) => {
        const grant = byName(name);
        const required = getRequiredDedications(grant);
        const ded = getFeats().find(f => required.includes(f.name));
        for (const id of [grant.id, grant.rawId!]) {
            const plan = [...(ded ? [feat(ded.id, ded.level, 'class')] : []), feat(id, grant.level, 'class')];
            for (const action of actions) {
                count(owner(grant.level, plan), action, 1);
                count(owner(grant.level - 1, plan), action, 0);
                // Only archetype feats are suspended without a Dedication. A mythic destiny
                // or a Dedication with a prerequisite of its own follows the regular feat rules.
                if (ded && grant.traits.includes('archetype') && !grant.traits.includes('dedication')) {
                    count(owner(20, plan.slice(1)), action, 0);
                }
            }
        }
    });

    it.each([
        ['Exemplar', 'firstIkon', 'GyvVXuL0fDaNsa93', '', 'Crash Against Me'],
        ['Champion', 'cause', 'obedience', "Champion's Reaction", 'Iron Command'],
        ['Summoner', 'eidolonType', 'dragon', 'Initial Eidolon Ability', 'Dragon Breath (Eidolon)'],
        ['Summoner', 'eidolonType', 'swarm', 'Initial Eidolon Ability', 'Haunting Visage'],
        ['Thaumaturge', 'implement', 'censer', 'Implement Initiate', 'Swing the Censer'],
        ['Gunslinger', 'way', 'sniper', 'Practiced Reloads', 'Covered Reload'],
        ['Gunslinger', 'way', 'sniper', "Slinger's Readiness", 'One Shot, One Kill'],
    ])('%s, scelta %s %s e talento %s nel piano', (cls, flag, pick, extra, action) => {
        const ded = byName(cls + ' Dedication');
        const choice = parseFeatChoices(ded).find(c => c.flag === flag)!;
        const value = choice.options!.find(o => o.value === pick || o.label.toLowerCase() === pick)!.value;
        const grant = extra ? byName(extra) : ded;
        for (const raw of [false, true]) {
            const entry = (f: typeof grant) => feat(raw ? f.rawId! : f.id, f.level, 'class');
            const unpicked = owner(20, [entry(ded), ...(extra ? [entry(grant)] : [])]);
            count(unpicked, action, 0);
            const sheet = setFeatPlanChoice(unpicked, 0, flag, String(value));
            count(sheet, action, 1);
            count({ ...sheet, level: grant.level - 1 }, action, 0);
            count({ ...sheet, level: grant.level }, action, 1);
            if (extra) count({ ...sheet, feats: [entry(grant)] }, action, 0);
            if (cls === 'Summoner') for (const later of ['Draconic Frenzy', 'Redistribute', 'Sickening Assault']) count(sheet, later, 0);
        }
    });

    it('il Signore dei Non Morti può chiamare un compagno solo dal secondo in poi', () => {
        const sheet = owner(4, [feat('undead-master-dedication', 2, 'class'), feat('additional-companion', 4, 'class')]);
        count(sheet, 'Call Companion', 1);
        count({ ...sheet, level: 3 }, 'Call Companion', 0);
    });

    it('la scelta attuale dell’implemento prevale su quella salvata in precedenza', () => {
        const sheet = owner(10, [feat('thaumaturge-dedication', 2, 'class'), feat('implement-initiate', 6, 'class')]);
        const changed = setFeatPlanChoice(sheet, 0, 'implement', 'censer');
        const stale = { ...changed, thaumaturgeArchetype: { ...changed.thaumaturgeArchetype!, selectedImplement: 'bell' as const } };
        count(stale, 'Swing the Censer', 1);
        count(stale, 'Ring Bell', 0);
    });

    const dualClass = { ...createEmptyCharacter().variantRules, dualClass: true };
    it('Second Ikon offre le altre venti icone, conserva la scelta e concede una sola azione', () => {
        const labels = { language: 'it' as const, t: (key: string) => key, getName: (o: { name: string; nameIt?: string }) => o.nameIt ?? o.name };
        const first = 'GyvVXuL0fDaNsa93';
        const second = 'MhM6u4Stl0jV6CF2';
        for (const raw of [false, true]) {
            const sheet = owner(12, ['Exemplar Dedication', 'Second Ikon'].map(name => {
                const f = byName(name);
                return feat(raw ? f.rawId! : f.id, f.level, 'class');
            }));
            const base = setFeatPlanChoice(sheet, 0, 'firstIkon', first);
            const slot = (c: Character) => getFeatPlanChoices(c, labels, 1)[0];
            const box = slot(base);
            expect(box.options).toHaveLength(20);
            expect(box.options.map(o => o.value)).not.toContain(first);
            expect(box.options.find(o => o.value === second)?.label).toMatch(/mani/i);
            const both = box.select(base, second);
            expect(slot(both).value).toBe(second);
            expect(getGrantedActionRows(both).map(r => [r.level, r.action.name])).toEqual(expect.arrayContaining([
                [2, 'Crash Against Me'], [12, 'Feral Swing'],
            ]));
            for (const level of [12, 11, 12]) {
                count({ ...both, level }, 'Crash Against Me', 1);
                count({ ...both, level }, 'Feral Swing', Number(level === 12));
            }
            count({ ...both, feats: both.feats.slice(1) }, 'Feral Swing', 0);
            const changed = setFeatPlanChoice(both, 0, 'firstIkon', second);
            expect(slot(changed).value).toBe('');
            expect(getGrantedActionRows(changed).filter(r => r.action.name === 'Feral Swing')).toHaveLength(1);
            count(changed, 'Feral Swing', 1);
            count(changed, 'Crash Against Me', 0);
        }
    });

    const casting: NonNullable<Character['spellcasting']> = {
        tradition: 'divine', spellcastingType: 'prepared', keyAbility: 'wis', proficiency: 'trained', spellSlots: {}, knownSpells: [],
    };

    it('Stregone, Previsione segue gli slot del repertorio a 17, 5 e di nuovo 17', () => {
        let c: Character = { ...owner(17, []), classId: getClassIdByName('Sorcerer')!,
            spellcasting: { ...casting, spellcastingType: 'spontaneous', knownSpells: ['foresight'] } };
        for (const level of [17, 5, 17]) {
            c = recalculateCharacter({ ...c, level });
            count(c, 'Foresight', Number(level === 17));
        }
    });

    it.each(['Wizard', 'Witch', 'Magus', 'Necromancer'])('%s, il libro da solo non dà la reazione', cls => {
        const spellId = bySpell('Life Connection');
        const sc = { ...casting, knownSpells: [spellId], grantedSpells: [spellId], spellSlots: { 3: { max: 1, used: 1 } } };
        const sheet = { ...owner(5, []), classId: getClassIdByName(cls)!, spellcasting: sc };
        count(sheet, 'Defend Life', 0);
        count({ ...sheet, spellcasting: { ...sc, preparedSlots: { 3: [{ spellId, expended: true }] } } }, 'Defend Life', 1);
    });

    const bySpell = (name: string) => getSpells().find(s => s.name === name)!.id;
    it('Previsione innata della maschera segue il talento, esclusi gli oggetti', () => {
        for (const id of [byName("Storyteller's Mask").id, byName("Storyteller's Mask").rawId!]) {
            const mask = { ...feat(id, 20, 'class'), choiceMap: { tradition: 'arcane' } };
            const high = recalculateCharacter(owner(20, [feat('wizard-dedication', 2, 'class'), mask]));
            count(high, 'Foresight', 1);
            const low = recalculateCharacter({ ...high, level: 19 });
            count(low, 'Foresight', 0);
            count(recalculateCharacter({ ...low, level: 20 }), 'Foresight', 1);
        }
        const item = { spellId: bySpell('Foresight'), sourceType: 'item' as const, source: 'item', uses: 1, maxUses: 1 };
        count({ ...owner(20, []), spellcasting: { ...casting, innateSpells: [item] } }, 'Foresight', 0);
    });

    it('Previsione dell’Eco dei Momenti Perduti segue la sintonia e il grado', () => {
        const c = recalculateCharacter({ ...owner(17, []), classId: getClassIdByName('Animist')!,
            animistApparitions: { boundApparitions: ['echo-of-lost-moments'] } });
        count(c, 'Foresight', 1);
        count(recalculateCharacter({ ...c, level: 15 }), 'Foresight', 0);
        count(recalculateCharacter({ ...c, animistApparitions: { boundApparitions: [] } }), 'Foresight', 0);
    });

    it.each([['Sink and Swim', 'Water Transfer'], ['Glass Skin', 'Shatter Glass']])('%s concede %s', (name, action) => {
        const f = byName(name);
        for (const id of [f.id, f.rawId!]) {
            const c = owner(f.level, [feat(id, f.level, 'class')]);
            count(c, action, 1);
            count({ ...c, level: f.level - 1 }, action, 0);
        }
    });

    it('il grado scelto dalla Dedizione e le versioni potenziate seguono gli slot della propria fonte', () => {
        const spellId = bySpell('Life Connection');
        const spellSlots = { 3: { max: 1, used: 0 } };
        const sc = { ...casting, spellcastingType: 'spontaneous' as const, spellSlots };
        const entry = { ...sc, archetype: 'Bard', archetypeSlug: 'bard', cantrips: 2, knownSpells: [spellId], spellRanks: { [spellId]: 4 } };
        const sheet = owner(10, []);
        count({ ...sheet, spellcasting: { ...sc, archetypeEntry: entry } }, 'Defend Life', 0);
        const higher = { 4: { max: 1, used: 1 } };
        count({ ...sheet, spellcasting: { ...sc, archetypeEntry: { ...entry, spellSlots: higher } } }, 'Defend Life', 1);
        count({ ...sheet, spellcasting: { ...sc, spellSlots: higher, heightenedSpells: [{ spellId, heightenedLevel: 4 }] } }, 'Defend Life', 1);
    });

    it('un Mago con seconda classe marziale non riceve azioni dal libro', () => {
        const spellId = bySpell('Foresight');
        const sc = { ...casting, knownSpells: [spellId], spellSlots: { 9: { max: 1, used: 0 } } };
        const mage = { ...owner(20, []), classId: getClassIdByName('Wizard')!, spellcasting: sc };
        count({ ...mage, variantRules: dualClass, secondaryClassId: getClassIdByName('Fighter')! }, 'Foresight', 0);
    });

    it('la scelta di Second Ikon ricontrolla la Dedizione anche con la casella già aperta', () => {
        const c = owner(12, [feat('exemplar-dedication', 2, 'class'), feat('second-ikon', 12, 'class')]);
        const first = setFeatPlanChoice(c, 0, 'firstIkon', 'GyvVXuL0fDaNsa93');
        const both = setFeatPlanChoice(first, 1, 'ikon', 'MhM6u4Stl0jV6CF2');
        const refused = setFeatPlanChoice(both, 1, 'ikon', 'GyvVXuL0fDaNsa93');
        count(refused, 'Feral Swing', 1);
        count(refused, 'Crash Against Me', 1);
    });

    it('gli slot ristretti di Padronanza danno la reazione anche dopo il consumo', () => {
        const spellId = bySpell('Foresight');
        const mastery = { source: 'spell-mastery' as const, rank: 9, allowed: [spellId], max: 1, used: 1 };
        count({ ...owner(20, []), classId: getClassIdByName('Wizard')!,
            spellcasting: { ...casting, knownSpells: [spellId], restrictedSlots: [mastery] } }, 'Foresight', 1);
    });

    it('Avenger of Wrath dà anche Colpo Reattivo, senza duplicare il talento', () => {
        const f = byName('Avenger of Wrath');
        for (const id of [f.id, f.rawId!]) {
            const sheet = owner(f.level, [feat(id, f.level, 'class')]);
            count(sheet, 'Host of Wrath', 1);
            count(sheet, 'Reactive Strike', 1);
            count({ ...sheet, level: f.level - 1 }, 'Reactive Strike', 0);
            count({ ...sheet, feats: [...sheet.feats, feat('reactive-strike', 6, 'class')] }, 'Reactive Strike', 1);
        }
    });

    it('Bone Shield permette di parare solo con lo scudo magico, senza duplicare Parare con lo Scudo', () => {
        const sheet = { ...owner(3, []), spellcasting: { ...casting, spellcastingType: 'spontaneous' as const,
            knownSpells: [bySpell('Bone Shield')], spellSlots: { 1: { max: 1, used: 0 } } } };
        count(sheet, 'Shield Block', 1);
        expect(getPrintActions(sheet, 'it').find(a => a.name === 'Parare con lo Scudo')?.descriptionPlain).toMatch(/osso/i);
        count({ ...sheet, feats: [feat('shield-block', 1, 'general')] }, 'Shield Block', 1);
    });

    it('Rewrite Possibility riporta la reazione interna con innesco in entrambe le lingue', () => {
        const sheet = { ...owner(10, []), spellcasting: { ...casting, focusSpells: [bySpell('Rewrite Possibility')] } };
        count(sheet, 'Rewrite Possibility', 1);
        expect(getPrintActions(sheet, 'it').find(a => a.name === 'Riscrivere la Possibilità')?.trigger).toMatch(/fallisce una prova/i);
        expect(getPrintActions(sheet, 'en').find(a => a.name === 'Rewrite Possibility')?.trigger).toMatch(/fails a check/i);
    });

    it('un incantesimo focalizzato condiviso non duplica Colpo Reattivo del talento', () => {
        const spellId = getSpells().find(s => s.name === 'Embodiment of Battle')!.id;
        const sheet = { ...owner(20, []), variantRules: dualClass, secondaryClassId: getClassIdByName('Cleric')!,
            spellcasting: { ...casting, focusSpells: [spellId] } };
        count(sheet, 'Reactive Strike', 1);
        count({ ...sheet, feats: [feat('reactive-strike', 6, 'class')] }, 'Reactive Strike', 1);
    });

    it('il repertorio della seconda classe vale solo con Doppia Classe attiva', () => {
        const spellId = getSpells().find(s => s.name === "Summoner's Precaution")!.id;
        const sheet = { ...owner(20, []), variantRules: dualClass, secondaryClassId: getClassIdByName('Summoner')!,
            secondarySpellcasting: { ...casting, knownSpells: [spellId] } };
        count(sheet, 'Sever Conduit', 1);
        count({ ...sheet, variantRules: { ...dualClass, dualClass: false } }, 'Sever Conduit', 0);
    });

    it('Doppia Classe e Dedizione non duplicano le azioni', () => {
        const sheet = { ...owner(10, [feat('investigator-dedication', 2, 'class')]),
            variantRules: dualClass, secondaryClassId: getClassIdByName('Investigator')! };
        for (const action of ['Pursue a Lead', 'Clue In']) count(sheet, action, 1);
    });

    it('tesi del Mago anche come seconda classe: Scaricare Famiglio sostituisce Scaricare Oggetto Legato', () => {
        const wizard = getClassIdByName('Wizard')!;
        for (const view of [{ classId: wizard }, { secondaryClassId: wizard, variantRules: dualClass }]) {
            const sheet = { ...owner(5, []), ...view };
            count(sheet, 'Drain Bonded Item', 1);
            const familiar = { ...sheet, wizardArcaneThesis: 'improved-familiar-attunement' };
            count(familiar, 'Drain Familiar', 1);
            count(familiar, 'Drain Bonded Item', 0);
            const itRow = getPrintActions(familiar, 'it').find(a => a.name === 'Scaricare Famiglio')!;
            expect(itRow.cost).toBe('free');
            expect(itRow.descriptionPlain).toMatch(/famiglio/i);
            expect(itRow.descriptionPlain).not.toMatch(/oggetto legato/i);
            const plan = getGrantedActionRows(familiar, [{ name: 'Arcane Bond', level: 1 }]);
            expect(plan.map(row => row.action.name)).toEqual(['Drain Familiar']);
            expect(plan[0].action.descriptionIt).toMatch(/famiglio/i);
        }
    });

    it.each([
        ["Summoner's Precaution", 'Sever Conduit'],
        ['Life Connection', 'Defend Life'],
        ['Protect Companion', 'Life Block'],
        ['Instant Armor', 'Armor Up!'],
        ['Lucky Number', "That's My Number"],
        ['Mind of Menace', 'Fight with Fear'],
        ['Ocular Overload', 'Overload Vision'],
        ["Divine Dragon's Watch", "Dragon's Protection"],
        ['Foresight', 'Foresight'],
        ['Thundering Dominance', 'Thundering Roar'],
        ['Bone Flense', 'Erupting Spurs'],
        ['Embodiment of Battle', 'Reactive Strike'],
        ['Revel in Retribution', 'Reactive Strike'],
    ])('%s conferisce %s solo con l’incantesimo conosciuto o preparato', (name, action) => {
        const spell = getSpells().find(s => s.name === name)!;
        const base = owner(20, []);
        const spellId = spell.id;
        const preparedSlots = { [spell.rank]: [{ spellId }] };
        const spellSlots = { [spell.rank]: { max: 1, used: 0 } };
        const cast = (fields: object) => ({ ...base, spellcasting: { ...casting, spellSlots, ...fields } });
        count(base, action, 0);
        count(cast({ knownSpells: [spellId] }), action, 1);
        count(cast({ knownSpells: [spellNameSlug(name)] }), action, 1);
        count(cast({ knownSpells: [spellId], itemGrantedSpells: [spellId] }), action, 0);
        count(cast({ preparedSlots }), action, 1);
        count(cast({ preparedSpells: [{ spellId }], knownSpells: [spellId] }), action, 1);
        const dedication = (archetypeSlug: string, knownSpells: string[]) =>
            cast({ archetypeEntries: [{ archetypeSlug, knownSpells, preparedSlots }] });
        count(dedication('cleric', []), action, 1);
        // A daily cantrip from the Wizard Dedication must still be in the book.
        count(dedication('wizard', [spellId]), action, 1);
        count(dedication('wizard', []), action, spell.rank ? 1 : 0);
        count(cast({ lastPreparedSlots: preparedSlots }), action, 0);
        if (spell.rank) count(cast({ preparedSlots, spellSlots: { [spell.rank]: { max: 0 } } }), action, 0);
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
