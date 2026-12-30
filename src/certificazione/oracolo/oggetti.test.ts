// Oggetti dell'oracolo: attesi calcolati a mano dai manuali, non dall'app.
// Player Core (PC) p. 271-272 armature (penalità, Forza, tratti, metallo), p. 282-283 tratti delle armi, p. 404 CA e TS;
// GM Core (GMC) p. 224-227 rune dell'armatura, p. 236-239 rune delle armi; Treasure Vault (TV) p. 8 ponderous e hindering;
// Archives of Nethys (GM Core con le errata) dove il .txt e il JSON divergono (correttivo 1 della #823).
import { describe, expect, it } from 'vitest';
import { calcola, esitoDi, PUGNO } from './calcola';
import { copre, mascheraTalento, opzioniArma, opzioniPugno, predicatoARiposo } from './maschera';
import { armaDaiDati, armaturaDaiDati, facceConPresa, normalizzaRuna, penalitaProva, penalitaVelocita, specializzazioneArmatura } from './oggetti';
import { modificatoreDanno, type Contesto } from './profili';
import { variazioni } from './situazioni';
import type { Arma, Armatura, Esito, Scelte } from './tipi';

const QUATTRO = ['dex', 'con', 'wis', 'int'] as const;

it('Deadly Simplicity cambia solo il dado base della prediletta, il tratto a due mani lo sostituisce', () => {
    const staff = armaDaiDati('staff');
    expect(facceConPresa(staff, false, ['staff'])).toBe(4);
    expect(facceConPresa(staff, true, ['dagger'])).toBe(4);
    expect(facceConPresa(staff, true, ['staff'])).toBe(6);
    expect(facceConPresa({ ...staff, dueMani: true }, true, ['staff'])).toBe(8);
    expect(facceConPresa(PUGNO, true, ['fist'])).toBe(6);
    expect(facceConPresa({ ...PUGNO, dado: 6 }, true, ['fist'])).toBe(6);
});

it('specializzazione delle armature dalla soglia del privilegio, con la potenza e solo nei gruppi previsti', () => {
    const situazioni = [{ source: 'armor-expertise', from: 11 }];
    const media = armaturaDaiDati('breastplate', { potenza: 2 });
    expect(specializzazioneArmatura(media, 10, situazioni)).toBeUndefined();
    expect(specializzazioneArmatura(media, 11, [])).toBeUndefined();
    expect(specializzazioneArmatura(media, 11, situazioni)).toEqual({ chiave: 'resistance:slashing', valore: 3 });
    expect(specializzazioneArmatura({ ...media, categoria: 'light' }, 11, situazioni)).toBeUndefined();
    expect(specializzazioneArmatura(armaturaDaiDati('chain-mail'), 11, situazioni)).toEqual({ chiave: 'resistance:critical-hits', valore: 4 });
    expect(specializzazioneArmatura(armaturaDaiDati('splint-mail'), 11, situazioni)).toEqual({ chiave: 'resistance:piercing', valore: 2 });
    expect(specializzazioneArmatura(armaturaDaiDati('coral-armor'), 11, situazioni)).toEqual({ chiave: 'resistance:precision', valore: 3 });
    expect(specializzazioneArmatura(armaturaDaiDati('hide-armor'), 11, situazioni)).toEqual({ chiave: 'resistance:bludgeoning', valore: 1 });
});

/** Ladro Thief: al 1° For +1, Des +4, Cos +2, Int +1, Sag +1, Car 0 (calcola.test.ts) */
const thief = (extra: Partial<Scelte> = {}): Scelte => ({
    classe: 'rogue', sottoclasse: 'Thief', livello: 20,
    aumenti: { stirpe: ['dex', 'con'], background: ['dex', 'int'], classe: 'dex', liberi: ['dex', 'con', 'wis', 'str'],
        livelli: { 5: [...QUATTRO], 10: [...QUATTRO], 15: [...QUATTRO], 20: [...QUATTRO] } },
    abilitaIniziali: ['acrobatics', 'deception'], abilitaInt: {}, aumentiAbilita: {},
    abilitaSottoclasse: [], talenti: [], colpi: { fist: PUGNO }, ...extra,
});

/** Ladro Ruffian forte: al 1° For +4, Des +2, Cos +2, Sag +1 (quattro aumenti a For: stirpe, background, classe, liberi) */
const ruffian = (extra: Partial<Scelte> = {}): Scelte => ({
    ...thief(), sottoclasse: 'Ruffian',
    aumenti: { stirpe: ['str', 'con'], background: ['str', 'dex'], classe: 'str', liberi: ['str', 'dex', 'con', 'wis'], livelli: {} },
    abilitaIniziali: [], ...extra,
});

/** Bardo: al 1° Car +3, Cos +2, Des +2, Sag +1, Int +1, For 0 */
const bardo = (extra: Partial<Scelte> = {}): Scelte => ({
    classe: 'bard', sottoclasse: 'Maestro', livello: 1,
    aumenti: { stirpe: ['cha', 'con'], background: ['con', 'dex'], classe: 'cha', liberi: ['cha', 'dex', 'wis', 'int'], livelli: {} },
    abilitaIniziali: [], abilitaInt: {}, aumentiAbilita: {}, abilitaSottoclasse: [], talenti: [], colpi: { fist: PUGNO }, ...extra,
});

const valori = (e: Record<string, Esito>, chiavi: string[]) =>
    Object.fromEntries(chiavi.map(k => [k, e[k]?.tipo === 'giudicata' ? e[k].valore : e[k]?.tipo ?? 'assente']));

const ABILITA_FD = ['skill:acrobatics', 'skill:athletics', 'skill:stealth', 'skill:thievery'];

describe('armature dai JSON grezzi', () => {
    it('full plate e chain shirt: statistiche della tabella del PC (p. 273)', () => {
        expect(armaturaDaiDati('full-plate')).toMatchObject({ categoria: 'heavy', bonus: 6, limiteDes: 0, penalitaProva: -3,
            penalitaVelocita: -10, forza: 4, tratti: ['bulwark'], gruppo: 'plate' });
        expect(armaturaDaiDati('chain-shirt')).toMatchObject({ categoria: 'light', bonus: 2, limiteDes: 3, penalitaProva: -1,
            penalitaVelocita: 0, forza: 1, tratti: ['flexible', 'noisy'] });
        expect(armaturaDaiDati('explorers-clothing')).toMatchObject({ categoria: 'unarmored', bonus: 0, limiteDes: 5, forza: null });
        expect(armaturaDaiDati('explorers-clothing').ignoto).toBeUndefined();
    });
    it('una bardatura (categoria fuori dal PC) non rompe il calcolo: CA fuori dominio, il resto giudicato (R8)', () => {
        const bardatura = armaturaDaiDati('light-barding');
        expect(bardatura.ignoto).toMatch(/categoria light-barding/);
        const { esiti } = calcola(thief({ armatura: bardatura }), 1);
        expect([esiti.ac.tipo, esiti.maxHP.tipo, esiti['attack:fist'].tipo, esiti.classDC.tipo]).toEqual(['fuori dominio', 'giudicata', 'giudicata', 'giudicata']);
    });
});

