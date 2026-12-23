/**
 * Fixture QA per le ricette dell'ondata 3, area S1 (mazzo dei critici, mazzo del tavolo, creature in sessione). Numeri `no` da 400 a 449.
 * Ricette: docs/report/ricette-qa-ondata3.md (gruppi A ed E). Il mazzo dei critici e' un'opzione della scheda (`variantRules.criticalDeck`): le fixture la
 * lasciano SPENTA (la ricetta la accende dal menu, come fa un giocatore) salvo O3S1-mago-carta-lunga, dove serve solo un mazzo quasi vuoto.
 */
import { expect } from 'vitest';
import type { Character, EquippedItem } from '../../types/character';
import type { WeaponRollData } from '../../types/dice';
import type { QaSpec } from './qaFixtureBuilder';
import { getWeapons } from '../../data/pf2e-loader';
import { strikeDamageType } from '../../data/damageTypes';
import { getEquippedStrikeItems } from '../strikeData';
import { buildWeaponStrikeViews } from '../weaponStrikeView';
import { incrementOf, resolveWeaponStrike } from '../thrownStrike';
import { degreeFromRoll, resolveDegree } from '../degreeOfSuccess';
import { DECK_SIZE, cardRolls, deckWeaponKind, drawCard, getDeckCard, impulseColumns, remainingCards, spellColumns, weaponColumns } from '../criticalDeck';
import { getBlastDamageTypes, hasKineticistBlastFeat } from '../kineticistBlast';
import { getRageBlasts } from '../barbarianRageBlasts';
import { getFistWeapon } from '../fistStrike';
import { getStrikeAttackBonus } from '../strikeData';
import { getSpellcastingStats } from '../spellStats';
import { getImpulseElements } from '../kineticistDedicationElements';
import { startRaging } from '../barbarianRage';
import { getBattleFormFamilyOptions, getBattleFormRankOptions, getBattleFormStrikeName, hasBattleFormTab } from '../battleFormTab';
import { computeBattleFormView } from '../battleFormView';
import { SPELL_TRADITION_FLAG } from '../../data/battleForms';
import { getAllyOffers } from '../allyOffers';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

type Italian = { hit: Record<string, string[][]>; fumble: Record<string, string[][]> };

/** La riga del mazzo e il bonus per colpire di un Colpo della scheda, come li costruisce il pannello Armi e li legge la finestra dei dadi (incremento: 0 = mischia, 1-6 = lanciata) */
export function strikeDeckView(c: Character, weaponName: string, increment?: number): { attackBonus: number; columns: ReturnType<typeof weaponColumns> } {
    const weapons = getWeapons();
    const entry = getEquippedStrikeItems(c, weapons).find(e => e.name === weaponName);
    expect(entry, `Colpo «${weaponName}» impugnato`).toBeDefined();
    const base = weapons.find(w => w.id === entry!.id)!;
    const built = buildWeaponStrikeViews(c, base, entry as unknown as EquippedItem, entry!.isTwoHanded, () => '');
    const data = {
        damageType: strikeDamageType(undefined, built.weapon.damageType), ...built.view, range: built.range,
        ...(built.thrown ? { thrown: built.thrown } : {}), ...deckWeaponKind(built.weapon),
    } as unknown as WeaponRollData;
    const strike = resolveWeaponStrike(data, incrementOf(data, increment));
    return { attackBonus: strike.attackBonus, columns: weaponColumns({ damageType: strike.damageType, bomb: strike.bomb, unarmed: strike.unarmed, isRanged: strike.isRanged }) };
}

const italianDecks = (): Italian => JSON.parse(readFileSync(join(process.cwd(), 'src', 'data', 'i18n', 'criticaldeck.it.json'), 'utf8')) as Italian;

/** Mazzo con tutte le carte uscite tranne `left` */
const deckExcept = (left: number) => Array.from({ length: DECK_SIZE }, (_, i) => i + 1).filter(n => n !== left);

