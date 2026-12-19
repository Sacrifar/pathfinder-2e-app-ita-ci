/**
 * Dedizioni con un'abilità fissa: «if you were already trained, you instead become trained in a skill of your choice» (o «a Lore skill of your
 * choice»). La scelta deve comparire nel piano sotto il talento, anche quando l'abilità fissa dipende da una scelta del talento stesso (tipo di
 * eidolon, patrono, via, ordine, mistero, stirpe).
 *
 * La prova: riempite tutte le caselle del talento, il personaggio guadagna lo stesso numero di abilità sia che le fisse fossero libere sia che
 * fossero già addestrate.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getDeities } from '../data/deities';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { skills } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { getFeatPlanChoices } from './featPlanChoices';
import { getSkillTrainingSlots } from './skillTrainingSlots';
import { getFeatSkillGrantByName, getFeatSkillGrantNames } from '../data/featSkillGrants';
import { choose } from './__fixtures__/choose';

interface Case {
    /** Sub-choices made on the feat, by option value, before the skill boxes */
    picks?: string[];
    /** The skills the dedication trains on its own */
    fixed?: string[];
    /** «Trained in X or Y; if already trained in both…»: the listed skills, all trained for the check */
    options?: string[];
    /** Skills gained with them already trained, when it is not what a sheet without them gains */
    gain?: number;
}

const CASES: Record<string, Case> = {
    'Alchemist': { fixed: ['Crafting'] },
    'Barbarian': { picks: ['animal'], fixed: ['Athletics'] },
    'Bard': { picks: ['enigma'], fixed: ['Occultism', 'Performance'] },
    'Bloodrager': { picks: ['arcana'], fixed: ['Arcana'] },
    'Campfire Chronicler': { fixed: ['Religion', 'Survival'] },
    'Champion': { fixed: ['Religion', 'Intimidation'] },
    'Cleric': { fixed: ['Religion', 'Intimidation'] },
    'Corpse Tender': { fixed: ['Diplomacy'] },
    // Animal Order: Athletics
    'Druid': { picks: ['POBvoXifa9HaejAg'], fixed: ['Nature', 'Athletics'] },
    'Guardian': { fixed: ['Athletics'] },
    'Gunslinger': { picks: ['drifter'], fixed: ['Acrobatics'] },
    'Harrower': { fixed: ['Occultism'] },
    'Investigator': { fixed: ['Society'] },
    'Juggler': { fixed: ['Performance'] },
    'Kineticist': { fixed: ['Nature'] },
    'Magus': { fixed: ['Arcana'] },
    'Necromancer': { fixed: ['Occultism'] },
    // Battle mystery: Athletics
    'Oracle': { picks: ['gjOGOR30Czpnx3tM'], fixed: ['Religion', 'Athletics'] },
    'Psychic': { picks: ['the-distant-grasp'], fixed: ['Occultism'] },
    'Ranger': { fixed: ['Survival'] },
    'Sorcerer': { picks: ['aberrant'], fixed: ['Intimidation', 'Occultism'] },
    'Spellshot': { fixed: ['Arcana'] },
    'Summoner': { picks: ['beast'], fixed: ['Intimidation', 'Nature'] },
    'Wandering Chef': { fixed: ['Crafting'] },
    'Witch': { picks: ['baba-yaga'], fixed: ['Occultism'] },
    'Wizard': { fixed: ['Arcana'] },
    // Lore
    'Commander': { fixed: ['Warfare Lore'] },
    'Draconic Acolyte': { fixed: ['Dragon Lore'] },
    'Eagle Knight': { fixed: ['Politics Lore'] },
    'Gladiator': { fixed: ['Gladiatorial Lore'] },
    'Golden Legionnaire': { fixed: ['Warfare Lore'] },
    'Stonebound': { fixed: ['Plane Of Earth Lore'] },
    'Twilight Talon': { fixed: ['Espionage Lore'] },
    'Ulfen Guard': { fixed: ['Warfare Lore'] },
    'War Mage': { fixed: ['Warfare Lore'] },
    'Wylderheart': { fixed: ['Demon Lore'] },
    // Intimidation becomes expert instead: only the Lore is replaced
    'Aldori Duelist': { picks: ['{"rank":1,"slug":"acrobatics"}'], fixed: ['Dueling Lore'] },
    'Blackjacket': { fixed: ['Warfare Lore'] },
    'Hellknight': { picks: ['chain'], fixed: ['Hell Lore'] },
    'Lion Blade': { picks: ['deception'], fixed: ['Espionage Lore'] },
    // A choice between listed skills: with all of them trained, one skill of your choice
    'Battle Harbinger': { options: ['Acrobatics', 'Athletics'], gain: 1 },
    'Captain': { options: ['Diplomacy', 'Intimidation'], gain: 1 },
    'Edgewatch Detective': { options: ['Society', 'Thievery'], gain: 1 },
    'Fighter': { options: ['Acrobatics', 'Athletics'], gain: 1 },
    'Ghost Hunter': { options: ['Spirit Lore', 'Haunt Lore'], gain: 1 },
    'Monk': { options: ['Acrobatics', 'Athletics'], gain: 1 },
    // «plus one skill of your choice; if already trained in both, an additional one»
    'Rogue': { options: ['Stealth', 'Thievery'], gain: 2 },
    'Swashbuckler': { picks: ['battledancer'], options: ['Acrobatics', 'Performance'], gain: 1 },
    'Tattooed Historian': { options: ['Diplomacy', 'Performance'], gain: 1 },
    'Thaumaturge': { options: ['Arcana', 'Nature', 'Occultism', 'Religion'], gain: 1 },
};

