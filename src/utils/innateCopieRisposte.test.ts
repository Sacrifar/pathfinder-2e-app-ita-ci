/**
 * Due copie dello stesso talento con risposte diverse: vale la più bassa, l'altra resta nel piano con la propria risposta e la propria
 * spesa. Tolta la più bassa, l'incantesimo già lanciato è ancora lanciato.
 */
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { getFeatById, getFeats } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { getInnateSpellSource, isInnateSpellSource } from '../data/innateSpellSources';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { provaSequenze } from './__fixtures__/sequenzeCasuali';
import { prepareCharacterUpdate as salva } from './characterUpdate';
import { getFeatPlanChoices } from './featPlanChoices';
import { parseFeatChoices } from './featChoiceParsing';
import { isRepeatableFeatId } from './featSlotUsage';
import { innateRowKey, restInnateUses, spendInnateUse } from './innateRows';
import type { PlanChoiceLabels } from './planChoiceTypes';
import { prepareStoredCharacter } from './prepareStoredCharacter';

const etichette: PlanChoiceLabels = { language: 'en', t: k => k, getName: e => e.name, dataOrder: true };
const riaperto = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const righe = (c: Character) => (c.spellcasting?.innateSpells ?? []).filter(s => s.maxUses > 0 && s.maxUses < 999);
const usi = (c: Character) => Object.fromEntries(righe(c).map(s => [s.spellId, `${s.uses}/${s.maxUses}`]));
const spendi = (c: Character) => salva(righe(c).reduce((x, r) => ({ ...x,
    spellcasting: { ...x.spellcasting!, innateSpells: spendInnateUse(x.spellcasting!.innateSpells!, innateRowKey(r)) } }), c));
/** Come il riposo lungo di RestModal: usi pieni, e ciò che è nascosto si dimentica */
const applyRest = (c: Character): Character => ({ ...c, spellcasting: c.spellcasting && { ...c.spellcasting,
    innateSpells: restInnateUses(c.spellcasting.innateSpells ?? [], r => r.maxUses, false), dormantInnateSpells: undefined } });
const indice = (c: Character, level: number) => c.feats.findIndex(f => f.level === level && f.customSlot);
const caselle = (c: Character, level: number) => getFeatPlanChoices(c, etichette, indice(c, level)).filter(b => b.options.length);
const togli = (c: Character, level: number) => salva({ ...c, feats: c.feats.filter((_, i) => i !== indice(c, level)) });

/** `customSlot`: un posto aggiunto a mano, così un talento di archetipo vale anche senza la sua Dedizione */
const voce = (featId: string, level: number): CharacterFeat => ({ featId, level, source: 'class', slotType: 'class', customSlot: true });
const scheda = (classe: string, level: number, ...feats: CharacterFeat[]) =>
    salva({ ...createEmptyCharacter(), classId: getClassIdByName(classe)!, level, feats } as Character);
/** Tutte le caselle con la prima opzione, comprese quelle che si aprono dopo */
function rispondi(c: Character, level: number): Character {
    for (let giri = 0; giri < 8; giri++) {
        const vuota = caselle(c, level).find(b => !b.value);
        if (!vuota) break;
        c = salva(vuota.select(c, vuota.options.find(o => !caselle(c, level).some(b => b.value === o.value))?.value ?? vuota.options[0].value));
    }
    return c;
}
/** Un'altra risposta sulla copia di quel livello, che le cambia l'incantesimo con usi contati */
function cambia(c: Character, level: number): Character | undefined {
    const prima = Object.keys(usi(c)).join();
    for (const { id, value } of caselle(c, level)) {
        const box = () => caselle(c, level).find(b => b.id === id)!;
        for (const o of box().options.filter(x => x.value !== value).slice(0, 4)) {
            const dopo = salva(box().select(c, o.value));
            const nuovi = Object.keys(usi(dopo));
            if (nuovi.length && nuovi.join() !== prima && !nuovi.some(k => prima.includes(k))) return dopo;
        }
    }
}

