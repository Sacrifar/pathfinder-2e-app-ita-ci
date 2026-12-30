import { expect, it, vi } from 'vitest';
import { applicaDelta, misura, Risultato, verificaDelta } from './numeri';
import { controllaEffetto, verificaDifferenze, verificaPenalita } from './situazioni';
import { misuraSituazione, misuraSpunte, partiMagia, verificaFonti, verificaSelettori } from './tiriSituazioni';
import { caricaAtteso, validaTabellaClasse } from '../atteso.schema';
import { createEmptyCharacter } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { ancestries, getConditions, getFeats, getGear, getSpells, getWeapons } from '../../data';
import { getSpellcastingStats } from '../../utils/spellStats';
import { getConditionSlug } from '../../utils/conditionModifiers';
import type { Character } from '../../types';
import type { SpellRollData } from '../../types/dice';
import { initializeSpellcastingForClass } from '../../utils/spellcastingInitializer';
import * as finestra from '../../components/desktop/spells/buildSpellRollData';

import * as colpi from '../../utils/weaponStrikeView';
import * as righe from '../../utils/strikeData';
import * as stampa from '../../utils/printSpells';
import { getEffectByName } from '../../data/effectLibrary';
import { createActiveEffect } from '../../utils/effectInstances';
import { prepareCharacterUpdate } from '../../utils/characterUpdate';
import { BARD_COMPOSITION_TOGGLE } from '../../utils/bardComposition';
import { isToggleOn, setSituationToggle } from '../../utils/situationalToggles';
import * as testi from '../../utils/spellTextRolls';
import * as situazioni from './situazioni';
import * as opzioniColpo from '../../utils/weaponOptionalModifiers';
import * as opzioni from '../../utils/situationalEffects';
import * as debilitazioni from '../../utils/rogueDebilitations';

it('N1 Ladro thief fuori campione, Maldestro e Ingombrato penalizzano il danno Des', () => {
    const pg = createEmptyCharacter();
    const ladro = prepareCharacterUpdate({ ...pg, classId: getClassIdByName('Rogue')!, classSpecializationId: 'racket_thief',
        ancestryId: ancestries.find(a => a.name === 'Human')!.id,
        classKeyAbility: 'dex', abilityBaseScores: { dex: 16 }, abilityBoosts: { ...pg.abilityBoosts, class: 'dex' } });
    expect([ladro.abilityScores.str, ladro.abilityScores.dex]).toEqual([10, 18]);
    const base = misuraPG(ladro).valori;
    expect(base['ability:dexterity:fist-0']).toBe(4);
    const r = new Risultato();
    for (const id of ['clumsy', 'encumbered']) {
        const cond = getConditions().find(c => getConditionSlug(c.id) === id)!;
        const dopo = prepareCharacterUpdate({ ...ladro, conditions: [{ id: cond.id, ...(cond.isValued && { value: 2 }) }] });
        const misura = misuraPG(dopo);
        expect(misura.r.rossi).toEqual([]);
        expect(misura.valori.reflex - base.reflex).toBe(id === 'clumsy' ? -2 : -1);
        expect.soft(misura.valori['damage:fist-0'] - base['damage:fist-0']).toBe(id === 'clumsy' ? -2 : -1);
        verificaPenalita(id, base, misura.valori, r, ladro);
    }
    expect(r.rossi).toEqual([]);
});

it('accurata con Indebolito 2, For +5 e Des +4, il banco esige il passaggio a Des e un delta di −1', () => {
    const pg = createEmptyCharacter();
    const c = { ...pg, abilityScores: { ...pg.abilityScores, str: 20, dex: 18 } };
    const base = misuraPG(c).valori;
    const { valori, r } = misuraPG({ ...c, conditions: [{ id: 'enfeebled', value: 2 }] });
    expect.soft(valori['attack:fist-0'] - base['attack:fist-0']).toBe(-1);
    expect.soft(valori['attackAbility:dex:fist-0']).toBe(1);
    verificaPenalita('enfeebled', base, valori, r, c);
    expect.soft(r.rossi).toEqual([]);
    const guasto = new Risultato();
    verificaPenalita('enfeebled', base, { ...valori, 'attack:fist-0': base['attack:fist-0'] - 2 }, guasto, c);
    expect(guasto.rossi.join()).toContain('/penalità/attack:fist-0');
});

it('R2 scopre la perdita dell’Inno anche a monte della finestra, nel selettore del Colpo', () => {
    const originale = opzioniColpo.getWeaponOptionalModifiers;
    const spia = vi.spyOn(opzioniColpo, 'getWeaponOptionalModifiers').mockImplementation((...args) =>
        originale(...args).filter(m => !m.id.includes('courageous-anthem')));
    try { expect(misuraPG(bardo()).r.rossi.join()).toContain('/spunte'); }
    finally { spia.mockRestore(); }
});

it('R3 una riga di fonte diversa non può duplicare il bonus della stessa carta', () => {
    const pg = prepareCharacterUpdate({ ...bardo(), activeEffects: [createActiveEffect(getEffectByName('Rallying Anthem')!, 'inno')] });
    const r = new Risultato();
    const ac = pg.buffs.find(b => b.selector === 'ac')!;
    verificaFonti({ ...pg, buffs: [...pg.buffs, { ...ac, id: ac.id + '-bis' }] }, 'carta', r);
    expect(r.rossi.join()).toContain('/ac');
});

it('R9 B3 rifiuta refusi nei domini chiusi e ammette delta specifici del copione', () => {
    const t = caricaAtteso().classi.bard;
    for (const nome of ['condizione/hiddden', 'iniziativa/stealh', 'debilitazione/bloody']) {
        expect.soft(validaTabellaClasse({ ...t, situationDeltas: { [nome]: {} } })).not.toEqual([]);
    }
    expect.soft(validaTabellaClasse({ ...t, situationDeltasByCharacter: { 'bard-04': { 'stato/x': { 'attack:a': 1 } } } })).toEqual([]);
});

it('R9 B3 una situazione scomparsa o saltata sul suo copione non può restare verde', () => {
    const atteso = caricaAtteso();
    const t = { ...atteso.classi.rogue, situationDeltas: { 'effetto/sparito': {} },
        situationDeltasByCharacter: { 'rogue-01': { 'stato/mio': {} }, 'rogue-21': { 'stato/altro': {} } } };
    const r = new Risultato();
    const pg = prepareCharacterUpdate({ ...createEmptyCharacter(), name: 'rogue-01', classId: getClassIdByName('Rogue')! });
    situazioni.confrontaSituazioni(pg, t, atteso, r, 'Thief');
    expect.soft(r.scarti().join()).toContain('effetto/sparito');
    expect.soft(r.scarti().join()).toContain('stato/mio');
    expect.soft(r.scarti().join()).not.toContain('stato/altro');
});

it('Debilitazioni Precise, la scelta una volta e una sola riga dei 2d6, i doppioni restano rossi', () => {
    const atteso = caricaAtteso();
    const ladro = (level: number, ...talenti: string[]) => prepareCharacterUpdate({ ...createEmptyCharacter(), name: 'ladro', level,
        classId: getClassIdByName('Rogue')!, classSpecializationId: 'racket_thief', classKeyAbility: 'dex' as const,
        feats: talenti.map(featId => ({ featId, level: 10, source: 'class' as const })) });
    const righe = (pg: Character) => {
        const r = new Risultato();
        situazioni.confrontaSituazioni(pg, atteso.classi.rogue, atteso, r, 'Thief');
        return r.scarti().filter(x => /debilitazione\/[^/]+\/(attiva|scelta|2d6|righe|colpo|tipo|persistenti)\b/.test(x));
    };
    const precise = ladro(10, 'precise-debilitations');
    expect.soft(righe(precise)).toEqual([]);
    expect.soft(righe(ladro(10, 'tactical-debilitations'))).toEqual([]);
    // Sotto il livello del talento i 2d6 non sono attesi
    expect.soft(righe(ladro(9, 'precise-debilitations'))).toEqual([]);

    // Il giro intero con la riga dei 2d6 doppia
    const originale = debilitazioni.getDebilitatingStrikeModifiers;
    const doppia = (tick: ReturnType<typeof originale>, id = '') => [...tick, ...tick.filter(x => x.dice).map(x => ({ ...x, id: x.id + id }))];
    const spia = vi.spyOn(debilitazioni, 'getDebilitatingStrikeModifiers').mockImplementation(c => doppia(originale(c)));
    try {
        const rossi = righe(precise);
        for (const id of ['enfeebled', 'speed-penalty', 'off-guard']) {
            expect.soft(rossi).toContain('debilitazione/' + id + '/2d6 (1 → 2)');
            expect.soft(rossi).toContain('debilitazione/' + id + '/righe (2 → 3)');
        }
        expect.soft(rossi).toContain('debilitazione/precision-damage/righe (1 → 2)');
    } finally { spia.mockRestore(); }

    // Gli altri guasti sulle sole righe
    const conScelta = originale({ ...precise, rogueDebilitations: ['enfeebled'] });
    const soli2d6 = originale({ ...precise, rogueDebilitations: ['precision-damage'] });
    const scelta = conScelta.filter(x => !x.dice);
    const dadi = conScelta.filter(x => x.dice);
    const prova = (id: string, tick: typeof conScelta, attivo = true) => {
        const r = new Risultato();
        situazioni.verificaRigheDebilitazione(id, tick, attivo, r);
        return r.rossi.map(x => x.replace('debilitazione/' + id + '/', ''));
    };
    expect.soft(prova('enfeebled', conScelta)).toEqual([]);
    expect.soft(prova('precision-damage', soli2d6)).toEqual([]);
    expect.soft(prova('enfeebled', doppia(conScelta, ':bis'))).toEqual(['2d6 (1 → 2)', 'righe (2 → 3)']);
    expect.soft(prova('precision-damage', doppia(soli2d6, ':bis'))).toEqual(['2d6 (1 → 2)', 'righe (1 → 2)']);
    expect.soft(prova('enfeebled', [...scelta, ...scelta])).toEqual(['scelta (1 → 2)', '2d6 (1 → 0)']);
    expect.soft(prova('enfeebled', [...conScelta, ...scelta])).toEqual(['scelta (1 → 2)', 'righe (2 → 3)']);
    expect.soft(prova('enfeebled', scelta)).toEqual(['2d6 (1 → 0)', 'righe (2 → 1)']);
    expect.soft(prova('enfeebled', dadi)).toEqual(['scelta (1 → 0)', 'righe (2 → 1)']);
    // Senza il talento i 2d6 non devono comparire
    expect.soft(prova('enfeebled', conScelta, false)).toEqual(['2d6 (0 → 1)', 'righe (1 → 2)']);
});

