import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { calculateSavingThrow } from './pf2e-math';
import { getArchetypeSummary, hasEvasiveness } from './swashbucklerArchetype';
import * as swashbucklerArchetype from './swashbucklerArchetype';
import { chosenFeats } from './__fixtures__/chosenFeats';

/**
 * Evasiveness (talento d'archetipo condiviso, livello 12; Player Core 2, p. 182): «La tua competenza nei tiri salvezza Riflessi
 * diventa maestro.» Niente bonus, niente panache, nessun grado di successo. Il vecchio codice dava +2 di circostanza ai Riflessi col
 * panache e cercava lo slug inesistente «evasiveness-swashbuckler».
 */
const EVASIVENESS = 'evasiveness';
const rawId = (): string => getFeatById(EVASIVENESS)!.rawId!;

const sheet = (className: string, level: number, featId?: string, over: Partial<Character> = {}): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName(className)!, level,
        feats: featId ? [{ featId, level: 12, source: 'archetype' as const }] : [],
        ...over,
    } as unknown as Character);

describe('Evasiveness: testo del talento dai dati (la modale non scrive più regole)', () => {
    it('livello 12 e testo ufficiale in en e it (descriptionIt per _id)', () => {
        const feat = getFeatById(EVASIVENESS)!;
        expect(feat.level).toBe(12);
        expect(feat.description).toMatch(/Reflex saves increases to master/);
        expect(feat.descriptionIt, 'manca la descrizione italiana nei dati').toMatch(/Riflessi.*maestro/);
    });
});

describe('Evasiveness: rilevatore', () => {
    it('lo slug vero e l\'_id Foundry (preso dai dati) sono riconosciuti; senza il talento no', () => {
        expect(getFeatById(EVASIVENESS), 'slug nei dati').toBeDefined();
        expect(hasEvasiveness(sheet('Fighter', 12))).toBe(false);
        expect(hasEvasiveness(sheet('Fighter', 12, EVASIVENESS))).toBe(true);
        expect(hasEvasiveness(sheet('Fighter', 12, rawId()))).toBe(true);
    });

    it('il vecchio slug inventato non conta; un talento sopra il livello del personaggio non conta', () => {
        expect(hasEvasiveness(sheet('Fighter', 12, 'evasiveness-swashbuckler'))).toBe(false);
        expect(hasEvasiveness(sheet('Fighter', 11, EVASIVENESS))).toBe(false);
        expect(hasEvasiveness(sheet('Fighter', 11, rawId()))).toBe(false);
    });
});