describe('penalità d’armatura (PC p. 271)', () => {
    it('armatura pesante senza la Forza minima: −3 alle abilità di For e Des, −10 piedi', () => {
        // Thief al 1° con full plate: CA 10 + Des 0 (limite 0) + pesante non addestrato 0 + 6 = 16
        const { esiti } = calcola(thief({ armatura: armaturaDaiDati('full-plate') }), 1);
        expect(valori(esiti, ['ac', ...ABILITA_FD, 'skill:arcana', 'skill:undead-lore', 'speed'])).toEqual({
            ac: 16,
            // addestrate: 1 + 2 + Des 4 = 7, poi −3; Atletica non addestrata: For 1 − 3
            'skill:acrobatics': 4, 'skill:athletics': -2, 'skill:stealth': 4, 'skill:thievery': 4,
            // Int: nessuna penalità
            'skill:arcana': 1, 'skill:undead-lore': 4,
            speed: 15,
        });
    });
    it('armatura pesante con la Forza minima: nessuna penalità di prova, Velocità −5', () => {
        // Ruffian con For +4 = Forza di full plate: Atletica non addestrata 0 + For 4
        const { esiti } = calcola(ruffian({ armatura: armaturaDaiDati('full-plate') }), 1);
        expect(valori(esiti, ['ac', ...ABILITA_FD, 'speed'])).toEqual({
            ac: 16, 'skill:acrobatics': 2, 'skill:athletics': 4, 'skill:stealth': 5, 'skill:thievery': 2, speed: 20 });
    });
    it('una prova con il tratto attacco è esente; le Sapienze no che non sono di For o Des', () => {
        const piastre = armaturaDaiDati('full-plate');
        // Sfuggire con Acrobazia ha il tratto attacco (Escape, PC p. 416 secondo l'indice): niente penalità
        expect(penalitaProva(piastre, 'acrobatics', 1, { attacco: true })).toBe(0);
        expect(penalitaProva(piastre, 'acrobatics', 1)).toBe(-3);
        expect(penalitaProva(piastre, 'athletics', 1, { attacco: true })).toBe(0);
        expect(penalitaProva(piastre, 'undead-lore', 1)).toBe(0);
        expect(penalitaProva(piastre, 'athletics', 4)).toBe(0);
    });
    it('flexible e noisy: chain shirt toglie la penalità ad Acrobazia e Atletica, la tiene su Furtività anche con la Forza', () => {
        // Thief For +1 = Forza della chain shirt: resta solo Furtività −1 (noisy). CA 10 + 3 (limite) + 3 + 2 = 18
        const forte = calcola(thief({ armatura: armaturaDaiDati('chain-shirt') }), 1).esiti;
        expect(valori(forte, ['ac', ...ABILITA_FD])).toEqual({
            ac: 18, 'skill:acrobatics': 7, 'skill:athletics': 1, 'skill:stealth': 6, 'skill:thievery': 7 });
        // Bardo For 0 < 1: Furtività e Latrocinio −1, Acrobazia e Atletica salve (flexible). Furtività: 0 + Des 2 − 1
        const debole = calcola(bardo({ armatura: armaturaDaiDati('chain-shirt') }), 1).esiti;
        expect(valori(debole, ['ac', ...ABILITA_FD])).toEqual({
            ac: 17, 'skill:acrobatics': 2, 'skill:athletics': 0, 'skill:stealth': 1, 'skill:thievery': 1 });
    });
    it('penalità di Velocità: −10 → −5 e −5 → 0 con la Forza; minimo 5 piedi anche da Ingombrato', () => {
        const piastre = armaturaDaiDati('full-plate');
        expect([penalitaVelocita(piastre, 3), penalitaVelocita(piastre, 4)]).toEqual([-10, -5]);
        const pelle = armaturaDaiDati('hide-armor');
        expect([penalitaVelocita(pelle, 1), penalitaVelocita(pelle, 2)]).toEqual([-5, 0]);
        // Armatura di prova con −15 piedi: 25 − 15 = 10, e Ingombrato (−10, minimo 5) cambia solo di 5
        const pesantissima: Armatura = { categoria: 'heavy', bonus: 6, limiteDes: 0, penalitaProva: 0, penalitaVelocita: -15, forza: 9, tratti: [] };
        const c = calcola(thief({ armatura: pesantissima }), 1);
        expect(valori(c.esiti, ['speed'])).toEqual({ speed: 10 });
        expect(variazioni('encumbered', 1, ['speed'], c.contesto).speed).toMatchObject({ tipo: 'giudicata', valore: -5 });
    });
    it('ponderous (TV p. 8): −1 all’iniziativa con la Forza, altrimenti la penalità di prova se peggiore', () => {
        const pesante: Armatura = { categoria: 'heavy', bonus: 6, limiteDes: 0, penalitaProva: -3, penalitaVelocita: -10, forza: 4, tratti: ['ponderous'] };
        // Thief al 1°: iniziativa 1 + 2 + Sag 1 + 2 (esperto in Percezione) = 6
        expect(valori(calcola(thief({ armatura: pesante }), 1).esiti, ['initiative'])).toEqual({ initiative: 3 });
        // Ruffian For 4: anche lui esperto in Percezione con Sag 1, quindi 6, e solo −1
        expect(valori(calcola(ruffian({ armatura: pesante }), 1).esiti, ['initiative'])).toEqual({ initiative: 5 });
    });
    it('hindering (TV Remastered p. 8): −5 piedi in più, anche quando la Forza riduce la penalità', () => {
        // lamellar breastplate di prova: −5 piedi, Forza +3
        const lenta: Armatura = { categoria: 'medium', bonus: 4, limiteDes: 1, penalitaProva: -2, penalitaVelocita: -5, forza: 3, tratti: ['hindering'] };
        // Ruffian For 4 ≥ 3: la penalità dell'armatura va a 0, resta il −5 di hindering; nessuna penalità di prova
        const forte = calcola(ruffian({ armatura: lenta }), 1).esiti;
        expect(valori(forte, ['speed', 'skill:athletics', 'ac'])).toEqual({ speed: 20, 'skill:athletics': 4, ac: 10 + 1 + 3 + 4 });
        // Thief For 1: −5 dell'armatura e −5 di hindering
        expect(valori(calcola(thief({ armatura: lenta }), 1).esiti, ['speed'])).toEqual({ speed: 15 });
    });
    it('armatura leggera senza penalità: abilità e Velocità giudicate e invariate (riscrive il vecchio C2)', () => {
        const leggera: Armatura = { categoria: 'light', bonus: 1, limiteDes: 4, penalitaProva: 0, penalitaVelocita: 0, forza: null, tratti: [] };
        const { esiti } = calcola(thief({ armatura: leggera }), 1);
        expect(valori(esiti, [...ABILITA_FD, 'speed', 'ac'])).toEqual({
            'skill:acrobatics': 7, 'skill:athletics': 1, 'skill:stealth': 7, 'skill:thievery': 7, speed: 25, ac: 18 });
    });
});

