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
import { getFeats } from '../data/pf2e-loader';
import { getLoreNameIt } from '../data/translations';
import { recalculateCharacter } from './characterRecalculator';
import { getFeatPlanChoices } from './featPlanChoices';
import { applyFeatSelection } from './featSelection';
import { parseGrantedItems } from './featChoiceParsing';
import { fixedGrantedLore } from './grantedLore';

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
    'Golden Legionnaire': { skills: ['Warfare Lore'] },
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
    'Twilight Talon': { skills: ['Espionage Lore'] },
    'Ulfen Guard': { skills: ['Warfare Lore'] },
    'Viking': { skills: ['Sailing Lore', 'Warfare Lore'] },
    'War Mage': { skills: ['Warfare Lore'] },
    'Wild Hunter': { skills: ['Hunting Lore'] },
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
    'Marshal': { pick: 'imtimidation-trained', knownPick: 'intimidation-expert', skills: ['Intimidation'] }, // the typo is the data's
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
            expect(getLoreNameIt(lore), `${lore}: nome italiano`).toMatch(/^Conoscenza \(/);
        }
    });

    it('ogni Dedizione che nomina una Lore è nell\'elenco', () => {
        const missing = dedications.filter(f => /\bLore\b/.test(text(f.description))).map(f => short(f.name))
            .filter(name => !LORES[name] && !LORE_EXCLUDED[name]);
        expect(missing).toEqual([]);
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

    it('ogni Dedizione con quella frase è nell\'elenco', () => {
        const phrase = /already[^.]*\bexpert\b|\bexpert\b[^.]*already/i;
        const missing = dedications.filter(f => phrase.test(text(f.description))).map(f => short(f.name))
            .filter(name => !UPGRADES[name] && !UPGRADE_EXCLUDED[name]);
        expect(missing).toEqual([]);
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
        const actor = (lore: string, known: string[] = []) => migrateCharacter(fighter(4, { manualSkillTraining: known }, [
            { featId: 'animal-actor', level: 4, slotType: 'class', source: 'class', choices: ['2', lore], choiceMap: { 'animal-actor_rank_0': '2' } },
        ]));
        const fresh = recalculateCharacter(actor('Canine Lore'));
        expect([rankOf(fresh, 'Nature'), rankOf(fresh, 'Canine Lore')]).toEqual([1, 1]);
        expect(rankOf(recalculateCharacter(actor('Canine Lore', ['Nature'])), 'Nature')).toBe(2);

        const empty = fighter(4, {}, [{ featId: 'animal-actor', level: 4, slotType: 'class', source: 'class' }]);
        const boxes = getFeatPlanChoices(empty, labels, 0);
        expect(boxes).toHaveLength(1);
        expect(rankOf(recalculateCharacter(boxes[0].select(empty, 'Ursine Lore')), 'Ursine Lore')).toBe(1);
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

        const SANCT = 'red-mantis-assassin-dedication_sanctification_1';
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

    it('Stellar Dancer: esperto in Intrattenere; se lo eri già, Natura o Conoscenza (Fate)', () => {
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
    });
});
