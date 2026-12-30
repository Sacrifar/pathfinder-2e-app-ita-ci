import { expect, it } from 'vitest';
import { getFeatById, getSpellById } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character } from '../types';
import { it as italian } from '../i18n/it';
import { getFeatPlanChoices } from './featPlanChoices';
import { recalculateCharacter } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getParallelBreakthroughCantrip } from './psychicConsciousMind';
import { getOracleChosenRevelationSpellIds, isRuleOfUnchosenOracleSpell } from './oracleChoices';
import { getSpellBySlug } from './spellSlug';
import { getDeities } from '../data/deities';
import { buildSheetFacts } from './activeRules';
import { getDeityDomainIds } from './clericDomainSystem';
import type { PlanChoiceLabels } from './planChoiceTypes';

const labels: PlanChoiceLabels = {
    language: 'it', t: key => italian[key] || key, getName: e => e.nameIt || e.name,
};
function sheet(featId: string, name = 'Fighter', patch: Partial<Character> = {}) {
    const level = getFeatById(featId)!.level;
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName(name)!, level,
        feats: [{ featId, level, source: 'class', customSlot: true }], ...patch,
    });
}
const boxes = (c: Character) => getFeatPlanChoices(c, labels, 0);
const box = (c: Character, flag: string) => boxes(c).find(b => b.id.endsWith('-' + flag))!;
const values = (c: Character, flag: string) => box(c, flag).options.map(o => o.value);

it.each([
    ['skill-mastery', 'skillMaster', 'Arcana'],
    ['skill-mastery', 'skillExpert', 'Nature'],
    ['mortal-possibility', 'mortalPossibility', 'Medicine'],
    ["officer's-education", 'expertSkill', 'Nature'],
])('%s · %s offre il grado da aumentare prima del talento', (id, flag, wanted) => {
    const c = sheet(id, 'Fighter', {
        manualSkillTraining: ['arcana', 'nature', 'medicine'],
        skillIncreases: { 3: 'arcana', 5: 'medicine', 7: 'medicine' },
    });
    const offered = values(c, flag);
    expect(offered.filter(x => ['Arcana', 'Nature', 'Medicine'].includes(x))).toEqual([wanted]);
    const picked = box(c, flag).select(c, wanted);
    expect(box(picked, flag).value).toBe(wanted);
    expect(values(picked, flag)).toContain(wanted);
    const rank = (pg: Character) => pg.skills.find(s => s.name === wanted)?.proficiency;
    const expected = flag === 'skillMaster' ? 'master' : flag === 'mortalPossibility' ? 'legendary' : 'expert';
    expect(rank(picked)).toBe(expected);
    const low = recalculateCharacter({ ...picked, level: c.level - 1 });
    expect(rank(low)).toBe(rank(c));
    expect(rank(recalculateCharacter({ ...low, level: c.level }))).toBe(expected);
});

it('Skill Mastery considera anche un aumento scelto allo stesso livello', () => {
    const level = getFeatById('skill-mastery')!.level;
    const c = sheet('skill-mastery', 'Rogue', { manualSkillTraining: ['arcana'], skillIncreases: { [level]: 'arcana' } });
    expect(c.skills.find(s => s.name === 'Arcana')?.proficiency).toBe('expert');
    expect(values(c, 'skillMaster')).toContain('Arcana');
});

it.each([false, true])("Perfection's Path offre i TS esperti e applica maestro (%s)", raw => {
    const feat = getFeatById("perfection's-path")!;
    const c = sheet(raw ? feat.rawId! : feat.id);
    const saves = Object.entries(c.saves).filter(([, rank]) => rank === 'expert').map(([key]) => key);
    expect(saves.length).toBeGreaterThan(0);
    expect(values(c, 'save').sort()).toEqual(saves.sort());
    const key = saves[0] as keyof Character['saves'];
    expect(box(c, 'save').options.find(o => o.value === key)?.label).toBe(italian['saves.' + key]);
    const picked = box(c, 'save').select(c, key);
    expect(picked.saves[key]).toBe('master');
    expect(values(picked, 'save')).toContain(key);
    const low = recalculateCharacter({ ...picked, level: feat.level - 1 });
    expect(low.saves[key]).not.toBe('master');
    expect(recalculateCharacter({ ...low, level: feat.level }).saves[key]).toBe('master');
});

it('Parallel Breakthrough condivide la scelta con le amplificazioni', () => {
    const c = sheet('parallel-breakthrough', 'Psychic', { psychicConsciousMind: 'the-distant-grasp' });
    const ids = values(c, 'spell');
    expect(ids).toHaveLength(15);
    expect(ids).not.toContain('telekinetic-projectile');
    expect(ids).toContain('imaginary-weapon');
    const chosen = box(c, 'spell').select(c, 'imaginary-weapon');
    expect(getParallelBreakthroughCantrip(chosen)).toBe('Imaginary Weapon');
    expect(getParallelBreakthroughCantrip({ ...chosen, psychicParallelBreakthrough: undefined })).toBe('Imaginary Weapon');
    expect(getParallelBreakthroughCantrip({ ...chosen, psychicParallelBreakthrough: '' })).toBeNull();
    expect(box({ ...chosen, psychicParallelBreakthrough: 'Shield' }, 'spell').value).toBe('shield');
});

