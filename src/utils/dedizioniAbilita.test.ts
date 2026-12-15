/**
 * Dedizione del Chierico (Player Core) e del Campione (Player Core 2): «You become trained in Religion and your deity's associated skill; for each
 * of these skills in which you were already trained, you instead become trained in a skill of your choice.»
 * Shelyn (Player Core): «Divine Skill select Crafting or Performance».
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getDeities } from '../data/deities';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats, getHeritages } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getFeatPlanChoices } from './featPlanChoices';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { applyFeatSelection } from './featSelection';
import { parseFeatChoices } from './featChoiceParsing';
import { calculateDedicationAdditionalChoices } from './dedicationAnalyzer';
import { choose } from './__fixtures__/choose';

const CLERIC = 'cleric-dedication';
const CHAMPION = 'champion-dedication';
const DEDICATIONS = [CLERIC, CHAMPION] as const;

const deity = (name: string) => getDeities().find(d => d.name === name)!.id;
const rawId = (featId: string) => getFeats().find(f => f.id === featId)!.rawId!;
const entry = (featId: string, level = 2, extra: Record<string, unknown> = {}) => ({ featId, level, slotType: 'class', source: 'class', ...extra });
const sheet = (cls: string, level: number, feats: unknown[], extra: Record<string, unknown> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName(cls)!, deityId: deity('Iomedae'), level, feats, ...extra,
} as unknown as Character);
const rank = (c: Character, skill: string) => c.skills.find(s => s.name === skill)?.proficiency ?? 'untrained';

const labels = { t: (k: string) => k, getName: (e: { name: string }) => e.name, language: 'en' as const };
/** The «a skill of your choice» / «Crafting or Performance» boxes of the level plan */
// «featChoice.grantSkill», followed by 1, 2… when there are two
const boxes = (c: Character) => getFeatPlanChoices(c, labels).filter(s => s.prompt.startsWith('featChoice.grantSkill'));
const pick = (c: Character, box: number, value: string) => recalculateCharacter(choose(boxes(c)[box], c, value));

