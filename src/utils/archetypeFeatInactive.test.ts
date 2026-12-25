/**
 * Talenti d'archetipo inattivi (Archetipo Gratuito spento): l'helper segue il concedente (figlio di una Dedizione presa a mano
 * e inattiva = inattivo) e il ricalcolo li ignora senza cancellarli (riaccendendo la variante tornano).
 */

import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { isInactiveArchetypeFeat, getActiveFeats } from './featSlotUsage';
import { characterHasFeatId } from './featIdMatch';
import { getUnmetDedicationFeats } from './unmetFeatPrereqs';
import { chosenFeats } from './__fixtures__/chosenFeats';

const hero = (feats: CharacterFeat[], freeArchetype: boolean): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 5,
    variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
    feats,
});
const WRESTLER_RAW = '5npovgLMUlvtot2J'; // wrestler-dedication
const dedication = (featId = 'wrestler-dedication'): CharacterFeat => ({ featId, level: 2, source: 'class', slotType: 'archetype' });
const child = (grantedBy: string): CharacterFeat => ({ featId: 'titan-wrestler', level: 2, source: 'bonus', slotType: 'archetype', grantedBy });

describe('isInactiveArchetypeFeat: il figlio segue il concedente', () => {
    it('figlio di una Dedizione a mano con Archetipo Gratuito spento: inattivo (concedente per slug E per _id)', () => {
        for (const id of ['wrestler-dedication', WRESTLER_RAW]) {
            const c = hero([dedication(id), child('wrestler-dedication')], false);
            expect(isInactiveArchetypeFeat(c, c.feats[0])).toBe(true);
            expect(isInactiveArchetypeFeat(c, c.feats[1])).toBe(true);
        }
        const byRaw = hero([dedication(), child(WRESTLER_RAW)], false);
        expect(isInactiveArchetypeFeat(byRaw, byRaw.feats[1])).toBe(true);
    });

    it('Archetipo Gratuito acceso: ne\' la Dedizione ne\' il figlio sono inattivi', () => {
        const c = hero([dedication(), child('wrestler-dedication')], true);
        expect(c.feats.map(f => isInactiveArchetypeFeat(c, f))).toEqual([false, false]);
    });

    it('concedente attivo (concesso a sua volta, fuori dai talenti, o fuori dallo slot archetipo): il figlio resta esente', () => {
        const grantedParent: CharacterFeat = { ...dedication(), source: 'bonus', grantedBy: 'eldritch-trickster' };
        const a = hero([grantedParent, child('wrestler-dedication')], false);
        expect(isInactiveArchetypeFeat(a, a.feats[1])).toBe(false);
        const classSlotParent = hero([{ ...dedication(), slotType: 'class' }, child('wrestler-dedication')], false);
        expect(isInactiveArchetypeFeat(classSlotParent, classSlotParent.feats[1])).toBe(false);
        // concedente che non e' una voce dei talenti (Eldritch Trickster, privilegio di classe, specializzazione)
        const orphan = hero([child('eldritch-trickster'), child('specialization:x')], false);
        expect(orphan.feats.map(f => isInactiveArchetypeFeat(orphan, f))).toEqual([false, false]);
    });

    it('catena di concessioni (nipote) e ciclo di grantedBy: nessun ciclo infinito', () => {
        const grand: CharacterFeat = { featId: 'wizard-dedication', level: 2, source: 'bonus', slotType: 'archetype', grantedBy: 'titan-wrestler' };
        const chain = hero([dedication(), child('wrestler-dedication'), grand], false);
        expect(chain.feats.map(f => isInactiveArchetypeFeat(chain, f))).toEqual([true, true, true]);
        const loop = hero([
            { featId: 'wrestler-dedication', level: 2, source: 'bonus', slotType: 'archetype', grantedBy: 'titan-wrestler' },
            { featId: 'titan-wrestler', level: 2, source: 'bonus', slotType: 'archetype', grantedBy: 'wrestler-dedication' },
        ], false);
        expect(loop.feats.map(f => isInactiveArchetypeFeat(loop, f))).toEqual([false, false]);
    });
});