const BACKUP = 'backup-runic-enhancement';

it.each([['slug', false], ['_id', false], ['slug', true]] as const)('Backup Runic Enhancement al 3° speso, copia al 1° con un altro incantesimo (%s, riaprendo %s)', (id, riapre) => {
    const dopo = riapre ? riaperto : (c: Character) => c;
    const def = getFeatById(BACKUP)!;
    const featId = id === '_id' ? def.rawId! : def.id;
    const c = dopo(spendi(rispondi(scheda('Runesmith', 5, voce(featId, 3)), 3)));
    const [speso] = Object.keys(usi(c));
    expect(usi(c)).toEqual({ [speso]: '0/1' });

    // La copia nuova prende le risposte dell'altra: stesso talento, stesso incantesimo, stessa spesa
    const due = dopo(salva({ ...c, feats: [...c.feats, voce(featId, 1)] }));
    expect(usi(due)).toEqual({ [speso]: '0/1' });
    expect(usi(dopo(togli(due, 1)))).toEqual({ [speso]: '0/1' });

    // Con un'altra risposta ha i propri usi, e la spesa dell'altra aspetta
    const altra = dopo(cambia(due, 1)!);
    const [nuovo] = Object.keys(usi(altra));
    expect(nuovo).not.toBe(speso);
    expect(usi(altra)).toEqual({ [nuovo]: '1/1' });
    expect(usi(dopo(togli(altra, 1)))).toEqual({ [speso]: '0/1' });
    // Anche passando per altri livelli, o spendendo la più bassa
    const salti = [2, 1, 5].reduce((x, level) => dopo(salva({ ...x, level })), altra);
    expect(usi(dopo(togli(salti, 1)))).toEqual({ [speso]: '0/1' });
    const spese = dopo(spendi(altra));
    expect(usi(spese)).toEqual({ [nuovo]: '0/1' });
    expect(usi(dopo(togli(spese, 1)))).toEqual({ [speso]: '0/1' });
    // Al 2° la copia del 3° è sopra il livello: tolta l'altra non c'è niente, e risalendo l'uso è ancora speso
    const sotto = dopo(togli(dopo(salva({ ...altra, level: 2 })), 1));
    expect(usi(sotto)).toEqual({});
    expect(usi(dopo(salva({ ...sotto, level: 5 })))).toEqual({ [speso]: '0/1' });
});

it('cambiata la risposta dell\'unica copia, o della copia nascosta, la spesa si dimentica', () => {
    const c = spendi(rispondi(scheda('Runesmith', 5, voce(BACKUP, 3)), 3));
    const [speso] = Object.keys(usi(c));
    const cambiata = cambia(c, 3)!;
    expect(Object.values(usi(cambiata))).toEqual(['1/1']);
    const tornata = cambia(cambiata, 3)!;
    expect(usi(tornata)).toEqual({ [speso]: '1/1' });

    const due = cambia(salva({ ...c, feats: [...c.feats, voce(BACKUP, 1)] }), 1)!;
    const nascosta = caselle(due, 3).find(b => b.value === speso || b.options.some(o => o.value === speso))
        ?? caselle(due, 3).find(b => b.options.length > 1)!;
    const altra = salva(nascosta.select(due, nascosta.options.find(o => o.value !== nascosta.value)!.value));
    expect(Object.values(usi(togli(altra, 1)))).toEqual(['1/1']);
});

/**
 * Regola scritta senza guardare l'app: si vede la risposta della copia più bassa al livello attuale; un incantesimo lanciato resta lanciato
 * finché una copia del piano, visibile o no, lo sceglie.
 */
