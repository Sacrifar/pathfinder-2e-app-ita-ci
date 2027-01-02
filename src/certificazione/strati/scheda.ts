import { ancestries, backgrounds, classes, getActions, getFeatById, getFeats, getSpells, heritages, skills } from '../../data';
import { getSpecializationById } from '../../data/classSpecializations';
import { en } from '../../i18n/en';
import { it } from '../../i18n/it';
import { costruisciLessico, scanText, type Lessico } from '../../audit/testoItLib';
import { CASI } from '../../audit/testoIt.eccezioni';
import { blocksToPlainText, parseDescriptionBlocks } from '../../utils/richDescription';
import { descriptionWithEffectiveFrequency } from '../../utils/featFrequency';
import { convertMeasuresInFallbackText } from '../../utils/formatDistance';
import type { Character } from '../../types';
import { buildLevelSections } from '../../components/desktop/levelSections';
import { readSheet } from '../../utils/__reference__/readSheet';
import { getSheetContext, buildPrintPage1, localizedName, makePrintTranslator, type PrintLanguage } from '../../utils/printSheet';
import { buildPrintPage2, buildPrintPage3 } from '../../utils/printPages';
import { buildPrintPage4 } from '../../utils/printSpellPage';
import type { SpellPageLine } from '../../utils/printSpellPage';
import { getCharacterActions } from '../../utils/characterActions';
import { getSkillNameEn, actionNameTranslations } from '../../data/translations';
import { calculateSkills } from '../../utils/sheetStats';
import { getFocusStatsGroups, getInnateOwnStripRows, getInnateStripRows } from '../../utils/spellPanelStats';
import { innateStatsMatchHeader } from '../../utils/innateSpellStats';
import { getSpellcastingStats, type SpellcastingStats } from '../../utils/spellStats';
import { mainSpellRepertoire } from '../../utils/mainSpellRepertoire';
import { getBardMuseSpell } from '../../data/classGrantedSpells';
import { isFacelessTricksterSpell } from '../../utils/facelessTrickster';
import { isArcaneEvolutionSignature } from '../../utils/sorcererEvolutions';
import { isSacredSignature } from '../../utils/sacredSpells';
import { canCastAsSignatureFromEsotericPolymath } from '../../utils/esotericPolymath';
import { isSpellcasterClass } from '../../data/spellSlotProgression';
import { buildPrintPage5 } from '../../utils/printCompanions';
import { getSpellByStoredId } from '../../utils/spellSlug';
import { bookCantrips, getFocusSpellList, getInnateSpellList, isFocusCantrip, getValidKnownSpellIds, getSpellsKnownLimits, repertoireView } from '../../utils/spellListData';
import { getSignatureSpellState } from '../../utils/signatureSpellRules';
import { localizeTrait } from '../../utils/traitLabel';
import { getFeaturePlanChoices } from '../../utils/featurePlanChoices';
import { weaponGroupLabel } from '../../utils/characterChoices';
import { COMBAT_FLEXIBILITY_SOURCE } from '../../utils/fighterCombatFlexibility';
import { getFeatPlanChoicesCached } from '../../utils/featPlanCache';
import type { ClasseAttesa as Classe, Eccezione } from '../atteso.schema';
import registroL9 from '../eccezioni.json';
import { copione, nomeNelMenu, type Copione } from '../banco/azioni';
import { pianiDelBanco } from '../banco/classi';
import { libroDellaDedizione, Sessione } from '../banco/sessione';
import { preparaCampione } from '../progresso';
import { repertorioStampato, righeMagie } from './paginaMagie';

type Livello = { pg: Character; azioni: Copione };
export type Caso = { id: string; classe: Classe; livelli: Livello[]; costruzione: number };
type Esame = { livello: number; v: Verifica; larghezza?: number };
const trattiAzioni = 'pannelli|tratti azioni|';

export function parte<T>(tutti: T[], indice = process.env.CERT_PARTE ?? '0', totale = process.env.CERT_PARTI ?? '1') {
    if (!/^\d+$/.test(indice) || !/^\d+$/.test(totale) || !Number.isSafeInteger(+totale) || +indice >= +totale)
        throw new Error('CERT_PARTE/CERT_PARTI non validi');
    if (+indice >= tutti.length) throw new Error('Parte di certificazione vuota');
    return tutti.filter((_, i) => i % +totale === +indice);
}

