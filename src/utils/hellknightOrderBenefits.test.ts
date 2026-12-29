import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import { ancestries } from '../data';
import type { Character, CharacterFeat } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getClassFeatureFiles } from '../data/classFeatureFiles';
import { HELLKNIGHT_ORDER_BENEFITS, HELLKNIGHT_ORDER_WEAPONS } from '../data/hellknightOrders';
import { getFeatById, getSpells } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getCharacterActions } from './characterActions';
import { applyDedicationToFiveTempHp } from './hellknightOrderBenefits';
import { applyTurnStartEffects } from './turnEffects';
import { getEffectiveFeats } from './featSlotUsage';
import { getFeatPlanChoices } from './featPlanChoices';
import { checkPrerequisites } from './prereqValidator';
import { setSituationToggle } from './situationalToggles';
import { collectSituationalEffects, groupsForPanel } from './situationalEffects';
import { getInnateSummonLaunch } from './summonRules';
import { composePickerSpellSources, getSummonSourceTraits, getSummonSpellSources } from './summonSources';
import { DOMAINS, getAdvancedDomainOptions, hasDomainInitiate } from './clericDomainSystem';

/**
 * Hellknight (Lost Omens: Hellfire Dispatches p. 24-29): Order Training gives the lesser benefit of your order, Advanced
 * Order Training the greater one, Order Cross-Training the lesser benefit of another order. The benefits are feats the
 * sheet grants and rebuilds from the order picked on the Dedication.
 */
const entry = (featId: string, level: number, extra: Partial<CharacterFeat> = {}): CharacterFeat =>
    ({ featId, level, source: 'class', slotType: 'class', ...extra });
const dedication = (order?: string) => entry('hellknight-dedication', 2, order ? { choices: [order], choiceMap: { hellknightOrder: order } } : {});
const cross = (order: string, level: number) => entry('order-cross-training', level, { choices: [order], choiceMap: { hellknightCrossOrder: order } });

const knight = (feats: CharacterFeat[], level = 12, className = 'Fighter'): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), level, classId: getClassIdByName(className)!, feats });

const trained = (order: string, level = 12) => knight([dedication(order), entry('order-training', 8), entry('advanced-order-training', 12)], level);
const granted = (c: Character) => c.feats.filter(f => ['order-training', 'advanced-order-training', 'order-cross-training'].includes(f.grantedBy ?? ''))
    .map(f => `${f.featId}@${f.level}`).sort();
const innate = (c: Character) => (c.spellcasting?.innateSpells ?? []).map(s => ({
    name: getSpells().find(sp => sp.id === s.spellId)?.name ?? s.spellId, max: s.maxUses, rank: s.heightenedRank, tradition: s.tradition,
}));
const spellId = (name: string) => getSpells().find(s => s.name === name)!.id;
const itLabels = { language: 'it' as const, t: (k: string) => k, getName: (e: { name: string; nameIt?: string }) => e.nameIt || e.name };

const BENEFITS: Array<[string, string, string]> = [
    ['chain', 'shackles-of-law', 'sturdy-bindings'],
    ['gate', 'locate-lawbreakers', 'devil-allies'],
    ['godclaw', 'dedication-to-the-five', 'blessing-of-the-five'],
    ['nail', 'trailblazing-stride', 'reveal-beasts'],
    ['pyre', 'righteous-resistance', 'spiritual-disruption'],
    ['rack', 'disillusionment', 'silence-heresy'],
    ['scourge', 'fear-no-law,-fear-no-one', 'seek-injustice'],
];

