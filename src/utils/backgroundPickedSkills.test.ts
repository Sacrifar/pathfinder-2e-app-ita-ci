import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types/character';
import { ancestries, backgrounds, classes } from '../data';
import { getBackgrounds } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getOriginChoices } from './originGrants';
import { getSkillOverlapSlots, getSkillTrainingPicks } from './skillTrainingSlots';

/* L'abilità scelta con una scelta del background («You're trained in either the Athletics or Thievery skill»; Simbionte Meccanico:
 * «an additional skill in which the clockwork entity is well-versed») è un ActiveEffectLike su system.skills.<scelta>.rank, che il
 * ricalcolo leggeva solo per le scelte col flag «skill» (selettore a parte). Con ogni altro flag l'abilità restava non addestrata. */
const ALL_SKILLS = ['acrobatics', 'arcana', 'athletics', 'crafting', 'deception', 'diplomacy', 'intimidation', 'medicine', 'nature', 'occultism', 'performance', 'religion', 'society', 'stealth', 'survival', 'thievery'];
/** Background → flag della scelta e abilità offerte, copiati dalle description. Simbionte Meccanico non offre Arcano (l'ha già) */
const PICKED: Array<[string, string, string[]]> = [
    ['Beast Seeker', 'choice', ['athletics', 'thievery']],
    ['Child Of Notoriety', 'childOfNotoriety', ['diplomacy', 'intimidation']],
    ['Child of the Polis', 'choice', ['diplomacy', 'society']],
    ['Conservator', 'conservator', ['crafting', 'thievery']],
    ['Dedicated Delver', 'dedicatedDiver', ['athletics', 'survival']],
    ['Glory Hound', 'choice', ['intimidation', 'performance']],
    ['Historical Reenactor', 'historicalReenactor', ['performance', 'society']],
    ['Mechanical Symbiosis', 'entitySkill', ALL_SKILLS.filter(s => s !== 'arcana')],
    ['Obari Wanderer', 'choice', ['acrobatics', 'survival']],
];

const human = () => ancestries.find(a => a.name === 'Human')!.id;
const background = (name: string) => backgrounds.find(b => b.name === name)!;
const sheet = (name: string, extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), level: 1, ancestryId: human(), backgroundId: background(name).id, ...extra,
});
const rank = (character: Character, skill: string) => character.skills.find(s => s.name.toLowerCase() === skill)!.proficiency;
const skillOf = (value: string) => (value.startsWith('{') ? (JSON.parse(value) as { skill: string }).skill : value);
/** La scelta com’è salvata nella scheda: il valore dell’opzione (testo, o JSON per le opzioni { feat, skill }) */
const picks = (name: string, flag: string, skill: string): Record<string, string> => {
    const option = getOriginChoices('background', background(name).id).find(c => c.flag === flag)!.options.find(o => skillOf(o.value) === skill)!;
    return { [flag]: option.value };
};

describe('abilità scelta con una scelta del background', () => {
    it.each(PICKED)('%s: ogni abilità offerta risulta addestrata, le altre no', (name, flag, offered) => {
        const fixed = ((background(name) as { trainedSkills?: string[] }).trainedSkills ?? []).map(s => s.toLowerCase());
        const untouched = sheet(name);
        for (const skill of offered.filter(s => !fixed.includes(s))) expect(rank(untouched, skill), `senza scelta, ${skill}`).toBe('untrained');
        for (const skill of offered) {
            const character = sheet(name, { backgroundChoices: picks(name, flag, skill) });
            expect(rank(character, skill), skill).toBe('trained');
            for (const other of offered.filter(s => s !== skill && !fixed.includes(s))) expect(rank(character, other), `con ${skill}, ${other}`).toBe('untrained');
            expect(rank(recalculateCharacter(character), skill), `ricalcolo ripetuto, ${skill}`).toBe('trained');
        }
    });

    it('cambiata la scelta l’addestramento si sposta; cambiato background sparisce', () => {
        const diplomacy = sheet('Mechanical Symbiosis', { backgroundChoices: { entitySkill: 'diplomacy' } });
        const stealth = recalculateCharacter({ ...diplomacy, backgroundChoices: { entitySkill: 'stealth' } });
        expect([rank(stealth, 'diplomacy'), rank(stealth, 'stealth')]).toEqual(['untrained', 'trained']);
        const guard = recalculateCharacter({ ...stealth, backgroundId: background('Guard').id });
        expect(rank(guard, 'stealth')).toBe('untrained');
    });

    it('l’aumento di abilità del 3° livello porta l’abilità scelta a esperto, e sotto il 3° resta addestrata', () => {
        const base = { classId: classes.find(c => c.name === 'Fighter')!.id, backgroundChoices: { entitySkill: 'diplomacy' }, skillIncreases: { 3: 'Diplomacy' } };
        expect(rank(sheet('Mechanical Symbiosis', { ...base, level: 3 }), 'diplomacy')).toBe('expert');
        expect(rank(sheet('Mechanical Symbiosis', { ...base, level: 2 }), 'diplomacy')).toBe('trained');
    });

    /* Player Core: «if your class would make you trained in a skill you're already trained in (typically due to your background),
     * you can select another skill», come già succede con le scelte di abilità col flag «skill» */
    it('se l’abilità scelta è già addestrata dalla classe c’è un posto libero in più', () => {
        const wizard = classes.find(c => c.name === 'Wizard')!.id;
        const fighter = classes.find(c => c.name === 'Fighter')!.id;
        const overlap = (classId: string, entitySkill: string, extra: Partial<Character> = {}) =>
            getSkillOverlapSlots(sheet('Mechanical Symbiosis', { classId, backgroundChoices: { entitySkill }, ...extra }))
            - getSkillOverlapSlots(sheet('Mechanical Symbiosis', { classId, ...extra }));
        expect(overlap(fighter, 'athletics', { classSkillChoice: 'Athletics' })).toBe(1);
        expect(overlap(fighter, 'diplomacy', { classSkillChoice: 'Athletics' })).toBe(0);
        expect(overlap(wizard, 'diplomacy')).toBe(0);
    });

    it('l’abilità scelta non consuma un posto libero, nemmeno se la scheda salvata ce l’aveva messa', () => {
        const base = { classId: classes.find(c => c.name === 'Fighter')!.id, backgroundChoices: { entitySkill: 'diplomacy' } };
        const saved = sheet('Mechanical Symbiosis', { ...base, manualSkillTraining: ['Diplomacy', 'Stealth'] });
        expect(getSkillTrainingPicks(saved)).toEqual(['Stealth']);
        const legacy = sheet('Mechanical Symbiosis', base);
        expect(legacy.manualSkillTraining ?? undefined).toBeUndefined();
        expect(getSkillTrainingPicks(legacy)).not.toContain('Diplomacy');
    });
});