const FIGHTER_ARMS: QaSpec = {
    file: 'O3S1-guerriero-armi-L8', no: 400, name: 'QA3 Guerriero armi L8', cls: 'Fighter', level: 8, classKey: 'str', boosts: ['str', 'dex', 'con', 'wis'],
    note: 'O3S1 MC1/MC2/MC3/MC5 e MT: Spada lunga (tagliente) e Mazza (contundente) impugnate, senza rune; mazzo dei critici spento; mazzi pieni',
    items: [{ name: 'Longsword', kind: 'weapon', hands: 1 }, { name: 'Mace', kind: 'weapon', hands: 1 }],
    check: c => {
        expect(c.variantRules?.criticalDeck, 'opzione spenta di partenza').toBeFalsy();
        expect(remainingCards(c.criticalDeck, 'hit')).toBe(DECK_SIZE);
        expect(remainingCards(c.criticalDeck, 'fumble')).toBe(DECK_SIZE);
        const sword = strikeDeckView(c, 'Longsword');
        expect(sword.columns).toEqual({ hit: 'slashing', fumble: 'melee' });
        expect(strikeDeckView(c, 'Mace').columns).toEqual({ hit: 'bludgeoning', fumble: 'melee' });
        // il Pugno (sempre presente): contundente, e il fallimento e' «senz'armi»
        const fist = getFistWeapon(c);
        expect(getStrikeAttackBonus(c, fist), 'Pugno: stesso bonus, senza rune').toBe(16);
        expect(weaponColumns({ damageType: fist.damageType, ...deckWeaponKind(fist) })).toEqual({ hit: 'bludgeoning', fumble: 'unarmed' });
        // CA da digitare: con un bonus di almeno 10 un tiro su CA 1 e' un successo critico per ogni d20 salvo l'1 (che lo abbassa di un grado)...
        const b = sword.attackBonus;
        expect(b, 'bonus per colpire della Spada lunga (8° livello: 8 + esperto 4 + For +4)').toBe(16);
        expect(strikeDeckView(c, 'Mace').attackBonus, 'Mazza: stesso bonus, senza rune').toBe(16);
        expect(degreeFromRoll(2 + b, 1, 2), 'd20 = 2 contro CA 1: successo critico').toBe(3);
        expect(degreeFromRoll(1 + b, 1, 1), 'd20 = 1 contro CA 1: un grado in meno, successo').toBe(2);
        // ...e su CA = bonus + 30 e' un fallimento critico per ogni d20 salvo il 20 (che lo alza di un grado)
        expect(degreeFromRoll(19 + b, b + 30, 19), 'd20 = 19 contro CA bonus+30: fallimento critico').toBe(0);
        expect(degreeFromRoll(20 + b, b + 30, 20), 'd20 = 20 contro CA bonus+30: fallimento').toBe(1);
    },
};

const WIZARD_BOMB_SPELL: QaSpec = {
    file: 'O3S1-mago-bomba-incantesimo-L3', no: 401, name: 'QA3 Mago bomba e incantesimo L3', cls: 'Wizard', level: 3, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'],
    note: 'O3S1 MC3: Pugnale (perforante, lanciabile) e Fuoco dell\'Alchimista (Inferiore) (bomba) impugnati, Raggio di Gelo (Ray of Frost legacy, incantesimo con tiro per colpire); mazzo spento, mazzi pieni',
    items: [{ name: 'Dagger', kind: 'weapon', hands: 1 }, { name: "Alchemist's Fire (Lesser)", kind: 'weapon', hands: 1 }],
    spells: { known: ['Ray of Frost'] },
    check: c => {
        expect(c.variantRules?.criticalDeck, 'opzione spenta di partenza').toBeFalsy();
        expect(remainingCards(c.criticalDeck, 'hit')).toBe(DECK_SIZE);
        // pugnale: perforante; in mischia il fallimento e' «mischia», lanciato (incremento 1-6) «a distanza»
        expect(strikeDeckView(c, 'Dagger', 0).columns).toEqual({ hit: 'piercing', fumble: 'melee' });
        for (const increment of [1, 6]) expect(strikeDeckView(c, 'Dagger', increment).columns, `incremento ${increment}`).toEqual({ hit: 'piercing', fumble: 'ranged' });
        // bomba: «bomba o incantesimo» sul colpo, «a distanza» sul fallimento
        expect(strikeDeckView(c, "Alchemist's Fire (Lesser)").columns).toEqual({ hit: 'bombSpell', fumble: 'ranged' });
        // incantesimo con tiro per colpire
        expect(spellColumns()).toEqual({ hit: 'bombSpell', fumble: 'spell' });
        // il tasto «Attacco incantesimo (+N)» della finestra (stesso `spellAttack` del pannello Incantesimi: SpellsPanel.tsx:376)
        expect(getSpellcastingStats(c).spellAttack).toBe(9);
        expect(c.spellcasting?.knownSpells?.length, 'Raggio di Gelo (Ray of Frost) tra gli incantesimi noti').toBeGreaterThan(0);
    },
};

