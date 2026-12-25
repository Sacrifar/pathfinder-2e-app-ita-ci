/**
 * Lotto C1: tre aure di talento offerte agli alleati (Determinazione e Salute Divina del Campione, Fiducia del Cavaliere dell'Aquila).
 * Il concedente con il talento al livello giusto la offre -> `acceptAllyOffer` -> `recalculateCharacter` -> numero atteso sulla scheda dell'alleato.
 * Sul concedente: Determinazione e Fiducia valgono anche per lui (spunta propria, non somma all'offerta), Salute Divina no (includesSelf falso).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { loadContentTranslations } from './i18n';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { acceptAllyOffer } from '../utils/allyEffects';
import { getAllyOffers } from '../utils/allyOffers';
import type { ReceivedOffer } from '../utils/allyOffers';
import { listOptionalRollModifiers } from '../utils/situationalEffects';
import { setSituationToggle } from '../utils/situationalToggles';
import { validateOffer } from '../services/allyOffersValidation';

const champion = classes.find(c => c.name === 'Champion')!;
const fighter = classes.find(c => c.name === 'Fighter')!;
const human = ancestries.find(a => a.name === 'Human')!;

const feat = (featId: string, level: number): CharacterFeat => ({ featId, level, source: 'class' });
/** La Dedizione che l'Aura di Fiducia richiede: senza, il talento non ha effetto */
const EAGLE_KNIGHT = feat('eagle-knight-dedication', 2);
const giver = (level: number, feats: CharacterFeat[]): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: champion.id, level, feats } as Character);
const ally = (level = 8): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level, ancestryId: human.id } as Character);
const receive = (from: Character, key: string, to: Character = ally()): Character => {
    const published = getAllyOffers(from).find(o => o.key === key);
    if (!published) throw new Error(`offerta ${key} assente`);
    return recalculateCharacter(acceptAllyOffer(to, { ...published, fromUid: 'u-giver', fromName: 'Giver' } as ReceivedOffer));
};
/** Bonus opzionali ai tiri salvezza (valore, tipo) che la scheda propone: gli effetti con predicato sul tratto sono sempre opzionali */
const saveBonuses = (c: Character, source: RegExp) =>
    listOptionalRollModifiers(c).filter(m => m.bonus !== 0 && source.test(`${m.name} ${m.source}`));

const DETERMINATION = 'aura:champion:aura-of-determination';
const HEALTH = 'aura:champion:divine-health';
const CONFIDENCE = 'aura:eagle-knight:aura-of-confidence';

describe('lotto C1: offerta per possesso del talento', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('con il talento al livello giusto: offerta di categoria «aura»; senza o sopra il livello: nessuna (builder)', () => {
        expect(getAllyOffers(giver(14, [feat('aura-of-determination', 14)]))).toEqual([{ key: DETERMINATION, kind: 'aura' }]);
        expect(getAllyOffers(giver(2, [feat('divine-health', 2)]))).toEqual([{ key: HEALTH, kind: 'aura' }]);
        expect(getAllyOffers(giver(13, [feat('aura-of-determination', 14)]))).toEqual([]);
        expect(getAllyOffers(giver(14, []))).toEqual([]);
    });

    it('slug e _id Foundry danno la stessa offerta', () => {
        expect(getAllyOffers(giver(14, [feat('z7kwVNaCB4oJs3Fe', 14)]))).toEqual([{ key: DETERMINATION, kind: 'aura' }]);
        expect(getAllyOffers(giver(2, [feat('GNMy7NYfF3AQwHpN', 2)]))).toEqual([{ key: HEALTH, kind: 'aura' }]);
        expect(getAllyOffers(giver(12, [EAGLE_KNIGHT, feat('RXs4YB6Kie4MbgDs', 12)]))).toEqual([{ key: CONFIDENCE, kind: 'aura' }]);
    });

    it('le offerte sono valide per chi riceve (validateOffer) e senza durata', () => {
        for (const o of [
            ...getAllyOffers(giver(14, [feat('aura-of-determination', 14), feat('divine-health', 2)])),
            ...getAllyOffers(giver(12, [EAGLE_KNIGHT, feat('aura-of-confidence', 12)])),
        ]) expect(validateOffer(o), o.key).toEqual(o);
    });
});

