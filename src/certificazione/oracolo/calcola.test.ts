// Attesi calcolati a mano dal Player Core (aumenti p. 19, competenza p. 400, CA e TS p. 404, Colpi p. 402-406,
// Ladro p. 165-168, Bardo p. 95-100), non dall'app.
import { describe, expect, it } from 'vitest';
import { calcola, esitoDi, gradiAbilita, modificatori, PUGNO } from './calcola';
import { copre, mascheraTalento } from './maschera';
import { variazioni } from './situazioni';
import type { Esito, Scelte } from './tipi';

const QUATTRO = ['dex', 'con', 'wis', 'int'] as const;

const thief = (talenti: Scelte['talenti'] = []): Scelte => ({
    classe: 'rogue', sottoclasse: 'Thief', livello: 20,
    aumenti: { stirpe: ['dex', 'con'], background: ['dex', 'int'], classe: 'dex', liberi: ['dex', 'con', 'wis', 'str'],
        livelli: { 5: [...QUATTRO], 10: [...QUATTRO], 15: [...QUATTRO], 20: [...QUATTRO] } },
    abilitaIniziali: ['acrobatics', 'deception'], abilitaInt: {}, aumentiAbilita: { 2: 'stealth', 3: 'acrobatics', 4: 'stealth' },
    abilitaSottoclasse: [], talenti, colpi: { fist: PUGNO },
});

const bardo: Scelte = {
    classe: 'bard', sottoclasse: 'Maestro', livello: 13,
    aumenti: { stirpe: ['cha', 'con'], background: ['con', 'dex'], classe: 'cha', liberi: ['cha', 'dex', 'wis', 'int'],
        livelli: { 5: ['cha', 'dex', 'con', 'wis'], 10: ['cha', 'dex', 'con', 'wis'] } },
    abilitaIniziali: [], abilitaInt: {}, aumentiAbilita: { 3: 'occultism', 4: 'diplomacy', 5: 'performance' },
    abilitaSottoclasse: [], talenti: [], colpi: { fist: PUGNO },
};

const valori = (e: Record<string, Esito>, chiavi: string[]) =>
    Object.fromEntries(chiavi.map(k => [k, e[k]?.tipo === 'giudicata' ? e[k].valore : e[k]?.tipo]));

describe('Player Core 2, soglie di Barbaro e Stregone', () => {
    it('distingue la Velocità a riposo e la specializzazione maggiore dal grado maestro', () => {
        const s: Scelte = { ...thief(), classe: 'barbarian', sottoclasse: 'Bloodrager',
            aumenti: { ...thief().aumenti, classe: 'str' }, aumentiAbilita: {} };
        const leggi = (l: number, k: string) => valori(calcola(s, l).esiti, [k])[k];
        expect([2, 3].map(l => leggi(l, 'speed'))).toEqual([25, 30]);
        expect(leggi(1, 'training:medicine')).toBe(1);
        expect([12, 13].map(l => leggi(l, 'proficiency:fortitude'))).toEqual([3, 4]);
        expect(Number(leggi(15, 'damage:fist')) - Number(leggi(14, 'damage:fist'))).toBe(3);
    });

    it('usa Carisma e i gradi del lanciatore pieno, senza addestrare le marziali', () => {
        const s: Scelte = { ...bardo, classe: 'sorcerer', sottoclasse: 'Bloodline: Imperial', livello: 20, aumentiAbilita: {} };
        expect(valori(calcola(s, 1).esiti, ['maxHP', 'spellAttack', 'spellDC', 'proficiency:martial', 'training:arcana']))
            .toEqual({ maxHP: 16, spellAttack: 6, spellDC: 16, 'proficiency:martial': 0, 'training:arcana': 1 });
        expect([6, 7, 15, 19].map(l => valori(calcola(s, l).esiti, ['proficiency:spellDC'])['proficiency:spellDC'])).toEqual([1, 2, 3, 4]);
    });
});