it.each([false, true])('Diverse Mystery offre solo rivelazioni iniziali e avanzate degli altri misteri (%s)', raw => {
    const feat = getFeatById('diverse-mystery')!;
    const c = sheet(raw ? feat.rawId! : feat.id, 'Oracle', { classSpecializationId: 'mystery_flames' });
    const ids = values(c, 'diverseMystery');
    const spell = getSpellBySlug('ancestral-touch')!.id;
    expect(ids).toContain(spell);
    expect(ids).not.toContain(getSpellBySlug('incendiary-aura')!.id);
    expect(ids).not.toContain(getSpellBySlug('agile-feet')!.id);
    expect(ids.every(id => getSpellById(id)!.rank <= 3)).toBe(true);
    const chosen = box(c, 'diverseMystery').select(c, spell);
    expect(getOracleChosenRevelationSpellIds(chosen)).toEqual([spell]);
    expect.soft(isRuleOfUnchosenOracleSpell(chosen, ['diverse-mystery:ancestral-touch'])).toBe(false);
    expect.soft(getOracleChosenRevelationSpellIds({ ...chosen, oracleChoices: undefined })).toEqual([spell]);
    expect(getOracleChosenRevelationSpellIds({ ...chosen, oracleChoices: { diverseMysterySpell: '' } })).toEqual([]);
    const other = getSpellBySlug('soul-siphon')!.id;
    expect(box({ ...chosen, oracleChoices: { diverseMysterySpell: other } }, 'diverseMystery').value).toBe(other);
});

it('una fede senza domini non offre domini, la scelta ancora aperta resta libera', () => {
    const empty = getDeities().filter(d => !d.domains.length && !d.alternateDomains?.length);
    expect(empty).toHaveLength(7);
    for (const deity of empty) {
        for (const id of ['domain-initiate', "deity's-domain"]) {
            const c = sheet(id, id === 'domain-initiate' ? 'Cleric' : 'Champion', { deityId: deity.id });
            expect(boxes(c).flatMap(b => b.options)).toEqual([]);
            expect(getDeityDomainIds(c)).toEqual([]);
        }
    }
    expect(getDeityDomainIds(createEmptyCharacter()).length).toBeGreaterThan(0);
});

it('Bloodline Mutation mantiene più famiglie di non morti e i velstrac della linea di sangue ombra', () => {
    const c = sheet('bloodline-mutation', 'Sorcerer', { classSpecializationId: 'bloodline_undead' });
    expect(values(c, 'traitOne')).toEqual(expect.arrayContaining(['undead', 'vampire', 'ghost']));
    const shadow = sheet('bloodline-mutation', 'Sorcerer', { classSpecializationId: 'bloodline_shadow' });
    expect(values(shadow, 'traitOne')).toEqual(expect.arrayContaining(['velstrac', 'fiend', 'shadow']));
});

it('Bloodline Mutation aberrante non chiede un secondo tratto impossibile', () => {
    const c = sheet('bloodline-mutation', 'Sorcerer', { classSpecializationId: 'bloodline_aberrant' });
    expect(values(c, 'traitOne')).toEqual(['aberration']);
    const one = box(c, 'traitOne').select(c, 'aberration');
    expect(boxes(one).flatMap(b => b.options.map(o => o.value))).not.toContain('second-trait');
    expect(box(one, 'traitTwo')).toBeUndefined();
});

const mutationPick = (c: Character, value: string) => boxes(c).find(b => b.options.some(o => o.value === value))!.select(c, value);
const reopenMutation = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));

it('Bloodline Mutation: il beneficio non finisce nella domanda nascosta sul numero di tratti', () => {
    const c = sheet('N1ajKcWRo3O0oMQg', 'Sorcerer', { classSpecializationId: 'bloodline_aberrant' });
    const picked = ['aberration', 'darkvision', 'amphibious'].reduce(mutationPick, c);
    const reopened = reopenMutation(picked);
    expect(reopened.feats[0].choices).toEqual(['aberration', '', '', 'darkvision', 'amphibious']);
    expect(buildSheetFacts(reopened).ancestryTraits.has('amphibious')).toBe(true);
});

