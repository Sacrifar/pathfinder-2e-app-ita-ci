/**
 * Le Lore e le abilità fisse delle Dedizioni. Tre prove, tutte con le Dedizioni prese dal testo del dato (una nuova senza voce fa fallire
 * le guardie):
 *  - ogni Dedizione che nomina una Lore la addestra, o è esclusa con un motivo;
 *  - «addestrato, o esperto se lo eri già»: gradi esatti nei due stati;
 *  - i talenti Lore Aggiuntiva concessi portano la loro Lore (percorso vero di scelta).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter, type Character, type CharacterFeat } from '../types/character';
import { getFeatChoiceDisplayLabels } from './featChoiceDisplay';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats, getHeritages } from '../data/pf2e-loader';
import { getSpecializationsForClass, getKineticistElementFromGateId } from '../data/classSpecializations';
import { getLoreNameIt } from '../data/translations';
import { recalculateCharacter } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getFeatPlanChoices } from './featPlanChoices';
import { resetPlanRecalcMemo } from './planRecalc';
import { applyFeatSkillGrants } from './featSkillEffects';
import { characterBeforeHeritage } from './recalcAbilitiesSkills';
import { applyFeatSelection } from './featSelection';
import { parseGrantedItems } from './featChoiceParsing';
import { fixedGrantedLore } from './grantedLore';
import { buildWalkContext } from './featSkillGrantWalk';
import { normalizeLoreName } from './ancestryBackgroundEffects';
import { getFeatSkillGrantByName, getFeatSkillGrantNames, type GrantStep } from '../data/featSkillGrants';
import { choose } from './__fixtures__/choose';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';

interface Case {
    /** Choice made on the feat, by option value */
    pick?: string;
    /** The choice when the skill is already trained, if the data lists it apart */
    knownPick?: string;
    skills: string[];
}

/** Fixed Lores: what the dedication trains on a sheet that has none of them (rank 1 unless said) */
const LORES: Record<string, Case & { rank?: number }> = {
    'Aldori Duelist': { skills: ['Dueling Lore'] },
    'Alkenstar Agent': { pick: 'Underworld Lore', skills: ['Underworld Lore'] },
    'Blackjacket': { skills: ['Warfare Lore'] },
    'Bright Lion': { skills: ['Mzali Lore'] },
    'Commander': { skills: ['Warfare Lore'] },
    'Demolitionist': { skills: ['Engineering Lore'] },
    'Draconic Acolyte': { skills: ['Dragon Lore'] },
    'Eagle Knight': { skills: ['Politics Lore'] },
    'Firework Technician': { skills: ['Fireworks Lore'] },
    'Gladiator': { skills: ['Gladiatorial Lore'] },
    // Golden Legionnaire (4th), Twilight Talon (4th) and Wild Hunter (8th) grant Additional Lore, which rises by itself at 3rd, 7th and 15th
    'Golden Legionnaire': { skills: ['Warfare Lore'], rank: 2 },
    'Harrower': { skills: ['Fortune-Telling Lore'] },
    'Hellbreaker': { skills: ['Devil Lore', 'Hellknight Lore'] },
    'Hellknight': { skills: ['Hell Lore'] },
    'Kitharodian Actor': { skills: ['Theater Lore'] },
    'Lastwall Sentry': { skills: ['Undead Lore'] },
    'Lion Blade': { skills: ['Espionage Lore'] },
    'Living Monolith': { skills: ['Ancient Osirion Lore'] },
    'Loremaster': { skills: ['Loremaster Lore'] },
    'Magic Warrior': { skills: ['Magic Warrior Lore'] },
    'Oozemorph': { skills: ['Ooze Lore'] },
    'Ostilli Host': { skills: ['Ostilli Lore'] },
    'Pathfinder Agent': { skills: ['Pathfinder Society Lore'] },
    'Red Mantis Assassin': { skills: ['Assassin Lore'] },
    'Runescarred': { skills: ['Thassilon Lore'] },
    'Sister of the Golden Erinys': { skills: ['Devil Lore'] },
    'Stonebound': { skills: ['Plane Of Earth Lore'] },
    'Student of Perfection': { skills: ['Warfare Lore'] },
    'Trick Driver': { skills: ['Driving Lore'], rank: 2 },
    'Turpin Rowe Lumberjack': { skills: ['Milling Lore', 'Forest Lore'] },
    'Twilight Talon': { skills: ['Espionage Lore'], rank: 2 },
    'Ulfen Guard': { skills: ['Warfare Lore'] },
    'Viking': { skills: ['Sailing Lore', 'Warfare Lore'] },
    'War Mage': { skills: ['Warfare Lore'] },
    'Wild Hunter': { skills: ['Hunting Lore'], rank: 3 },
    'Wild Mimic': { skills: ['Wild Mimic Lore'] },
    'Wylderheart': { skills: ['Demon Lore'] },
    'Zephyr Guard': { skills: ['Katapesh Lore'] },
};

const LORE_EXCLUDED: Record<string, string> = {
    'Chelaxian Scion': 'the player picks the Lore of the Additional Lore feat',
    'Pirate': 'the player picks the Lore of the Additional Lore feat (Sailing or a coastal city)',
    'Ghost Hunter': 'Spirit or Haunt Lore is picked: dedizioniGiaAddestrate',
    'Oatia Skysage': 'Astronomy Lore or Occultism is picked',
    'Undead Slayer': 'the player writes the two Lores',
    'Golden League Xun': 'names Underworld Lore for its use, grants no Lore',
    'Infernal Pactbreaker': 'names Legal Lore for its use, grants no Lore',
    'Wandering Chef': 'names Cooking Lore for its use, grants no Lore',
    'Stellar Dancer': 'Fey Lore only replaces Performance: checked alone below',
};

/** «Trained; if already trained, expert instead» */
const UPGRADES: Record<string, Case> = {
    'Aldori Duelist': { pick: '{"rank":1,"slug":"acrobatics"}', knownPick: '{"rank":2,"slug":"acrobatics"}', skills: ['Acrobatics'] },
    'Captivator': { pick: 'deception-trained', knownPick: 'deception-expert', skills: ['Deception'] },
    'Marshal': { pick: 'intimidation-trained', knownPick: 'intimidation-expert', skills: ['Intimidation'] },
    'Hedge Mage': { pick: 'Religion', skills: ['Religion'] },
    'Magaambyan Attendant': { pick: 'Nature', skills: ['Nature'] },
    'Alkenstar Agent': { pick: 'Underworld Lore', skills: ['Underworld Lore'] },
    'Blackjacket': { skills: ['Intimidation'] },
    'Bright Lion': { pick: 'deception', skills: ['Deception', 'Mzali Lore'] },
    'Butterfly Blade': { skills: ['Deception', 'Stealth'] },
    'Dandy': { skills: ['Deception', 'Society'] },
    'Demolitionist': { skills: ['Engineering Lore'] },
    'Field Propagandist': { skills: ['Society'] },
    'Firework Technician': { skills: ['Fireworks Lore'] },
    'Hellknight': { skills: ['Intimidation'] },
    'Kitharodian Actor': { skills: ['Society', 'Theater Lore'] },
    'Lastwall Sentry': { skills: ['Athletics', 'Undead Lore'] },
    'Linguist': { skills: ['Society'] },
    'Lion Blade': { pick: 'deception', skills: ['Deception'] },
    'Living Monolith': { skills: ['Ancient Osirion Lore'] },
    'Magic Warrior': { pick: 'arcana', skills: ['Arcana'] },
    'Oozemorph': { skills: ['Occultism', 'Ooze Lore'] },
    'Ostilli Host': { skills: ['Ostilli Lore'] },
    'Pathfinder Agent': { skills: ['Pathfinder Society Lore'] },
    'Pure Legion Enforcer': { skills: ['Intimidation', 'Religion'] },
    'Red Mantis Assassin': { skills: ['Stealth', 'Assassin Lore'] },
    'Runescarred': { skills: ['Thassilon Lore'] },
    'Shieldmarshal': { skills: ['Society'] },
    'Student of Perfection': { pick: 'acrobatics', skills: ['Acrobatics', 'Warfare Lore'] },
    'Turpin Rowe Lumberjack': { skills: ['Milling Lore', 'Forest Lore'] },
    'Zephyr Guard': { skills: ['Society', 'Katapesh Lore'] },
};