describe('tabella dei benefici dell\'ordine', () => {
    it('è quella dei dati dei sette ordini (Lesser / Greater Benefit) e del manuale p. 28', () => {
        expect(Object.keys(HELLKNIGHT_ORDER_BENEFITS)).toEqual(Object.keys(HELLKNIGHT_ORDER_WEAPONS));
        const files = Object.values(getClassFeatureFiles('hellknightOrderBenefits.test')).map(m => (m as { default?: unknown }).default ?? m) as Array<{ name: string; system: { description: { value: string } } }>;
        for (const [order, lesser, greater] of BENEFITS) {
            expect(HELLKNIGHT_ORDER_BENEFITS[order]).toEqual({ lesser, greater });
            const text = files.find(f => f.name === `Order of the ${order[0].toUpperCase()}${order.slice(1)}`)!.system.description.value;
            const names = [...text.matchAll(/Compendium\.pf2e\.feats-srd\.Item\.([^\]]+)\]/g)].map(m => m[1]);
            expect(names).toEqual([getFeatById(lesser)!.name, getFeatById(greater)!.name]);
        }
    });
});

describe('Order Training e Advanced Order Training concedono i benefici dell\'ordine', () => {
    it.each(BENEFITS)('ordine %s: %s all\'8° e %s al 12°', (order, lesser, greater) => {
        expect(granted(trained(order))).toEqual([`${greater}@12`, `${lesser}@8`].sort());
    });

    it('le voci concesse non occupano posti e valgono anche per le schede salvate con l\'_id', () => {
        const c = knight([
            entry(getFeatById('hellknight-dedication')!.rawId!, 2, { choices: ['chain'], choiceMap: { hellknightOrder: 'chain' } }),
            entry(getFeatById('order-training')!.rawId!, 8),
        ]);
        const bonus = c.feats.find(f => f.featId === 'shackles-of-law')!;
        expect(bonus).toMatchObject({ source: 'bonus', grantedBy: 'order-training', level: 8, slotType: 'class' });
    });

    it('senza ordine scelto non concedono nulla', () => {
        expect(granted(knight([dedication(), entry('order-training', 8)]))).toEqual([]);
    });

    it('cambiando ordine il beneficio è sostituito; togliendo il talento sparisce', () => {
        const chain = trained('chain');
        const nail = recalculateCharacter({ ...chain, feats: chain.feats.map(f => f.featId === 'hellknight-dedication' ? dedication('nail') : f) });
        expect(granted(nail)).toEqual(['reveal-beasts@12', 'trailblazing-stride@8']);
        const none = recalculateCharacter({ ...nail, feats: nail.feats.filter(f => f.featId !== 'order-training') });
        expect(granted(none)).toEqual(['reveal-beasts@12']);
    });

    it('sotto il livello le voci restano ma non contano, e risalendo tornano', () => {
        const low = recalculateCharacter({ ...trained('chain'), level: 6 });
        expect(granted(low)).toEqual(['shackles-of-law@8', 'sturdy-bindings@12']);
        expect(getEffectiveFeats(low).map(f => f.featId)).not.toContain('shackles-of-law');
        expect(getCharacterActions(low, 'it').map(a => a.name)).not.toContain('Shackles of Law');
        const high = recalculateCharacter({ ...low, level: 12 });
        expect(getCharacterActions(high, 'it').map(a => a.name)).toContain('Shackles of Law');
    });

    it('due ricalcoli di fila danno gli stessi talenti', () => {
        const once = trained('godclaw');
        expect(recalculateCharacter(once).feats).toEqual(once.feats);
    });

    it('le azioni dei benefici sono nell\'elenco delle azioni', () => {
        expect(getCharacterActions(trained('chain'), 'en').map(a => a.name)).toContain('Shackles of Law');
        expect(getCharacterActions(trained('scourge'), 'en').map(a => a.name)).toEqual(expect.arrayContaining(['Fear No Law, Fear No One', 'Seek Injustice']));
        expect(getCharacterActions(trained('rack'), 'en').map(a => a.name)).toContain('Silence Heresy');
        expect(getCharacterActions(trained('pyre'), 'en').map(a => a.name)).toContain('Spiritual Disruption');
    });

    it('la resistenza mentale della Dedizione conta i talenti d\'archetipo, non i benefici concessi', () => {
        const mental = trained('godclaw').resistances?.find(r => r.type === 'mental');
        expect(mental?.value).toBe(4); // 1 + Dedication, Order Training, Advanced Order Training
    });
});