/** A replacement for a skill already had (promised by the text, or offered by the grant), left out of the sweep, and why */
const EXCLUDED: Record<string, string> = {
    // Two fixed Lores (its two Additional Lore feats) and one replacement for either of them: checked alone below
    'Hellbreaker': 'one or both of the two Lores: a single Lore of your choice',
    'Pure Legion Enforcer': 'a skill of your choice only when already EXPERT in both: trained ones become expert, nothing to replace',
    // What they give depends on ranks, not «one more skill»: exact ranks in concessioniCoppie (Stellar Dancer in dedizioniLoreFisse)
    'Golden League Xun': 'two picks become expert',
    'Jalmeri Heavenseeker': 'expert in one of the two',
    'Nantambu Chime-Ringer': 'expert in one of the two',
    'Rose Warden': 'already trained: expert in Deception or Stealth',
    'Sixth Pillar': 'already expert: expert in another skill',
    'Stellar Dancer': 'already expert: trained in Nature or Fey Lore',
};

const labels = { t: (k: string) => k, getName: (e: { name: string }) => e.name, language: 'en' as const };
const skillNames = skills.filter(s => s.id !== 'lore').map(s => s.name);
const trained = (c: Character) => c.skills.filter(s => s.proficiency !== 'untrained').map(s => s.name);
const dedication = (name: string) => getFeats().find(f => f.name === `${name} Dedication`)!;

/**
 * Fighter 2 (no skill of its own without the class choice) with the dedication `name`, or without it; `known` = skills already trained at
 * 1st level by other sources (skill training, Additional Lore for a Lore)
 */
function sheet(known: string[], name?: string): Character {
    const lores = known.filter(s => s.endsWith(' Lore'));
    const others = known.filter(s => !s.endsWith(' Lore'));
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, deityId: getDeities().find(d => d.name === 'Iomedae')!.id, level: 2,
        manualSkillTraining: others,
        // The dedication first: `rows` reads the boxes of the entry 0
        feats: [
            ...(name ? [{ featId: dedication(name).id, level: 2, slotType: 'class', source: 'class' }] : []),
            ...lores.map(lore => ({ featId: 'additional-lore', level: 1, slotType: 'skill', source: 'skill', choices: [lore] })),
        ],
    } as unknown as Character);
}

const rows = (c: Character) => getFeatPlanChoices(c, labels, 0);

/** Sub-choices first, then every empty box of the dedication with a skill (or Lore) not trained yet */
function fill(start: Character, spec: Case): Character {
    let c = start;
    for (const value of spec.picks ?? []) {
        const row = rows(c).find(r => r.options?.some(o => o.value === value));
        expect(row, `no box offers ${value}`).toBeDefined();
        c = recalculateCharacter(row!.select(c, value));
    }
    for (let pass = 0; pass < 6; pass++) {
        const known = new Set(trained(c).map(s => s.toLowerCase()));
        const free = (value: string) => (skillNames.includes(value) || /\sLore$/.test(value)) && !known.has(value.toLowerCase());
        const row = rows(c).find(r => !r.value && r.options?.some(o => free(o.value)));
        if (!row) break;
        c = recalculateCharacter(row.select(c, row.options!.find(o => free(o.value))!.value));
    }
    return c;
}