const UPGRADE_EXCLUDED: Record<string, string> = {
    'Game Hunter': 'expert in Survival only with Hunt Prey: its ActiveEffectLike rule',
    'Golden League Xun': 'two picks among listed skills',
    'Guerrilla': 'its own choice offers the trained and the expert entry',
    'Nantambu Chime-Ringer': 'expert only if already trained in both: checked alone below',
    'Undead Slayer': 'the player writes the two Lores: checked alone below',
    'Jalmeri Heavenseeker': 'one pick between two skills',
    'Rose Warden': 'already trained: expert in Deception or Stealth, a pick',
    'Sixth Pillar': 'expert outright, a pick if already expert',
    'Stellar Dancer': 'expert outright, a pick if already expert: checked alone below',
};

const labels = { t: (k: string) => k, getName: (e: { name: string }) => e.name, language: 'en' as const };
const dedications = getFeats().filter(f => f.traits.includes('dedication'));
const short = (name: string) => name.replace(/ Dedication$/, '');
const dedication = (name: string) => dedications.find(f => f.name === `${name} Dedication`)!;
const text = (description: string) => description.replace(/@UUID\[[^\]]*\]\{([^}]*)\}/g, '$1').replace(/<[^>]+>/g, ' ');
const rankOf = (c: Character, name: string) =>
    ['untrained', 'trained', 'expert', 'master', 'legendary'].indexOf(c.skills.find(s => s.name.toLowerCase() === name.toLowerCase())?.proficiency ?? 'untrained');

/** Dedications whose curated grant has such a step and that neither list names: the text guards can miss a new wording */
function grantedOutside(has: (step: GrantStep) => unknown, ...lists: Array<Record<string, unknown>>): string[] {
    const listed = new Set(lists.flatMap(Object.keys).map(n => `${n} Dedication`.toLowerCase()));
    return getFeatSkillGrantNames().filter(n => n.endsWith(' dedication') && !listed.has(n) && getFeatSkillGrantByName(n)!.steps.some(has));
}

function fighter(level: number, extra: Partial<Character> = {}, feats: unknown[] = []): Character {
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, ...extra, feats: feats as CharacterFeat[],
    } as Character);
}

/** Fighter with the dedication (entry 0); `known` = skills and Lores already trained at 1st level by other sources */
function sheet(name: string, known: string[] = [], pick?: string): Character {
    const level = Math.max(2, dedication(name).level);
    const c = fighter(level, { manualSkillTraining: known.filter(s => !s.endsWith(' Lore')) }, [
        { featId: dedication(name).id, level, slotType: 'class', source: 'class' },
        ...known.filter(s => s.endsWith(' Lore')).map(lore => ({ featId: 'additional-lore', level: 1, slotType: 'skill', source: 'skill', choices: [lore] })),
    ]);
    if (!pick) return c;
    const row = getFeatPlanChoices(c, labels, 0).find(r => r.options.some(o => o.value === pick));
    expect(row, `${name}: no box offers ${pick}`).toBeDefined();
    return recalculateCharacter(row!.select(c, pick));
}