it('B3 una chiave esplicita non può sparire o nascere al posto di zero', () => {
    const r = new Risultato();
    verificaDifferenze('stato', { 'attack:a': -3, 'attack:b': 2 }, { 'attack:a': 3 }, { 'attack:b': 2 }, r);
    expect(r.rossi).toHaveLength(2);
});

it('B2 segnala esplicitamente sostituzioni di Colpi e danno di classe senza delta', () => {
    const pg = createEmptyCharacter();
    const r = new Risultato();
    verificaSelettori('stato/posizione', pg, pg, { 'attack:a': 3 }, { 'attack:b': 2 }, r);
    verificaSelettori('stato/ira', pg, pg, { 'damage:a': 0, 'buffDamage:a': 0, 'classDamage:a': 0 },
        { 'damage:a': 2, 'buffDamage:a': 0, 'classDamage:a': 2 }, r);
    expect(r.rossi.filter(x => x.includes('caso non gestito'))).toHaveLength(2);
});

it('C1 nessuna e delta vuoto soddisfano lo stesso obbligo di dichiarazione', () => {
    expect(situazioni.dichiaraVariazione({ changes: 'none' })).toBe(true);
    expect(situazioni.dichiaraVariazione({ changes: 'testo', delta: {} })).toBe(true);
    expect(situazioni.dichiaraVariazione({ changes: 'testo' })).toBe(false);
});

