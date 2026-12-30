import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { ActiveEffect, Character } from '../types';
import { ancestries, classes } from '../data';
import { getEffectByName, type EffectDef } from '../data/effectLibrary';
import { recalculateCharacter } from './characterRecalculator';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from './effectInstances';
import { describeActiveEffect } from './effectDescribe';
import { buildPrintPage1 } from './printSheet';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';

const fighter = classes.find(c => c.name === 'Fighter')!;
const build = (level: number, effects: ActiveEffect[] = []): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: fighter.id, level, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
        activeEffects: effects,
    } as Character);
const activate = (name: string, level: number, choices?: Record<string, string>): ActiveEffect => {
    const def = getEffectByName(name) as EffectDef;
    return createActiveEffect(def, `inst-${def.id}`, { rank: defaultEffectRank(def), choices: choices ?? defaultEffectChoices(def) });
};

describe('Regeneration (FastHealing rule with type regeneration)', () => {
    it('Spell Effect: Regenerate: rigenerazione 15 disattivata da acido e fuoco, nessuna guarigione rapida', () => {
        const ch = build(10, [activate('Regenerate', 10)]);
        const regen = (ch.regeneration ?? []).filter(r => r.source?.kind === 'effect');
        expect(regen).toHaveLength(1);
        expect(regen[0]).toMatchObject({ value: 15, deactivatedBy: ['acid', 'fire'], origin: 'derived' });
        expect((ch.fastHealing ?? []).filter(f => f.source?.kind === 'effect')).toEqual([]);
    });

    it('Codex of Destruction and Renewal: rigenerazione 20 nel campo rigenerazione, non nella guarigione rapida', () => {
        const ch = build(10, [activate('Codex of Destruction and Renewal', 10)]);
        const regen = (ch.regeneration ?? []).filter(r => r.source?.kind === 'effect');
        expect(regen).toHaveLength(1);
        expect(regen[0]).toMatchObject({ value: 20, origin: 'derived' });
        expect((ch.fastHealing ?? []).filter(f => f.source?.kind === 'effect')).toEqual([]);
    });

    it('spenta l\'effetto la rigenerazione sparisce', () => {
        const ch = recalculateCharacter({ ...build(10, [activate('Regenerate', 10)]), activeEffects: [] });
        expect(ch.regeneration ?? []).toEqual([]);
    });

    it('una regola FastHealing normale resta guarigione rapida e non crea rigenerazione', () => {
        const ch = build(10, [activate('Soothing Tonic', 10, { 'soothing-tonic': 'soothing-tonic-greater' })]);
        expect((ch.fastHealing ?? []).filter(f => f.source?.kind === 'effect').map(f => f.value)).toEqual([5]);
        expect(ch.regeneration ?? []).toEqual([]);
    });

    it('descrizione dell\'effetto: «Rigenerazione 15 (disattivata da acido, fuoco)» / «Regeneration 15 (deactivated by acid, fire)»', () => {
        const ch = build(10, [activate('Regenerate', 10)]);
        const t = (language: 'en' | 'it') => (k: string) => ((language === 'en' ? en : itDict) as Record<string, string>)[k] ?? k;
        const text = (language: 'en' | 'it') => describeActiveEffect(ch, ch.activeEffects![0], t(language), language).join(' | ');
        expect(text('en')).toContain('Regeneration 15 (deactivated by acid, fire)');
        expect(text('it')).toContain('Rigenerazione 15 (disattivata da acido, fuoco)');
        expect(text('en')).not.toContain('Fast healing');
    });

    it('stampa: riga rigenerazione separata dalla guarigione rapida', () => {
        const ch = build(10, [activate('Regenerate', 10)]);
        const page = buildPrintPage1(ch, 'en');
        expect(page.defenses.regeneration).toEqual(['15 (deactivated by acid, fire)']);
        expect(page.defenses.fastHealing).toEqual([]);
        expect(buildPrintPage1(ch, 'it').defenses.regeneration).toEqual(['15 (disattivata da acido, fuoco)']);
    });
});