/** Come il Mago sopra, ma con i due mazzi quasi finiti (resta la carta 48 dei colpi e la 53 dei fallimenti) e l'opzione accesa: le due carte lunghe per MC6 */
const WIZARD_LONG_CARDS: QaSpec = {
    ...WIZARD_BOMB_SPELL,
    file: 'O3S1-mago-carta-lunga-L3', no: 402, name: 'QA3 Mago carte lunghe L3',
    note: 'O3S1 MC6: come il Mago bomba/incantesimo, opzione Mazzo dei critici ACCESA e mazzi con una sola carta rimasta (colpi: 48 «Ondata Selvaggia», fallimenti: 53 «Calcio al Volo»)',
    patch: c => ({ variantRules: { ...c.variantRules, criticalDeck: true }, criticalDeck: { hit: deckExcept(48), fumble: deckExcept(53) } }),
    check: c => {
        expect(c.variantRules?.criticalDeck, 'opzione accesa di partenza').toBe(true);
        expect(remainingCards(c.criticalDeck, 'hit')).toBe(1);
        expect(remainingCards(c.criticalDeck, 'fumble')).toBe(1);
        // qualunque sia il numero casuale, l'unica carta rimasta e' quella: la pesca non si rimescola (non e' ancora finito)
        for (const rng of [() => 0, () => 0.5, () => 0.999]) {
            const hit = drawCard(c.criticalDeck, 'hit', rng, 'bombSpell');
            const fumble = drawCard(c.criticalDeck, 'fumble', rng, 'melee');
            expect([hit.number, hit.reshuffled, fumble.number, fumble.reshuffled]).toEqual([48, false, 53, false]);
        }
        // titoli inglesi (dati) e italiani (traduzione) delle due righe lunghe
        const hit48 = getDeckCard('hit', 48)!.find(r => r.column === 'bombSpell')!;
        const fumble53 = getDeckCard('fumble', 53)!.find(r => r.column === 'melee')!;
        expect([hit48.title, fumble53.title]).toEqual(['Wild Surge', 'Punt']);
        const it = italianDecks();
        const hitIt = it.hit['48'][3];
        const fumbleIt = it.fumble['53'][0];
        expect([hitIt[0], fumbleIt[0]]).toEqual(['Ondata Selvaggia', 'Calcio al Volo']);
        // i pulsanti «Tira…» che la carta offre (CriticalDeckSection.rollButton): Ondata Selvaggia 1d4; Calcio al Volo 1d4 × 5 piedi (1,5 m) e 1d8
        expect(cardRolls(hit48.body).map(r => [r.formula, r.times])).toEqual([['1d4', undefined]]);
        expect(cardRolls(fumble53.body).map(r => [r.formula, r.times])).toEqual([['1d4', 5], ['1d8', undefined]]);
        // la riga della carta lunga e' davvero lunga: piu' testo di una riga media
        expect(hitIt[1].length + fumbleIt[1].length, 'testo delle due righe').toBeGreaterThan(200);
    },
};