it('B3 C2 iniziativa senza variazioni confronta misure omogenee anche se sparisce una chiave ordinaria', () => {
    const base = { initiative: 5, ac: 15 };
    const r = new Risultato();
    situazioni.verificaIniziativa('iniziativa/stealth', base, { initiative: 7 }, r);
    expect(r.rossi).toEqual(['iniziativa/stealth/invariato/ac (15 → undefined)']);
    expect(situazioni.richiestaCompleta([{ changes: 'none' }])).toBe(true);
    expect(situazioni.richiestaCompleta([{ changes: 'testo', delta: {} }])).toBe(true);
    const atteso = caricaAtteso();
    const t = { ...atteso.classi.rogue, situations: [{ source: 'stealth', from: 1, when: 'initiative', changes: 'none' }] };
    const pg = prepareCharacterUpdate({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')! });
    const esito = new Risultato();
    situazioni.confrontaSituazioni(pg, t, atteso, esito, 'Thief');
    expect(esito.rossi.filter(x => x.startsWith('iniziativa/stealth/delta/') && !x.includes('/delta/initiative '))).toEqual([]);
});

it('B4 riusa solo le spunte dello stesso PG nella stessa modalità', () => {
    const pg = createEmptyCharacter();
    const carica = vi.fn(() => []);
    const leggi = situazioni.spuntePerScheda(carica);
    leggi(pg);
    leggi(pg, {});
    leggi(pg, { forStrike: true });
    leggi({ ...pg });
    expect(carica).toHaveBeenCalledTimes(3);
});

it('R3 verifica separatamente valore, tipo e id di Stella Cava e aura di Overwatch', () => {
    const gear = getGear().find(g => g.name === 'The Hollow Star')!;
    const pg = prepareCharacterUpdate(setSituationToggle({ ...createEmptyCharacter(), level: 10,
        classId: getClassIdByName('Fighter')!, feats: [{ featId: 'overwatch-dedication', source: 'class', level: 2 }],
        equipment: [{ id: gear.id, name: gear.name, bulk: 1, worn: true, invested: true }] }, 'self:effect:overwatch-field', true));
    expect(misuraPG(pg).r.rossi).toEqual([]);
    for (const selector of ['skill-occultism', 'initiative']) {
        const aura = pg.buffs.find(b => b.selector === selector && b.id.endsWith(':aura'))!;
        expect(aura).toBeDefined();
        for (const guasto of [{ bonus: aura.bonus + 1 }, { type: 'status' as const }, { id: 'altra' }]) {
            const buffs = pg.buffs.map(b => b === aura ? { ...b, ...guasto } : b);
            expect.soft(misuraPG({ ...pg, buffs }).r.rossi.join()).toContain('/' + selector + '/');
        }
    }
});

it('R3 Mutageno di Argento Vivo, verifica valore e tipo del solo bonus agli attacchi Des', () => {
    const carta = getEffectByName('Quicksilver Mutagen (Lesser)')!;
    const pg = prepareCharacterUpdate({ ...createEmptyCharacter(), activeEffects: [createActiveEffect(carta, 'argento')] });
    const attacco = pg.buffs.find(b => b.selector === 'dex-attack');
    expect(attacco).toMatchObject({ bonus: 1, type: 'item' });
    expect(misuraPG(pg).r.scarti()).toEqual([]);
    for (const [campo, guasto] of [['valore', { bonus: 2 }], ['tipo', { type: 'status' }]] as const) {
        const buffs = pg.buffs.map(b => b === attacco ? { ...b, ...guasto } : b);
        const scarti = misuraPG({ ...pg, buffs }).r.scarti();
        expect.soft(scarti).toHaveLength(1);
        expect.soft(scarti.join()).toContain('/dex-attack/' + campo);
    }
});

function equipaggia(nome: string, instanceId: string) {
    const arma = getWeapons().find(w => w.name === nome)!;
    return { id: arma.id, instanceId, name: arma.name, bulk: 0, wielded: { hands: 1 as const } };
}

it('R2 il pugnale perde la precisione solo se lanciato', () => {
    const pg: Character = { ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 12,
        feats: [{ featId: 'precise-debilitations', level: 10, source: 'class' }],
        rogueDebilitations: ['precision-damage'], equipment: [equipaggia('Dagger', 'lama')] };
    const sano = misuraPG(pg);
    expect(sano.r.rossi).toEqual([]);
    for (const modo of ['lama', 'lama:lancio'])
        expect.soft(Object.keys(sano.valori).some(k => k.startsWith('spunta:colpo:' + modo + ':damage:') && k.includes('2d6'))).toBe(true);
    const originale = colpi.buildWeaponStrikeViews;
    const spia = vi.spyOn(colpi, 'buildWeaponStrikeViews').mockImplementation((...args) => {
        const dati = originale(...args);
        if (dati.thrown) dati.thrown.optionalModifiers = dati.thrown.optionalModifiers?.filter(m => m.dice !== '2d6');
        return dati;
    });
    try { expect(misuraPG(pg).r.rossi.join()).toContain('/colpo/lama/lancio/spunte'); }
    finally { spia.mockRestore(); }
});

it('R7 pugnale lanciato, controlla formula, tipo ed etichetta senza il bonus da mischia', () => {
    const pg = prepareCharacterUpdate({ ...createEmptyCharacter(), equipment: [{ ...equipaggia('Dagger', 'lama'),
        customization: { extraDamage: [{ id: 'x', amount: '1d4', damageType: 'fire' }] } }],
        activeEffects: [createActiveEffect(getEffectByName('Enlarge')!, 'grande', { rank: 2, choices: { enlarge: 'large' } })] });
    const sano = misuraPG(pg);
    expect(sano.r.scarti()).toEqual([]);
    expect(sano.valori['damage:lama']).toBe(2);
    const originale = colpi.buildWeaponStrikeViews;
    for (const [campo, guasto] of [
        ['dadi/extra', { damage: '1d4' }], ['dadi/extra', { damage: '1d4+1d4+1d4' }],
        ['dadi/extra', { damage: '1d4 piercing +1d6 fire' }],
        ['fisso', { damage: '1d4+1d4+2 piercing -3' }],
        ['dadi/extra', { diceGroupTypes: [undefined, 'cold'] }], ['dadi/etichette', { extraTypedDice: [] }],
        ['fisso', { damage: '1d4+2+1d4' }],
    ] as const) {
        const spia = vi.spyOn(colpi, 'buildWeaponStrikeViews').mockImplementation((...args) => {
            const dati = originale(...args);
            if (dati.thrown) Object.assign(dati.thrown, guasto);
            return dati;
        });
        try { expect.soft(misuraPG(pg).r.scarti().join()).toContain('/colpo/lama/lancio/' + campo); }
        finally { spia.mockRestore(); }
    }
});

it('R3 con Argento Vivo e Maldestro 2 la spada da lato resta su Des e perde due punti', () => {
    const pg = prepareCharacterUpdate({ ...createEmptyCharacter(), equipment: [equipaggia('Rapier', 'stocco')],
        activeEffects: [createActiveEffect(getEffectByName('Quicksilver Mutagen (Moderate)')!, 'argento')] });
    const c = { ...pg, abilityScores: { ...pg.abilityScores, str: 16, dex: 18 } };
    const base = misuraPG(c).valori;
    const { r, valori } = misuraPG({ ...c, conditions: [{ id: 'clumsy', value: 2 }] });
    expect(valori['attack:stocco'] - base['attack:stocco']).toBe(-2);
    expect(valori['attackAbility:dex:stocco']).toBe(1);
    verificaPenalita('clumsy', base, valori, r, c);
    expect.soft(r.scarti()).toEqual([]);
    const guasto = new Risultato();
    verificaPenalita('clumsy', base, { ...valori, 'attack:stocco': base['attack:stocco'] - 1 }, guasto, c);
    expect(guasto.rossi.join()).toContain('/penalità/attack:stocco');
});

it('R3 Thief con penalità di stato ai danni Des già peggiore di Maldestro', () => {
    const pg = createEmptyCharacter();
    const c: Character = { ...pg, classId: getClassIdByName('Rogue')!, classKeyAbility: 'dex', classSpecializationId: 'racket_thief',
        abilityScores: { ...pg.abilityScores, dex: 20, str: 12 },
        buffs: [{ id: 'malus', name: 'Malus', type: 'status', selector: 'dex-damage', bonus: -3 }] };
    const base = misuraPG(c).valori;
    const { r, valori } = misuraPG({ ...c, conditions: [{ id: 'clumsy', value: 2 }] });
    expect(valori['damage:fist-0']).toBe(2);
    verificaPenalita('clumsy', base, valori, r, c);
    expect(r.scarti()).toEqual([]);
});

it('R6 Arco Corto senza caratteristica, lo stato ai danni è obbligatorio per condizione e Inno', () => {
    const pg = prepareCharacterUpdate({ ...bardo(), equipment: [equipaggia('Shortbow', 'arco')] });
    const base = misuraPG(pg).valori;
    const penalizzato = misuraPG({ ...pg, conditions: [{ id: 'enfeebled', value: 2 }] }).valori;
    const attivo = prepareCharacterUpdate({ ...pg, activeEffects: [createActiveEffect(getEffectByName('Courageous Anthem')!, 'inno')] });
    const r = new Risultato();
    const dopo = misuraSituazione(attivo, 'inno', r, opzioni.listOptionalRollModifiers(attivo), false);
    const testo = caricaAtteso().classi.bard.situations.find(s => s.source === 'courageous-anthem')!.changes;
    expect.soft(dopo['statusDamage:arco']).toBe(1);
    verificaPenalita('enfeebled', base, penalizzato, r, pg);
    controllaEffetto('inno', testo, base, dopo, r);
    expect.soft(r.scarti()).toEqual([]);
    const alterato = new Risultato();
    controllaEffetto('inno', testo, base, { ...dopo, 'statusDamage:arco': 0 }, alterato);
    expect.soft(alterato.rossi.join()).toContain('statusDamage:arco');
    for (const v of [base, penalizzato, dopo]) delete v['statusDamage:arco'];
    const guasto = new Risultato();
    verificaPenalita('enfeebled', base, penalizzato, guasto, pg);
    controllaEffetto('inno', testo, base, dopo, guasto);
    verificaSelettori('selettori', pg, attivo, base, dopo, guasto);
    expect.soft(guasto.scarti().join()).toContain('copertura/enfeebled/penalità/statusDamage:arco');
    expect.soft(guasto.scarti().join()).toContain('copertura/inno/statusDamage:arco');
    expect.soft(guasto.scarti().join()).toContain('copertura/selettori/cumulo/statusDamage:arco');
});

it('R12 il minimo assorbe l’Inno sulla cerbottana con Arma Manomessa (Successo)', () => {
    const manomessa = createActiveEffect(getEffectByName('Weapon Tampered With (Success)')!, 'manomessa',
        { choices: { effectWeaponTamperedWithSuccess: 'tubo' } });
    const pg = prepareCharacterUpdate({ ...bardo(), equipment: [equipaggia('Blowgun', 'tubo')], activeEffects: [manomessa] });
    const attivo = prepareCharacterUpdate({ ...pg, activeEffects: [manomessa, createActiveEffect(getEffectByName('Courageous Anthem')!, 'inno')] });
    const base = misuraPG(pg).valori;
    const r = new Risultato();
    const dopo = misuraSituazione(attivo, 'inno', r, opzioni.listOptionalRollModifiers(attivo), false);
    expect([base['buffDamage:tubo'], dopo['buffDamage:tubo']]).toEqual([-2, -1]);
    expect([base['damage:tubo'], dopo['damage:tubo']]).toEqual([1, 1]);
    const testo = caricaAtteso().classi.bard.situations.find(s => s.source === 'courageous-anthem')!.changes;
    controllaEffetto('inno', testo, base, dopo, r);
    verificaSelettori('inno', pg, attivo, base, dopo, r);
    expect.soft(r.scarti()).toEqual([]);
    const guasto = new Risultato();
    controllaEffetto('inno', testo, base, { ...dopo, 'damage:tubo': 2 }, guasto);
    expect.soft(guasto.rossi).toContain('inno/damage:tubo (0 → 1)');
    expect.soft(applicaDelta('extra', base, [{ stat: 'damage', value: '+3' }], r).previsto['damage:tubo']).toBe(2);
    expect.soft(applicaDelta('extra', misura(pg), [{ stat: 'damage', value: '+3' }], r).previsto['damage:tubo']).toBe(2);
});

it('R12 la precisione della cerbottana entra una volta nel totale prima del minimo', () => {
    const pg = prepareCharacterUpdate({ ...bardo(), equipment: [{ ...equipaggia('Blowgun', 'tubo'),
        customization: { extraDamage: [{ id: 'x', amount: '2', damageType: 'precision' }] } }] });
    const { r, valori } = misuraPG(pg);
    expect.soft(valori['damage:tubo']).toBe(1);
    expect.soft(valori['componente:tubo:0:+2precision']).toBe(1);
    expect.soft(valori['primaDelMinimo:tubo']).toBe(3);
    const attivo = prepareCharacterUpdate({ ...pg, activeEffects: [createActiveEffect(getEffectByName('Courageous Anthem')!, 'inno')] });
    const dopo = misuraSituazione(attivo, 'inno', r, opzioni.listOptionalRollModifiers(attivo), false);
    controllaEffetto('inno', caricaAtteso().classi.bard.situations.find(s => s.source === 'courageous-anthem')!.changes, valori, dopo, r);
    verificaSelettori('inno', pg, attivo, valori, dopo, r);
    const { previsto } = applicaDelta('extra', misura(pg), [{ stat: 'damage', value: '+1' }], r);
    expect.soft([previsto['damage:tubo'], previsto['primaDelMinimo:tubo']]).toEqual([2, 4]);
    expect.soft(r.scarti()).toEqual([]);
});

it('R12 cerbottana con −2 automatico e +4 manuale, e Bomba di Colla senza danni', () => {
    const pg: Character = { ...createEmptyCharacter(), equipment: [
        { ...equipaggia('Blowgun', 'tubo'), customization: { bonusDamage: 4 } }, equipaggia('Glue Bomb (Lesser)', 'colla')],
        buffs: [{ id: 'malus', name: 'Malus', type: 'status', selector: 'damage', bonus: -2 }] };
    const { r, valori } = misuraPG(pg);
    expect.soft(valori['damage:tubo']).toBe(3);
    expect.soft(valori['tipo:tubo:piercing']).toBe(1);
    expect.soft(valori['damage:colla']).toBe(0);
    const { previsto } = applicaDelta('extra', valori, [{ stat: 'damage', value: '+1' }], r);
    expect.soft(previsto['damage:colla']).toBe(0);
    expect.soft(previsto['damage:tubo']).toBe(4);
    expect.soft(Object.keys(valori).filter(k => k.startsWith('danno non letto:'))).toEqual([]);
    expect.soft(r.scarti()).toEqual([]);
    const originale = colpi.buildWeaponStrikeViews;
    const spia = vi.spyOn(colpi, 'buildWeaponStrikeViews').mockImplementation((...args) => {
        const dati = originale(...args);
        if (args[2].instanceId === 'colla') dati.view.damage = '1';
        return dati;
    });
    try { expect(misuraPG(pg).r.rossi.join()).toContain('/colpo/colla/fisso'); }
    finally { spia.mockRestore(); }
});

it('N4 sulla Bomba di Colla con extra l’Inno cambia sia attacco sia danno', () => {
    const pg = prepareCharacterUpdate({ ...bardo(), equipment: [{ ...equipaggia('Glue Bomb (Lesser)', 'colla'),
        customization: { extraDamage: [{ id: 'x', amount: '3', damageType: 'fire' }] } }] });
    const { r, valori } = misuraPG(pg);
    const attivo = prepareCharacterUpdate({ ...pg, activeEffects: [createActiveEffect(getEffectByName('Courageous Anthem')!, 'inno')] });
    const dopo = misuraSituazione(attivo, 'inno', r, opzioni.listOptionalRollModifiers(attivo), false);
    controllaEffetto('inno', caricaAtteso().classi.bard.situations.find(s => s.source === 'courageous-anthem')!.changes, valori, dopo, r);
    verificaSelettori('inno', pg, attivo, valori, dopo, r);
    expect.soft([valori['damage:colla'], dopo['damage:colla']]).toEqual([3, 4]);
    expect.soft([dopo['statusDamage:colla'], dopo['buffDamage:colla']]).toEqual([1, 1]);
    const guasto = new Risultato();
    controllaEffetto('inno', caricaAtteso().classi.bard.situations.find(s => s.source === 'courageous-anthem')!.changes,
        valori, { ...dopo, 'damage:colla': 3 }, guasto);
    expect.soft(guasto.rossi).toContain('inno/damage:colla (1 → 0)');
    expect(dopo['attack:colla'] - valori['attack:colla']).toBe(1);
    expect(r.scarti()).toEqual([]);
    const originale = opzioniColpo.getWeaponOptionalModifiers;
    const spia = vi.spyOn(opzioniColpo, 'getWeaponOptionalModifiers').mockImplementation((...args) =>
        originale(...args).filter(m => !m.id.includes('courageous-anthem:damage')));
    try { expect(misuraPG(pg).r.rossi.join()).toContain('/colpo/colla/spunte/bard:courageous-anthem:damage'); }
    finally { spia.mockRestore(); }
});

it('R12 cerbottana con Infuocata attiva, l’Inno mantiene un solo termine di precisione', () => {
    const pg = prepareCharacterUpdate({ ...bardo(), equipment: [{ ...equipaggia('Blowgun', 'tubo'),
        runes: { potencyRune: 1, propertyRunes: ['flaming'] },
        customization: { bonusDamage: -3, extraDamage: [{ id: 'p', amount: '2', damageType: 'precision' }] } }],
        activeConditionalDamage: ['tubo|flaming'] });
    const attivo = prepareCharacterUpdate({ ...pg, activeEffects: [createActiveEffect(getEffectByName('Courageous Anthem')!, 'inno')] });
    const { r, valori } = misuraPG(pg);
    const dopo = misuraSituazione(attivo, 'inno', r, opzioni.listOptionalRollModifiers(attivo), false);
    verificaSelettori('inno', pg, attivo, valori, dopo, r);
    const tubo = (c: Character) => Object.fromEntries(Object.entries(misura(c)).filter(([k]) => k.includes(':tubo') && !k.startsWith('attack:')));
    const { previsto, mancanti } = applicaDelta('inno', tubo(pg), [{ stat: 'damage', value: '+1' }], r);
    verificaDelta('inno', previsto, tubo(attivo), mancanti, r);
    expect.soft(previsto['componente:tubo:0:+2precision']).toBe(1);
    expect.soft(previsto['componente:tubo:1:+1d6fire']).toBe(1);
    const spento = tubo({ ...pg, activeConditionalDamage: [] });
    expect(spento['primaDelMinimo:tubo']).toBe(0);
    expect(spento['damage:tubo']).toBe(1);
    expect(spento['componente:tubo:0:+2precision']).toBe(1);
    expect(spento['componente:tubo:1:+1d6fire']).toBeUndefined();
    expect(r.scarti()).toEqual([]);
});

it('R12 e N4 il minimo può nascondere la precisione della bomba finché arriva l’Inno', () => {
    const pg = prepareCharacterUpdate({ ...bardo(), equipment: [{ ...equipaggia('Glue Bomb (Lesser)', 'colla'),
        customization: { bonusDamage: -5, extraDamage: [{ id: 'x', amount: '3', damageType: 'fire' },
            { id: 'p', amount: '2', damageType: 'precision' }] } }] });
    const { r, valori } = misuraPG(pg);
    const attivo = prepareCharacterUpdate({ ...pg, activeEffects: [createActiveEffect(getEffectByName('Courageous Anthem')!, 'inno')] });
    const dopo = misuraSituazione(attivo, 'inno', r, opzioni.listOptionalRollModifiers(attivo), false);
    controllaEffetto('inno', caricaAtteso().classi.bard.situations.find(s => s.source === 'courageous-anthem')!.changes, valori, dopo, r);
    verificaSelettori('inno', pg, attivo, valori, dopo, r);
    expect([valori['primaDelMinimo:colla'], dopo['primaDelMinimo:colla']]).toEqual([0, 1]);
    const previsto = applicaDelta('extra', misura(pg), [{ stat: 'damage', value: '+1' }], r).previsto;
    expect.soft(previsto['damage:colla']).toBe(-1);
    expect.soft(previsto['componente:colla:0:+2precision']).toBe(1);
    expect.soft(applicaDelta('extra', previsto, [{ stat: 'damage', value: '-1' }], r).previsto['damage:colla']).toBe(1);
    expect(r.scarti()).toEqual([]);
});

it('R14 Bomba di Colla, il danno a segno compare una volta sola e mantiene il tipo', () => {
    const pg: Character = { ...createEmptyCharacter(), equipment: [{ ...equipaggia('Glue Bomb (Lesser)', 'colla'),
        customization: { extraDamage: [{ id: 'x', amount: '1d4', damageType: 'fire' }] } }] };
    const { r, valori } = misuraPG(pg);
    expect.soft(valori['dice:colla']).toBe(1);
    expect.soft(valori['faces:colla']).toBe(4);
    expect.soft(valori['tipo:colla:fire']).toBe(1);
    expect.soft(applicaDelta('inno', valori, [{ stat: 'damage', value: '+1' }], r).previsto['damage:colla']).toBe(1);
    expect.soft(applicaDelta('inno', misura(pg), [{ stat: 'damage', value: '+1' }], r).previsto['damage:colla']).toBe(1);
    const dopo = misuraPG({ ...pg, conditions: [{ id: 'enfeebled', value: 2 }] }).valori;
    verificaPenalita('enfeebled', valori, dopo, r, pg);
    expect.soft(r.scarti()).toEqual([]);
    const originale = colpi.buildWeaponStrikeViews;
    const spia = vi.spyOn(colpi, 'buildWeaponStrikeViews').mockImplementation((...args) => {
        const dati = originale(...args);
        if (args[2].instanceId === 'colla') {
            dati.view.damage = '';
            dati.view.onHitOnly = false;
            dati.weapon.damageType = 'cold';
        }
        return dati;
    });
    try {
        const scarti = misuraPG(pg).r.rossi.join();
        expect.soft(scarti).toContain('/colpo/colla/fisso/presenza');
        expect.soft(scarti).toContain('/colpo/colla/tipo extra');
        expect.soft(scarti).toContain('/colpo/colla/effetto a segno');
    }
    finally { spia.mockRestore(); }
});

it('R7 cerbottana, controlla il punto fisso e tutti i dadi extra anche senza dado base', () => {
    const pg: Character = { ...createEmptyCharacter(), equipment: [{ ...equipaggia('Blowgun', 'tubo'),
        customization: { extraDamage: [{ id: 'x', amount: '1d4', damageType: 'fire' }] } }] };
    const sano = misuraPG(pg);
    expect(sano.r.rossi).toEqual([]);
    expect.soft(sano.valori['extraDice:tubo:0:fire:1d4']).toBe(1);
    expect.soft(sano.valori['tipo:tubo:piercing']).toBe(1);
    expect.soft(Object.keys(sano.valori).some(k => k.startsWith('danno non letto:tubo:'))).toBe(false);
    for (const formula of ['1', '1+1d4+1d4', '2+1d4']) {
        const originale = colpi.buildWeaponStrikeViews;
        const spia = vi.spyOn(colpi, 'buildWeaponStrikeViews').mockImplementation((...args) => {
            const dati = originale(...args);
            if (args[2].instanceId === 'tubo') dati.view.damage = formula;
            return dati;
        });
        try { expect.soft(misuraPG(pg).r.rossi.join()).toContain('/colpo/tubo/' + (formula[0] === '2' ? 'fisso' : 'dadi')); }
        finally { spia.mockRestore(); }
    }
});

it('R15 Inno di Coraggio, il banco richiede 1 → 2 per la cerbottana e +1 per il pugnale', () => {
    const pg = prepareCharacterUpdate({ ...bardo(), equipment: [equipaggia('Blowgun', 'tubo'), equipaggia('Dagger', 'lama')] });
    const attivo = prepareCharacterUpdate({ ...pg, activeEffects: [createActiveEffect(getEffectByName('Courageous Anthem')!, 'inno')] });
    const base = misuraPG(pg).valori;
    const r = new Risultato();
    const dopo = misuraSituazione(attivo, 'inno', r, opzioni.listOptionalRollModifiers(attivo), false);
    expect(base['damage:tubo']).toBe(1);
    expect(dopo['damage:lama'] - base['damage:lama']).toBe(1);
    const testo = caricaAtteso().classi.bard.situations.find(s => s.source === 'courageous-anthem')!.changes;
    const colla = prepareCharacterUpdate({ ...pg, equipment: [equipaggia('Glue Bomb (Lesser)', 'colla')] });
    const conInno = prepareCharacterUpdate({ ...colla, activeEffects: attivo.activeEffects });
    const bomba = new Risultato();
    const prima = misuraSituazione(colla, 'base', bomba, opzioni.listOptionalRollModifiers(colla), false);
    const poi = misuraSituazione(conInno, 'inno', bomba, opzioni.listOptionalRollModifiers(conInno), false);
    controllaEffetto('inno', testo, prima, poi, bomba);
    expect.soft(bomba.scarti()).toEqual([]);
    // Misura reale, poi prova sintetica indipendente sui due possibili guasti.
    expect.soft(dopo['damage:tubo']).toBe(2);
    controllaEffetto('inno', testo, base, dopo, r);
    expect.soft(r.scarti()).toEqual([]);
    const atteso = { ...dopo, 'damage:tubo': 2 };
    const sintetico = new Risultato();
    controllaEffetto('inno', testo, base, atteso, sintetico);
    expect.soft(sintetico.scarti()).toEqual([]);
    for (const k of ['damage:tubo', 'damage:lama']) {
        const guasto = new Risultato();
        controllaEffetto('inno', testo, base, { ...atteso, [k]: base[k] }, guasto);
        expect.soft(guasto.scarti()).toEqual(['inno/' + k + ' (1 → 0)']);
    }
    const copertura = new Risultato();
    controllaEffetto('inno', '+1 to damage rolls (testo non riconosciuto)', base, dopo, copertura);
    expect(copertura.scarti()).toContain('copertura/inno/damage:tubo (1 → 0)');
});

it('R12 un bonus ai TS contro freddo compare anche sul Pugno, salvo fonte preesistente', () => {
    const pg = createEmptyCharacter();
    const m = { id: 'gelo', name: 'Gelo', source: 'Gelo', bonus: 2, bonusType: 'status',
        selectors: ['all-saves', 'unarmed-attack'], conditions: ['origin:trait:cold'] };
    const base = misuraPG(pg).valori;
    const originale = opzioni.listOptionalRollModifiers;
    const spia = vi.spyOn(opzioni, 'listOptionalRollModifiers').mockImplementation((...args) => [...originale(...args), m]);
    try {
        const r = new Risultato();
        const prima = misuraPG(pg).valori;
        const dopo = misuraSituazione(pg, 'dopo', r, [m], false);
        expect(r.rossi).toEqual([]);
        controllaEffetto('freddo', '+2 status to saves against cold', prima, dopo, r);
        expect(r.rossi).toEqual([]);
        controllaEffetto('freddo', '+2 status to saves against cold', base, dopo, r);
        expect(r.rossi.join()).toMatch(/non previsto\/contro:colpo:fist-0:.*cold\|weapon:fist\|gelo/);
    } finally { spia.mockRestore(); }
});

it('R13 Moneta Valorosa, il +1 generale si cumula solo sugli altri Colpi e sulla magia', () => {
    const moneta = getEffectByName('Valorous Coin')!;
    const pg = prepareCharacterUpdate({ ...createEmptyCharacter(), equipment: [equipaggia('Longsword', 'spada')],
        activeEffects: [createActiveEffect(moneta, 'moneta', { choices: { [moneta.choices.find(c => c.weapon)!.flag]: 'spada' } })] });
    const dopo: Character = { ...pg, buffs: [...pg.buffs, { id: 'altro', name: 'Altro', selector: 'damage', type: 'circumstance', bonus: 1 }] };
    expect(misuraPG(pg).valori['buffDamage:spada']).toBe(1);
    const base = { 'buffDamage:spada': 1, 'buffDamage:fist-1': 0, 'spellDamage:raggio': 0 };
    const valori = { 'buffDamage:spada': 1, 'buffDamage:fist-1': 1, 'spellDamage:raggio': 1 };
    for (const n of [1, 2]) {
        const r = new Risultato();
        verificaSelettori('moneta', pg, dopo, base, { ...valori, 'buffDamage:spada': n }, r);
        expect.soft(r.rossi).toHaveLength(n - 1);
    }
});

function bardo() {
    return initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 11 });
}

