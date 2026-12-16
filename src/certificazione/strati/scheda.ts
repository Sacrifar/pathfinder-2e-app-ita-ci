import { ancestries, backgrounds, classes, getFeatById, getFeats, getSpells, heritages, skills } from '../../data';
import { getSpecializationById } from '../../data/classSpecializations';
import { en } from '../../i18n/en';
import { it } from '../../i18n/it';
import type { Character } from '../../types';
import { buildLevelSections } from '../../components/desktop/levelSections';
import { readSheet } from '../../utils/__reference__/readSheet';
import { buildPrintPage1, localizedName, makePrintTranslator, type PrintLanguage } from '../../utils/printSheet';
import { buildPrintPage2, buildPrintPage3 } from '../../utils/printPages';
import { buildPrintPage4 } from '../../utils/printSpellPage';
import { getSpellPrintDataOrNull } from '../../utils/printSpells';
import { isSpellcasterClass } from '../../data/spellSlotProgression';
import { buildPrintPage5 } from '../../utils/printCompanions';
import { getSpellByStoredId } from '../../utils/spellSlug';
import { getValidKnownSpellIds } from '../../utils/spellListData';
import { getSignatureSpellState } from '../../utils/signatureSpellRules';
import { localizeTrait } from '../../utils/traitLabel';
import { getFeaturePlanChoices } from '../../utils/featurePlanChoices';
import { getFeatPlanChoicesCached } from '../../utils/featPlanCache';
import type { Classe, Eccezione } from '../atteso.schema';
import registroL9 from '../eccezioni.json';
import { copione, type Copione } from '../banco/azioni';
import { inventario } from '../banco/inventario';
import { pianifica } from '../banco/piano';
import { impronta } from '../banco/seme';
import { Sessione } from '../banco/sessione';

type Livello = { pg: Character; azioni: Copione };
type Caso = { id: string; classe: Classe; livelli: Livello[]; costruzione: number };
type Esame = { livello: number; v: Verifica; larghezza?: number };
const trattiAzioni = 'pannelli|tratti azioni|';

export function parte<T>(tutti: T[], indice = process.env.CERT_PARTE ?? '0', totale = process.env.CERT_PARTI ?? '1') {
    if (!/^\d+$/.test(indice) || !/^\d+$/.test(totale) || !Number.isSafeInteger(+totale) || +indice >= +totale)
        throw new Error('CERT_PARTE/CERT_PARTI non validi');
    return tutti.filter((_, i) => i % +totale === +indice);
}

export function* costruisci(): Generator<Caso> {
    const tutti = (['rogue', 'bard'] as const).flatMap(classe => {
        const piano = pianifica(inventario(classe === 'rogue' ? 'Rogue' : 'Bard'), 1);
        return piano.personaggi.map(p => ({ classe, piano, p }));
    });
    for (const e of registroL9.eccezioni as Eccezione[]) {
        const comune = e.controllo === 'comandi' && e.voce.startsWith(trattiAzioni);
        if (!comune && (e.controllo === 'scheda' || e.controllo === 'comandi')
            && !tutti.some(c => c.classe === e.classe && e.voce.startsWith(c.p.id + '|')))
            throw new Error('Eccezione senza personaggio: ' + e.id);
    }
    for (const { classe, piano, p } of parte(tutti)) {
        const inizio = performance.now();
        const sessione = new Sessione();
        const livelli: Livello[] = [];
        const azioni = copione(piano.classe, p);
        for (const [i, a] of azioni.entries()) {
            const pg = sessione.esegui(a);
            if (a.a === 'salva') {
                if (pg.level !== livelli.length + 1) throw new Error(p.id + ' livello inatteso ' + pg.level);
                livelli.push({ pg, azioni: azioni.slice(0, i + 1) });
            }
        }
        if (livelli.length !== 20) throw new Error(p.id + ' copione incompleto');
        yield { id: p.id, classe, livelli, costruzione: Math.round(performance.now() - inizio) };
    }
}