describe('Lore fisse delle Dedizioni', () => {
    it.each(Object.entries(LORES))('%s: la addestra', (name, spec) => {
        const c = sheet(name, [], spec.pick);
        for (const lore of spec.skills) {
            expect(rankOf(c, lore), lore).toBe(spec.rank ?? 1);
            expect(getLoreNameIt(lore), `${lore}: nome italiano`).toMatch(/^Sapienza \(/);
        }
    });

    it('ogni Dedizione che nomina una Lore è nell\'elenco', () => {
        const missing = dedications.filter(f => /\bLore\b/.test(text(f.description))).map(f => short(f.name))
            .filter(name => !LORES[name] && !LORE_EXCLUDED[name]);
        expect(missing).toEqual([]);
        expect(grantedOutside(s => s.skill?.endsWith(' Lore'), LORES, LORE_EXCLUDED), 'by the grant').toEqual([]);
    });
});

describe('«addestrato, o esperto se lo eri già»', () => {
    it.each(Object.entries(UPGRADES))('%s: addestrato da zero, esperto se lo eri già', (name, spec) => {
        const fresh = sheet(name, [], spec.pick);
        const known = sheet(name, spec.skills, spec.knownPick ?? spec.pick);
        for (const skill of spec.skills) {
            expect(rankOf(fresh, skill), `${skill} da zero`).toBe(1);
            expect(rankOf(known, skill), `${skill} già addestrata`).toBe(2);
        }
    });

    // L'audit sceltaTalenti (C20) toglie le regole, non le concessioni curate: per queste quattro l'abilità scelta la addestra la
    // concessione («@ownSkill»), quindi l'audit non prova più né che prima della scelta non succede niente né che la scelta decide
    it.each([
        ['Bright Lion', 'deception', 'diplomacy'], ['Lion Blade', 'deception', 'stealth'],
        ['Magic Warrior', 'arcana', 'nature'], ['Student of Perfection', 'acrobatics', 'athletics'],
    ])('%s: senza scelta né %s né %s; con la seconda solo quella', (name, first, second) => {
        const ranks = (c: Character) => [rankOf(c, first), rankOf(c, second)];
        expect(ranks(sheet(name))).toEqual([0, 0]);
        expect(ranks(sheet(name, [], second))).toEqual([0, 1]);
    });

    it('ogni Dedizione con quella frase è nell\'elenco', () => {
        const phrase = /already[^.]*\bexpert\b|\bexpert\b[^.]*already/i;
        const missing = dedications.filter(f => phrase.test(text(f.description))).map(f => short(f.name))
            .filter(name => !UPGRADES[name] && !UPGRADE_EXCLUDED[name]);
        expect(missing).toEqual([]);
        expect(grantedOutside(s => s.rank === 'upgrade' && !s.pick, UPGRADES, UPGRADE_EXCLUDED), 'by the grant').toEqual([]);
    });

    it('Dandy: nessuna casella vuota', () => {
        for (const known of [[], ['Deception', 'Society']]) expect(getFeatPlanChoices(sheet('Dandy', known), labels, 0)).toEqual([]);
    });

    it.each(['Field Propagandist', 'Linguist', 'Shieldmarshal', 'Runescarred'])('%s: nessuna abilità a scelta in più', name => {
        const boxes = getFeatPlanChoices(sheet(name, ['Society', 'Arcana']), labels, 0);
        expect(boxes.filter(r => r.options.some(o => o.value === 'Acrobatics'))).toEqual([]);
    });

    it.each(['Linguist', 'Red Mantis Assassin'])('%s: il grado è automatico, nessuna casella da scegliere', name => {
        for (const known of [[], ['Society', 'Stealth']]) {
            const boxes = getFeatPlanChoices(sheet(name, known), labels, 0);
            expect(boxes.filter(r => r.options.some(o => /^\d$/.test(o.value)))).toEqual([]);
        }
    });

    // Not a dedication, the same pattern: the last rank box of the feats
    it('Animal Actor: Natura e la Lore dell\'animale scelto, esperto se le avevi già; nessuna casella del grado', () => {
        // The Dedication Animal Actor requires (without it the feat does nothing): it trains Society and Theater Lore, not what is measured here
        const kitharodian = { featId: 'kitharodian-actor-dedication', level: 2, slotType: 'class', source: 'class' } as CharacterFeat;
        const actor = (lore: string, known: string[] = []) => migrateCharacter(fighter(4, { manualSkillTraining: known }, [
            { featId: 'animal-actor', level: 4, slotType: 'class', source: 'class', choices: ['2', lore], choiceMap: { 'animal-actor_rank_0': '2' } },
            kitharodian,
        ]));
        const fresh = recalculateCharacter(actor('Canine Lore'));
        expect([rankOf(fresh, 'Nature'), rankOf(fresh, 'Canine Lore')]).toEqual([1, 1]);
        expect(rankOf(recalculateCharacter(actor('Canine Lore', ['Nature'])), 'Nature')).toBe(2);

        const empty = fighter(4, {}, [{ featId: 'animal-actor', level: 4, slotType: 'class', source: 'class' }, kitharodian]);
        const boxes = getFeatPlanChoices(empty, labels, 0);
        expect(boxes).toHaveLength(1);
        expect(rankOf(recalculateCharacter(choose(boxes[0], empty, 'Ursine Lore')), 'Ursine Lore')).toBe(1);
    });

    // Only the dedication's own menu says which skill: not what is typed for the replacement Lore
    it.each(['Medicine', 'Stealth'])('Lion Blade: «%s» scritto nella casella della Lore non è l\'abilità della Dedizione', typed => {
        const c = fighter(2, {}, [
            { featId: dedication('Lion Blade').id, level: 2, slotType: 'class', source: 'class' },
            { featId: 'additional-lore', level: 1, source: 'skill', slotType: 'skill', choices: ['Espionage Lore'] },
        ]);
        const box = getFeatPlanChoices(c, labels, 0).find(b => b.text)!;
        const after = recalculateCharacter(choose(box, c, typed));
        expect(rankOf(after, typed)).toBe(0);
        expect(rankOf(after, `${typed} Lore`)).toBe(1);
    });

    // Sheets saved while the rank was a box: the old pick («1» / «2») neither trains nor shows, and the other picks stay
    describe('schede salvate con la casella del grado', () => {
        const saved = (name: string, choices: string[], choiceMap?: Record<string, string>) => recalculateCharacter(migrateCharacter(
            fighter(2, {}, [{ featId: dedication(name).id, level: 2, slotType: 'class', source: 'class', choices, ...(choiceMap ? { choiceMap } : {}) }])));

        it('Linguista: «esperto» scelto senza essere addestrati ora dà addestrato', () => {
            const c = saved('Linguist', ['2'], { 'linguist-dedication_rank_0': '2' });
            expect(rankOf(c, 'Society')).toBe(1);
            expect(c.feats[0].choices).toEqual([]);
            expect(c.feats[0].choiceMap).toEqual({});
        });

        it('grado nella mappa ma nessuna scelta salvata: la chiave del grado se ne va comunque', () => {
            expect(saved('Linguist', [], { 'linguist-dedication_rank_0': '2' }).feats[0].choiceMap).toEqual({});
        });

        // The alias carries the position of its box, which the rank box pushed to 1
        const SANCT = 'red-mantis-assassin-dedication_redMantisAssassinDedication_1';
        it('Mantide Rossa: l\'alias scala col resto, e svuotata la casella non resta nessun «unholy»', () => {
            const c = saved('Red Mantis Assassin', ['2', 'unholy'], { 'red-mantis-assassin-dedication_rank_0': '2', [SANCT]: 'unholy' });
            expect(c.feats[0].choiceMap).toEqual({ 'red-mantis-assassin-dedication_redMantisAssassinDedication_0': 'unholy' });
            const cleared = recalculateCharacter(migrateCharacter(getFeatPlanChoices(c, labels, 0)[0].select(c, '')));
            expect(Object.values(cleared.feats[0].choiceMap ?? {})).not.toContain('unholy');
        });

        it.each<[string, Record<string, string> | undefined, string | null]>([
            ['con choiceMap', { 'red-mantis-assassin-dedication_rank_0': '2', [SANCT]: 'unholy' }, '2'],
            ['solo con choices', undefined, '2'],
            ['con il grado mai scelto', { [SANCT]: 'unholy' }, null], // a hole in the saved array
        ])('Mantide Rossa %s: la santificazione scelta resta', (_name, map, rank) => {
            const c = saved('Red Mantis Assassin', [rank as string, 'unholy'], map);
            expect(rankOf(c, 'Stealth')).toBe(1);
            const boxes = getFeatPlanChoices(c, labels, 0);
            expect(boxes.map(r => r.value)).toEqual(['unholy']);
            expect(getFeatChoiceDisplayLabels(c, labels).get(0)).toHaveLength(1);
        });
    });

    it('Nantambu Chime-Ringer: addestrato nell\'altra; esperto solo se le avevi già entrambe', () => {
        expect(rankOf(sheet('Nantambu Chime-Ringer', [], 'Occultism'), 'Occultism')).toBe(1);
        const one = sheet('Nantambu Chime-Ringer', ['Arcana'], 'Occultism');
        expect([rankOf(one, 'Arcana'), rankOf(one, 'Occultism')]).toEqual([1, 1]);
        expect(rankOf(sheet('Nantambu Chime-Ringer', ['Arcana', 'Occultism'], 'Arcana'), 'Arcana')).toBe(2);
    });

    it('Undead Slayer: le due Lore scritte dal giocatore, esperto in quella che avevi già', () => {
        const c = fighter(2, {}, [
            { featId: dedication('Undead Slayer').id, level: 2, slotType: 'class', source: 'class', choices: ['Ghost Lore', 'Vampire Lore'] },
            { featId: 'additional-lore', level: 1, slotType: 'skill', source: 'skill', choices: ['Ghost Lore'] },
        ]);
        expect([rankOf(c, 'Ghost Lore'), rankOf(c, 'Vampire Lore')]).toEqual([2, 1]);
    });

    it('Guerrilla: nessuna abilità a scelta oltre alla sua', () => {
        expect(getFeatPlanChoices(sheet('Guerrilla', ['Deception', 'Thievery']), labels, 0)).toHaveLength(1);
    });

    it('Stellar Dancer: esperto in Esibizione; se lo eri già, Natura o Sapienza (Fate)', () => {
        const fresh = sheet('Stellar Dancer');
        expect(rankOf(fresh, 'Performance')).toBe(2);
        expect(getFeatPlanChoices(fresh, labels, 0)).toEqual([]);

        const expert = fighter(4, { manualSkillTraining: ['Performance'], skillIncreases: { 3: 'performance' } },
            [{ featId: dedication('Stellar Dancer').id, level: 4, slotType: 'class', source: 'class' }]);
        const [box] = getFeatPlanChoices(expert, labels, 0);
        expect(box.options.map(o => o.value)).toEqual(['Nature', 'Fey Lore']);
        expect(rankOf(recalculateCharacter(box.select(expert, 'Fey Lore')), 'Fey Lore')).toBe(1);
    });

    it('Harrower: la scelta salvata al posto di Occultismo resta quella', () => {
        const c = fighter(2, { manualSkillTraining: ['Occultism'] },
            [{ featId: dedication('Harrower').id, level: 2, slotType: 'class', source: 'class', choices: ['Arcana'] }]);
        expect(rankOf(c, 'Arcana')).toBe(1);
        expect(rankOf(c, 'Occultism')).toBe(1);
    });
});

// The dedication's own free copy of Additional Lore is not «already trained»: in both orders, the box is there if and only if the
// sheet applies its pick
describe.each([['Hellknight', 'Hell Lore'], ['Lion Blade', 'Espionage Lore'], ['Aldori Duelist', 'Dueling Lore'], ['Hellbreaker', 'Devil Lore']])(
    '%s: la Lore presa a parte e la copia concessa dal talento', (name, lore) => {
        const ded = () => dedication(name);
        const level = () => Math.max(2, ded().level);
        const take = (c: Character) => applyFeatSelection(c, { feat: ded(), source: 'class', slotType: 'class', level: level(), grantedItems: parseGrantedItems(ded()) }, 0)!;
        const own: CharacterFeat = { featId: 'additional-lore', level: 1, source: 'skill', slotType: 'skill', choices: [lore] };
        const withOwn = (c: Character) => recalculateCharacter({ ...c, feats: [...c.feats, own] });
        const withoutOwn = (c: Character) => recalculateCharacter({ ...c, feats: c.feats.filter(f => !(f.featId === 'additional-lore' && !f.grantedBy)) });
        const box = (c: Character) => getFeatPlanChoices(c, labels).find(r => r.prompt.startsWith('featChoice.grantLore'));
        const copies = (c: Character) => c.feats.filter(f => f.featId === 'additional-lore' && f.grantedBy).map(f => normalizeLoreName(f.choices?.[0] || fixedGrantedLore(f.grantedBy) || ''));

        it.each([
            ['Lore presa prima', () => take(withOwn(fighter(level())))],
            ['talento preso prima', () => withOwn(take(fighter(level())))],
        ])('%s', (_order, build) => {
            const c = build();
            expect(box(c), 'the box, with the Lore held from elsewhere').toBeDefined();
            const value = box(c)!.options.map(o => o.value).find(v => v !== 'Lore' && !/^(Hell|Hellknight|Devil|Espionage|Dueling) Lore$/.test(v))!;
            const picked = recalculateCharacter(box(c)!.select(c, value));
            expect(rankOf(picked, value)).toBe(1);
            expect(new Set(copies(picked)).size, `copies: ${copies(picked)}`).toBe(copies(picked).length);

            const removed = withoutOwn(picked);
            expect(box(removed), 'no box once the other source is gone').toBeUndefined();
            expect(rankOf(removed, value), 'the stored pick does nothing').toBe(0);
            expect(rankOf(withOwn(removed), value), 'and it comes back with the source').toBe(1);
        });
    });

// A level spends its increases after its feats: a Lore bought with that level's increase is not «already trained» for them
it('Ladro, Lama del Leone al 2° e aumento del 2° su Spionaggio: nessuna casella, e la scelta salvata non conta', () => {
    const feat = dedication('Lion Blade');
    const rogue = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 2 } as Character);
    const taken = applyFeatSelection(rogue, { feat, source: 'class', slotType: 'class', level: 2, grantedItems: parseGrantedItems(feat) }, 0)!;
    const c = recalculateCharacter({
        ...taken, skillIncreases: { 2: 'Espionage Lore' },
        feats: taken.feats.map(f => (f.featId === feat.rawId || f.featId === feat.id ? { ...f, choices: ['deception', 'Fishing Lore'], choiceMap: { [`${feat.id}_grantPick_0_1`]: 'Fishing Lore' } } : f)),
    });
    expect(getFeatPlanChoices(c, labels).filter(r => r.prompt.startsWith('featChoice.grantLore'))).toEqual([]);
    expect(rankOf(c, 'Fishing Lore')).toBe(0);
    expect(rankOf(c, 'Espionage Lore'), 'trained by the feat, expert with the increase').toBe(2);
});

