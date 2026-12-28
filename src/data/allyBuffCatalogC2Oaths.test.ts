/**
 * Lotto C2 (B729, B730): Giuramento del Difensore e Aura di Fede offerti agli alleati con la scelta del concedente.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries, classes } from '../data';
import { loadContentTranslations } from './i18n';
import { getAllyBuffEntry } from './allyBuffCatalog';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { acceptAllyOffer, reconcileAllyEffects } from '../utils/allyEffects';
import { getAllyOffers, resolveAllyBuff } from '../utils/allyOffers';
import type { PublishedOffer, ReceivedOffer } from '../utils/allyOffers';
import { validateOffer } from '../services/allyOffersValidation';
import { getStrikeTraits } from '../utils/championSanctification';
import { getAllyStrikeTraits } from '../utils/allyStrikeTraits';
import { collectSituationalEffects } from '../utils/situationalEffects';
import { setSituationToggle } from '../utils/situationalToggles';
import { describeActiveEffect } from '../utils/effectDescribe';
import { findAllyEffect } from '../utils/allyEffects';
import { listFeatDailyPicks } from '../utils/featDailyPicks';
import { reconcileCharacterWithOffers } from '../hooks/useAllyEffectsReconcile';
import { buildMyAllyOffersView } from '../components/desktop/MyAllyOffersSection';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';

const tEn = (key: string): string => en[key] ?? key;
const tIt = (key: string): string => itDict[key] ?? key;
const REACTION_TOGGLE = 'self:effect:champions-resistance';

const champion = classes.find(c => c.name === 'Champion')!;
const fighter = classes.find(c => c.name === 'Fighter')!;
const human = ancestries.find(a => a.name === 'Human')!;
const OATH = 'imBsp1Tg7KMut4Lf';
const FAITH = '7sFhBYoz5GSBFNbY';
const OATH_KEY = 'aura:champion:oath-of-the-defender';
const FAITH_KEY = 'aura:champion:aura-of-faith';

const giver = (level: number, feats: Character['feats'], extra: Partial<Character> = {}): Character =>
    ({ ...createEmptyCharacter(), classId: champion.id, level, deityId: 'deity-abraxas', feats, ...extra }) as Character; // Abraxas: unholy
const holyGiver = (level: number, feats: Character['feats'], extra: Partial<Character> = {}): Character =>
    giver(level, feats, { deityId: 'deity-abadar', sanctification: 'holy', ...extra });
const ally = (level = 8): Character => recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level, ancestryId: human.id } as Character);
const accept = (c: Character, o: PublishedOffer): Character => recalculateCharacter(acceptAllyOffer(c, { ...o, fromUid: 'u-champ', fromName: 'Campione' } as ReceivedOffer));
const oathFeat = (trait?: string, level = 2): Character['feats'][number] => ({ featId: OATH, level, source: 'class', ...(trait ? { choiceMap: { oathOfTheDefender: trait } } : {}) }) as Character['feats'][number];

describe('B729 Giuramento del Difensore', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('voce di catalogo: nome italiano, distanze in metri, regole valide', () => {
        const e = getAllyBuffEntry(OATH_KEY)!;
        expect(e.nameIt).toBe('Giuramento del Difensore');
        expect(e.rangeIt).not.toMatch(/\b(ft|feet|piedi)\b/i);
        expect(resolveAllyBuff(e)).toBeDefined();
    });

    it('senza tratto giurato nessuna offerta; con il tratto l\'offerta porta tratto e livello', () => {
        expect(getAllyOffers(giver(7, [oathFeat()])).some(o => o.key === OATH_KEY)).toBe(false);
        const offer = getAllyOffers(giver(7, [oathFeat('undead')])).find(o => o.key === OATH_KEY)!;
        expect(offer).toMatchObject({ kind: 'aura', rank: 7, choices: { trait: 'undead' } });
        // la rete la accetta com'e'
        expect(validateOffer(offer)).toMatchObject({ key: OATH_KEY, rank: 7, choices: { trait: 'undead' } });
    });

    it('celestial non e\' ammesso se il Campione e\' holy, fiend se e\' unholy', () => {
        expect(getAllyOffers(holyGiver(7, [oathFeat('celestial')])).some(o => o.key === OATH_KEY)).toBe(false);
        expect(getAllyOffers(giver(7, [oathFeat('fiend')])).some(o => o.key === OATH_KEY)).toBe(false);
        expect(getAllyOffers(holyGiver(7, [oathFeat('fiend')])).some(o => o.key === OATH_KEY)).toBe(true);
    });

    it.each([[2, 2], [7, 3], [12, 4], [17, 5]])('livello %i del Campione: resistenza %i contro il tratto giurato (solo quel tratto, condizionata)', (level, value) => {
        const offer = getAllyOffers(giver(level, [oathFeat('undead')])).find(o => o.key === OATH_KEY)!;
        const got = accept(ally(), offer);
        const res = (got.resistances ?? []).filter(r => /undead/.test(r.type));
        expect(res.map(r => r.value), JSON.stringify(got.resistances)).toEqual([value]);
        expect(res[0].conditional).toBe(true);
        expect((got.resistances ?? []).some(r => /dragon|aberration|fiend|celestial/.test(r.type))).toBe(false);
    });

    it('il tratto del giorno cambia: l\'effetto accettato segue l\'offerta riconfermata', () => {
        const first = getAllyOffers(giver(7, [oathFeat('undead')])).find(o => o.key === OATH_KEY)!;
        const got = accept(ally(), first);
        const second = getAllyOffers(giver(7, [oathFeat('dragon')])).find(o => o.key === OATH_KEY)!;
        const next = recalculateCharacter(reconcileAllyEffects(got, { 'u-champ': [second] }, ['u-champ']));
        expect((next.resistances ?? []).map(r => r.type).join()).toMatch(/dragon/);
        expect((next.resistances ?? []).map(r => r.type).join()).not.toMatch(/undead/);
    });
});

describe('B730 Aura di Fede', () => {
    it('voce di catalogo: nome italiano e distanze in metri', () => {
        const e = getAllyBuffEntry(FAITH_KEY)!;
        expect(e.nameIt).toBe('Aura di Fede');
        expect(e.rangeIt).not.toMatch(/\b(ft|feet|piedi)\b/i);
        expect(resolveAllyBuff(e)).toBeDefined();
    });

    it('il Campione senza santificazione non offre nulla; holy o unholy porta il tratto nell\'offerta', () => {
        const feats = [{ featId: FAITH, level: 12, source: 'class' }] as Character['feats'];
        expect(getAllyOffers(giver(12, feats, { deityId: 'deity-abadar', sanctification: 'none' })).some(o => o.key === FAITH_KEY)).toBe(false);
        expect(getAllyOffers(holyGiver(12, feats)).find(o => o.key === FAITH_KEY)).toMatchObject({ choices: { trait: 'holy' } });
        expect(getAllyOffers(giver(12, feats)).find(o => o.key === FAITH_KEY)).toMatchObject({ choices: { trait: 'unholy' } });
    });

    it('l\'alleato che accetta ha il tratto sui suoi Colpi (non sull\'arma salvata) e lo perde se l\'offerta e\' ritirata', () => {
        const feats = [{ featId: FAITH, level: 12, source: 'class' }] as Character['feats'];
        const offer = getAllyOffers(holyGiver(12, feats)).find(o => o.key === FAITH_KEY)!;
        const base = ally(12);
        expect(getStrikeTraits(['sword'], base)).toEqual(['sword']);
        const got = accept(base, offer);
        expect(getAllyStrikeTraits(got)).toEqual(['holy']);
        expect(getStrikeTraits(['sword'], got)).toEqual(['sword', 'holy']);
        expect(getStrikeTraits(['sword', 'holy'], got)).toEqual(['sword', 'holy']);
        const unholy = accept(base, getAllyOffers(giver(12, feats)).find(o => o.key === FAITH_KEY)!);
        expect(getStrikeTraits(['sword'], unholy)).toEqual(['sword', 'unholy']);
        const withdrawn = reconcileAllyEffects(got, { 'u-champ': [] }, ['u-champ']);
        expect(getStrikeTraits(['sword'], withdrawn)).toEqual(['sword']);
    });

    it('la carta dell\'effetto ricevuto dice che i Colpi ottengono il tratto (EN e IT), non «nessun numero»', () => {
        const feats = [{ featId: FAITH, level: 12, source: 'class' }] as Character['feats'];
        const got = accept(ally(12), getAllyOffers(holyGiver(12, feats)).find(o => o.key === FAITH_KEY)!);
        const effect = findAllyEffect(got, 'u-champ', FAITH_KEY)!;
        expect(describeActiveEffect(got, effect, tEn, 'en')).toEqual(['Your Strikes gain the holy trait.']);
        expect(describeActiveEffect(got, effect, tIt, 'it')).toEqual(['I tuoi Colpi ottengono il tratto sacro.']);
    });
});

describe('B729 correttivi: spunta +5, tratti vietati, tratto pubblicato, riconferma', () => {
    const undeadOffer = (level = 7) => getAllyOffers(giver(level, [oathFeat('undead')])).find(o => o.key === OATH_KEY)!;

    // Con la spunta accesa vale la resistenza della reazione del Campione con il +5 (7 + livello, come nell'effetto Foundry), non 3 + 5: le resistenze contro lo stesso danno non si sommano
    it.each([[7, 3, 14], [12, 4, 19]])('la reazione del Campione e\' una spunta di chi riceve: livello %i, spenta %i, accesa %i (7 + livello); mai attiva da sola', (level, base, boosted) => {
        const got = accept(ally(), undeadOffer(level));
        expect((got.resistances ?? []).map(r => r.value)).toEqual([base]);
        const groups = collectSituationalEffects(got).groups;
        expect(groups.some(g => g.toggle === REACTION_TOGGLE && g.on === false)).toBe(true);
        const on = recalculateCharacter(setSituationToggle(got, REACTION_TOGGLE, true));
        expect((on.resistances ?? []).map(r => r.value)).toEqual([boosted]);
        const off = recalculateCharacter(setSituationToggle(on, REACTION_TOGGLE, false));
        expect((off.resistances ?? []).map(r => r.value)).toEqual([base]);
    });

    it('l\'etichetta della spunta dice «solo contro il danno che ha innescato la reazione» e di spegnerla dopo, in EN e IT', () => {
        expect(tEn(`situational.situation.${REACTION_TOGGLE}`)).toMatch(/Only against the damage that triggered.*\+5.*switch it off/);
        expect(tIt(`situational.situation.${REACTION_TOGGLE}`)).toMatch(/Solo contro il danno che ha innescato.*\+5.*spegnila dopo/);
    });

    it('la nota «solo sul danno piu\' alto» e\' sulla carta (noteKeys), EN e IT', () => {
        const got = accept(ally(), undeadOffer());
        const effect = findAllyEffect(got, 'u-champ', OATH_KEY)!;
        expect(describeActiveEffect(got, effect, tEn, 'en').join('\n')).toMatch(/highest amount/);
        expect(describeActiveEffect(got, effect, tIt, 'it').join('\n')).toMatch(/quantità più alta/);
    });

    it('la scelta giornaliera non offre i tratti vietati: celestial al Campione holy, fiend all\'unholy', () => {
        const optionsOf = (c: Character) => listFeatDailyPicks(c).find(p => p.flag === 'oathOfTheDefender')!.options;
        expect(optionsOf(holyGiver(7, [oathFeat()]))).toEqual(['aberration', 'dragon', 'fiend', 'undead']);
        expect(optionsOf(giver(7, [oathFeat()]))).toEqual(['aberration', 'celestial', 'dragon', 'undead']);
    });

    it('«Le mie offerte» mostra il tratto pubblicato dell\'aura', () => {
        const view = buildMyAllyOffersView(giver(7, [oathFeat('undead')]));
        expect(view.auras.find(a => a.entry.key === OATH_KEY)?.choices).toEqual({ trait: 'undead' });
        expect(tIt('allyOffer.trait.undead')).toBe('non morto');
        const faith = buildMyAllyOffersView(holyGiver(12, [{ featId: FAITH, level: 12, source: 'class' }] as Character['feats']));
        expect(faith.auras.find(a => a.entry.key === FAITH_KEY)?.choices).toEqual({ trait: 'holy' });
    });

    it('hook di riconciliazione: il tratto del giorno cambia nell\'offerta, l\'alleato riceve la resistenza contro il tratto nuovo', () => {
        const got = accept(ally(), undeadOffer());
        const dragon = getAllyOffers(giver(7, [oathFeat('dragon')])).find(o => o.key === OATH_KEY)!;
        const result = { offers: [{ ...dragon, fromUid: 'u-champ', fromName: 'Campione' }], unconfirmed: [], freshUids: ['u-champ'] };
        const next = recalculateCharacter(reconcileCharacterWithOffers(got, result));
        const types = (next.resistances ?? []).map(r => r.type).join();
        expect(types).toMatch(/dragon/);
        expect(types).not.toMatch(/undead/);
        // offerta invariata: stesso oggetto
        const same = { offers: [{ ...undeadOffer(), fromUid: 'u-champ', fromName: 'Campione' }], unconfirmed: [], freshUids: ['u-champ'] };
        expect(reconcileCharacterWithOffers(got, same)).toBe(got);
    });
});
