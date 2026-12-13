/* Lotto 1F (docs/report/fix-1f-background.md): abilità e Conoscenze che dipendono da una scelta del background o dell'eredità (N14: BE-01, BE-02,
 * BE-03, BE-10) e bonus sempre attivi di background ed eredità (N17: BE-27). Le frasi citate sono delle description dei dati. */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries, backgrounds, classes, heritages } from '../data';
import { getFeatById } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getBuffBonus } from './conditionModifiers';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { getOriginChoices } from './originGrants';
import { getSkillOverlapSlots } from './skillTrainingSlots';
import { getLoreLabel } from './knownLore';
import { getSessionCharacterStats } from '../services/gmSessionCharacter';

const ancestry = (name: string) => ancestries.find(a => a.name === name)!.id;
const background = (name: string) => backgrounds.find(b => b.name === name)!.id;
const heritage = (name: string) => heritages.find(h => h.name === name)!.id;
const sheet = (extra: Partial<Character> = {}): Character => recalculateCharacter({ ...createEmptyCharacter(), level: 1, ancestryId: ancestry('Human'), ...extra });
const rank = (c: Character, skill: string) => c.skills.find(s => s.name.toLowerCase() === skill.toLowerCase())?.proficiency ?? 'untrained';
const trainedLores = (c: Character) => c.skills.filter(s => /\blore$/i.test(s.name) && s.proficiency !== 'untrained').map(s => s.name).sort();
const featCount = (c: Character, name: string) => c.feats.filter(f => getFeatById(f.featId)?.name === name).length;
const planBoxes = (c: Character) => getFeaturePlanChoices(c, { language: 'en', t: (k: string) => k, getName: (e: { name: string }) => e.name }).map(s => s.id);

/** Brevic Noble: «You're trained in the <skill> skill and the <lore> skill», one pair per lineage */
const LINEAGES: Array<[string, string, string]> = [
    ['garess', 'Crafting', 'Architecture Lore'],
    ['lebeda', 'Society', 'Mercantile Lore'],
    ['lodovka', 'Athletics', 'Fishing Lore'],
    ['medvyed', 'Survival', 'Hunting Lore'],
    ['orlovsky', 'Diplomacy', 'Brevoy Lore'],
    ['surtova', 'Deception', 'Politics Lore'],
];

describe('BE-01 Nobile Brevic: abilità e Conoscenza seguono il casato', () => {
    const noble = (lineage?: string, extra: Partial<Character> = {}) => sheet({ backgroundId: background('Brevic Noble'), backgroundChoices: lineage ? { lineage } : undefined, ...extra });

    it.each(LINEAGES)('%s: %s e %s, e nessun’altra del casato', (lineage, skill, lore) => {
        const c = noble(lineage);
        expect(rank(c, skill)).toBe('trained');
        expect(trainedLores(c)).toEqual([lore]);
        for (const [, other] of LINEAGES.filter(l => l[0] !== lineage)) expect(rank(c, other), other).toBe('untrained');
        expect(trainedLores(recalculateCharacter(c))).toEqual([lore]);
    });

    it('senza casato: nessuna abilità e nessuna Conoscenza, anche con una Conoscenza salvata da prima', () => {
        for (const c of [noble(), noble(undefined, { backgroundLoreChoice: 'Architecture Lore' })]) {
            expect(trainedLores(c)).toEqual([]);
            for (const [, skill] of LINEAGES) expect(rank(c, skill), skill).toBe('untrained');
        }
    });

    it('nessuna seconda casella per la Conoscenza: la decide il casato', () => {
        expect(planBoxes(noble('surtova'))).toContain('background-lineage');
        expect(planBoxes(noble('surtova'))).not.toContain('background-lore');
        expect(planBoxes(noble())).not.toContain('background-lore');
    });

    it('cambiato il casato, le vecchie spariscono; tolto il background, anche le nuove', () => {
        const changed = recalculateCharacter({ ...noble('garess'), backgroundChoices: { lineage: 'surtova' } });
        expect(trainedLores(changed)).toEqual(['Politics Lore']);
        expect(rank(changed, 'Crafting')).toBe('untrained');
        expect(trainedLores(recalculateCharacter({ ...changed, backgroundId: '', backgroundChoices: undefined }))).toEqual([]);
    });

    it('l’abilità del casato già data dalla classe libera un’abilità in più', () => {
        const fighter = classes.find(c => c.name === 'Fighter')!.id;
        const extra = { classId: fighter, classSkillChoice: 'athletics' };
        expect(getSkillOverlapSlots(noble('lodovka', extra))).toBe(getSkillOverlapSlots(noble('surtova', extra)) + 1);
    });
});