const BASE = ['maxHP', 'ac', 'fortitude', 'reflex', 'will', 'perception', 'initiative', 'classDC', 'attack:fist', 'damage:fist',
    'map:fist:1', 'map:fist:2', 'dice:fist', 'faces:fist', 'sneakAttack', 'speed'];

describe('aumenti di caratteristica (PC p. 19)', () => {
    it('da +4 servono due aumenti', () => {
        const s = thief();
        expect(modificatori(s, 1)).toEqual({ str: 1, dex: 4, con: 2, int: 1, wis: 1, cha: 0 });
        expect(modificatori(s, 5)).toEqual({ str: 1, dex: 4, con: 3, int: 2, wis: 2, cha: 0 });
        expect(modificatori(s, 10)).toEqual({ str: 1, dex: 5, con: 4, int: 3, wis: 3, cha: 0 });
        expect(modificatori(s, 20)).toEqual({ str: 1, dex: 6, con: 5, int: 4, wis: 4, cha: 0 });
    });
});

it('cerbottana, base fissa e Inno anche senza dado, nessun dado di colpo', () => {
    const colpi = { tubo: { nome: 'blowgun', categoria: 'simple' as const, dado: 0, fisso: 1, tratti: ['agile', 'nonlethal'], distanza: true, colpo: 1 } };
    const pg = { ...bardo, colpi };
    const base = calcola(pg, 1).esiti;
    expect.soft(base['damage:tubo']).toMatchObject({ valore: 1 });
    expect.soft(base['dice:tubo']).toBeUndefined();
    expect.soft(base['faces:tubo']).toBeUndefined();
    const inno = calcola({ ...pg, innoCoraggioso: true }, 1).esiti;
    expect.soft(inno['damage:tubo']).toMatchObject({ valore: 2 });
    expect.soft(valori(base, ['attack:tubo', 'spellAttack', 'spellDC'])).toEqual({ 'attack:tubo': 5, spellAttack: 6, spellDC: 16 });
    expect.soft(inno['attack:tubo']).toMatchObject({ valore: 6 });
    expect.soft(inno.spellAttack).toMatchObject({ valore: 7 });
    expect.soft(inno.spellDC).toMatchObject({ valore: 16 });
    // L'assenza è corretta. Se invece l'app manda una misura, il confronto deve poterla giudicare.
    const calc = calcola(pg, 1);
    for (const k of ['dice:tubo', 'faces:tubo']) expect.soft(esitoDi(calc, k)).toMatchObject({ tipo: 'giudicata', valore: 0 });
});

it('R13 senza danno diretto né Inno né specializzazione né caratteristica aggiungono danni', () => {
    const colpi = { colla: { nome: 'glue-bomb-lesser', categoria: 'martial' as const, dado: 0, fisso: 0, tratti: ['thrown'], distanza: true } };
    const base = calcola({ ...thief(), colpi }, 7);
    const inno = calcola({ ...thief(), colpi, innoCoraggioso: true }, 7);
    expect.soft(base.esiti['damage:colla']).toMatchObject({ valore: 0 });
    expect.soft(inno.esiti['damage:colla']).toMatchObject({ valore: 0 });
    expect.soft(inno.contesto.base!['attack:colla'] - base.contesto.base!['attack:colla']).toBe(1);
    expect(variazioni('enfeebled', 2, ['damage:colla'], base.contesto)['damage:colla']).toMatchObject({ valore: 0 });
});

