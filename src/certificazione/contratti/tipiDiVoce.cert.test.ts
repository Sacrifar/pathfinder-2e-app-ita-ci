// @vitest-environment node
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { builtinEnvironments, type EnvironmentReturn } from 'vitest/environments';
import { getFeatById, getFeats, getHeritagesForAncestry } from '../../data';
import type { LoadedFeat } from '../../data/pf2e-loader';
import type { Character, CharacterFeat } from '../../types';
import { getSkillProficienciesBeforeIncrease } from '../../utils/characterRecalculator';
import { _resetCharacterStorageForTests, CHARACTERS_STORAGE_KEY } from '../../utils/characterStorage';
import { prepareCharacterUpdate as salva } from '../../utils/characterUpdate';
import { pickFeat, selectHeritage } from '../../utils/featActions';
import { parseGrantedItems } from '../../utils/featChoiceParsing';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { getCharacterSkillIncreaseLevels } from '../../utils/levelingSchedule';
import { HERITAGE_GRANT_PREFIX } from '../../utils/originGrants';
import { applySkillIncrease, getIncreasableSkills } from '../../utils/skillActions';
import type { Azione } from '../banco/azioni';
import { indice, slug } from '../strati/proprieta';
import { enLabels, type Costruito } from '../strati/scelte';
import { scheda } from './scenari';
import { concessa, dalleRegole, RIDATE, siRigenera, tipoDiVoce } from './tipiDiVoce';

let dom: EnvironmentReturn;
beforeAll(async () => { dom = await builtinEnvironments['happy-dom'].setup(globalThis, {}); });
afterEach(() => {
    _resetCharacterStorageForTests();
    localStorage.removeItem(CHARACTERS_STORAGE_KEY);
});
const COMANDI = ['ensureGrantedFeat', 'originGrants', 'grantOwnership'].map(m => '../../utils/' + m);
afterAll(async () => {
    await dom.teardown(globalThis);
    for (const m of COMANDI) vi.doUnmock(m);
    vi.resetModules();
});

/** Le abilità di cui le regole del talento guardano il grado prima di concedere un talento */
const abilitaRichieste = (feat: LoadedFeat) => parseGrantedItems(feat).filter(g => g.type === 'feat')
    .flatMap(g => [...(JSON.stringify(g.predicate) ?? '').matchAll(/skill:([a-z-]+):rank/g)].map(m => m[1]));

/** La scheda di 20° con gli aumenti rifatti: quell'abilità sale appena può, fino a leggendaria */
function leggendaria(base: Character, id: string): Character {
    let c = salva({ ...base, skillIncreases: {} });
    for (const l of getCharacterSkillIncreaseLevels(c)) {
        const possibili = getIncreasableSkills(getSkillProficienciesBeforeIncrease(c, l), l);
        c = salva(applySkillIncrease(c, l, (possibili.find(s => s.id === id) ?? possibili[0]).name));
    }
    expect(c.skills.find(s => s.name.toLowerCase() === id)?.proficiency, id).toBe('legendary');
    return c;
}

/**
 * Ogni talento dei dati che per regola ne concede un altro, sulla scheda di un Ladro e di un Bardo, senza la voce concessa: quelle che il
 * ricalcolo scrive da solo. Il talento si mette senza guardare i prerequisiti; se la voce viene da una casella si prova ogni risposta.
 */
it('le voci che il ricalcolo ridà benché le diano anche i dati sono quelle dichiarate, né una di meno né una di più', { timeout: 1800000 }, () => {
    const ridate = new Set<string>();
    let [talenti, risposte] = [0, 0];
    const concedono = getFeats().filter(f => parseGrantedItems(f).some(g => g.type === 'feat'));
    // «As soon as you meet the prerequisites…»: chi concede a un grado si guarda anche coi gradi leggendari di quell'abilità
    const aUnGrado = concedono.filter(f => abilitaRichieste(f).length);
    const richieste = [...new Set(aUnGrado.flatMap(abilitaRichieste))].sort();
    expect(richieste).toEqual(['athletics', 'crafting', 'intimidation', 'society']);
    const partenze = [scheda('rogue', 'racket_thief'), scheda('bard', 'muse_maestro')];
    for (const [base, elenco] of [...partenze.map(c => [c, concedono] as const),
        ...partenze.flatMap(c => richieste.map(id => [leggendaria(c, id), aUnGrado] as const))]) {
        const sue = new Set(base.feats);
        for (const feat of elenco) {
            talenti++;
            const guarda = (c: Character) => {
                // Restano la scheda di partenza e il talento con le sue risposte: ogni altra voce la deve ridare il ricalcolo
                const nudo = salva({ ...c, feats: c.feats.filter(f => sue.has(f) || !concessa(f)) });
                for (const f of nudo.feats) if (concessa(f) && !base.feats.some(x => slug(x.featId) === slug(f.featId) && x.grantedBy === f.grantedBy)
                    && dalleRegole(feat, slug(f.featId))) ridate.add(feat.id + '/' + slug(f.featId));
            };
            const voce: CharacterFeat = { featId: feat.id, level: Math.max(1, feat.level), source: 'class', slotType: 'class' };
            const con = salva({ ...base, feats: [...base.feats, voce] });
            guarda(con);
            const i = con.feats.findIndex(f => slug(f.featId) === feat.id && !concessa(f));
            for (const box of getFeatPlanChoices(con, enLabels, i).filter(b => b.grantsFeat)) for (const o of box.options) {
                risposte++;
                guarda(box.select(con, o.value));
            }
        }
    }
    console.warn('tipi di voce: talenti', talenti, 'risposte', risposte);
    expect(talenti).toBeGreaterThan(100);
    expect(risposte).toBeGreaterThan(100);
    expect([...ridate].sort()).toEqual(Object.entries(RIDATE).flatMap(([padre, voci]) => voci.map(v => padre + '/' + v)).sort());
});