/** Cinetista dell'Aria derivato da un file esistente: l'Esplosione Elementale d'Aria fa elettricita' (riga «bomba o incantesimo») o danno tagliente (riga propria) */
const KINETICIST_BLAST: QaSpec = {
    file: 'O3S1-cineta-esplosione-L5', no: 403, name: 'QA3 Cineta esplosione L5', cls: 'Kineticist', level: 5, base: 'E-cineta-senza-weapon-infusion-L5.json',
    note: 'O3S1 MC3: Cinetista d\'Aria L5 (da E-cineta-senza-weapon-infusion-L5): Esplosione Elementale (elettricita\' o tagliente, a distanza o «Corpo a corpo»); mazzo spento, mazzi pieni',
    check: c => {
        expect(c.variantRules?.criticalDeck, 'opzione spenta di partenza').toBeFalsy();
        expect(getImpulseElements(c), 'elemento della scheda').toEqual(['air']);
        expect(getBlastDamageTypes('air', hasKineticistBlastFeat(c, 'versatileBlasts'))).toEqual(['electricity', 'slashing']);
        expect(hasKineticistBlastFeat(c, 'weaponInfusion'), 'senza Weapon Infusion: il tipo viene solo dal selettore «Tipo di danno»').toBe(false);
        // l'Esplosione e' un impulso con tiro per colpire: «a distanza» di partenza (casella «Corpo a corpo» spenta), «mischia» con la casella
        expect(impulseColumns({ damageType: 'electricity', isMelee: false })).toEqual({ hit: 'bombSpell', fumble: 'ranged' });
        expect(impulseColumns({ damageType: 'electricity', isMelee: true })).toEqual({ hit: 'bombSpell', fumble: 'melee' });
        expect(impulseColumns({ damageType: 'slashing', isMelee: false })).toEqual({ hit: 'slashing', fumble: 'ranged' });
        expect(impulseColumns({ damageType: 'slashing', isMelee: true })).toEqual({ hit: 'slashing', fumble: 'melee' });
    },
};

/** Barbaro con l'istinto dello Spirito e «Ira dello Spirito» (nei dati «Spirit's Wrath», talento di 12° livello) */
const BARBARIAN_SPIRIT: QaSpec = {
    file: 'O3S1-barbaro-spirito-L12', no: 404, name: 'QA3 Barbaro spirito L12', cls: 'Barbarian', level: 12, classKey: 'str', specialization: 'instinct_spirit',
    note: 'O3S1 MC4: Barbaro Istinto dello Spirito L12 con Spirit\'s Wrath («Ira dello Spirito»): scheda «Soffi e spettro» del modale Barbaro, attacco dello spettro con il mazzo dei critici; mazzo spento, furia spenta',
    feats: [{ feat: "Spirit's Wrath" }],
    effective: ["Spirit's Wrath"],
    check: c => {
        expect(c.variantRules?.criticalDeck, 'opzione spenta di partenza').toBeFalsy();
        expect(c.activeRage, 'furia spenta di partenza').toBeUndefined();
        const before = getRageBlasts(c);
        expect(before.map(b => [b.id, b.kind, b.available])).toEqual([['spirits-wrath', 'attack', false]]);
        // con la furia accesa dalla UI («Inizia a Furiare») il tasto «Tira l'attacco dello spettro (+N)» si abilita, con lo stesso bonus
        const raging = getRageBlasts(startRaging(c));
        expect(raging[0].available).toBe(true);
        expect(raging[0].attackBonus).toBe(before[0].attackBonus);
        expect(raging[0].attackBonus, 'bonus dell\'attacco dello spettro (competenza marziale + For + 2 oggetto)').toBe(23);
        expect(raging[0].damage, 'danno dello spettro (4d8 + Cos), tipo spirituale').toBe('4d8+3');
        // le righe del mazzo di questo attacco sono fisse nel componente (BarbarianBlastCards.rollAttack, `deckAttack`): colpo «bomba o incantesimo», fallimento «a distanza»
    },
};