describe('Order Cross-Training', () => {
    it('concede il beneficio inferiore dell\'ordine scelto, uno diverso per ogni copia', () => {
        const c = knight([dedication('chain'), cross('gate', 12), cross('nail', 14)], 14);
        expect(granted(c)).toEqual(['locate-lawbreakers@12', 'trailblazing-stride@14']);
    });

    it('il proprio ordine non vale', () => {
        expect(granted(knight([dedication('chain'), cross('chain', 12)]))).toEqual([]);
    });

    it('il menù non offre il proprio ordine né quello già preso da un\'altra copia', () => {
        const c = knight([dedication('chain'), cross('gate', 12), entry('order-cross-training', 14)], 14);
        const boxes = getFeatPlanChoices(c, itLabels).filter(s => s.label.includes('Addestramento Incrociato'));
        expect(boxes).toHaveLength(2);
        expect(boxes[1].options.map(o => o.value).sort()).toEqual(['godclaw', 'nail', 'pyre', 'rack', 'scourge']);
        expect(boxes[1].options.map(o => o.label)).toEqual(['Ordine del Cavalletto', 'Ordine del Chiodo', 'Ordine del Flagello', "Ordine dell'Artiglio Divino", 'Ordine della Pira']);
        expect(boxes[1].optional).toBeFalsy();
    });

    it('l\'ordine sulla Dedizione, facoltativo, è richiesto quando un talento ne concede il beneficio', () => {
        const box = (c: Character) => getFeatPlanChoices(c, itLabels).find(s => s.label.includes('Dedizione del Cavaliere Infernale'))!;
        expect(box(knight([dedication()])).optional).toBe(true);
        expect(box(knight([dedication(), entry('order-training', 8)])).optional).toBeFalsy();
    });

    it('il prerequisito «Order of the X» vale per l\'ordine proprio e per quello dell\'addestramento incrociato', () => {
        const c = knight([dedication('chain'), cross('gate', 12)]);
        const needs = (order: string) => checkPrerequisites({ id: 'x', name: 'X', level: 1, prerequisites: [`Order of the ${order}`] } as never, c).met;
        expect([needs('Chain'), needs('Gate'), needs('Nail')]).toEqual([true, true, false]);
    });
});

describe('incantesimi innati dei benefici', () => {
    it('Locate Lawbreakers: Localizzare una volta al giorno; al 14° sale al 5° rango solo per chi è dell\'Ordine del Cancello', () => {
        const member = knight([dedication('gate'), entry('order-training', 8)], 13);
        expect(innate(member)).toContainEqual({ name: 'Locate', max: 1, rank: undefined, tradition: 'arcane' });
        expect(innate(recalculateCharacter({ ...member, level: 14 }))).toContainEqual({ name: 'Locate', max: 1, rank: 5, tradition: 'arcane' });
        const crossed = knight([dedication('chain'), cross('gate', 12)], 14);
        expect(innate(crossed)).toContainEqual({ name: 'Locate', max: 1, rank: undefined, tradition: 'arcane' });
    });

    it('Devil Allies: Evoca Nefando di 6° rango, un rango in più al 14° e ogni 2 livelli', () => {
        const at = (level: number) => innate(trained('gate', level)).find(s => s.name === 'Summon Fiend')?.rank;
        expect([at(12), at(14), at(16), at(18), at(20)]).toEqual([6, 7, 8, 9, 10]);
    });

    it('Devil Allies evoca solo creature con il tratto diavolo', () => {
        const spell = getSpells().find(s => s.name === 'Summon Fiend')!;
        expect(getInnateSummonLaunch({ spell, heightenedRank: 6, source: 'Devil Allies (Alleati Diavoli)' })?.requiredTraits).toEqual(['devil']);
        expect(getInnateSummonLaunch({ spell, heightenedRank: 6, source: 'Altro' })?.requiredTraits).toBeUndefined();
        const sources = getSummonSpellSources(trained('gate'));
        expect(getSummonSourceTraits(sources, 'summon-fiend', 6)).toEqual(['devil']);
        expect(getSummonSourceTraits(composePickerSpellSources(sources, { slug: 'summon-fiend', rank: 6, lockSpell: true, lockRank: true, requiredTraits: ['devil'] }), 'summon-fiend', 6)).toEqual(['devil']);
        // Lo stesso incantesimo preso anche in un altro modo, allo stesso rango, non è limitato
        expect(getSummonSourceTraits([...sources, { key: 'x', slug: 'summon-fiend', ranks: [6], origin: 'prepared' }], 'summon-fiend', 6)).toBeUndefined();
    });

    it('Righteous Resistance: Resistere all\'Energia divino due volte al giorno', () => {
        expect(innate(knight([dedication('pyre'), entry('order-training', 8)]))).toContainEqual({ name: 'Resist Energy', max: 2, rank: undefined, tradition: 'divine' });
    });
});