function misuraPG(pg: Character, nome = 'base') {
    const r = new Risultato();
    const valori = misuraSituazione(pg, nome, r, [], false);
    return { valori, r };
}

it('R3 una carta con righe omonime deve conservare valore, tipo e fonte', () => {
    const pg = prepareCharacterUpdate({ ...bardo(), activeEffects: [createActiveEffect(getEffectByName('Rallying Anthem')!, 'inno')] });
    const leggi = (modifica: Partial<Character['buffs'][number]>) => {
        const r = new Risultato();
        verificaFonti({ ...pg, buffs: pg.buffs.map(b => b.selector === 'ac' ? { ...b, ...modifica } : b) }, 'carta', r);
        return r;
    };
    expect(leggi({}).rossi).toEqual([]);
    for (const guasto of [{ bonus: 2 }, { type: 'circumstance' as const }, { id: 'altra' }, { source: 'feat:altra' }])
        expect.soft(leggi(guasto).rossi.join()).toContain('/ac');
});

it('R4 la composizione richiede proprio l’effetto visibile sul Pugno', () => {
    const pg = bardo();
    const attivo = setSituationToggle(pg, BARD_COMPOSITION_TOGGLE, true);
    const base = misuraPG(pg).valori;
    const prova = () => {
        const { valori, r } = misuraPG(attivo, 'stato/composizione');
        verificaSelettori('stato/composizione', pg, attivo, base, valori, r);
        return r.rossi;
    };
    expect(prova()).toEqual([]);
    const originale = righe.getStrikeLine;
    const spia = vi.spyOn(righe, 'getStrikeLine').mockImplementation((...args) => ({ ...originale(...args), critSpecEffect: null }));
    try { expect(prova().join()).toContain('critSpec'); }
    finally { spia.mockRestore(); }
});