// Le voci specifiche di un PG si valutano nella sua parte. Le otto azioni comuni
// devono invece riprodurre lo stesso insieme esatto per OGNI PG della classe.
export function esiti(controllo: 'scheda' | 'comandi' | 'pannelli', caso: Caso, voci: Esame[], inizio: number) {
    const occorrenze = new Map<string, number[]>();
    const tratti: string[] = [];
    for (const { livello, v, larghezza } of voci) for (const errore of v.errori) {
        if (controllo === 'pannelli' && errore.includes(' grezzo traits.')) {
            tratti.push([livello, v.lingua, larghezza, errore].join('|'));
            continue;
        }
        const k = [caso.id, controllo === 'pannelli' ? 'pannelli' : '', v.lingua, larghezza, errore].filter(Boolean).join('|');
        const livelli = occorrenze.get(k) ?? [];
        livelli.push(livello);
        occorrenze.set(k, livelli);
    }
    const rossi = [...occorrenze].map(([k, livelli]) => k + '|' + livelli.join(','));
    // Il test confronta anche le coppie per esteso.
    if (tratti.length) rossi.push(trattiAzioni + tratti.length + '|' + impronta(tratti.sort().join('\n')));
    // atteso.schema usa fileURLToPath(import.meta.url), incompatibile con l'URL http del DOM.
    const tipo = controllo === 'pannelli' ? 'comandi' : controllo;
    const registro = (registroL9.eccezioni as Eccezione[]).filter(e => e.controllo === tipo && e.classe === caso.classe
        && (e.voce.startsWith(trattiAzioni) ? controllo === 'pannelli'
            : e.voce.startsWith(caso.id + '|') && e.voce.startsWith(caso.id + '|pannelli|') === (controllo === 'pannelli')));
    const nonDichiarati = rossi.filter(r => !registro.some(e => e.voce === r));
    const superate = registro.filter(e => !rossi.includes(e.voce));
    const somma = (campo: 'testi' | 'comandi') => voci.reduce((n, r) => n + r.v[campo], 0);
    process.stdout.write(JSON.stringify({ controllo, id: caso.id, costruzioneMs: caso.costruzione,
        ms: Math.round(performance.now() - inizio), viste: voci.length, testi: somma('testi'),
        rossi: voci.reduce((n, r) => n + r.v.errori.size, 0), comandi: somma('comandi') }) + '\n');
    return [...nonDichiarati, ...superate.map(e => 'superata ' + e.voce)].map(r => caso.id + ' ' + r);
}