export function pianoIntero() {
    return pianiDelBanco().flatMap(({ classe, piano }) => {
        return piano.personaggi.map(p => ({ classe, piano, p }));
    });
}

export function campionePer(strato: 'scheda' | 'comandi' | 'pannelli') {
    const scelti = parte(pianoIntero());
    return preparaCampione(strato, scelti.length, function* (segnala) {
        for (const scelta of scelti) {
            try {
                yield* costruisci([scelta], segnala);
            } catch (errore) {
                yield { id: scelta.p.id, errore };
            }
        }
    });
}

/** I PG con questi nomi, da qualunque parte: per una prova che vuole sempre gli stessi. Non pubblica avanzamenti. */
export const casiDelPiano = (...ids: string[]) => [...costruisci(pianoIntero().filter(({ p }) => ids.includes(p.id)), () => {})];

function* costruisci(scelti: ReturnType<typeof pianoIntero>, segnala: (id: string) => void): Generator<Caso> {
    for (const { classe, piano, p } of scelti) {
        segnala(p.id);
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

// Le quattro voci storiche sono append-only. Le loro coordinate sono esempi:
// si verifica la causa in ogni vista, anche quando il piano la sposta su un altro PG.
const categoriaViking = 'stampa 1 grezzo weapon-base-{item|flags.system.rulesSelections.weapon}';
const categoriaBombe = 'stampa 1 grezzo weapon-base-alchemical-bomb';
const macroStamina = 'stampa 3 inglese Costo 1 Punto Risolutezza Recuperi Punti Stamina pari alla metà del tuo massimo. Steel Your Resolve';
const doppioniStamina = 'Stamina | azione di catalogo e azione virtuale dello stesso talento';
const aumentoTatuaggi = 'Legendary Tattoo Artist | Artigianato assente alla riapertura dell’aumento';
const firmaMusa = 'Ultimate Polymath | firma mancante sulla magia della musa aggiunta al repertorio';
function musaSenzaFirma(pg: Character) {
    if (!haTalento(pg, 'ultimate-polymath')) return;
    const musa = getSpellByStoredId(getBardMuseSpell(pg));
    if (musa && !pg.spellcasting?.knownSpells.some(id => getSpellByStoredId(id)?.id === musa.id)) return musa;
}

export function esiti(controllo: 'scheda' | 'comandi' | 'pannelli', caso: Caso, voci: Esame[], inizio: number) {
    const tipo = controllo === 'pannelli' ? 'comandi' : controllo;
    const registro = (registroL9.eccezioni as Eccezione[]).filter(e => e.classe === caso.classe && e.controllo === tipo);
    const scarti: string[] = [];
    for (const { livello, v, larghezza } of voci) {
        const attesi = new Set<string>();
        const pg = caso.livelli[livello - 1].pg;
        const registrata = (voce: string) => registro.some(e => e.voce === voce);
        if (controllo === 'scheda') {
            if (registrata(categoriaBombe) && haTalento(pg, 'alchemist-dedication')) attesi.add(categoriaBombe);
            if (registrata(macroStamina) && v.lingua === 'it' && haTalento(pg, 'steel-your-resolve')) attesi.add(macroStamina);
            // L'id dell'azione di Stamina non è il rawId del talento. In stampa ci sono entrambe le righe.
            if (registrata(doppioniStamina)) for (const slug of ['steel-your-resolve', 'encouraging-words']) {
                if (!haTalento(pg, slug)) continue;
                const talento = getFeatById(slug)!;
                const azione = getActions().find(a => a.name === talento.name)!;
                // In italiano le due versioni di Steel Your Resolve hanno traduzioni diverse.
                if (v.lingua === 'en' || slug === 'encouraging-words') {
                    const nome = localizedName(azione, v.lingua);
                    attesi.add('azione/' + nome.toLowerCase() + ': feat-' + slug + ' ≠ ' + azione.id);
                }
            }
        }
        if (controllo === 'comandi') {
            if (registrata(aumentoTatuaggi) && pg.skillIncreases[livello] === 'Crafting'
                && pg.feats.some(f => f.level === livello && getFeatById(f.featId)?.id === 'legendary-tattoo-artist'))
                attesi.add('skillIncrease' + livello + ' selezione:  ≠ ' + (v.lingua === 'it' ? 'Artigianato' : 'Crafting'));
            if (v.lingua === 'it') for (const [slug, nome, dove] of v.dettagliInglesi) {
                const voce = slug === 'steel-your-resolve' ? 'Steel Your Resolve | macro inglese nei dettagli'
                    : 'GrantItem | ' + (caso.classe === 'rogue' ? 'Oracular Curse e Tactics' : 'Tactics');
                if (haTalento(pg, slug) && registrata(voce) && (slug !== 'oracle-dedication' || caso.classe === 'rogue'))
                    attesi.add(dove + ' inglese ' + nome);
            }
        }
        if (controllo !== 'comandi' && musaSenzaFirma(pg) && registro.some(e => e.voce === firmaMusa))
            attesi.add(firmaMusa);
        if (controllo === 'scheda' && haTalento(pg, 'viking-shieldbearer')
            && registro.some(e => e.voce === categoriaViking || (e.id === 'l9-viking-shieldbearer-' + v.lingua
                && e.voce.split('|').slice(1, -1).join('|') === v.lingua + '|' + categoriaViking)))
            attesi.add(categoriaViking);
        if (controllo === 'pannelli' && registro.some(e => e.id === 'l9-tratti-azioni-' + caso.classe && e.voce.startsWith(trattiAzioni)))
            for (const tratto of v.trattiAttesi) attesi.add(tratto);
        if (controllo === 'comandi' && v.lingua === 'it' && haTalento(pg, 'witch-dedication')
            && registro.some(e => e.id === 'l9-privilegio-concesso-strega'))
            for (const dove of v.dettagliStrega) attesi.add(dove + ' inglese Familiar (Witch)');
        const dove = [caso.id, controllo, livello, v.lingua, larghezza].filter(Boolean).join('|') + '|';
        for (const errore of v.errori) if (!attesi.has(errore)) scarti.push(dove + errore);
        for (const atteso of attesi) if (!v.errori.has(atteso)) scarti.push(dove + 'superata ' + atteso);
    }
    const somma = (campo: 'testi' | 'comandi') => voci.reduce((n, r) => n + r.v[campo], 0);
    process.stdout.write(JSON.stringify({ controllo, id: caso.id, costruzioneMs: caso.costruzione,
        ms: Math.round(performance.now() - inizio), viste: voci.length, testi: somma('testi'),
        rossi: voci.reduce((n, r) => n + r.v.errori.size, 0), comandi: somma('comandi') }) + '\n');
    return scarti;
}

const pulito = (s: string) => s.replace(/\s+/g, ' ').trim().normalize('NFC');
let inglese: Set<string> | undefined;
let lessicoIt: Lessico | undefined;
// Stesso testo su più livelli, finestre e larghezze. Si conserva solo la
// classificazione, mai il percorso o l'esito di una visita.
const letti = new Map<string, 'grezzo' | 'inglese' | ''>();
export function azzeraLessico() {
    inglese = undefined;
    slug = undefined;
    lessicoIt = undefined;
    letti.clear();
}

// Glossario IT, titoli di prodotti. Mantieni al vaglio il testo che circonda la citazione.
export function senzaTitoli(s: string) {
    return s.replace(/\((?:Monster Core|Player Core|GM Core)(?: 2)? \d+\)/g, '')
        .replace(/\bcampagna organizzata Pathfinder Society\b/g, 'campagna organizzata');
}

function linguaIt(s: string) {
    const noto = letti.get(s);
    if (noto !== undefined) return noto;
    const rilievi = scanText(senzaOmografi(senzaTitoli(s)), lessicoIt ??= costruisciLessico()).filter(x =>
        !CASI.some(c => !c.componente && !c.selettore && c.testo instanceof RegExp && c.regole.includes(x.regola) && c.testo.test(s)));
    const esito = rilievi.some(x => x.regola === 'slug' || x.regola === 'grezzo') ? 'grezzo'
        : rilievi.some(x => x.regola === 'inglese' || x.regola === 'piedi') || lessico().has(s.toLowerCase()) ? 'inglese' : '';
    letti.set(s, esito);
    return esito;
}

/** Il lessico inglese riconosce anche plurali e participi italiani. Si conserva
 * il resto della frase, incluse altre occorrenze della stessa parola. */
export function senzaOmografi(s: string) {
    return s.replace(/\b(capacità (?:magiche|psichiche)|difese) innate\b/g, '$1')
        .replace(/\b(epoche|zone) remote\b/g, '$1')
        .replace(/\b(le|lunghe) code (ben alte|prensili)\b/g, '$1 $2')
        .replace(/\bcarisma da star\b/g, 'carisma')
        .replace(/\bessere Create\b/g, 'essere')
        .replace(/\bsovrapposte create da\b/g, 'sovrapposte da');
}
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
        if (nome !== tradotto) originali.add(pulito(nome).toLowerCase());
        if (tradotto) italiani.add(pulito(tradotto).toLowerCase());
    }
    for (const [k, nome] of Object.entries(en)) registra(nome, it[k]);
    for (const e of [...getFeats(), ...getSpells(), ...classes, ...skills, ...ancestries, ...heritages, ...backgrounds])
        registra(e.name, e.nameIt);
    for (const c of classes) for (const f of c.features ?? []) registra(f.name, f.nameIt);
    inglese = new Set([...originali].filter(n => n.length >= 4 && !italiani.has(n)));
    return inglese;
}