describe('Conoscenze delle scelte in italiano', () => {
    // «Brevoy» è un nome proprio: resta tra parentesi
    it('ognuna ha il nome «Conoscenza (…)»', () => {
        for (const lore of [...LINEAGES.map(l => l[2]), 'Genealogy Lore', 'Underworld Lore']) expect(getLoreLabel(lore, 'it'), lore).toMatch(/^Conoscenza \(.+\)$/);
        expect(getLoreLabel('Politics Lore', 'it')).toBe('Conoscenza (Politica)');
        expect(getLoreLabel('Brevoy Lore', 'it')).toBe('Conoscenza (Brevoy)');
    });
});

describe('BE-03 Figlio della Notorietà: la Conoscenza segue la scelta', () => {
    // «For the former, you're trained in the Diplomacy skill and the Genealogy Lore skill […] For the latter […] Intimidation […] Underworld Lore»
    const child = (skill?: 'diplomacy' | 'intimidation') => {
        const id = background('Child Of Notoriety');
        const option = skill && getOriginChoices('background', id)[0].options.find(o => (JSON.parse(o.value) as { skill: string }).skill === skill)!;
        return sheet({ backgroundId: id, backgroundChoices: option ? { childOfNotoriety: option.value } : undefined });
    };

    it.each([['diplomacy', 'Genealogy Lore'], ['intimidation', 'Underworld Lore']] as const)('%s dà %s', (skill, lore) => {
        const c = child(skill);
        expect(rank(c, skill)).toBe('trained');
        expect(trainedLores(c)).toEqual([lore]);
        expect(planBoxes(c)).not.toContain('background-lore');
    });

    it('senza scelta non c’è nessuna delle due', () => {
        expect(trainedLores(child())).toEqual([]);
    });
});

describe('BE-02 Il Braccato: il talento scelto arriva', () => {
    // «You gain your choice of either the Terrain Expertise or the Terrain Stalker skill feat»
    it.each(['Terrain Expertise', 'Terrain Stalker'])('%s, una volta sola, già al 1° livello', name => {
        const c = sheet({ backgroundId: background('The Hunted'), backgroundChoices: { feat: `Compendium.pf2e.feats-srd.Item.${name}` } });
        expect(featCount(c, name)).toBe(1);
        expect(featCount(recalculateCharacter(c), name)).toBe(1);
        expect(featCount(c, 'Terrain Expertise') + featCount(c, 'Terrain Stalker')).toBe(1);
    });

    it('senza scelta nessuno dei due', () => {
        const c = sheet({ backgroundId: background('The Hunted') });
        expect(featCount(c, 'Terrain Expertise') + featCount(c, 'Terrain Stalker')).toBe(0);
    });
});

describe('BE-10 Sarangay della Luna Calante: l’abilità scelta è addestrata', () => {
    // «You become trained in your choice of Acrobatics, Crafting, or Performance.»
    const sarangay = (skill?: string, extra: Partial<Character> = {}) => sheet({
        ancestryId: ancestry('Sarangay'), heritageId: heritage('Waning Moon Sarangay'), heritageChoices: skill ? { skill } : undefined, ...extra,
    });

    it.each(['acrobatics', 'crafting', 'performance'])('%s', skill => {
        const c = sarangay(skill);
        expect(rank(c, skill)).toBe('trained');
        for (const other of ['acrobatics', 'crafting', 'performance'].filter(s => s !== skill)) expect(rank(c, other), other).toBe('untrained');
    });

    it('senza scelta, o con un valore non offerto, nessuna abilità', () => {
        for (const c of [sarangay(), sarangay('arcana')]) for (const s of ['acrobatics', 'arcana', 'crafting', 'performance']) expect(rank(c, s), s).toBe('untrained');
    });

    it('l’abilità scelta già data dalla classe libera un’abilità in più', () => {
        const fighter = classes.find(c => c.name === 'Fighter')!.id;
        const extra = { classId: fighter, classSkillChoice: 'acrobatics' };
        expect(getSkillOverlapSlots(sarangay('acrobatics', extra))).toBe(getSkillOverlapSlots(sarangay('crafting', extra)) + 1);
    });
});