it('R7 la formula del Colpo perde o duplica il dado extra pur conservandone l’etichetta', () => {
    const arma = getWeapons().find(w => w.name === 'Dagger')!;
    const pg: Character = { ...createEmptyCharacter(), equipment: [{ id: arma.id, instanceId: 'lama', name: arma.name, bulk: 0,
        wielded: { hands: 1 }, customization: { extraDamage: [{ id: 'x', amount: '1d4', damageType: 'fire' }] } }] };
    const sano = misuraPG(pg);
    expect(sano.r.rossi).toEqual([]);
    expect(Object.keys(sano.valori).some(k => k.startsWith('extraDice:lama:') && k.endsWith('fire:1d4'))).toBe(true);
    for (const extra of ['', '+1d4+1d4']) {
        const originale = colpi.buildWeaponStrikeViews;
        const spia = vi.spyOn(colpi, 'buildWeaponStrikeViews').mockImplementation((...args) => {
            const dati = originale(...args);
            dati.view.damage = dati.view.damage.replace('+1d4', extra);
            return dati;
        });
        try { expect.soft(misuraPG(pg).r.rossi.join()).toContain('/colpo/lama/dadi'); }
        finally { spia.mockRestore(); }
    }
});

it('R2 una spunta di soli dadi o persistente sparisce dalla sola finestra del Colpo', () => {
    const pg: Character = { ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 18,
        feats: ['precise-debilitations', 'bloody-debilitation'].map(featId => ({ featId, level: 12, source: 'class' })),
        rogueDebilitations: ['precision-damage', 'bloody'] };
    const sano = misuraPG(pg);
    expect(sano.r.rossi).toEqual([]);
    expect.soft(Object.keys(sano.valori).some(k => k.startsWith('spunta:colpo:') && k.includes('2d6'))).toBe(true);
    expect.soft(Object.keys(sano.valori).some(k => k.startsWith('spunta:colpo:') && k.includes('3d6'))).toBe(true);
    for (const campo of ['dice', 'persistentRoll'] as const) {
        const originale = colpi.buildWeaponStrikeViews;
        const spia = vi.spyOn(colpi, 'buildWeaponStrikeViews').mockImplementation((...args) => {
            const dati = originale(...args);
            dati.view.optionalModifiers = dati.view.optionalModifiers?.filter(m => !m[campo]);
            return dati;
        });
        try { expect.soft(misuraPG(pg).r.rossi.join()).toContain('/spunte'); }
        finally { spia.mockRestore(); }
    }
});