export class Verifica {
    nomePG?: string;
    errori = new Set<string>();
    trattiAttesi = new Set<string>();
    dettagliStrega = new Set<string>();
    dettagliInglesi: [slug: string, nome: string, dove: string][] = [];
    abilitaVisitate = new Set<string>();
    trattiVisibili = new Map<string, string[]>();
    testi = 0;
    comandi = 0;
    private identita = new Map<string, string>();
    private etichette = new Map<string, string>();
    constructor(readonly lingua: PrintLanguage) {}

    uguale(dove: string, visto: unknown, atteso: unknown) {
        if (visto !== atteso) this.errori.add(dove + ': ' + visto + ' ≠ ' + atteso);
    }

    elenco(dove: string, visti: string[], attesi: string[]) {
        const residui = [...visti];
        for (const voce of attesi) {
            const i = residui.indexOf(voce);
            if (i < 0) this.errori.add(dove + ' manca ' + voce);
            else residui.splice(i, 1);
        }
        for (const voce of residui) this.errori.add(dove + ' in più ' + voce);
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
        // Il nome scritto dal giocatore è verificato rispetto al copione.
        const testo = pulito(raw);
        const s = this.nomePG && testo.startsWith(this.nomePG + ' – ') ? testo.slice(this.nomePG.length + 3) : testo;
        if (!s || s === this.nomePG) return;
        this.testi++;
        const grezzo = /[{}@]|\bPF2E\.|\b[a-z]{2,}\.[a-zA-Z]\w+|\b[a-z]+(?:_[a-z]+)+\b/.test(s) || contieneSlug(s, this.lingua);
        const errore = grezzo ? 'grezzo' : this.lingua === 'it' ? linguaIt(s) : '';
        if (errore) this.errori.add(dove + ' ' + errore + ' ' + s);
    }

