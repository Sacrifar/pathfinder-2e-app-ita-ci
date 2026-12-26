/**
 * Composizioni accese dalla libreria («+Bonus → Effetti»): durata del testo (1 round; con Composizione Prolungata 3 o 4) e fine
 * all'inizio del proprio turno. Chi le accende prima del proprio turno (alleato di un bardo) le tiene per tutto il turno.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types/character';
import type { ActiveEffect, Character } from '../types/character';
import { classes } from '../data';
import { loadContentTranslations } from '../data/i18n';
import { effectNameIt, getEffectById, getEffectLibrary } from '../data/effectLibrary';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { getSuggestedEffects } from './effectSuggestions';
import { initialEffectRank } from './effectPickerRank';
import { recalculateCharacter } from './characterRecalculator';
import { createActiveEffect } from './effectInstances';
import { activateEffect } from './effectActivation';
import { getBuffBonus } from './conditionModifiers';
import { getCourageousAnthemModifiers } from './bardComposition';
import { activateLibraryEffect, compositionEffectRounds, maxActiveEffectRounds, removeLibraryEffect, setActiveEffectRounds } from './compositionDuration';
import { ALLY_BUFF_CATALOG } from '../data/allyBuffCatalog';
import { addManualAllyOffer, ownCardEffect, removeManualAllyOffer } from './allyOffers';
import { applyCombatResetEffects, applyTurnStartEffects, tickTurnEffects } from './turnEffects';

const ANTHEM = 'beReeFroAx24hj83';
const HEROICS = 'kZ39XWJA3RBDTnqG';
const HEROISM_NAME = 'Heroism';

beforeAll(async () => { await loadContentTranslations(); });

const bard = (feats: Character['feats'] = []): Character => {
    const stored = migrateCharacter(JSON.parse(readFileSync(join(process.cwd(), 'scripts', 'qa', 'fixtures', 'G-bardo-composizioni-L5.json'), 'utf8')));
    return recalculateCharacter({ ...stored, feats: [...stored.feats, ...feats] });
};
const lingeringBard = () => bard([{ featId: 'sVjATEo8eqkAosNp', level: 4, source: 'class' }]);
const fighter = (): Character => recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 5 } as Character);
const effect = (id: string, instance = 'e1'): ActiveEffect => createActiveEffect(getEffectById(id)!, instance);
const rounds = (c: Character) => (c.activeEffects ?? []).map(e => e.roundsRemaining);
const attack = (c: Character) => getBuffBonus(recalculateCharacter(c).buffs, 'attack');
const endTurn = (c: Character) => recalculateCharacter(tickTurnEffects(c));
const startTurn = (c: Character) => recalculateCharacter(applyTurnStartEffects(c));

describe('quali effetti di libreria hanno il contatore', () => {
    it('solo quelli di un incantesimo di composizione con durata in round', () => {
        const names = getEffectLibrary().filter(def => compositionEffectRounds(def) !== undefined).map(def => def.name).sort();
        expect(names).toEqual([
            'Courageous Anthem',
            'Inspire Heroics (Courage, +2)', 'Inspire Heroics (Courage, +3)',
            'Inspire Heroics (Defense, +2)', 'Inspire Heroics (Defense, +3)',
            'Inspire Heroics (Strength, +2)', 'Inspire Heroics (Strength, +3)',
            'Rallying Anthem', 'Song of Strength', 'Triple Time',
        ]);
        for (const name of names) expect(compositionEffectRounds(getEffectLibrary().find(d => d.name === name)!)).toBe(1);
    });
});

describe('Inno di Coraggio acceso dalla libreria', () => {
    it('Bardo nel proprio turno: 1 round, resta durante i turni nemici e finisce al proprio inizio turno', () => {
        const on = recalculateCharacter(activateLibraryEffect(bard(), effect(ANTHEM)));
        expect(rounds(on)).toEqual([1]);
        const afterMyTurn = endTurn(on);
        expect(attack(afterMyTurn)).toBe(1);
        const next = startTurn(afterMyTurn);
        expect(next.activeEffects).toEqual([]);
        expect(attack(next)).toBe(0);
    });

    it('chi non lancia lo accende prima del proprio turno: vale per tutto il turno, poi finisce', () => {
        const on = recalculateCharacter(activateLibraryEffect(fighter(), effect(ANTHEM)));
        const myTurn = startTurn(on);
        expect(attack(myTurn)).toBe(1);
        const afterMyTurn = endTurn(myTurn);
        expect(attack(afterMyTurn)).toBe(1);
        expect(startTurn(afterMyTurn).activeEffects).toEqual([]);
    });

    it('rilanciato mentre e\' acceso: una sola carta col contatore rinnovato', () => {
        const once = endTurn(activateLibraryEffect(bard(), effect(ANTHEM, 'a')));
        const again = activateLibraryEffect(once, effect(ANTHEM, 'b'));
        expect(again.activeEffects).toEqual([{ id: 'b', effectId: ANTHEM, roundsRemaining: 1 }]);
    });

    it('la spunta del Bardo sui Colpi: nulla in piu\' con l\'effetto acceso, torna quando scade', () => {
        const onAttack = (c: Character) => getCourageousAnthemModifiers(c).filter(m => m.selectors.includes('attack'));
        const on = recalculateCharacter(activateLibraryEffect(bard(), effect(ANTHEM)));
        expect(onAttack(on)).toEqual([]);
        expect(onAttack(startTurn(endTurn(on)))).toHaveLength(1);
    });

    it('il contatore resta dopo salvataggio e ricarica', () => {
        const stored = endTurn(activateLibraryEffect(bard(), effect(ANTHEM)));
        const loaded = migrateCharacter(JSON.parse(JSON.stringify(stored)));
        expect(loaded.activeEffects).toEqual(stored.activeEffects);
        expect(startTurn(loaded).activeEffects).toEqual([]);
    });

    it('gli altri effetti di libreria si possono accendere due volte, ognuno col suo contatore (Eroismo: 10 minuti)', () => {
        const heroism = getEffectLibrary().find(d => d.name === HEROISM_NAME)!;
        const twice = activateLibraryEffect(activateLibraryEffect(bard(), createActiveEffect(heroism, 'a')), createActiveEffect(heroism, 'b'));
        expect(rounds(twice)).toEqual([100, 100]);
    });

    it('dato dal GM o accettato da un\'offerta: il contatore non lo mette `activateEffect`', () => {
        expect(rounds(activateEffect(bard(), effect(ANTHEM)))).toEqual([undefined]);
    });

    it('combattimento finito: cade il proprio, anche prolungato (meno di 1 minuto); restano quelli ricevuti', () => {
        const own = activateLibraryEffect(lingeringBard(), effect(ANTHEM, 'own'));
        expect(applyCombatResetEffects(own).activeEffects).toEqual([]);
        const prolonged = setActiveEffectRounds(own, 'own', 3);
        expect(rounds(applyCombatResetEffects(prolonged))).toEqual([3]);
        expect(applyCombatResetEffects(tickTurnEffects(prolonged)).activeEffects).toEqual([]);
        const received = { ...bard(), activeEffects: [{ id: 'r', effectId: ANTHEM, roundsRemaining: 1, fromAlly: { uid: 'u', name: 'M', key: 'composition:courageous-anthem' } }] } as Character;
        expect(applyCombatResetEffects(received).activeEffects).toEqual(received.activeEffects);
    });
});

describe('le altre composizioni del Bardo accese su sé stesso', () => {
    const SONGS = [
        { name: 'Rallying Anthem', nameIt: 'Inno di Raduno' },
        { name: 'Song of Strength', nameIt: 'Canto di Forza' },
        { name: 'Triple Time', nameIt: 'Tempo Triplo' },
    ];
    const def = (name: string) => getEffectLibrary().find(d => d.name === name)!;
    const knowing = (c: Character, name: string): Character => recalculateCharacter({
        ...c, spellcasting: { ...c.spellcasting!, focusSpells: [...(c.spellcasting?.focusSpells ?? []), getSpells().find(s => s.name === name)!.id] },
    });
    const light = (c: Character, name: string) => recalculateCharacter(activateLibraryEffect(c, createActiveEffect(def(name), 'e1', { rank: initialEffectRank(def(name), c) })));
    const max = (c: Character) => maxActiveEffectRounds(c, c.activeEffects![0]);

    it.each(SONGS)('$name: sta in libreria col nome italiano, è suggerito a chi lo conosce, 1 round col contatore', ({ name, nameIt }) => {
        expect(def(name)).toBeDefined();
        expect(effectNameIt(def(name))).toBe(nameIt);
        expect(getSuggestedEffects(knowing(bard(), name)).map(s => s.def.name)).toContain(name);
        const on = light(knowing(bard(), name), name);
        expect(rounds(on)).toEqual([1]);
        expect(startTurn(endTurn(on)).activeEffects).toEqual([]);
    });

    it.each(SONGS)('$name: con Composizione Prolungata fino a 4, senza 1, chi non la conosce fino a 4', ({ name }) => {
        expect(max(light(knowing(lingeringBard(), name), name))).toBe(4);
        expect(max(light(knowing(bard(), name), name))).toBe(1);
        expect(max(light(fighter(), name))).toBe(4);
    });

    it('i numeri del testo: Inno di Raduno +1 a CA e TS e resistenza fisica metà del rango, Canto di Forza +1 ad Atletica, Tempo Triplo +10 ft', () => {
        const base = bard();
        const rallying = light(knowing(base, 'Rallying Anthem'), 'Rallying Anthem');
        expect(rallying.activeEffects![0].rank).toBe(3);
        expect(getBuffBonus(rallying.buffs, 'ac')).toBe(1);
        expect(getBuffBonus(rallying.buffs, 'will')).toBe(1);
        expect(rallying.resistances.filter(r => r.type === 'physical').map(r => r.value)).toEqual([1]);
        expect(getBuffBonus(light(knowing(base, 'Song of Strength'), 'Song of Strength').buffs, 'skill-athletics')).toBe(1);
        expect(light(knowing(base, 'Triple Time'), 'Triple Time').speed.land).toBe(base.speed.land + 10);
    });
});

// Player Core: «You can have only one composition active at a time»; castarne una chiude subito la precedente.
describe('una sola composizione per volta', () => {
    const HARMONIZE = getFeats().find(f => f.name === 'Harmonize')!;
    const SYMPHONY = getFeats().find(f => f.name === 'Symphony of the Muse')!;
    const def = (name: string) => getEffectLibrary().find(d => d.name === name)!;
    const spellId = (name: string) => getSpells().find(s => s.name === name)!.id;
    const knowing = (c: Character, ...names: string[]): Character => recalculateCharacter({
        ...c, spellcasting: { ...c.spellcasting!, focusSpells: [...(c.spellcasting?.focusSpells ?? []), ...names.map(spellId)] },
    });
    const singer = (feats: Character['feats'] = [], level = 5) => knowing({ ...bard(feats), level } as Character, 'Rallying Anthem', 'Song of Strength');
    const light = (c: Character, name: string, instance: string) => recalculateCharacter(
        activateLibraryEffect(c, createActiveEffect(def(name), instance, { rank: initialEffectRank(def(name), c) })));
    const names = (c: Character) => (c.activeEffects ?? []).map(e => getEffectById(e.effectId)!.name).sort();
    const offers = (c: Character) => (c.manualAllyOffers ?? []).map(o => o.key).sort();
    const offer = (c: Character, key: string) => recalculateCharacter(addManualAllyOffer(c, { key }));

    it('accendere una composizione nuova spegne la vecchia, e il suo bonus', () => {
        const next = light(light(singer(), 'Courageous Anthem', 'a'), 'Rallying Anthem', 'b');
        expect(names(next)).toEqual(['Rallying Anthem']);
        expect(attack(next)).toBe(0);
    });

    it('la composizione offerta agli alleati si ritira quando se ne accende un\'altra', () => {
        const next = light(offer(singer(), 'composition:courageous-anthem'), 'Song of Strength', 'b');
        expect(names(next)).toEqual(['Song of Strength']);
        expect(offers(next)).toEqual([]);
    });

    it('offrire una composizione spegne quella accesa a mano', () => {
        const next = offer(light(singer(), 'Song of Strength', 'a'), 'composition:courageous-anthem');
        expect(names(next)).toEqual(['Courageous Anthem']);
        expect(offers(next)).toEqual(['composition:courageous-anthem']);
    });

    it('gli Eroismi Ispirati sono la stessa composizione: carta e offerta dell\'inno restano', () => {
        const next = light(offer(singer(), 'composition:courageous-anthem'), 'Inspire Heroics (Courage, +2)', 'b');
        expect(offers(next)).toEqual(['composition:courageous-anthem']);
        expect(names(next)).toEqual(['Courageous Anthem', 'Inspire Heroics (Courage, +2)']);
    });

    it('Armonizzare (slug o _id) le lascia stare: la scheda non sa quale è armonizzata', () => {
        for (const featId of [HARMONIZE.id, HARMONIZE.rawId!]) {
            const bardWith = singer([{ featId, level: 6, source: 'class' }], 6);
            expect(names(light(light(bardWith, 'Courageous Anthem', 'a'), 'Rallying Anthem', 'b'))).toEqual(['Courageous Anthem', 'Rallying Anthem']);
            const offered = offer(offer(bardWith, 'composition:courageous-anthem'), 'composition:rallying-anthem');
            expect(offers(offered)).toEqual(['composition:courageous-anthem', 'composition:rallying-anthem']);
            expect(names(offered)).toEqual(['Courageous Anthem', 'Rallying Anthem']);
        }
    });

    it('sotto il livello di Armonizzare il talento non conta; Sinfonia della Musa al 20 toglie il limite', () => {
        const below = singer([{ featId: HARMONIZE.id, level: 6, source: 'class' }]);
        expect(names(light(light(below, 'Courageous Anthem', 'a'), 'Rallying Anthem', 'b'))).toEqual(['Rallying Anthem']);
        const muse = singer([{ featId: SYMPHONY.rawId!, level: 20, source: 'class' }], 20);
        expect(names(light(light(muse, 'Courageous Anthem', 'a'), 'Rallying Anthem', 'b'))).toEqual(['Courageous Anthem', 'Rallying Anthem']);
    });

    it('le composizioni di altri (chi non le conosce, o ricevute) non si spengono a vicenda', () => {
        const ally = light(light(fighter(), 'Courageous Anthem', 'a'), 'Rallying Anthem', 'b');
        expect(names(ally)).toEqual(['Courageous Anthem', 'Rallying Anthem']);
        // Il bardo che non conosce Triplo Tempo lo ha ricevuto da un altro: il proprio inno resta
        expect(names(light(light(singer(), 'Courageous Anthem', 'a'), 'Triple Time', 'b'))).toEqual(['Courageous Anthem', 'Triple Time']);
        const received = { id: 'ally:u:composition:courageous-anthem', effectId: ANTHEM, roundsRemaining: 2, fromAlly: { uid: 'u', name: 'M', key: 'composition:courageous-anthem' } };
        expect(names(light({ ...singer(), activeEffects: [received] }, 'Rallying Anthem', 'b'))).toEqual(['Courageous Anthem', 'Rallying Anthem']);
    });
});

// Le altre voci il cui testo comprende chi le usa («You and your allies…», «The spell targets you and all willing allies»)
describe('offerte non di composizione che comprendono chi le usa: carta propria', () => {
    const card = (c: Character, key: string) => (c.activeEffects ?? []).find(e => e.id === `offer:${key}`);
    const offer = (c: Character, key: string, extra: { choices?: Record<string, string> } = {}) => recalculateCharacter(addManualAllyOffer(c, { key, ...extra }));
    const ac = (c: Character) => getBuffBonus(c.buffs, 'ac');
    const necromancer = (): Character => ({ ...fighter(), level: 18, feats: [{ featId: 'uBBQtYDIsVxnUJsZ', level: 18, source: 'class' }] } as Character);

    it('sono quelle il cui testo dice «tu e i tuoi alleati»: non le aure, né le posture del Cineticista (le accende chi le ha)', () => {
        expect(ALLY_BUFF_CATALOG.filter(e => e.includesSelf).map(e => e.key).sort()).toEqual([
            'ability:cavalier:cavaliers-banner', 'ability:commander:mountaineering-training', 'ability:commander:naval-training', 'ability:commander:shadows-in-the-moonlight', 'ability:necromancer:ectoplasmic-aura',
            'spell:benediction', 'spell:bless', 'spell:blessing-of-defiance',
        ]);
    });

    it('Benedizione: offrendolo la carta si accende con i 10 round dell\'offerta, +1 al tiro per colpire; ritirare spegne', () => {
        const on = offer(bard(), 'spell:bless');
        expect(card(on, 'spell:bless')).toMatchObject({ effectId: 'Gqy7K6FnbLtwGpud', roundsRemaining: 10 });
        expect(attack(on)).toBe(1);
        expect(startTurn(endTurn(on)).activeEffects![0].roundsRemaining).toBe(9);
        expect(startTurn(endTurn(on)).manualAllyOffers![0].rounds).toBe(9);
        expect(removeManualAllyOffer(on, 'spell:bless').activeEffects).toEqual([]);
        expect(removeLibraryEffect(on, 'offer:spell:bless').manualAllyOffers).toBeUndefined();
    });

    it('una carta sola: accesa a mano e poi offerta, o riaccesa dalla libreria con l\'offerta attiva', () => {
        const hand = light(bard());
        expect(offer(hand, 'spell:bless').activeEffects?.map(e => e.id)).toEqual(['offer:spell:bless']);
        const relit = activateLibraryEffect(startTurn(offer(bard(), 'spell:bless')), effect('Gqy7K6FnbLtwGpud', 'again'));
        expect(relit.activeEffects?.map(e => [e.id, e.roundsRemaining])).toEqual([['offer:spell:bless', 10]]);
        expect(relit.manualAllyOffers?.map(o => o.rounds)).toEqual([10]);
        function light(c: Character) { return activateLibraryEffect(c, effect('Gqy7K6FnbLtwGpud', 'hand')); }
    });

    it('non chiude la composizione accesa', () => {
        const on = offer(offer(bard(), 'composition:courageous-anthem'), 'spell:bless');
        expect(on.activeEffects?.map(e => e.id)).toEqual(['offer:composition:courageous-anthem', 'offer:spell:bless']);
    });

    it('Benedizione Protettiva (voce a regole): +1 di stato alla CA; i − e + della carta arrivano a 10 e muovono l\'offerta', () => {
        const base = bard();
        const on = offer(base, 'spell:benediction');
        expect(ac(on) - ac(base)).toBe(1);
        expect(maxActiveEffectRounds(on, card(on, 'spell:benediction')!)).toBe(10);
        const four = setActiveEffectRounds(on, 'offer:spell:benediction', 4);
        expect([card(four, 'spell:benediction')?.roundsRemaining, four.manualAllyOffers![0].rounds]).toEqual([4, 4]);
    });

    it('Aura Ectoplasmatica: +1 di circostanza alla CA per 100 round', () => {
        const base = recalculateCharacter(necromancer());
        const on = offer(base, 'ability:necromancer:ectoplasmic-aura');
        expect(card(on, 'ability:necromancer:ectoplasmic-aura')?.roundsRemaining).toBe(100);
        expect(ac(on) - ac(base)).toBe(1);
        expect(maxActiveEffectRounds(on, card(on, 'ability:necromancer:ectoplasmic-aura')!)).toBe(100);
    });

    it('Benedizione della Sfida: la carta porta il tiro salvezza scelto (+4) e le 3 azioni', () => {
        const base = bard();
        const on = offer(base, 'spell:blessing-of-defiance', { choices: { blessingOfDefianceSave: 'will' } });
        expect(card(on, 'spell:blessing-of-defiance')?.choices).toMatchObject({ blessingOfDefianceSave: 'will', blessingOfDefianceActions: 'three' });
        expect(getBuffBonus(on.buffs, 'will') - getBuffBonus(base.buffs, 'will')).toBe(4);
    });

    it('Stendardo del Cavaliere: carta senza contatore, che si ritira con l\'offerta', () => {
        const on = offer(bard(), 'ability:cavalier:cavaliers-banner');
        expect(card(on, 'ability:cavalier:cavaliers-banner')).toBeDefined();
        expect(card(on, 'ability:cavalier:cavaliers-banner')?.roundsRemaining).toBeUndefined();
        expect(removeManualAllyOffer(on, 'ability:cavalier:cavaliers-banner').activeEffects).toEqual([]);
    });
});

describe('composizione offerta agli alleati e carta propria: una cosa sola', () => {
    const KEY = 'composition:courageous-anthem';
    const CARD = `offer:${KEY}`;
    const card = (c: Character) => (c.activeEffects ?? []).find(e => e.id === CARD);
    const offer = (c: Character, key = KEY, rounds?: number) => recalculateCharacter(addManualAllyOffer(c, { key, ...(rounds ? { rounds } : {}) }));
    const offerRounds = (c: Character) => (c.manualAllyOffers ?? []).map(o => o.rounds);

    it('le composizioni offribili sono tutte «tu e i tuoi alleati»: ognuna ha la carta propria', () => {
        const compositions = ALLY_BUFF_CATALOG.filter(e => e.category === 'composition');
        expect(compositions.map(e => e.key)).toEqual([KEY, 'composition:rallying-anthem', 'composition:song-of-strength', 'composition:triple-time']);
        for (const e of compositions) expect([e.key, ownCardEffect(e)?.name]).toEqual([e.key, e.name]);
    });

    it('offrire accende la carta propria con gli stessi round; il bonus vale sulla scheda e cadono insieme all\'inizio del turno', () => {
        const on = offer(bard());
        expect(card(on)).toMatchObject({ effectId: ANTHEM, roundsRemaining: 1 });
        expect(attack(on)).toBe(1);
        const next = startTurn(endTurn(on));
        expect(next.activeEffects ?? []).toEqual([]);
        expect(next.manualAllyOffers ?? []).toEqual([]);
        expect(attack(next)).toBe(0);
    });

    it('offerta fuori dal proprio turno: carta e offerta cadono allo stesso inizio turno', () => {
        const next = startTurn(offer(lingeringBard(), KEY, 3));
        expect(offerRounds(next)).toEqual([2]);
        expect(card(next)?.roundsRemaining).toBe(2);
    });

    it('ritirare l\'offerta spegne la carta, togliere la carta ritira l\'offerta', () => {
        const on = offer(bard());
        expect(removeManualAllyOffer(on, KEY).activeEffects).toEqual([]);
        const removed = removeLibraryEffect(on, CARD);
        expect(removed.activeEffects).toEqual([]);
        expect(removed.manualAllyOffers).toBeUndefined();
    });

    it('i − e + della carta muovono anche l\'offerta', () => {
        const three = setActiveEffectRounds(offer(lingeringBard()), CARD, 3);
        expect(card(three)?.roundsRemaining).toBe(3);
        expect(offerRounds(three)).toEqual([3]);
    });

    it('una composizione nuova offerta chiude la carta di quella offerta prima, e il grado è quello dell\'offerta', () => {
        const c = bard();
        const both = recalculateCharacter({ ...c, spellcasting: { ...c.spellcasting!, focusSpells: [...(c.spellcasting?.focusSpells ?? []), getSpells().find(s => s.name === 'Rallying Anthem')!.id] } });
        const next = offer(offer(both), 'composition:rallying-anthem');
        expect(next.activeEffects?.map(e => e.id)).toEqual(['offer:composition:rallying-anthem']);
        expect(next.activeEffects![0].rank).toBe(next.manualAllyOffers![0].rank);
        expect(next.activeEffects![0].rank).toBe(3);
    });

    it('accesa a mano e poi offerta: una carta sola; riaccesa dalla libreria con l\'offerta attiva rinnova tutte e due', () => {
        const offered = offer(activateLibraryEffect(bard(), effect(ANTHEM, 'hand')));
        expect(offered.activeEffects?.map(e => e.id)).toEqual([CARD]);
        const relit = activateLibraryEffect(startTurn(offer(lingeringBard(), KEY, 3)), effect(ANTHEM, 'again'));
        expect(relit.activeEffects?.map(e => [e.id, e.roundsRemaining])).toEqual([[CARD, 1]]);
        expect(offerRounds(relit)).toEqual([1]);
    });

    it('l\'Inno di un altro bardo (ricevuto) resta quando si offre il proprio, e gli incantesimi non composizione non accendono carte', () => {
        const received = { id: 'ally:u:composition:courageous-anthem', effectId: ANTHEM, roundsRemaining: 2, fromAlly: { uid: 'u', name: 'M', key: KEY } };
        expect(offer({ ...bard(), activeEffects: [received] }).activeEffects?.map(e => e.id)).toEqual([received.id, CARD]);
        expect(addManualAllyOffer(bard(), { key: 'spell:resist-energy' }).activeEffects ?? []).toEqual([]);
        expect(addManualAllyOffer(bard(), { key: 'spell:protection' }).activeEffects ?? []).toEqual([]);
    });

    it('azzerata l\'iniziativa: carta e offerta cadono insieme, anche prolungate; dopo il ricarico è la stessa carta', () => {
        const one = applyCombatResetEffects(offer(bard()));
        expect([one.activeEffects, one.manualAllyOffers ?? []]).toEqual([[], []]);
        const three = migrateCharacter(JSON.parse(JSON.stringify(offer(lingeringBard(), KEY, 3))));
        // Senza un tuo turno restano tutte e due; vista una fine turno, cadono insieme
        expect(card(applyCombatResetEffects(three))?.roundsRemaining).toBe(3);
        const cleared = applyCombatResetEffects(tickTurnEffects(three));
        expect([cleared.activeEffects, cleared.manualAllyOffers ?? []]).toEqual([[], []]);
        expect(offerRounds(startTurn(three))).toEqual([2]);
        expect(card(startTurn(three))?.roundsRemaining).toBe(2);
    });
});

describe('Composizione Prolungata: i round dell\'Inno', () => {
    const on = (c: Character, id = ANTHEM) => activateLibraryEffect(c, effect(id));
    const max = (c: Character) => maxActiveEffectRounds(c, c.activeEffects![0]);

    it('chi lo conosce arriva a 4 solo col talento; chi non lo conosce (lo riceve da un bardo) puo\' arrivare a 4', () => {
        expect(max(on(lingeringBard()))).toBe(4);
        expect(max(on(bard()))).toBe(1);
        expect(max(on(fighter()))).toBe(4);
    });

    it('la fixture della ricetta QA (Bardo col talento) arriva a 4', () => {
        const stored = migrateCharacter(JSON.parse(readFileSync(join(process.cwd(), 'scripts', 'qa', 'fixtures', 'Q12-bardo-composizioni-L20.json'), 'utf8')));
        expect(max(on(recalculateCharacter(stored)))).toBe(4);
    });

    it('Gesta Eroiche non si prolunga (Fortissimo e Persistente chiedono entrambi l\'azione successiva)', () => {
        expect(max(on(lingeringBard(), HEROICS))).toBe(1);
    });

    it('i round scelti restano tra 1 e il massimo e calano uno a ogni proprio inizio turno', () => {
        const base = on(lingeringBard());
        expect(rounds(setActiveEffectRounds(base, 'e1', 9))).toEqual([4]);
        expect(rounds(setActiveEffectRounds(base, 'e1', 0))).toEqual([1]);
        let c = endTurn(setActiveEffectRounds(base, 'e1', 3));
        c = startTurn(c);
        expect(rounds(c)).toEqual([2]);
        c = startTurn(endTurn(c));
        expect(rounds(c)).toEqual([1]);
        expect(startTurn(endTurn(c)).activeEffects).toEqual([]);
    });

    it('un effetto senza contatore o ricevuto non ha round da scegliere', () => {
        const plain = activateEffect(bard(), effect(ANTHEM));
        expect(maxActiveEffectRounds(plain, plain.activeEffects![0])).toBeUndefined();
        expect(setActiveEffectRounds(plain, 'e1', 3)).toBe(plain);
    });
});