describe('BE-27 bonus sempre attivi di background ed eredità', () => {
    const bonus = (c: Character, selector: Parameters<typeof getBuffBonus>[1]) => getBuffBonus(c.buffs ?? [], selector);
    const originBuffs = (c: Character) => (c.buffs ?? []).filter(b => /:(background|heritage):/.test(b.id));

    it('Salvato dall’Orologeria: +2 di circostanza all’iniziativa, una volta sola, e via con il background', () => {
        const c = sheet({ backgroundId: background('Saved by Clockwork') });
        expect(bonus(c, 'initiative')).toBe(2);
        expect(originBuffs(recalculateCharacter(c))).toHaveLength(1);
        expect(bonus(recalculateCharacter({ ...c, backgroundId: '' }), 'initiative')).toBe(0);
    });

    it('Umano Addestrato in Battaglia: +1 all’iniziativa', () => {
        expect(bonus(sheet({ heritageId: heritage('Battle-Trained Human (BB)') }), 'initiative')).toBe(1);
    });

    // Saved by Clockwork «a +2 circumstance bonus to initiative rolls»; Incredible Initiative «a +2 circumstance bonus to initiative rolls»
    it('due bonus di circostanza (background e talento) non si sommano: resta il più alto', () => {
        const c = sheet({ backgroundId: background('Saved by Clockwork'), feats: [{ featId: 'incredible-initiative', level: 1, source: 'general', slotType: 'general' }] });
        expect((c.buffs ?? []).filter(b => b.selector === 'initiative')).toHaveLength(2);
        expect(bonus(c, 'initiative')).toBe(2);
    });

    it('Centauro Andatura da Pony: +1 di circostanza ai Riflessi, e via cambiando eredità', () => {
        const c = sheet({ ancestryId: ancestry('Centaur'), heritageId: heritage('Ponygait Centaur') });
        expect(bonus(c, 'reflex')).toBe(1);
        expect(bonus(recalculateCharacter({ ...c, heritageId: heritage('Fleetwind Centaur') }), 'reflex')).toBe(0);
    });

    it('Halfling Osservatore: +1 di circostanza alla sola CD di Percezione, non alle prove', () => {
        const c = sheet({ ancestryId: ancestry('Halfling'), heritageId: heritage('Observant Halfling') });
        expect(bonus(c, 'perception-dc' as Parameters<typeof getBuffBonus>[1])).toBe(1);
        expect(bonus(c, 'perception')).toBe(0);
        const stats = getSessionCharacterStats(c);
        expect(stats.perception).toBe(getSessionCharacterStats(sheet({ ancestryId: ancestry('Halfling') })).perception);
        expect(stats.perceptionDC).toBe(10 + stats.perception + 1);
    });

    it.each([['Centaur', 'Fleetwind Centaur'], ['Anadi', 'Spindly Anadi'], ['Leshy', 'Seaweed Leshy']])(
        '%s %s: la Velocità resta contata una volta sola (la applica il lettore delle Velocità)', (ancestryName, heritageName) => {
            const plain = sheet({ ancestryId: ancestry(ancestryName) });
            const c = sheet({ ancestryId: ancestry(ancestryName), heritageId: heritage(heritageName) });
            expect(originBuffs(c).filter(b => b.selector === 'speed')).toEqual([]);
            expect(Math.abs(c.speed.land - plain.speed.land)).toBe(5);
        });
});