    descrizione(dove: string, html: string, livello: number, talento?: number) {
        const testo = blocksToPlainText(parseDescriptionBlocks(html, this.lingua, livello, talento));
        for (const riga of testo.split('\n')) this.testo(dove, riga);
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
            if (kind === 'fighterWarriorOfLegend')
                return makePrintTranslator(language)('choice.fighterWarriorOfLegend.' + (c.fighterWarriorOfLegend || 'none'));
            if (kind === 'fighterWeaponGroup' || kind === 'fighterWeaponLegend') {
                const gruppo = kind === 'fighterWeaponLegend' && c.fighterWeaponLegendGroup || c.fighterWeaponGroup;
                return gruppo ? weaponGroupLabel(gruppo, language) : '';
            }
            throw new Error('Riepilogo del piano da implementare: ' + kind);
        },
        onOpenSelection() {}, openChoiceModal() {}, onOpenFeatBrowser() {}, onOpenPlanChoice() {},
    });
}

// Si leggono i campi stampati, non le chiavi tecniche usate per disegnare icone e distintivi.
export function testiStampa(v: Verifica, pagina: number, x: unknown) {
    if (typeof x === 'string') v.testo('stampa ' + pagina, x);
    else if (x && typeof x === 'object') {
        for (const [campo, valore] of Object.entries(x)) {
            // PrintPage4 traduce la chiave della fonte. Le etichette degli incantesimi sono già localizzate.
            if (pagina === 4 && campo === 'source' && 'kind' in x && x.kind === 'restricted') {
                v.testo('stampa 4', makePrintTranslator(v.lingua)('spells.restrictedSource.' + valore));
                continue;
            }
            // PrintPage4 mostra l'archetipo nell'intestazione solo fuori dalle voci di classe.
            if (pagina === 4 && campo === 'archetype' && 'entryKind' in x
                && (x.entryKind === 'class' || x.entryKind === 'secondaryClass')) continue;
            // Le carte usano il nome proprio salvato dal giocatore, verificato per id più sotto.
            if (pagina === 5 && campo === 'name' && 'strikes' in x && 'key' in x) continue;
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
    v.nomePG = pg.name;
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
        v.testo('opzione ' + box.id, opzione?.label || box.valueLabel);
        if (box.value) v.uguale('risposta ' + box.id, r?.value, opzione?.label || box.valueLabel || box.value);
    }
    const lettura = readSheet(pg);
    v.uguale('livello', uno.header.level, pg.level);
    v.uguale('CA', uno.ac.total, lettura.ac);
    v.uguale('PF', uno.hitPoints.max, lettura.hp);
    v.uguale('Percezione', uno.perception.total, lettura.perception);
    v.uguale('CD', uno.classDCs[0]?.value, lettura.classDC);
    for (const k of ['fortitude', 'reflex', 'will'] as const) v.uguale(k, uno.saves.find(r => r.key === k)?.total, lettura[k]);
    for (const [k, mod] of Object.entries(lettura.mods)) v.uguale(k, uno.abilities.find(r => r.key === k)?.modifier, mod);
    for (const { id, nome, totale } of abilitaScheda(pg, l)) {
        const r = uno.skills.find(s => s.key === id);
        v.uguale(id, r?.total, totale);
        v.uguale('nome ' + id, r?.name, nome);
        v.nome('abilità', id, r?.name ?? '');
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
        if (a.a === 'scelta classe') {
            const valore = a.tipo === 'fighterWarriorOfLegend' ? t('choice.fighterWarriorOfLegend.' + a.valore) : weaponGroupLabel(a.valore, l);
            v.uguale('piano ' + a.tipo, righe.find(r => r.id === 'choice-' + a.tipo + '-' + a.livello + '-0')?.value, valore);
        }
        if (a.a === 'specializzazione') {
            const spec = getSpecializationById(String(pg.classSpecializationId))!;
            v.uguale('specializzazione', spec.name, nomeNelMenu(a.nome));
            v.uguale('piano specializzazione', righe.find(r => r.id === 'classSpecialization')?.value, getName(spec));
        }
        if (a.a === 'abilità') {
            const scelta = pg.skillIncreases[a.livello]?.toLowerCase();
            if (a.nome) v.uguale('abilità ' + a.livello, scelta, a.nome);
            const def = skills.find(s => s.name.toLowerCase() === scelta);
            const r = righe.find(r => r.id === 'skillIncrease' + a.livello);
            v.uguale('aumento stampato ' + a.livello, due.levels.find(x => x.level === a.livello)?.skillIncrease, def ? getName(def) : r?.value);
            if (def) v.uguale('aumento ' + a.livello, r?.value, getName(def));
            else if (!r?.value) v.errori.add('aumento mancante ' + a.livello);
        }
        if (a.a === 'incantesimo' && !getValidKnownSpellIds(pg, getSpells()).some(id => getSpellByStoredId(id)?.name === a.nome))
            v.errori.add('copione incantesimo ' + a.nome);
        if (a.a === 'talento' || a.a === 'talento retaggio' || a.a === 'concessione') {
            const talento = pg.feats.find(f => getFeatById(f.featId)?.name === a.nome && f.level === a.livello);
            if (a.a === 'talento' && talento) {
                const posto = due.levels.find(x => x.level === a.livello)?.slots.find(s =>
                    s.type === a.posto && s.featId && getFeatById(s.featId)?.name === a.nome);
                v.uguale('posto ' + a.posto + ' ' + a.livello, posto?.name, getName(getFeatById(talento.featId)!));
            }
            if (!talento) v.errori.add('copione ' + a.livello + ' ' + a.nome);
        }
    }
    for (const [i, f] of pg.feats.entries()) {
        const feat = getFeatById(f.featId);
        if (!feat) throw new Error('Talento sconosciuto ' + f.featId);
        const nome = getName(feat);
        v.nome('talento', feat.rawId || feat.id, nome);
        if (l === 'it') {
            const html = feat.rawDescriptionIt || feat.descriptionIt || convertMeasuresInFallbackText(feat.rawDescription || feat.description);
            v.descrizione('talento ' + feat.id, descriptionWithEffectiveFrequency(html, pg, f), pg.level, feat.level);
        }
        const livello = due.levels.find(r => r.level === f.level)!;
        const stampati = [...livello.slots.map(s => s.name), ...livello.freeFeats, ...livello.features];
        if (f.grantedBy === COMBAT_FLEXIBILITY_SOURCE) {
            // La preparazione giornaliera è nella sua casella del piano. In pagina 2 si stampano i talenti permanenti.
            const posizione = pg.fighterFlexibility?.temporaryFeats.findIndex(t => getFeatById(t.featId)?.id === feat.id);
            const casella = piano.find(s => s.level === f.level)?.choices.find(x => x.id === 'fighter-flexibility-' + posizione);
            v.uguale('flessibilità ' + nome, casella?.value, nome);
            if (stampati.includes(nome) && !pg.feats.some(x => x.level === f.level && x.grantedBy !== COMBAT_FLEXIBILITY_SOURCE
                && getFeatById(x.featId)?.id === feat.id)) v.errori.add('stampa temporaneo fra i permanenti ' + nome);
        } else if (!stampati.includes(nome)) v.errori.add('stampa talento ' + nome);
        const r = righe.find(x => x.featEntryIndex === i);
        if (r) v.uguale('piano talento ' + i, r.value, nome);
        else if (!piano.find(s => s.level === f.level)?.choices.some(x => x.value === nome || t(x.label) === nome))
            v.errori.add('piano talento ' + nome);
    }
    const azioniScheda = getCharacterActions(pg, l);
    if (l === 'it') for (const a of azioniScheda) {
        v.testo('azione ' + a.id, actionNameTranslations[a.name] || a.nameIt || a.name);
        v.descrizione('azione ' + a.id, a.rawDescription || a.description, pg.level);
    }
    const attese = azioniScheda.filter(a => a.source !== 'basic' && a.source !== 'skill')
        .map(a => [a.id, l === 'it' ? actionNameTranslations[a.name] || a.nameIt || a.name : a.name, a.cost].join('|'));
    v.elenco('azioni stampate', tre.actions.map(a => [a.id, a.name, a.cost].join('|')), attese);
    for (const a of tre.actions) {
        const talento = getFeatById(a.id.replace(/^feat-/, ''));
        v.nome('azione', talento ? 'feat-' + talento.id : a.id, a.name);
    }
    const carte = cinque?.columns.flat().map(b => b.companion) ?? [];
    if (haTalento(pg, 'beastmaster-dedication') && !carte.some(c => c.kind === 'animal-companion'))
        v.errori.add('compagno animale assente');
    for (const pet of pg.pets ?? []) {
        const carta = carte.find(c => c.key === pet.id);
        v.uguale('compagno ' + pet.id, carta?.kind, pet.type);
        if (pet.name.trim()) v.uguale('nome compagno ' + pet.id, carta?.name, pet.name.trim());
    }
    verificaMagie(v, pg, righeMagie(quattro));
}

export function abilitaScheda(pg: Character, lingua: PrintLanguage) {
    const { conditionPenalties, armorPenaltyInfo } = getSheetContext(pg);
    return calculateSkills(pg, conditionPenalties, armorPenaltyInfo).map(s => ({
        id: s.id, nome: localizedName({ name: getSkillNameEn(s.name), nameIt: s.nameIt }, lingua), totale: s.modifier,
    }));
}

export function haTalento(pg: Character, slug: string) {
    return pg.feats.some(f => f.level <= pg.level && getFeatById(f.featId)?.id === slug);
}

export function repertorioAtteso(pg: Character, lingua: PrintLanguage) {
    const firme = getSignatureSpellState(pg);
    const ids = getValidKnownSpellIds(pg, getSpells());
    const visibili = repertoireView(pg, ids, getSpellsKnownLimits(pg, getSpells()));
    const { byRank, extraAtRank } = mainSpellRepertoire(visibili, ids, getSpellByStoredId);
    const ranghi = Object.keys(pg.spellcasting?.spellSlots ?? {}).map(Number).filter(n => n > 0);
    return [0, ...ranghi].flatMap(rango => [
        ...byRank[rango] ?? [],
        ...extraAtRank(rango),
    ].map(s => ({
        id: s.id, nome: localizedName(s, lingua), rango,
        firma: firme.all || firme.active.some(id => getSpellByStoredId(id)?.id === s.id)
            || isFacelessTricksterSpell(pg, s.id) || isArcaneEvolutionSignature(pg, s.id) || isSacredSignature(pg, s.id) || canCastAsSignatureFromEsotericPolymath(pg, s.id),
    })));
}

// Si classifica soltanto la riga della musa al rango atteso. Assenza, doppione,
// spostamento o un'altra firma mancante restano differenze nell'elenco.
export function firmaVista(v: Verifica, pg: Character, nome: string, rango: number, firma: boolean) {
    const musa = musaSenzaFirma(pg);
    if (!firma && musa && rango === musa.rank && nome === localizedName(musa, v.lingua)) {
        v.errori.add(firmaMusa);
        return true;
    }
    return firma;
}

function verificaMagie(v: Verifica, pg: Character, righe: SpellPageLine[]) {
    const l = v.lingua;
    const classe = lancioDiClasse(pg);
    const lettura = readSheet(pg);
    const focus = getFocusSpellList(pg, getSpellByStoredId);
    const gruppi = getFocusStatsGroups(pg, focus.map(s => s.id));
    const innati = getInnateSpellList(pg, getSpellByStoredId);
    const attesi: string[] = [];
    const visti: string[] = [];
    const numeri = (sezione: string, st: SpellcastingStats, tradizione?: string, mitico = false) =>
        [sezione, tradizione, st.keyAbility, mitico ? 'mythic' : st.proficiency, st.spellAttack, st.spellDC].join('|');
    const riga = (sezione: string, nome: string, rango: number, firma = false) => [sezione, nome, rango, firma].join('|');
    const libro = libroDellaDedizione(pg.spellcasting?.archetypeCasting);
    const titoli: string[] = [];
    if (classe) {
        const voce = righe.find(r => r.kind === 'entry' && r.entryKind === 'class');
        v.uguale('voce di classe', !!voce, true);
        v.uguale('CD incantesimi', voce?.kind === 'entry' ? voce.dc : undefined, lettura.spell?.dc);
        v.uguale('attacco incantesimi', voce?.kind === 'entry' ? voce.attack : undefined, lettura.spell?.attack);
        const { compatta } = repertorioStampato(righe);
        const tutto = haTalento(pg, 'ultimate-polymath');
        if (compatta) {
            v.uguale('nota tutto distintivo', compatta, tutto);
            v.testo('nota tutto distintivo', makePrintTranslator(l)('print.spells.allSignature'));
        }
        // Una Dedizione che prepara (Spellshot) non ha posti da riempire: la scheda elenca gli incantesimi di rango come noti.
        const preparato = pg.spellcasting?.spellcastingType === 'prepared' && !pg.spellcasting.archetypeCasting;
        const repertorio = repertorioAtteso(pg, l);
        const t = makePrintTranslator(l);
        const diClasse = !libro && bookCantrips(pg);
        if (diClasse) {
            titoli.push(t('stats.knownSpells') + ' ' + diClasse.known.length,
                t('spells.preparedCantrips') + ' ' + diClasse.prepared.length + '/' + diClasse.limit);
            for (const [gruppo, trucchetti] of [['class', diClasse.known],
                ['preparati', [...diClasse.prepared, ...diClasse.automatic]]] as const) for (const s of trucchetti) {
                const nome = localizedName(s, l);
                v.nome('incantesimo', s.id, nome);
                attesi.push(riga(gruppo, nome, 0));
            }
        } else if (libro) {
            const noti = repertorio.filter(s => s.rango === 0);
            const posti = libro.posti + (haTalento(pg, 'cantrip-expansion') ? 2 : 0);
            const salvati = pg.spellcasting?.preparedSlots?.[0];
            const pronti = salvati?.length ? salvati.slice(0, posti).flatMap(({ spellId }) => {
                if (!spellId) return [];
                const s = getSpellByStoredId(spellId);
                if (!s || !noti.some(n => n.id === s.id)) { v.errori.add('trucchetto fuori libro ' + spellId); return []; }
                return [localizedName(s, l)];
            }) : libro.automatici ? noti.slice(0, posti).map(s => s.nome) : [];
            titoli.push(t('stats.knownSpells') + ' ' + noti.length + '/' + libro.noti,
                t('spells.preparedCantrips') + ' ' + pronti.length + '/' + posti);
            for (const nome of pronti) attesi.push(riga('preparati', nome, 0));
        }
        for (const s of repertorio) {
            if (diClasse && s.rango === 0) continue;
            if (preparato && s.rango > 0) continue;
            v.nome('incantesimo', s.id, s.nome);
            // Tutto distintivo: con la nota basta una riga, al grado proprio dell'incantesimo.
            if (compatta && tutto && s.rango !== getSpellByStoredId(s.id)!.rank) continue;
            // Sulla carta il trucchetto non ha una casella di firma.
            attesi.push(riga('class', s.nome, s.rango, s.rango > 0 && s.firma));
        }
        // Il rango della preparazione può superare quello di base. Conserva le copie e ignora solo i posti sopra soglia.
        if (preparato) for (const [rango, slot] of Object.entries(pg.spellcasting!.spellSlots)) {
            if (+rango === 0 && titoli.length) continue;
            for (const { spellId } of pg.spellcasting!.preparedSlots?.[+rango]?.slice(0, slot.max) ?? []) {
                if (!spellId) continue;
                const inc = getSpellByStoredId(spellId);
                if (!inc) { v.errori.add('preparato sconosciuto ' + spellId); continue; }
                const nome = localizedName(inc, l);
                v.nome('incantesimo', inc.id, nome);
                attesi.push(riga('class', nome, +rango));
            }
        }
    } else v.uguale('intestazione di classe', righe.some(r => r.kind === 'entry' && r.entryKind === 'class'), false);
    for (const [i, g] of gruppi.entries()) {
        const fonte = 'focus' + i;
        attesi.push(numeri(fonte, g.stats, gruppi.length > 1 ? g.tradition : undefined));
        for (const id of g.spellIds) {
            const s = getSpellByStoredId(id)!;
            const nome = localizedName(s, l);
            v.nome('incantesimo', id, nome);
            attesi.push(riga(fonte, nome, isFocusCantrip(s) ? 0 : Math.ceil(pg.level / 2)));
        }
    }
    if (innati.length) {
        if (classe || !innateStatsMatchHeader(pg, innati)) {
            const strisce = getInnateStripRows(pg, innati);
            for (const g of strisce) attesi.push(numeri('innate', g.stats, strisce.length > 1 ? g.traditions[0] : undefined));
        } else attesi.push(numeri('innate', getSpellcastingStats(pg)));
        for (const g of getInnateOwnStripRows(pg, innati)) attesi.push(numeri('innate', g.stats, g.tradition, g.mythic));
        for (const { spell, heightenedRank } of innati) {
            const nome = localizedName(spell, l);
            v.nome('incantesimo', spell.id, nome);
            attesi.push(riga('innate', nome, heightenedRank ?? spell.rank));
        }
    }
    let sezione = '', rango = 0, gruppo = 0, titolo = 0;
    for (const r of righe) {
        if (r.kind === 'entry') { sezione = r.entryKind; rango = 0; }
        if (r.kind === 'heading') {
            if (r.id !== 'cantrips') sezione = r.id;
            else if (sezione === 'class' && titoli.length) {
                v.uguale('titolo trucchetti ' + titolo, r.count, titoli[titolo]);
                titolo++;
            }
            rango = 0;
        }
        if (r.kind === 'rank') rango = r.rank;
        if (sezione !== 'class' && sezione !== 'innate' && !sezione.startsWith('focus')) continue;
        if (r.kind === 'stats') {
            if (sezione.startsWith('focus')) sezione = 'focus' + gruppo++;
            visti.push([sezione, r.tradition, r.keyAbility, r.proficiency, r.attack, r.dc].join('|'));
        }
        if (r.kind === 'spell' && !r.empty) {
            const firma = sezione === 'class' ? firmaVista(v, pg, r.name, rango, !!r.signature) : !!r.signature;
            const preparati = sezione === 'class' && titolo === 2 && rango === 0;
            visti.push(riga(preparati ? 'preparati' : sezione, r.name, r.rank ?? rango, firma));
        }
    }
    v.uguale('intestazioni trucchetti del libro', titolo, titoli.length);
    v.elenco('stampa incantesimi', visti, attesi);
}