describe('benefici con un effetto sulla scheda', () => {
    const rows = (c: Character) => groupsForPanel(collectSituationalEffects(c).groups).map(g => g.toggle);

    it('Trailblazing Stride: interruttore del +3 m di circostanza alla Velocità', () => {
        // la Velocità si calcola solo con un'ascendenza
        const c = recalculateCharacter({ ...knight([dedication('nail'), entry('order-training', 8)]), ancestryId: ancestries.find(a => a.name === 'Human')!.id });
        expect(rows(c)).toContain('trailblazing-stride');
        const on = recalculateCharacter(setSituationToggle(c, 'trailblazing-stride', true));
        expect(on.speed.land - c.speed.land).toBe(10);
    });

    it('Righteous Resistance: interruttore della resistenza al fuoco pari al livello', () => {
        const c = knight([dedication('pyre'), entry('order-training', 8)]);
        expect(rows(c)).toContain('righteous-resistance');
        expect(c.resistances?.find(r => r.type === 'fire' && !r.conditional)).toBeUndefined();
        const on = recalculateCharacter(setSituationToggle(c, 'righteous-resistance', true));
        expect(on.resistances?.find(r => r.type === 'fire')?.value).toBe(12);
    });

    it('Blessing of the Five: il tiro di cura al rango giusto sotto l\'azione', () => {
        const text = (level: number) => getCharacterActions(trained('godclaw', level), 'it').find(a => a.name === 'Blessing of the Five')!.rawDescription;
        expect(text(12)).toContain('@Damage[5d8[healing,vitality]]');
        expect(text(20)).toContain('@Damage[9d8[healing,vitality]]');
    });

    it('Blessing of the Five in italiano nomina «l\'Artiglio Divino», non il link inglese alla divinità', () => {
        const it_ = readFileSync(new URL('../data/i18n/feats.it.json', import.meta.url), 'utf8');
        expect(it_).not.toContain('deities.Item.The Godclaw] ');
        expect(it_).toContain("deities.Item.The Godclaw]{l'Artiglio Divino}");
        // la descrizione di Dedizione ai Cinque usa il nome del dominio che si legge nel menù
        expect(it_).toContain('dovere, potenza, perfezione o protezione');
    });
});

