import { afterEach, describe, it, expect, vi } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import * as pf2eLoader from '../data/pf2e-loader';
import { getFeats, getGear, getHeritageById } from '../data/pf2e-loader';
import { getEffectLibrary } from '../data/effectLibrary';
import { getDeities } from '../data/deities';
import { getClassIdByName } from '../data/classMetadata';
import { buildSheetFacts, evaluateSheetPredicate, getActiveRules, manualRuleKey } from './activeRules';
import { resolveActorTraits } from './actorTraits';

const wizard = classes.find(c => c.name === 'Wizard')!;
const human = ancestries.find(a => a.name === 'Human')!;
const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const build = (extra: Partial<Character> = {}): Character =>
    ({ ...createEmptyCharacter(), classId: wizard.id, ancestryId: human.id, level: 5, ...extra } as Character);
const trait = (ch: Character, t: string) => evaluateSheetPredicate([`self:trait:${t}`], buildSheetFacts(ch));

describe('ActorTraits nei fatti self:trait:*', () => {
    it('Ghost Dedication: undead, ghost, incorporeal, spirit veri; senza il talento falsi', () => {
        const withFeat = build({ feats: [feat('Ghost Dedication', 2)] });
        for (const t of ['undead', 'ghost', 'incorporeal', 'spirit']) expect(trait(withFeat, t)).toBe('pass');
        const without = build();
        expect(trait(without, 'undead')).toBe('fail');
        expect(trait(without, 'incorporeal')).toBe('fail');
    });

    it('i tratti restano quelli dell\'ascendenza (umano: human, humanoid)', () => {
        const ch = build({ feats: [feat('Ghost Dedication', 2)] });
        expect(trait(ch, 'human')).toBe('pass');
        expect(trait(ch, 'humanoid')).toBe('pass');
    });

    it('invariante builder: il talento sopra il livello attuale non da tratti, tornando su li ridà', () => {
        const feats = [feat('Ghost Dedication', 4)];
        expect(trait(build({ level: 3, feats }), 'undead')).toBe('fail');
        expect(trait(build({ level: 4, feats }), 'undead')).toBe('pass');
    });

    it('remove: Verdant Metamorphosis toglie humanoid (data dall\'ascendenza) e da plant', () => {
        const ch = build({ level: 14, feats: [feat('Verdant Metamorphosis', 14)] });
        expect(trait(ch, 'plant')).toBe('pass');
        expect(trait(ch, 'humanoid')).toBe('fail');
        expect(trait(ch, 'human')).toBe('pass');
        // sotto il livello del talento l'umanoide e' di nuovo tale
        const low = build({ level: 13, feats: [feat('Verdant Metamorphosis', 14)] });
        expect(trait(low, 'humanoid')).toBe('pass');
        expect(trait(low, 'plant')).toBe('fail');
    });

    it('patrimonio: Aiuvarin da il tratto elf', () => {
        const aiuvarin = getHeritageById('N36ZR4lh9eCazDaN');
        expect(aiuvarin).toBeTruthy();
        const ch = build({ heritageId: 'N36ZR4lh9eCazDaN' });
        expect(trait(ch, 'elf')).toBe('pass');
        expect(trait(build(), 'elf')).toBe('fail');
    });

    it('regola con predicato non soddisfatto non conta (Bloodline Mutation senza il beneficio scelto)', () => {
        const ch = build({ level: 20, feats: [feat('Bloodline Mutation', 20)] });
        expect(trait(ch, 'amphibious')).toBe('fail');
    });

    it('talento salvato come slug (non come _id Foundry) dà gli stessi tratti', () => {
        const f = getFeats().find(x => x.name === 'Ghost Dedication')!;
        const ch = build({ feats: [{ featId: f.id, level: 2, source: 'class' }] });
        expect(trait(ch, 'undead')).toBe('pass');
    });

    it('nessun effetto della libreria ha oggi una regola ActorTraits (se ne arrivano, vanno coperti con un test)', () => {
        expect(getEffectLibrary().flatMap(d => d.rules.filter(r => r.key === 'ActorTraits').map(() => d.name))).toEqual([]);
    });

    it('oggetto: investito dà il tratto, non investito no; la scelta dell\'oggetto (Faith Tattoo) decide il predicato', () => {
        const tattoo = getGear().find(g => g.name === 'Faith Tattoo')!;
        const entry = (extra: Record<string, unknown>) => ({ id: tattoo.id, name: tattoo.name, bulk: 0, worn: true, ...extra });
        const wear = (extra: Record<string, unknown>) => build({ equipment: [entry(extra)] as Character['equipment'] });
        expect(trait(wear({ invested: true, ruleChoices: { sanctification: 'holy' } }), 'holy')).toBe('pass');
        expect(trait(wear({ invested: true, ruleChoices: { sanctification: 'unholy' } }), 'unholy')).toBe('pass');
        expect(trait(wear({ invested: true, ruleChoices: { sanctification: 'unholy' } }), 'holy')).toBe('fail');
        expect(trait(wear({ invested: true, ruleChoices: { sanctification: 'none' } }), 'holy')).toBe('fail');
        expect(trait(wear({ invested: true }), 'holy')).toBe('fail');
        expect(trait(wear({ invested: false, worn: false, ruleChoices: { sanctification: 'holy' } }), 'holy')).toBe('fail');
    });

    it('una regola confermata a mano (chiave rule: in activeToggles) non manda in ricorsione i fatti', () => {
        const ch = build({ level: 20, feats: [feat('Bloodline Mutation', 20)] });
        const rule = getActiveRules(ch, ['ActorTraits']).find(r => r.rule.predicate !== undefined)!;
        const confirmed = { ...ch, activeToggles: [manualRuleKey(rule.source, rule.rule)] };
        expect(trait(confirmed, 'amphibious')).toBe('fail');
    });

    it('un\'altra regola che legge self:trait (Demortification Oil) vede il tratto concesso', () => {
        const pred = ['self:trait:undead', { not: 'self:trait:incorporeal' }];
        const lich = build({ level: 12, feats: [feat('Lich Dedication', 12)] });
        expect(evaluateSheetPredicate(pred, buildSheetFacts(lich))).toBe('pass');
        const ghost = build({ feats: [feat('Ghost Dedication', 2)] });
        expect(evaluateSheetPredicate(pred, buildSheetFacts(ghost))).toBe('fail');
        expect(evaluateSheetPredicate(pred, buildSheetFacts(build()))).toBe('fail');
    });
});