describe('Dedizioni con un\'abilità fissa: la scelta per quella già addestrata', () => {
    it.each(Object.entries(CASES))('%s: addestra le sue abilità; se sono già addestrate, se ne scelgono altrettante', (name, spec) => {
        const fresh = fill(sheet([], name), spec);
        for (const skill of spec.fixed ?? []) expect(trained(fresh), `${name} trains ${skill}`).toContain(skill);

        const known = spec.options ?? spec.fixed!;
        const gained = spec.gain ?? trained(fresh).length - trained(sheet([])).length;
        expect(gained).toBeGreaterThan(0);
        const after = fill(sheet(known, name), spec);
        expect(trained(after).length - trained(sheet(known)).length, 'skills gained with them already trained').toBe(gained);
    });

    it('Hellbreaker: con una o entrambe le Lore già addestrate, una Lore a scelta nel piano', () => {
        const boxes = (c: Character) => rows(c).filter(r => r.prompt.startsWith('featChoice.grantLore'));
        expect(boxes(sheet([], 'Hellbreaker'))).toHaveLength(0);
        for (const known of [['Devil Lore'], ['Devil Lore', 'Hellknight Lore']]) expect(boxes(sheet(known, 'Hellbreaker'))).toHaveLength(1);
    });

    it('Dedizione dello Stregone: la sostituzione sta sotto il talento, non in una casella di addestramento al 1° livello (e non due volte)', () => {
        const wizard = (feats: unknown[]) => recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level: 2, feats,
        } as unknown as Character);
        // Imperial: Arcana (already the wizard's) and Society
        const c = wizard([{ featId: 'sorcerer-dedication', level: 2, slotType: 'class', source: 'class', choices: ['imperial'] }]);
        expect(getSkillTrainingSlots(c).overlapSlots).toBe(getSkillTrainingSlots(wizard([])).overlapSlots);
        expect(rows(c).filter(r => r.prompt.startsWith('featChoice.grantSkill'))).toHaveLength(1);
        expect(trained(c)).toContain('Society');
    });

    it('Dedizione del Furiasangue: scegliere l\'abilità prima della tradizione non rompe il ricalcolo', () => {
        const c = sheet(['Arcana'], 'Bloodrager');
        const box = rows(c).find(r => r.options?.some(o => o.value === 'Lore' || o.value === 'Society'))!;
        expect(() => recalculateCharacter(box.select(c, box.options!.find(o => o.value === 'Society' || o.value === 'Lore')!.value))).not.toThrow();
    });

    // Summoner Dedication reads its picks by name (the dragon's tradition shifts the positions of the browser's saves). The plan used to
    // call both menus `grantPick_0`, told apart by their position, and setting one erased the alias of the other
    describe('Evocatore con due abilità a scelta: schede già salvate', () => {
        const PICKS = ['Occultism', 'Arcana'];
        const answered = () => {
            const spec = CASES['Summoner'];
            const start = fill(sheet(spec.fixed!, 'Summoner'), { picks: spec.picks });
            const menus = rows(start).filter(r => r.id.includes('grantPick_'));
            expect(menus).toHaveLength(2);
            let c = start;
            PICKS.forEach((value, i) => { c = recalculateCharacter(choose(rows(c).find(r => r.id === menus[i].id)!, c, value)); });
            return { c, positions: menus.map(m => m.choiceIndex!) };
        };
        const check = (saved: Character) => {
            const c = recalculateCharacter(saved);
            for (const skill of PICKS) expect(trained(c), skill).toContain(skill);
            expect(rows(c).filter(r => r.id.includes('grantPick_')).map(r => r.value)).toEqual(PICKS);
        };
        const withFeat = (c: Character, choices: string[], choiceMap: Record<string, string>): Character =>
            ({ ...c, feats: c.feats.map((f, i) => i === 0 ? { ...f, choices, choiceMap } : f) });
        const others = (c: Character) => Object.fromEntries(Object.entries(c.feats[0].choiceMap ?? {}).filter(([k]) => !k.includes('grantPick_')));

        it.each([0, 1])('dal piano, con il solo nome dell\'ultima scelta (menu %i)', last => {
            const { c, positions } = answered();
            check(withFeat(c, c.feats[0].choices!, { ...others(c), [`summoner-dedication_grantPick_0_${positions[last]}`]: PICKS[last] }));
        });

        // The old feat window saved names with positions, but left the hidden tradition out of `choices`: that array is shifted
        it('dalla vecchia finestra dei talenti: posizioni nei nomi, la tradizione nascosta non salvata', () => {
            const { c, positions } = answered();
            const choices = [...c.feats[0].choices!.slice(0, positions[0]).filter(v => !!v), ...PICKS];
            check(withFeat(c, choices, {
                ...others(c),
                [`summoner-dedication_grantPick_0_${positions[0]}`]: PICKS[0],
                [`summoner-dedication_grantPick_1_${positions[1]}`]: PICKS[1],
            }));
        });
    });

    it('ogni Dedizione il cui testo promette un\'abilità a scelta è nell\'elenco', () => {
        const promises = /already[^.]*(trained|expert)[^.]*(skill of your choice|another skill|different skill|Lore skill of your choice)/i;
        const missing = getFeats()
            .filter(f => f.traits.includes('dedication') && promises.test(f.description.replace(/<[^>]+>/g, ' ')))
            .map(f => f.name.replace(/ Dedication$/, ''))
            .filter(name => !CASES[name] && !EXCLUDED[name]);
        expect(missing).toEqual([]);
    });

    it('ogni Dedizione la cui concessione offre una scelta al posto di un\'abilità già avuta è nell\'elenco', () => {
        const listed = new Set([...Object.keys(CASES), ...Object.keys(EXCLUDED)].map(n => `${n} Dedication`.toLowerCase()));
        const missing = getFeatSkillGrantNames().filter(n => n.endsWith(' dedication') && !listed.has(n)
            && getFeatSkillGrantByName(n)!.steps.some(s => s.already || s.extra || s.pick?.ifAllTrained));
        expect(missing).toEqual([]);
    });
});