function conMagie(prova: (pg: Character) => void) {
    const pg = bardo();
    const dati = stampa.getSpellPrintData(pg);
    const entry = dati.entries[0];
    const ref = (nome: string, rank: number) => {
        const spell = getSpells().find(s => s.name === nome)!;
        return { spell, baseRank: spell.rank, rank, heightened: rank > spell.rank };
    };
    const pain = ref('Phantom Pain', 3);
    const blocco = { ...entry.ranks[0], rank: 3, spells: [pain] };
    const testo = ref('Phantom Pain', 1);
    testo.spell = { ...testo.spell, id: 'testo', name: 'Test', damage: null,
        rawDescription: '<p>@Damage[1d6[fire]] or @Damage[1d8[cold]]</p>' };
    dati.entries = [
        { ...entry, ranks: [{ ...blocco, spells: [ref('Heal', 1), ref('Vital Beacon', 4), testo],
            preparedSlots: [{ index: 0, expended: false, miraculous: false, spell: pain }] }] },
        { ...entry, id: 'dedica', kind: 'archetype', ranks: [blocco] },
    ];
    dati.innate.rows = [{ spell: pain.spell, rank: 3, heightenedRank: 3, source: 'prova', uses: 1, maxUses: 1,
        displayUses: 1, displayMax: 1, isUnlimited: false, isConstant: false }];
    const spia = vi.spyOn(stampa, 'getSpellPrintData').mockReturnValue(dati);
    try { prova(pg); }
    finally { spia.mockRestore(); }
}

it('R5 Phantom Pain preparato, di archetipo e innato al rango tre tira 6d4', () => conMagie(pg => {
    const { r, valori } = misuraPG(pg);
    expect(r.rossi).toEqual([]);
    for (const fonte of ['class', 'dedica', 'innate:0']) {
        const chiave = 'spellDice:' + fonte + ':' + getSpells().find(s => s.name === 'Phantom Pain')!.id + ':3:0:mental';
        expect.soft(valori[chiave], chiave).toBe(6);
    }
}));

it('un danno che arriva dopo il lancio non prende l’Inno, e chi glielo dà è rosso', () => {
    const pg = bardo();
    const originale = stampa.getSpellPrintData, costruisci = finestra.buildSpellRollData;
    const cup = getSpells().find(s => s.name === 'Cup of Dust')!;
    const conCup = vi.spyOn(stampa, 'getSpellPrintData').mockImplementation(x => {
        const dati = originale(x);
        dati.entries = [{ ...dati.entries[0], ranks: [{ ...dati.entries[0].ranks[0], rank: 3, spells: [{ spell: cup, baseRank: 3, rank: 3, heightened: false }] }] }];
        return dati;
    });
    const testo = caricaAtteso().classi.bard.situations.find(s => s.source === 'courageous-anthem')!.changes;
    const inno = () => {
        const attivo = setSituationToggle(pg, BARD_COMPOSITION_TOGGLE, true);
        const prima = misuraPG(pg), dopo = misuraPG(attivo, 'inno');
        controllaEffetto('inno', testo, prima.valori, dopo.valori, dopo.r);
        return [...prima.r.rossi, ...dopo.r.rossi].filter(x => x.includes(cup.id)).join();
    };
    try {
        expect(inno()).toBe('');
        const conBonus = vi.spyOn(finestra, 'buildSpellRollData').mockImplementation(ctx => {
            const dati = costruisci(ctx);
            if (isToggleOn(ctx.character, BARD_COMPOSITION_TOGGLE)) dati.spellData.damage = '1d4+1';
            return dati;
        });
        try { expect(inno()).toContain(cup.id); } finally { conBonus.mockRestore(); }
        const alLancio = vi.spyOn(testi, 'getSpellTextRolls').mockImplementation(() => [{ damage: '1d4', kind: 'damage' }] as never);
        try { expect(inno()).toContain('/danno dopo il lancio (true → false)'); } finally { alLancio.mockRestore(); }
    } finally { conCup.mockRestore(); }
});

it('R6 Imposizione delle Mani distingue la cura della cavalcatura da quella ordinaria', () => {
    const spell = getSpells().find(s => s.name === 'Lay on Hands')!;
    const feat = getFeats().find(f => f.id === 'heal-mount')!;
    const campione = (level: number, featId?: string): Character => ({ ...createEmptyCharacter(), level,
        classId: getClassIdByName('Champion')!, feats: featId ? [{ featId, level: 8, source: 'class' }] : [] });
    const stampaOriginale = stampa.getSpellPrintData;
    const gruppi = vi.spyOn(stampa, 'getSpellPrintData').mockImplementation(pg => {
        const dati = stampaOriginale(pg);
        dati.focus.groups = [{ key: 'prova', spells: [spell], stats: getSpellcastingStats(pg) }];
        return dati;
    });
    try {
        for (const [lv, id, n] of [[14, feat.rawId!, 70], [8, feat.id, 40], [6, feat.id, undefined], [14, undefined, undefined]] as const) {
            const pg = campione(lv, id);
            const sano = misuraPG(pg);
            expect(sano.r.rossi).toEqual([]);
            const chiave = 'spellExtra:focus:prova:' + spell.id + ':' + Math.ceil(lv / 2) + ':cavalcatura:0:vitality';
            expect.soft(sano.valori[chiave]).toBe(n);
            for (const cura of n ? [undefined, '42 vitality'] : ['70 vitality']) {
                const originale = finestra.buildSpellRollData;
                const spia = vi.spyOn(finestra, 'buildSpellRollData').mockImplementation(ctx => {
                    const dati = originale(ctx);
                    dati.spellData.mountHealing = cura;
                    return dati;
                });
                try { expect.soft(misuraPG(pg).r.rossi.join()).toContain('/cavalcatura'); }
                finally { spia.mockRestore(); }
            }
        }
    } finally { gruppi.mockRestore(); }
});

const guasti: [string, string, (s: SpellRollData) => void][] = [
    ['R2', 'spunte', s => { s.optionalModifiers = s.optionalModifiers?.filter(m => !m.id.includes('courageous-anthem')); }],
    ['R6', 'cura', s => { if (s.healing) s.healing = '99d6'; }],
    ['R6', 'persistente', s => { if (s.conditionalPersistent) s.conditionalPersistent = []; }],
    ['R6', 'persistente/esito', s => { if (s.conditionalPersistent?.length) s.conditionalPersistent[0].on = 'criticalHit'; }],
    ['R6', 'passi', s => { if (s.healingSteps) s.healingSteps[2] = '99d8'; }],
    ['R6', 'alternative', s => { if (s.textRolls) s.textRolls.pop(); }],
    ['R6', 'danno', s => { if (s.spellId === 'testo') s.damage = undefined; }],
];
for (const [id, campo, guasto] of guasti) {
    it(id + ' modifica soltanto la finestra della magia, ' + campo, () => conMagie(pg => {
        const originale = finestra.buildSpellRollData;
        const spia = vi.spyOn(finestra, 'buildSpellRollData').mockImplementation(ctx => {
            const dati = originale(ctx);
            guasto(dati.spellData);
            return dati;
        });
        try { expect(misuraPG(pg).r.rossi.join()).toContain('/' + campo.split('/')[0]); }
        finally { spia.mockRestore(); }
    }));
}

it('N1 segnala la perdita di statusDamage anche quando mancano entrambe le letture', () => {
    const r = new Risultato();
    const base = { 'ability:dexterity:pugno': 4, 'damage:pugno': 4, 'buffDamage:pugno': 0 };
    verificaPenalita('clumsy', base, { ...base, 'damage:pugno': 2, 'buffDamage:pugno': -2 }, r);
    expect(r.scarti().join()).toContain('statusDamage:pugno');
});

it('N1 Thief con Maldestro 2, il banco esige il passaggio a For anche nel dettaglio dei danni', () => {
    const pg = createEmptyCharacter();
    const c = { ...pg, classId: getClassIdByName('Rogue')!, classSpecializationId: 'racket_thief', classKeyAbility: 'dex' as const,
        abilityScores: { ...pg.abilityScores, str: 16, dex: 18 } };
    const base = misuraPG(c).valori;
    const { valori, r } = misuraPG({ ...c, conditions: [{ id: 'clumsy', value: 2 }] });
    expect.soft(valori['damage:fist-0'] - base['damage:fist-0']).toBe(-1);
    verificaPenalita('clumsy', base, valori, r, c);
    expect.soft(r.scarti()).toEqual([]);
    const guasto = new Risultato();
    verificaPenalita('clumsy', base, { ...valori, 'damage:fist-0': base['damage:fist-0'] - 2 }, guasto, c);
    expect(guasto.rossi.join()).toContain('/penalità/damage:fist-0');
    const perse = new Risultato();
    delete base['statusDamage:fist-0'];
    delete valori['statusDamage:fist-0'];
    verificaPenalita('clumsy', base, valori, perse, c);
    expect(perse.scarti().join()).toContain('copertura/clumsy/penalità/statusDamage:fist-0');
});

it('N1 richiede la penalità al danno Des anche a zero e conserva Indebolito sulla Forza', () => {
    const base = { 'ability:dexterity:pugno': 0, 'damage:pugno': 0, 'buffDamage:pugno': 0, 'statusDamage:pugno': 0,
        'ability:strength:mazza': 3, 'damage:mazza': 3, 'buffDamage:mazza': 0, 'statusDamage:mazza': 0 };
    for (const [nome, n] of [['clumsy', -2], ['encumbered', -1]] as const) {
        const r = new Risultato();
        verificaPenalita(nome, base, { ...base, 'damage:pugno': n, 'buffDamage:pugno': n, 'statusDamage:pugno': n }, r);
        expect.soft(r.scarti()).toEqual([]);
        const guasto = new Risultato();
        verificaPenalita(nome, base, base, guasto);
        expect.soft(guasto.rossi).toHaveLength(3);
    }
    const forza = new Risultato();
    verificaPenalita('enfeebled', base, { ...base, 'damage:mazza': 1, 'buffDamage:mazza': -2, 'statusDamage:mazza': -2 }, forza);
    expect(forza.rossi).toEqual([]);
});

