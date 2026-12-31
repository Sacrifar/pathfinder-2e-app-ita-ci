/**
 * L'offerta dei talenti nei due versi, su tutto il catalogo e non solo sui talenti in tabella:
 * - ciò che si può scegliere è legale: tipo di posto, livello, tratti, prerequisiti, non già preso;
 * - ciò che è legale si può scegliere. È il verso che manca a `scelte.ts`, che guarda solo le voci offerte.
 *
 * L'atteso viene dai campi del talento (categoria, tratti, livello, prerequisiti, `maxTakable`, description) e da `banco/requisiti.ts`.
 * Un requisito che il testo non permette di giudicare non fa né un rosso né un verde: finisce in `ignoti`, contato per testo.
 */
import { ancestries, classes, getActions, getFeatById, getFeats, getHeritages, getSpells, getVersatileHeritages, skills } from '../../data';
import { getClassFeatureByName } from '../../data/classFeatures';
import { getSpecializationsForClass } from '../../data/classSpecializations';
import type { LoadedFeat } from '../../data/pf2e-loader';
import type { Character } from '../../types';
import { isCustomId } from '../../utils/customPack';
import { checkSlotFeatPrerequisites, featLevelFor, getPrerequisiteCharacter, getSlotFeats, isSlotFeatSelectable } from '../../utils/featOffers';
import { findOpenSlotFeatIndex } from '../../utils/featSelection';
import { foundrySlug } from '../../utils/foundrySlug';
import { getOwnedFeatIds } from '../../utils/heritageFeatChoices';
import { CARATTERISTICHE, GRADI } from '../banco/prerequisiti';
import { valuta, type Dizionario, type Esito, type Fatti } from '../banco/requisiti';
import type { TipoPosto } from '../banco/piano';

const minuscolo = (s: string) => s.replace(/[’‘]/g, "'").toLowerCase();
const grado = (g: string | undefined) => GRADI.indexOf(g as never) + 1;

let dizionario: Dizionario | undefined;
export function dizionarioDeiDati(): Dizionario {
    if (dizionario) return dizionario;
    const privilegi = new Map<string, Set<string>>();
    const sottoclassi = new Map<string, { classe: string; nome: string }>();
    for (const k of classes) {
        if (isCustomId(k.id)) continue;
        const classe = minuscolo(k.name);
        for (const p of k.classFeatures) for (const n of [p.name, p.sourceName ?? p.name]) {
            const chiave = minuscolo(n);
            privilegi.set(chiave, (privilegi.get(chiave) ?? new Set()).add(classe));
        }
        for (const g of getSpecializationsForClass(k.id)) for (const o of g.options) {
            const tipo = minuscolo(g.name), nome = nomeSottoclasse(o.name, tipo);
            sottoclassi.set(nome + ' ' + tipo, { classe, nome });
        }
    }
    return dizionario = {
        talenti: new Set(getFeats().filter(f => !isCustomId(f.id)).map(f => minuscolo(f.name))), privilegi, sottoclassi,
        retaggi: new Set(getHeritages().map(h => minuscolo(h.name))),
        altreVoci: new Set([...getActions(), ...getSpells()].map(x => minuscolo(x.name))),
    };
}
/** «Animal Instinct» → «animal»; «The Gathered Lore» → «gathered lore» */
const nomeSottoclasse = (nome: string, tipo: string) => minuscolo(nome).replace(/^the /, '').replace(new RegExp(' ' + tipo + '$'), '');

/** Sottoclassi che sono archetipi di classe: il testo toglie privilegi alla tabella (Battle Creed non ha Miraculous Spell) */
const ARCHETIPI_DI_CLASSE = ['Battle Creed', 'Bloodrager', 'Vindicator', 'Avenger', 'Way of the Spellshot'];
/** «If you have the cultivation order, you count as a member of the leaf order»: lo dicono i testi di Cultivation Order e Spore Order */
const VARIANTI: Record<string, string[]> = { 'Cultivation Order': ['leaf'], 'Spore Order': ['leaf'] };

