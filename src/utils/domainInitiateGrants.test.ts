import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getFeatPlanChoices, setFeatPlanChoice } from './featPlanChoices';
import { parseFeatChoices, parseGrantedItems } from './featChoiceParsing';
import { getAdvancedDomainOptions } from './clericDomainSystem';
import { getArchetypeDomainOptions } from './archetypeDomainFeats';
import { getArchetypeFeatFocusGrants } from './archetypeSpellFeats';

/**
 * «You gain the cleric's Domain Initiate feat but must select …» (Diabolic Usurpation, Liberty's Promise, Seeker of Truths,
 * Unholy Pact, Dedication to the Five; Listener's Boon: «You gain the Domain Initiate feat for the domain of …»): the feat grants
 * Domain Initiate with ITS domain, no second menu, one spell and one Focus Point, also for a Cleric.
 */
const feat = (name: string) => getFeats().find(f => f.name === name)!;
const spellName = (id: string) => getSpells().find(s => s.id === id)?.name;
const entry = (name: string, level: number, choiceMap?: Record<string, string>): CharacterFeat => ({
    // Isolate the domain from any spells and points of its Dedication.
    featId: feat(name).id, level, source: 'class', slotType: 'archetype', customSlot: true,
    ...(choiceMap ? { choiceMap, choices: Object.values(choiceMap) } : {}),
});
const build = (className: string, feats: CharacterFeat[], level = 12): Character => recalculateCharacter({
    ...createEmptyCharacter(), level, classId: getClassIdByName(className)!, feats,
    variantRules: { ...createEmptyCharacter().variantRules!, freeArchetype: true },
});
const initiates = (c: Character) => c.feats.filter(f => f.featId === 'domain-initiate' && f.grantedBy !== 'doctrine:cloistered');
const granted = (c: Character) => initiates(c).map(f => f.choices?.[0]).sort();
const focus = (c: Character) => (c.spellcasting?.focusSpells ?? []).map(spellName);
const pool = (c: Character) => c.spellcasting?.focusPool?.max ?? 0;
const labels = { language: 'en' as const, t: (k: string) => k, getName: (e: { name: string }) => e.name };
const domainMenus = (c: Character) => getFeatPlanChoices(c, labels).filter(s => s.options.some(o => ['fire', 'travel', 'freedom'].includes(o.value)));

const CASES: Array<[string, Record<string, string>, string, string]> = [
    ['Diabolic Usurpation', { diabolicDomain: 'tyranny' }, 'tyranny', 'Touch of Obedience'],
    ["Liberty's Promise", { libertyDomain: 'freedom' }, 'freedom', 'Unimpeded Stride'],
    ["Listener's Boon", { listenersBoonDomain: 'travel' }, 'travel', 'Agile Feet'],
    ['Unholy Pact', { unholyPactDomain: 'trickery' }, 'trickery', 'Sudden Shift'],
    ['Seeker of Truths', { archetypeSpell: 'Word of Truth' }, 'truth', 'Word of Truth'],
    ['Dedication to the Five', { dedicationFiveDomain: 'might' }, 'might', 'Athletic Rush'],
];