describe('rune dell’armatura', () => {
    it('runa resiliente a ogni grado: +1/+2/+3 d’oggetto ai TS, non alla Percezione (GMC p. 226)', () => {
        // Thief al 1°: Tempra 5, Riflessi 9, Volontà 6, Percezione 6
        for (const r of [0, 1, 2, 3]) {
            const { esiti } = calcola(thief({ armatura: armaturaDaiDati('explorers-clothing', { resilienza: r }) }), 1);
            expect(valori(esiti, ['fortitude', 'reflex', 'will', 'perception'])).toEqual({ fortitude: 5 + r, reflex: 9 + r, will: 6 + r, perception: 6 });
        }
    });
    it('potenziamento: aumenta il bonus d’oggetto alla CA, anche sugli abiti da esploratore (GMC p. 226, PC p. 272)', () => {
        // 10 + Des 4 (limite 5) + senza armatura addestrato 3 + 0 + potenziamento
        for (const p of [0, 1, 2, 3]) {
            expect(calcola(thief({ armatura: armaturaDaiDati('explorers-clothing', { potenza: p }) }), 1).esiti.ac).toMatchObject({ valore: 17 + p });
        }
        expect(calcola(thief({ armatura: armaturaDaiDati('chain-shirt', { potenza: 2 }) }), 1).esiti.ac).toMatchObject({ valore: 20 });
    });
    it('energy-resistant: resistenza 5 col tipo scelto; oltre il limite dormiente, e se l’app la dà vale 0', () => {
        const attiva = calcola(thief({ armatura: armaturaDaiDati('leather-armor', { potenza: 1, rune: [{ slug: 'energy-resistant', tipo: 'fire' }] }) }), 1);
        expect(valori(attiva.esiti, ['resistance:fire'])).toEqual({ 'resistance:fire': 5 });
        const dormiente = calcola(thief({ armatura: armaturaDaiDati('leather-armor', { rune: [{ slug: 'energy-resistant', tipo: 'fire' }] }) }), 1);
        expect(dormiente.esiti['resistance:fire']).toBeUndefined();
        expect(esitoDi(dormiente, 'resistance:fire')).toMatchObject({ tipo: 'giudicata', valore: 0 });
        // un'altra resistenza dell'app resta fuori dominio: la può dare altro
        expect(esitoDi(dormiente, 'resistance:cold').tipo).toBe('fuori dominio');
        // due tipi diversi si sommano come chiavi distinte (GMC p. 226); stessa runa e stesso tipo: vale la più alta (p. 225)
        const due = calcola(thief({ armatura: armaturaDaiDati('leather-armor', { potenza: 2,
            rune: [{ slug: 'energy-resistant', tipo: 'acid' }, { slug: 'energy-resistant-greater', tipo: 'fire' }] }) }), 1);
        expect(valori(due.esiti, ['resistance:acid', 'resistance:fire'])).toEqual({ 'resistance:acid': 5, 'resistance:fire': 10 });
        // in tutti e due gli ordini: vale il grado più alto, non il primo inciso (R12)
        for (const rune of [
            [{ slug: 'energy-resistant-greater', tipo: 'fire' }, { slug: 'energy-resistant', tipo: 'fire' }],
            [{ slug: 'energy-resistant', tipo: 'fire' }, { slug: 'energy-resistant-greater', tipo: 'fire' }],
        ]) {
            const stesse = calcola(thief({ armatura: armaturaDaiDati('leather-armor', { potenza: 2, rune }) }), 1);
            expect(valori(stesse.esiti, ['resistance:fire'])).toEqual({ 'resistance:fire': 10 });
        }
        // senza tipo scelto: fuori dominio
        const senza = calcola(thief({ armatura: armaturaDaiDati('leather-armor', { potenza: 1, rune: ['energy-resistant'] }) }), 1);
        expect(senza.esiti.ac.tipo).toBe('fuori dominio');
    });
    it('shadow (GMC p. 227, AoN ID 2793): +1 d’oggetto a Furtività su ogni armatura leggera o media, anche di metallo; non sulle pesanti', () => {
        // Thief: Furtività 7; leather armor For 0 ≤ 1, nessuna penalità
        const cuoio = calcola(thief({ armatura: armaturaDaiDati('leather-armor', { potenza: 1, rune: ['shadow'] }) }), 1).esiti;
        expect(valori(cuoio, ['skill:stealth', 'skill:acrobatics'])).toEqual({ 'skill:stealth': 8, 'skill:acrobatics': 7 });
        // chain shirt (leggera, metallo): 7 − 1 di noisy + 2 di greater shadow (R2: il «non di metallo» del JSON è del vecchio Core)
        const maglia = calcola(thief({ armatura: armaturaDaiDati('chain-shirt', { potenza: 1, rune: ['shadow-greater'] }) }), 1).esiti;
        expect(valori(maglia, ['skill:stealth'])).toEqual({ 'skill:stealth': 8 });
        // breastplate (media, metallo), Thief For 1 < 3: 7 − 2 + 1
        const corazza = calcola(thief({ armatura: armaturaDaiDati('breastplate', { potenza: 1, rune: ['shadow'] }) }), 1).esiti;
        expect(valori(corazza, ['skill:stealth'])).toEqual({ 'skill:stealth': 6 });
        // full plate (pesante): non si incide, resta solo la penalità −3
        const piastre = calcola(thief({ armatura: armaturaDaiDati('full-plate', { potenza: 1, rune: ['shadow'] }) }), 1).esiti;
        expect(valori(piastre, ['skill:stealth'])).toEqual({ 'skill:stealth': 4 });
    });
    it('due gradi di shadow in tutti e due gli ordini: vale il più alto, non il primo (R12)', () => {
        for (const rune of [['shadow', 'shadow-greater'], ['shadow-greater', 'shadow']]) {
            const e = calcola(thief({ armatura: armaturaDaiDati('leather-armor', { potenza: 2, rune }) }), 1).esiti;
            expect(valori(e, ['skill:stealth'])).toEqual({ 'skill:stealth': 9 });
        }
    });
    it('fortification alza di 1 la Forza minima (GMC p. 226 con le errata, AoN ID 2789), ma solo se agisce', () => {
        // Ruffian For 4, breastplate Forza 3: con Fortification serve 4, quindi nessuna penalità (con +2 sarebbero −2 e −5 piedi).
        // CA 10 + Des 1 (limite) + media addestrato 3 + 4 + potenziamento 1 = 19
        const corazza = calcola(ruffian({ armatura: armaturaDaiDati('breastplate', { potenza: 1, rune: ['fortification'] }) }), 1).esiti;
        expect(valori(corazza, ['skill:athletics', 'speed', 'ac'])).toEqual({ 'skill:athletics': 4, speed: 25, ac: 19 });
        // Forza pari alla soglia iniziale (3) non basta più; Forza soglia + 1 sì
        const b = armaturaDaiDati('breastplate');
        expect([penalitaProva(b, 'athletics', 3, { aumentoForza: 1 }), penalitaProva(b, 'athletics', 4, { aumentoForza: 1 })]).toEqual([-2, 0]);
        expect([penalitaVelocita(b, 3, 1), penalitaVelocita(b, 4, 1)]).toEqual([-5, 0]);
        // Ruffian For 4, full plate Forza 4: con Fortification serve 5, quindi −3 e −10 piedi
        const attiva = calcola(ruffian({ armatura: armaturaDaiDati('full-plate', { potenza: 1, rune: ['fortification'] }) }), 1).esiti;
        expect(valori(attiva, ['skill:athletics', 'speed', 'ac'])).toEqual({ 'skill:athletics': 1, speed: 15, ac: 17 });
        // senza potenziamento la runa dorme: For 4 basta
        const dorme = calcola(ruffian({ armatura: armaturaDaiDati('full-plate', { rune: ['fortification'] }) }), 1).esiti;
        expect(valori(dorme, ['skill:athletics', 'speed'])).toEqual({ 'skill:athletics': 4, speed: 20 });
    });
    it('una resistenza da talento non modellato maschera quella della runa, attiva o dormiente (R5)', () => {
        // Hellbound Aspirant Dedication: resistenza al fuoco pari a metà livello (regola Resistance del JSON)
        const talenti = [{ slug: 'hellbound-aspirant-dedication', livello: 2 }];
        const attiva = calcola(thief({ talenti, armatura: armaturaDaiDati('leather-armor', { potenza: 1, rune: [{ slug: 'energy-resistant', tipo: 'fire' }] }) }), 12);
        expect(attiva.esiti['resistance:fire'].tipo).toBe('mascherata');
        const dorme = calcola(thief({ talenti, armatura: armaturaDaiDati('leather-armor', { rune: [{ slug: 'energy-resistant', tipo: 'fire' }] }) }), 12);
        expect(esitoDi(dorme, 'resistance:fire').tipo).toBe('mascherata');
        // il freddo non lo tocca: resta fuori dominio come prima, non mascherato
        expect(esitoDi(dorme, 'resistance:cold').tipo).toBe('fuori dominio');
    });
    it('una runa di altri manuali non è modellata: le misure dell’armatura escono dal confronto', () => {
        // Assisting (Treasure Vault): si incide su un'armatura ma non è del GM Core
        const c = calcola(thief({ armatura: armaturaDaiDati('leather-armor', { potenza: 1, rune: ['assisting'] }) }), 1);
        expect([c.esiti.ac.tipo, c.esiti['skill:stealth'].tipo, c.esiti.maxHP.tipo]).toEqual(['fuori dominio', 'fuori dominio', 'giudicata']);
    });
});