describe('Dedizione del Chierico e del Campione: Religione e l\'abilità della divinità', () => {
    it.each(DEDICATIONS)('%s: addestrate dal livello del talento, con lo slug e con il _id Foundry; senza scelte in più', id => {
        for (const featId of [id, rawId(id)]) {
            const c = sheet('Fighter', 2, [entry(featId)]);
            expect([rank(c, 'Religion'), rank(c, 'Intimidation')]).toEqual(['trained', 'trained']);
            expect(boxes(c)).toEqual([]);
        }
        const below = sheet('Fighter', 1, [entry(id)]);
        expect([rank(below, 'Religion'), rank(below, 'Intimidation')]).toEqual(['untrained', 'untrained']);
        expect(rank(recalculateCharacter({ ...below, level: 2 }), 'Intimidation')).toBe('trained');
    });

    it.each(DEDICATIONS)('%s: senza divinità addestra solo Religione; cambiando divinità cambia l\'abilità', id => {
        const none = sheet('Fighter', 2, [entry(id)], { deityId: undefined });
        expect([rank(none, 'Religion'), rank(none, 'Intimidation')]).toEqual(['trained', 'untrained']);
        const moved = recalculateCharacter({ ...sheet('Fighter', 2, [entry(id)]), deityId: deity('Sarenrae') });
        expect([rank(moved, 'Medicine'), rank(moved, 'Intimidation')]).toEqual(['trained', 'untrained']);
    });

    it.each([['Cleric', CHAMPION], ['Champion', CLERIC]])('%s di classe con %s: le ha già entrambe, due abilità a scelta', (cls, id) => {
        const c = sheet(cls, 2, [entry(id)]);
        expect([rank(c, 'Religion'), rank(c, 'Intimidation')]).toEqual(['trained', 'trained']);
        expect(boxes(c)).toHaveLength(2);
        const first = pick(c, 0, 'Athletics');
        expect(boxes(first)[1].options.map(o => o.value)).not.toContain('Athletics');
        const picked = pick(first, 1, 'Society');
        expect(boxes(picked).map(b => b.value)).toEqual(['Athletics', 'Society']);
        expect([rank(picked, 'Athletics'), rank(picked, 'Society')]).toEqual(['trained', 'trained']);
        const low = recalculateCharacter({ ...picked, level: 1 });
        expect([rank(low, 'Athletics'), rank(low, 'Society')]).toEqual(['untrained', 'untrained']);
        expect(rank(recalculateCharacter({ ...low, level: 2 }), 'Society')).toBe('trained');
    });

    it.each(DEDICATIONS)('%s: abilità della divinità già addestrata da un aumento precedente: una scelta, l\'abilità non sale di più', id => {
        const c = sheet('Fighter', 4, [entry(id, 4)], { skillIncreases: { 3: 'Intimidation' } });
        expect(boxes(c)).toHaveLength(1);
        const picked = pick(c, 0, 'Society');
        expect([rank(picked, 'Society'), rank(picked, 'Intimidation'), rank(picked, 'Religion')]).toEqual(['trained', 'trained', 'trained']);
    });

    it.each(DEDICATIONS)('%s: prima il talento, poi l\'aumento dello stesso livello (Ladro, 2°): esperto', id => {
        const c = sheet('Rogue', 2, [entry(id)], { skillIncreases: { 2: 'Intimidation' } });
        expect(rank(c, 'Intimidation')).toBe('expert');
    });

    it.each([[CLERIC, []], [CHAMPION, ['light-and-medium', 'str', 'peEXunfbSD8WcMFk']]] as const)(
        '%s: la scelta per Religione già salvata sulle schede (conditionalSkill_0) resta valida', (id, own) => {
            const saved = entry(id, 4, { choices: [...own, 'Society'], choiceMap: { [`${id}_conditionalSkill_0_${own.length}`]: 'Society' } });
            const c = sheet('Cleric', 4, [saved]);
            expect(rank(c, 'Society')).toBe('trained');
            expect(boxes(c)[0].value).toBe('Society');
        });

    it.each(DEDICATIONS)('%s: con Shelyn si sceglie Artigianato o Intrattenere (Crafting or Performance), non entrambe', id => {
        const c = sheet('Fighter', 2, [entry(id)], { deityId: deity('Shelyn') });
        expect([rank(c, 'Religion'), rank(c, 'Crafting'), rank(c, 'Performance')]).toEqual(['trained', 'untrained', 'untrained']);
        expect(boxes(c).map(b => b.options.map(o => o.value))).toEqual([['Crafting', 'Performance']]);
        const picked = pick(c, 0, 'Performance');
        expect([rank(picked, 'Performance'), rank(picked, 'Crafting')]).toEqual(['trained', 'untrained']);
    });

    it('con Shelyn una scelta salvata che non è tra le due (un\'altra divinità prima) non addestra nulla', () => {
        const c = sheet('Fighter', 2, [entry(CLERIC, 2, { choices: ['Athletics'] })], { deityId: deity('Shelyn') });
        expect(rank(c, 'Athletics')).toBe('untrained');
    });

    it('con Shelyn, avendo già una delle due, si prende un\'abilità a scelta', () => {
        const c = sheet('Fighter', 4, [entry(CLERIC, 4)], { deityId: deity('Shelyn'), skillIncreases: { 3: 'Crafting' } });
        expect(boxes(c)).toHaveLength(1);
        expect(boxes(c)[0].options.map(o => o.value)).toContain('Society');
        expect(rank(pick(c, 0, 'Society'), 'Society')).toBe('trained');
    });

    it('una divinità che ha Religione come abilità (Turvu): Religione e un\'abilità a scelta', () => {
        const c = sheet('Fighter', 2, [entry(CLERIC)], { deityId: deity('Turvu') });
        expect(rank(c, 'Religion')).toBe('trained');
        expect(boxes(c)).toHaveLength(1);
        expect(rank(pick(c, 0, 'Society'), 'Society')).toBe('trained');
    });

    it('la scelta per Religione non propone l\'abilità che il talento dà già', () => {
        const c = sheet('Fighter', 4, [entry(CLERIC, 4)], { skillIncreases: { 3: 'Religion' } });
        const offered = boxes(c)[0].options.map(o => o.value);
        expect(offered).toContain('Society');
        expect(offered).not.toContain('Intimidation');
    });
});