// The copy is on the sheet, and the same Lore arrives later from something that is not an Additional Lore feat: it is «already
// trained» all the same, so the replacement pick is offered and counts
// The data writes «imtimidation-trained»: the option is corrected, and a pick saved with the typo is renamed at load
it('Maresciallo: la scelta salvata col refuso addestra Intimidazione', () => {
    const feat = dedication('Marshal');
    const c = migrateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 2,
        feats: [{ featId: feat.id, level: 2, source: 'class', slotType: 'class', choices: ['imtimidation-trained'], choiceMap: { 'marshal-skill': 'imtimidation-trained' } }],
    } as unknown as Character);
    expect(c.feats[0].choices).toEqual(['intimidation-trained']);
    expect(c.feats[0].choiceMap).toEqual({ 'marshal-skill': 'intimidation-trained' });
    expect(rankOf(recalculateCharacter(c), 'Intimidation')).toBe(1);
});

describe('Lore della copia data anche da un’altra fonte: compare la sostitutiva', () => {
    const take = (c: Character, name: string, level: number) => {
        const feat = dedication(name);
        return applyFeatSelection(c, { feat, source: 'class', slotType: 'class', level, grantedItems: parseGrantedItems(feat) }, 0)!;
    };
    const withReplacement = (c: Character) => {
        const feat = dedication('Lion Blade');
        return recalculateCharacter({
            ...c,
            feats: c.feats.map(f => (f.featId === feat.rawId || f.featId === feat.id
                ? { ...f, choices: ['deception', 'Fishing Lore'], choiceMap: { [`${feat.id}_grantPick_0_1`]: 'Fishing Lore' } } : f)),
        });
    };
    // The boxes of Lion Blade's own entry: a later dedication with the same Lore rightly has its own replacement box
    const offered = (c: Character) => {
        const feat = dedication('Lion Blade');
        const index = c.feats.findIndex(f => f.featId === feat.rawId || f.featId === feat.id);
        return getFeatPlanChoices(c, labels, index).filter(r => r.prompt.startsWith('featChoice.grantLore')).length;
    };
    const check = (c: Character) => {
        const picked = withReplacement(c);
        expect(offered(picked), 'casella nel piano').toBeGreaterThan(0);
        expect(rankOf(picked, 'Fishing Lore'), 'la scelta vale').toBe(1);
    };
    const copies = (c: Character) => c.feats.filter(f => f.grantedBy === dedication('Lion Blade').id).length;

    it('concessione curata di un altro talento (Avowed Insight)', () => {
        const rogue = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 4 } as Character);
        const taken = take(rogue, 'Lion Blade', 4);
        expect(copies(taken)).toBe(1);
        const other = getFeats().find(f => f.name === 'Avowed Insight')!;
        check({ ...taken, feats: [...taken.feats, { featId: other.rawId || other.id, level: 2, source: 'class', slotType: 'class', choices: ['Espionage Lore'] } as CharacterFeat] });
    });

    it.each([
        ['aumento di abilità di un livello precedente', { skillIncreases: { 3: 'Espionage Lore' } }],
        ['aumento Custom di un livello precedente', { extraSkillIncreases: { 3: 1 }, extraSkillIncreaseChoices: { 3: ['Espionage Lore'] } }],
    ])('%s', (_label, patch) => {
        const rogue = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 4 } as Character);
        const taken = take(rogue, 'Lion Blade', 4);
        expect(copies(taken)).toBe(1);
        check(recalculateCharacter({ ...taken, ...patch } as Character));
    });

    // A Lore of a LATER level is not held yet at the level of the feat: no box in the plan, and the stored pick does nothing
    it.each([
        ['Sapienza Aggiuntiva', { featId: 'additional-lore', level: 4, source: 'skill', slotType: 'skill', choices: ['Espionage Lore'] }],
        ['Dedizione dell’Artiglio del Crepuscolo', undefined],
    ])('presa a un livello successivo (%s): niente sostitutiva, né nel piano né sulla scheda', (_label, entry) => {
        const rogue = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 4 } as Character);
        const taken = take(rogue, 'Lion Blade', 2);
        expect(copies(taken)).toBe(1);
        const later = entry
            ? recalculateCharacter({ ...taken, feats: [...taken.feats, entry as CharacterFeat] })
            : take(taken, 'Twilight Talon', 4);
        const picked = withReplacement(later);
        expect(offered(picked), 'casella nel piano').toBe(0);
        expect(rankOf(picked, 'Fishing Lore'), 'scelta nascosta').toBe(0);
    });

    // The other order: the later Lore is on the sheet first, so the feat gets no copy of its own
    it.each([
        ['Sapienza Aggiuntiva', { featId: 'additional-lore', level: 4, source: 'skill', slotType: 'skill', choices: ['Espionage Lore'] }],
        ['Dedizione dell’Artiglio del Crepuscolo', undefined],
    ])('già presa a un livello successivo (%s), poi il talento al 2°: niente sostitutiva nascosta', (_label, entry) => {
        const rogue = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 4 } as Character);
        const first = entry
            ? recalculateCharacter({ ...rogue, feats: [...rogue.feats, entry as CharacterFeat] })
            : take(rogue, 'Twilight Talon', 4);
        const picked = withReplacement(take(first, 'Lion Blade', 2));
        expect(offered(picked), 'casella nel piano').toBe(0);
        expect(rankOf(picked, 'Fishing Lore'), 'scelta nascosta').toBe(0);
    });

    // The replacement is chosen while the Lore is held at 1st level; then Additional Lore moves above the feat's level
    it('Lore Aggiuntiva spostata dal 1° al 4°: la sostitutiva salvata non vale più, anche al 3°', () => {
        const lore = { featId: 'additional-lore', level: 1, source: 'skill', slotType: 'skill', choices: ['Espionage Lore'] } as CharacterFeat;
        const fighter = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 6, feats: [lore] } as Character);
        const picked = withReplacement(take(fighter, 'Lion Blade', 2));
        expect(rankOf(picked, 'Fishing Lore'), 'col 1° la scelta vale').toBe(1);
        const moved = { ...picked, feats: picked.feats.map(f => (f.featId === 'additional-lore' ? { ...f, level: 4 } : f)) };
        for (const level of [6, 3]) {
            const c = recalculateCharacter({ ...moved, level });
            expect(offered(c), `casella al ${level}°`).toBe(0);
            expect(rankOf(c, 'Fishing Lore'), `grado al ${level}°`).toBe(0);
        }
    });

    // The level plan counts the whole level: a same-level source listed AFTER the feat counts on the sheet too
    it('concessione curata dello stesso livello, elencata dopo il talento', () => {
        const rogue = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 4 } as Character);
        const taken = take(rogue, 'Lion Blade', 4);
        expect(copies(taken)).toBe(1);
        const other = getFeats().find(f => f.name === 'Avowed Insight')!;
        check({ ...taken, feats: [...taken.feats, { featId: other.rawId || other.id, level: 4, source: 'class', slotType: 'class', choices: ['Espionage Lore'] } as CharacterFeat] });
    });

    // Same level: one criterion for plan and sheet, whatever the source and the order of the entries
    it('Commander Dedication elencata prima di Avowed Insight (Warfare) allo stesso livello: la scelta vale', () => {
        const rogue = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 4 } as Character);
        const taken = take(rogue, 'Commander', 4);
        const other = getFeats().find(f => f.name === 'Avowed Insight')!;
        const commander = dedication('Commander');
        const c = recalculateCharacter({
            ...taken,
            feats: [...taken.feats.map(f => (f.featId === commander.rawId || f.featId === commander.id ? { ...f, choices: ['Fishing Lore'] } : f)),
                { featId: other.rawId || other.id, level: 4, source: 'class', slotType: 'class', choices: ['Warfare Lore'] } as CharacterFeat],
        });
        const index = c.feats.findIndex(f => f.featId === commander.rawId || f.featId === commander.id);
        expect(getFeatPlanChoices(c, labels, index).filter(r => r.prompt.startsWith('featChoice.grantLore')).length, 'casella nel piano').toBeGreaterThan(0);
        expect(rankOf(c, 'Fishing Lore'), 'la scelta vale').toBe(1);
    });

    it('Natural Skill su «Espionage» allo stesso livello: la sostitutiva di Lion Blade vale', () => {
        const rogue = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 4 } as Character);
        let c = take(rogue, 'Lion Blade', 4);
        c = recalculateCharacter({ ...c, feats: [...c.feats, { featId: 'natural-skill', level: 4, source: 'ancestry', slotType: 'ancestry' } as CharacterFeat] });
        const at = c.feats.length - 1;
        c = choose(getFeatPlanChoices(c, labels, at)[0], c, 'Lore');
        c = getFeatPlanChoices(c, labels, at).find(r => r.text)!.select(c, 'Espionage Lore');
        check(recalculateCharacter(c));
    });

    // Two feats of one level asking about the SAME Lore must not each find it «already trained» thanks to the other
    it('Lion Blade e Twilight Talon (Espionage) allo stesso livello: una sola sostitutiva, per il secondo in elenco', () => {
        const rogue = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 4, variantRules: { freeArchetype: true } } as Character);
        const talon = dedication('Twilight Talon');
        const c = applyFeatSelection(take(rogue, 'Lion Blade', 4), { feat: talon, source: 'bonus', slotType: 'archetype', level: 4, grantedItems: parseGrantedItems(talon) }, 1)!;
        expect(c.feats.filter(f => !f.grantedBy), 'entrambe le Dedizioni').toHaveLength(2);
        const boxes = ['Lion Blade', 'Twilight Talon'].map(name => {
            const feat = dedication(name);
            const index = c.feats.findIndex(f => f.featId === feat.rawId || f.featId === feat.id);
            return getFeatPlanChoices(c, labels, index).filter(r => r.prompt.startsWith('featChoice.grantLore')).length;
        });
        expect(boxes[0]).toBe(0);
        expect(boxes[1]).toBeGreaterThan(0);
        expect(rankOf(withReplacement(c), 'Fishing Lore'), 'la scelta di Lion Blade, senza casella, non vale').toBe(0);
    });

    // Whatever arrives at the feat's level counts, in any order of the entries
    it.each([
        ['Avowed Insight (Warfare) e Commander', 'Commander', 'Avowed Insight', 'Warfare Lore'],
        ['Additional Lore (Espionage) e Lion Blade', 'Lion Blade', 'Additional Lore', 'Espionage Lore'],
    ])('l’ordine delle voci dello stesso livello non cambia la scheda: %s', (_, name, other, lore) => {
        const rogue = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 4 } as Character);
        const source = getFeats().find(f => f.name === other)!;
        const feat = dedication(name);
        const taken = take(rogue, name, 4);
        const picked = taken.feats.map(f => (f.featId === feat.rawId || f.featId === feat.id
            ? { ...f, choices: [...(name === 'Lion Blade' ? ['deception'] : []), 'Fishing Lore'] } : f));
        const extra = { featId: source.rawId || source.id, level: 4, source: 'class', slotType: 'class', choices: [lore] } as CharacterFeat;
        const skillsOf = (feats: CharacterFeat[]) => recalculateCharacter({ ...taken, feats }).skills
            .map(s => `${s.name}:${s.proficiency}`).sort();
        expect(skillsOf([...picked, extra])).toEqual(skillsOf([extra, ...picked]));
        expect(skillsOf([...picked, extra])).toContain('Fishing Lore:trained');
    });

    // The saved pick stays on the entry (builder rule): the feat list says it is not active
    it.each([
        ['en', 'not active', 'Fishing Lore, not active'], ['it', 'non attiva', 'Sapienza (Pesca), non attiva'],
    ] as const)('sostitutiva salvata che non vale più, %s («%s»): la lista dei talenti la dice intera', (language, note, whole) => {
        const dictionary = language === 'it' ? itDict : en;
        const l = { t: (key: string) => dictionary[key] || key, language, getName: (e: { name: string }) => e.name };
        const feat = dedication('Lion Blade');
        const rogue = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 4 } as Character);
        const taken = take(rogue, 'Lion Blade', 2);
        const index = taken.feats.findIndex(f => f.featId === feat.rawId || f.featId === feat.id);
        const shown = (later: CharacterFeat[]) => {
            const c = recalculateCharacter({ ...taken, feats: [...taken.feats.map((f, i) => (i === index ? { ...f, choices: ['deception', 'Fishing Lore'] } : f)), ...later] });
            const inactive = new Set<string>();
            const labelsOfEntry = getFeatChoiceDisplayLabels(c, l, undefined, inactive).get(index) ?? [];
            return { labelsOfEntry, inactive: [...inactive] };
        };
        const off = shown([]);
        expect(off.labelsOfEntry.at(-1)).toBe(whole);
        expect(off.inactive).toEqual([off.labelsOfEntry.at(-1)]);
        // With the Lore from another feat of the same level the replacement holds again
        const on = shown([{ featId: 'additional-lore', level: 2, source: 'skill', slotType: 'skill', choices: ['Espionage Lore'] } as CharacterFeat]);
        expect(on.inactive).toEqual([]);
        expect(on.labelsOfEntry.join(' ')).not.toContain(note);
    });

    // Gemini on d17c4f002: the order of one level's feats. Free Archetype: one class slot and one archetype slot per level
    const freeFighter = (level: number) => recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!,
        level, variantRules: { freeArchetype: true } } as Character);
    const entryOf = (name: string, level: number, choices: string[], slotType: 'class' | 'archetype' = 'class') => {
        const feat = getFeats().find(f => f.name === name)!;
        return { featId: feat.rawId || feat.id, level, source: slotType === 'class' ? 'class' : 'bonus', slotType, choices } as CharacterFeat;
    };
    const bothOrders = [['il primo', false], ['il secondo', true]] as const;
    const grantBoxes = (c: Character, entry: CharacterFeat) => getFeatPlanChoices(c, labels, c.feats.findIndex(f => f.featId === entry.featId))
        .filter(r => r.prompt.startsWith('featChoice.grant')).length;

    // Commander («if already trained, another Lore») and Student of Perfection («trained, or expert»): one benefit, not both
    it.each(bothOrders)('Commander e Student of Perfection al 2°, %s in ordine inverso: Warfare addestrata più la Lore a scelta', (_, swapped) => {
        const commander = entryOf('Commander Dedication', 2, ['Fishing Lore']);
        const student = entryOf('Student of Perfection Dedication', 2, [], 'archetype');
        const c = recalculateCharacter({ ...freeFighter(2), feats: swapped ? [student, commander] : [commander, student] });
        expect([rankOf(c, 'Warfare Lore'), rankOf(c, 'Fishing Lore')]).toEqual([1, 1]);
        expect(grantBoxes(c, commander)).toBe(1);
    });

    it.each(bothOrders)('Lore fissa (Avowed Insight) e «addestrato o esperto» (Student) sulla stessa Lore, %s in ordine inverso: esperto', (_, swapped) => {
        const insight = entryOf('Avowed Insight', 4, ['Warfare Lore']);
        const student = entryOf('Student of Perfection Dedication', 4, [], 'archetype');
        const c = recalculateCharacter({ ...freeFighter(4), feats: swapped ? [student, insight] : [insight, student] });
        expect(rankOf(c, 'Warfare Lore')).toBe(2);
    });

    // Dynamic skills: Harrower trains Occultism, and so does the patron picked in Witch Dedication
    it.each(bothOrders)('Harrower e Witch (patrono occulto) al 4°, %s in ordine inverso: una sola sostitutiva', (_, swapped) => {
        const harrower = entryOf('Harrower Dedication', 4, ['Survival']);
        const witch = entryOf('Witch Dedication', 4, ['baba-yaga', 'Athletics'], 'archetype');
        const c = recalculateCharacter({ ...freeFighter(4), feats: swapped ? [witch, harrower] : [harrower, witch] });
        expect(rankOf(c, 'Occultism')).toBe(1);
        expect(rankOf(c, 'Survival') + rankOf(c, 'Athletics')).toBe(1);
        expect([rankOf(c, 'Survival'), rankOf(c, 'Athletics')]).toEqual([grantBoxes(c, harrower), grantBoxes(c, witch)]);
    });

    // A long chain: every feat is judged on the sheet without it, however deep that goes
    it('catena Lama del Leone, Commander, Aldori: nessuna sostitutiva si accende da sola, piano e scheda concordi', () => {
        const lion = entryOf('Lion Blade Dedication', 2, ['deception', 'Warfare Lore']);
        const extra = { featId: 'additional-lore', level: 4, source: 'skill', slotType: 'skill', choices: ['Espionage Lore'] } as CharacterFeat;
        const commander = entryOf('Commander Dedication', 4, ['Dueling Lore']);
        const aldori = entryOf('Aldori Duelist Dedication', 6, ['acrobatics', 'Fishing Lore']);
        const c = recalculateCharacter({ ...freeFighter(6), feats: [lion, extra, commander, aldori] });
        expect(rankOf(c, 'Fishing Lore')).toBe(0);
        expect(grantBoxes(c, aldori)).toBe(0);
    });

    // The reviewer's legal sheet (revisione 772-d): three Dedications in a row, each with a saved replacement
    it('Lama del Leone al 2°, Lore Aggiuntiva al 4°, Commander al 6°, Aldori al 10°: Pesca non addestrata', () => {
        const lion = entryOf('Lion Blade Dedication', 2, ['deception', 'Warfare Lore'], 'archetype');
        const extra = { featId: 'additional-lore', level: 4, source: 'skill', slotType: 'skill', choices: ['Espionage Lore'] } as CharacterFeat;
        const commander = entryOf('Commander Dedication', 6, ['Dueling Lore'], 'archetype');
        const aldori = entryOf('Aldori Duelist Dedication', 10, ['acrobatics', 'Fishing Lore'], 'archetype');
        const c = recalculateCharacter({ ...freeFighter(12), feats: [lion, extra, commander, aldori] });
        expect([rankOf(c, 'Dueling Lore'), rankOf(c, 'Fishing Lore')]).toEqual([3, 0]); // Dueling is Aldori's own Lore: its Additional Lore is master from 7th
        expect([lion, commander, aldori].map(entry => grantBoxes(c, entry))).toEqual([0, 0, 0]);
    });

    // Picked in the feat browser, Summoner Dedication does not save the hidden dragon tradition: the pick has another position
    it('Evocatore con eidolon non drago: la sostitutiva che non vale è segnata «non attiva»', () => {
        const summoner = { ...entryOf('Summoner Dedication', 2, ['beast', 'Performance']), choiceMap: { eidolon: 'beast', grantPick_0: 'Performance' } } as CharacterFeat;
        const c = recalculateCharacter({ ...freeFighter(2), feats: [summoner] });
        const inactive = new Set<string>();
        const shown = getFeatChoiceDisplayLabels(c, labels, undefined, inactive).get(0)!;
        expect(rankOf(c, 'Performance')).toBe(0);
        expect(inactive.size).toBe(1);
        expect(shown).toContain([...inactive][0]);
    });

    // The heritage trains at 1st level and reaches expert at 5th: the passes of levels 1-4 see it trained
    it('Lorekeeper Shisk: la Lore del retaggio è addestrata ai livelli 1-4 e diventa esperta al 5°', () => {
        const heritage = getHeritages().find(h => h.name === 'Lorekeeper Shisk')!;
        const c = { ...freeFighter(8), heritageId: heritage.id, heritageGrantPicks: ['Fishing Lore', 'arcana'] } as Character;
        const seen: string[] = [];
        applyFeatSkillGrants(c, [], {
            spend: list => { seen.push(list.find(s => s.name === 'Fishing Lore')?.proficiency ?? 'untrained'); },
            beforeHeritage: () => ({ build: characterBeforeHeritage(c), skills: [] }),
        });
        expect(seen.slice(0, 6)).toEqual(['trained', 'trained', 'trained', 'trained', 'expert', 'expert']);
    });

    // The reviewer's two sheets (revisione 772-c): Officer's Expertise at 12th, archetype feats with Free Archetype
    const commanderFighter = (level: number) => take(recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!,
        level, variantRules: { freeArchetype: true } } as Character), 'Commander', 2);
    const expertiseEntry = () => {
        const expertise = getFeats().find(f => f.name === 'Officer\'s Expertise')!;
        return { featId: expertise.rawId || expertise.id, level: 12, source: 'class', slotType: 'class', choices: ['Fishing Lore'] } as CharacterFeat;
    };
    const replacementBoxes = (c: Character, featId: string) => getFeatPlanChoices(c, labels, c.feats.findIndex(f => f.featId === featId))
        .filter(r => r.prompt.startsWith('featChoice.grantLore')).length;

    it.each([['prima', false], ['dopo', true]])('Officer’s Expertise e Student of Perfection al 12°, Expertise %s in elenco: la scelta vale', (_, studentFirst) => {
        const student = dedication('Student of Perfection');
        const entry = { featId: student.rawId || student.id, level: 12, source: 'bonus', slotType: 'archetype' } as CharacterFeat;
        const commander = commanderFighter(12);
        const c = recalculateCharacter({ ...commander, feats: [...commander.feats, ...(studentFirst ? [entry, expertiseEntry()] : [expertiseEntry(), entry])] });
        expect(replacementBoxes(c, expertiseEntry().featId), 'casella nel piano').toBeGreaterThan(0);
        expect(rankOf(c, 'Fishing Lore'), 'la scelta vale').toBe(1);
    });

    it('Lore Aggiuntiva (Warfare) spostata dal 2° al 14°, sopra Officer’s Expertise: casella e sostitutiva spariscono anche al 16°', () => {
        const lore = (level: number) => ({ featId: 'additional-lore', level, source: 'skill', slotType: 'skill', choices: ['Warfare Lore'] }) as CharacterFeat;
        const commander = commanderFighter(16);
        const sheet = (level: number) => recalculateCharacter({ ...commander, feats: [...commander.feats, lore(level), expertiseEntry()] });
        const low = sheet(2);
        expect(replacementBoxes(low, expertiseEntry().featId)).toBeGreaterThan(0);
        expect(rankOf(low, 'Fishing Lore')).toBe(1);
        const moved = sheet(14);
        expect(replacementBoxes(moved, expertiseEntry().featId)).toBe(0);
        expect(rankOf(moved, 'Fishing Lore')).toBe(0);
    });

    it('un talento senza _id: il piano non toglie dalla base i talenti scelti dal giocatore', () => {
        const feat = dedication('Lion Blade');
        const { rawId } = feat;
        try {
            feat.rawId = undefined as unknown as string;
            const fighter = recalculateCharacter({
                ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 2,
                feats: [{ featId: 'additional-lore', level: 1, source: 'skill', slotType: 'skill', choices: ['Espionage Lore'] }],
            } as unknown as Character);
            const c = recalculateCharacter({
                ...fighter, feats: [...fighter.feats, { featId: feat.id, level: 2, source: 'class', slotType: 'class', choices: ['deception'] } as CharacterFeat],
            });
            expect(offered(c), 'la Lore del 1° è nella base del piano').toBeGreaterThan(0);
        } finally {
            feat.rawId = rawId;
            // The memo compares builds by content: it would go on serving what was computed without the _id
            resetPlanRecalcMemo();
        }
    });

    it('un talento senza _id non si prende le Lore Aggiuntive scelte dal giocatore', () => {
        const feat = dedication('Lion Blade');
        const { rawId } = feat;
        try {
            feat.rawId = undefined as unknown as string;
            const c = { ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 2,
                feats: [{ featId: 'additional-lore', level: 1, source: 'skill', slotType: 'skill', choices: ['Espionage Lore'] }] } as unknown as Character;
            const ctx = buildWalkContext(c, [{ name: 'Espionage Lore', ability: 'int', proficiency: 'trained' }], undefined, feat.id);
            expect(ctx.baselineRankOf!('Espionage Lore')).toBe(1);
        } finally {
            feat.rawId = rawId;
        }
    });

    it('retaggio con la Sapienza a scelta', () => {
        const rogue = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 2 } as Character);
        const taken = take(rogue, 'Lion Blade', 2);
        const heritage = getHeritages().find(h => h.name === 'Born of Item')!;
        check(recalculateCharacter({ ...taken, heritageId: heritage.id, heritageGrantPicks: ['Espionage Lore'] }));
    });

    it('giunzione del Cineta («Lore: …»)', () => {
        const gate = getSpecializationsForClass(getClassIdByName('Kineticist')!)[0].options.find(g => getKineticistElementFromGateId(g.id) === 'air')!.id;
        const kineticist = recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Kineticist')!, level: 6, classSpecializationId: gate, manualSkillTraining: ['Stealth'],
            kineticistJunctions: { 5: { choice: 'expand_the_portal', junctionIds: ['air_gate_skill_junction'] } },
        } as Character);
        const taken = take(kineticist, 'Lion Blade', 6);
        expect(copies(taken)).toBe(1);
        check(recalculateCharacter({
            ...taken, kineticistJunctions: { 5: { choice: 'expand_the_portal', junctionIds: ['air_gate_skill_junction'], skillChoice: 'Lore: Espionage' } },
        }));
    });
});