const spada = (extra: Parameters<typeof armaDaiDati>[1] = {}): Arma => armaDaiDati('shortsword', extra);

describe('rune delle armi', () => {
    it('flaming con +1: un termine di 1d6 di fuoco a segno (GMC p. 237)', () => {
        const c = calcola(thief({ colpi: { sw: spada({ potenza: 1, rune: [{ slug: 'flaming' }] }) } }), 1);
        expect(valori(c.esiti, ['componente:sw:0:+1d6fire', 'attack:sw', 'dice:sw', 'faces:sw'])).toEqual({
            // attacco: Des 4 (accurata) + addestrato 3 + potenza 1
            'componente:sw:0:+1d6fire': 1, 'attack:sw': 8, 'dice:sw': 1, 'faces:sw': 6 });
    });
    it('una runa di proprietà oltre il limite non agisce: senza potenza il fuoco dell’app vale 0', () => {
        const c = calcola(thief({ colpi: { sw: spada({ rune: ['flaming'] }) } }), 1);
        expect(c.esiti['componente:sw:0:+1d6fire']).toBeUndefined();
        expect(esitoDi(c, 'componente:sw:0:+1d6fire')).toMatchObject({ tipo: 'giudicata', valore: 0 });
        expect(esitoDi(c, 'componente:sw:1:+1d6fire')).toMatchObject({ tipo: 'giudicata', valore: 0 });
    });
    it('due rune con +1: il manuale non dice quale agisce, il termine non si giudica; con +2 l’ordine è dell’app', () => {
        const uno = calcola(thief({ colpi: { sw: spada({ potenza: 1, rune: ['flaming', 'frost'] }) } }), 1);
        expect([uno.esiti['componente:sw:0:+1d6fire'].tipo, uno.esiti['componente:sw:0:+1d6cold'].tipo]).toEqual(['fuori dominio', 'fuori dominio']);
        expect(uno.esiti['attack:sw']).toMatchObject({ tipo: 'giudicata', valore: 8 });
        const due = calcola(thief({ colpi: { sw: spada({ potenza: 2, rune: ['flaming', 'frost'] }) } }), 1);
        expect(esitoDi(due, 'componente:sw:1:+1d6cold').tipo).toBe('fuori dominio');
        expect(due.esiti['attack:sw']).toMatchObject({ valore: 9 });
    });
    it('una runa con danno situazionale (holy) rende incerta la posizione dei termini: nessun termine si giudica', () => {
        const santa = calcola(thief({ colpi: { sw: spada({ potenza: 1, rune: ['holy'] }) } }), 1);
        expect(santa.esiti['componente:sw:0:+1d4spirit']).toBeUndefined();
        expect(esitoDi(santa, 'componente:sw:0:+1d4spirit')).toMatchObject({ tipo: 'fuori dominio', motivo: expect.stringMatching(/situazionale/) });
        const insieme = calcola(thief({ colpi: { sw: spada({ potenza: 2, rune: ['flaming', 'vitalizing'] }) } }), 1);
        expect(esitoDi(insieme, 'componente:sw:0:+1d6fire').tipo).toBe('fuori dominio');
        expect(insieme.esiti['attack:sw']).toMatchObject({ tipo: 'giudicata', valore: 9 });
    });
    it('holy e unholy agiscono su un’arma senza la runa opposta (GMC p. 238-239, AoN ID 2842 e 2851); insieme escono dal confronto (R4)', () => {
        for (const sacra of ['holy', 'unholy']) {
            const c = calcola(thief({ colpi: { sw: spada({ potenza: 2, rune: [sacra, 'flaming'] }) } }), 1);
            // la runa agisce: il fuoco non si giudica all'indice 0, perché il danno situazionale può stare prima
            expect(c.esiti['componente:sw:0:+1d6fire']).toBeUndefined();
            expect(esitoDi(c, 'componente:sw:0:+1d6fire')).toMatchObject({ tipo: 'fuori dominio', motivo: expect.stringMatching(/situazionale/) });
            expect(c.esiti['attack:sw']).toMatchObject({ tipo: 'giudicata', valore: 9 });
        }
        const tutte = calcola(thief({ colpi: { sw: spada({ potenza: 2, rune: ['holy', 'unholy'] }) } }), 1);
        expect(tutte.esiti['attack:sw']).toMatchObject({ tipo: 'fuori dominio', motivo: expect.stringMatching(/insieme/) });
    });
    it('due gradi della stessa runa: vale solo il più alto (GMC p. 225); un secondo termine uguale è uno scarto (R10)', () => {
        for (const rune of [['flaming', 'flaming-greater'], ['flaming-greater', 'flaming']]) {
            const c = calcola(thief({ colpi: { sw: spada({ potenza: 2, rune }) } }), 1);
            expect(valori(c.esiti, ['componente:sw:0:+1d6fire'])).toEqual({ 'componente:sw:0:+1d6fire': 1 });
            expect(esitoDi(c, 'componente:sw:1:+1d6fire')).toMatchObject({ tipo: 'giudicata', valore: 0 });
        }
        // con un solo grado nessuno scarto dichiarato sull'indice 1: lì può stare altro
        const uno = calcola(thief({ colpi: { sw: spada({ potenza: 1, rune: ['flaming'] }) } }), 1);
        expect(esitoDi(uno, 'componente:sw:1:+1d6fire').tipo).toBe('fuori dominio');
    });
    it('un Colpo con altri termini di danno (danno extra personalizzato) non giudica i termini delle rune (B1)', () => {
        const c = calcola(thief({ colpi: { sw: { ...spada({ potenza: 1, rune: ['flaming'] }), altriTermini: 'danno extra di precisione' } } }), 1);
        expect(c.esiti['componente:sw:0:+1d6fire']).toBeUndefined();
        expect(esitoDi(c, 'componente:sw:0:+1d6fire')).toMatchObject({ tipo: 'fuori dominio', motivo: expect.stringMatching(/precisione/) });
        expect(c.esiti['attack:sw']).toMatchObject({ tipo: 'giudicata', valore: 8 });
    });
    it('con altri termini una runa dormiente non dichiara scarti: lo stesso termine può venire dal danno personalizzato (correttivo 2, B1 di Codex)', () => {
        // flaming senza potenziamento dorme; senza altri termini il fuoco dell'app è uno scarto, con un danno extra di fuoco no
        const sola = calcola(thief({ colpi: { sw: spada({ rune: ['flaming'] }) } }), 1);
        expect(esitoDi(sola, 'componente:sw:0:+1d6fire')).toMatchObject({ tipo: 'giudicata', valore: 0 });
        const extra = calcola(thief({ colpi: { sw: { ...spada({ rune: ['flaming'] }), altriTermini: 'danno extra personalizzato 1d6 fuoco' } } }), 1);
        expect(esitoDi(extra, 'componente:sw:0:+1d6fire')).toMatchObject({ tipo: 'fuori dominio', motivo: expect.stringMatching(/personalizzato/) });
    });
    it('holy e unholy: con la santificazione opposta Indebolito 2 (GMC p. 238-239, AoN ID 2842 e 2851); senza santificazione le misure di For escono (correttivo 2, B1)', () => {
        // Ruffian For 4, Des 2: spada corta accurata, attacco e danno con For; Atletica con For; Acrobazia con Des
        const k = ['attack:sw', 'damage:sw', 'skill:athletics', 'skill:acrobatics', 'ac'];
        const conRuna = (runa: string, santificazione?: Scelte['santificazione'], potenza = 1) =>
            calcola(ruffian({ colpi: { sw: spada({ potenza, rune: [runa] }) }, santificazione }), 1).esiti;
        const senza = conRuna('holy');
        expect(senza['skill:athletics']).toMatchObject({ tipo: 'fuori dominio', motivo: expect.stringMatching(/Indebolito 2.*non nelle scelte/) });
        expect([senza['attack:sw'].tipo, senza['damage:sw'].tipo, senza['skill:acrobatics'].tipo, senza.ac.tipo])
            .toEqual(['fuori dominio', 'fuori dominio', 'giudicata', 'giudicata']);
        expect(conRuna('holy', 'unholy')['skill:athletics'].tipo).toBe('fuori dominio');
        expect(conRuna('unholy', 'holy')['skill:athletics'].tipo).toBe('fuori dominio');
        // stessa santificazione, nessuna, o runa dormiente (potenziamento 0): nessun Indebolito
        for (const e of [conRuna('holy', 'holy'), conRuna('unholy', 'none'), conRuna('holy', undefined, 0)]) {
            expect(k.map(x => e[x].tipo)).toEqual(['giudicata', 'giudicata', 'giudicata', 'giudicata', 'giudicata']);
        }
        // il Thief attacca con la Des: Indebolito non cambia attacco e danno della spada, solo Atletica
        const ladro = calcola(thief({ colpi: { sw: spada({ potenza: 1, rune: ['holy'] }) } }), 1).esiti;
        expect([ladro['attack:sw'].tipo, ladro['damage:sw'].tipo, ladro['skill:athletics'].tipo]).toEqual(['giudicata', 'giudicata', 'fuori dominio']);
    });
    it('una runa solo da mischia su una fionda non agisce; wounding e rune di altri manuali non si giudicano', () => {
        const fionda = calcola(thief({ colpi: { f: armaDaiDati('sling', { potenza: 1, rune: ['wounding'] }) } }), 1);
        // wounding si incide su armi da mischia perforanti o taglienti: sulla fionda non agisce, e l'attacco resta giudicato
        expect(fionda.esiti['attack:f']).toMatchObject({ tipo: 'giudicata' });
        // wounding sulla spada corta: si sa che aggiunge danno, non come la riga lo scrive. Solo i termini escono (R11):
        // attacco Des 4 + 3 + 1, danno Des 4 (Thief), un dado, penalità per attacchi multipli agile −4
        const ferita = calcola(thief({ colpi: { sw: spada({ potenza: 1, rune: ['wounding'] }) } }), 1);
        expect(valori(ferita.esiti, ['attack:sw', 'damage:sw', 'dice:sw', 'map:sw:1'])).toEqual({ 'attack:sw': 8, 'damage:sw': 4, 'dice:sw': 1, 'map:sw:1': -4 });
        expect(esitoDi(ferita, 'componente:sw:0:+1d6bleed')).toMatchObject({ tipo: 'fuori dominio', motivo: expect.stringMatching(/wounding/) });
        // Bane (Impossible Magic): non è del GM Core; il pugno, senza rune, resta giudicato
        const bane = calcola(thief({ colpi: { fist: PUGNO, sw: spada({ potenza: 1, rune: ['bane'] }) } }), 1);
        expect([bane.esiti['attack:sw'].tipo, bane.esiti['attack:fist'].tipo]).toEqual(['fuori dominio', 'giudicata']);
    });
    it('usi del GM Core dove il JSON diverge: shockwave solo da mischia, vitalizing greater su ogni arma (R9, AoN ID 2848 e 2852)', () => {
        // fionda (contundente, a distanza) +1 con shockwave: non si incide, il Colpo resta giudicato. Thief For 1 al danno (propulsiva: 0)
        const fionda = calcola(thief({ colpi: { f: armaDaiDati('sling', { potenza: 1, rune: ['shockwave'] }) } }), 1);
        expect(valori(fionda.esiti, ['attack:f', 'damage:f'])).toEqual({ 'attack:f': 8, 'damage:f': 0 });
        // mazza (contundente da mischia) +1 con shockwave: agisce, solo i termini del danno escono. Attacco For 1 + 3 + 1 = 5
        const mazza = calcola(thief({ colpi: { m: armaDaiDati('mace', { potenza: 1, rune: ['shockwave'] }) } }), 1);
        expect(valori(mazza.esiti, ['attack:m', 'faces:m'])).toEqual({ 'attack:m': 5, 'faces:m': 6 });
        expect(esitoDi(mazza, 'componente:m:0:+1d6bludgeoning').tipo).toBe('fuori dominio');
        // fionda +2 con flaming e vitalizing greater: vitalizing agisce anche a distanza, il fuoco non si giudica all'indice 0
        const vita = calcola(thief({ colpi: { f: armaDaiDati('sling', { potenza: 2, rune: ['flaming', 'vitalizing-greater'] }) } }), 1);
        expect(vita.esiti['componente:f:0:+1d6fire']).toBeUndefined();
        expect(esitoDi(vita, 'componente:f:0:+1d6fire')).toMatchObject({ tipo: 'fuori dominio', motivo: expect.stringMatching(/situazionale/) });
    });
    it('forma delle rune di Foundry', () => {
        expect(normalizzaRuna('greaterFlaming')).toEqual({ slug: 'flaming-greater' });
        expect(normalizzaRuna('greaterFireResistant')).toEqual({ slug: 'energy-resistant-greater', tipo: 'fire' });
        expect(normalizzaRuna('ghostTouch')).toEqual({ slug: 'ghost-touch' });
        expect(normalizzaRuna('majorShadow')).toEqual({ slug: 'shadow-major' });
        expect(normalizzaRuna({ slug: 'energy-resistant', tipo: 'cold' })).toEqual({ slug: 'energy-resistant', tipo: 'cold' });
    });
});