it('la voce data dalle regole del retaggio non è il talento che il giocatore sceglie dal retaggio', () => {
    const voce = { featId: 'fleet', level: 1, source: 'heritage', slotType: 'ancestry' } as const;
    const [regola, scelta] = [{ ...voce, grantedBy: HERITAGE_GRANT_PREFIX + 'x' }, { ...voce, grantedBy: 'x' }];
    expect([regola, scelta].map(tipoDiVoce)).toEqual(['retaggio', 'scelta del retaggio']);
    expect([regola, scelta].map(siRigenera)).toEqual([true, false]);
});

// ---------- L'app rotta da prima di costruire il PG ----------

const una = (azione: unknown, prima: Character, dopo: Character, finale = dopo): Costruito =>
    ({ livelli: Array.from({ length: 20 }, () => finale), caselle: 0, errori: [], mancanti: [], passi: [{ azione: azione as Azione, prima, dopo }] });

it('una voce che l’app non ridà più fin dall’inizio fa diventare rossi apertura e copie: il tipo non lo decide l’app di adesso', { timeout: 900000 }, async () => {
    vi.resetModules();
    // Le voci mancanti non si ricreano; quelle che la scheda ha già restano
    let rotta = true;
    let soloPer: string | undefined; // l'app non ridà più soltanto questa voce
    const soloEsistenti = (prima: CharacterFeat[], poi: CharacterFeat[]) => !rotta ? poi
        : poi.filter(f => soloPer && slug(f.featId) !== soloPer || prima.some(x => x.featId === f.featId && x.grantedBy === f.grantedBy));
    vi.doMock('../../utils/ensureGrantedFeat', async originale => {
        const m = await originale<typeof import('../../utils/ensureGrantedFeat')>();
        return { ...m, ensureGrantedFeats: (...a: Parameters<typeof m.ensureGrantedFeats>) => soloEsistenti(a[0], m.ensureGrantedFeats(...a)) };
    });
    vi.doMock('../../utils/originGrants', async originale => {
        const m = await originale<typeof import('../../utils/originGrants')>();
        return { ...m, ensureOriginGrantedFeats: (c: Character) => {
            const r = m.ensureOriginGrantedFeats(c);
            return r === c ? c : { ...r, feats: soloEsistenti(c.feats, r.feats) };
        } };
    });
    // Anche i comandi di rimozione la ridanno (restoreSharedGrants), al posto della copia tolta: tutti passano da questo piano
    vi.doMock('../../utils/grantOwnership', async originale => {
        const m = await originale<typeof import('../../utils/grantOwnership')>();
        return { ...m, completeFeatGrants: (...a: Parameters<typeof m.completeFeatGrants>) => {
            const r = m.completeFeatGrants(...a);
            return { ...r, feats: soloEsistenti(a[0].feats, r.feats) };
        }, planGrantedFeatRemoval: (...a: Parameters<typeof m.planGrantedFeatRemoval>) => {
            const piano = m.planGrantedFeatRemoval(...a);
            const feats = soloEsistenti(a[0].feats, piano.feats);
            const perse = [...piano.restored].filter(([, voce]) => !feats.includes(voce)).map(([tolta]) => tolta);
            return {
                feats,
                removed: [...piano.removed, ...perse.filter(f => !a[1].includes(f))],
                restored: new Map([...piano.restored].filter(([tolta]) => !perse.includes(tolta))),
            };
        } };
    });
    const { apertura } = await import('./apertura');
    const { copieAMano } = await import('./copie');
    const aiuti = await import('./scenari');
    const { apri } = await import('../strati/proprieta');
    const app = { salva: (await import('../../utils/characterUpdate')).prepareCharacterUpdate, ...await import('../../utils/featActions') as { pickFeat: typeof pickFeat; selectHeritage: typeof selectHeritage } };

    const feat = getFeatById('predictive-purchase-rogue')!;
    const prima = apri(aiuti.scheda('rogue', 'racket_thief'));
    const dopo = app.salva(app.pickFeat(prima, { selectionType: 'classFeat', selectionLevel: 12, selectionSlotIndex: 0, entryIndex: null },
        { feat, source: 'class', grantedItems: parseGrantedItems(feat) })!);
    // Le scrivono ancora i dati, quando il talento si prende
    expect(dopo.feats.filter(concessa).map(f => slug(f.featId)).sort()).toEqual(['prescient-consumable', 'prescient-planner']);
    const acquisto = una({ a: 'talento', livello: 12, posto: 'class', nome: feat.name }, prima, dopo);
    expect.soft(apertura(acquisto, []).errori).toContain('minimo tipo talento predictive-purchase-rogue senza rigenerazione voce persa');
    const copie = copieAMano(acquisto, [3, 12, 14]).errori.join('\n');
    expect.soft(copie).toMatch(/^prima talento predictive-purchase-rogue tolta la copia voce persa$/m);
    expect.soft(copie).toMatch(/^soglia talento predictive-purchase-rogue tolta la copia voce persa$/m);
    expect.soft(copie).toContain('dopo talento predictive-purchase-rogue voce che torna da sola mancante');

    // La Sapienza già fissata dal testo la ridà il completamento delle concessioni: anche lei è dichiarata, talento per talento
    rotta = false;
    const aquila = getFeatById('eagle-knight-dedication')!;
    const partenza = apri(aiuti.scheda('rogue', 'racket_thief'));
    const cavaliere = app.salva(app.pickFeat(partenza, { selectionType: 'classFeat', selectionLevel: 2, selectionSlotIndex: 0, entryIndex: null },
        { feat: aquila, source: 'class', grantedItems: parseGrantedItems(aquila) })!);
    expect(cavaliere.feats.filter(concessa).map(f => [slug(f.featId), f.choiceMap])).toEqual([['additional-lore', { lore: 'Politics' }]]);
    const minimo = () => apertura({ ...una({ a: 'talento', livello: 2, posto: 'class', nome: aquila.name }, partenza, cavaliere), passi: [] }, []).errori
        .filter(e => e.startsWith('minimo'));
    expect.soft(minimo()).toEqual([]);
    rotta = true;
    expect.soft(minimo()).toEqual(['minimo tipo talento eagle-knight-dedication senza rigenerazione voce persa']);
    rotta = false;

    // Raging Intimidation dà due voci a due gradi diversi: Scare to Death, al leggendario, non passa per quella che vive nel salvataggio
    const furia = getFeatById('raging-intimidation')!;
    const temibile = apri(leggendaria(aiuti.scheda('rogue', 'racket_thief'), 'intimidation'));
    const furioso = app.salva({ ...temibile, feats: [...temibile.feats, { featId: furia.id, level: 2, source: 'class', slotType: 'class' }] });
    expect(furioso.feats.filter(f => f.grantedBy === furia.id).map(f => [slug(f.featId), f.level])).toEqual([['intimidating-glare', 2], ['scare-to-death', 15]]);
    const terrore = () => apertura({ ...una({ a: 'talento', livello: 2, posto: 'class', nome: furia.name }, temibile, furioso), passi: [] }, []).errori
        .filter(e => e.startsWith('minimo'));
    expect.soft(terrore()).toEqual([]);
    [rotta, soloPer] = [true, 'scare-to-death'];
    expect.soft(terrore()).toEqual(['minimo tipo talento raging-intimidation senza rigenerazione voce persa']);
    [rotta, soloPer] = [false, undefined];

    // La voce del retaggio la scrive solo il ricalcolo: con l'app rotta da prima non nascerebbe, e la direbbero gli altri strati
    const nudo = apri(aiuti.origine('rogue'));
    const retaggio = app.salva(app.selectHeritage(nudo, getHeritagesForAncestry(nudo.ancestryId).find(h => h.name === 'Ambitious Human')!.id)!);
    expect(retaggio.feats.filter(concessa).map(f => [slug(f.featId), tipoDiVoce(f)])).toEqual([['fleet', 'retaggio']]);
    const c = una({ a: 'livello', livello: 20 }, nudo, app.salva({ ...retaggio, level: 20 }));
    expect.soft(apertura({ ...c, passi: [] }, []).errori.filter(e => e.startsWith('minimo'))).toEqual([]);
    rotta = true;
    expect.soft(apertura({ ...c, passi: [] }, []).errori).toContain('minimo tipo retaggio senza rigenerazione voce persa');
});