describe('Evasiveness: i Riflessi diventano maestro', () => {
    it('Guerriero (Riflessi esperto): con il talento, per slug o per _id, maestro; senza, esperto', () => {
        expect(sheet('Fighter', 12).saves.reflex).toBe('expert');
        expect(sheet('Fighter', 12, EVASIVENESS).saves.reflex).toBe('master');
        expect(sheet('Fighter', 12, rawId()).saves.reflex).toBe('master');
    });

    it('le altre prove non cambiano (Tempra e Volontà)', () => {
        const without = sheet('Fighter', 12);
        const withFeat = sheet('Fighter', 12, EVASIVENESS);
        expect(withFeat.saves.fortitude).toBe(without.saves.fortitude);
        expect(withFeat.saves.will).toBe(without.saves.will);
    });

    it('modalità builder: sotto il livello del talento l\'effetto sparisce, risalendo torna (il talento resta nella scheda)', () => {
        const high = sheet('Fighter', 12, EVASIVENESS);
        const low = recalculateCharacter({ ...high, level: 11 } as Character);
        expect(chosenFeats(low.feats)).toHaveLength(1);
        expect(low.saves.reflex).toBe('expert');
        expect(recalculateCharacter({ ...low, level: 12 } as Character).saves.reflex).toBe('master');
    });

    it('è un upgrade, mai un downgrade: già leggendario resta leggendario, già maestro resta maestro (Ladro 14° / 12°)', () => {
        expect(sheet('Rogue', 14).saves.reflex).toBe('legendary');
        expect(sheet('Rogue', 14, EVASIVENESS).saves.reflex).toBe('legendary');
        expect(sheet('Rogue', 14, rawId()).saves.reflex).toBe('legendary');
        expect(sheet('Rogue', 12).saves.reflex).toBe('master');
        expect(sheet('Rogue', 12, EVASIVENESS).saves.reflex).toBe('master');
    });

    it('vale per chiunque abbia il talento, qualunque sia la classe (condiviso tra più archetipi): Barbaro, Bardo, Campione', () => {
        for (const cls of ['Barbarian', 'Bard', 'Champion']) {
            expect(sheet(cls, 12).saves.reflex, `${cls} senza talento`).toBe('expert');
            expect(sheet(cls, 12, EVASIVENESS).saves.reflex, `${cls} col talento`).toBe('master');
        }
    });

    it('archetipo spento (talento d\'archetipo senza Free Archetype né Dedication che lo conceda): nessun effetto; con Free Archetype acceso sì', () => {
        const slotted = { featId: EVASIVENESS, level: 12, source: 'archetype' as const, slotType: 'archetype' as const };
        const off = sheet('Fighter', 12, undefined, { feats: [slotted] } as unknown as Partial<Character>);
        expect(off.saves.reflex).toBe('expert');
        const on = sheet('Fighter', 12, undefined, { feats: [slotted], variantRules: { freeArchetype: true } } as unknown as Partial<Character>);
        expect(on.saves.reflex).toBe('master');
    });

    it('il panache non c\'entra: modificatore numerico ai Riflessi (Spadaccino 12°, panache vero acceso) uguale con e senza panache e con e senza il talento', () => {
        const panache = { swashbucklerPanache: { hasPanache: true } } as unknown as Partial<Character>;
        const noPanache = { swashbucklerPanache: { hasPanache: false } } as unknown as Partial<Character>;
        const withFeatPanache = sheet('Swashbuckler', 12, EVASIVENESS, panache);
        expect(getArchetypeSummary(withFeatPanache).panache.hasPanache, 'la fixture ha davvero il panache acceso').toBe(true);
        const total = (c: Character): number => calculateSavingThrow(c, 'reflex');
        // lo Spadaccino ha già i Riflessi maestro dalla classe (Evasione): il talento non aggiunge nulla, e il panache nemmeno
        expect(withFeatPanache.saves.reflex).toBe('master');
        const base = total(sheet('Swashbuckler', 12, undefined, panache));
        expect(total(withFeatPanache)).toBe(base);
        expect(total(sheet('Swashbuckler', 12, EVASIVENESS, noPanache))).toBe(base);
        expect(total(sheet('Swashbuckler', 12, undefined, noPanache))).toBe(base);
    });

    it('il modificatore numerico ai Riflessi cresce esattamente del salto di grado esperto → maestro (+2), senza altro (Guerriero 12°)', () => {
        const total = (c: Character): number => calculateSavingThrow(c, 'reflex');
        expect(total(sheet('Fighter', 12, EVASIVENESS)) - total(sheet('Fighter', 12))).toBe(2);
        expect(total(sheet('Fighter', 12, rawId())) - total(sheet('Fighter', 12))).toBe(2);
    });

    it('nessun bonus numerico residuo: il riepilogo dell\'archetipo non ha più il bonus ai Riflessi col panache', () => {
        // panache vero: serve la classe Spadaccino (getSwashbucklerPanache), quindi la fixture è uno Spadaccino col talento
        const c = sheet('Swashbuckler', 12, EVASIVENESS, { swashbucklerPanache: { hasPanache: true } } as unknown as Partial<Character>);
        expect(getArchetypeSummary(c).panache.hasPanache, 'la fixture ha davvero il panache acceso').toBe(true);
        expect(Object.keys(getArchetypeSummary(c).bonuses)).toEqual(['speedBonus']);
        expect((swashbucklerArchetype as Record<string, unknown>).getEvasivenessBonus).toBeUndefined();
    });
});
