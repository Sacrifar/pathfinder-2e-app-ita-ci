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
import { ALLY_BUFF_CATALOG, getAllyBuffEntry } from '../data/allyBuffCatalog';
import { localizeSourceByKind, localizeSourceName } from './sourceNameLabel';
import { getActiveLanguage, setActiveLanguage } from './defaultLanguage';
import { getContentNameIt } from '../data/translations';
import { loadContentTranslations } from '../data/i18n';
import { calculateConditionPenalties } from './conditionModifiers';
import { getAC, calculateSkills } from './sheetStats';
import { applyTurnStartEffects, tickTurnEffects } from './turnEffects';
import { listOptionalRollModifiers, type OptionalRollModifier } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
import { effectNameIt, getEffectByName } from '../data/effectLibrary';
import { createActiveEffect, normalizeEffectChoices } from './effectInstances';
import { activateEffect } from './effectActivation';
import { describeActiveEffect } from './effectDescribe';
import { applyArmedModifiers, clearArmedModifiers, setArmedModifier, stackOptionalBonus } from './optionalRollStore';
import { en } from '../i18n/en';
import { it as it_ } from '../i18n/it';

const KEYS = {
    mountain: 'ability:commander:mountaineering-training',
    naval: 'ability:commander:naval-training',
    wait: 'ability:commander:wait-for-it',
    bigger: 'ability:commander:the-bigger-they-are',
    seek: 'ability:commander:seek-and-destroy',
    shadows: 'ability:commander:shadows-in-the-moonlight',
};
const NAMES = ['Mountaineering Training', 'Naval Training', 'Wait For It...', 'The Bigger They Are', 'Seek and Destroy', 'Shadows in the Moonlight'];
const id = (name: string) => getTactics().find(t => t.name === name)!.id;
/** Al 17° le preparate sono cinque: Ombre al Chiaro di Luna si prova da sola */
const SHADOWS = ['Shadows in the Moonlight'];
const FIVE = NAMES.filter(n => !SHADOWS.includes(n));
const commander = (prepared = FIVE): Character => recalculateCharacter({
    ...createEmptyCharacter(), id: 'com', level: 17, classId: getClassIdByName('Commander')!, ancestryId: human(),
    tactics: { known: NAMES.map(id), prepared: prepared.map(id) },
});
const human = () => getAncestries().find(a => a.name === 'Human')!.id; // senza stirpe non ci sono Velocità da calcolare
const ally = (): Character => recalculateCharacter({ ...createEmptyCharacter(), id: 'ally', level: 5, classId: getClassIdByName('Fighter')!, ancestryId: human() });
/** Etichetta italiana del tiro con la sola spunta `tick` accesa. Spunte e lingua sono globali (isolate: false): pulite prima e ripristinate sempre */
const italianRollLabel = (tick: OptionalRollModifier, selector: string): string => {
    const language = getActiveLanguage();
    clearArmedModifiers();
    try {
        setActiveLanguage('it');
        setArmedModifier(tick, true);
        return applyArmedModifiers(selector, 0).labelSuffix;
    } finally {
        setActiveLanguage(language);
        clearArmedModifiers();
    }
};
/** Le spunte di Ombre (la competenza ha il suo nome: «… (proficiency)») */
const shadowTicks = (c: Character) => listOptionalRollModifiers(c).filter(m => m.source.startsWith('Shadows in the Moonlight'));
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
    const giver = commander(key === KEYS.shadows ? SHADOWS : FIVE);
    const offer = getAllyOffers(addManualAllyOffer(giver, { key, ...extra })).find(o => o.key === key)!;
    return recalculateCharacter(acceptAllyOffer(ally(), { ...offer, fromUid: 'com', fromName: 'Capitano' } as ReceivedOffer));
};