describe('i talenti Lore Aggiuntiva concessi portano la loro Lore', () => {
    const granting = dedications.filter(f => parseGrantedItems(f).some(g => g.uuid.endsWith('.Additional Lore')))
        .map(f => short(f.name)).filter(name => name !== 'Chelaxian Scion' && name !== 'Pirate');

    it.each(granting)('%s', name => {
        const feat = dedication(name);
        const level = Math.max(2, feat.level);
        const c = applyFeatSelection(fighter(level), { feat, source: 'class', slotType: 'class', level, grantedItems: parseGrantedItems(feat) }, 0)!;
        const bonus = c.feats.filter(f => f.featId === 'additional-lore');
        const lores = bonus.map(f => f.choices?.[0] || fixedGrantedLore(f.grantedBy));
        expect(bonus.length).toBeGreaterThan(0);
        expect(lores.map(l => l && `${l.replace(/ Lore$/, '')} Lore`).sort()).toEqual([...LORES[name].skills].sort());
        // …and the plan does not let the player rewrite them
        expect(getFeatPlanChoices(c, labels).filter(r => r.prompt === 'featChoice.loreSubcategory')).toEqual([]);
    });

    // Sheets saved while the two copies were free boxes: what the player wrote there stays editable
    it('Hellbreaker: una copia con una Lore diversa da quella del talento resta modificabile', () => {
        const feat = dedication('Hellbreaker');
        const c = applyFeatSelection(fighter(feat.level), { feat, source: 'class', slotType: 'class', level: feat.level, grantedItems: parseGrantedItems(feat) }, 0)!;
        let n = 0;
        const old = recalculateCharacter({ ...c, feats: c.feats.map(f => (f.featId === 'additional-lore' && n++ === 0 ? { ...f, choices: ['Demon Lore'], choiceMap: { lore: 'Demon Lore' } } : f)) });
        expect(getFeatPlanChoices(old, labels).filter(r => r.prompt === 'featChoice.loreSubcategory').map(r => r.value)).toEqual(['Demon Lore']);
    });

    it.each([
        ['Hellbreaker', ['Demon Lore', '']],
        ['Hellbreaker', ['', 'Demon Lore']],
        ['Hellbreaker', ['Demon Lore', 'Fishing Lore']],
        ['Sister of the Golden Erinys', ['Demon Lore']],
    ] as const)('%s mantiene le risposte scritte a mano %j finché il giocatore le corregge', (name, answers) => {
        const feat = dedication(name);
        const lore = getFeats().find(f => f.id === 'additional-lore')!;
        const c = applyFeatSelection(fighter(2), { feat, source: 'class', slotType: 'class', level: 2, grantedItems: parseGrantedItems(feat) }, 0)!;
        const boxes = (sheet: Character) => getFeatPlanChoices(sheet, labels).filter(r => r.prompt === 'featChoice.loreSubcategory');
        const copies = (sheet: Character) => sheet.feats.filter(f => f.featId === lore.id || f.featId === lore.rawId);
        const presets = copies(c).map(f => f.choices![0]);
        expect(presets).toHaveLength(answers.length);
        for (const raw of [false, true]) {
            let i = 0;
            const feats = c.feats.map(f => {
                if (f.featId === feat.id || f.featId === feat.rawId) return { ...f, featId: raw ? feat.rawId! : feat.id };
                if (f.featId !== lore.id) return f;
                const value = answers[i++] || f.choices![0];
                return { ...f, featId: raw ? lore.rawId! : lore.id, grantedBy: raw ? feat.rawId! : feat.id,
                    choices: [value], choiceMap: { lore: value } };
            });
            let saved = recalculateCharacter({ ...c, feats });
            for (const level of [2, 1, 3, 2]) {
                saved = prepareStoredCharacter(structuredClone({ ...saved, level }));
                const expected = answers.map((a, j) => a || presets[j]);
                expect(copies(saved).map(f => f.choices?.[0])).toEqual(expected);
                expect(copies(saved).map(f => f.choiceMap?.lore)).toEqual(expected);
                expect(boxes(saved).map(r => r.value)).toEqual(answers.filter(Boolean));
                expect(rankOf(saved, 'Demon Lore')).toBe(level === 1 ? 0 : level === 2 ? 1 : 2);
            }
            answers.forEach((value, j) => {
                if (value) saved = recalculateCharacter(boxes(saved).find(r => r.value === value)!.select(saved, presets[j]));
            });
            expect(boxes(prepareStoredCharacter(structuredClone(saved)))).toEqual([]);
            expect(copies(saved).map(f => f.choices?.[0])).toEqual(presets);
        }
    });

    it('Hellbreaker ripreso su una scheda con le due copie vecchie vuote: prendono Devil Lore e Hellknight Lore', () => {
        const feat = dedication('Hellbreaker');
        const copy = { featId: 'additional-lore', level: feat.level, source: 'bonus', slotType: 'class', grantedBy: feat.id } as CharacterFeat;
        const old = fighter(feat.level, {}, [{ featId: feat.rawId!, level: feat.level, source: 'class', slotType: 'class' }, { ...copy }, { ...copy }]);
        const again = applyFeatSelection(old, { feat, source: 'class', slotType: 'class', level: feat.level, grantedItems: parseGrantedItems(feat) }, 0)!;
        const lores = again.feats.filter(f => f.featId === 'additional-lore').map(f => f.choices?.[0]?.replace(/ Lore$/, ''));
        expect(lores.sort()).toEqual(['Devil', 'Hellknight']);
    });
});