describe('Dedizione ai Cinque: l\'incantesimo di dominio', () => {
    const godclaw = (domain?: string, level = 12) => knight([
        dedication('godclaw'), entry('order-training', 8),
        ...(domain ? [entry('dedication-to-the-five', 8, { source: 'bonus', grantedBy: 'order-training', choices: [domain], choiceMap: { dedicationFiveDomain: domain } })] : []),
    ], level);

    it('il menù offre solo Dovere, Potenza, Perfezione e Protezione', () => {
        const box = getFeatPlanChoices(godclaw(), itLabels).find(s => s.label.includes('Dedizione ai Cinque'))!;
        expect(box.options.map(o => o.value).sort()).toEqual(['duty', 'might', 'perfection', 'protection']);
        expect(box.options.map(o => o.label)).toEqual(['Dovere', 'Perfezione', 'Potenza', 'Protezione']);
    });

    it('dà l\'incantesimo di focalizzazione del dominio e un Punto Focalizzazione', () => {
        const c = godclaw('might');
        expect(c.spellcasting?.focusSpells).toContain(DOMAINS.might.initialSpellId);
        expect(c.spellcasting?.focusPool?.max).toBe(1);
    });

    it('lanciandolo si hanno PF temporanei pari al doppio del rango (non si sommano)', () => {
        const c = godclaw('might');
        const after = applyDedicationToFiveTempHp(c, DOMAINS.might.initialSpellId);
        expect(after.hitPoints.temporary).toBe(12);
        // «for 1 round»: they go at the start of the next turn
        expect(applyTurnStartEffects(after).hitPoints.temporary).toBe(0);
        const higher = { ...c, hitPoints: { ...c.hitPoints, temporary: 20 } };
        expect(applyDedicationToFiveTempHp(higher, DOMAINS.might.initialSpellId)).toBe(higher);
        expect(applyDedicationToFiveTempHp(c, spellId('Heal'))).toBe(c);
    });
});

