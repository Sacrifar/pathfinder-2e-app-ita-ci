// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { builtinEnvironments, type EnvironmentReturn } from 'vitest/environments';
import { ancestries, classes, getFeatById, getFeats } from '../../data';
import { getSpecializationsForClass } from '../../data/classSpecializations';
import { createEmptyCharacter } from '../../types';
import { prepareCharacterUpdate } from '../../utils/characterUpdate';
import type { LoadedFeat } from '../../data/pf2e-loader';
import { isCustomId } from '../../utils/customPack';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { valuta, type Dizionario, type Fatti } from '../banco/requisiti';
import type { TipoPosto } from '../banco/piano';
import type { Lettore } from './catalogo';
import { confrontaDomini, confrontaListe, contiListe } from './listeInterne';
import { aggiungi, conTalento, pgPer, trova } from './offerta';
import { pannello, postiDelPannello, primaDelPosto } from './offertaPannello';
import { confrontaVersi, contiVuoti, offertaDellApp, type Conti, type LettoreOfferta } from './offertaVersi';

let dom: EnvironmentReturn;
beforeAll(async () => { dom = await builtinEnvironments['happy-dom'].setup(globalThis, {}); });
afterAll(async () => { await dom.teardown(globalThis); });

const parti = Number(process.env.CERT_PARTI ?? 1);
const parte = Number(process.env.CERT_PARTE ?? 0);
const POSTI = ['class', 'ancestry', 'skill', 'general'];
const talenti = () => getFeats().filter(f => !isCustomId(f.id));
const livello = (f: LoadedFeat) => Math.max(1, f.level);

/** I requisiti che il testo non permette di giudicare si dichiarano, coi più frequenti in testa: non sono né verdi né rossi */
const dichiara = (titolo: string, { ignoti, ...conti }: Conti) => console.warn(titolo, JSON.stringify(conti),
    'non leggibili', ignoti.size, 'per', [...ignoti.values()].reduce((a, b) => a + b, 0), 'voci', JSON.stringify([...ignoti].sort((a, b) => b[1] - a[1]).slice(0, 25)));

it('ogni talento dei dati sulla scheda fatta per lui, nei due versi', { timeout: 7200000 }, () => {
    const errori: string[] = [], conti = contiVuoti();
    for (const [i, f] of talenti().filter(x => POSTI.includes(x.category)).entries()) {
        if (i % parti === parte) confrontaVersi(pgPer(f, livello(f), false), f.category as TipoPosto, livello(f), conti, (v, d) => errori.push(v + ' (' + d + ')'), [f]);
    }
    dichiara('su misura', conti);
    expect.soft(conti.giudicati).toBeGreaterThan(0);
    expect.soft(errori).toEqual([]);
});

it('tutto il catalogo in ogni posto delle schede del pannello, nei due versi', { timeout: 7200000 }, () => {
    const errori = new Map<string, string[]>(), conti = contiVuoti();
    for (const c of pannello((_, i) => i % parti === parte)) for (const [tipo, l] of postiDelPannello(c)) {
        confrontaVersi(primaDelPosto(c, l), tipo, l, conti, (v, d) => errori.set(v, [...errori.get(v) ?? [], d]));
    }
    dichiara('pannello', conti);
    expect.soft(conti.giudicati).toBeGreaterThan(0);
    // Lo stesso talento torna in ogni posto: una riga per voce, con il primo caso e quanti sono
    expect.soft([...errori].map(([v, d]) => v + ' (' + d[0] + ', ' + d.length + ' posti)').sort()).toEqual([]);
});

it('le liste dentro i talenti hanno tutte e sole le opzioni ammesse', { timeout: 7200000 }, () => {
    const errori: string[] = [], conti = contiListe();
    // Una riga per lista e per verso, con quante opzioni sono e le prime: Diverse Mystery da sola ne avrebbe 475
    const opzioni = new Map<string, string[]>();
    const segna = (dove: (v: string, d: string) => string, quale: (v: string, d: string) => string) => (v: string, d: string) => { opzioni.set(dove(v, d), [...opzioni.get(dove(v, d)) ?? [], quale(v, d)]); };
    const perLista = segna(v => v.replace(/ \S+$/, ''), v => v.split(' ').at(-1)!);
    const perDivinita = segna((v, d) => v.replace(/ \S+$/, '') + ' per ' + d, v => v.split(' ').at(-1)!);
    for (const [i, f] of talenti().filter(x => (x.rules ?? []).some((r: { key?: string }) => r.key === 'ChoiceSet')).entries()) {
        if (i % parti !== parte) continue;
        const c = conTalento(pgPer(f, livello(f), false), f, livello(f)), n = c ? trova(c, f, livello(f)) : -1;
        if (c && n >= 0) confrontaListe(c, n, f, conti, perLista);
        else errori.push('scheda non costruita per ' + f.id);
    }
    confrontaDomini((_, i) => i % parti === parte, conti, perDivinita);
    for (const [v, o] of opzioni) errori.push(v + ' ' + o.length + ': ' + o.slice(0, 8).join(', '));
    console.warn('liste', JSON.stringify({ ...conti, nonLette: [...conti.nonLette] }));
    expect.soft(conti.giudicate).toBeGreaterThan(0);
    expect.soft(errori).toEqual([]);
});

