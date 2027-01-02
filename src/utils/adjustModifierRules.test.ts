/**
 * Lotto E3: AdjustModifier di talenti, patrimoni e oggetti sui modificatori della scheda (adjustModifierRules.ts).
 *  - modi e priorita' (add / subtract / multiply / upgrade / downgrade / override);
 *  - predicato deciso dalla scheda: cambia il numero del tick opzionale (Lifeblood's Call, Pactmaster's Grace) o del buff (Ravening's Desperation);
 *  - predicato che aspetta il tiro: tick opzionale ALTERNATIVO con il valore pieno, stesso tipo e stesso gruppo esclusivo del tick di base, mai sempre attivo (Resilient Mind);
 *  - penalita' delle condizioni di stato (Sanguine Tenacity: Drained ed Enfeebled come se il valore fosse 1 piu' basso, su tutto; Svetocher: solo Tempra);
 *  - cumulo per tipo invariato, talento con `featId` slug o `_id`, talento sopra il livello che non conta, doppio ricalcolo identico.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { ancestries } from '../data';
import { getFeats, getGear, getHeritages } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects, listOptionalRollModifiers } from './situationalEffects';
import { calculateConditionPenalties, getBuffBonus, getAttackPenaltyParts, getDCPenaltyParts, getEffectiveConditions, getSavePenaltyParts } from './conditionModifiers';
import { clearArmedModifiers, getArmedModifiers, setArmedModifier, sumArmedModifiers } from './optionalRollStore';
import { buildSheetFacts, evaluateSheetPredicate } from './activeRules';
import { adjustModeOf, adjustModePriority, applyAdjustMode, computeConditionPenaltyRelief, coversBuffSelector, selectorsOverlap } from './adjustModifierRules';

type FeatForm = 'id' | 'slug';
const featEntry = (name: string, form: FeatForm = 'id', level?: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: form === 'id' ? (f.rawId || f.id) : f.id, level: level ?? (Number(f.level) || 1), source: 'class', slotType: 'class' };
};
const gearEntry = (name: string) => {
    const g = getGear().find(x => x.name === name);
    if (!g) throw new Error(`item ${name} not found`);
    return { id: g.id, name: g.name, bulk: 0, worn: true, invested: true };
};
const build = (level: number, extra: Partial<Character> = {}, cls = 'Fighter', ancestry?: string): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level,
        ancestryId: ancestry ? ancestries.find(a => a.name === ancestry)!.id : undefined, ...extra,
    } as Character);
const withSkill = (c: Character, name: string, proficiency: 'trained' | 'expert' | 'master' | 'legendary'): Character =>
    ({ ...c, skills: c.skills.map(s => (s.name === name ? { ...s, proficiency } : s)) });
const ticks = (c: Character, source: RegExp, forStrike = false) => listOptionalRollModifiers(c, forStrike ? { forStrike: true } : {}).filter(m => source.test(m.source));
const penalties = (c: Character) => calculateConditionPenalties(getEffectiveConditions(c));

it('Irongut Goblin migliora il successo solo su Tempra, il +2 resta su tutti i TS', () => {
    const heritageId = getHeritages().find(h => h.name === 'Irongut Goblin')!.id;
    const options = ticks(build(1, { heritageId }, 'Bard', 'Goblin'), /Irongut/);
    const bonus = options.find(o => o.bonus === 2)!;
    expect(bonus.selectors).toEqual(['all-saves']);
    const degree = options.find(o => o.degreeRule)!;
    expect(degree.degreeRule).toEqual({ success: 'to-critical-success' });
    expect(degree.selectors).toEqual(['fortitude']);
    expect(degree.conditions).toEqual(bonus.conditions);
});

describe('modi di AdjustModifier', () => {
    it('add / subtract / multiply / upgrade / downgrade / override come in Foundry (con Math.trunc)', () => {
        expect(applyAdjustMode('add', 2, 1)).toBe(3);
        expect(applyAdjustMode('subtract', 2, 1)).toBe(1);
        expect(applyAdjustMode('multiply', 3, 1.5)).toBe(4);
        expect(applyAdjustMode('upgrade', 2, 4)).toBe(4);
        expect(applyAdjustMode('upgrade', 5, 4)).toBe(5);
        expect(applyAdjustMode('downgrade', -2, 0)).toBe(-2);
        expect(applyAdjustMode('downgrade', 3, 0)).toBe(0);
        expect(applyAdjustMode('override', 2, 0)).toBe(0);
    });
    it('la priorita\' segue il modo, non l\'ordine dei talenti (multiply, add, upgrade, override)', () => {
        const order = ['override', 'upgrade', 'add', 'multiply'].sort((a, b) => adjustModePriority(a) - adjustModePriority(b));
        expect(order).toEqual(['multiply', 'add', 'upgrade', 'override']);
        expect(adjustModeOf('remove')).toBeUndefined();
    });
    it('il selettore piu\' largo contiene quello stretto: saving-throw > Tempra, skill-check > Sopravvivenza, all > tutto', () => {
        expect(coversBuffSelector('saving-throw', 'fortitude')).toBe(true);
        expect(coversBuffSelector('skill-check', 'skill-survival')).toBe(true);
        expect(coversBuffSelector('skill-check', 'ac')).toBe(false);
        expect(selectorsOverlap(['skill-check'], ['survival', 'stealth'])).toBe(true);
        expect(selectorsOverlap(['saving-throw'], ['fortitude'])).toBe(true);
        expect(selectorsOverlap(['ac'], ['saving-throw'])).toBe(false);
        expect(selectorsOverlap(['all'], ['ac'])).toBe(true);
    });
});

describe('Pactmaster\'s Grace: override dei tiri salvezza deciso dalla scheda (Società leggendaria)', () => {
    it('senza Società leggendaria il tick dei tiri salvezza e\' +2 oggetto (in citta\')', () => {
        const c = build(14, { equipment: [gearEntry("Pactmaster's Grace")] });
        expect(ticks(c, /Pactmaster/).map(m => [m.bonus, m.bonusType, m.selectors])).toEqual([[2, 'item', ['all-saves']]]);
    });
    it('con Società leggendaria lo stesso tick vale +3: uno solo, non +2 e +1', () => {
        const c = withSkill(build(14, { equipment: [gearEntry("Pactmaster's Grace")] }), 'Society', 'legendary');
        expect(ticks(c, /Pactmaster/).map(m => [m.bonus, m.bonusType, m.selectors, m.conditions])).toEqual([[3, 'item', ['all-saves'], ['terrain:urban']]]);
    });
    it('Società maestra non basta (rango 4 richiesto)', () => {
        const c = withSkill(build(14, { equipment: [gearEntry("Pactmaster's Grace")] }), 'Society', 'master');
        expect(ticks(c, /Pactmaster/).map(m => m.bonus)).toEqual([2]);
    });
});

describe('Lifeblood\'s Call (Orco, 13): upgrade del danno dei Colpi per valore di Condannato / Ferito', () => {
    const lifeblood = (doomed: number | undefined, wounded?: number, form: FeatForm = 'id', level = 14) => build(level, {
        feats: [featEntry("Lifeblood's Call", form, 13)],
        conditions: [...(doomed ? [{ id: 'doomed', value: doomed }] : []), ...(wounded ? [{ id: 'wounded', value: wounded }] : [])],
    }, 'Fighter', 'Orc');
    const damage = (c: Character) => ticks(c, /Lifeblood/, true).map(m => [m.bonus, m.selectors, m.bonusType]);

    it('nessuna spunta per i valori delle condizioni già letti dalla scheda', () => {
        for (const c of [lifeblood(2), lifeblood(undefined, 2), lifeblood(2, 2), lifeblood(3, 1)]) {
            expect(collectSituationalEffects(c).groups.map(g => g.toggle)).not.toEqual(
                expect.arrayContaining([expect.stringMatching(/^self:condition:(wounded|doomed):\d+$/)]));
            expect(damage(c)).toEqual([[c.conditions.length === 1 ? 4 : 8, ['damage'], 'circumstance']]);
        }
    });
    it('Condannato 1: +2 circostanza al danno in mischia', () => {
        expect(damage(lifeblood(1))).toEqual([[2, ['damage'], 'circumstance']]);
    });
    it('Condannato 2: +4; Condannato 3: +6; Condannato 4: +8 (il piu\' alto, mai la somma)', () => {
        expect(damage(lifeblood(2))[0][0]).toBe(4);
        expect(damage(lifeblood(3))[0][0]).toBe(6);
        expect(damage(lifeblood(4))[0][0]).toBe(8);
    });
    it('Condannato 1 e Ferito 1 insieme valgono come Condannato 2: +4', () => {
        expect(damage(lifeblood(1, 1))[0][0]).toBe(4);
    });
    it('senza Condannato ne\' Ferito non c\'e\' nessun tick', () => {
        expect(damage(lifeblood(undefined))).toEqual([]);
    });
    it('il talento come slug del loader vale come l\'`_id` Foundry', () => {
        expect(damage(lifeblood(2, undefined, 'slug'))[0][0]).toBe(4);
    });
    it('sotto il livello del talento non conta (e resta nella scheda)', () => {
        const c = lifeblood(2, undefined, 'id', 12);
        expect(c.feats?.some(f => f.level === 13)).toBe(true);
        expect(damage(c)).toEqual([]);
    });
    it('doppio ricalcolo: stesso risultato', () => {
        const c = lifeblood(2);
        expect(damage(recalculateCharacter(recalculateCharacter(c)))).toEqual(damage(c));
    });
});

describe('Resilient Mind (Campione): il predicato aspetta il tiro, quindi un tick alternativo con il valore pieno', () => {
    const rm = (level: number, form: FeatForm = 'id') => build(level, { feats: [featEntry('Resilient Mind', form, 2)] }, 'Champion');
    it('il +1 di base contro la mente resta un tick; contro i non morti c\'e\' un tick alternativo a +2 dello stesso tipo, nello stesso gruppo esclusivo', () => {
        const t = ticks(rm(4), /Resilient Mind/);
        expect(t.map(m => [m.bonus, m.bonusType, m.selectors, m.conditions])).toEqual([
            [1, 'circumstance', ['all-saves'], ['item:trait:mental']],
            [2, 'circumstance', ['all-saves'], ['item:trait:mental', 'origin:mode:undead']],
        ]);
        expect(t[0].exclusiveGroup).toBeTruthy();
        expect(t[1].exclusiveGroup).toBe(t[0].exclusiveGroup);
    });
    it('optionalRollStore: armando il tick alternativo si spegne quello di base; il cumulo con un altro +2 di circostanza resta +2', () => {
        const [base, alt] = ticks(rm(4), /Resilient Mind/);
        clearArmedModifiers();
        try {
            setArmedModifier(base, true);
            expect(getArmedModifiers().map(m => m.bonus)).toEqual([1]);
            setArmedModifier(alt, true);
            expect(getArmedModifiers().map(m => [m.id === alt.id, m.bonus])).toEqual([[true, 2]]);
            // con un'altra fonte +2 circostanza gia' nel tiro il tick non aggiunge nulla (il piu' alto per tipo)
            expect(sumArmedModifiers('all-saves', [{ type: 'circumstance', bonus: 2, selector: 'all-saves' }])).toBe(0);
            expect(sumArmedModifiers('all-saves', [])).toBe(2);
        } finally {
            clearArmedModifiers();
        }
    });
    it('mai sempre attivo: nessun buff sui tiri salvezza', () => {
        const c = rm(4);
        expect(['fortitude', 'reflex', 'will', 'all-saves'].map(s => getBuffBonus(c.buffs, s as never))).toEqual([0, 0, 0, 0]);
    });
    it('slug del loader come `_id`, e sotto il livello del talento non c\'e\' nulla', () => {
        expect(ticks(rm(4, 'slug'), /Resilient Mind/)).toHaveLength(2);
        expect(ticks(rm(4, 'id'), /Resilient Mind/)).toHaveLength(2);
        expect(ticks(build(1, { feats: [featEntry('Resilient Mind', 'id', 2)] }, 'Champion'), /Resilient Mind/)).toEqual([]);
    });
});

describe('Intimidating Prowess: modificatore di Forza letto dalla scheda', () => {
    const prowess = (str: number, rank: 'trained' | 'master' = 'master') => {
        const c = withSkill(build(8, { feats: [featEntry('Intimidating Prowess')] }), 'Intimidation', rank);
        return { ...c, abilityScores: { ...c.abilityScores, str } };
    };
    const t = (c: Character) => ticks(c, /Intimidating Prowess/).map(m => [m.bonus, m.bonusType, m.selectors]);
    it('Forza +3 (punteggio 16): solo il +1 di base, nessun aumento', () => {
        expect(t(prowess(16))).toEqual([[1, 'circumstance', ['skill-intimidation']]]);
    });
    it('Forza +5 (20) e maestro in Intimidazione: un solo tick, a +2 (il predicato si decide dalla scheda), dello stesso tipo', () => {
        expect(t(prowess(20))).toEqual([[2, 'circumstance', ['skill-intimidation']]]);
    });
    it('Forza +5 ma solo addestrato in Intimidazione: nessun aumento', () => {
        expect(t(prowess(20, 'trained'))).toEqual([[1, 'circumstance', ['skill-intimidation']]]);
    });
});

describe('atomi di condizione con valore esatto e modificatori di caratteristica', () => {
    it('self:condition:<slug>:N vale solo con il valore esatto (Aeon Stone: Clumsy 1, non Clumsy 2)', () => {
        const facts = (value: number) => buildSheetFacts(build(8, { conditions: [{ id: 'clumsy', value }] }));
        expect(evaluateSheetPredicate(['self:condition:clumsy:1'], facts(1))).toBe('pass');
        expect(evaluateSheetPredicate(['self:condition:clumsy:1'], facts(2))).toBe('fail');
        expect(evaluateSheetPredicate(['self:condition:clumsy:2'], facts(2))).toBe('pass');
    });
    it('cursebound (Diverse Mystery) legge il valore in vigore', () => {
        const f = { ...buildSheetFacts(build(8)), cursebound: 2 };
        expect(evaluateSheetPredicate(['self:condition:cursebound:2'], f)).toBe('pass');
        expect(evaluateSheetPredicate(['self:condition:cursebound:1'], f)).toBe('fail');
    });
    it('attribute:<caratteristica>:mod nei confronti numerici', () => {
        const c = build(8);
        const f = buildSheetFacts({ ...c, abilityScores: { ...c.abilityScores, str: 20 } });
        expect(evaluateSheetPredicate([{ gte: ['attribute:str:mod', 5] }], f)).toBe('pass');
        expect(evaluateSheetPredicate([{ gte: ['attribute:str:mod', 6] }], f)).toBe('fail');
    });
});

describe('Svetocher (Dhampir): Drained 2 pesa come 1 sulla Tempra', () => {
    it('con il talento reale', () => {
        const c = build(2, { feats: [featEntry('Svetocher', 'id', 1)], conditions: [{ id: 'drained', value: 2 }] }, 'Fighter', 'Human');
        expect(c.conditionPenaltyRelief).toEqual({ drained: { fortitude: 1 } });
        // solo il TS su Tempra pesa -1; la CD di classe e l'attacco con Cos (un Cineta) tengono -2
        expect(getSavePenaltyParts('con', penalties(c)).status).toBe(-1);
        expect(getDCPenaltyParts('con', penalties(c)).status).toBe(-2);
        expect(getAttackPenaltyParts(penalties(c), 'con').status).toBe(-2);
        expect(c.conditions[0].value).toBe(2);
    });
});

describe('suppress su un buff reale e velocità', () => {
    it('suppress toglie il buff con lo stesso slug (Scales of Steel-like: prova con un FlatModifier reale)', () => {
        const withBuff = build(4, { feats: [featEntry("Ravening's Desperation")], hitPoints: { current: 1, max: 100, temporary: 0 } });
        const buffs = (withBuff.buffs ?? []).filter(b => b.slug === 'ravenings-desperation');
        expect(buffs.length).toBeGreaterThan(0);
        // l'AdjustModifier di un altro talento con `suppress` e lo stesso slug (regola sintetica) le toglie
        const feat = getFeats().find(f => f.name === "Ravening's Desperation")!;
        const original = feat.rules;
        try {
            (feat as { rules: unknown[] }).rules = [...(original as unknown[]), { key: 'AdjustModifier', slug: 'ravenings-desperation', selector: 'skill-check', suppress: true }];
            const c = recalculateCharacter({ ...withBuff });
            expect((c.buffs ?? []).filter(b => b.slug === 'ravenings-desperation')).toEqual([]);
        } finally {
            (feat as { rules: unknown[] }).rules = original as unknown[];
        }
    });
    it('add su all-speeds si applica una volta sola al modificatore (non una per tipo di velocità)', () => {
        const feat = getFeats().find(f => f.name === "Ravening's Desperation")!;
        const original = feat.rules;
        try {
            (feat as { rules: unknown[] }).rules = [
                { key: 'FlatModifier', slug: 'test-speed', selector: 'all-speeds', value: 5 },
                { key: 'AdjustModifier', mode: 'add', slug: 'test-speed', selector: 'all-speeds', value: 5 },
            ];
            expect(build(4, { feats: [featEntry("Ravening's Desperation")] }, 'Fighter', 'Human').speed.land).toBe(35);
        } finally {
            (feat as { rules: unknown[] }).rules = original as unknown[];
        }
    });
    it('Animal Swiftness (Bestiale) con `land`: il +5 di velocità sale a +10 (upgrade)', () => {
        const picked = (form: FeatForm, pick?: string) => ({ ...featEntry('Animal Swiftness', form, 17), ...(pick ? { choiceMap: { animalSwiftness: pick } } : {}) } as CharacterFeat);
        const land = (feats: CharacterFeat[]) => build(17, { feats }, 'Fighter', 'Human').speed.land;
        expect(land([])).toBe(25);
        expect(land([picked('id', 'fly')])).toBe(30);
        expect(land([picked('id', 'land')])).toBe(35);
        expect(land([picked('slug', 'land')])).toBe(35);
    });
});

describe('Ravening\'s Desperation: add su un buff sempre attivo (Sopravvivenza e Furtività)', () => {
    const base = build(4, { feats: [featEntry("Ravening's Desperation")] });
    const atHp = (current: number, feat: CharacterFeat = featEntry("Ravening's Desperation")) =>
        (recalculateCharacter({ ...base, feats: [feat], hitPoints: { ...base.hitPoints, current } }).buffs ?? [])
            .filter(b => b.slug === 'ravenings-desperation').map(b => [b.selector, b.bonus]);
    it('PF sotto il 50%: +1 a Sopravvivenza e Furtività; sotto il 25% l\'add 1 lo porta a +2; PF pieni: niente', () => {
        const max = base.hitPoints.max;
        expect(max).toBeGreaterThan(20);
        expect(atHp(max)).toEqual([]);
        expect(atHp(Math.floor(max * 0.4))).toEqual([['skill-survival', 1], ['skill-stealth', 1]]);
        expect(atHp(1)).toEqual([['skill-survival', 2], ['skill-stealth', 2]]);
    });
    it('talento come slug del loader: stesso risultato', () => {
        expect(atHp(1, featEntry("Ravening's Desperation", 'slug'))).toEqual([['skill-survival', 2], ['skill-stealth', 2]]);
    });
});

describe('Sanguine Tenacity (generale, 11): Drained ed Enfeebled come se il valore fosse 1 piu\' basso', () => {
    const conditions = [{ id: 'drained', value: 2 }, { id: 'enfeebled', value: 2 }, { id: 'sickened', value: 2 }];
    const tenacity = (level = 12, form: FeatForm = 'id') => build(level, { feats: [featEntry('Sanguine Tenacity', form, 11)], conditions });

    it('Drained 2 pesa come 1 sulla Tempra, Enfeebled 2 come 1 sulla Forza; Sickened non cambia', () => {
        const p = penalties(tenacity());
        expect([p.conBased, p.strBased, p.all]).toEqual([-1, -1, -2]);
    });
    it('senza il talento Drained 2 e Enfeebled 2 pesano -2', () => {
        const p = penalties(build(12, { conditions }));
        expect([p.conBased, p.strBased]).toEqual([-2, -2]);
    });
    it('Drained 1 non da\' piu\' nessuna penalita\'', () => {
        const c = build(12, { feats: [featEntry('Sanguine Tenacity', 'id', 11)], conditions: [{ id: 'drained', value: 1 }] });
        expect(penalties(c).conBased).toBe(0);
    });
    it('il valore della condizione non cambia (i PF persi di Drained restano a parte)', () => {
        expect(tenacity().conditions.find(x => x.id === 'drained')?.value).toBe(2);
        expect(getEffectiveConditions(tenacity()).find(x => x.id === 'drained')?.value).toBe(2);
    });
    it('talento come slug del loader, sotto il livello (non conta) e doppio ricalcolo', () => {
        expect(penalties(tenacity(12, 'slug')).conBased).toBe(-1);
        const early = build(8, { feats: [featEntry('Sanguine Tenacity', 'id', 11)], conditions });
        expect(early.conditionPenaltyRelief).toBeUndefined();
        expect(penalties(early).conBased).toBe(-2);
        const c = tenacity();
        expect(recalculateCharacter(recalculateCharacter(c)).conditionPenaltyRelief).toEqual({ drained: { all: 1 }, enfeebled: { all: 1 } });
    });
    it('togliendo il talento il sollievo sparisce (ricalcolo da zero)', () => {
        const c = tenacity();
        const without = recalculateCharacter({ ...c, feats: [] });
        expect(without.conditionPenaltyRelief).toBeUndefined();
        expect(computeConditionPenaltyRelief(without)).toEqual({});
    });
});
