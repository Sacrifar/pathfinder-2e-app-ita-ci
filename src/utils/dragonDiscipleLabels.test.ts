import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { ruleTypes } from './recalcDefenses';
import { collectSituationalEffects, listOptionalRollModifiers } from './situationalEffects';

const wizard = classes.find(c => c.name === 'Wizard')!;
const feat = (name: string, level: number, choices?: string[]): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat not found: ${name}`);
    return { featId: f.rawId || f.id, level, source: 'class', ...(choices ? { choices } : {}) } as CharacterFeat;
};
const build = (feats: CharacterFeat[], level = 8): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: wizard.id, level, ancestryId: ancestries.find(a => a.name === 'Human')!.id, feats } as Character);

describe('Dragon Disciple + Claws of the Dragon: nessuna chiave grezza', () => {
    for (const choices of [undefined, ['fire']]) {
        it(`resistenze, effetti situazionali e modificatori (scelta: ${choices?.[0] ?? 'nessuna'})`, () => {
            const ch = build([feat('Dragon Disciple Dedication', 2, choices), feat('Claws of the Dragon', 4)]);
            const strings: string[] = [];
            for (const r of [...(ch.resistances || []), ...(ch.weaknesses || []), ...(ch.immunities || [])]) strings.push(r.type, (r as { exceptions?: string }).exceptions ?? '');
            const eff = collectSituationalEffects(ch);
            for (const e of [...eff.groups.flatMap(g => g.effects), ...eff.rollModifiers]) strings.push(e.type ?? '', ...e.rollAtoms);
            for (const m of listOptionalRollModifiers(ch)) strings.push(m.damageType ?? '', ...(m.conditions ?? []));
            for (const s of strings) {
                expect(s).not.toContain('{actor');
                expect(s).not.toContain('dragonBloodline');
            }
        });
    }
});

describe('Claws of the Dragon: tipo {actor|flags.system.dragonBloodline.damageType}', () => {
    const ref = '{actor|flags.system.dragonBloodline.damageType}';
    it('flag non impostato: nessun tipo (mai la chiave grezza)', () => {
        expect(ruleTypes(ref, {}, undefined, {})).toEqual([]);
    });
    it('flag impostato dalla stirpe: il tipo di danno risolto', () => {
        expect(ruleTypes(ref, {}, undefined, { 'system.dragonBloodline.damageType': 'Fire' })).toEqual(['fire']);
    });
});

describe('Warrior of Legend: Only My Doom May Claim Me con il tipo maledetto del Guerriero', () => {
    it('resistenza ai danni delle armi diversi dal tipo maledetto', () => {
        const fighter = classes.find(c => c.name === 'Fighter')!;
        const f = (name: string, level: number): CharacterFeat => ({ ...feat(name, level) });
        const base = { ...createEmptyCharacter(), classId: fighter.id, level: 14, ancestryId: ancestries.find(a => a.name === 'Human')!.id, fighterWarriorOfLegend: 'slashing',
            feats: [f('Warrior of Legend Dedication', 2), f('Only My Doom May Claim Me', 14)] } as Character;
        const ch = recalculateCharacter(base);
        const entry = (ch.resistances || []).find(r => r.source?.name === 'Only My Doom May Claim Me');
        expect(entry).toBeDefined();
        expect(entry!.type).toBe('weapon damage other than slashing');
        expect(entry!.value).toBe(7);
        expect(entry!.type).not.toContain('{');
    });
    it('senza tipo maledetto nessuna resistenza (mai chiave grezza)', () => {
        const ch = build([feat('Warrior of Legend Dedication', 2), feat('Only My Doom May Claim Me', 14)], 14);
        expect((ch.resistances || []).some(r => r.source?.name === 'Only My Doom May Claim Me')).toBe(false);
    });
});

describe('Claws of the Dragon: nessuna resistenza e nessun interruttore del vecchio Dragon Claws', () => {
    // Dragon Claws è diventato Flurry of Claws nel Remaster (nessun artiglio, nessuna resistenza): decisione dell'utente 2026-11-24 (lotto R1); prima la riga situazionale mostrava
    // «Resistenza 10/15/20» del tipo del drago scelto. Il tipo del drago resta usato dalla resistenza della Dedizione.
    it('nessuna riga situazionale di resistenza del talento e nessun gruppo dell\'interruttore dragon-claws', () => {
        const ch = build([{ ...feat('Dragon Disciple Dedication', 2, ['dragonType:green']), choiceMap: { dragonType: 'green' } }, feat('Claws of the Dragon', 4)], 18);
        const eff = collectSituationalEffects(ch);
        expect(eff.groups.flatMap(g => g.effects).filter(e => e.kind === 'resistance' && e.source.name === 'Claws of the Dragon')).toEqual([]);
        expect(eff.groups.some(g => g.toggle === 'self:effect:dragon-claws')).toBe(false);
    });
});