/** I fatti della scheda vista al livello del posto. La vista è quella che l'app dà al selettore: gradi e talenti li giudica già `numeri`. */
export function fattiDi(c: Character): Fatti {
    const classe = classes.find(k => k.id === c.classId);
    const scelte = [c.classSpecializationId ?? []].flat();
    const gruppi = classe ? getSpecializationsForClass(classe.id) : [];
    const m = c.spellcasting;
    const slot = Object.values(m?.spellSlots ?? {}).some(s => (s as { max?: number })?.max);
    const opzioni = gruppi.flatMap(g => g.options.filter(o => scelte.includes(o.id)).map(o => ({ nome: o.name, tipo: minuscolo(g.name) })));
    const talenti = new Set(c.feats.filter(f => f.level <= c.level).map(f => minuscolo(getFeatById(f.featId)?.name ?? f.featId)));
    return {
        abilita: new Map(c.skills.map(s => [minuscolo(s.name), grado(s.proficiency)])),
        percezione: grado(c.perception),
        salvezze: { fortitude: grado(c.saves.fortitude), reflex: grado(c.saves.reflex), will: grado(c.saves.will) },
        caratteristiche: Object.fromEntries(Object.entries(c.abilityScores).map(([k, v]) => [k, Math.floor((v - 10) / 2)])),
        talenti,
        archetipoDiClasse: opzioni.some(o => ARCHETIPI_DI_CLASSE.includes(o.nome)),
        privilegi: new Set((classe?.classFeatures ?? []).filter(p => p.level <= c.level).flatMap(p => [p.name, p.sourceName ?? p.name]).map(minuscolo)),
        classe: minuscolo(classe?.name ?? ''),
        sottoclassi: new Set(opzioni.flatMap(o => [nomeSottoclasse(o.nome, o.tipo), ...VARIANTI[o.nome] ?? []])),
        retaggio: minuscolo(getHeritages().find(h => h.id === c.heritageId)?.name ?? ''),
        stirpe: minuscolo(ancestries.find(a => a.id === c.ancestryId)?.name ?? ''),
        tratti: new Set([...ancestries.find(a => a.id === c.ancestryId)?.traits ?? [], ...getHeritages().filter(h => h.id === c.heritageId).flatMap(h => [...h.traits, foundrySlug(h.name)])]),
        focalizzazione: (m?.focusPool?.max ?? 0) > 0,
        slotDiClasse: !!classe?.hasSpellcasting && slot && !m?.archetypeCasting,
        // Una Dedizione o un privilegio di magia (Devotion Spells, Qi Spells) può darne anche se la scheda non mostra ancora incantesimi
        senzaMagia: ![...talenti].some(x => x.endsWith(' dedication')) && !(classe?.classFeatures ?? []).some(p => p.level <= c.level && /spell|magic/i.test(p.name)) && !slot && !m?.knownSpells?.length && !m?.innateSpells?.length && !m?.focusSpells?.length && !m?.archetypeEntry && !m?.focusPool?.max,
    };
}

/** Quante volte si prende: il campo dei dati, o la frase «You can select this feat more than once» del testo. */
export function siRipete(f: LoadedFeat): boolean {
    if (f.maxTakable === null || (f.maxTakable ?? 1) > 1) return true;
    const testo = (f.rawDescription || f.description).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    return /\byou can (?:select|take|choose) this feat (?:more than once|multiple times|a second time|(?:up to )?(?:two|three|four|five) times)/i.test(testo);
}

const ELEMENTI = ['air', 'earth', 'fire', 'metal', 'water', 'wood'];
const archetipo = (f: LoadedFeat) => f.traits.includes('archetype') || !!f.archetypeFolder;
const dedizione = (f: LoadedFeat) => f.traits.includes('dedication');

/** PC2 105, 161. I livelli e le abilità vengono dalle frasi dei privilegi, lo stile dalla sua formazione.
 * Un posto Custom dello stesso livello consente anche talenti fuori dall'elenco. */
