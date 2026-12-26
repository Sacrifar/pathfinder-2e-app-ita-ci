/**
 * Schegge Mentali (Mind Shards, Mind Smith liv. 6): dadi `ceil(livello/2)d6` mentali, TS Volontà base, CD = la più alta tra CD di classe e
 * CD degli incantesimi, voce d'azione solo con il talento attivo al livello corrente (slug o `_id`).
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getCharacterActions } from './characterActions';
import { classes } from '../data';
import { calculateClassDCWithConditions, normalizeKeyAbilityOptions } from './classProficiency';
import { getFocusSpellStats } from './spellPanelStats';
import { getSpellSources } from './spellSources';
import { getSpellcastingStats } from './spellStats';
import { withArchetypeFeats } from './__fixtures__/archetypeFeats';
import { getMindShards, hasMindShards } from './mindShards';

const build = (level: number, opts: { cls?: string; idForm?: 'raw' | 'slug'; shards?: boolean; shardsLevel?: number; extra?: string[] } = {}): Character =>
    recalculateCharacter(withArchetypeFeats({
        ...createEmptyCharacter(), classId: getClassIdByName(opts.cls ?? 'Fighter')!, level,
    } as Character, [
        { feat: 'Mind Smith Dedication', level: 2, idForm: opts.idForm, choices: ['d8', 'slashing'] },
        ...(opts.extra ?? []).map(feat => ({ feat, level: 2 })),
        ...(opts.shards === false ? [] : [{ feat: 'Mind Shards', level: opts.shardsLevel ?? 6, idForm: opts.idForm }]),
    ], { allowInactive: true }));

// come in produzione (getDragonetBreathDC): le opzioni di caratteristica chiave della classe, non una lista vuota
const classDc = (c: Character) => calculateClassDCWithConditions(c, normalizeKeyAbilityOptions(classes.find(k => k.id === c.classId)?.keyAbility))!.value;
const names = (c: Character) => getCharacterActions(c, 'en').map(a => a.name);

describe('Schegge Mentali: dadi', () => {
    it('ceil(livello/2)d6 mentali: 3d6 a 6, 4d6 a 7, 5d6 a 9, 10d6 a 20', () => {
        for (const [level, dice] of [[6, '3d6'], [7, '4d6'], [9, '5d6'], [20, '10d6']] as const) {
            const s = getMindShards(build(level))!;
            expect(s.damage).toEqual({ dice, type: 'mental' });
            expect(s).toMatchObject({ save: { stat: 'will', basic: true }, lengthFt: 15 });
        }
    });
});

describe('Schegge Mentali: CD = la più alta tra CD di classe e CD incantesimi', () => {
    it('senza incantesimi vale la CD di classe, anche con un blocco spellcasting vuoto e alto', () => {
        const base = build(6);
        const c = { ...base, abilityScores: { ...base.abilityScores, cha: 30 }, spellcasting: { ...base.spellcasting!, keyAbility: 'cha' as const, proficiency: 'legendary' as const } };
        expect(getSpellcastingStats(c).spellDC).toBeGreaterThan(classDc(c));
        expect(getMindShards(c)!.dc).toBe(classDc(c));
    });

    it('con la CD incantesimi più alta vale quella', () => {
        const base = build(6, { cls: 'Wizard' });
        const c = { ...base, spellcasting: { ...base.spellcasting!, proficiency: 'legendary' as const } };
        const spell = getSpellcastingStats(c).spellDC;
        expect(spell).toBeGreaterThan(classDc(c));
        expect(getMindShards(c)!.dc).toBe(spell);
    });

    it('con la CD di classe più alta vale quella', () => {
        const base = build(6, { cls: 'Wizard' });
        const c = { ...base, classDCProficiency: 'legendary' as const };
        expect(classDc(c)).toBeGreaterThan(getSpellcastingStats(c).spellDC);
        expect(getMindShards(c)!.dc).toBe(classDc(c));
    });
});

describe('Schegge Mentali: la CD conta anche le altre fonti che la scheda mostra', () => {
    const LAY_ON_HANDS = 'zNN9212H2FGfM7VS';

    it('Campione con Carisma alto: vale la CD focus (Lay on Hands, Car) quando supera la CD di classe', () => {
        const base = build(6, { cls: 'Champion', extra: ['Knight Vigilant Dedication', 'Divine Healing'] }); // Divine Healing concede Lay on Hands (devotionSpellSources)
        const c = { ...base, abilityScores: { ...base.abilityScores, str: 10, dex: 10, cha: 30 } };
        // Lay on Hands è davvero tra gli incantesimi di focalizzazione (non solo il ripiego sulla fonte di classe)
        expect(c.spellcasting?.focusSpells).toContain(LAY_ON_HANDS);
        const focus = getFocusSpellStats(c, LAY_ON_HANDS).spellDC;
        expect(focus).toBeGreaterThan(classDc(c));
        expect(getMindShards(c)!.dc).toBe(focus);
    });

    const fighterWith = (dedications: string[]): Character => recalculateCharacter(withArchetypeFeats({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 6,
    } as Character, [
        { feat: 'Mind Smith Dedication', level: 2, choices: ['d8', 'slashing'] },
        ...dedications.map(feat => ({ feat, level: 2 })),
        { feat: 'Mind Shards', level: 6 },
    ], { allowInactive: true }));

    it('Guerriero con una sola dedica da incantatore (Wizard): la CD viene dal blocco della dedica (archetypeCasting)', () => {
        const base = fighterWith(['Wizard Dedication']);
        const c = { ...base, abilityScores: { ...base.abilityScores, str: 10, dex: 10, int: 30 } };
        expect(c.spellcasting?.archetypeCasting).toBeTruthy();
        // la fonte della dedica (la stessa lista che alimenta le intestazioni della scheda)
        const sources = getSpellSources(c).filter(s => s.kind === 'archetype');
        expect(sources.length).toBeGreaterThan(0);
        const best = Math.max(...sources.map(source => getSpellcastingStats(c, { kind: 'source', source }).spellDC));
        expect(best).toBeGreaterThan(classDc(c));
        expect(getMindShards(c)!.dc).toBe(best);
    });

    it('Guerriero con due dediche da incantatore (Wizard + Cleric): la CD più alta viene da archetypeEntries', () => {
        const base = fighterWith(['Wizard Dedication', 'Cleric Dedication']);
        const entries = base.spellcasting?.archetypeEntries ?? [];
        expect(entries.length).toBeGreaterThan(0); // la seconda dedica riempie archetypeEntries; la prima resta nel blocco
        // Sag alta, le altre basse: domina la voce della seconda dedica, non il blocco della prima
        const c = { ...base, abilityScores: { ...base.abilityScores, str: 10, dex: 10, int: 10, cha: 10, wis: 30 } };
        const entryDcs = entries.map(entry => getSpellcastingStats(c, { kind: 'archetype', entry }).spellDC);
        const blockDc = getSpellcastingStats(c, { kind: 'class' }).spellDC;
        const best = Math.max(...entryDcs);
        expect(best).toBeGreaterThan(classDc(c));
        expect(best).toBeGreaterThan(blockDc);
        expect(getMindShards(c)!.dc).toBe(best);
    });
});

// QA giro D (N4): un Mago L9 con la Dedica da Chierico mostrava «CD 27» (blocco del Mago, Int) e «CD incantesimo 25» (voce «Incantesimi di archetipo: Chierico», Sag):
// sono DUE voci di lancio diverse, ognuna corretta (10 + livello + Esperto + caratteristica); la carta usa la più alta, come dice il talento.
describe('Schegge Mentali: Mago con la dedica da Chierico (due voci di lancio)', () => {
    it('la CD della carta è quella più alta tra i due blocchi, che hanno CD diverse', () => {
        const base = build(9, { cls: 'Wizard', extra: ['Cleric Dedication'] });
        const c = { ...base, abilityScores: { ...base.abilityScores, int: 19, wis: 14 } };
        const wizardDc = getSpellcastingStats(c, { kind: 'class' }).spellDC;
        const clericDcs = [c.spellcasting?.archetypeEntry, ...(c.spellcasting?.archetypeEntries ?? [])].filter(Boolean)
            .map(entry => getSpellcastingStats(c, { kind: 'archetype', entry: entry! }).spellDC);
        expect(clericDcs.length).toBeGreaterThan(0);
        expect(new Set([wizardDc, ...clericDcs]).size).toBe(2); // due voci di lancio con CD diverse (nella scheda QA: 27 e 25)
        expect(getMindShards(c)!.dc).toBe(Math.max(wizardDc, classDc(c), ...clericDcs));
    });
});

describe('Schegge Mentali: quando c\'è', () => {
    it('senza la Dedica Mind Smith la carta sparisce e il talento resta in feats', () => {
        const full = build(8);
        const c = { ...full, feats: full.feats!.filter(f => f.level !== 2) };
        expect(c.feats!.some(f => f.level === 6)).toBe(true);
        expect(hasMindShards(c)).toBe(false);
        expect(getMindShards(c)).toBeNull();
        expect(names(c)).not.toContain('Mind Shards');
        expect(getMindShards(full)).not.toBeNull(); // rimessa la dedica, torna
    });

    it('è nelle azioni con il talento a livello 6 o più, con l\'_id e con lo slug', () => {
        for (const idForm of ['raw', 'slug'] as const) {
            const c = build(6, { idForm });
            expect(hasMindShards(c)).toBe(true);
            expect(names(c)).toContain('Mind Shards');
        }
    });

    it('assente senza il talento', () => {
        const c = build(10, { shards: false });
        expect(hasMindShards(c)).toBe(false);
        expect(getMindShards(c)).toBeNull();
        expect(names(c)).not.toContain('Mind Shards');
    });

    it('assente sotto il 6° livello (la voce resta nella scheda, torna salendo)', () => {
        const low = build(5);
        expect(low.feats!.some(f => f.level === 6)).toBe(true); // invariante del builder: nulla si cancella
        expect(getMindShards(low)).toBeNull();
        expect(names(low)).not.toContain('Mind Shards');
        expect(getMindShards({ ...low, level: 6 })).not.toBeNull();
    });
});