/** «You gain the cleric's Domain Initiate feat but must select duty, might, perfection, or protection as your domain» (p. 28) */
describe('Dedizione ai Cinque concede il talento Iniziato al Dominio', () => {
    const feats = (domain?: string) => [
        dedication('godclaw'), entry('order-training', 8),
        ...(domain ? [entry('dedication-to-the-five', 8, { source: 'bonus', grantedBy: 'order-training', choices: [domain], choiceMap: { dedicationFiveDomain: domain } })] : []),
    ];
    const domainInitiates = (c: Character) => c.feats.filter(f => f.featId === 'domain-initiate');
    it('Fede Frammentata: per il dominio esterno i PF temporanei usano il grado ridotto', () => {
        const c = knight([...feats('might'), entry('splinter-faith', 1, { choices: ['fire', 'healing', 'sun', 'might'] })]);
        const pg = recalculateCharacter({ ...c, deityId: 'deity-sarenrae' });
        expect(pg.spellcasting?.focusSpells).toContain(DOMAINS.might.initialSpellId);
        expect(applyDedicationToFiveTempHp(pg, DOMAINS.might.initialSpellId).hitPoints.temporary).toBe(10);
    });
    const advancedDomain = () => getFeatById('advanced-domain')!;

    it('la voce concessa porta il dominio scelto e soddisfa il prerequisito di Dominio Avanzato', () => {
        const c = knight([...feats('might'), entry('cleric-dedication', 4)]);
        expect(domainInitiates(c).map(f => [f.grantedBy, f.level, f.choices?.[0]])).toEqual([['dedication-to-the-five', 8, 'might']]);
        expect(checkPrerequisites(advancedDomain(), c).met).toBe(true);
        expect(getAdvancedDomainOptions(c)).toEqual(['might']);
    });

    it('senza altri talenti: un incantesimo e un Punto, anche ricalcolando', () => {
        const c = knight(feats('might'));
        expect(c.spellcasting?.focusSpells).toEqual([DOMAINS.might.initialSpellId]);
        expect(c.spellcasting?.focusPool?.max).toBe(1);
        const twice = recalculateCharacter(c);
        expect(domainInitiates(twice)).toHaveLength(1);
        expect(twice.spellcasting?.focusPool?.max).toBe(1);
    });

    const advanced = [entry('cleric-dedication', 4), entry('advanced-domain', 10, { choices: ['might'], choiceMap: { advancedDomain: 'might' } })];

    it('con la Dedizione del Chierico e Dominio Avanzato: i due incantesimi del dominio una volta sola e due Punti', () => {
        for (const className of ['Fighter', 'Cleric']) {
            const c = knight([...feats('might'), ...advanced], 12, className);
            expect(c.spellcasting?.focusSpells).toEqual([DOMAINS.might.initialSpellId, DOMAINS.might.advancedSpellId]);
            expect(c.spellcasting?.focusPool?.max).toBe(2);
        }
    });

    it('il Chierico di classe ha i PF temporanei lanciando l\'incantesimo di Dedizione ai Cinque', () => {
        const cleric = knight(feats('might'), 12, 'Cleric');
        expect(applyDedicationToFiveTempHp(cleric, DOMAINS.might.initialSpellId).hitPoints.temporary).toBe(12);
    });

    it('per il Chierico di classe è un secondo dominio: due incantesimi e due Punti, non tre', () => {
        const cleric = knight([...feats('might'), entry('domain-initiate', 1, { source: 'bonus', grantedBy: 'doctrine:cloistered', choices: ['healing'], choiceMap: { domain: 'healing' } })], 12, 'Cleric');
        expect(domainInitiates(cleric)).toHaveLength(2);
        const focus = cleric.spellcasting?.focusSpells ?? [];
        expect(focus.filter(id => id === DOMAINS.might.initialSpellId)).toHaveLength(1);
        expect(focus).toContain(DOMAINS.healing.initialSpellId);
        expect(cleric.spellcasting?.focusPool?.max).toBe(2);
    });

    it('con la Classe Doppia (Chierico come prima o seconda) un solo incantesimo e un Punto per dominio, e i PF temporanei', () => {
        for (const [first, second] of [['Fighter', 'Cleric'], ['Cleric', 'Fighter']]) {
            const dual = recalculateCharacter({
                ...createEmptyCharacter(), level: 12, classId: getClassIdByName(first)!, secondaryClassId: getClassIdByName(second)!,
                variantRules: { ...createEmptyCharacter().variantRules!, dualClass: true }, feats: feats('might'),
            });
            const focus = dual.spellcasting?.focusSpells ?? [];
            expect(focus.filter(id => id === DOMAINS.might.initialSpellId)).toHaveLength(1);
            expect(dual.spellcasting?.focusPool?.max).toBe(1);
            expect(applyDedicationToFiveTempHp(dual, DOMAINS.might.initialSpellId).hitPoints.temporary).toBe(12);
        }
    });

    it('sotto il livello non conta e risalendo torna; cambiando ordine sparisce', () => {
        const c = knight(feats('might'));
        const low = recalculateCharacter({ ...c, level: 7 });
        expect(hasDomainInitiate(low)).toBe(false);
        expect(low.spellcasting?.focusPool?.max ?? 0).toBe(0);
        const back = recalculateCharacter({ ...low, level: 12 });
        expect(domainInitiates(back).map(f => f.choices?.[0])).toEqual(['might']);
        expect(back.spellcasting?.focusPool?.max).toBe(1);
        const other = recalculateCharacter({ ...back, feats: back.feats.map(f => f.featId === 'hellknight-dedication' ? dedication('nail') : f) });
        expect(domainInitiates(other)).toHaveLength(0);
    });

    it('non apre un secondo menù di domini, con o senza dominio scelto', () => {
        for (const c of [knight(feats()), knight(feats('might'))]) {
            const boxes = getFeatPlanChoices(c, itLabels).filter(s => s.options.some(o => o.value === 'might'));
            expect(boxes.map(b => b.label.includes('Dedizione ai Cinque'))).toEqual([true]);
            expect(domainInitiates(c)).toHaveLength(1);
        }
    });

    it('il menù non offre un dominio già preso con un altro Iniziato al Dominio', () => {
        const cleric = knight([...feats(), entry('domain-initiate', 1, { source: 'bonus', grantedBy: 'doctrine:cloistered', choices: ['duty'], choiceMap: { domain: 'duty' } })], 12, 'Cleric');
        const box = getFeatPlanChoices(cleric, itLabels).find(s => s.label.includes('Dedizione ai Cinque'))!;
        expect(box.options.map(o => o.value).sort()).toEqual(['might', 'perfection', 'protection']);
        expect(box.options.map(o => o.label)).toEqual(['Perfezione', 'Potenza', 'Protezione']);
    });
});