function abilitaDelPosto(c: Character) {
    if (c.extraFeatSlots?.some(s => s.type === 'skill' && s.level === c.level)) return null;
    const ammesse = new Set<string>();
    const vie = [[c.classId, c.classSpecializationId] as const];
    if (c.variantRules?.dualClass && c.secondaryClassId) vie.push([c.secondaryClassId, c.secondaryClassSpecializationId]);
    for (const [id, scelta] of vie) {
        const privilegio = classes.find(k => k.id === id)?.classFeatures.find(p =>
            p.level <= c.level && (p.name === 'Skillful Lessons' || p.name === 'Stylish Tricks'));
        if (!privilegio) continue;
        const testo = getClassFeatureByName(privilegio.name)!.description;
        const livelli = [...testo.matchAll(/(\d+)(?:st|nd|rd|th) level/g)].map(m => Number(m[1]));
        if (!livelli.includes(c.level) && !(/every odd-numbered level thereafter/.test(testo) && c.level % 2 === 1)) continue;
        const vincolo = testo.split('This feat must be for ')[1];
        if (!vincolo) throw new Error('Vincolo non letto in ' + privilegio.name);
        const formazione = getSpecializationsForClass(id).flatMap(g => g.options).find(o => o.id === scelta)?.description ?? '';
        const addestramento = /trained in ([^.]+?)(?: and |,|\.|$)/i.exec(formazione)?.[1] ?? '';
        for (const s of skills) {
            const perCaratteristica = Object.entries(CARATTERISTICHE).some(([nome, sigla]) =>
                s.ability === sigla && minuscolo(vincolo).includes(nome + '-'));
            if (perCaratteristica || vincolo.includes(s.name) || addestramento.split(' or ').includes(s.name)) ammesse.add(s.name);
        }
    }
    return ammesse.size ? ammesse : null;
}

function talentoDiAbilita(f: LoadedFeat, ammesse?: Set<string> | null) {
    if (!ammesse) return true;
    if (/choose a Lore skill subcategory/i.test(f.rawDescription || f.description)) return ammesse.has('Lore');
    // Un talento può indicare più abilità, oppure chiedere un altro talento senza nominare l'abilità.
    const parole = new Set(minuscolo(f.prerequisites.join(' ')).split(/\W+/));
    const nominate = skills.filter(s => parole.has(s.id));
    return !nominate.length || nominate.some(s => ammesse.has(s.name));
}

/**
 * Il posto accetta il talento? Player Core: il posto di classe prende i talenti della classe e quelli d'archetipo; quello di stirpe i talenti
 * con il tratto della stirpe o del retaggio versatile; quello di abilità i talenti di abilità; quello generale i generali e quelli di abilità
 * (che portano il tratto General). Mitici, bonus e privilegi hanno posti propri.
 */
export function postoGiusto(f: LoadedFeat, tipo: TipoPosto, c: Character, ammesse = tipo === 'skill' ? abilitaDelPosto(c) : undefined): Esito {
    if (f.traits.includes('mythic') || !['class', 'ancestry', 'skill', 'general'].includes(f.category)) return undefined;
    switch (tipo) {
        case 'class': {
            if (f.category !== 'class') return archetipo(f) ? undefined : false;
            const classe = foundrySlug(classes.find(k => k.id === c.classId)?.name ?? '');
            // Bestiary Secrets, Free the Bound: i benefici di un ordine dei Cavalieri Infernali sono voci di 1° senza tratti né requisiti. Li dà un altro talento
            if (f.archetypeFolder && !f.traits.length && !f.prerequisites.length) return undefined;
            if (archetipo(f)) {
                // «You can't select a multiclass archetype's dedication feat if you are already a member of that class»
                return !(f.traits.includes('multiclass') && f.id === classe + '-dedication');
            }
            if (!f.traits.includes(classe)) {
                // Un archetipo dà anche talenti di altre classi («Additional Feats»). Quali, lo dicono i diari di Foundry, che non sono nel repo
                return c.feats.some(x => getFeatById(x.featId)?.traits.includes('dedication')) ? undefined : false;
            }
            // «You can choose impulses only of your kinetic elements»: un impulso composito li vuole tutti
            const elementi = f.traits.includes('impulse') ? f.traits.filter(t => ELEMENTI.includes(t)) : [];
            if (!elementi.length) return true;
            const scelte = [c.classSpecializationId ?? []].flat();
            const porte = getSpecializationsForClass(c.classId).flatMap(g => g.options).filter(o => scelte.includes(o.id)).map(o => minuscolo(o.name));
            if (elementi.every(e => porte.some(p => p.split(/\W+/).includes(e)))) return true;
            // Fork the Path aggiunge un elemento dal 5°
            return c.level >= 5 ? undefined : false;
        }
        case 'ancestry': {
            if (f.category !== 'ancestry') return false;
            // «available to any character who has been reincarnated» (tratto Reincarnated, Season of Ghosts p. 318): la scheda non lo dice
            if (f.traits.includes('reincarnated')) return undefined;
            // Senza il tratto di una stirpe il posto è giusto per tutti: la linea di Fey Influence («ancestry feats available to any ancestry»,
            // Impossible Lands p. 126) e i talenti-pianta, che limita solo il requisito («ardande trait, plant trait, or wood trait»)
            if (![...ancestries, ...getVersatileHeritages()].some(x => f.traits.includes(foundrySlug(x.name)))) return true;
            const stirpe = foundrySlug(ancestries.find(a => a.id === c.ancestryId)?.name ?? '');
            if (f.traits.includes(stirpe)) return true;
            const retaggio = getVersatileHeritages().find(h => h.id === c.heritageId);
            if (retaggio && f.traits.includes(foundrySlug(retaggio.name))) return true;
            // Un retaggio o un talento può aprire un'altra stirpe (Adopted Ancestry): la voce si giudica solo nel verso opposto
            return c.feats.some(x => /adopted-ancestry|different-worlds/.test(getFeatById(x.featId)?.id ?? '')) || retaggio ? undefined : false;
        }
        case 'skill': return f.category === 'skill' && talentoDiAbilita(f, ammesse);
        case 'general': return f.category === 'general' || f.traits.includes('general');
    }
}