describe('tratti delle armi (PC p. 282-283)', () => {
    const ctx = (mod: Partial<Record<'str' | 'dex', number>>): Contesto => ({ classe: 'rogue', sottoclasse: 'Thief', livello: 1,
        mod: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0, ...mod }, chiave: 'dex', colpi: {}, velocita: 25 });
    it('propulsiva: metà For se positiva (per difetto), For intera se negativa', () => {
        const fionda = armaDaiDati('sling');
        expect(fionda).toMatchObject({ distanza: true, dado: 6, categoria: 'simple' });
        const m = (str: number) => modificatoreDanno(fionda, ctx({ str }), ctx({ str }).mod);
        expect([m(4), m(3), m(1), m(0), m(-1), m(-2)]).toEqual([2, 1, 0, 0, -1, -2]);
        // Ruffian For 4 al 1°: attacco Des 2 + addestrato 3 = 5, danno 2
        const c = calcola(ruffian({ colpi: { f: fionda } }), 1);
        expect(valori(c.esiti, ['attack:f', 'damage:f'])).toEqual({ 'attack:f': 5, 'damage:f': 2 });
        // Indebolito 2: penalità di stato al tiro di danno basato sulla For, per intero (PC p. 443)
        expect(variazioni('enfeebled', 2, ['damage:f'], c.contesto)['damage:f']).toMatchObject({ tipo: 'giudicata', valore: -2 });
    });
    it('da lancio: For intera al danno a distanza, anche per il Thief con arma accurata (Des solo in mischia, PC p. 166)', () => {
        const lanciato = { ...armaDaiDati('dagger', { distanza: true }) };
        const mischia = armaDaiDati('dagger');
        expect([lanciato.distanza, mischia.distanza]).toEqual([true, false]);
        const c = calcola(thief({ colpi: { l: lanciato, m: mischia } }), 1);
        // For 1 a distanza; in mischia il Thief usa Des 4
        expect(valori(c.esiti, ['damage:l', 'damage:m', 'attack:l'])).toEqual({ 'damage:l': 1, 'damage:m': 4, 'attack:l': 7 });
    });
    it('two-hand: il dado cambia solo impugnata a due mani, per tutti i dadi dell’arma', () => {
        const due = calcola(thief({ colpi: { b: armaDaiDati('bastard-sword', { dueMani: true, colpo: 1 }), u: armaDaiDati('bastard-sword') } }), 1);
        expect(valori(due.esiti, ['faces:b', 'dice:b', 'faces:u', 'dice:u'])).toEqual({ 'faces:b': 12, 'dice:b': 2, 'faces:u': 8, 'dice:u': 1 });
    });
    it('deadly, fatal, volley e versatile non cambiano le misure a riposo; un tratto sconosciuto toglie il Colpo dal confronto', () => {
        expect(armaDaiDati('rapier').ignoto).toBeUndefined();
        expect(armaDaiDati('longbow').ignoto).toBeUndefined();
        expect(armaDaiDati('pick').ignoto).toBeUndefined();
        // versatile riconosciuto (spada corta, versatile-s)
        expect(armaDaiDati('shortsword').ignoto).toBeUndefined();
        const arco = calcola(thief({ colpi: { a: armaDaiDati('longbow') } }), 1).esiti;
        // volley: −2 solo entro la gittata, situazionale; Des 4 + marziale addestrato 3
        expect(valori(arco, ['attack:a', 'damage:a'])).toEqual({ 'attack:a': 7, 'damage:a': 0 });
        // arquebus: concussive e kickback non sono modellati (R13); il Colpo esce, il pugno resta giudicato
        const archibugio = armaDaiDati('arquebus');
        expect(archibugio.ignoto).toMatch(/tratti non modellati: concussive, kickback/);
        const c = calcola(thief({ colpi: { fist: PUGNO, a: archibugio } }), 1).esiti;
        expect([c['attack:a'].tipo, c['damage:a'].tipo, c['attack:fist'].tipo]).toEqual(['fuori dominio', 'fuori dominio', 'giudicata']);
    });
    it('cerbottana: base fissa 1 dal JSON (dado vuoto), la runa Poderosa non aggiunge dadi (R3; PC p. 281, GMC p. 236)', () => {
        const tubo = armaDaiDati('blowgun');
        expect(tubo).toMatchObject({ dado: 0, fisso: 1 });
        // Bardo al 1°: attacco Des 2 + semplice addestrato 3 = 5, danno 1; con l'Inno +1 a entrambi
        expect(valori(calcola(bardo({ colpi: { tubo } }), 1).esiti, ['attack:tubo', 'damage:tubo'])).toEqual({ 'attack:tubo': 5, 'damage:tubo': 1 });
        expect(valori(calcola(bardo({ colpi: { tubo }, innoCoraggioso: true }), 1).esiti, ['attack:tubo', 'damage:tubo'])).toEqual({ 'attack:tubo': 6, 'damage:tubo': 2 });
        // la runa Poderosa porta i dadi «da uno a due»: la cerbottana non ne ha, quindi un dado nell'app è uno scarto
        const potente = calcola(bardo({ colpi: { tubo: armaDaiDati('blowgun', { colpo: 1 }) } }), 1);
        expect(esitoDi(potente, 'dice:tubo')).toMatchObject({ tipo: 'giudicata', valore: 0 });
        expect(potente.esiti['damage:tubo']).toMatchObject({ valore: 1 });
    });
});