describe('ordine: i tratti concessi prima dei RollOption', () => {
    afterEach(() => vi.restoreAllMocks());

    it('un RollOption con predicato self:trait:undead si accende con Ghost Dedication', () => {
        const real = pf2eLoader.getFeatById;
        vi.spyOn(pf2eLoader, 'getFeatById').mockImplementation((id: string | null | undefined) => id === 'fake-undead-option'
            ? ({ id, rawId: id, name: 'Fake Undead Option', level: 1, rules: [{ key: 'RollOption', option: 'fake-undead-mode', predicate: ['self:trait:undead'] }] }) as unknown as ReturnType<typeof real>
            : real(id));
        const fake: CharacterFeat = { featId: 'fake-undead-option', level: 1, source: 'class' };
        expect(buildSheetFacts(build({ feats: [fake] })).rollOptions.has('fake-undead-mode')).toBe(false);
        expect(buildSheetFacts(build({ feats: [feat('Ghost Dedication', 2), fake] })).rollOptions.has('fake-undead-mode')).toBe(true);
    });
});

describe('santificazione: holy/unholy nei fatti self:trait:*', () => {
    const deityWith = (modal: 'must' | 'can', what: 'holy' | 'unholy') =>
        getDeities().find(d => d.sanctification?.modal === modal && d.sanctification.what.length === 1 && d.sanctification.what[0] === what)!;
    const champion = (extra: Partial<Character> = {}) => build({ classId: getClassIdByName('Champion'), ...extra });
    const holyDeity = deityWith('must', 'holy');
    const unholyDeity = deityWith('must', 'unholy');

    it('Campione con divinità holy: self:trait:holy vero, unholy falso; il predicato di Chaplain\'s Cudgel regge', () => {
        const ch = champion({ deityId: holyDeity.id });
        expect(trait(ch, 'holy')).toBe('pass');
        expect(trait(ch, 'unholy')).toBe('fail');
        // Chaplain's Cudgel: "chaplains-cudgel:bow-to-a-higher-power" (toggle) + self:trait:holy; la parte dei tratti e' decisa dal foglio
        expect(evaluateSheetPredicate(['self:trait:holy'], buildSheetFacts(ch))).toBe('pass');
        expect(evaluateSheetPredicate([{ nor: ['self:trait:holy', 'self:trait:unholy'] }], buildSheetFacts(ch))).toBe('fail');
    });

    it('unholy: l\'opposto; senza divinità o con "none": entrambi falsi', () => {
        const un = champion({ deityId: unholyDeity.id });
        expect(trait(un, 'unholy')).toBe('pass');
        expect(trait(un, 'holy')).toBe('fail');
        const none = champion();
        expect(trait(none, 'holy')).toBe('fail');
        expect(trait(none, 'unholy')).toBe('fail');
        expect(evaluateSheetPredicate([{ nor: ['self:trait:holy', 'self:trait:unholy'] }], buildSheetFacts(none))).toBe('pass');
        const canDeity = deityWith('can', 'holy');
        if (canDeity) {
            expect(trait(champion({ deityId: canDeity.id }), 'holy')).toBe('fail');
            expect(trait(champion({ deityId: canDeity.id, sanctification: 'holy' }), 'holy')).toBe('pass');
            expect(trait(champion({ deityId: canDeity.id, sanctification: 'none' }), 'holy')).toBe('fail');
        }
    });

    it('il Chierico lo ha, un Mago con la stessa divinità no; nessun doppione con un talento che lo concede', () => {
        const cleric = build({ classId: getClassIdByName('Cleric'), deityId: holyDeity.id });
        expect(trait(cleric, 'holy')).toBe('pass');
        expect(trait(build({ deityId: holyDeity.id }), 'holy')).toBe('fail');
        expect(buildSheetFacts(cleric).ancestryTraits.has('holy')).toBe(true);
    });

    it('Mortal Herald Dedication: il tratto segue sanctification:<x> della divinità', () => {
        const herald = (deityId: string) => build({ level: 2, deityId, feats: [feat('Mortal Herald Dedication', 2)] });
        expect(trait(herald(holyDeity.id), 'holy')).toBe('pass');
        expect(trait(herald(holyDeity.id), 'unholy')).toBe('fail');
        expect(trait(herald(unholyDeity.id), 'unholy')).toBe('pass');
    });
});