/** Un requisito non soddisfatto che il selettore segnala soltanto. Il blocco è dovuto dove il testo si legge senza interpretazione. */
export const vaBloccato = (testo: string, d: Dizionario) => /^(?:trained|expert|master|legendary) in [A-Z][a-z]+$/.test(testo)
    || /^(?:Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) \+\d$/.test(testo) || d.talenti.has(minuscolo(testo));

/** Requisiti che l'app segnala senza bloccare per scelta registrata: l'avviso deve esserci, il blocco no. */
const SOLO_AVVISO: Record<string, string> = { 'nimble-strike': 'B856: Nimble Roll è nel Player Core p. 175 e non nei dati; la correzione è un avviso non bloccante' };

/** Il livello a cui il talento si prende. Eldritch Trickster: «the Magical Trickster rogue feat has a prerequisite of 2nd level instead of 4th» */
const livelloDi = (f: LoadedFeat, fatti: Fatti) => f.id === 'magical-trickster' && fatti.sottoclassi.has('eldritch trickster') ? 2 : f.level;

// Player Core, Additional Feats. Il nuovo archetipo dà un secondo ingresso al livello indicato.
// Resta ogni altro requisito, inclusi i talenti precedenti della stessa catena.
const AGGIUNTIVI: Record<string, { ingresso: string; livelli: Record<string, number> }> = {
    // Guns & Gears 140–141
    'spellshot dedication': { ingresso: 'Wizard Dedication', livelli: {
        'Basic Arcana': 4, 'Basic Wizard Spellcasting': 4, 'Advanced Arcana': 6, 'Arcane Breadth': 8, 'Expert Wizard Spellcasting': 12,
    } },
    // Battlecry! 64
    'munitions master dedication': { ingresso: 'Artillerist Dedication', livelli: { 'Field Artillery': 6, 'Master Siege Engineer': 16 } },
    // Divine Mysteries 288–289
    'palatine detective dedication': { ingresso: 'Exorcist Dedication', livelli: { 'Cast Out': 6 } },
};

/**
 * Due testi cambiano il grado che conta per certi requisiti:
 * - Versatile Performance: «use your proficiency rank in Performance to meet the prerequisites of skill feats that require a particular
 *   proficiency rank in Deception, Diplomacy, or Intimidation»;
 * - Snarecrafter Dedication: «if you are a ranger, you can use Survival instead of Crafting for all prerequisites […] of feats from this archetype».
 */