describe('offerte delle tattiche', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('si offrono solo le preparate; lo stendardo spento ferma quelle d’aura alla Dedizione, non alla classe', () => {
        const five = Object.values(KEYS).filter(k => k !== KEYS.shadows).sort();
        expect(offerable(commander())).toEqual(five);
        expect(offerable(commander(SHADOWS))).toEqual([KEYS.shadows]);
        expect(offerable(commander(['Naval Training']))).toEqual([KEYS.naval]);
        // Per il Comandante di classe l'interruttore mette in pausa solo il +1 (B761)
        expect(offerable(setSituationToggle(commander(), 'commanders-banner', false))).toEqual(five);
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

    // Il talento da Spadaccino omonimo si chiama «Più Sono Grandi»: la spunta dell'offerta porta il nome della tattica
    it('Più Grandi Sono: in italiano la spunta ha il nome della tattica, non quello del talento omonimo', () => {
        const [tick] = listOptionalRollModifiers(received(KEYS.bigger, { choices: { assisting: '3' } })).filter(m => m.source === 'The Bigger They Are');
        expect(tick.sourceIt ?? localizeSourceName(tick.source, 'it')).toBe('Più Grandi Sono'); // riga del pannello e «Modificatori opzionali»
        expect(italianRollLabel(tick, 'skill-athletics')).toBe(' (+3 Più Grandi Sono)'); // etichetta del tiro con la spunta accesa
        expect(localizeSourceByKind('feat', 'The Bigger They Are', 'it')).toBe('Più Sono Grandi');
        expect(localizeSourceName('The Bigger They Are', 'it')).toBe('Più Sono Grandi');
    });

    // Ogni effetto scritto a mano (`rules`) si chiama come la sua voce anche quando un talento o un'azione hanno lo stesso nome inglese
    it.each(ALLY_BUFF_CATALOG.filter(e => e.source.type === 'rules' && e.nameIt).map(e => [e.name, e.nameIt!] as const))('effetto ricevuto «%s»: nome italiano «%s»', (name, nameIt) => {
        expect(localizeSourceByKind('effect', name, 'it')).toBe(nameIt);
        const library = getEffectByName(name); // un effetto di libreria con lo stesso nome deve chiamarsi uguale: il nome della voce non ne copre un altro
        if (library) expect(effectNameIt(library)).toBe(nameIt);
    });

    it('Ombre: la spunta di competenza tiene «(competenza)» nel nome e nell’etichetta del tiro', () => {
        const tick = shadowTicks(received(KEYS.shadows, { choices: { followTheExpertProficiency: 'fte-master' } })).find(m => m.bonusType === 'proficiency')!;
        expect(tick.nameIt).toBe('Ombre al Chiaro di Luna (competenza)');
        expect(italianRollLabel(tick, 'skill-stealth')).toContain('Ombre al Chiaro di Luna (competenza)');
    });

    it('Più Grandi Sono: se il comandante rinnova l’offerta con un altro numero di compagni, l’alleato prende quello nuovo', () => {
        const receiver = received(KEYS.bigger, { choices: { assisting: '3' } });
        const renewed = recalculateCharacter(reconcileAllyEffects(receiver, { com: [{ key: KEYS.bigger, choices: { assisting: '1' } }] }, ['com']));
        expect(listOptionalRollModifiers(renewed).filter(m => m.source === 'The Bigger They Are').map(m => m.bonus)).toEqual([1]);
    });

    it('Ombre: chi non è addestrato in Furtività aggiunge il livello, e la carta ha il promemoria nelle due lingue', () => {
        const receiver = received(KEYS.shadows, { choices: { followTheExpertProficiency: 'fte-master' } });
        const bonuses = (c: Character) => shadowTicks(c).map(m => m.bonus).sort();
        expect(bonuses(receiver)).toEqual([3, 5]); // alleato di 5°, non addestrato
        const trained = { ...receiver, skills: receiver.skills.map(s => s.name === 'Stealth' ? { ...s, proficiency: 'trained' as const } : s) };
        expect(bonuses(trained)).toEqual([3]);
        const effect = receiver.activeEffects![0];
        const line = (language: 'en' | 'it') => describeActiveEffect(receiver, effect, language === 'it' ? k => it_[k as keyof typeof it_] : k => en[k as keyof typeof en], language).join(' ');
        expect(line('en')).toContain('noisy');
        expect(line('it')).toContain('tratto Rumorosa');
    });

    it('Ombre e Seguire l’Esperto non si sovrascrivono la scelta del grado', () => {
        const receiver = received(KEYS.shadows, { choices: { followTheExpertProficiency: 'fte-legendary' } });
        const library = getEffectByName('Follow The Expert')!;
        const both = recalculateCharacter(activateEffect(receiver, createActiveEffect(library, 'fte-1', { choices: normalizeEffectChoices(library, { followTheExpertSkill: 'athletics' }) })));
        expect(shadowTicks(both).map(m => m.bonus)).toContain(4);
    });

    it('Ombre e Seguire l’Esperto di libreria sulla Furtività: il livello entra una volta sola', () => {
        const receiver = received(KEYS.shadows, { choices: { followTheExpertProficiency: 'fte-master' } });
        const library = getEffectByName('Follow The Expert')!;
        const followed = (skill: string) => recalculateCharacter(activateEffect(receiver, createActiveEffect(library, 'fte-2', { choices: normalizeEffectChoices(library, { followTheExpertSkill: skill, followTheExpertProficiency: 'fte-expert' }) })));
        const ticks = shadowTicks;
        const both = followed('stealth');
        // Il +5 sta già nei bonus sempre attivi dell'effetto di libreria: la spunta aggiunge solo quel che il +3 di circostanza ha in più del +2
        const always = (both.buffs ?? []).filter(b => !b.condition && b.selector === 'skill-stealth');
        expect(always.map(b => b.bonus).sort()).toEqual([2, 5]);
        expect(ticks(both).map(m => m.bonus)).toEqual([3]);
        expect(stackOptionalBonus(ticks(both), ['skill-stealth'], always)).toBe(1);
        // Seguire l'Esperto su un'altra abilità non tocca la Furtività
        expect(ticks(followed('athletics')).map(m => m.bonus).sort()).toEqual([3, 5]);
    });

    it('la competenza di Ombre sostituisce quella che la scheda ha già: vale la più alta', () => {
        const receiver = received(KEYS.shadows);
        const level = (c: Character) => shadowTicks(c).filter(m => m.bonusType === 'proficiency').map(m => m.bonus);
        const improvised = (at: number) => recalculateCharacter({ ...receiver, level: at, feats: [feat('Untrained Improvisation', 3)] });
        expect(level(improvised(7))).toEqual([]); // Improvvisazione dà già il livello
        expect(level(improvised(5))).toEqual([1]); // al 5° dà livello - 1: la spunta aggiunge il resto
        expect(level(recalculateCharacter({ ...receiver, feats: [feat('Pathfinder Agent Dedication', 2)] }))).toEqual([]);
        expect(level({ ...receiver, variantRules: { ...receiver.variantRules, proficiencyWithoutLevel: true } } as Character)).toEqual([]);
    });

    it('le due spunte di Ombre si distinguono per nome, nelle due lingue', () => {
        const ticks = shadowTicks(received(KEYS.shadows));
        const tick = ticks.find(m => m.bonusType === 'proficiency')!;
        expect(tick.source).toBe('Shadows in the Moonlight (proficiency)');
        expect(tick.sourceIt).toBe('Ombre al Chiaro di Luna (competenza)');
        expect(ticks.find(m => m.bonusType === 'circumstance')!.source).toBe('Shadows in the Moonlight');
    });

    it('due bonus di competenza spuntati non si sommano (Ombre da due Comandanti)', () => {
        const [level] = listOptionalRollModifiers(received(KEYS.shadows)).filter(m => m.bonusType === 'proficiency');
        expect(stackOptionalBonus([level, { ...level, id: 'altro' }], ['skill-stealth'])).toBe(5);
    });

    it('Ombre offerta di nuovo con un altro grado: l’alleato lo riceve', () => {
        const receiver = received(KEYS.shadows, { choices: { followTheExpertProficiency: 'fte-expert' } });
        const renewed = recalculateCharacter(reconcileAllyEffects(receiver, { com: [{ key: KEYS.shadows, choices: { followTheExpertProficiency: 'fte-legendary' } }] }, ['com']));
        expect(shadowTicks(renewed).map(m => m.bonus)).toContain(4);
    });

    it('Ombre al Chiaro di Luna: Seguire l’Esperto solo per Nascondersi e Muoversi Furtivamente, col grado scelto da chi offre', () => {
        const receiver = received(KEYS.shadows, { choices: { followTheExpertProficiency: 'fte-master' } });
        const optional = shadowTicks(receiver);
        // L'alleato di 5° non è addestrato: oltre al +3 c'è il +livello
        expect(optional.map(m => m.bonus).sort()).toEqual([3, 5]);
        expect(optional[0].selectors).toEqual(['skill-stealth']);
        expect(optional[0].conditions).toEqual(expect.arrayContaining(['action:hide', 'action:sneak']));
        expect(alwaysOn(receiver)).toEqual(alwaysOn(ally()));
        const keen = recalculateCharacter({ ...receiver, feats: [feat('Keen Follower', 3)] });
        expect(shadowTicks(keen).map(m => m.bonus).sort()).toEqual([4, 5]);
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