it('R16 e N4 il danno a segno sulla Bomba di Colla riceve Inno e specializzazione', () => {
    const bomba = { nome: 'glue-bomb-lesser', categoria: 'martial' as const, dado: 0, tratti: ['bomb'], distanza: true };
    const colpi = {
        colla: { ...bomba, extraASegno: { tipo: 'fire', dadi: 1, facce: 4 } },
        fissa: { ...bomba, extraASegno: { tipo: 'cold', fisso: 3 } },
    };
    for (const innoCoraggioso of [false, true]) {
        const c = calcola({ ...thief(), colpi, innoCoraggioso }, 7);
        expect.soft(valori(c.esiti, ['damage:colla', 'dice:colla', 'faces:colla', 'tipo:colla:fire', 'soloExtra:colla',
            'damage:fissa', 'tipo:fissa:cold', 'soloExtra:fissa'])).toEqual({
            'damage:colla': innoCoraggioso ? 3 : 2, 'dice:colla': 1, 'faces:colla': 4, 'tipo:colla:fire': 1, 'soloExtra:colla': 1,
            'damage:fissa': innoCoraggioso ? 6 : 5, 'tipo:fissa:cold': 1, 'soloExtra:fissa': 1,
        });
        expect(esitoDi(c, 'dice:fissa')).toMatchObject({ valore: 0 });
        expect(variazioni('enfeebled', 2, ['damage:fissa'], c.contesto)['damage:fissa']).toMatchObject({ valore: 0 });
    }
});

describe('Ladro Thief', () => {
    it('al 1°', () => {
        const { esiti } = calcola(thief(), 1);
        expect(valori(esiti, BASE)).toEqual({ maxHP: 18, ac: 17, fortitude: 5, reflex: 9, will: 6, perception: 6, initiative: 6,
            classDC: 17, 'attack:fist': 7, 'damage:fist': 4, 'map:fist:1': -4, 'map:fist:2': -8, 'dice:fist': 1, 'faces:fist': 4,
            sneakAttack: 1, speed: 25 });
        expect(valori(esiti, ['skill:stealth', 'skill:thievery', 'skill:undead-lore', 'skill:athletics', 'training:acrobatics',
            'spellAttack'])).toEqual({ 'skill:stealth': 7, 'skill:thievery': 7, 'skill:undead-lore': 4, 'skill:athletics': 1,
            'training:acrobatics': 1, spellAttack: 'fuori dominio' });
    });
    it('al 7°: Riflessi e Percezione maestro, armi esperto, specializzazione +2', () => {
        const { esiti } = calcola(thief(), 7);
        expect(valori(esiti, BASE)).toEqual({ maxHP: 85, ac: 23, fortitude: 12, reflex: 17, will: 13, perception: 15, initiative: 15,
            classDC: 23, 'attack:fist': 15, 'damage:fist': 6, 'map:fist:1': -4, 'map:fist:2': -8, 'dice:fist': 1, 'faces:fist': 4,
            sneakAttack: 2, speed: 25 });
        // Furtività: addestrato, esperto al 2°; l'aumento salvato al 4° per maestro non vale (serve il 7°, PC Skill Increases
        // del Ladro): l'oracolo resta a esperto, così un'app che lo concedesse darebbe una differenza (correttivo 1 della #819, B3).
        expect(valori(esiti, ['training:stealth', 'training:acrobatics'])).toEqual({ 'training:stealth': 2, 'training:acrobatics': 2 });
        expect((esiti['training:stealth'] as { regola: string }).regola).toMatch(/oltre il limite/);
    });
    it('al 20°', () => {
        const { esiti } = calcola(thief(), 20);
        expect(valori(esiti, BASE)).toEqual({ maxHP: 268, ac: 42, fortitude: 29, reflex: 34, will: 30, perception: 32, initiative: 32,
            classDC: 42, 'attack:fist': 32, 'damage:fist': 12, 'map:fist:1': -4, 'map:fist:2': -8, 'dice:fist': 1, 'faces:fist': 4,
            sneakAttack: 4, speed: 25 });
    });
    it('limiti degli aumenti di abilità alle soglie: maestro dal 7°, leggendario dal 15° (Codex R6)', () => {
        const s = { ...thief(), aumentiAbilita: { 2: 'stealth', 6: 'stealth', 7: 'stealth', 14: 'stealth', 15: 'stealth' } };
        const g = (l: number) => gradiAbilita(s, l).stealth.grado;
        expect([g(2), g(6), g(7), g(14), g(15)]).toEqual([2, 2, 3, 3, 4]);
    });
    it('un Ruffian usa For al danno anche con Des più alta', () => {
        const { esiti } = calcola({ ...thief(), sottoclasse: 'Ruffian' }, 1);
        expect(valori(esiti, ['damage:fist', 'proficiency:medium', 'skill:intimidation'])).toEqual({
            'damage:fist': 1, 'proficiency:medium': 1, 'skill:intimidation': 3 });
    });
});