function casiDelTesto(fatti: Fatti): (f: LoadedFeat) => readonly [string, Fatti] {
    const conAltra = (altra: string, per: string[]): Fatti => {
        const abilita = new Map(fatti.abilita), g = abilita.get(altra) ?? 0;
        for (const a of per) abilita.set(a, Math.max(abilita.get(a) ?? 0, g));
        return { ...fatti, abilita };
    };
    const esibizione = fatti.talenti.has('versatile performance') ? conAltra('performance', ['deception', 'diplomacy', 'intimidation']) : undefined;
    const trappole = fatti.classe === 'ranger' ? conAltra('survival', ['crafting']) : undefined;
    return f => esibizione && f.traits.includes('skill') ? ['esibizione:', esibizione]
        : trappole && f.archetypeFolder === 'snarecrafter' ? ['trappole:', trappole] : ['', fatti];
}

let doppi: Set<string> | undefined;
/** Due talenti possono avere lo stesso slug (Keep Up the Good Fight, del Guardiano e del Knight Vigilant): quelli si distinguono dal codice */
export function chiaveDi(f: LoadedFeat): string {
    if (!doppi) {
        const visti = new Set<string>();
        doppi = new Set(getFeats().filter(x => visti.has(x.id) || !visti.add(x.id)).map(x => x.id));
    }
    return doppi.has(f.id) ? f.id + '@' + f.rawId : f.id;
}

export interface Conti { offerti: number; legali: number; giudicati: number; ignoti: Map<string, number> }
export const contiVuoti = (): Conti => ({ offerti: 0, legali: 0, giudicati: 0, ignoti: new Map() });
type Segnala = (voce: string, dettaglio: string) => void;

export interface Verdetto { scegliibile: boolean; avvisi: readonly string[]; motivi: readonly string[] }
/** Che cosa mostra il selettore dell'app in un posto: le voci dell'elenco e, a richiesta, se una si può scegliere */
export type LettoreOfferta = (c: Character, vista: Character, tipo: TipoPosto, l: number, catalogo: readonly LoadedFeat[]) => Map<string, () => Verdetto>;
export const offertaDellApp: LettoreOfferta = (c, vista, tipo, l, catalogo) => {
    const posseduti = getOwnedFeatIds(c);
    return new Map(getSlotFeats(catalogo as LoadedFeat[], {
        character: c, level: l, category: tipo, slotCategory: tipo,
        ancestryId: tipo === 'ancestry' ? c.ancestryId : undefined, heritageId: tipo === 'ancestry' ? c.heritageId : undefined,
        classId: tipo === 'class' ? c.classId : undefined,
    }).map(f => [chiaveDi(f), () => {
        const esito = checkSlotFeatPrerequisites(f, c, vista);
        return {
            scegliibile: isSlotFeatSelectable(f, { ownedFeatIds: posseduti, aboveSlotLevel: featLevelFor(c, f) > l, prerequisitesMet: esito.met }),
            avvisi: esito.warnings ?? [], motivi: esito.reasons ?? [],
        };
    }]));
};

