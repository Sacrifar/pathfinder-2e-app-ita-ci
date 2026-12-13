/**
 * I turni sono quelli dei tasti fuori sessione. Offerte agli alleati delle tattiche del Comandante che cambiano un numero: si offrono solo se preparate (e ad aura accesa), chi le riceve ha
 * davvero il numero sulla scheda, e chi le offre a tutti i compagni ha anche la sua carta.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getAncestries, getFeats } from '../data/pf2e-loader';
import { getTactics } from '../data/tactics';
import { getOfferableAllyBuffs } from '../components/desktop/MyAllyOffersSection';
import { recalculateCharacter } from './characterRecalculator';
import { addManualAllyOffer, getAllyOffers, type ReceivedOffer } from './allyOffers';
import { acceptAllyOffer, reconcileAllyEffects } from './allyEffects';
import { getAllyBuffEntry } from '../data/allyBuffCatalog';
import { getContentNameIt } from '../data/translations';
import { loadContentTranslations } from '../data/i18n';
import { calculateConditionPenalties } from './conditionModifiers';
import { getAC, calculateSkills } from './sheetStats';
import { applyTurnStartEffects, tickTurnEffects } from './turnEffects';
import { listOptionalRollModifiers } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';

const KEYS = {
    mountain: 'ability:commander:mountaineering-training',
    naval: 'ability:commander:naval-training',
    wait: 'ability:commander:wait-for-it',
    bigger: 'ability:commander:the-bigger-they-are',
    seek: 'ability:commander:seek-and-destroy',
};
const NAMES = ['Mountaineering Training', 'Naval Training', 'Wait For It...', 'The Bigger They Are', 'Seek and Destroy'];
const id = (name: string) => getTactics().find(t => t.name === name)!.id;
const commander = (prepared = NAMES): Character => recalculateCharacter({
    ...createEmptyCharacter(), id: 'com', level: 17, classId: getClassIdByName('Commander')!, ancestryId: human(),
    tactics: { known: NAMES.map(id), prepared: prepared.map(id) },
});
const human = () => getAncestries().find(a => a.name === 'Human')!.id; // senza stirpe non ci sono Velocità da calcolare
const ally = (): Character => recalculateCharacter({ ...createEmptyCharacter(), id: 'ally', level: 5, classId: getClassIdByName('Fighter')!, ancestryId: human() });
const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class', slotType: 'class' };
};
/** Guerriero con la Dedizione da Comandante: una tattica base e una esperta (servono due Eccellenze Tattiche) */
const dedication = (): Character => recalculateCharacter({
    ...createEmptyCharacter(), id: 'ded', level: 8, classId: getClassIdByName('Fighter')!, ancestryId: human(),
    feats: [feat('Commander Dedication', 2), feat('Tactical Excellence', 4), feat('Tactical Excellence', 8)],
    tactics: { known: [id('Naval Training'), id('Wait For It...')], prepared: [id('Naval Training'), id('Wait For It...')] },
});
const alwaysOn =(c: Character) => (c.buffs ?? []).filter(b => !b.condition).map(b => ({ selector: b.selector, type: b.type, bonus: b.bonus }));
const athletics = (c: Character, penalties: ReturnType<typeof calculateConditionPenalties>) =>
    calculateSkills(c, penalties, { strengthRequirement: 0, strengthMet: true, checkPenalty: 0, speedPenalty: 0, baseCheckPenalty: 0, baseSpeedPenalty: 0, noisy: false, flexible: false })
        .find(s => s.id === 'athletics')!.modifier;
const offerable = (c: Character) => getOfferableAllyBuffs(c).filter(o => o.entry.key.startsWith('ability:commander:')).map(o => o.entry.key).sort();
/** Offre `key` (con eventuali scelte) e la fa accettare a un alleato */
const received = (key: string, extra: { choices?: Record<string, string> } = {}): Character => {
    const offer = getAllyOffers(addManualAllyOffer(commander(), { key, ...extra })).find(o => o.key === key)!;
    return recalculateCharacter(acceptAllyOffer(ally(), { ...offer, fromUid: 'com', fromName: 'Capitano' } as ReceivedOffer));
};