/* Anti-Thrune Saboteur: «You're trained in either Deception or Thievery… If you chose Deception, you gain the Lengthy Diversion
 * skill feat. If you chose Thievery, you gain the Dirty Trick skill feat». Le sue opzioni sono oggetti { slug, feat } e il loader
 * leggeva solo quelle scritte come testo: nessun selettore, nessuna abilità, nessun talento */
describe('Anti-Thrune Saboteur: il selettore di abilità con le opzioni a oggetto', () => {
    it.each([['deception', 'lengthy-diversion', 'thievery'], ['thievery', 'dirty-trick', 'deception']])('%s: abilità addestrata e talento %s', (skill, feat, other) => {
        expect((background('Anti-Thrune Saboteur') as { skillChoices?: string[] }).skillChoices).toEqual(['deception', 'thievery']);
        const character = sheet('Anti-Thrune Saboteur', { backgroundSkillChoice: skill });
        expect([rank(character, skill), rank(character, other)]).toEqual(['trained', 'untrained']);
        expect(character.feats.map(f => f.featId)).toContain(feat);
        const swapped = recalculateCharacter({ ...character, backgroundSkillChoice: other });
        expect([rank(swapped, skill), rank(swapped, other)]).toEqual(['untrained', 'trained']);
        expect(swapped.feats.map(f => f.featId)).not.toContain(feat);
    });
});

describe('guardia: ogni abilità scelta da un background risulta addestrata', () => {
    const SKILL_FROM_PICK = /^system\.skills\.\{item\|flags\.(?:pf2e|system)\.rulesSelections\.([\w.-]+)\}\.rank$/;
    const withPick = () => getBackgrounds().flatMap(b => {
        const refs = ((b.rules ?? []) as Array<{ key?: string; path?: string }>).filter(r => r.key === 'ActiveEffectLike')
            .map(r => SKILL_FROM_PICK.exec(r.path ?? '')?.[1]).filter((ref): ref is string => !!ref);
        return refs.length ? [{ background: b, refs }] : [];
    });

    it('i background con un flag diverso da «skill» sono quelli della tabella', () => {
        expect(withPick().filter(x => x.refs.some(ref => ref !== 'skill')).map(x => x.background.name).sort()).toEqual(PICKED.map(p => p[0]).sort());
    });

    it('anche quelli col selettore di abilità (flag «skill») offrono delle opzioni e le addestrano tutte', () => {
        const missing = withPick().filter(x => x.refs.every(ref => ref === 'skill')).flatMap(({ background: b }) => {
            // le opzioni come le leggono selettore e ricalcolo (data/backgrounds.ts: «un'abilità a scelta» = tutte)
            const options = (background(b.name) as { skillChoices?: string[] }).skillChoices ?? [];
            if (options.length === 0) return [`${b.name}: nessuna opzione`];
            return options.filter(skill => rank(sheet(b.name, { backgroundSkillChoice: skill }), skill) === 'untrained').map(skill => `${b.name}: ${skill}`);
        });
        expect(missing).toEqual([]);
    }, 60000);
});