// The «skill of your choice» box these dedications showed by mistake: the saved name stayed written under the feat
describe('schede salvate con una casella di abilità tolta', () => {
    const load = (name: string, choices: string[], choiceMap: Record<string, string>) => recalculateCharacter(migrateCharacter(
        fighter(2, {}, [{ featId: dedication(name).id, level: 2, slotType: 'class', source: 'class', choices, choiceMap }])));

    it.each([
        ['Field Propagandist', 'grantPick_0'], ['Linguist', 'linguist-dedication_additionalSkill_0'], ['Shieldmarshal', 'conditionalSkill_0'], ['Runescarred', 'grantPick_0'],
    ])('%s: il nome non resta sotto il talento', (name, key) => {
        const c = load(name, ['Acrobatics'], { [key]: 'Acrobatics' });
        expect([c.feats[0].choices, c.feats[0].choiceMap]).toEqual([[], {}]);
        expect(getFeatChoiceDisplayLabels(c, labels).get(0) ?? []).toEqual([]);
    });

    it('Guerrilla: resta la sua scelta, se ne va quella in più', () => {
        const own = 'guerrilla-dedication_skill_0';
        const c = load('Guerrilla', ['thievery-trained', 'Acrobatics'], { [own]: 'thievery-trained', 'guerrilla-dedication_grantPick_0_1': 'Acrobatics' });
        expect([c.feats[0].choices, c.feats[0].choiceMap]).toEqual([['thievery-trained'], { [own]: 'thievery-trained' }]);
        expect(rankOf(c, 'Thievery')).toBe(1);
    });
});

describe('Dandy: le due vecchie caselle del grado', () => {
    const RANK = { deception: 'dandy-dedication_deceptionRank_0', society: 'dandy-dedication_societyRank_1' };
    it.each<[string, Array<string | null>, Record<string, string>]>([
        ['scelte entrambe', ['2', '2'], { [RANK.deception]: '2', [RANK.society]: '2' }],
        ['solo la prima', ['2'], { [RANK.deception]: '2' }],
        ['solo la seconda', [null, '1'], { [RANK.society]: '1' }],
    ])('%s: si tolgono al caricamento, senza etichette', (_name, choices, choiceMap) => {
        const c = recalculateCharacter(migrateCharacter(fighter(2, {}, [
            { featId: dedication('Dandy').id, level: 2, slotType: 'class', source: 'class', choices, choiceMap },
        ])));
        expect([c.feats[0].choices, c.feats[0].choiceMap]).toEqual([[], {}]);
        expect(getFeatChoiceDisplayLabels(c, labels).get(0) ?? []).toEqual([]);
        expect([rankOf(c, 'Deception'), rankOf(c, 'Society')]).toEqual([1, 1]);
    });
});