describe('offerte delle tattiche', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('si offrono solo le preparate; lo stendardo spento ferma quelle d’aura alla Dedizione, non alla classe', () => {
        expect(offerable(commander())).toEqual(Object.values(KEYS).sort());
        expect(offerable(commander(['Naval Training']))).toEqual([KEYS.naval]);
        // Per il Comandante di classe l'interruttore mette in pausa solo il +1 (B761)
        expect(offerable(setSituationToggle(commander(), 'commanders-banner', false))).toEqual(Object.values(KEYS).sort());
        expect(offerable(dedication())).toEqual([KEYS.naval, KEYS.wait].sort());
        // Addestramento non chiede l'aura
        expect(offerable(setSituationToggle(dedication(), 'commanders-banner', false))).toEqual([KEYS.naval]);
    });

    it('togliere la preparazione ritira l’offerta', () => {
        const offered = addManualAllyOffer(commander(), { key: KEYS.wait });
        expect(getAllyOffers(offered).map(o => o.key)).toContain(KEYS.wait);
        expect(getAllyOffers({ ...offered, tactics: { known: offered.tactics!.known, prepared: [] } }).map(o => o.key)).not.toContain(KEYS.wait);
    });

    it('Addestramento Alpinistico e Navale: Velocità di 20 piedi all’alleato e al comandante', () => {
        expect(received(KEYS.mountain).speed.climb).toBe(20);
        expect(received(KEYS.naval).speed.swim).toBe(20);
        expect(recalculateCharacter(addManualAllyOffer(commander(), { key: KEYS.mountain })).speed.climb).toBe(20);
    });

    it('Aspetta...: +1 di circostanza a CA e tiri salvezza; il comandante non lo prende da solo', () => {
        const none = calculateConditionPenalties([]);
        const before = ally();
        const after = received(KEYS.wait);
        expect(getAC(after, none)).toBe(getAC(before, none) + 1);
        for (const selector of ['fortitude', 'reflex', 'will']) {
            expect(alwaysOn(after).filter(b => b.selector === selector && b.type === 'circumstance').map(b => b.bonus), selector).toEqual([1]);
        }
        expect(addManualAllyOffer(commander(), { key: KEYS.wait }).activeEffects ?? []).toEqual([]);
    });

    it('Più Grandi Sono e Cercare e Distruggere non cambiano nessun totale sempre attivo', () => {
        const none = calculateConditionPenalties([]);
        for (const after of [received(KEYS.bigger, { choices: { assisting: '3' } }), received(KEYS.seek)]) {
            expect(athletics(after, none)).toBe(athletics(ally(), none));
            expect(alwaysOn(after)).toEqual(alwaysOn(ally()));
        }
    });

    it('«fino alla fine del tuo prossimo turno»: offerta e carta del comandante restano nel turno dopo e cadono a quello seguente; l’alleato le perde col ritiro', () => {
        const offered = recalculateCharacter(addManualAllyOffer(commander(), { key: KEYS.mountain }));
        const receiver = received(KEYS.mountain);
        const has = (c: Character) => getAllyOffers(c).some(o => o.key === KEYS.mountain);
        let c = applyTurnStartEffects(tickTurnEffects(offered)); // fine del turno del segnale, inizio del successivo
        expect(has(c)).toBe(true);
        expect(recalculateCharacter(c).speed.climb).toBe(20);
        c = recalculateCharacter(applyTurnStartEffects(tickTurnEffects(c))); // un turno dopo
        expect(has(c)).toBe(false);
        expect(c.speed.climb).toBeUndefined();
        const dropped = recalculateCharacter(reconcileAllyEffects(receiver, { com: getAllyOffers(c) }, ['com']));
        expect(dropped.speed.climb).toBeUndefined();
    });

    it('il nome italiano di ogni voce è quello della tattica nelle traduzioni', () => {
        for (const key of Object.values(KEYS)) {
            const entry = getAllyBuffEntry(key)!;
            expect(entry.nameIt, key).toBe(getContentNameIt('action', entry.name));
        }
    });

    it('Più Grandi Sono: il bonus scelto è facoltativo sul tiro di Spingere, mai sempre attivo', () => {
        const optional = listOptionalRollModifiers(received(KEYS.bigger, { choices: { assisting: '3' } })).filter(m => m.source === 'The Bigger They Are');
        expect(optional.map(m => m.bonus)).toEqual([3]);
        expect(optional[0].conditions).toEqual(expect.arrayContaining(['action:shove']));
    });

    it('Più Grandi Sono: se il comandante rinnova l’offerta con un altro numero di compagni, l’alleato prende quello nuovo', () => {
        const receiver = received(KEYS.bigger, { choices: { assisting: '3' } });
        const renewed = recalculateCharacter(reconcileAllyEffects(receiver, { com: [{ key: KEYS.bigger, choices: { assisting: '1' } }] }, ['com']));
        expect(listOptionalRollModifiers(renewed).filter(m => m.source === 'The Bigger They Are').map(m => m.bonus)).toEqual([1]);
    });

    it('Cercare e Distruggere: i danni sono di precisione, non senza tipo', () => {
        expect(listOptionalRollModifiers(received(KEYS.seek)).filter(m => m.source === 'Seek and Destroy').map(m => m.bonusType)).toEqual(['precision']);
    });

    it('Cercare e Distruggere: metà del livello del comandante, facoltativo sui danni del Colpo', () => {
        const optional = listOptionalRollModifiers(received(KEYS.seek)).filter(m => m.source === 'Seek and Destroy');
        expect(optional.map(m => m.bonus)).toEqual([8]);
        // `damage`: lo trovano i Colpi in mischia e a distanza
        expect(optional[0].selectors).toEqual(['damage']);
    });
});