it('R8 ogni fonte magica segue le condizioni della propria caratteristica', () => {
    const base = { spellAttack: 10, spellDC: 20, 'windowAbility:int:dedica': 1, 'windowAbility:dex:innato': 1,
        'windowAttack:dedica': 8, 'windowDC:dedica': 18, 'windowAttack:innato': 7, 'windowDC:innato': 17 };
    for (const nome of ['frightened', 'stupefied']) {
        const dopo = { ...base, spellAttack: 8, spellDC: 18, 'windowAttack:dedica': 6, 'windowDC:dedica': 16 };
        const r = new Risultato();
        verificaPenalita(nome, base, dopo, r);
        expect.soft(r.rossi).toHaveLength(nome === 'frightened' ? 2 : 0);
        const inverso = new Risultato();
        verificaPenalita(nome, base, { ...dopo, 'windowAttack:innato': 5, 'windowDC:innato': 15 }, inverso);
        expect.soft(inverso.rossi).toHaveLength(nome === 'frightened' ? 0 : 2);
    }
});

it('B1 R11 legge più clausole, TS singoli e Percezione, esclude il bersaglio', () => {
    const base = { will: 5, reflex: 3, fortitude: 6, perception: 4 };
    const testo = '-2 status to Will saves against fear; +1 circumstance to Perception checks against illusions';
    const dopo = { ...base, 'contro:will:fear': -2, 'contro:perception:illusion': 1 };
    const r = new Risultato();
    expect.soft(controllaEffetto('paura', testo, base, dopo, r)).toBe(2);
    expect.soft(r.rossi).toEqual([]);
    const guasto = new Risultato();
    controllaEffetto('paura', testo, base, base, guasto);
    expect.soft(guasto.rossi.join()).toContain('contro:perception:illusion');
    const altro = new Risultato();
    controllaEffetto('watch-your-back', 'for 1 minute it gets +2 status to Perception against you and -2 status to Will saves against fear', base, base, altro);
    controllaEffetto('altro', "target takes -2 status to Will saves against fear; +2 status to Perception against you; -1 circumstance to that creature's saves against that spell", base, base, altro);
    expect.soft(altro.rossi).toEqual([]);
});

it('R11 distingue alleati, pronomi e clausole del PG nella stessa frase', () => {
    const base = { will: 5, reflex: 3 };
    const r = new Risultato();
    for (const testo of ['allies within 30 ft +1 circumstance to Will save against it, +2 if from an undead',
        'allies gain +1 to Will saves against fear', '+1 to Will saves against it']) {
        expect.soft(controllaEffetto('alleati', testo, base, base, r)).toBe(0);
    }
    for (const testo of ['target takes -1 to Will saves against fear, you gain +2 to Reflex saves against fire',
        '+2 to Reflex saves against fire and the target takes -1 to Will saves against fear']) {
        expect.soft(controllaEffetto('mista', testo, base, { ...base, 'contro:reflex:fire': 2 }, r)).toBe(1);
    }
    expect(r.rossi).toEqual([]);
});

it('R11 comprende il PG nel soggetto condiviso con gli alleati', () => {
    const base = { will: 5 };
    for (const soggetto of ['You and allies', 'You and your allies', 'You and all allies in the area']) {
        const testo = soggetto + ' gain +1 to Will saves against fear';
        const r = new Risultato();
        expect.soft(controllaEffetto('paura', testo, base, { ...base, 'contro:will:fear': 1 }, r)).toBe(1);
        expect.soft(r.scarti()).toEqual([]);
        const guasto = new Risultato();
        controllaEffetto('paura', testo, base, { will: 6 }, guasto);
        expect.soft(guasto.scarti()).toEqual(['paura/ordinario/will (5 → 6)', 'paura/contro:will:fear (1 → undefined)']);
    }
});

it('R11 il possessivo non interrompe il bonus tra un TS specifico e Percezione in entrambi gli ordini', () => {
    const base = { will: 5, perception: 5, reflex: 3, fortitude: 6, 'skill:stealth': 4 };
    const volonta = 'your Will saves against fear';
    const percezione = 'your Perception checks against cold';
    for (const [prima, seconda, presente, mancante] of [
        [volonta, percezione, 'contro:will:fear', 'contro:perception:cold'],
        [percezione, volonta, 'contro:perception:cold', 'contro:will:fear'],
        [percezione, 'your Reflex saving throw against fire', 'contro:perception:cold', 'contro:reflex:fire'],
        [percezione, 'your Fortitude save against poison', 'contro:perception:cold', 'contro:fortitude:poison'],
        [percezione, 'your Stealth checks against fire', 'contro:perception:cold', 'contro:skill:stealth:fire'],
    ]) {
        const testo = 'You gain a +1 status bonus to ' + prima + ' and ' + seconda + ' and your allies gain +2 to Will saves against fire.';
        const r = new Risultato();
        expect.soft(controllaEffetto('due', testo, base, { ...base, [presente]: 1 }, r)).toBe(2);
        expect.soft(r.scarti()).toEqual(['due/' + mancante + ' (1 → undefined)']);
        const completo = new Risultato();
        controllaEffetto('due', testo, base, { ...base, [presente]: 1, [mancante]: 1 }, completo);
        expect.soft(completo.scarti()).toEqual([]);
    }
});

it('C1 segnala il soggetto condiviso con qualifiche non gestite e giudica le altre clausole', () => {
    const base = { 'damage:lama': 1, will: 5, reflex: 3 };
    for (const soggetto of ['you and allies within 30 feet', 'you and affected allies']) {
        const testo = soggetto + ' gain +1 to damage rolls and Will saves against fear; you gain +2 to Reflex saves against fire';
        const r = new Risultato();
        expect.soft(controllaEffetto('gruppo', testo, base, { ...base, 'contro:reflex:fire': 2 }, r)).toBe(1);
        expect.soft(r.mancanti).toEqual(['gruppo/non giudicato/' + soggetto]);
        expect.soft(r.scarti()).toEqual([]);
    }
});

it('R11 conserva il valore per i danni e i tre TS nella descrizione dell’Inno e dopo your', () => {
    const base = { 'attack:lama': 7, 'damage:lama': 2, 'statusDamage:lama': 0, will: 5, reflex: 3, fortitude: 6 };
    const dopo = { ...base, 'attack:lama': 8, 'damage:lama': 3, 'statusDamage:lama': 1, 'contro:will:fear': 1, 'contro:reflex:fear': 1, 'contro:fortitude:fear': 1 };
    for (const testo of [getSpells().find(s => s.name === 'Courageous Anthem')!.description,
        '+1 status to attack rolls, your damage rolls and saves against fear']) {
        const r = new Risultato();
        expect.soft(controllaEffetto('inno', testo, base, dopo, r)).toBe(5);
        expect.soft(r.scarti()).toEqual([]);
        const guasto = new Risultato();
        controllaEffetto('inno', testo, base, { ...dopo, 'contro:will:fear': 0 }, guasto);
        expect.soft(guasto.scarti()).toEqual(['inno/contro:will:fear (1 → 0)']);
    }
});

it('R11 conserva il bonus dell’Inno attraverso le virgole', () => {
    const r = new Risultato();
    controllaEffetto('inno', '+1 status to attack rolls, damage rolls and saves against fear', {}, {}, r);
    expect(r.rossi.filter(v => v.includes('/contro:'))).toHaveLength(3);
});

it('N2 riconosce i singolari in s e i plurali regolari del lessico dei tratti', () => {
    const r = new Risultato();
    controllaEffetto('tratti', '+1 to Will saves against darkness; +2 to Will saves against hexes', {},
        { 'contro:will:darkness': 1, 'contro:will:hex': 2 }, r);
    expect(r.rossi).toEqual([]);
});

it('N2 segnala plurali ignoti e accetta la numerazione a tre cifre del piano', () => {
    const r = new Risultato();
    controllaEffetto('ignoto', '+1 to Will saves against unknowns', {}, { 'contro:will:unknowns': 1 }, r);
    expect.soft(r.rossi.join()).toContain('plurale non gestito/unknowns');
    const t = caricaAtteso().classi.bard;
    const valida = (id: string) => validaTabellaClasse({ ...t, situationDeltasByCharacter: { [id]: { 'stato/x': {} } } });
    expect.soft(valida('bard-100')).toEqual([]);
    expect.soft(valida('champion-01').join()).toContain('copione di altra classe');
    expect.soft(valida('bard-1')).not.toEqual([]);
});

it('R12 un destinatario extra è rosso solo se la spunta è nuova', () => {
    const base = { will: 5, reflex: 3, fortitude: 6, perception: 4 };
    for (const preesistente of [false, true]) {
        const r = new Risultato();
        const prima = { ...base };
        const dopo = { ...base };
        const m = { id: 'm', name: 'M', source: 'M', bonus: 2, bonusType: 'status', conditions: ['item:trait:cold'] };
        if (preesistente) misuraSpunte(createEmptyCharacter(), prima, [{ ...m, selectors: ['perception'] }], 'base', r);
        misuraSpunte(createEmptyCharacter(), dopo, [{ ...m, selectors: ['all-saves', 'perception'] }], 'dopo', r);
        controllaEffetto('freddo', '+2 status to saves against cold', prima, dopo, r);
        expect.soft(r.rossi.some(x => x.includes('perception'))).toBe(!preesistente);
    }
});