it('Bloodline Mutation: cambiare beneficio o numero di tratti elimina le sole risposte dipendenti', () => {
    const c = sheet('bloodline-mutation', 'Sorcerer', { classSpecializationId: 'bloodline_angelic' });
    const two = ['angel', 'second-trait'].reduce(mutationPick, c);
    const full = ['darkvision', 'resistance', 'fire'].reduce(mutationPick, box(two, 'traitTwo').select(two, 'celestial'));
    expect(full.feats[0].choices).toEqual(['angel', 'second-trait', 'celestial', 'darkvision', 'resistance', 'fire']);
    const swim = mutationPick(full, 'amphibious');
    expect.soft(swim.feats[0].choices).toEqual(['angel', 'second-trait', 'celestial', 'darkvision', 'amphibious']);
    expect.soft(Object.keys(swim.feats[0].choiceMap!)).not.toEqual(expect.arrayContaining([expect.stringContaining('damageType')]));
    expect.soft(buildSheetFacts(swim).ancestryTraits.has('celestial')).toBe(true);
    const one = mutationPick(swim, 'no-second-trait');
    expect.soft(one.feats[0].choices).toEqual(['angel', 'no-second-trait', '', 'darkvision', 'amphibious']);
    expect.soft(Object.keys(one.feats[0].choiceMap!)).not.toEqual(expect.arrayContaining([expect.stringContaining('traitTwo')]));
    const again = ['second-trait', 'resistance'].reduce(mutationPick, reopenMutation(one));
    expect.soft(box(again, 'traitTwo').value).toBe('');
    expect.soft(box(again, 'damageType').value).toBe('');
    expect(box(again, 'sense').value).toBe('darkvision');
});

it('Bloodline Mutation: scegliere il beneficio prima del senso produce un array stabile al passaggio JSON', () => {
    const c = sheet('bloodline-mutation', 'Sorcerer', { classSpecializationId: 'bloodline_angelic' });
    const picked = ['angel', 'no-second-trait', 'fly'].reduce(mutationPick, c);
    expect.soft(picked.feats[0].choices).toStrictEqual(['angel', 'no-second-trait', '', '', 'fly']);
    expect(reopenMutation(picked).feats[0].choices).toStrictEqual(picked.feats[0].choices);
});

it('Bloodline Mutation propone angelo e celestiale una sola volta e applica entrambi', () => {
    const c = sheet('bloodline-mutation', 'Sorcerer', { classSpecializationId: 'bloodline_angelic' });
    expect(values(c, 'traitOne').sort()).toEqual(['angel', 'celestial']);
    const one = box(c, 'traitOne').select(c, 'angel');
    const two = boxes(one).find(b => b.options.some(o => o.value === 'second-trait'))!.select(one, 'second-trait');
    expect(values(two, 'traitTwo')).toEqual(['celestial']);
    const picked = box(two, 'traitTwo').select(two, 'celestial');
    expect([...buildSheetFacts(picked).ancestryTraits]).toEqual(expect.arrayContaining(['angel', 'celestial']));
});

it('Mortal Herald usa la divinità presente e rispetta can, must e nessuna santificazione', () => {
    const herald = (deityId?: string) => sheet('mortal-herald-dedication', 'Fighter', { deityId });
    const c = herald('deity-sarenrae');
    expect(boxes(c).flatMap(b => b.options.map(o => o.value))).toEqual(['holy']);
    const chosen = boxes(c)[0].select(c, 'holy');
    expect(buildSheetFacts(chosen).ancestryTraits.has('holy')).toBe(true);
    expect(boxes(chosen).some(b => b.id.endsWith('-deity'))).toBe(false);
    expect(boxes(chosen)[0]?.value).toBe('holy');
    const cleared = boxes(chosen)[0].select(chosen, '');
    expect(buildSheetFacts(cleared).ancestryTraits.has('holy')).toBe(false);
    expect(buildSheetFacts({ ...chosen, deityId: 'deity-asmodeus' }).ancestryTraits.has('holy')).toBe(false);
    const must = getDeities().find(d => d.sanctification?.modal === 'must')!;
    expect(boxes(herald(must.id))).toHaveLength(0);
    expect(buildSheetFacts(herald(must.id)).ancestryTraits.has(must.sanctification!.what[0])).toBe(true);
    expect(boxes(herald(getDeities().find(d => !d.sanctification)!.id))).toHaveLength(0);
    const open = herald();
    expect(values(open, 'deity')).toContain('deity-sarenrae');
    expect(box(open, 'deity').select(open, 'deity-sarenrae').deityId).toBe('deity-sarenrae');
});

it.each(['elemental-evolution', 'intense-implement', 'psi-development'])('%s non duplica la scelta di classe', id => {
    const c = sheet(id);
    expect(boxes(c).map(b => b.id)).toEqual([]);
});

it.each(['lesser-augmentation', 'greater-augmentation'])('%s descrive il telaio scelto in italiano', id => {
    const c = sheet(id, 'Fighter', { feats: [id, 'hardened-chassis', 'reinforced-chassis'].map((featId, i) =>
        ({ featId, source: 'ancestry', level: i ? 1 : getFeatById(id)!.level })) });
    const opt = boxes(c).flatMap(b => b.options).find(o => o.value === 'reinforced-chassis')!;
    expect(opt.description).toBeTruthy();
    const feat = getFeatById('reinforced-chassis')!;
    expect(opt.description).toBe(feat.rawDescriptionIt || feat.descriptionIt);
});