describe('resolveActorTraits', () => {
    const rule = (r: { add?: unknown; remove?: unknown }, selections: Record<string, unknown> = {}) => ({ rule: r, selections });

    it('add si somma alla base; remove vince anche se l\'ascendenza lo dava', () => {
        const out = resolveActorTraits(['humanoid', 'human'], [rule({ add: ['plant'], remove: ['humanoid'] })]);
        expect([...out].sort()).toEqual(['human', 'plant']);
    });

    it('remove vince su un add di un\'altra regola, in qualunque ordine', () => {
        const a = resolveActorTraits([], [rule({ add: ['incorporeal'] }), rule({ remove: ['incorporeal'] })]);
        const b = resolveActorTraits([], [rule({ remove: ['incorporeal'] }), rule({ add: ['incorporeal'] })]);
        expect(a.has('incorporeal')).toBe(false);
        expect(b.has('incorporeal')).toBe(false);
    });

    it('riferimento a una scelta: risolto se fatta, ignorato se mancante o vuoto', () => {
        const ref = '{item|flags.system.rulesSelections.traitOne}';
        expect(resolveActorTraits([], [rule({ add: [ref] }, { traitOne: 'Fey' })]).has('fey')).toBe(true);
        expect(resolveActorTraits([], [rule({ add: [ref] }, {})]).size).toBe(0);
        expect(resolveActorTraits([], [rule({ add: [ref] }, { traitOne: '' })]).size).toBe(0);
        expect(resolveActorTraits([], [rule({ add: ['{unresolved}'] })]).size).toBe(0);
    });

    it('campi vuoti o assenti non fanno nulla', () => {
        expect(resolveActorTraits(['elf'], [rule({}), rule({ add: [], remove: [] })])).toEqual(new Set(['elf']));
    });
});