it('R10 i selettori magici, a distanza e Des non autorizzano il Pugno di Forza', () => {
    const pg = createEmptyCharacter();
    const base = { 'attack:pugno': 6, 'attackAbility:str:pugno': 1, 'ranged:pugno': 0, 'unarmed:pugno': 1 };
    for (const selector of ['spell-attack', 'impulse-attack', 'ranged-attack', 'dex-attack', 'unarmed-attack', 'melee-attack'] as const) {
        const r = new Risultato();
        verificaSelettori('carta', pg, { ...pg, buffs: [{ id: 'a', name: 'A', selector, type: 'status', bonus: 1 }] },
            base, { ...base, 'attack:pugno': 7 }, r);
        expect.soft(r.rossi).toHaveLength(['unarmed-attack', 'melee-attack'].includes(selector) ? 0 : 1);
    }
});

it('R13 cumula per tipo e filtra i tratti del Colpo anche con un bonus già presente', () => {
    const buff = { id: 'a', name: 'A', selector: 'damage' as const, type: 'circumstance' as const, bonus: 2 };
    const pg = { ...createEmptyCharacter(), buffs: [buff] };
    const stato = { ...buff, id: 'b', type: 'status' as const, bonus: 1 };
    const nuovo = { ...pg, buffs: [buff, stato, { ...stato, id: 'c', bonus: 3, weaponTraits: ['agile'] }] };
    const base = { 'trait:pugno:agile': 1, 'buffDamage:pugno': 2, 'buffDamage:mazza': 2, 'spellDamage:raggio': 2,
        'statusDamage:pugno': 0, 'statusDamage:mazza': 0 };
    for (const n of [1, 2]) {
        const r = new Risultato();
        verificaSelettori('inno', pg, nuovo, base, { ...base, 'buffDamage:pugno': 5, 'buffDamage:mazza': 2 + n, 'spellDamage:raggio': 2 + n,
            'statusDamage:pugno': 3, 'statusDamage:mazza': 1 }, r);
        expect.soft(r.rossi).toHaveLength(n === 1 ? 0 : 2);
    }
});

it('confronta il tiro con il dettaglio anche se sono guasti solo la CD e il danno della finestra', () => {
    const bardo = initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 5 });
    const magia = getSpells().find(s => s.rank === 1 && s.traditions.includes('occult') && /^\d+d\d+ [a-z]+$/.test(s.damage ?? '') && !s.healingOnly)!;
    const pg = { ...bardo, spellcasting: { ...bardo.spellcasting!, knownSpells: [magia.id] } };
    const sano = new Risultato();
    const prima = misuraSituazione(pg, 'base', sano, [], false);
    expect(sano.scarti()).toEqual([]);
    expect(Object.keys(prima)).toContain('spellDamage:class:' + magia.id + ':1');
    const originale = finestra.buildSpellRollData;
    const spia = vi.spyOn(finestra, 'buildSpellRollData').mockImplementation(ctx => {
        const dati = originale(ctx);
        if (ctx.spell.id === magia.id) {
            dati.spellData.spellDC++;
            dati.spellData.damage = '99d12 fire';
        }
        return dati;
    });
    try {
        const guasto = new Risultato();
        misuraSituazione(pg, 'prova', guasto, [], false);
        expect(guasto.rossi).toEqual(expect.arrayContaining([expect.stringContaining('/CD ('), expect.stringContaining('/danno (')]));
    } finally { spia.mockRestore(); }
});

it('scopre il danno mancante sulla magia anche se il Colpo aumenta', () => {
    const prima = { 'damage:arco': 2, 'statusDamage:arco': 0, 'spellDamage:raggio': 3 };
    for (const bonus of [0, 1, 2]) {
        const r = new Risultato();
        controllaEffetto('eco', '+1 status to damage rolls', prima,
            { 'damage:arco': 3, 'statusDamage:arco': 1, 'spellDamage:raggio': 3 + bonus }, r);
        expect.soft(r.scarti()).toHaveLength(bonus === 1 ? 0 : 1);
    }
});

it('nessuna differenza vieta anche una componente sparita o aggiunta', () => {
    const r = new Risultato();
    controllaEffetto('eco', 'none', { 'tipo:arco:fire': 1 }, { 'tipo:arco:cold': 1 }, r);
    expect(r.scarti()).toHaveLength(2);
});

it('preserva dadi, tipo, cura e persistente anche se il totale diretto coincide', () => {
    const prima = partiMagia('a', '2d6+3 fire + 1d4 persistent acid');
    const dopo = partiMagia('a', '2d6+3 cold + 2d4 persistent acid');
    const r = new Risultato();
    verificaDifferenze('incantesimo', {}, prima, dopo, r);
    expect(r.rossi.join(' ')).toContain('fire');
    expect(r.rossi.join(' ')).toContain('cold');
    expect(r.rossi.join(' ')).toContain('persistent acid');
    expect(partiMagia('a', '2d6+3', true)).not.toHaveProperty('spellDamage:a');
    expect(partiMagia('a', '1d4-2 fire')['spellDamage:a']).toBe(-2);
});

it('il delta è chiuso e un numero mai misurato non vale zero', () => {
    const r = new Risultato();
    verificaDifferenze('effetto', { ac: 1, assente: 0 }, { ac: 12, will: 3 }, { ac: 13, will: 4 }, r);
    expect(r.rossi).toEqual(['effetto/delta/will (3 → 4)', 'effetto/delta/assente (misura presente → undefined)']);
});

it('lo schema accetta la dichiarazione vuota e rifiuta delta non numerici', () => {
    const t = caricaAtteso().classi.bard;
    const prova = (delta: unknown) => validaTabellaClasse({
        ...t, situationDeltas: { 'condizione/hidden': delta },
        situations: t.situations.map(s => ({ ...s, delta })),
    });
    expect(prova({})).toEqual([]);
    expect(prova({ 'contro:will:cold': 2 })).toEqual([]);
    expect(prova({ ac: '2' }).length).toBeGreaterThan(1);
});

it('il selettore di una sola abilità non autorizza un altro aumento', () => {
    const prima = createEmptyCharacter();
    const base = { 'skill:athletics': 3, 'skill:stealth': 4 };
    const r = new Risultato();
    verificaSelettori('carta', prima, { ...prima, buffs: [
        { id: 'a', name: 'A', bonus: 1, selector: 'skill-athletics', type: 'status' },
    ] }, base, { 'skill:athletics': 4, 'skill:stealth': 5 }, r);
    expect(r.rossi).toEqual(['carta/invariato/skill:stealth (4 → 5)']);
});

it('anche senza delta numerico un bonus non può sostituire un tipo o alterare il fisso di nascosto', () => {
    const pg = createEmptyCharacter();
    const r = new Risultato();
    verificaSelettori('carta', pg, pg,
        { 'damage:a': 1, 'buffDamage:a': 0, ...partiMagia('a', '1d4 cold') },
        { 'damage:a': 2, 'buffDamage:a': 0, ...partiMagia('a', '1d4 fire') }, r);
    expect(r.rossi.join(' ')).toContain('fisso/damage:a');
    expect(r.rossi.join(' ')).toContain('cold');
    expect(r.rossi.join(' ')).toContain('fire');
});

it('un bonus contro un tratto deve arrivare a tutti e soli i tiri indicati', () => {
    const prima = { fortitude: 12, will: 11, reflex: 10 };
    for (const selectors of [['all-saves'], ['will']]) {
        const r = new Risultato();
        const dopo = { ...prima };
        misuraSpunte(createEmptyCharacter(), dopo, [{
            id: 'nebbia', name: 'Nebbia', source: 'Nebbia', bonus: 2, bonusType: 'status', selectors, conditions: ['item:trait:cold'],
        }], 'prova', r);
        controllaEffetto('prova', '+2 status to saves against cold', prima, dopo, r);
        expect(r.scarti()).toHaveLength(selectors[0] === 'will' ? 2 : 0);
    }
});

it('la penalità alla Forza riguarda anche il Colpo con modificatore zero', () => {
    const base = { 'ability:strength:a': 0, 'damage:a': 0, 'buffDamage:a': 0, 'statusDamage:a': 0 };
    const r = new Risultato();
    verificaPenalita('condizione/enfeebled', base, { ...base, 'damage:a': -2, 'buffDamage:a': -2, 'statusDamage:a': -2 }, r);
    expect(r.scarti()).toEqual([]);
    verificaPenalita('condizione/enfeebled', base, base, r);
    expect(r.scarti()).toHaveLength(3);
});

it('una condizione senza delta non cambia il tipo di danno né un tiro ordinario', () => {
    const r = new Risultato();
    verificaPenalita('condizione/hidden', { 'tipo:a:fire': 1, reflex: 3 }, { 'tipo:a:cold': 1, reflex: 4 }, r);
    expect(r.scarti()).toHaveLength(3);
});