describe('un difetto sintetico fa diventare rossa la sua chiave', () => {
    /** I rilievi su un talento solo, con l'offerta dell'app cambiata da `cambia` */
    const versi = (id: string, cambia: (m: ReturnType<LettoreOfferta>) => void, prima = (f: LoadedFeat) => pgPer(f, livello(f), false), l = livello(getFeatById(id)!), tipo?: TipoPosto) => {
        const f = getFeatById(id)!, voci: string[] = [];
        confrontaVersi(prima(f), tipo ?? f.category as TipoPosto, l, contiVuoti(), v => voci.push(v), [f], (...x) => {
            const m = offertaDellApp(...x);
            cambia(m);
            return m;
        });
        return voci;
    };
    const sempre = (m: ReturnType<LettoreOfferta>, id: string) => m.set(id, () => ({ scegliibile: true, avvisi: [], motivi: [] }));

    const scheda = (nome: string, livello: number, via?: string) => {
        const classId = classes.find(k => k.name === nome)!.id;
        const classSpecializationId = via ? getSpecializationsForClass(classId).flatMap(g => g.options).find(o => o.name === via)!.id : undefined;
        return prepareCharacterUpdate({ ...createEmptyCharacter(), classId, classSpecializationId, level: livello,
            manualSkillTraining: ['Acrobatics', 'Arcana', 'Crafting', 'Diplomacy', 'Athletics'], skillIncreases: { 3: 'Crafting' } });
    };
    it('il privilegio restringe il posto e conserva i talenti della sua abilità', () => {
        for (const [classe, via, ammesso, vietato] of [
            ['Swashbuckler', 'Wit', 'group-impression', 'additional-lore'],
            ['Swashbuckler', 'Gymnast', 'cat-fall', 'arcane-sense'],
            ['Investigator', 'Empiricism', 'additional-lore', 'titan-wrestler'],
            ['Investigator', 'Interrogation', 'arcane-sense', 'cat-fall'],
        ]) {
            const prima = () => scheda(classe, 3, via);
            expect(versi(ammesso, () => {}, prima, 3)).toEqual([]);
            expect(versi(ammesso, m => m.delete(ammesso), prima, 3)).toEqual(['skill ' + ammesso + ' non offerto']);
            expect(versi(vietato, () => {}, prima, 3)).toEqual([]);
            expect(versi(vietato, m => sempre(m, vietato), prima, 3)).toEqual(['skill ' + vietato + ' offerto nel posto sbagliato']);
        }
    });
    it('classe alternativa e talenti aggiuntivi conservano grado e Dedizioni estranee', () => {
        for (const [nome, via, id, l] of [
            ['Guardian', '', 'phalanx-formation', 2], ['Guardian', '', 'mighty-bulwark', 8],
            ['Gunslinger', 'Way of the Drifter', 'dual-weapon-reload', 1],
            ['Gunslinger', 'Way of the Spellshot', 'basic-arcana', 4],
            ['Gunslinger', 'Way of the Spellshot', 'basic-wizard-spellcasting', 4],
            ['Inventor', 'Light Mortar Innovation', 'field-artillery', 6],
            ['Inventor', 'Light Mortar Innovation', 'master-siege-engineer', 16],
            ['Investigator', 'Esoterica', 'cast-out', 6],
        ] as const) {
            const prima = () => scheda(nome, l, via);
            expect.soft(versi(id, () => {}, prima, l), id).toEqual([]);
            expect.soft(versi(id, m => m.delete(id), prima, l), id).toEqual(['class ' + id + ' non offerto']);
        }
        // L'Inventore al 6° è già esperto di Artigianato. Alziamo il requisito lasciando invariata la Dedizione.
        const artiglieria = getFeatById('field-artillery')!;
        const guasto = { ...artiglieria, prerequisites: artiglieria.prerequisites.map(t => t.replace('expert in Crafting', 'legendary in Crafting')) };
        const errori: string[] = [];
        confrontaVersi(scheda('Inventor', 6, 'Light Mortar Innovation'), 'class', 6, contiVuoti(), v => errori.push(v), [guasto],
            () => sempre(new Map(), guasto.id));
        expect(errori).toEqual(['class field-artillery offerto senza «legendary in Crafting»']);
        expect(versi('cast-out', m => sempre(m, 'cast-out'), () => scheda('Investigator', 6, 'Empiricism'), 6))
            .toContain('class cast-out offerto senza «Exorcist Dedication»');
    });

    it('un talento legale che sparisce dall’elenco, o che resta e non si può scegliere', () => {
        for (const id of ['sudden-charge', 'toughness', 'cat-fall', 'dwarven-lore']) {
            expect(versi(id, () => {}), id).toEqual([]);
            expect(versi(id, m => m.delete(id)), id).toEqual([getFeatById(id)!.category + ' ' + id + ' non offerto']);
            expect(versi(id, m => m.set(id, () => ({ scegliibile: false, avvisi: [], motivi: ['prova'] }))), id).toEqual([getFeatById(id)!.category + ' ' + id + ' offerto ma non selezionabile']);
        }
    });
    it('un talento offerto sopra il livello, nel posto di un’altra classe, senza un prerequisito', () => {
        const guerriero = () => pgPer(getFeatById('felling-strike')!, 1, false);
        expect(versi('felling-strike', () => {}, guerriero, 1)).toEqual([]);
        expect(versi('felling-strike', m => sempre(m, 'felling-strike'), guerriero, 1)).toEqual(['class felling-strike offerto sopra il livello']);
        expect(versi('nimble-dodge', m => sempre(m, 'nimble-dodge'), guerriero, 1)).toEqual(['class nimble-dodge offerto nel posto sbagliato']);
        // A 1° nessuno è esperto in Atletica
        const senza = versi('powerful-leap', m => sempre(m, 'powerful-leap'), guerriero, 2);
        expect(senza).toEqual(['skill powerful-leap offerto senza «expert in Athletics»']);
    });
    it('un talento già preso che si ripropone, e un ripetibile che non si ripropone', () => {
        const giaPreso = (f: LoadedFeat) => ({ ...conTalento(pgPer(f, 3, false), f, 3)!, level: 7 });
        expect(versi('toughness', () => {}, giaPreso, 7)).toEqual([]);
        expect(versi('toughness', m => sempre(m, 'toughness'), giaPreso, 7)).toEqual(['general toughness riproposto benché già preso']);
        expect(versi('armor-proficiency', () => {}, giaPreso, 7)).toEqual([]);
        expect(versi('armor-proficiency', m => m.delete('armor-proficiency'), giaPreso, 7)).toEqual(['general armor-proficiency non offerto']);
    });
    it('una lista con un’opzione in meno, o con una che il testo non ammette', () => {
        const lista = (id: string, cambia: (o: ReturnType<Lettore>[number]['options']) => ReturnType<Lettore>[number]['options']) => {
            const f = getFeatById(id)!, l = livello(f), c = conTalento(pgPer(f, l, false), f, l)!, voci: string[] = [];
            confrontaListe(c, trova(c, f, l), f, contiListe(), v => voci.push(v), (...x) => getFeatPlanChoices(...x).map(b => ({ ...b, options: cambia(b.options) })));
            return voci;
        };
        for (const id of ['general-training', 'evolved-spellhorn', 'basic-maneuver']) {
            expect(lista(id, o => o), id).toEqual([]);
            expect(lista(id, o => o.slice(5)).some(v => v.includes(' manca ')), id).toBe(true);
        }
        expect(lista('general-training', o => [...o, { value: 'sudden-charge', label: 'Sudden Charge' }])).toEqual(['lista general-training feat di troppo sudden-charge']);
    });
    it('Sensi Animali offre scurovisione solo con visione crepuscolare già posseduta', () => {
        const f = getFeatById('animal-senses')!;
        const umano = pgPer(f, 1, false);
        const elfo = { ...umano, ancestryId: ancestries.find(a => a.name === 'Elf')!.id };
        const prima = conTalento(umano, f, 1)!;
        const seconda = aggiungi({ ...prima, level: 5 }, f, 5)!;
        const verifica = (c: typeof umano, difetto?: 'aggiungi' | 'togli') => {
            const voci: string[] = [];
            confrontaListe(c, trova(c, f, c.level), f, contiListe(), v => voci.push(v), (...x) =>
                getFeatPlanChoices(...x).map(b => {
                    if (difetto === 'aggiungi') return { ...b, options: [...b.options, { value: 'darkvision', label: 'Darkvision' }] };
                    if (difetto === 'togli') return { ...b, options: b.options.filter(o => o.value !== 'darkvision') };
                    return b;
                }));
            return voci;
        };
        expect.soft(verifica(prima)).toEqual([]);
        expect.soft(verifica(prima, 'aggiungi')).toEqual(['lista animal-senses animalSenses di troppo darkvision']);
        for (const conVista of [aggiungi(elfo, f, 1)!, seconda]) {
            expect.soft(verifica(conVista)).toEqual([]);
            expect.soft(verifica(conVista, 'togli')).toEqual(['lista animal-senses animalSenses manca darkvision']);
        }
    });
    it('un dominio che manca alla divinità, o che non è suo', () => {
        const domini = (cambia: (o: string[]) => string[]) => {
            const voci: string[] = [];
            confrontaDomini(d => d.name === 'Abadar', contiListe(), v => voci.push(v), (...x) => getFeatPlanChoices(...x).map(b => ({ ...b, options: cambia(b.options.map(o => o.value)).map(v => ({ value: v, label: v })) })));
            return voci;
        };
        expect(domini(o => o)).toEqual([]);
        expect(domini(o => o.filter(x => x !== 'cities'))).toEqual(['lista domain-initiate manca il dominio cities', 'lista deitys-domain manca il dominio cities']);
        expect(domini(o => [...o, 'death'])).toEqual(['lista domain-initiate di troppo il dominio death', 'lista deitys-domain di troppo il dominio death']);
    });
});