const pulito = (s: string) => s.replace(/\s+/g, ' ').trim().normalize('NFC');
let inglese: Set<string> | undefined;
let slug: Set<string> | undefined;
function contieneSlug(s: string, lingua: PrintLanguage) {
    if (!s.includes('-')) return false;
    if (/^[a-z]+(?:-[a-z]+)+$/.test(s)) return true;
    // In prosa inglese un composto può anche essere l'id di un talento (call-and-response).
    if (lingua === 'en' && !/[:(]\s*[a-z]+-/.test(s)) return false;
    slug ??= new Set([...getFeats(), ...getSpells()].map(e => e.id));
    return (s.match(/\b[a-z]+(?:-[a-z]+)+\b/g) ?? []).some(id => slug!.has(id));
}
function lessico() {
    if (inglese) return inglese;
    const originali = new Set<string>();
    const italiani = new Set<string>();
    function registra(nome: string, tradotto?: string) {
        if (tradotto && nome !== tradotto) originali.add(pulito(nome).toLowerCase());
        italiani.add(pulito(tradotto || nome).toLowerCase());
    }
    for (const [k, nome] of Object.entries(en)) registra(nome, it[k]);
    for (const e of [...getFeats(), ...getSpells(), ...classes, ...skills, ...ancestries, ...heritages, ...backgrounds])
        registra(e.name, e.nameIt);
    for (const c of classes) for (const f of c.features ?? []) registra(f.name, f.nameIt);
    inglese = new Set([...originali].filter(n => n.length >= 4 && !italiani.has(n)));
    return inglese;
}

export class Verifica {
    errori = new Set<string>();
    testi = 0;
    comandi = 0;
    private identita = new Map<string, string>();
    private etichette = new Map<string, string>();
    constructor(readonly lingua: PrintLanguage) {}

    uguale(dove: string, visto: unknown, atteso: unknown) {
        if (visto !== atteso) this.errori.add(dove + ': ' + visto + ' ≠ ' + atteso);
    }

    nome(tipo: string, id: string, nome: string) {
        const chiave = tipo + '/' + id;
        const valore = tipo + '/' + pulito(nome).toLowerCase();
        if (!nome.trim()) this.errori.add('senza nome ' + chiave);
        if (this.identita.has(chiave)) this.uguale(chiave, nome, this.identita.get(chiave));
        else this.identita.set(chiave, nome);
        if (this.etichette.has(valore)) this.uguale(valore, id, this.etichette.get(valore));
        else this.etichette.set(valore, id);
    }

    testo(dove: string, raw?: string) {
        if (!raw) return;
        const s = pulito(raw);
        if (!s) return;
        this.testi++;
        const grezzo = /[{}@]|\bPF2E\.|\b[a-z]{2,}\.[a-zA-Z]\w+|\b[a-z]+(?:_[a-z]+)+\b/.test(s) || contieneSlug(s, this.lingua);
        const nonTradotto = this.lingua === 'it' && (lessico().has(s.toLowerCase())
            || /\b(?:the|your|you|with|this|that|gain|choose|skill|saving throw|hit points|sneak attack|level|damage|feet)\b/i.test(s));
        if (grezzo || nonTradotto) this.errori.add(dove + (grezzo ? ' grezzo ' : ' inglese ') + s);
    }
}

export function sezioni(pg: Character, language: PrintLanguage) {
    const selectedAncestry = ancestries.find(a => a.id === pg.ancestryId);
    const selectedClass = classes.find(a => a.id === pg.classId);
    const selectedBackground = backgrounds.find(a => a.id === pg.backgroundId);
    const getName = (e?: { name: string; nameIt?: string }) => localizedName(e, language);
    return buildLevelSections({
        character: pg, language, t: makePrintTranslator(language), getName,
        selectedAncestry, selectedBackground, selectedClass, secondaryClassName: null,
        ancestryName: getName(selectedAncestry), className: getName(selectedClass), backgroundName: getName(selectedBackground),
        heritageName: getName(heritages.find(h => h.id === pg.heritageId)),
        choiceSummary: (kind, c) => {
            if (kind === 'backgroundSkill') return getName(skills.find(s => s.id === c.backgroundSkillChoice));
            throw new Error('Riepilogo del piano da implementare: ' + kind);
        },
        onOpenSelection() {}, openChoiceModal() {}, onOpenFeatBrowser() {}, onOpenPlanChoice() {},
    });
}

// Si leggono i campi stampati, non le chiavi tecniche usate per disegnare icone e distintivi.
function testiStampa(v: Verifica, pagina: number, x: unknown) {
    if (typeof x === 'string') v.testo('stampa ' + pagina, x);
    else if (x && typeof x === 'object') {
        for (const [campo, valore] of Object.entries(x)) {
            if (!['id', 'key', 'featId', 'type', 'kind', 'entryKind', 'rank', 'cost', 'noteKey', 'mode', 'tradition',
                'armorCategory', 'spellcastingType', 'keyAbility', 'proficiency', 'avatar', 'sourceId'].includes(campo))
                testiStampa(v, pagina, valore);
        }
    }
}

// Un blocco spellcasting può contenere solo incantesimi innati, senza repertorio di classe.
export function lancioDiClasse(pg: Character) {
    return !!pg.spellcasting?.archetypeCasting || !!pg.classId && isSpellcasterClass(pg.classId);
}

export function verificaScheda(v: Verifica, pg: Character, azioni: Copione) {
    const l = v.lingua;
    const t = makePrintTranslator(l);
    const getName = (e: { name: string; nameIt?: string }) => localizedName(e, l);
    const uno = buildPrintPage1(pg, l);
    const due = buildPrintPage2(pg, l);
    const tre = buildPrintPage3(pg, l);
    const quattro = buildPrintPage4(pg, l);
    const cinque = buildPrintPage5(pg, l);
    // PrintPage3 traduce i tratti mentre disegna la riga.
    const azioniVisibili = tre.actions.map(a => ({ ...a, traits: a.traits.map(tr => localizeTrait(tr, l, t)) }));
    [uno, due, { ...tre, actions: azioniVisibili }, quattro, cinque].forEach((p, i) => testiStampa(v, i + 1, p));
    const piano = sezioni(pg, l);
    const righe = piano.flatMap(s => s.choices);
    for (const r of righe) {
        for (const s of [t(r.label), r.value, r.lockedNote, r.staleNote]) v.testo('piano ' + r.id, s);
    }
    const labels = { language: l, t, getName };
    for (const box of [...getFeaturePlanChoices(pg, labels), ...getFeatPlanChoicesCached(pg, labels)]) {
        if (box.parentId === 'class-skill-training') {
            const def = skills.find(s => s.name === box.value || s.id === box.value);
            if (def) v.uguale('addestramento ' + box.id, uno.skills.find(s => s.key === def.id)?.name, getName(def));
            continue;
        }
        const r = righe.find(x => x.id === box.id);
        const opzione = box.options.find(o => o.value === box.value);
        if (box.value) v.uguale('risposta ' + box.id, r?.value, opzione?.label || box.valueLabel || box.value);
    }
    const lettura = readSheet(pg);
    v.uguale('livello', uno.header.level, pg.level);
    v.uguale('CA', uno.ac.total, lettura.ac);
    v.uguale('PF', uno.hitPoints.max, lettura.hp);
    v.uguale('Percezione', uno.perception.total, lettura.perception);
    v.uguale('CD', uno.classDCs[0]?.value, lettura.classDC);
    for (const r of uno.saves) v.uguale(r.key, r.total, lettura[r.key]);
    for (const r of uno.abilities) v.uguale(r.key, r.modifier, lettura.mods[r.key]);
    for (const [abilita, totale] of Object.entries(lettura.skills)) {
        const def = skills.find(s => s.name.toLowerCase() === abilita)!;
        const r = uno.skills.find(s => s.key === def.id);
        v.uguale(abilita, r?.total, totale);
        v.uguale('nome ' + abilita, r?.name, getName(def));
        v.nome('abilità', def.id, r?.name ?? '');
    }
    const origini = {
        stirpe: ['ancestry', uno.header.ancestry, ancestries], classe: ['class', uno.header.className, classes],
        background: ['background', uno.header.background, backgrounds], retaggio: ['heritage', uno.header.heritage, heritages],
    } as const;
    for (const a of azioni) {
        if (a.a === 'nuovo') v.uguale('nome', uno.header.name, a.nome);
        if (a.a === 'stirpe' || a.a === 'classe' || a.a === 'background' || a.a === 'retaggio') {
            const [id, stampato, dati] = origini[a.a];
            const nome = getName(dati.find(x => x.name === a.nome)!);
            v.uguale(id, stampato, nome);
            v.uguale('piano ' + id, righe.find(r => r.id === id)?.value, nome);
        }
        if (a.a === 'specializzazione') {
            const spec = getSpecializationById(String(pg.classSpecializationId))!;
            v.uguale('specializzazione', spec.name, a.nome);
            v.uguale('piano specializzazione', righe.find(r => r.id === 'classSpecialization')?.value, getName(spec));
        }
        if (a.a === 'abilità') {
            const scelta = pg.skillIncreases[a.livello]?.toLowerCase();
            if (a.nome) v.uguale('abilità ' + a.livello, scelta, a.nome);
            const def = skills.find(s => s.name.toLowerCase() === scelta);
            const r = righe.find(r => r.id === 'skillIncrease' + a.livello);
            if (def) v.uguale('aumento ' + a.livello, r?.value, getName(def));
            else if (!r?.value) v.errori.add('aumento mancante ' + a.livello);
        }
        if (a.a === 'incantesimo' && !getValidKnownSpellIds(pg, getSpells()).some(id => getSpellByStoredId(id)?.name === a.nome))
            v.errori.add('copione incantesimo ' + a.nome);
        if (a.a === 'talento' || a.a === 'talento retaggio' || a.a === 'concessione') {
            const talento = pg.feats.find(f => getFeatById(f.featId)?.name === a.nome && f.level === a.livello);
            if (!talento) v.errori.add('copione ' + a.livello + ' ' + a.nome);
        }
    }
    for (const [i, f] of pg.feats.entries()) {
        const feat = getFeatById(f.featId);
        if (!feat) throw new Error('Talento sconosciuto ' + f.featId);
        const nome = getName(feat);
        v.nome('talento', feat.rawId || feat.id, nome);
        const livello = due.levels.find(r => r.level === f.level)!;
        const stampati = [...livello.slots.map(s => s.name), ...livello.freeFeats, ...livello.features];
        if (!stampati.includes(nome)) v.errori.add('stampa talento ' + nome);
        const r = righe.find(x => x.featEntryIndex === i);
        if (r) v.uguale('piano talento ' + i, r.value, nome);
        else if (!piano.find(s => s.level === f.level)?.choices.some(x => x.value === nome || t(x.label) === nome))
            v.errori.add('piano talento ' + nome);
    }
    for (const a of tre.actions) v.nome('azione', a.id, a.name);
    const righeMagie = quattro?.columns.columns.flat() ?? [];
    const incantesimi = righeMagie.filter(r => r.kind === 'spell');
    const classe = righeMagie.find(r => r.kind === 'entry' && r.entryKind === 'class');
    if (lancioDiClasse(pg)) {
        v.uguale('CD incantesimi', classe?.kind === 'entry' ? classe.dc : undefined, lettura.spell?.dc);
        v.uguale('attacco incantesimi', classe?.kind === 'entry' ? classe.attack : undefined, lettura.spell?.attack);
    } else v.uguale('intestazione di classe', classe, undefined);
    const dati = getSpellPrintDataOrNull(pg);
    const gruppi = dati?.focus.groups ?? [];
    for (const spell of [...gruppi.flatMap(g => g.spells), ...dati?.innate.rows.map(r => r.spell) ?? []]) {
        const nome = getName(spell);
        v.nome('incantesimo', spell.id, nome);
        if (!incantesimi.some(r => r.name === nome)) v.errori.add('focus o innato ' + nome);
    }
    const statistiche = righeMagie.filter(r => r.kind === 'stats');
    const fonti = [...gruppi, ...dati?.innate.strips ?? [], ...dati?.innate.ownStrips ?? []].map(g => g.stats);
    if (dati?.innate.rows.length && dati.innate.headerStats) fonti.push(dati.innate.headerStats);
    for (const st of fonti) {
        if (!statistiche.some(r => r.dc === st.spellDC && r.attack === st.spellAttack && r.keyAbility === st.keyAbility))
            v.errori.add('statistiche focus o innato ' + st.keyAbility + ' ' + st.spellDC + '/' + st.spellAttack);
    }
    if (lancioDiClasse(pg) && pg.spellcasting?.spellcastingType === 'spontaneous') {
        for (const id of getSignatureSpellState(pg).active) {
            const nome = getName(getSpellByStoredId(id)!);
            if (!incantesimi.some(r => r.name === nome && r.signature)) v.errori.add('firma ' + nome);
        }
    }
    for (const id of getValidKnownSpellIds(pg, getSpells())) {
        const spell = getSpellByStoredId(id)!;
        const nome = getName(spell);
        v.nome('incantesimo', spell.id, nome);
        if (!incantesimi.some(r => r.name === nome)) v.errori.add('repertorio ' + nome);
    }
}
