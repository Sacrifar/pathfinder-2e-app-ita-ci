/**
 * Agile Hand (Spell Trickster, livello 4): «you take a -2 penalty to your Thievery check» per Scassinare una Serratura e Disattivare un Congegno con la
 * Mano Telecinetica; «if you critically fail, the spell ends and you can't use this modification again for 24 hours».
 * La spunta sul tiro di Furto è la conferma del giocatore, qualunque sia la modifica scelta per Telekinetic Hand (Agile Hand sta anche nel selettore
 * «Normale / Modifica» dell'incantesimo, spellModifications.ts, per «una sola modifica alla volta»: spellModifications.test.ts). Mai nei totali sempre attivi.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { recalculateCharacter } from './characterRecalculator';
import { getOptionalRollModifiers, listOptionalRollModifiers, modifierAppliesToRoll } from './situationalEffects';

const feat = (featId: string, level: number) => ({ featId, level, source: 'class', slotType: 'class' });
/** Sempre con la Dedizione che Agile Hand richiede: senza, il talento non ha effetto */
const build = (level: number, feats: Array<ReturnType<typeof feat>>): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level, feats: [feat('spell-trickster-dedication', 2), ...feats] } as Character);
const agile = (c: Character, selector = 'skill-thievery') => getOptionalRollModifiers(c, selector).filter(m => m.source === 'Agile Hand');

describe('Agile Hand: -2 al tiro di Furto come spunta sul tiro', () => {
    it('con il talento: una spunta -2 (senza tipo) sul solo Furto, con le due azioni come condizione', () => {
        const [m, ...rest] = agile(build(8, [feat('agile-hand', 4)]));
        expect(rest).toHaveLength(0);
        expect(m.bonus).toBe(-2);
        expect(m.bonusType).toBe('untyped');
        expect(m.selectors).toEqual(['skill-thievery']);
        expect(m.conditions).toEqual(expect.arrayContaining(['action:disable-a-device', 'action:pick-a-lock']));
    });

    it('stesso risultato con il talento salvato per _id', () => {
        expect(agile(build(8, [feat('jZbhRBR2yawntSmd', 4)]))).toHaveLength(1);
    });

    it('non è offerta sugli altri tiri, né su un\'iniziativa tirata con Furto', () => {
        const c = build(8, [feat('agile-hand', 4)]);
        expect(agile(c, 'skill-athletics')).toHaveLength(0);
        expect(agile(c, 'perception')).toHaveLength(0);
        const [m] = agile(c);
        expect(modifierAppliesToRoll(m, ['skill-thievery'])).toBe(true);
        expect(modifierAppliesToRoll(m, ['skill-thievery', 'initiative'])).toBe(false);
    });

    it('senza il talento, o con il talento sopra il livello del personaggio: nessuna spunta (il talento resta nella scheda)', () => {
        expect(agile(build(8, []))).toHaveLength(0);
        const low = build(3, [feat('agile-hand', 4)]);
        expect(low.feats?.some(f => f.featId === 'agile-hand')).toBe(true);
        expect(agile(low)).toHaveLength(0);
    });

    it('il fallimento critico (la Mano finisce, niente nuovo uso per 24 ore) è un promemoria sulla spunta, non un numero', () => {
        const [m] = agile(build(8, [feat('agile-hand', 4)]));
        expect(m.bonus).toBe(-2);
        expect(m.reminderKey).toBe('situational.agileHandCritFail');
        expect((en as Record<string, string>)['situational.agileHandCritFail']).toMatch(/24 hours/);
        expect((itDict as Record<string, string>)['situational.agileHandCritFail']).toMatch(/24 ore/);
    });

    it('non aggiunge spunte ad altri talenti: nessun altro modificatore porta il promemoria', () => {
        const c = build(8, [feat('agile-hand', 4)]);
        expect(listOptionalRollModifiers(c).filter(m => m.reminderKey === 'situational.agileHandCritFail')).toHaveLength(1);
    });
});