/** L'offerta di un posto, com'è nel selettore, contro quella che i dati chiedono. `prima` è la scheda con il posto ancora vuoto. */
export function confrontaVersi(prima: Character, tipo: TipoPosto, l: number, conti: Conti, segnala: Segnala, catalogo: readonly LoadedFeat[] = getFeats(), leggi = offertaDellApp) {
    const c = prima.level === l ? prima : { ...prima, level: l };
    const d = dizionarioDeiDati();
    const vista = getPrerequisiteCharacter(c, l, undefined, findOpenSlotFeatIndex(c, tipo, l, 0))!;
    const elenco = leggi(c, vista, tipo, l, catalogo);
    const fatti = fattiDi(vista);
    const presi = new Set(c.feats.map(f => getFeatById(f.featId)?.id));
    const note = new Map<string, Esito>();
    const caso = casiDelTesto(fatti);
    const giudica = (f: LoadedFeat, testo: string) => {
        const [quale, suoi] = caso(f), chiave = quale + testo;
        if (note.has(chiave)) return note.get(chiave);
        let e = valuta(testo, suoi, d);
        // Un talento preso senza i suoi requisiti (Untamed Form fuori dal suo ordine) è sospeso: non si sa se soddisfa gli altri
        if (e && fatti.talenti.has(minuscolo(testo)) && vista.feats.some(x => {
            const suo = getFeatById(x.featId);
            return suo && minuscolo(suo.name) === minuscolo(testo) && suo.prerequisites.some(p => valuta(p, fatti, d) === false);
        })) e = undefined;
        note.set(chiave, e);
        return e;
    };
    const classe = foundrySlug(fatti.classe);
    const ammesse = tipo === 'skill' ? abilitaDelPosto(c) : undefined;
    const aggiuntivi = Object.entries(AGGIUNTIVI).filter(([nome]) => fatti.talenti.has(nome)).map(([, lista]) => lista);
    // Gli archetipi di cui la scheda ha la Dedizione
    const archetipi = new Set(vista.feats.map(x => getFeatById(x.featId)).filter(x => x && dedizione(x)).map(x => x!.archetypeFolder));
    for (const f of catalogo) {
        if (isCustomId(f.id)) continue;
        const offerto = elenco.get(chiaveDi(f));
        const nelPosto = postoGiusto(f, tipo, c, ammesse);
        if (!offerto && nelPosto === false) continue;
        // Un talento della propria classe che è anche in un archetipo (Form Lock: Player Core 2, fra i talenti del Monaco e fra quelli del Lottatore)
        // non le chiede la Dedizione di quell'archetipo. Le maschere di 20° chiedono «Druid Dedication or Wizard Dedication», e quella resta.
        const sua = (t: string) => / dedication$/i.test(t) && !!f.archetypeFolder && getFeats().find(x => minuscolo(x.name) === minuscolo(t))?.archetypeFolder === f.archetypeFolder;
        // «Guardian or Sentinel Dedication» offre due vie. Il tratto conferma che la prima è la classe.
        const propria = f.traits.includes(classe) && !dedizione(f);
        const diClasse = propria && f.prerequisites.some(sua);
        const ingresso = aggiuntivi.find(a => l >= a.livelli[f.name] && f.prerequisites.includes(a.ingresso) && sua(a.ingresso));
        const dovuti = f.prerequisites.filter(t => !(diClasse && sua(t)) && t !== ingresso?.ingresso
            && !(propria && minuscolo(t).startsWith(fatti.classe + ' or ') && / dedication$/i.test(t)));
        const sopra = livelloDi(f, fatti) > l, giaPreso = presi.has(f.id) && !siRipete(f);
        if (!offerto && (sopra || giaPreso)) continue;

        const esito = offerto?.(), scegliibile = !!esito?.scegliibile;
        const requisiti = dovuti.map(t => [t, giudica(f, t)] as const);
        const mancanti = requisiti.filter(([, e]) => e === false).map(([t]) => t);
        const ignoti = requisiti.filter(([, e]) => e === undefined).map(([t]) => t);
        const chi = tipo + ' ' + f.id, dove = c.name + ' L' + l;
        if (scegliibile) {
            conti.offerti++;
            if (nelPosto === false) segnala(chi + ' offerto nel posto sbagliato', dove);
            if (sopra) segnala(chi + ' offerto sopra il livello', dove + ' è di ' + f.level);
            if (giaPreso) segnala(chi + ' riproposto benché già preso', dove);
            for (const t of mancanti) {
                const avviso = esito!.avvisi.some(w => minuscolo(w).trim() === minuscolo(t).trim());
                if (vaBloccato(t, d) && !SOLO_AVVISO[f.id] ? !(f.traits.includes('class') && dedizione(f)) : !avviso) segnala(chi + ' offerto senza «' + t + '»', dove);
            }
        }
        if (nelPosto !== true || sopra || giaPreso || mancanti.length) continue;
        if (ignoti.length) {
            for (const t of ignoti) conti.ignoti.set(t, (conti.ignoti.get(t) ?? 0) + 1);
            continue;
        }
        conti.legali++;
        // Un talento d'archetipo che non nomina la sua Dedizione la chiede lo stesso (Player Core, «Archetypes»)
        if (archetipo(f) && !dedizione(f) && !diClasse && !ingresso && !(f.archetypeFolder && archetipi.has(f.archetypeFolder))) {
            conti.ignoti.set('(archetipo senza Dedizione nel testo)', (conti.ignoti.get('(archetipo senza Dedizione nel testo)') ?? 0) + 1);
            continue;
        }
        conti.giudicati++;
        if (!offerto) segnala(chi + ' non offerto', dove);
        else if (!scegliibile) segnala(chi + ' offerto ma non selezionabile', dove + ' ' + JSON.stringify(esito!.motivi));
    }
}
