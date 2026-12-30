import { afterEach, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../../types/character';
import { getFeats } from '../../data/pf2e-loader';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { recalculateSkills } from '../../utils/recalcAbilitiesSkills';
import * as piano from '../../utils/planRecalc';
import * as calcolo from '../../utils/characterRecalculator';
import { getSkillOverlapSlots } from '../../utils/skillTrainingSlots';
import { grezzi, descrizione } from '../dati/grezzi';
import { verifica } from './noti';

// Estende concessioniCoppie alle destinazioni indirette e misura quanti
// benefici spettano, anche se piano e scheda sbagliano nella stessa direzione.
interface Fonte {
    id: string;
    abilita: string[];
    esito: 'sostitutiva' | 'esperto' | 'fissa';
    scelte?: string[];
    dio?: string;
    mappa?: Record<string, string>;
}
function fonti(inverti = false) {
    // Confronto di stringhe su chiavi ASCII, indipendente da locale e filesystem.
    function ordinate(pacco: string) {
        const righe = [...grezzi(pacco)];
        if (inverti) righe.reverse();
        return righe.sort((a, b) => {
            const x = a.file + '/' + a._id, y = b.file + '/' + b._id;
            return x < y ? -1 : x > y ? 1 : 0;
        });
    }
    const feats = ordinate('feats');
    // Le abilità dietro le scelte vengono dai privilegi grezzi, mai dal walker.
    const privilegi = ordinate('class-features');
    function indirette(slug: string) {
        const voce = privilegi.find(v => v.file === slug)!;
        const regole = voce.system.rules as { path?: string }[];
        const nomi = regole.flatMap(r => r.path?.match(/^system\.skills\.(\w+)\.rank$/)?.[1] ?? []);
        expect(nomi.length, slug).toBeGreaterThan(0);
        return [...new Set(nomi)];
    }
    const sostituisce = (id: string, abilita: string[], ...scelte: string[]): Fonte =>
        ({ id: id + '-dedication', abilita, scelte, esito: 'sostitutiva' });
    const promuove = (id: string, abilita: string[], ...scelte: string[]): Fonte =>
        ({ id: id + '-dedication', abilita, scelte, esito: 'esperto' });
    const divinita = ordinate('deities').filter(v => ['erastil', 'abadar'].includes(v.file));
    const voci: Fonte[] = [
        { ...sostituisce('witch', indirette('baba-yaga'), 'baba-yaga'), mappa: { 'witch-dedication_patron_0': 'baba-yaga' } },
        sostituisce('druid', ['nature', ...indirette('leaf-order')], 'leaf-order'),
        sostituisce('sorcerer', indirette('bloodline-fey'), 'fey'),
        sostituisce('oracle', ['religion', ...indirette('battle')], 'battle'),
        sostituisce('gunslinger', indirette('way-of-the-drifter'), 'way-of-the-drifter'),
        sostituisce('summoner', indirette('beast-eidolon'), 'beast'),
        ...divinita.flatMap(v => ['cleric', 'champion'].map(id =>
            ({ ...sostituisce(id, ['religion', ...v.system.skill as string[]]), dio: v.file }))),
        sostituisce('campfire-chronicler', ['religion', 'survival']),
        sostituisce('harrower', ['occultism']),
        sostituisce('psychic', ['occultism']),
        promuove('oozemorph', ['occultism']),
        promuove('lastwall-sentry', ['athletics']),
        promuove('dandy', ['society', 'deception']),
        promuove('linguist', ['society']),
        promuove('field-propagandist', ['society']),
        ...['deception', 'diplomacy'].map(s => promuove('bright-lion', [s], s)),
        ...['deception', 'stealth'].map(s => promuove('lion-blade', [s], s)),
        ...['arcana', 'nature'].map(s => promuove('magic-warrior', [s], s)),
        ...['acrobatics', 'athletics'].map(s => promuove('student-of-perfection', [s, 'warfare lore'], s)),
        sostituisce('commander', ['warfare lore']),
        { id: 'avowed-insight', abilita: ['warfare lore'], esito: 'fissa', scelte: ['Warfare Lore'] },
    ];
    // Una scelta per combinazione distinta di abilità fra quelle con il
    // grado determinato dal privilegio. Per il Drago la tradizione va scelta.
    const forme = new Set(voci.map(f => f.id + ':' + f.abilita.join(',')));
    for (const voce of privilegi) {
        const slug = voce.file;
        const gruppo = slug.startsWith('bloodline-') ? 'sorcerer' : slug.endsWith('-eidolon') ? 'summoner'
            : slug.endsWith('-order') ? 'druid' : undefined;
        if (!gruppo || !(voce.system.rules as { path?: string }[]).some(r => /^system\.skills\.\w+\.rank$/.test(r.path ?? ''))) continue;
        const skills = indirette(slug);
        if (gruppo !== 'druid' && skills.length < 2) continue;
        const fonte = sostituisce(gruppo, gruppo === 'druid' ? ['nature', ...skills] : skills,
            gruppo === 'druid' ? voce._id : slug.replace(/^bloodline-|-eidolon$/g, ''));
        const chiave = fonte.id + ':' + fonte.abilita.join(',');
        if (!forme.has(chiave)) voci.push(fonte);
        forme.add(chiave);
    }
    voci.push(sostituisce('oracle', ['religion', ...indirette('ancestors')], 'ancestors'));

    // Tutte le dedizioni con gradi diretti e una clausola «already trained».
    // Le otto sorgenti variabili sopra includono anche il grado indiretto.
    for (const voce of feats) {
        if (!voce.file.endsWith('-dedication') || voci.some(v => v.id === voce.file)) continue;
        const testo = descrizione(voce);
        const clausola = testo.match(/already trained[^.]+/i)?.[0];
        if (!clausola) continue;
        const regole = voce.system.rules as { path?: string; predicate?: unknown; value?: number }[];
        const abilita = regole.flatMap(r => r.value === 1 && !r.predicate
            ? r.path?.match(/^system\.skills\.(\w+)\.rank$/)?.[1] ?? [] : []);
        if (!abilita.length) continue;
        expect(clausola, voce.file).toMatch(/expert|skill of your choice/i);
        voci.push({ id: voce.file, abilita, esito: /expert/i.test(clausola) ? 'esperto' : 'sostitutiva' });
    }
    // Ascendenze con addestramento diretto e sostituzione. Per ogni
    // destinazione, incrocia sia una concessione singola sia una multipla.
    // Con una promozione condizionata dal grado (skill:<nome>:rank:1)
    // conserva ogni coppia: il predicato può leggere anche la seconda fonte.
    const condizionate = new Set(grezzi('feats').flatMap(v =>
        (v.system.rules as { predicate?: unknown[]; value?: number }[]).flatMap(r => r.value !== 2 ? [] :
            r.predicate?.flatMap(p => String(p).match(/^skill:(\w+):rank:1$/)?.[1] ?? []) ?? [])));
    const destinazioni = new Set<string>();
    for (const voce of feats) {
        if (voce.system.category !== 'ancestry' || !/skill of your choice|another skill|different skill/i.test(descrizione(voce))) continue;
        const regole = voce.system.rules as { path?: string; predicate?: unknown; value?: number }[];
        const abilita = regole.flatMap(r => r.value === 1 && !r.predicate
            ? r.path?.match(/^system\.skills\.(\w+)\.rank$/)?.[1] ?? [] : []);
        const chiavi = abilita.map(s => abilita.length + '-' + s);
        const vincolo = /choice of Nagaji Lore or Naga Lore/.test(descrizione(voce));
        if (!vincolo && !chiavi.some(k => !destinazioni.has(k)) && !abilita.some(s => condizionate.has(s))) continue;
        for (const k of chiavi) destinazioni.add(k);
        voci.push({ id: voce.file, abilita, esito: 'sostitutiva' });
    }
    const quah = descrizione(grezzi('feats').find(v => v.file === 'quah-bond')!);
    for (const [, nome] of quah.matchAll(/-Quah: (\w+)<\/li>/g)) {
        const s = nome.toLowerCase();
        voci.push({ id: 'quah-bond', abilita: [s], esito: 'sostitutiva', mappa: { quahSkill: s } });
    }
    return voci;
}

const etichette = { language: 'en' as const, t: (s: string) => s, getName: (e: { name: string }) => e.name };
const grado = (c: Character, nome: string) => c.skills.find(s => s.name.toLowerCase() === nome)?.proficiency ?? 'untrained';
// Descrizioni delle singole concessioni. Due addestramenti indipendenti danno due benefici.
// Un aumento ad esperto vale il secondo, mai anche una sostituzione.
function conteggio(gradi: string[], caselle: number, applicate: number, esiti: Fonte['esito'][], extra: number) {
    const promosse = gradi.filter(g => g === 'expert').length;
    if (promosse && !esiti.includes('esperto')) return false;
    if (!esiti.includes('sostitutiva') && promosse !== gradi.length) return false;
    const scelte = gradi.length - promosse + extra;
    return gradi.every(g => g === 'trained' || g === 'expert') && caselle === scelte && applicate === scelte;
}

afterEach(() => { vi.restoreAllMocks(); piano.resetPlanRecalcMemo(); });

it('due fonti concorrenti danno i soli gradi e le sole sostitutive spettanti in entrambi gli ordini', () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    vi.spyOn(piano, 'recalculateForPlan').mockImplementation(c => recalculateSkills(c));
    vi.spyOn(calcolo, 'recalculateCharacter').mockImplementation(c => recalculateSkills(c));
    const base = createEmptyCharacter();
    const via = { selectedWay: 'drifter' } as Character['gunslingerArchetype'];
    const talenti = new Map(grezzi('feats').map(v => [v.file, v]));
    const slug = new Map(getFeats().map(f => [f.rawId, f.id]));
    const casi = fonti();
    expect(fonti(true)).toEqual(casi);
    expect(casi.map(f => f.id)).toEqual(expect.arrayContaining([
        'nagaji-lore', 'alchemist-dedication', 'merfolk-lore', 'tengu-lore', 'shieldmarshal-dedication',
    ]));
    const errori: string[] = [];
    const gradiDi = (pg: Character) => new Map(pg.skills.filter(s => s.proficiency !== 'untrained')
        .map(s => [s.name.toLowerCase(), s.proficiency]));
    const confronta = (nome: string, attesi: ReturnType<typeof gradiDi>, dopo: Character) => {
        const letti = gradiDi(dopo);
        for (const k of new Set([...attesi.keys(), ...letti.keys()])) {
            if (attesi.get(k) !== letti.get(k)) errori.push([nome, k, attesi.get(k) ?? '-', '→', letti.get(k) ?? '-'].join(' '));
        }
    };
    let cronologie = 0, vincolate = 0;
    const singole = new Map<string, ReturnType<typeof gradiDi>>();
    let coppie = 0;
    for (const [i, a] of casi.entries()) for (const b of casi.slice(i + 1)) {
        const comuni = a.abilita.filter(s => b.abilita.includes(s));
        if (a.id === b.id || !comuni.length || (a.dio && b.dio && a.dio !== b.dio)) continue;
        coppie++;
        // Investigator Dedication aggiunge sempre una scelta oltre a Società.
        const extra = Number([a, b].some(f => f.id === 'investigator-dedication'));
        const level = Math.max(...[a, b].map(f => (talenti.get(f.id)!.system.level as { value: number }).value));
        const guardia = (f: Fonte) => ['shieldmarshal-dedication', 'zephyr-guard-dedication'].includes(f.id);
        const societa = comuni.includes('society') && [a, b].some(guardia) && [a, b].some(f => f.esito === 'sostitutiva');
        for (const ordine of [[a, b], [b, a]]) for (const separati of societa ? [false, true] : [false]) {
            const livelli = !separati ? [level, level] : ordine.every(f => f.id.endsWith('-dedication')) ? [2, 8]
                : guardia(ordine[0]) ? [2, 5] : ordine[0].id === 'axiomatic-lore' ? [5, 6] : [1, 2];
            const feats: CharacterFeat[] = ordine.map((f, j) => ({ featId: j ? slug.get(talenti.get(f.id)!._id)! : talenti.get(f.id)!._id,
                source: 'class', customSlot: true, level: livelli[j], choices: f.scelte, choiceMap: f.mappa }));
            const contesto = { ...base, level: livelli[1],
                gunslingerArchetype: ordine.some(f => f.id === 'gunslinger-dedication') ? via : undefined,
                deityId: 'deity-' + (a.dio ?? b.dio ?? 'erastil') };
            let c = recalculateSkills({ ...contesto, feats });
            const nome = (separati ? livelli.join('→') + ' ' : '') + ordine.map(f => [f.id, ...f.dio ? [f.dio] : [], ...f.scelte ?? [], ...f.mappa?.quahSkill ? [f.mappa.quahSkill] : []].join('/')).join('+') + ' ' + comuni.join(',');
            // Tutti i gradi non contesi devono sopravvivere all'unione. Le
            // concessioni dirette del JSON sono attese anche se spariscono già da sole.
            const iniziali = new Map<string, Character['skills'][number]['proficiency']>();
            for (const [j, f] of ordine.entries()) {
                const k = JSON.stringify([feats[j], livelli[1], c.deityId, c.gunslingerArchetype?.selectedWay]);
                if (!singole.has(k)) singole.set(k, gradiDi(recalculateSkills({ ...contesto, feats: [feats[j]] })));
                for (const [s, grado] of singole.get(k)!) iniziali.set(s, grado);
                for (const s of f.abilita) iniziali.set(s, 'trained');
            }
            for (const s of comuni) iniziali.set(s, grado(c, s));
            confronta(nome + ' iniziali', iniziali, c);
            const tutte = getFeatPlanChoices(c, etichette).filter(p =>
                /grantPick_|conditionalSkill_/.test(p.id) && ordine[Number(p.parentId.split('-')[1])].esito !== 'fissa');
            const vincoli = tutte.filter(p => p.options.some(o => o.value === 'Nagaji Lore') && !p.text);
            const caselle = tutte.filter(p => !vincoli.includes(p));
            const nagaji = ordine.some(f => f.id === 'nagaji-lore');
            if (vincoli.length !== Number(nagaji)) errori.push(nome + ' numero caselle Sapienza vincolata ' + vincoli.length);
            const scegli = (p: typeof tutte[number], scelta: string) => {
                const attesi = gradiDi(c);
                attesi.set(scelta.toLowerCase(), 'trained');
                c = recalculateSkills(p.select(c, scelta));
                confronta(nome + ' scelta ' + scelta, attesi, c);
            };
            for (const p of vincoli) {
                expect(p.options.map(o => o.value).sort()).toEqual(['Naga Lore', 'Nagaji Lore']);
                scegli(p, 'Naga Lore');
                vincolate++;
            }
            const cambi = comuni[0].endsWith(' lore') ? ['Fishing Lore']
                : ['Performance', 'Thievery', 'Medicine', 'Stealth', 'Survival', 'Diplomacy'].filter(s =>
                    ![...a.abilita, ...b.abilita].includes(s.toLowerCase())).slice(0, 3);
            for (const [k, p] of caselle.entries()) if (cambi[k]) scegli(p, cambi[k]);
            const applicate = cambi.filter(s => grado(c, s.toLowerCase()) === 'trained').length;
            const gradi = comuni.map(s => grado(c, s));
            if (separati) {
                cronologie++;
                const primaGuardia = guardia(ordine[0]);
                const scelte = extra + Number(primaGuardia);
                if (grado(c, 'society') !== (primaGuardia ? 'trained' : 'expert') || caselle.length !== scelte || applicate !== scelte)
                    errori.push([nome, 'cronologia', grado(c, 'society'), caselle.length, applicate].join(' '));
            }
            if (!conteggio(gradi, caselle.length, applicate, [a.esito, b.esito], extra))
                errori.push([nome, 'benefici attesi', comuni.length * 2 + extra, '→', gradi.join(','), caselle.length, applicate].join(' '));
        }
    }
    // Al 1° il doppione classe/background dà un posto libero, in entrambi i versi.
    const fisse = (v: { system: Record<string, unknown> }) => (v.system.trainedSkills as { value: string[] }).value;
    let iniziali = 0;
    for (const classe of grezzi('classes')) for (const bg of grezzi('backgrounds')) {
        const comuni = fisse(classe).filter(s => fisse(bg).includes(s));
        if (!comuni.length) continue;
        iniziali++;
        for (const [x, y] of [[classe, bg], [bg, classe]]) {
            const fonti = { classSkills: fisse(x), backgroundSkills: fisse(y) };
            const posti = getSkillOverlapSlots(base, fonti);
            const restano = getSkillOverlapSlots({ ...base, skillIncreases: { 0: 'Fishing Lore' } }, fonti);
            if (posti !== comuni.length || restano !== comuni.length - 1)
                errori.push([x.file, y.file, comuni, 'posti', posti, restano].join(' '));
        }
    }
    console.info('Fonti, coppie, coppie iniziali', casi.length, coppie, iniziali, 'cronologie', cronologie, 'vincolate', vincolate);
    expect(cronologie).toBeGreaterThanOrEqual(68);
    expect(vincolate).toBeGreaterThanOrEqual(46);
    expect(coppie).toBeGreaterThanOrEqual(950);
    expect(iniziali).toBeGreaterThanOrEqual(835);
    const doppia = { ...base, skills: [{ name: 'Nature', ability: 'wis' as const, proficiency: 'expert' as const }] };
    expect(() => verifica('addestramenti', conteggio([grado(doppia, 'nature')], 1, 1, ['sostitutiva', 'esperto'], 0) ? [] : ['doppio beneficio'])).toThrow('doppio beneficio');
    verifica('addestramenti', errori);
}, 150_000);