describe('talenti e oggetti impugnati', () => {
    it('Guerrilla Weaponry (predicato item:base:blowgun) maschera il Colpo della cerbottana, non il pugno (R7)', () => {
        const colpi = { fist: PUGNO, tubo: armaDaiDati('blowgun') };
        const { schemi } = mascheraTalento('guerrilla-weaponry', {}, 'rogue', { colpi });
        expect(['faces:tubo', 'dice:tubo', 'damage:tubo'].every(k => copre(schemi, k))).toBe(true);
        expect(['attack:fist', 'damage:fist', 'faces:fist'].some(k => copre(schemi, k))).toBe(false);
        // senza la cerbottana nessun Colpo è toccato
        expect(copre(mascheraTalento('guerrilla-weaponry', {}, 'rogue', { colpi: { fist: PUGNO, sw: spada() } }).schemi, 'damage:sw')).toBe(false);
        const c = calcola(thief({ colpi, talenti: [{ slug: 'guerrilla-weaponry', livello: 4 }] }), 4);
        expect(esitoDi(c, 'faces:tubo').tipo).toBe('mascherata');
    });
    it('Avenger: l’arma prediletta della divinità ha il grado delle armi da guerra (R6)', () => {
        // Ruffian For 4 come Avenger di Aerekostes (arma prediletta: falcata, avanzata). Al 1°: For 4 + addestrato 3 = 7
        const avenger = (divinita?: string) => ruffian({ sottoclasse: 'Avenger', divinita,
            colpi: { fal: armaDaiDati('falcata'), sab: armaDaiDati('sawtooth-saber') } });
        const c = calcola(avenger('aerekostes'), 1).esiti;
        // sawtooth saber è avanzata e non prediletta: non addestrato, For 4 (o Des 2, accurata) + 0
        expect(valori(c, ['attack:fal', 'attack:sab'])).toEqual({ 'attack:fal': 7, 'attack:sab': 4 });
        // divinità non scelta: un'arma avanzata può essere la prediletta, il Colpo esce dal confronto
        const senza = calcola(avenger(), 1).esiti;
        expect([senza['attack:fal'].tipo, senza['attack:sab'].tipo]).toEqual(['fuori dominio', 'fuori dominio']);
    });
    it('Avenger: una variante dell’arma prediletta (tipo base del JSON) è prediletta anch’essa (correttivo 2, R6)', () => {
        // Ytildos: arma prediletta macuahuitl. La Clockwork Macuahuitl è avanzata, con system.baseItem macuahuitl.
        const arma = armaDaiDati('clockwork-macuahuitl');
        expect(arma).toMatchObject({ categoria: 'advanced', base: 'macuahuitl' });
        expect(arma.ignoto).toBeUndefined();
        // Ruffian For 4 all'8°: armi da guerra esperto (2 × 2 + 8 = 12) + For 4 = 16; danno For 4 + specializzazione
        // dell'esperto 2 (dal 7°) = 6. Non prediletta sarebbe non addestrata: 4 e 4.
        const c = calcola(ruffian({ sottoclasse: 'Avenger', divinita: 'ytildos', livello: 8, colpi: { mq: arma } }), 8).esiti;
        expect(valori(c, ['attack:mq', 'damage:mq'])).toEqual({ 'attack:mq': 16, 'damage:mq': 6 });
    });
    it('item:base è il tipo base, item:slug l’oggetto: Venomous Weapons tocca anche la Whip-Tongue Sling (correttivo 2, R7)', () => {
        const fionda = armaDaiDati('sling'), lingua = armaDaiDati('whip-tongue-sling');
        expect(lingua.base).toBe('sling');
        expect([predicatoARiposo(['item:base:sling'], [], true, 'rogue', opzioniArma(lingua)),
            predicatoARiposo(['item:slug:sling'], [], true, 'rogue', opzioniArma(lingua)),
            predicatoARiposo(['item:slug:whip-tongue-sling'], [], true, 'rogue', opzioniArma(lingua))]).toEqual([true, false, true]);
        const { schemi } = mascheraTalento('venomous-weapons', {}, 'rogue', { colpi: { fist: PUGNO, s: fionda, wh: lingua } });
        expect(['damage:s', 'damage:wh'].every(k => copre(schemi, k))).toBe(true);
        expect(copre(schemi, 'damage:fist')).toBe(false);
    });
    it('dadi del danno: l’oracolo non li dà ai predicati, quindi item:damage:die è vero (correttivo 2, R15)', () => {
        const fionda = opzioniArma(armaDaiDati('sling'));
        // Powerful Lash: { lte: [item:damage:die:faces, 6] }; Deadly Simplicity: item:damage:die:faces:4 sull'attacco senz'armi
        expect(predicatoARiposo([{ lte: ['item:damage:die:faces', 6] }], [], true, 'rogue', fionda)).toBe(true);
        expect(predicatoARiposo(['item:damage:die:faces:6'], [], true, 'rogue', fionda)).toBe(true);
        expect(predicatoARiposo(['item:damage:die:faces:4'], [], true, 'rogue')).toBe(true);
        // il tipo del danno resta noto
        expect(predicatoARiposo(['item:damage:type:slashing'], [], true, 'rogue', fionda)).toBe(false);
        expect(predicatoARiposo(['item:damage:type:slashing'], [], true, 'rogue')).toBe(false);
        expect(predicatoARiposo(['item:damage:type:bludgeoning'], [], true, 'rogue')).toBe(true);
    });
    it('il pugnale lanciato è un Colpo a distanza nei predicati (PC p. 283; correttivo 2, R16)', () => {
        const lanciato = opzioniArma(armaDaiDati('dagger', { distanza: true })), impugnato = opzioniArma(armaDaiDati('dagger'));
        const p = (o: ReturnType<typeof opzioniArma>, x: string) => predicatoARiposo([x], [], true, 'rogue', o);
        expect([p(lanciato, 'item:ranged'), p(lanciato, 'item:melee'), p(impugnato, 'item:ranged'), p(impugnato, 'item:melee')])
            .toEqual([true, false, false, true]);
        // la natura dell'arma resta da mischia per gli usi delle rune: wounding si incide anche sul pugnale lanciato
        const c = calcola(thief({ colpi: { l: armaDaiDati('dagger', { distanza: true, potenza: 1, rune: ['wounding'] }) } }), 1);
        expect(esitoDi(c, 'componente:l:0:+1d6bleed')).toMatchObject({ tipo: 'fuori dominio', motivo: expect.stringMatching(/wounding/) });
    });
    it('un’arma o un pugno con rune hanno tratti fuori dal JSON (holy dà il tratto holy): la famiglia trait non è nota (correttivo 2, C1)', () => {
        const p = (o: ReturnType<typeof opzioniArma>) => predicatoARiposo(['item:trait:holy'], [], true, 'rogue', o);
        expect([p(opzioniArma(spada())), p(opzioniArma(spada({ potenza: 1, rune: ['holy'] }))), p(opzioniArma(spada({ potenza: 1 })))])
            .toEqual([false, true, true]);
        // i tratti del JSON restano veri
        expect(predicatoARiposo(['item:trait:agile'], [], true, 'rogue', opzioniArma(spada({ potenza: 1, rune: ['holy'] })))).toBe(true);
        // il pugno: con fasce incise i tratti non sono noti, senza sì
        expect([p(opzioniPugno({ colpi: { fist: PUGNO } })), p(opzioniPugno({ colpi: { fist: { ...PUGNO, potenza: 1, rune: [] } } }))])
            .toEqual([false, true]);
    });
    it('la sola runa Poderosa dà il tratto magical: i tratti non sono noti, su arma e pugno (correttivo 3, C1 bis)', () => {
        const magico = (o: ReturnType<typeof opzioniArma>) => predicatoARiposo(['item:trait:magical'], [], true, 'rogue', o);
        expect([magico(opzioniArma(armaDaiDati('bastard-sword'))), magico(opzioniArma(armaDaiDati('bastard-sword', { colpo: 1 })))]).toEqual([false, true]);
        expect(magico(opzioniPugno({ colpi: { fist: { ...PUGNO, colpo: 1 } } }))).toBe(true);
    });
    it('Deadly Simplicity con il JSON completo: maschera il pugno prediletto; con la divinità nota solo se è il pugno (correttivo 3, R15)', () => {
        // predicato: item:deity-favored e (arma semplice, o senz'armi con d4). Irori: arma prediletta fist (deities/irori.json)
        const m = (predilette?: string[]) => copre(mascheraTalento('deadly-simplicity', {}, 'rogue', { colpi: { fist: PUGNO }, predilette }).schemi, 'faces:fist');
        expect([m(), m(['fist']), m(['falcata'])]).toEqual([true, true, false]);
    });
    it('Powerful Lash: le regole sul lash toccano solo il lash, non il pugno né la spada (correttivo 3, R17)', () => {
        // Il lash è il Colpo di Thlipit Contestant Dedication (regola Strike, slug lash), prerequisito del talento
        const lash: Arma = { nome: 'lash', categoria: 'unarmed', dado: 4, tratti: ['grapple', 'reach'], tipoDanno: 'bludgeoning' };
        const { schemi } = mascheraTalento('powerful-lash', {}, 'rogue', { colpi: { fist: PUGNO, sw: spada(), lash } });
        expect(['faces:lash', 'damage:lash'].every(k => copre(schemi, k))).toBe(true);
        expect(['faces:fist', 'attack:fist', 'attack:sw', 'damage:sw', 'faces:sw'].some(k => copre(schemi, k))).toBe(false);
    });
});