/** La forma che la linguetta «Forma» propone di partenza (prima famiglia, prima variante, prima fonte, primo rango, prime scelte), come BattleFormTab */
function defaultBattleFormView(c: Character) {
    const options = getBattleFormFamilyOptions(c);
    const family = options.families[0];
    const def = family.forms[0];
    const source = family.sources.filter(s => getBattleFormRankOptions(c, def, s).length > 0)[0];
    const rank = getBattleFormRankOptions(c, def, source)[0];
    const choices = def.choices.filter(ch => !(ch.flag === SPELL_TRADITION_FLAG && source === 'untamed-form'))
        .map(ch => ({ ...ch, options: ch.options.filter(o => (o.minRank ?? 0) <= rank) })).filter(ch => ch.options.length > 0).map(ch => [ch.flag, ch.options[0].key] as const);
    const view = computeBattleFormView(c, { formId: def.id, rank, ...(choices.length > 0 ? { choices: Object.fromEntries(choices) } : {}), source });
    return { def, source, rank, view };
}

/** Druido da Q16: la linguetta «Forma» mostra in anteprima Forma di Animale (Scimmia), con il Pugno della scimmia */
const DRUID_FORM: QaSpec = {
    file: 'O3S1-druido-forma-L12', no: 405, name: 'QA3 Druido forma L12', cls: 'Druid', level: 12, base: 'Q16-druido-forme-ordini-L12.json',
    note: 'O3S1 MC4: Druido L12 da Q16 con Forma di Animale e Forma Insetto preparati: linguetta «Forma», anteprima di Forma di Animale (Scimmia), attacco del Pugno +20; mazzo spento',
    check: c => {
        expect(c.variantRules?.criticalDeck, 'opzione spenta di partenza').toBeFalsy();
        expect(hasBattleFormTab(c)).toBe(true);
        expect(c.battleForm, 'nessuna forma attiva di partenza').toBeUndefined();
        const { def, source, rank, view } = defaultBattleFormView(c);
        expect([def.name, source, rank]).toEqual(['Animal Form (Ape)', 'spell', 2]);
        expect(view?.strikes.map(s => [s.slug, s.attack, s.damage.damageType, s.damage.formula, s.traits])).toEqual([['fist', 20, 'bludgeoning', '2d6+1', ['unarmed']]]);
        expect(getBattleFormStrikeName('fist', 'it')).toBe('Pugno');
        // la finestra dei dadi riceve `deckAttack: weaponColumns({ damageType, unarmed: true })` (BattleFormTab.rollAttack)
        expect(weaponColumns({ damageType: 'bludgeoning', unarmed: true })).toEqual({ hit: 'bludgeoning', fumble: 'unarmed' });
    },
};

/** Comandante da Q21a per la riga 3D6: in sessione l'offerta dello stendardo agli alleati c'e' subito, senza toccare nessuna spunta */
const COMMANDER_OFFER: QaSpec = {
    file: 'O3S1-comandante-offerta-L5', no: 406, name: 'QA3 Comandante offerta L5', cls: 'Commander', level: 5, base: 'Q21a-comandante-L5.json',
    note: 'O3S1 3D6: Comandante L5 da Q21a per entrare in sessione: «Le mie offerte» elenca lo Stendardo del Comandante senza spunte accese a mano',
    check: c => {
        expect(c.suspendedAuras ?? [], 'nessuna aura sospesa di partenza').toEqual([]);
        expect(c.manualAllyOffers ?? [], 'nessuna offerta fatta a mano').toEqual([]);
        // l'offerta uscente e' calcolata dalla scheda (getAllyOffers: stessa funzione che pubblica l'offerta in sessione e che riempie «Le mie offerte»)
        expect(getAllyOffers(c).map(o => o.key)).toContain('aura:commander:commanders-banner');
        expect(getAllyOffers({ ...c, suspendedAuras: ['aura:commander:commanders-banner'] }).map(o => o.key), 'sospesa: nessuna offerta').not.toContain('aura:commander:commanders-banner');
    },
};

