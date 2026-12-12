/**
 * Composizioni accese dalla libreria («+Bonus → Effetti»): durata del testo (1 round; con Composizione Persistente 3 o 4) e fine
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
import { getSpells } from '../data/pf2e-loader';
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

describe('Inno Coraggioso acceso dalla libreria', () => {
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

    it('combattimento finito: cade il proprio con un solo round, restano quelli piu\' lunghi e quelli ricevuti', () => {
        const own = activateLibraryEffect(lingeringBard(), effect(ANTHEM, 'own'));
        expect(applyCombatResetEffects(own).activeEffects).toEqual([]);
        expect(rounds(applyCombatResetEffects(setActiveEffectRounds(own, 'own', 3)))).toEqual([3]);
        const received = { ...bard(), activeEffects: [{ id: 'r', effectId: ANTHEM, roundsRemaining: 1, fromAlly: { uid: 'u', name: 'M', key: 'composition:courageous-anthem' } }] } as Character;
        expect(applyCombatResetEffects(received).activeEffects).toEqual(received.activeEffects);
    });
});

describe('le altre composizioni del Bardo accese su sé stesso', () => {
    const SONGS = [
        { name: 'Rallying Anthem', nameIt: 'Inno di Raccolta' },
        { name: 'Song of Strength', nameIt: 'Canto della Forza' },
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

    it.each(SONGS)('$name: con Composizione Persistente fino a 4, senza 1, chi non la conosce fino a 4', ({ name }) => {
        expect(max(light(knowing(lingeringBard(), name), name))).toBe(4);
        expect(max(light(knowing(bard(), name), name))).toBe(1);
        expect(max(light(fighter(), name))).toBe(4);
    });

    it('i numeri del testo: Inno di Raccolta +1 a CA e TS e resistenza fisica metà del rango, Canto della Forza +1 ad Atletica, Tempo Triplo +10 ft', () => {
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
        expect(addManualAllyOffer(bard(), { key: 'spell:bless' }).activeEffects ?? []).toEqual([]);
    });

    it('azzerata l\'iniziativa: carta e offerta di un round cadono insieme, di più restano insieme; dopo il ricarico è la stessa carta', () => {
        const one = applyCombatResetEffects(offer(bard()));
        expect([one.activeEffects, one.manualAllyOffers ?? []]).toEqual([[], []]);
        const three = migrateCharacter(JSON.parse(JSON.stringify(offer(lingeringBard(), KEY, 3))));
        expect(card(applyCombatResetEffects(three))?.roundsRemaining).toBe(3);
        expect(offerRounds(startTurn(three))).toEqual([2]);
        expect(card(startTurn(three))?.roundsRemaining).toBe(2);
    });
});

describe('Composizione Persistente: i round dell\'Inno', () => {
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