describe('Sequenze casuali con le copie di Mask of Power', () => {
    const INCANTESIMI = ['4koZzrnMXhhosn0D', 'R8bqnYiThB6MYTxD', 'Gb7SeieEvd0pL2Eh'];
    type Gesto = { fai: 'livello' | 'spendi' | 'scegli' | 'togli' | 'riapri' | 'riposa'; level: number; quale: number };
    it('la spesa segue la risposta, non la copia che si vede', async () => {
        await provaSequenze(fc.record({
            id: fc.constantFrom('slug', '_id'),
            gesti: fc.array(fc.record({
                fai: fc.constantFrom<Gesto['fai']>('livello', 'livello', 'spendi', 'spendi', 'spendi', 'scegli', 'scegli', 'scegli', 'togli', 'togli', 'riapri', 'riposa'),
                level: fc.integer({ min: 1, max: 6 }),
                quale: fc.nat({ max: 2 }),
            }), { minLength: 1, maxLength: 14, size: 'max' }),
        }), {
            casi: 60, seme: 20261224,
            sempre: [{ id: 'slug', gesti: [{ fai: 'scegli', level: 3, quale: 0 }, { fai: 'spendi', level: 1, quale: 0 }, { fai: 'scegli', level: 1, quale: 1 }, { fai: 'togli', level: 1, quale: 0 }] }],
        }, ({ id, gesti }, diario) => {
            const def = getFeatById('mask-of-power')!;
            const copie = new Map<number, string>();
            let speso = new Set<string>();
            let livello = 6;
            let c = scheda('Fighter', livello);
            const feats = () => [...copie].map(([level, risposta]) => ({ ...voce(id === '_id' ? def.rawId! : def.id, level), choices: [risposta] }));
            for (const { fai, level, quale } of gesti) {
                const visibile = () => copie.get(Math.min(...[...copie.keys()].filter(l => l <= livello)));
                diario.push(`${fai} ${level}/${quale}`);
                if (fai === 'livello') c = salva({ ...c, level: livello = level });
                else if (fai === 'spendi') {
                    c = spendi(c);
                    if (visibile()) speso.add(visibile()!);
                } else if (fai === 'riposa') {
                    c = salva(applyRest(c));
                    speso = new Set();
                } else if (fai === 'riapri') c = riaperto(c);
                else {
                    if (fai === 'scegli') copie.set(level, INCANTESIMI[quale]); else copie.delete(level);
                    c = salva({ ...c, feats: feats() });
                    speso = new Set([...speso].filter(s => [...copie.values()].includes(s)));
                }
                const atteso = visibile() ? { [visibile()!]: speso.has(visibile()!) ? '0/1' : '1/1' } : {};
                if (JSON.stringify(usi(c)) !== JSON.stringify(atteso)) throw new Error(`${JSON.stringify(usi(c))} invece di ${JSON.stringify(atteso)}`);
            }
        });
    });
});

it('ogni talento non ripetibile con un innato a scelta: la spesa della copia nascosta resta', { timeout: 300_000 }, () => {
    const provati: string[] = [], persi: string[] = [];
    for (const def of getFeats()) {
        const fonte = isInnateSpellSource(def.id) || isInnateSpellSource(def.rawId!) ? getInnateSpellSource(def.id) ?? getInnateSpellSource(def.rawId!) : undefined;
        if (isRepeatableFeatId(def.id) || !(fonte?.spellSelection || fonte?.spellSelections || parseFeatChoices(def).some(c => c.type === 'spell'))) continue;
        const alto = Math.min(20, Math.max(3, def.level ?? 1)), basso = alto - 2;
        const c = spendi(rispondi(scheda('Fighter', 20, voce(def.id, alto)), alto));
        const spesi = usi(c);
        if (!Object.keys(spesi).length) continue;
        const due = cambia(salva({ ...c, feats: [...c.feats, voce(def.id, basso)] }), basso);
        if (!due) continue;
        provati.push(def.id);
        const dopo = usi(togli(riaperto(due), basso));
        if (JSON.stringify(dopo) !== JSON.stringify(spesi)) persi.push(`${def.id}: ${JSON.stringify(dopo)} invece di ${JSON.stringify(spesi)}`);
    }
    expect(persi).toEqual([]);
    expect(provati.length).toBeGreaterThan(20);
});