describe('Concessioni con due scelte: ogni casella ha il suo numero', () => {
    it('Shelyn con Religione già addestrata: le due scelte possono dare sia Artigianato sia Intrattenere, in entrambi gli ordini', () => {
        const build = () => sheet('Fighter', 4, [entry(CLERIC, 4)], { deityId: deity('Shelyn'), skillIncreases: { 3: 'Religion' } });
        for (const [first, second] of [[0, 1], [1, 0]]) {
            const c = build();
            expect(boxes(c)).toHaveLength(2);
            const one = pick(c, first, 'Crafting');
            expect(boxes(one)[second].options.map(o => o.value)).not.toContain('Crafting');
            const both = pick(one, second, 'Performance');
            expect([rank(both, 'Crafting'), rank(both, 'Performance')]).toEqual(['trained', 'trained']);
        }
    });

    it('Dedizione dell\'Evocatore con le due abilità dell\'eidolon già addestrate: restano tutte e due le scelte', () => {
        // Angel: Diplomacy (raised here by the 3rd-level increase) and Religion (the cleric's). Its picks are saved by flag (`grantPick_N`)
        const feat = getFeats().find(f => f.id === 'summoner-dedication')!;
        const base = sheet('Cleric', 4, [], { skillIncreases: { 3: 'Diplomacy' } });
        const select = (choices: Record<string, string>) => applyFeatSelection(base, { feat, source: 'class', slotType: 'class', level: 4, choices, grantedItems: [] }, 99)!;
        const eidolon = { [`${feat.id}_eidolonType_0`]: 'angel' };
        const asked = [...parseFeatChoices(feat), ...calculateDedicationAdditionalChoices(feat, select(eidolon))];
        const [first, second] = asked.flatMap((c, i) => (c.flag.startsWith('grantPick') ? [`${feat.id}_${c.flag}_${i}`] : []));
        const saved = recalculateCharacter(select({ ...eidolon, [first]: 'Athletics', [second]: 'Society' }));
        expect([rank(saved, 'Athletics'), rank(saved, 'Society')]).toEqual(['trained', 'trained']);
    });

    it('Anima Antica: la seconda scelta non ripropone la prima e restano tutte e due', () => {
        const c = sheet('Fighter', 1, [entry('old-soul', 1)]);
        const first = pick(c, 0, 'Arcana');
        expect(boxes(first)[1].options.map(o => o.value)).not.toContain('Arcana');
        const picked = pick(first, 1, 'Society');
        expect([rank(picked, 'Arcana'), rank(picked, 'Society')]).toEqual(['trained', 'trained']);
        expect(boxes(picked).map(b => b.value)).toEqual(['Arcana', 'Society']);
    });

    it('retaggio Shisk custode del sapere: la seconda scelta del piano non sovrascrive la prima', () => {
        const heritage = getHeritages().find(h => h.name === 'Lorekeeper Shisk')!;
        const c = sheet('Fighter', 1, [], { heritageId: heritage.id });
        const rows = (x: Character) => getFeaturePlanChoices(x, labels).filter(r => r.id.startsWith('heritage-grant-'));
        expect(rows(c).map(r => r.id)).toEqual(['heritage-grant-0', 'heritage-grant-1']);
        const first = recalculateCharacter(choose(rows(c)[0], c, 'Dragon Lore'));
        const picked = recalculateCharacter(choose(rows(first)[1], first, 'Society'));
        expect(picked.heritageGrantPicks).toEqual(['Dragon Lore', 'Society']);
        expect([rank(picked, 'Dragon Lore'), rank(picked, 'Society')]).toEqual(['trained', 'trained']);
    });
});
