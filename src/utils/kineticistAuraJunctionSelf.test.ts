import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries, classes } from '../data';
import { getClassFeatureByName } from '../data/classFeatures';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { collectSituationalEffects } from './situationalEffects';

// Giunzioni d'aura del Cineticista: l'aura (Foundry: regola `Aura` con effetti `affects: allies` / default `all`, `includesSelf` vero
// di default se non si colpiscono solo i nemici) vale anche per il cineticista stesso, ma solo con l'aura cinetica attiva.
// Air Gate: «You and any ally that starts its turn in the aura gets a +10-foot status bonus to land Speed ... and to fly Speed»
// Water Gate: effetto «You gain fire resistance equal to half the kineticist's level».
const AURA = 'self:effect:kinetic-aura';
const classId = classes.find(c => c.name === 'Kineticist')!.id;
const ancestryId = ancestries.find(a => a.name === 'Human')!.id; // senza ancestry il ricalcolo della Velocita non parte
const build = (gate: string, junction: string, extra: Partial<Character> = {}): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId, ancestryId, level: 5, classSpecializationId: getClassFeatureByName(gate)!.id,
        kineticistJunctions: { 5: { choice: 'expand_the_portal', junctionIds: [junction] } },
        ...extra,
    } as Partial<Character> as Character);
const toggle = (c: Character, on = true) => recalculateCharacter(setSituationToggle(c, AURA, on));

describe('giunzione d\'aura dell\'Aria sulla propria scheda', () => {
    const base = recalculateCharacter({ ...createEmptyCharacter(), classId, ancestryId, level: 5 } as Character).speed.land;

    it('aura accesa: +10 ft di stato alla Velocita terrestre; spenta: base', () => {
        const off = build('Air Gate', 'air_gate_aura_junction');
        expect(off.speed.land).toBe(base);
        expect(toggle(off).speed.land).toBe(base + 10);
        expect(toggle(toggle(off), false).speed.land).toBe(base);
    });

    it('il pannello situazionale offre la spunta «Aura cinetica» con la giunzione, non senza', () => {
        const atoms = (c: Character) => JSON.stringify(collectSituationalEffects(c));
        expect(atoms(build('Air Gate', 'air_gate_aura_junction'))).toContain(AURA);
        expect(atoms(build('Air Gate', 'air_gate_critical_blast'))).not.toContain(AURA);
    });

    it('senza la giunzione l\'aura accesa non da nulla', () => {
        const none = build('Air Gate', 'air_gate_skill_junction');
        expect(toggle(none).speed.land).toBe(base);
    });

    it('e un bonus di stato: non si somma a un altro bonus di stato alla Velocita', () => {
        const other = { id: 'x', name: 'Altro', bonus: 5, type: 'status', selector: 'speed' } as unknown as NonNullable<Character['buffs']>[number];
        const c = toggle(build('Air Gate', 'air_gate_aura_junction', { buffs: [other] }));
        expect(c.speed.land).toBe(base + 10);
    });
});

describe('giunzione d\'aura dell\'Acqua sulla propria scheda', () => {
    it('aura accesa: resistenza al fuoco pari a meta del livello; spenta: nulla', () => {
        const off = build('Water Gate', 'water_gate_aura_junction');
        const fire = (c: Character) => c.resistances.find(r => r.type === 'fire')?.value;
        expect(fire(off)).toBeUndefined();
        expect(fire(toggle(off))).toBe(2);
    });
});