describe('il lettore dei requisiti', () => {
    const fatti: Fatti = {
        abilita: new Map([['athletics', 2], ['stealth', 1], ['arcana', 0], ['nature', 1], ['warfare lore', 1]]), percezione: 2, salvezze: { fortitude: 1, reflex: 2, will: 3 },
        caratteristiche: { str: 3, dex: 1, con: 0, int: 0, wis: 0, cha: 1 }, talenti: new Set(['power attack', 'dandy dedication']), privilegi: new Set(['sneak attack']),
        archetipoDiClasse: false, classe: 'bard', sottoclassi: new Set(['enigma']), retaggio: 'ancient elf', stirpe: 'elf', tratti: new Set(['elf', 'plant']), focalizzazione: true, slotDiClasse: true, senzaMagia: false,
    };
    const dizionario: Dizionario = {
        talenti: new Set(['power attack', 'dandy dedication', 'celebrity dedication', 'quick repair', 'base kinesis', 'trick or treat']), privilegi: new Map([['sneak attack', new Set(['rogue'])], ['rage', new Set(['barbarian'])]]),
        sottoclassi: new Map([['enigma muse', { classe: 'bard', nome: 'enigma' }], ['warrior muse', { classe: 'bard', nome: 'warrior' }]]),
        retaggi: new Set(['ancient elf', 'arctic elf']), altreVoci: new Set(['base kinesis']),
    };
    it('dice sì, no o non leggibile', () => {
        for (const [testo, atteso] of [
        ['expert in Athletics', true], ['master in Athletics', false], ['trained in Arcana or Stealth', true], ['trained in Arcana and Stealth', false], ['trained in Athletics or Warfare Lore', true],
        ['trained in Nature, Charisma +1', true], ['trained in Nature, Charisma +2', false], ['trained in Athletics, Quick Repair', false], ['trained in Stealth as well as either Arcana or Nature', true],
        ['trained in Arcana as well as either Stealth or Nature', false], ['Strength +2 or Dexterity +2', true], ['Dexterity or Wisdom +2', false], ['master in Will saves', true], ['expert in Perception', true],
        ['Power Attack', true], ['Celebrity Dedication', false], ['Celebrity or Dandy Dedication', true], ['Trick or Treat', false], ['enigma muse', true], ['warrior muse', false], ['arctic elf heritage', false], ['focus pool', true],
        ['ability to cast spells from spell slots', true], ['Base Kinesis', undefined], ['ardande trait, plant trait, or wood trait', true], ['ardande trait or wood trait', undefined], ['member of the Pathfinder Society', undefined], ['evil alignment', undefined], ['trained in martial weapons', undefined],
        ] as const) expect(valuta(testo, fatti, dizionario), testo).toBe(atteso);
    });
});