describe('lotto C1: scheda dell\'alleato', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('Determinazione: +1 di stato ai TS contro mentale, morph e polymorph, solo come modificatore opzionale', () => {
        const start = ally();
        expect(saveBonuses(start, /Determination/)).toEqual([]);
        const c = receive(giver(14, [feat('aura-of-determination', 14)]), DETERMINATION, start);
        const mods = saveBonuses(c, /Determination/);
        expect(mods).toHaveLength(1);
        expect(mods[0]).toMatchObject({ bonus: 1, bonusType: 'status' });
        expect(mods[0].conditions.length).toBeGreaterThan(0); // mai sempre attivo: serve la conferma del tratto sul tiro
        expect(c.activeEffects).toHaveLength(1);
        expect(c.activeEffects![0].fromAlly).toMatchObject({ uid: 'u-giver', key: DETERMINATION });
    });

    it('Salute Divina: +1 di stato ai TS contro malattie e veleni', () => {
        const mods = saveBonuses(receive(giver(2, [feat('divine-health', 2)]), HEALTH), /Divine Health/);
        expect(mods).toHaveLength(1);
        expect(mods[0]).toMatchObject({ bonus: 1, bonusType: 'status' });
    });

    it('Fiducia: +2 di stato ai TS contro effetti mentali', () => {
        const mods = saveBonuses(receive(giver(12, [EAGLE_KNIGHT, feat('aura-of-confidence', 12)]), CONFIDENCE), /Confidence/);
        expect(mods).toHaveLength(1);
        expect(mods[0]).toMatchObject({ bonus: 2, bonusType: 'status' });
    });

    it('accettare due volte la stessa offerta dello stesso concedente non somma: resta un solo effetto', () => {
        const from = giver(14, [feat('aura-of-determination', 14)]);
        const twice = receive(from, DETERMINATION, receive(from, DETERMINATION));
        expect(twice.activeEffects).toHaveLength(1);
        expect(saveBonuses(twice, /Determination/)).toHaveLength(1);
    });
});

describe('lotto C1: scheda del concedente', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('l\'offerta non tocca la scheda di chi la emana (è un\'offerta, non un effetto accettato)', () => {
        const from = giver(2, [feat('divine-health', 2)]);
        expect(from.activeEffects ?? []).toHaveLength(0);
        // il +2 di Salute Divina sul Campione è quello del talento stesso (testo del talento), una sola volta: l'aura (includesSelf falso, +1 agli alleati) non lo raddoppia
        const own = saveBonuses(from, /Divine Health|Salute Divina/i);
        expect(own).toHaveLength(1);
        expect(own[0]).toMatchObject({ bonus: 2, bonusType: 'status' });
    });

    it('Determinazione e Fiducia sul concedente: una sola riga, col valore proprio, mai sommata all\'offerta', () => {
        // l'aura del Campione parte accesa (lotto 3D-fix): qui si parte dall'aura sospesa
        const det = recalculateCharacter(setSituationToggle(giver(14, [feat('aura-of-determination', 14)]), 'self:effect:champions-aura', false));
        // spenta: nessuna riga; accesa la spunta propria dell'aura: una riga da +1
        expect(saveBonuses(det, /Determination|Determinazione/i)).toEqual([]);
        const detOn = recalculateCharacter(setSituationToggle(det, 'self:effect:champions-aura', true));
        const detMods = saveBonuses(detOn, /Determination|Determinazione/i);
        expect(detMods).toHaveLength(1);
        expect(detMods[0]).toMatchObject({ bonus: 1, bonusType: 'status' });
        const conf = giver(12, [EAGLE_KNIGHT, feat('aura-of-confidence', 12)]);
        expect(saveBonuses(conf, /Confidence|Fiducia/i)).toEqual([]);
        const confOn = recalculateCharacter(setSituationToggle(conf, 'self:effect:aura-of-confidence', true));
        const confMods = saveBonuses(confOn, /Confidence|Fiducia/i);
        expect(confMods).toHaveLength(1);
        expect(confMods[0]).toMatchObject({ bonus: 2, bonusType: 'status' });
        // l'offerta non crea effetti accettati sul concedente
        expect(det.activeEffects ?? []).toHaveLength(0);
        expect(conf.activeEffects ?? []).toHaveLength(0);
    });
});