describe('Bardo al 13°', () => {
    it('incantesimi esperti, Volontà e Percezione maestro, armi esperto con specializzazione', () => {
        const { esiti } = calcola(bardo, 13);
        expect(valori(esiti, [...BASE, 'spellAttack', 'spellDC', 'skill:occultism', 'skill:performance'])).toEqual({
            maxHP: 164, ac: 31, fortitude: 21, reflex: 21, will: 22, perception: 22, initiative: 22, classDC: 29,
            'attack:fist': 21, 'damage:fist': 2, 'map:fist:1': -4, 'map:fist:2': -8, 'dice:fist': 1, 'faces:fist': 4,
            sneakAttack: 0, speed: 25, spellAttack: 21, spellDC: 31, 'skill:occultism': 18, 'skill:performance': 21 });
    });
    it('un aumento di abilità in un livello senza aumenti della classe non conta', () => {
        // Bardo: aumenti al 3° e ogni 2 livelli (p. 99); quello al 4° è ignorato.
        expect(valori(calcola(bardo, 13).esiti, ['training:diplomacy'])).toEqual({ 'training:diplomacy': 0 });
    });
});

describe('talenti modellati e maschera', () => {
    it('Toughness, Canny Acumen (Tempra), Incredible Initiative e Fleet', () => {
        const s = thief([
            { slug: 'toughness', livello: 1 }, { slug: 'canny-acumen', livello: 3, scelte: { cannyAcumen: 'system.saves.fortitude.rank' } },
            { slug: 'incredible-initiative', livello: 3 }, { slug: 'fleet', livello: 5 },
        ]);
        expect(valori(calcola(s, 3).esiti, ['maxHP', 'fortitude', 'initiative', 'speed'])).toEqual({
            maxHP: 8 + 10 * 3 + 3, fortitude: 7 + 2, initiative: 7 + 1 + 2, speed: 25 });
        // Al 17° Cos +4 (il 15° è un aumento parziale): maestro 17 + 6 + 4.
        expect(valori(calcola(s, 17).esiti, ['fortitude', 'speed'])).toEqual({ fortitude: 23 + 4, speed: 30 });
    });
    it('Elven Instincts vale solo per l’iniziativa e non si somma a Incredible Initiative', () => {
        const istinti = { slug: 'elven-instincts', livello: 9 };
        const solo = thief([istinti]);
        const entrambi = thief([istinti, { slug: 'incredible-initiative', livello: 3 }]);
        const misure = ['perception', 'initiative'];
        expect(valori(calcola(solo, 8).esiti, misure)).toEqual(valori(calcola(thief([]), 8).esiti, misure));
        const { perception } = valori(calcola(thief([]), 9).esiti, misure);
        if (typeof perception !== 'number') throw new Error('Percezione non giudicata');
        for (const s of [solo, entrambi]) {
            expect(valori(calcola(s, 9).esiti, misure)).toEqual({ perception, initiative: perception + 2 });
        }
    });
    it('Armor Proficiency: medie per il Ladro, esperto dal 13°', () => {
        const s = thief([{ slug: 'armor-proficiency', livello: 3 }]);
        expect(valori(calcola(s, 3).esiti, ['proficiency:medium', 'proficiency:heavy'])).toEqual({ 'proficiency:medium': 1, 'proficiency:heavy': 0 });
        expect(valori(calcola(s, 13).esiti, ['proficiency:medium'])).toEqual({ 'proficiency:medium': 2 });
    });
    it('Untrained Improvisation: livello −2, −1 dal 5°, livello dal 7°', () => {
        const s = thief([{ slug: 'untrained-improvisation', livello: 3 }]);
        expect(valori(calcola(s, 3).esiti, ['skill:athletics'])).toEqual({ 'skill:athletics': 1 + 1 });
        expect(valori(calcola(s, 5).esiti, ['skill:athletics'])).toEqual({ 'skill:athletics': 1 + 4 });
        expect(valori(calcola(s, 7).esiti, ['skill:athletics'])).toEqual({ 'skill:athletics': 1 + 7 });
    });
    it('Eclectic Skill: da non addestrato la competenza è il livello; con Untrained Improvisation vale il migliore', () => {
        const b = (talenti: Scelte['talenti']): Scelte => ({ ...bardo, talenti });
        // Bardo all'8°: Atletica non addestrata con For 0 (nessun aumento a For)
        expect(valori(calcola(b([{ slug: 'eclectic-skill', livello: 8 }]), 8).esiti, ['skill:athletics'])).toEqual({ 'skill:athletics': 8 });
        expect(valori(calcola(b([{ slug: 'eclectic-skill', livello: 8 }]), 7).esiti, ['skill:athletics'])).toEqual({ 'skill:athletics': 0 });
        expect(valori(calcola(b([{ slug: 'untrained-improvisation', livello: 3 }, { slug: 'eclectic-skill', livello: 8 }]), 8).esiti,
            ['skill:athletics'])).toEqual({ 'skill:athletics': 8 });
    });
    it('due copie di Skill Training: le maschere si sommano (verifica 1, R20)', () => {
        const s: Scelte = { ...bardo, talenti: [
            { slug: 'skill-training', livello: 2, scelte: { skill: 'arcana' } }, { slug: 'skill-training', livello: 4, scelte: { skill: 'athletics' } }] };
        const tipi = (l: number) => ['training:arcana', 'training:athletics', 'training:stealth'].map(k => calcola(s, l).esiti[k].tipo);
        expect(tipi(3)).toEqual(['mascherata', 'giudicata', 'giudicata']);
        expect(tipi(4)).toEqual(['mascherata', 'mascherata', 'giudicata']);
    });
    it('Nimble Crawl dal calcolo alla condizione: Prono senza Impreparato solo con Acrobazia leggendaria (verifica 1, R5)', () => {
        const s: Scelte = { ...thief([{ slug: 'nimble-crawl', livello: 2 }]), aumentiAbilita: { 3: 'acrobatics', 7: 'acrobatics', 15: 'acrobatics' } };
        const ca = (l: number) => variazioni('prone', 1, ['ac'], calcola(s, l).contesto).ac;
        expect(ca(15)).toMatchObject({ tipo: 'giudicata', valore: 0 });
        expect(ca(14)).toMatchObject({ tipo: 'giudicata', valore: -2 });
    });
    it('un talento sopra il livello è ignorato (invariante del builder)', () => {
        const s = thief([{ slug: 'toughness', livello: 5 }]);
        expect(valori(calcola(s, 4).esiti, ['maxHP'])).toEqual({ maxHP: 8 + 10 * 4 });
        expect(valori(calcola(s, 5).esiti, ['maxHP'])).toEqual({ maxHP: 8 + 11 * 5 + 5 });
    });
    it('un talento non modellato maschera le misure delle sue regole grezze', () => {
        // Weapon Proficiency (PC p. 265, righe 20487-20498): il Ladro ha già le armi da guerra, quindi un'arma avanzata a scelta; il
        // pugno non c'entra (prima era coperto anche lui)
        const c = calcola(thief([{ slug: 'weapon-proficiency', livello: 1 }]), 1);
        expect(c.esiti['proficiency:advanced'].tipo).toBe('mascherata');
        expect(c.esiti['attack:fist'].tipo).toBe('giudicata');
        expect(c.esiti.fortitude.tipo).toBe('giudicata');
        expect(esitoDi(c, 'skill:inventata').tipo).toBe('fuori dominio');
    });
    it('la maschera non copre ciò che la regola grezza non tocca', () => {
        // Nimble Dodge: +2 alla CA solo contro l'attacco che lo innesca (FlatModifier con predicato)
        expect(calcola(thief([{ slug: 'nimble-dodge', livello: 1 }]), 1).esiti.ac.tipo).toBe('giudicata');
        // Diehard, Gang Up, Pet: percorsi che nessuna misura legge
        for (const t of ['diehard', 'gang-up']) expect(mascheraTalento(t).schemi).toEqual([]);
        // la Velocità e l'opzione Fast sono dell'animale, non del PG (Codex R10)
        expect(mascheraTalento('pet').schemi).toEqual([]);
        // Multilingual e Hefty Hauler: solo lingue e Ingombro
        expect(mascheraTalento('multilingual').schemi).not.toContain('*');
        expect(mascheraTalento('hefty-hauler').schemi).toEqual(['bulk']);
        // Viking Shieldbearer: una sola arma a scelta, non il pugno; Specialty Crafting: «metal armor» non è la CA
        expect(copre(mascheraTalento('viking-shieldbearer').schemi, 'attack:fist')).toBe(false);
        expect(copre(mascheraTalento('specialty-crafting').schemi, 'ac')).toBe(false);
    });
    it('Avenger: l’abilità della divinità dal JSON grezzo, scelta se sono due', () => {
        const avenger = (abilitaDivina?: string): Scelte => ({ ...thief(), sottoclasse: 'Avenger', divinita: 'shelyn', abilitaDivina });
        // Shelyn: Artigianato o Esibizione (system.skill del JSON)
        expect(valori(calcola(avenger('crafting'), 1).esiti, ['training:crafting', 'training:performance', 'training:religion']))
            .toEqual({ 'training:crafting': 1, 'training:performance': 0, 'training:religion': 1 });
        expect(valori(calcola(avenger(), 1).esiti, ['training:crafting', 'training:performance']))
            .toEqual({ 'training:crafting': 0, 'training:performance': 0 });
    });
    it('con un’armatura le abilità di For e Des e la Velocità sono giudicate con la penalità (prima C2, ora oggetti.test.ts)', () => {
        // Leggera con −1 alla prova e Forza +2 (For del Thief +1): −1 a Acrobazia, Atletica, Furtività, Latrocinio (PC p. 271)
        const leggera = { categoria: 'light' as const, bonus: 1, limiteDes: 4, penalitaProva: -1, penalitaVelocita: 0, forza: 2, tratti: [] };
        const { esiti } = calcola({ ...thief(), armatura: leggera }, 1);
        expect(valori(esiti, ['skill:acrobatics', 'skill:athletics', 'skill:stealth', 'skill:thievery', 'speed', 'skill:arcana', 'ac']))
            .toEqual({ 'skill:acrobatics': 6, 'skill:athletics': 0, 'skill:stealth': 6, 'skill:thievery': 6, speed: 25, 'skill:arcana': 1, ac: 18 });
    });
    it('un talento sconosciuto maschera tutto', () => {
        expect(mascheraTalento('talento-che-non-esiste')).toEqual({ schemi: ['*'], trovato: false, ignote: [], concesse: ['*'] });
    });
    it('copre: nome esatto, prefisso e tutto', () => {
        expect(copre(['skill:*'], 'skill:arcana')).toBe(true);
        expect(copre(['skill:*'], 'training:arcana')).toBe(false);
        expect(copre(['ac'], 'ac')).toBe(true);
        expect(copre(['*'], 'maxHP')).toBe(true);
    });
});