describe('ricalcolo: i talenti d\'archetipo inattivi non hanno effetto ma restano in character.feats', () => {
    // Toughness (+1 PF per livello): effetto misurabile sui PF massimi
    const toughness = (extra: Partial<CharacterFeat> = {}): CharacterFeat => ({ featId: 'toughness', level: 2, source: 'class', slotType: 'archetype', ...extra });
    const maxHp = (c: Character) => recalculateCharacter(c).hitPoints.max;

    it('Archetipo Gratuito spento: l\'effetto manca; acceso: c\'e\'; la lista dei talenti non cambia', () => {
        const off = recalculateCharacter(hero([toughness()], false));
        const on = recalculateCharacter(hero([toughness()], true));
        expect(maxHp(hero([toughness()], true))! - maxHp(hero([toughness()], false))!).toBe(5); // +1 per livello (livello 5)
        expect(chosenFeats(off.feats)).toHaveLength(1);
        expect(off.feats[0]).toEqual(toughness());
        expect(on.feats[0]).toEqual(toughness());
        // riaccendendo la variante sullo stesso personaggio gia' ricalcolato l'effetto torna
        const back = recalculateCharacter({ ...off, variantRules: { ...off.variantRules, freeArchetype: true } });
        expect(chosenFeats(back.feats)).toHaveLength(1);
        expect(maxHp(back)).toBe(maxHp(hero([toughness()], true)));
    });

    it('lo stesso talento fuori dallo slot archetipo mantiene l\'effetto con la variante spenta', () => {
        const inClass = hero([toughness({ slotType: 'class' })], false);
        expect(maxHp(inClass)).toBe(maxHp(hero([toughness()], true)));
    });

    it('l\'ordine dei talenti non cambia: la voce messa da parte torna al suo indice', () => {
        const mid: CharacterFeat[] = [
            { featId: 'power-attack', level: 1, source: 'class', slotType: 'class' },
            toughness(),
            { featId: 'assurance', level: 2, source: 'skill', slotType: 'skill' },
        ];
        const out = recalculateCharacter(hero(mid, false));
        expect(chosenFeats(out.feats).map(f => f.featId)).toEqual(['power-attack', 'toughness', 'assurance']);
    });
});

describe('getActiveFeats / characterHasFeatId / getUnmetDedicationFeats: i lettori diretti ignorano gli inattivi', () => {
    const fighterFeat: CharacterFeat = { featId: 'power-attack', level: 1, source: 'class', slotType: 'class' };

    it('getActiveFeats: Archetipo Gratuito spento esclude Dedizione e figlio concesso solo da lei; acceso li include; la lista non cambia', () => {
        const off = hero([fighterFeat, dedication(), child('wrestler-dedication')], false);
        expect(getActiveFeats(off).map(f => f.featId)).toEqual(['power-attack']);
        expect(off.feats).toHaveLength(3);
        const on = hero([fighterFeat, dedication(), child('wrestler-dedication')], true);
        expect(getActiveFeats(on).map(f => f.featId)).toEqual(['power-attack', 'wrestler-dedication', 'titan-wrestler']);
        // il filtro di livello resta ai chiamanti: una voce sopra il livello corrente non viene esclusa qui
        const high = hero([{ ...fighterFeat, level: 18 }], false);
        expect(getActiveFeats(high)).toHaveLength(1);
        // senza feats non fallisce
        expect(getActiveFeats({ variantRules: on.variantRules })).toEqual([]);
    });

    it('characterHasFeatId: slug E _id, inattivo = non posseduto; acceso o fuori slot archetipo = posseduto; oggetto senza variantRules = tutte le voci', () => {
        const off = hero([dedication()], false);
        expect(characterHasFeatId(off, 'wrestler-dedication')).toBe(false);
        expect(characterHasFeatId(off, WRESTLER_RAW)).toBe(false);
        expect(characterHasFeatId(hero([dedication(WRESTLER_RAW)], false), 'wrestler-dedication')).toBe(false);
        expect(characterHasFeatId(hero([dedication()], true), WRESTLER_RAW)).toBe(true);
        expect(characterHasFeatId(hero([{ ...dedication(), slotType: 'class' }], false), 'wrestler-dedication')).toBe(true);
        expect(characterHasFeatId({ feats: off.feats }, 'wrestler-dedication')).toBe(true);
        // altra voce attiva dello stesso talento: basta una
        expect(characterHasFeatId(hero([dedication(), { ...dedication(), slotType: 'class' }], false), 'wrestler-dedication')).toBe(true);
        // il figlio concesso solo dalla Dedizione inattiva non e' posseduto
        expect(characterHasFeatId(hero([dedication(), child('wrestler-dedication')], false), 'titan-wrestler')).toBe(false);
    });

    it('getUnmetDedicationFeats: Dedizione inattiva non conta come posseduta, il talento in slot di classe risulta «Dedizione mancante»', () => {
        const titanInClass: CharacterFeat = { featId: 'clinch-strike', level: 6, source: 'class', slotType: 'class' }; // talento d'archetipo Wrestler (richiede Wrestler Dedication)
        const off = hero([dedication(), titanInClass], false);
        const unmet = getUnmetDedicationFeats(off);
        expect(unmet.map(u => u.feat.featId)).toEqual(['clinch-strike']);
        expect(unmet[0].missing).toEqual(['Wrestler Dedication']);
        // Archetipo Gratuito acceso: la Dedizione e' posseduta, nessun avviso
        expect(getUnmetDedicationFeats(hero([dedication(), titanInClass], true))).toEqual([]);
        // la Dedizione in slot di classe resta valida anche con la variante spenta
        expect(getUnmetDedicationFeats(hero([{ ...dedication(), slotType: 'class' }, titanInClass], false))).toEqual([]);
    });
});