describe('talenti che concedono Iniziato al Dominio con un dominio ristretto', () => {
    it.each(CASES)('%s: una voce col suo dominio, un incantesimo, un Punto (Guerriero e Chierico)', (name, choiceMap, domain, spell) => {
        for (const className of ['Fighter', 'Cleric']) {
            const c = build(className, [entry(name, 6, choiceMap)]);
            expect([className, granted(c)]).toEqual([className, [domain]]);
            expect([className, focus(c)]).toEqual([className, [spell]]);
            expect([className, pool(c)]).toEqual([className, 1]);
            expect(getAdvancedDomainOptions(c)).toEqual([domain]);
        }
    });

    it('nessun menù di Iniziato al Dominio, con o senza dominio scelto', () => {
        for (const choiceMap of [undefined, { diabolicDomain: 'fire' }]) {
            const c = build('Fighter', [entry('Diabolic Usurpation', 6, choiceMap)]);
            expect(domainMenus(c).map(s => s.label.includes('Diabolic Usurpation'))).toEqual([true]);
            expect(initiates(c)).toHaveLength(1);
        }
    });

    it.each(['id', 'rawId'] as const)('una scheda salvata con la voce del vecchio GrantItem (%s) e un dominio estraneo viene corretta', key => {
        const old: CharacterFeat = { featId: feat('Domain Initiate')[key]!, level: 6, source: 'bonus', slotType: 'archetype', grantedBy: feat('Diabolic Usurpation')[key], choices: ['sun'], choiceMap: { domain: 'sun' } };
        const c = build('Fighter', [entry('Diabolic Usurpation', 6, { diabolicDomain: 'tyranny' }), old]);
        expect(c.feats.filter(f => f.source === 'bonus' && [feat('Domain Initiate').id, feat('Domain Initiate').rawId].includes(f.featId)).map(f => f.choices?.[0])).toEqual(['tyranny']);
        expect(focus(c)).toEqual(['Touch of Obedience']);
        expect(pool(c)).toBe(1);
    });

    it('sotto il livello non conta e risalendo torna; tolto il talento sparisce', () => {
        const c = build('Fighter', [entry('Diabolic Usurpation', 6, { diabolicDomain: 'tyranny' })]);
        const low = recalculateCharacter({ ...c, level: 5 });
        expect([focus(low), pool(low), getAdvancedDomainOptions(low)]).toEqual([[], 0, []]);
        const back = recalculateCharacter({ ...low, level: 12 });
        expect([granted(back), pool(back)]).toEqual([['tyranny'], 1]);
        const removed = recalculateCharacter({ ...back, feats: back.feats.filter(f => f.featId !== feat('Diabolic Usurpation').id) });
        expect(initiates(removed)).toHaveLength(0);
    });

    it('due copie (domini diversi) danno due voci, due incantesimi e due Punti, e ognuna tiene il suo dominio nel menù', () => {
        const feats = [entry('Diabolic Usurpation', 6, { diabolicDomain: 'fire' }), entry('Diabolic Usurpation', 8, { diabolicDomain: 'tyranny' })];
        for (const className of ['Fighter', 'Cleric']) {
            const c = build(className, feats);
            expect(granted(c)).toEqual(['fire', 'tyranny']);
            expect(pool(c)).toBe(2);
            expect(getArchetypeDomainOptions({ ...c, feats: c.feats.filter(f => !(f.level === 6 && f.featId === feat('Diabolic Usurpation').id)) }, 'diabolicDomain'))
                .toEqual(['fire', 'trickery']);
        }
    });

    it('il menù non offre un dominio già preso con un altro Iniziato al Dominio', () => {
        const c = build('Cleric', [{ featId: 'domain-initiate', level: 1, source: 'bonus', slotType: 'class', grantedBy: 'doctrine:cloistered', choices: ['fire'], choiceMap: { domain: 'fire' } }]);
        expect(getArchetypeDomainOptions(c, 'diabolicDomain')).toEqual(['trickery', 'tyranny']);
    });

    it('Unholy Pact toglie solo la concessione di Iniziato al Dominio: restano le sue azioni', () => {
        const grants = parseGrantedItems(feat('Unholy Pact')).map(g => g.uuid.split('Item.')[1]);
        expect(grants).toEqual(['Cast a Spell', 'Invoke Infernal Focus']);
    });

    it.each([
        ['Diabolic Usurpation', { diabolicDomain: 'fire' }, 'Archdiabolic Usurpation', { archdiabolicDomain: 'fire' }, 'fire'],
        ["Liberty's Promise", { libertyDomain: 'freedom' }, "Liberty's Devotion", { libertyAdvancedDomain: 'freedom' }, 'freedom'],
    ])('%s + %s e Dominio Avanzato sullo stesso dominio: nessun Punto in più', (base, baseChoice, adv, advChoice, domain) => {
        for (const className of ['Fighter', 'Cleric']) {
            const feats = [entry(base, 6, baseChoice as Record<string, string>), entry(adv, 10, advChoice as Record<string, string>),
                { ...entry('Advanced Domain', 12), choices: [domain], choiceMap: { advancedDomain: domain } }];
            const c = build(className, feats);
            expect([className, focus(c).length, pool(c)]).toEqual([className, 2, 2]);
        }
    });

    it('senza la classe Chierico ogni talento tiene la riga sua: Punti di Seeker of Truths, incantesimo di Listener\'s Boon dalla sua riga, tradizione di Usurpazione', () => {
        const listener = build('Fighter', [entry("Listener's Boon", 6, { listenersBoonDomain: 'travel' })]);
        expect(getArchetypeFeatFocusGrants(listener).map(g => g.feat)).toEqual(["Listener's Boon"]);
        const seeker = build('Fighter', [entry('Seeker of Truths', 6, { archetypeSpell: 'Word of Truth' }), entry('Seeker of Truths', 8, { archetypeSpell: 'Whispering Quiet' })]);
        expect(focus(seeker)).toHaveLength(2);
        expect(pool(seeker)).toBe(2); // un Punto per incantesimo di focalizzazione (Player Core p. 298)
        expect(build('Fighter', [entry('Diabolic Usurpation', 6, { diabolicDomain: 'fire' })]).spellcasting?.tradition).toBe('divine');
    });

    it('con la Dedizione ai Cinque, Dogma di Base può ancora concedere il suo Iniziato al Dominio', () => {
        const start = build('Fighter', [entry('Dedication to the Five', 8, { dedicationFiveDomain: 'might' }), entry('Cleric Dedication', 2), entry('Basic Dogma', 4)]);
        const dogma = feat('Basic Dogma');
        const index = start.feats.findIndex(f => f.featId === dogma.id);
        const c = recalculateCharacter(setFeatPlanChoice(start, index, parseFeatChoices(dogma)[0].flag, 'domain-initiate'));
        expect(initiates(c).map(f => f.grantedBy).sort()).toEqual([dogma.id, feat('Dedication to the Five').id].sort());
    });
});