/** La soglia del critico sul dado da solo e le regole di grado contro la CA di un Colpo della scheda, come le riceve la finestra dei dadi */
function strikeCritView(c: Character, weaponName: string) {
    const weapons = getWeapons();
    const entry = getEquippedStrikeItems(c, weapons).find(e => e.name === weaponName);
    expect(entry, `Colpo «${weaponName}» impugnato`).toBeDefined();
    const built = buildWeaponStrikeViews(c, weapons.find(w => w.id === entry!.id)!, entry as unknown as EquippedItem, entry!.isTwoHanded, () => '');
    return { critOnNatural: built.view.critOnNatural, degreeStatics: built.view.degreeStatics ?? [] };
}

/**
 * Mazzo sul dado naturale (decisione utente 2026-12-02, docs/report/mazzo-naturali.md): la Spada lunga con la runa Affilata propone la carta anche sul 19
 * naturale che colpisce; la Mazza senza rune no. Con CA = bonus + 19 solo il 19 e il 20 sono critici con la spada; con la mazza solo il 20.
 */
const FIGHTER_KEEN: QaSpec = {
    file: 'O3S1-guerriero-affilata-L13', no: 407, name: 'QA3 Guerriero Affilata L13', cls: 'Fighter', level: 13, classKey: 'str', boosts: ['str', 'dex', 'con', 'wis'],
    note: 'Mazzo sul dado naturale: Spada lunga +2 colpo potente superiore Affilata e Mazza +2 colpo potente superiore (senza Affilata) impugnate; mazzo dei critici spento; mazzi pieni',
    items: [
        { name: 'Longsword', kind: 'weapon', hands: 1, runes: { potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: ['keen'] } },
        { name: 'Mace', kind: 'weapon', hands: 1, runes: { potencyRune: 2, strikingRune: 'greaterStriking' } },
    ],
    check: c => {
        expect(c.variantRules?.criticalDeck, 'opzione spenta di partenza').toBeFalsy();
        expect(remainingCards(c.criticalDeck, 'hit')).toBe(DECK_SIZE);
        const sword = strikeDeckView(c, 'Longsword');
        const mace = strikeDeckView(c, 'Mace');
        expect(sword.columns).toEqual({ hit: 'slashing', fumble: 'melee' });
        expect(sword.attackBonus, 'Spada lunga: 13 + maestro 6 + For +5 + potenziamento 2').toBe(26);
        expect(mace.attackBonus, 'Mazza: stesso bonus').toBe(26);
        // Affilata: 19 sul dado da solo (senza CA) e regola di grado contro la CA; la Mazza resta a 20
        const keen = strikeCritView(c, 'Longsword');
        expect(keen.critOnNatural).toBe(19);
        expect(strikeCritView(c, 'Mace').critOnNatural).toBeUndefined();
        // CA = bonus + 19 = 45: il 19 colpisce (successo) e la runa lo fa critico; il 18 manca; il 20 e' critico (un grado in piu')
        expect(resolveDegree({ total: 19 + 26, natural: 19, dc: 45 }, keen.degreeStatics).degree, 'Spada lunga, 19 contro CA 45').toBe(3);
        expect(resolveDegree({ total: 18 + 26, natural: 18, dc: 45 }, keen.degreeStatics).degree, 'Spada lunga, 18 contro CA 45').toBe(1);
        expect(resolveDegree({ total: 20 + 26, natural: 20, dc: 45 }, keen.degreeStatics).degree, 'Spada lunga, 20 contro CA 45').toBe(3);
        expect(resolveDegree({ total: 19 + 26, natural: 19, dc: 45 }, strikeCritView(c, 'Mace').degreeStatics).degree, 'Mazza, 19 contro CA 45').toBe(2);
    },
};

export const QA_SPECS_O3S1: QaSpec[] = [FIGHTER_ARMS, WIZARD_BOMB_SPELL, WIZARD_LONG_CARDS, KINETICIST_BLAST, BARBARIAN_SPIRIT, DRUID_FORM, COMMANDER_OFFER, FIGHTER_KEEN];
