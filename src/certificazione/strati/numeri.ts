/** L7. Gli ingressi dell'oracolo sono le scelte del copione e le tabelle validate.
 * I lettori della scheda e della stampa sono il lato osservato del confronto. */
import { verificaLibro } from './libro';
import { magiaArchetipo } from '../banco/magiaArchetipo';
import { libroDellaDedizione } from '../banco/sessione';
import type { AbilityName, Character, CharacterFeat } from '../../types';
import { getAncestries, getAncestryById, getFeatById, getSpells, getWeapons, skills } from '../../data';
import { en } from '../../i18n/en';
import { getReachedClassFeatures } from '../../utils/activeRules';
import { getDruidOrderByRef } from '../../utils/druidOrderSystem';
import { readSheet, type SheetReading } from '../../utils/__reference__/readSheet';
import { reconcileDedicationTracking } from '../../utils/archetypeDedication';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { prepareCharacterUpdate } from '../../utils/characterUpdate';
import { updateSpellSlotsForLevel } from '../../utils/spellcastingInitializer';
import { applyClassSpecializationSelection } from '../../utils/characterSelections';
import { isClassArchetypeDedicationGrant } from '../../utils/classArchetypeDedication';
import { getDeityById } from '../../data/deities';
import type { Inventario } from '../banco/inventario';
import { impronta } from '../banco/seme';
import { differenze } from '../misura/costruzione';
import { avengerFavoredWeaponRank, clericFavoredWeaponRank, getWeaponProficiencyIndexForWeapon, vindicatorFavoredWeaponRank } from '../../utils/weaponFamiliarity';
import { parseGrantedItems } from '../../utils/featChoiceParsing';
import { collectGrantedFeats } from '../../utils/featSelection';
import { removeFeat } from '../../utils/featActions';
import { grantsOf } from '../../utils/grantOwnership';
import { entryHasChoices } from '../../utils/originGrants';
import { isRepeatableFeat } from '../../utils/repeatableFeat';
import { chooseEldritchArchetype } from '../../utils/rogueChoices';
import { ELDRITCH_TRICKSTER_GRANT } from '../../utils/rogueEldritchTrickster';
import { getSneakAttackFaces } from '../../utils/rogueRacket';
import { getWeaponSpecializationDamage } from '../../utils/weaponSpecialization';
import { getSaveDegreeAdjustments } from '../../utils/saveDegreeUpgrades';
import { getAutoHeightenRank, repertoireSpellRanks } from '../../utils/spellHeightening';
import { doniStregone } from './doniStregone';
import { getSignatureSpellState } from '../../utils/signatureSpellRules';
import { getSpellBaseProficiency, getSpellSources } from '../../utils/spellSources';
import { getLanguageChoices } from '../../utils/recalcMovementSenses';
import { buildPrintPage1, getSheetContext } from '../../utils/printSheet';
import { buildPrintPage4, type SpellPageLine } from '../../utils/printSpellPage';
import { getSpellPrintData } from '../../utils/printSpells';
import { getDrainBondedItemUses } from '../../utils/wizardBond';
import { getBookSpellEntries } from '../../utils/wizardSpellbook';
import { getArchetypeEntries } from '../../utils/spellListData';
import { getSpellByStoredId } from '../../utils/spellSlug';
import { getGuardianArmorResistance } from '../../utils/guardianTaunt';
import { hasGrantedCriticalSpecialization } from '../../utils/grantedCritSpec';
import { getOneShotOneKillDice } from '../../utils/gunslingerDeeds';
import { getSlingerPrecision } from '../../utils/gunslingerPrecision';
import { getStrategicStrikeDice } from '../../utils/investigatorDeviseStratagem';
import { getPursueALeadBonus } from '../../utils/investigatorPursueALead';
import { listOptionalRollModifiers } from '../../utils/situationalEffects';
import { setSituationToggle } from '../../utils/situationalToggles';
import { getStrikeRows } from '../../utils/printStrikes';
import { getBulkStatus } from '../../utils/encumbrance';
import { calculateSkills, getInitiativeMod } from '../../utils/sheetStats';
import { getSkillTrainingSlots } from '../../utils/skillTrainingSlots';
import { DEFENSE_DC_KEYS, defenseDCValue, statContext } from '../../utils/defenseDCs';
import { ABILITA, CARATTERISTICHE, COMPETENZE, repertorioLibero, type Atteso, type TabellaClasse, type TabellaComune, type VoceTalento } from '../atteso.schema';
import type { Copione } from '../banco/azioni';
import { origineDi } from '../confronto/adattatore';
import { abilitaOrigine } from '../oracolo/calcola';
import { grezzo } from '../oracolo/datiGrezzi';
import { catena } from '../contratti/rimozione';
import { cambioFonte, origineDellaVoce, postoExtra, togli } from './proprieta';
import { attesiDi, comeLetto, confrontaVoci, leggiOrigine } from './origine';
import { bonusAttacco, faccePugno, gradoPugno, passoMAP, pfStirpe as pfDiOrigine, ricordi } from './regoleClasse';
import { repertorioDistintivo,repertorioStampato, righeMagie, type RigaRepertorio } from './paginaMagie';

export function parte<T>(tutti: T[], indice = Number(process.env.CERT_PARTE ?? 0), totale = Number(process.env.CERT_PARTI ?? 1)) {
    if (!Number.isSafeInteger(indice) || !Number.isSafeInteger(totale) || indice < 0 || indice >= totale || indice >= tutti.length) {
        throw new Error(`Parte non valida: ${indice}/${totale}`);
    }
    return tutti.filter((_, i) => i % totale === indice);
}

export class Risultato {
    confronti = 0;
    rossi: string[] = [];
    mancanti: string[] = [];
    talenti: string[] = [];
    /** Copie ridate da una fonte di cui non si sa costruire la scheda attesa: sui PG del piano non ce ne devono essere */
    nonGiudicate: string[] = [];
    situazioni = 0;

    private richiesti = new Map<string, number>();
    private eseguiti = new Map<string, number>();

    richiedi(voce: string, volte = 1) {
        this.richiesti.set(voce, (this.richiesti.get(voce) ?? 0) + volte);
    }

    scarti() {
        const esito = [...this.rossi];
        for (const [voce, n] of this.richiesti) {
            const fatti = this.eseguiti.get(voce) ?? 0;
            if (fatti !== n) esito.push('copertura/' + voce + ' (' + n + ' → ' + fatti + ')');
        }
        return esito;
    }

    verifica(voce: string, atteso: unknown, letto: unknown) {
        this.confronti++;
        this.eseguiti.set(voce, (this.eseguiti.get(voce) ?? 0) + 1);
        if (atteso !== letto) this.rossi.push(`${voce} (${atteso} → ${letto})`);
    }

    manca(voce: string) {
        this.mancanti.push(voce);
    }
}

/** Un'arma dei dati di quel gruppo e di quella categoria, che nessuna familiarità di stirpe può spostare; undefined se non ce n'è */
function armaDi(gruppo: string, categoria: string) {
    const stirpi = new Set(getAncestries().map(a => slug(a.name)));
    return getWeapons().filter(w => w.group === gruppo && w.category === categoria && w.rarity === 'common' && !w.traits.some(x => stirpi.has(slug(String(x)))))
        .sort((a, b) => a.name.localeCompare(b.name))[0]
        ?? getWeapons().find(w => w.group === gruppo && w.category === categoria && !w.traits.some(x => stirpi.has(slug(String(x)))));
}

// I confronti obbligatori vengono dalle righe della tabella, prima della sessione.
export function richiediLivelli(t: TabellaClasse, r: Risultato) {
    for (const { level, state } of t.levels) {
        const richiedi = (k: string) => r.richiedi('L' + level + '/' + k);
        for (const k of ['PF', 'armorClass', 'classDC', 'fortitude', 'reflex', 'will', 'perception', 'colpi/presenti',
            'pugno/primo', 'pugno/penalità', 'pugno/dadi', 'pugno/MAP', 'stampa/magia', 'pagina4/statistiche',
            'stampa/PF', 'stampa/CA', 'stampa/CD', 'stampa/colpi', 'magia/principale']) richiedi(k);
        for (const k of COMPETENZE) richiedi('scheda/grado/' + k);
        for (const k of CARATTERISTICHE) richiedi('stampa/' + k);
        for (const k of ABILITA) for (const p of ['limite/', 'stampa/']) richiedi(p + k);
        for (const k of DEFENSE_DC_KEYS) richiedi('CD/' + k);
        for (const k of ['expert', 'master', 'legendary']) richiedi('specializzazione/' + k);
        for (const k of ['fortitude', 'reflex', 'will', 'perception']) {
            richiedi('competenza/' + k);
            richiedi('stampa/' + k);
            if (k !== 'perception') for (const effetto of ['successToCritical', 'criticalFailureToFailure', 'halfDamageOnFailure']) {
                richiedi(k + ':' + effetto);
            }
        }
        if (level === 1) for (const k of ['addestramento/libere', 'addestramento/Int']) richiedi(k);
        for (const l of t.levels) for (const f of l.gains.features) richiedi('privilegio/' + f.slug);
        for (const k of CARATTERISTICHE) richiedi('mod/' + k);
        for (const k of COMPETENZE) richiedi('grado/' + k);
        for (const k of ABILITA) {
            richiedi('grado/abilità/' + k);
            richiedi('abilità/' + k);
        }
        if (state.sneakAttack) richiedi('furtivo');
        if (state.guardianArmor) richiedi('armatura del Guardiano');
        if (state.preciseStrike) for (const k of ['colpo preciso', 'colpo preciso/finale']) richiedi(k);
        if (state.stylishCombatant) richiedi('Panache/Velocità');
        if (state.firearmsAndCrossbows) for (const g of ['firearm', 'crossbow']) for (const k of ['simple', 'martial', 'advanced']) {
            if (armaDi(g, k)) for (const x of ['grado/', 'critico/']) richiedi(x + g + '/' + k);
        }
        if (state.slingersPrecision) for (const k of ['arma da fuoco', 'balestra', 'a ripetizione']) richiedi('precisione del Tiratore/' + k);
        if (state.oneShotOneKill) richiedi('One Shot, One Kill');
        if (state.strategicStrike) richiedi('Strategic Strike');
        if (state.investigation) for (const k of ['pista', 'Recall Knowledge senza addestramento']) richiedi('indagine/' + k);
        if (state.focusPoints !== undefined) {
            for (const k of ['focus', 'stampa/focus', 'pagina4/focus']) richiedi(k);
            for (const x of t.base.focus?.classSpells ?? []) richiedi('focus/' + x.slug);
        }
        if (state.divineFont) for (const k of ['fonte/slot', 'fonte/rango']) richiedi(k);
        if (state.slots) {
            if (repertorioLibero(state)) richiedi('incantesimi distintivi/intero repertorio');
            for (const k of ['pagina4/trucchetti', 'rango/auto',
                'formula/rango', 'trucchetti', 'trucchetti/scelti']) richiedi(k);
            for (const i of state.slots.keys()) {
                for (const k of ['slot', 'stampa/slot', 'pagina4/slot']) richiedi(k + '/' + (i + 1));
                if (repertorioLibero(state)) for (const k of ['repertorio', 'repertorio/scelti', 'pagina4/repertorio']) richiedi(k + '/' + (i + 1));
            }
        }
    }
}

type Stato = TabellaClasse['levels'][number]['state'];
type Sottoclasse = TabellaClasse['subclasses'][number];
type Delta = VoceTalento['delta'][number];
type Valori = Record<string, number>;
const gradi = ['untrained', 'trained', 'expert', 'master', 'legendary'];
const grado = (s?: string) => s === undefined ? 0 : s.length === 1 ? 'UTEML'.indexOf(s) : gradi.indexOf(s);
export const slug = (s: string) => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function voceDi(f: CharacterFeat, atteso: Atteso) {
    const def = getFeatById(f.featId);
    const id = def?.rawId ?? f.featId;
    return [...atteso.talenti.values()].find(v => v.id === id) ?? atteso.talenti.get(def?.id ?? f.featId);
}

function competenze(c: Character, l: SheetReading): Valori {
    // Il blocco neutro resta anche dopo l'ultima fonte. Il suo grado non è visibile
    // (recalcSpells.restoreEmptyCastingDefaults). Il registro distingue le fonti effettive.
    const magia = getSpellSources(c).length ? l.spell?.rank : getSpellBaseProficiency(c);
    const a = l.ranks;
    const categorie = { ...a.armorByCategory, ...a.weaponByCategory, perception: a.perception, fortitude: a.fortitude,
        reflex: a.reflex, will: a.will, classDC: a.classDC, spellAttack: magia, spellDC: magia };
    return Object.fromEntries(COMPETENZE.map(k => [k, grado(categorie[k])]));
}

/** Stessa proiezione sui due lati di ogni rimozione e attivazione. I ranghi non si compensano fra loro. */
export function misura(c: Character, magie = getSpellPrintData(c)): Valori {
    const l = readSheet(c);
    const { conditionPenalties, armorPenaltyInfo } = getSheetContext(c);
    const colpi = getStrikeRows(c, { language: 'en' });
    const v: Valori = {
        maxHP: l.hp, temporaryHP: c.hitPoints.temporary ?? 0, ac: l.ac, speed: c.speed.land,
        fortitude: l.fortitude, reflex: l.reflex, will: l.will, perception: l.perception,
        classDC: l.classDC ?? 0, initiative: getInitiativeMod(c, conditionPenalties),
        focusPoints: l.focus ?? 0, spellAttack: l.spell?.attack ?? 0, spellDC: l.spell?.dc ?? 0,
        cantrips: magie.entries.reduce((n, e) => n + e.cantrips.limit, 0)
            + magie.innate.rows.filter(x => x.spell.rank === 0).length,
        language: c.languages?.length ?? 0, sense: c.senses?.length ?? 0, bulk: getBulkStatus(c).maxBulk,
        sneakAttack: l.precisionDice ?? 0,
    };
    for (const [k, n] of Object.entries(competenze(c, l))) v['proficiency:' + k] = n;
    for (const s of calculateSkills(c, conditionPenalties, armorPenaltyInfo)) {
        const nome = slug(s.name);
        v['skill:' + nome] = s.modifier;
        v['training:' + nome] = grado(s.proficiency);
    }
    for (const e of magie.entries) for (const r of e.ranks) {
        for (const [k, n] of [['spellSlots', r.slotsMax], ['repertoire', r.knownLimit ?? 0]] as const) {
            const key = k + ':' + r.rank;
            v[key] = (v[key] ?? 0) + n;
        }
    }
    for (const r of c.resistances) v['resistance:' + r.type] = Math.max(v['resistance:' + r.type] ?? 0, r.value);
    for (const colpo of colpi) {
        v['attack:' + colpo.key] = colpo.attackBonus;
        Object.assign(v, danni(colpo.key, colpo.damage, colpo.hiddenPrecision));
        if (colpo.onHitOnly) v['soloExtra:' + colpo.key] = 1;
        if (colpo.damage && !/\d+d\d+/.test(colpo.damage)) {
            // La stampa distingue la precisione dal primo termine, il minimo si applica alla somma.
            const precisione = colpo.hiddenPrecision ?? Number(/([+-]\d+) precision\b/.exec(colpo.damage)?.[1] ?? 0);
            if (precisione) v['precisione:' + colpo.key] = precisione;
            v['primaDelMinimo:' + colpo.key] = colpo.beforeMinimum ?? (v['damage:' + colpo.key] + precisione);
        }
        const attacchi = colpo.attackWithMAP.split('/').map(Number);
        for (const [i, attacco] of attacchi.entries()) v['map:' + colpo.key + ':' + i] = attacco - colpo.attackBonus;
    }
    return v;
}

// I termini dopo il danno base hanno una propria identità (ordine, tipo, dadi).
export function danni(id: string, testo: string, precisioneNascosta?: number): Valori {
    if (!testo.trim()) return { ['damage:' + id]: 0, ['senzaDanno:' + id]: 1 };
    const parti = testo.replace(/\s/g, '').replace(/−/g, '-').split(/(?=[+-])/);
    const v: Valori = {};
    const base = /^([+-]?\d+)(?:d(\d+))?([a-z-]*)$/i.exec(parti.shift()!);
    if (!base) return { ['danno non letto:' + id + ':' + testo]: 1 };
    if (base[2]) {
        v['dice:' + id] = Number(base[1]);
        v['faces:' + id] = Number(base[2]);
    }
    const fisso = !base[3] && parti.length ? /^([+-]\d+)(?!\d|d)(.*)$/.exec(parti[0]) : null;
    v['damage:' + id] = (base[2] ? 0 : Number(base[1])) + Number(fisso?.[1] ?? 0);
    v['tipo:' + id + ':' + (fisso?.[2] ?? base[3])] = 1;
    if (fisso) parti.shift();
    // Il minimo nasconde il termine sulla riga, ma un bonus può renderlo di nuovo visibile.
    if (precisioneNascosta) parti.unshift((precisioneNascosta > 0 ? '+' : '') + precisioneNascosta + 'precision');
    parti.forEach((p, i) => { v['componente:' + id + ':' + i + ':' + p] = 1; });
    return v;
}

function modificatori(azioni: Copione, livello: number, comune: TabellaComune, r: Risultato) {
    const fatte = azioni.filter(a => a.livello <= livello);
    const inizio = fatte.filter(a => a.a === 'aumenti iniziali').at(-1);
    if (!inizio) throw new Error('Nessuna scelta iniziale');
    const aumenti = [...inizio.stirpe, ...inizio.background, inizio.chiave, ...inizio.liberi,
        ...fatte.flatMap(a => a.a === 'aumenti' ? a.nomi : [])];
    const testo = comune.formulas.attributeBoost.formula;
    const soglia = testo.match(/\b4\b/) ? 4 : testo.match(/\b18\b/) ? (18 - 10) / 2 : undefined;
    if (soglia === undefined) r.manca('L' + livello + '/formula/attributeBoost');
    const mod = Object.fromEntries(CARATTERISTICHE.map(k => {
        const n = aumenti.filter(a => a === k).length - Number(!!inizio.difetti?.includes(k));
        return [k, soglia === undefined ? undefined : n <= soglia ? n : soglia + Math.floor((n - soglia) / 2)];
    })) as Record<AbilityName, number | undefined>;
    return { mod, chiave: inizio.chiave };
}

function bonusCompetenza(comune: TabellaComune, livello: number, grado: number): number | undefined {
    const testo = comune.proficiencyBonus.formula.toLowerCase();
    const numeri = testo.match(/\d+/g)?.map(Number) ?? [];
    if (!grado) return numeri.includes(0) ? 0 : undefined;
    if (!/level|livello/.test(testo)) return undefined;
    const bonus = numeri.filter(n => n > 0);
    if (bonus.length === 4) return livello + bonus[grado - 1];
    if (bonus.length === 1 && /rank|grado|tier/.test(testo)) return livello + bonus[0] * grado;
    return undefined;
}

function overlay(valori: Record<string, number> | undefined, livello: number) {
    return Object.entries(valori ?? {}).filter(([k]) => Number(k) <= livello).at(-1)?.[1] ?? 0;
}

/** L'abilità scelta fra quelle che la sottoclasse addestra, se ne fa scegliere una */
function abilitaDellaSottoclasse(sub: Sottoclasse, azioni: Copione): string | undefined {
    const ammessa = (valore?: string) => !!valore && !!sub.trainedSkills?.chooseOne?.some(x => x === valore);
    // Pistolero, Empirismo e Palatine Detective: la casella del Piano o il menu della finestra di classe
    const privilegio = azioni.find(a => a.a === 'privilegio' && ['pistoleroSkill', 'empiricism-skill', 'esoterica-skill'].includes(a.casella)
        && ammessa(a.valore));
    if (privilegio?.a === 'privilegio') return privilegio.valore;
    const scelta = azioni.find(a => a.a === 'scelta' && a.scelta.fonte === sub.name && ammessa(a.scelta.valore));
    return scelta?.a === 'scelta' ? scelta.scelta.valore : undefined;
}

function gradiAttesi(stato: Stato, sub: Sottoclasse, livello: number, delta: Delta[]) {
    const attesi = { ...stato.ranks };
    attesi.medium = Math.max(attesi.medium, overlay(sub.rankOverlay?.medium, livello));
    for (const k of COMPETENZE) {
        for (const d of delta) if (d.stat === 'proficiency:' + k) attesi[k] = Math.max(attesi[k], Number(d.value));
    }
    return attesi;
}

// Contratto di atteso.schema.ts (LIMITE_DEL_DELTA): nel perimetro del pilota
// l'unico slot senza rango esplicito è il decimo di Perfect Encore.
export function deltaDi(v: VoceTalento, stato: Pick<Stato, 'slots'>, r: Risultato): Delta[] {
    return v.delta.flatMap(d => {
        if (d.stat === 'spellSlots' && d.rank === undefined && v.slug === 'perfect-encore') return [{ ...d, rank: 10 }];
        if (d.stat === 'repertoire') {
            const perRango = /^([+-]\d+) per spell rank you can cast$/i.exec(d.value);
            if (perRango && stato.slots) return stato.slots.flatMap((n, i) => n > 0 ? [{ ...d, value: perRango[1], rank: i + 1 }] : []);
            if (Number(d.value) > 1) {
                // Il rango del delta è un minimo. Risolvi i nomi degli incantesimi aggiunti
                // nel catalogo, senza leggere il repertorio costruito dalla scheda.
                const fonti = v.added.filter(x => x.type === 'spell');
                const ranghi = fonti.map(x => getSpells().find(s => slug(s.name) === (x.slug ?? slug(x.name)))?.rank);
                if (ranghi.length === Number(d.value) && ranghi.every(n => n && n >= (d.rank ?? 1))) {
                    return ranghi.map(rank => ({ ...d, rank, value: '+1' }));
                }
                r.manca(v.slug + '/distribuzione repertorio');
                return [];
            }
        }
        if (d.stat === 'other' && v.slug === 'eclectic-skill' && /level/i.test(d.value + ' ' + d.note)) return [];
        return [d];
    });
}

/** Robustezza dà PF una sola volta. Togliendo una fonte il bonus si perde solo con l'ultima copia. */
function deltaTalenti(voci: VoceTalento[], stato: Stato, livello: number, r: Risultato, rimasti: CharacterFeat[] = []) {
    let robustezza = haTalento(rimasti, 'toughness');
    return voci.flatMap(v => {
        if (v.slug === 'toughness') {
            if (robustezza) return [];
            robustezza = true;
        }
        return deltaDi(v, stato, r).map(d => d.stat === 'maxHP' && d.value === '+level' ? { ...d, value: String(livello) } : d);
    });
}

export function verificaFormule(comune: TabellaComune, r: Risultato) {
    // Le formule includono prosa. Vincolare l'intera versione interpretata impedisce
    // che un termine sconosciuto o un operatore cambi senza revisione del parser.
    const testi = [comune.proficiencyBonus.formula, ...Object.values(comune.formulas).map(x => x.formula)];
    r.verifica('versione formule', 805581335, impronta(JSON.stringify(testi)));
}

export function abilitaFormula(formula: string, base: AbilityName) {
    const termini = CARATTERISTICHE.filter(k => new RegExp('\\b' + k + 'Mod\\b', 'i').test(formula));
    return termini.length === 1 ? termini[0] : base;
}

// Solo una concessione effettiva dà un blocco. L'elenco delle Dedizioni
// ammesse dal racket include anche chi non concede ancora incantesimi.
function dedicheMagiche(t: TabellaClasse, voci: VoceTalento[]) {
    return voci.filter(v => (t.choiceLists.eldritchDedications?.some(d => d.slug === v.slug)
        || t.subclasses.some(s => s.forcedFeats?.some(f => f.slug === v.slug)))
        && v.delta.some(d => d.stat === 'cantrips' || d.stat.startsWith('proficiency:spell')));
}

export function chiaveMagica(t: TabellaClasse, voci: VoceTalento[], scelta: AbilityName, letta: AbilityName | undefined,
    r: Risultato, voce: string, allaScelta: Partial<Record<AbilityName, number>> = {}) {
    const fonte = dedicheMagiche(t, voci)[0];
    const dedica = t.choiceLists.eldritchDedications?.find(d => d.slug === fonte?.slug);
    const imposta = fonte && t.subclasses.flatMap(s => s.forcedFeats ?? []).find(f => f.slug === fonte.slug);
    const chiaveImposta = imposta && magiaArchetipo(imposta.level, [{ talento: imposta.name, livello: imposta.level }])?.chiave;
    const opzioni = dedica?.ability ?? (chiaveImposta ? [chiaveImposta] : undefined) ?? (t.base.spellcasting ? [t.base.spellcasting.ability] : []);
    if (!opzioni.length) return;
    // Dark Archive Remastered p. 48. Contano gli attributi al momento della
    // qualificazione, anche se in seguito il personaggio aumenta l'altro.
    const valide = opzioni.length === 1 ? opzioni : opzioni.filter(a => (allaScelta[a] ?? 0) >= 2);
    const chiave = valide.length === 1 ? valide[0] : valide.find(a => a === scelta);
    if (chiave) r.verifica(voce, chiave, letta);
    else {
        r.verifica(voce, true, !!letta && valide.includes(letta));
        r.manca(voce + '/scelta');
    }
    return chiave;
}

export function verificaDistintivi(tutto: boolean, stato: { all: boolean; active: string[] }, previsti: number | undefined,
    incantesimi: { signature?: boolean }[], r: Risultato, voce: string) {
    r.verifica(voce + '/intero repertorio', tutto, stato.all);
    if (!tutto) r.verifica(voce, previsti, stato.active.length);
    else {
        r.verifica(voce + '/presente', true, incantesimi.length > 0);
        r.verifica(voce + '/righe', incantesimi.length, incantesimi.filter(x => x.signature).length);
    }
}

/** Con tutto il repertorio distintivo la carta deve contenerlo tutto. Senza, la nota della forma compatta sarebbe falsa. */
export function verificaRepertorioStampato(tutto: boolean, repertorio: { nome: string; rango: number }[], gradi: number[],
    righe: SpellPageLine[], r: Risultato, voce: string) {
    const { compatta, incantesimi } = repertorioStampato(righe);
    if (!tutto) {
        r.verifica(voce + '/nota tutto distintivo', false, compatta);
        return;
    }
    const testo = (x: RigaRepertorio) => x.rango + '° ' + x.nome + (x.distintivo ? ' ★' : '');
    const troppi = incantesimi.map(testo);
    const persi = repertorioDistintivo(repertorio, gradi, compatta).map(testo).filter(x => {
        const i = troppi.indexOf(x);
        if (i >= 0) troppi.splice(i, 1);
        return i < 0;
    });
    r.verifica(voce + '/persi', '', persi.join(', '));
    r.verifica(voce + '/di troppo', '', troppi.join(', '));
}

export function riservaAbilita(fisse: string[], divine: string[], posti: number, scelti: string[], r: Risultato) {
    const sovrapposte = divine.filter(x => fisse.includes(x));
    if (divine.length && sovrapposte.length === divine.length) {
        r.verifica('addestramento/sostituzione', posti + 1, new Set(scelti.map(slug).filter(x => !fisse.includes(x))).size);
    }
}

// Scelte salvate (ingressi), mai gradi calcolati. Nei copioni le competenze
// programmate sono vincoli esatti, anche quando il tiro e la stampa concordano.
export function gradiAbilita(c: Pick<Character, 'level' | 'manualSkillTraining' | 'intBonusSkills' | 'skillIncreases' | 'swashbucklerStylishTricks'>, azioni: Copione, fisse: string[], t: TabellaClasse, r: Risultato) {
    const lv = c.level;
    const base = [...fisse, ...c.manualSkillTraining ?? [], ...Object.entries(c.intBonusSkills ?? {})
        .flatMap(([k, lista]) => Number(k) <= lv ? lista : [])];
    const g: Valori = Object.fromEntries(base.map(x => [slug(x), 1]));
    for (const a of azioni) {
        if (a.livello > lv || (a.a !== 'abilità' && a.a !== 'abilità extra')) continue;
        const scelta = a.a === 'abilità' ? c.skillIncreases?.[a.livello] : c.swashbucklerStylishTricks?.[postoExtra(a.livello)];
        r.verifica('L' + lv + (a.a === 'abilità' ? '/aumento/' : '/aumento extra/') + a.livello, true, !!scelta && (!a.nome || slug(scelta) === slug(a.nome)));
        if (!scelta) continue;
        const k = slug(scelta);
        g[k] = a.grado ? grado(a.grado) : Math.min(t.levels[a.livello - 1].state.maxSkillRank, (g[k] ?? 0) + 1);
    }
    return g;
}

export function bonusEclettico(livello: number, grado: number, voci: VoceTalento[]) {
    return !grado && voci.some(v => v.slug === 'eclectic-skill' && v.level <= livello) ? livello : 0;
}

export function haTalento(feats: CharacterFeat[], nome: string) {
    return feats.some(f => (getFeatById(f.featId)?.id ?? f.featId) === nome);
}

// Player Core pp. 253, 299. La scelta è un ingresso, il grado della scheda no.
export function gradoEsterno(c: Character, k: string) {
    const scelta = c.feats.find(f => f.level <= c.level && haTalento([f], 'canny-acumen'));
    const percorso = k === 'perception' ? 'system.perception.rank' : 'system.saves.' + k + '.rank';
    if (scelta && [...Object.values(scelta.choiceMap ?? {}), ...scelta.choices ?? []].includes(percorso)) {
        return c.level < 17 ? 2 : 3;
    }
    if ((k === 'spellAttack' || k === 'spellDC') && c.spellcasting?.innateSpells?.length) return c.level < 12 ? 1 : 2;
    return 0;
}

// Pugno base dell'Umano senza equipaggiamento (Player Core pp. 277, 402).
export function verificaPugno(r: Risultato, voce: string, danno: string, attacchi: string, bonus: number, passo = 4, retaggio?: string) {
    const [primo, ...successivi] = attacchi.split('/').map(Number);
    r.verifica(voce + '/primo', bonus, primo);
    r.verifica(voce + '/penalità', 2, successivi.length);
    r.verifica(voce + '/dadi', '1d' + faccePugno(retaggio), danno.match(/^\d+d\d+/)?.[0]);
    r.verifica(voce + '/MAP', [-passo, -2 * passo].join(), successivi.map(x => x - primo).join());
}

export function verificaConcesso(r: Risultato, voce: string, nome: string, noti: string[], stampati: string[]) {
    r.verifica(voce + 'focus/concesso/' + nome, true, noti.includes(nome));
    r.verifica(voce + 'pagina4/concesso/' + nome, true, stampati.includes(nome));
}

export function conteggioPagina(r: Risultato, voce: string, limite: number, testo?: string) {
    r.verifica(voce, limite ? limite + '/' + limite : undefined, testo);
}

export function verificaConoscenza(g: Valori, letto: number, r: Risultato, voce: string, progressione?: { da: number; grado: number }) {
    if (progressione) r.verifica(voce, g.occultism >= progressione.da ? progressione.grado : g['bardic-lore'], letto);
    else if (g.occultism === grado('legendary')) {
        r.manca(voce + '/progressione');
        r.verifica(voce + '/aumento', true, letto > g['bardic-lore']);
    } else r.verifica(voce, g['bardic-lore'], letto);
}

// «Summon Plant or Fungus» è un solo nome. Altre formule, come «one per selected
// spell», richiedono un lettore diverso e rimangono nel conteggio delle lacune.
function listaLimitata(d: Delta) {
    if (d.stat !== 'spellSlots' || !d.restricted || d.rank) return;
    const taglio = d.restricted.indexOf(' or ');
    if (taglio < 0) return;
    const nomi = [d.restricted.slice(0, taglio), d.restricted.slice(taglio + 4)];
    if (nomi.every(n => getSpells().some(s => s.name === n))) return nomi.map(slug).sort();
}

function totale(base: number, delta: Delta[], stat: string, rango?: number) {
    return delta.filter(d => d.stat === stat && d.rank === rango).reduce((n, d) =>
        Math.min(d.cap ?? Infinity, n + Number(d.value)), base);
}

// Nella copia di confronto escludiamo le voci e i loro discendenti. Il comando
// di rimozione della scheda ripristinerebbe le voci con una fonte ancora presente.
function senzaVoci(c: Character, voci: CharacterFeat[]): Character {
    const escluse = new Set([...voci, ...collectGrantedFeats(c.feats, voci)]);
    return { ...c, feats: c.feats.filter(f => !escluse.has(f)) };
}

const nomeDi = (f: CharacterFeat) => getFeatById(f.featId)?.id ?? f.featId;

/**
 * La scheda ricalcolata senza la voce concessa `f` e i suoi discendenti. Il ricalcolo la ridà se anche chi la concede è concesso, o se
 * la concede accanto a una copia a mano (grantOwnership.ts, completeFeatGrants): solo allora i valori si ricontano sulle voci rimaste,
 * senza ripercorrere chi concede.
 */
function isola(c: Character, f: CharacterFeat): Character {
    const senza = senzaVoci(c, [f]);
    const ricalcolata = prepareCharacterUpdate(senza);
    const conta = (pg: Character) => pg.feats.filter(x => x.grantedBy === f.grantedBy && x.level === f.level && nomeDi(x) === nomeDi(f)).length;
    return conta(ricalcolata) === conta(senza) ? ricalcolata
        : updateSpellSlotsForLevel(recalculateCharacter(reconcileDedicationTracking(senza), { grantsResolved: true }));
}

/**
 * La voce che una fonte rimasta ridà al posto della copia a mano `f`, solo se la scheda dopo Rimuovi è per intero quella attesa: la scheda
 * di prima, dove `f` e i suoi discendenti passano al livello e nel posto che la fonte dà. Manca solo la figlia diretta ripetibile a cui
 * nessuno ha risposto, che resta della copia tolta (grantOwnership.ts, restoreSharedGrants). 'incerta' se altre copie sulla scheda
 * possono essere la madre o coprire una figlia: lì l'attesa dipenderebbe dalle regole dell'app.
 */
function ridataDallaFonte(prima: Character, dopo: Character, f: CharacterFeat): CharacterFeat | 'incerta' | undefined {
    if (f.grantedBy || f.source === 'bonus' || f.source === 'heritage') return undefined;
    // Ogni discendente con la sua madre, dal solo `grantedBy`: la mappa cresce mentre la si scorre, di grado in grado.
    const madri = new Map([[f, f]]);
    for (const m of madri.keys()) for (const x of prima.feats) {
        if (x.grantedBy && !madri.has(x) && nomeDi({ ...x, featId: x.grantedBy }) === nomeDi(m)) madri.set(x, m);
    }
    const resto = prima.feats.filter(x => !madri.has(x));
    const ripetibile = (x: CharacterFeat) => isRepeatableFeat(getFeatById(x.featId)!);
    const lasciata = (x: CharacterFeat) => x !== f && madri.get(x) === f && ripetibile(x) && !entryHasChoices(f) && !entryHasChoices(x);
    const incerta = [...madri].some(([x, m]) => x !== f && (lasciata(m) || prima.feats.some(y => y !== m && nomeDi(y) === nomeDi(m))
        || !ripetibile(x) && resto.some(y => nomeDi(y) === nomeDi(x))));
    for (const fonte of resto) {
        const regole = getFeatById(fonte.featId);
        const date = regole ? grantsOf(prima, resto, fonte, regole, parseGrantedItems(regole).filter(g => g.type === 'feat')) : [];
        for (const data of date.filter(x => nomeDi(x) === nomeDi(f))) {
            if (incerta) return 'incerta';
            // Un ripetibile non passa di mano: la fonte scrive la copia sua, senza le risposte di quella tolta.
            const attese = new Map([[f, ripetibile(f) ? data
                : { ...f, customSlot: undefined, choiceParentId: undefined, dedicationSlotConflict: undefined, ...data }]]);
            for (const [x, m] of madri) if (x !== f && !lasciata(x)) {
                const { planChoiceId, choiceParentId } = attese.get(m)!;
                attese.set(x, { ...x, level: data.level, slotType: data.slotType, grantedBy: nomeDi(m), choiceParentId: planChoiceId ?? choiceParentId });
            }
            const feats = prima.feats.flatMap(x => attese.get(x) ?? (madri.has(x) ? [] : x));
            if (!differenze(dopo, prepareCharacterUpdate({ ...prima, feats })).length) return dopo.feats.find(x => nomeDi(x) === nomeDi(f)
                && x.grantedBy === data.grantedBy && x.level === data.level && x.slotType === data.slotType);
        }
    }
    return undefined;
}

// Anche i talenti con un unico incantesimo, senza ChoiceSet, avviano la progressione.
function insegnaDaCustode(t: TabellaClasse, v: VoceTalento) {
    return v.choices.some(x => x.what.endsWith('warden spell'))
        || t.choiceLists.focusSpellFeats?.some(f => f.featId === v.id);
}

export function confrontaLivello(c: Character, azioni: Copione, t: TabellaClasse, atteso: Atteso, r: Risultato, inv: Inventario,
    libroDedizione?: readonly string[]) {
    const lv = c.level;
    // Il Guerriero non sceglie una sottoclasse: la sua tabella, già ridotta al personaggio (banco/classi.ts), ne ha una sola
    const sub = t.subclasses.find(s => azioni.some(a => a.a === 'specializzazione' && a.nome === s.name)) ?? (t.subclasses.length === 1 ? t.subclasses[0] : undefined);
    if (!sub) throw new Error(c.name + ' senza sottoclasse attesa');
    const { state: stato } = t.levels[lv - 1];
    const attivi = c.feats.filter(f => f.level <= lv);
    const prese = attivi.map(f => ({ slug: getFeatById(f.featId)?.id ?? f.featId, livello: f.level }));
    const benedizione = bonusAttacco(prese, lv);
    const voci = attivi.flatMap(f => voceDi(f, atteso) ?? []);
    const delta = deltaTalenti(voci, stato, lv, r);
    if (lv === 1) verificaFormule(atteso.comune, r);
    const l = readSheet(c);
    const p = buildPrintPage1(c, 'en');
    const prefisso = 'L' + lv + '/';
    const prova = (k: string, n: unknown, letto: unknown) => r.verifica(prefisso + k, n, letto);
    const previsto = gradiAttesi(stato, sub, lv, delta);
    if (stato.wardenRank && (sub.focusPointsAtFirstLevel || voci.some(v => insegnaDaCustode(t, v)))) {
        for (const k of ['spellAttack', 'spellDC'] as const) previsto[k] = Math.max(previsto[k], stato.wardenRank);
    }
    // Warpriest’s Armor (PC 115) segue la competenza concessa dalla classe nelle armature medie.
    if (voci.some(v => v.slug === 'warpriests-armor' || v.slug === 'invulnerable-rager')) previsto.heavy = Math.max(previsto.heavy, stato.ranks.medium);
    const letti = competenze(c, l);
    const completi = { ...previsto };
    // Conservare anche i genitori delle voci in tabella (es. Multitalented).
    // Senza il genitore si escluderebbe anche la Dedizione.
    const genitori = new Set(attivi.filter(f => voceDi(f, atteso)).map(f => f.grantedBy).filter(Boolean));
    const extra = attivi.filter(f => !voceDi(f, atteso) && !genitori.has(f.featId)
        && !genitori.has(getFeatById(f.featId)?.id) && !genitori.has(getFeatById(f.featId)?.rawId));
    const isolato = prepareCharacterUpdate(senzaVoci(c, extra));
    const letturaIsolata = readSheet(isolato);
    const senzaExtra = competenze(isolato, letturaIsolata);
    const diClasse = { ...senzaExtra };
    // La progressione degli innati è una seconda fonte anche per i talenti di classe.
    const sc = isolato.spellcasting;
    if (sc?.innateSpells?.length) {
        // I due trucchetti della metodologia Esoterica sono innati, ma li dà la classe insieme al grado.
        const daClasse = sc.innateSpells.filter(s => s.source?.startsWith('Esoterica ('));
        const base = getSpellBaseProficiency({ ...isolato, spellcasting: { ...sc, innateSpells: daClasse } });
        diClasse.spellAttack = diClasse.spellDC = grado(base);
    }
    for (const k of COMPETENZE) {
        prova('grado/' + k, previsto[k], diClasse[k]);
        completi[k] = Math.max(previsto[k], gradoEsterno(c, k));
        const esatto = ['fortitude', 'reflex', 'will', 'perception', 'spellAttack', 'spellDC'].includes(k);
        if (!esatto && letti[k] !== diClasse[k]) {
            r.manca(prefisso + 'talenti fuori tabella/grado/' + k);
            prova('scheda/grado/' + k, true, letti[k] >= previsto[k]);
        } else prova('scheda/grado/' + k, completi[k], letti[k]);
    }
    const divinita = c.deityId && getDeityById(c.deityId);
    if (sub.rankOverlay?.deityFavoredWeapon) {
        const armi = divinita ? divinita.favoredWeapons : [];
        prova('arma preferita', true, armi.length > 0);
        for (const arma of armi) {
            const attesoArma = overlay(sub.rankOverlay.deityFavoredWeapon, lv);
            if (t.class.slug === 'ranger') {
                // WoI, Vindicator. L'addestramento è del vantaggio, i gradi
                // superiori della categoria. Un'arma avanzata segue le marziali.
                const voce = getWeapons().find(w => w.name === arma.name)
                    ?? (arma.id === 'fist' ? { name: 'Fist', category: 'unarmed', traits: [] } : undefined);
                prova('vantaggio/' + arma.id, voce?.category === 'advanced' ? attesoArma : 1,
                    voce && vindicatorFavoredWeaponRank(c, voce));
                prova('grado/' + arma.id, attesoArma, voce && getWeaponProficiencyIndexForWeapon(c, voce));
            } else prova('grado/' + arma.id, attesoArma, (t.class.slug === 'cleric' ? clericFavoredWeaponRank : avengerFavoredWeaponRank)(
                c, { name: arma.id, category: '', traits: [] }));
        }
    }
    const { mod, chiave } = modificatori(azioni, lv, atteso.comune, r);
    const formule = atteso.comune.formulas;
    const prof = (g: number) => bonusCompetenza(atteso.comune, lv, g);
    const derivato = (k: keyof typeof formule, a: AbilityName, g: number, letto: number | undefined, voce: string = k, extra = 0) => {
        const formula = formule[k].formula;
        const dc = ['classDC', 'spellDC', 'armorClass'].includes(k);
        const base = dc ? Number(formula.match(/\b\d+\b/)?.[0]) : 0;
        const bonus = prof(g);
        if (['fortitude', 'reflex', 'will', 'perception'].includes(k)) a = abilitaFormula(formula, a);
        const attributo = mod[a];
        if (attributo === undefined || bonus === undefined || !Number.isFinite(base) || !formula.includes('+')) {
            r.manca(prefisso + 'formula/' + voce);
        } else prova(voce, base + attributo + bonus + extra, letto);
    };
    for (const k of CARATTERISTICHE) {
        if (mod[k] !== undefined) prova('mod/' + k, mod[k], l.mods[k]);
        prova('stampa/' + k, l.mods[k], p.abilities.find(a => a.key === k)?.modifier);
    }
    // L'origine dei PG vari, con i PF che danno la taglia scelta e i talenti di stirpe
    const dOrigine = attesiDi(c, azioni, chiave === 'dex');
    if (dOrigine) confrontaVoci(comeLetto(dOrigine, previsto), leggiOrigine(c, dOrigine), (voce, a, letto) => prova('origine/' + voce, a, letto));
    const nomeOrigine = (tipo: 'stirpe' | 'retaggio') => azioni.flatMap(a => a.a === tipo ? [a.nome] : [])[0];
    const pfStirpe = dOrigine?.pf ?? pfDiOrigine(nomeOrigine('retaggio'), getAncestryById(c.ancestryId)?.hitPoints);
    if (pfStirpe !== undefined && mod.con !== undefined && /con/i.test(formule.maxHP.formula)) {
        prova('PF', totale(pfStirpe + stato.classHP + lv * mod.con, delta, 'maxHP'), l.hp);
    } else r.manca(prefisso + 'formula/maxHP');
    prova('stampa/PF', l.hp, p.hitPoints.max);
    derivato('armorClass', 'dex', previsto.unarmored, l.ac);
    prova('stampa/CA', l.ac, p.ac.total);
    derivato('classDC', sub.classDCAbility ?? chiave, previsto.classDC, l.classDC);
    prova('stampa/CD', l.classDC, p.classDCs[0]?.value);
    const upgrades = getSaveDegreeAdjustments(c);
    for (const k of ['fortitude', 'reflex', 'will', 'perception'] as const) {
        const attributo = k === 'fortitude' ? 'con' : k === 'reflex' ? 'dex' : 'wis';
        const extra = k === 'reflex' && nomeOrigine('retaggio') === 'Ponygait Centaur' ? 1
            : k === 'perception' && voci.some(v => v.slug === 'superior-sight') ? 2 : 0;
        derivato(k, attributo, completi[k], l[k], k, extra);
        const stampa = k === 'perception' ? p.perception : p.saves.find(s => s.key === k);
        prova('stampa/' + k, l[k], stampa?.total);
        prova('competenza/' + k, prof(completi[k]), stampa?.proficiency);
        if (k === 'perception') continue;
        for (const effetto of ['successToCritical', 'criticalFailureToFailure', 'halfDamageOnFailure'] as const) {
            const id = `${k}:${effetto}` as const;
            prova(id, stato.saveUpgrades.includes(id), upgrades[k][effetto === 'successToCritical' ? 'successToCriticalSuccess' : effetto]);
        }
    }
    if (lv === 1) {
        const posti = getSkillTrainingSlots(c);
        const libere = sub.trainedSkills?.additionalBeforeInt ?? t.base.trainedSkills.additionalBeforeInt;
        prova('addestramento/libere', libere, posti.classSkillSlots);
        if (mod.int !== undefined) prova('addestramento/Int', mod.int, posti.intMod);
    }
    const fisse: string[] = [...(sub.trainedSkills?.replaceBase ? [] : t.base.trainedSkills.fixed), ...sub.trainedSkills?.fixed ?? []];
    for (const a of azioni) {
        if (a.a === 'aumenti iniziali' && a.abilitaBackground) fisse.push(a.abilitaBackground);
        if (a.a === 'privilegio' && a.casella === 'class-skill' && a.valore) {
            prova('addestramento/classe', true, t.base.trainedSkills.chooseOne?.includes(a.valore as typeof ABILITA[number]));
            fisse.push(a.valore);
        }
        if (a.a === 'divinità' && /divine skill/i.test(t.base.trainedSkills.plus ?? '')) {
            // Per una divinità fuori dalle venti del Player Core leggiamo direttamente la voce Foundry.
            const elenco = t.choiceLists.deities?.find(d => d.name === a.nome)?.divineSkill
                ?? grezzo('deities', slug(a.nome))?.system.skill;
            const divine = Array.isArray(elenco) ? elenco.filter((s): s is string => typeof s === 'string') : [];
            const scelta = azioni.find(x => x.a === 'privilegio' && x.casella === 'deity-skill');
            const abilita = scelta?.a === 'privilegio' ? scelta.valore : divine?.[0];
            if (abilita && divine?.includes(abilita as typeof ABILITA[number])) fisse.push(abilita);
            else r.manca(prefisso + 'addestramento/abilità divina');
        }
    }
    const origine = origineDi(azioni, c);
    if (origine) fisse.push(...abilitaOrigine(origine), ...origine.abilita);
    if (sub.trainedSkills?.chooseOne) {
        const scelta = abilitaDellaSottoclasse(sub, azioni);
        if (scelta) fisse.push(scelta);
        else r.manca(prefisso + 'addestramento/scelta');
    }
    if (sub.trainedSkills?.deityDivineSkill) {
        const divine = daScelta(inv, azioni, sub.slug).slice(0, 1);
        prova('addestramento/divinità', true, divine.some(x => grado(p.skills.find(s => s.key === x)?.rank) > 0));
        if (lv === 1) {
            const posti = sub.trainedSkills.additionalBeforeInt ?? t.base.trainedSkills.additionalBeforeInt;
            riservaAbilita(fisse, divine, posti + (mod.int ?? 0), c.manualSkillTraining ?? [], r);
        }
        if (divine.length === 1) fisse.push(divine[0]);
        else r.manca(prefisso + 'addestramento/abilità divina');
    }
    for (const f of c.feats) {
        const v = voceDi(f, atteso);
        if (!v?.trainedSkills.length) continue;
        const prima = Object.fromEntries([...fisse, ...c.manualSkillTraining ?? []].map(x => ['training:' + slug(x), 1]));
        const { concessi, sostituzioni } = addestramenti(f, v, azioni, inv, prima);
        fisse.push(...concessi.map(a => a.nome).filter(Boolean), ...sostituzioni);
    }
    const attesi = gradiAbilita(c, azioni, fisse, t, r);
    if (voci.some(v => v.slug === 'greenwatch-initiate')) attesi.survival = Math.max(2, attesi.survival ?? 0);
    for (const nome of new Set(fisse.filter(x => x.endsWith('-lore')))) {
        const g = grado(p.skills.find(s => slug(s.name) === nome)?.rank);
        if (nome === 'bardic-lore') {
            const testo = JSON.stringify(voci.find(v => v.slug === nome));
            const regola = /legendary/i.test(testo) && /expert/i.test(testo) ? { da: grado('legendary'), grado: grado('expert') } : undefined;
            verificaConoscenza(attesi, g, r, prefisso + nome, regola);
        } else prova('addestramento/' + nome, attesi[nome], g);
    }
    for (const k of ABILITA) {
        const s = p.skills.find(x => x.key === k);
        const g = grado(s?.rank);
        const previsto = attesi[k] ?? 0;
        prova('stampa/' + k, l.skills[k], s?.total);
        prova('limite/' + k, true, g >= 0 && g <= stato.maxSkillRank);
        const esterno = letturaIsolata.skills[k] !== l.skills[k];
        const isolata = isolato.skills.find(x => slug(x.name) === k);
        prova('grado/abilità/' + k, previsto, esterno ? grado(isolata?.proficiency) : g);
        if (esterno) {
            // Le scelte di talento del medesimo livello vengono DOPO l'aumento.
            // Verificato il grado esatto sull'aumento e sulla scheda isolata,
            // sulla scheda completa resta un minimo finché manca il delta esterno.
            prova('scheda/abilità/' + k, true, g >= previsto);
            r.manca(prefisso + 'talenti fuori tabella/abilità/' + k);
        }
        derivato('skill', skills.find(x => x.id === k)!.ability, previsto, (esterno ? letturaIsolata : l).skills[k],
            'abilità/' + k, bonusEclettico(lv, previsto, voci) + ricordi(nomeOrigine('stirpe'), previsto)
            - (nomeOrigine('stirpe') === 'Android' && ['diplomacy', 'performance'].includes(k) ? 1 : 0));
    }
    const ctx = statContext(c);
    const baseDC = Number(formule.statisticDC.formula.match(/\b\d+\b/)?.[0]);
    for (const k of DEFENSE_DC_KEYS) {
        if (Number.isFinite(baseDC)) prova('CD/' + k, baseDC + (k === 'deception' || k === 'athletics' ? l.skills[k] : l[k]), defenseDCValue(c, k, ctx));
        else r.manca(prefisso + 'formula/statisticDC/' + k);
    }
    const raggiunti = getReachedClassFeatures(c);
    for (const livello of t.levels) for (const f of livello.gains.features) {
        const attivo = livello.level <= lv && !sub.suppresses?.includes(f.slug);
        prova('privilegio/' + f.slug, attivo, raggiunti.some(x => x.id === f.id || x.slug === f.slug));
    }
    if (stato.sneakAttack) prova('furtivo', stato.sneakAttack, `${l.precisionDice}d${getSneakAttackFaces(c)}`);
    // Unyielding Force: la base 1 diventa 6, la metà del livello resta (Player Core 2, Guardiano)
    if (stato.guardianArmor) prova('armatura del Guardiano',
        stato.guardianArmor.physical + (voci.some(v => v.slug === 'unyielding-force') ? 5 : 0), getGuardianArmorResistance(c));
    if (stato.preciseStrike) {
        prova('colpo preciso', stato.preciseStrike.strike, l.precisionFlat);
        prova('colpo preciso/finale', stato.preciseStrike.finisher, `${l.precisionDice}d6`);
    }
    if (stato.stylishCombatant) {
        const conPanache = (acceso: boolean) => recalculateCharacter(setSituationToggle(c, 'self:effect:panache', acceso)).speed.land;
        prova('Panache/Velocità', stato.stylishCombatant.withPanache - stato.stylishCombatant.withoutPanache, conPanache(true) - conPanache(false));
    }
    if (stato.firearmsAndCrossbows) {
        for (const gruppo of ['firearm', 'crossbow']) for (const k of ['simple', 'martial', 'advanced'] as const) {
            const arma = armaDi(gruppo, k);
            if (!arma) continue;
            prova(`grado/${gruppo}/${k}`, stato.firearmsAndCrossbows[k], getWeaponProficiencyIndexForWeapon(c, arma));
            prova(`critico/${gruppo}/${k}`, stato.firearmsAndCrossbows.criticalSpecialization,
                hasGrantedCriticalSpecialization(c, { ...arma, proficiencyRank: getWeaponProficiencyIndexForWeapon(c, arma) } as never));
        }
    }
    if (stato.slingersPrecision) {
        const precisione = (group: string, traits: string[] = []) => getSlingerPrecision(c, { group, traits });
        prova('precisione del Tiratore/arma da fuoco', stato.slingersPrecision.firearm, precisione('firearm')?.dice);
        prova('precisione del Tiratore/balestra', stato.slingersPrecision.crossbow, precisione('crossbow')?.flat);
        prova('precisione del Tiratore/a ripetizione', stato.slingersPrecision.repeating, precisione('crossbow', ['repeating'])?.flat ?? 0);
    }
    if (stato.oneShotOneKill) prova('One Shot, One Kill', stato.oneShotOneKill, getOneShotOneKillDice(lv));
    if (stato.strategicStrike) prova('Strategic Strike', stato.strategicStrike.withIntelligence, getStrategicStrikeDice(c) + 'd6');
    if (stato.investigation) {
        const facoltativi = listOptionalRollModifiers(c);
        const bonus = (fonte: string) => facoltativi.find(x => x.source === fonte)?.bonus ?? 0;
        prova('indagine/pista', stato.investigation.bonus, getPursueALeadBonus(c));
        prova('indagine/Recall Knowledge senza addestramento', stato.investigation.untrainedRecall, bonus('Keen Recollection'));
    }
    for (const g of ['expert', 'master', 'legendary'] as const) {
        prova('specializzazione/' + g, stato.weaponSpecialization?.[g] ?? 0, getWeaponSpecializationDamage(c, grado(g) * 2));
    }
    const colpi = getStrikeRows(c, { language: 'en' });
    for (const colpo of colpi) for (const k of ['attacco/', 'danno/', 'stampa/attacco/', 'stampa/danno/']) r.richiedi(prefisso + k + colpo.key);
    prova('colpi/presenti', true, colpi.length > 0);
    prova('stampa/colpi', colpi.length, p.strikes.melee.length + p.strikes.ranged.length);
    // Un corpo d'animale non ha pugni (Awakened Animal): le stesse voci provano che la scheda non ne mostra
    if (dOrigine && !dOrigine.pugno) for (const k of ['primo', 'penalità', 'dadi', 'MAP'])
        prova('pugno/' + k, undefined, colpi.find(x => x.id === 'fist')?.damage);
    for (const colpo of colpi) {
        if (colpo.id === 'fist') {
            verificaPugno(r, prefisso + 'pugno', colpo.damage, colpo.attackWithMAP, colpo.attackBonus, passoMAP(true, prese, lv), nomeOrigine('retaggio'));
        }
        const stampato = p.strikes[colpo.kind].find(x => x.key === colpo.key);
        prova('stampa/attacco/' + colpo.key, colpo.attackWithMAP, stampato?.attackWithMAP);
        prova('stampa/danno/' + colpo.key, colpo.damage, stampato?.damage);
        const distanza = colpo.kind === 'ranged';
        const a = distanza || (colpo.traits.includes('Finesse') && (mod.dex ?? 0) > (mod.str ?? 0)) ? 'dex' : 'str';
        // Il copione non equipaggia oggetti. Le righe di serie sono gli attacchi senz'armi.
        const gradoColpo = colpo.id === 'fist' ? gradoPugno(azioni, lv, previsto.unarmed) : previsto.unarmed;
        derivato(distanza ? 'rangedAttack' : 'meleeAttack', a, gradoColpo, colpo.attackBonus, 'attacco/' + colpo.key, benedizione);
        const danno = (distanza ? formule.rangedDamage : formule.meleeDamage).formula;
        const spec = stato.weaponSpecialization?.[gradi[gradoColpo] as keyof NonNullable<Stato['weaponSpecialization']>] ?? 0;
        const destrezza = colpo.traits.includes('Finesse') && sub.effects?.some(s => /dex.*damage|damage.*dex/i.test(s));
        const forza = !distanza && /str/i.test(danno) ? mod[destrezza ? 'dex' : 'str'] : 0;
        const fisso = /^(?:\d+d\d+)([+-]\d+)?/.exec(colpo.damage.replace(/\s/g, ''));
        if (forza !== undefined && fisso) prova('danno/' + colpo.key, forza + spec, Number(fisso[1] ?? 0));
        else r.manca(prefisso + 'danno/' + colpo.key);
    }
    const magia = getSpellPrintData(c);
    const pagina = buildPrintPage4(c, 'en');
    prova('stampa/magia', magia.hasContent, pagina !== null);
    const righe = righeMagie(pagina);
    const principale = magia.entries.find(e => e.id === 'class');
    const libroMago = stato.spellbook ? getBookSpellEntries(c) : [];
    let contoPrincipale: string | undefined;
    const dediche = dedicheMagiche(t, voci);
    const posti = azioni.flatMap(a => a.a === 'talento' ? [{ talento: a.nome, livello: a.livello }] : []);
    const abilita = azioni.find(a => a.a === 'scelta' && a.scelta.flag === 'skill' && sub.forcedFeats?.some(f => f.name === a.scelta.fonte));
    const progressione = magiaArchetipo(lv, posti, abilita?.a === 'scelta' ? abilita.scelta.valore ?? undefined : undefined);
    if (progressione) {
        prova('archetipo/tradizione', progressione.tradizione, c.spellcasting?.tradition);
        prova('archetipo/firme', progressione.firme, c.spellcasting?.signatureSpells?.length ?? 0);
        const noti = (c.spellcasting?.knownSpells ?? []).map(getSpellByStoredId);
        // Chi prepara ha un libro al posto del repertorio: i suoi trucchetti li giudica «pagina4/libro»
        if (!progressione.preparata) prova('archetipo/trucchetto con attacco', true, noti.some(s => s?.rank === 0 && s.traits.includes('attack')));
        progressione.slot.forEach((n, i) => {
            prova('archetipo/slot/' + (i + 1), n, l.spellSlots?.slots[i + 1] ?? 0);
            // Chi prepara tiene sulla scheda un incantesimo per slot, chi è spontaneo uno per rango.
            prova('archetipo/noti/' + (i + 1), progressione.preparata ? n : Number(n > 0), noti.filter(s => s?.rank === i + 1).length);
        });
    }
    // La tabella impone il limite anche se manca tutta la voce in stampa.
    const notiDellaDedizione = (v: VoceTalento) => v.choices.find(x =>
        ['dirge cantrips', 'spellbook cantrips', 'cantrips the familiar knows'].includes(x.what))?.count;
    const libri = dediche.filter(notiDellaDedizione);
    if (libri.length) r.richiedi(prefisso + 'pagina4/libro/conosciuti', libri.length);
    if (stato.spellbook) r.richiedi(prefisso + 'pagina4/libro/class/conosciuti');
    const haMagia = !!t.base.spellcasting || dediche.length > 0;
    prova('magia/principale', haMagia, !!principale);
    const nomeDedica = (e: typeof magia.entries[number]) => e.archetype
        ? slug(e.archetype.replace(/ Archetype$/, '')) + '-dedication' : undefined;
    // Più dedizioni possono scambiarsi il blocco principale. Ogni fonte deve
    // comparire una volta e conservare la propria chiave, qualunque sia l'ordine.
    for (const v of dediche) {
        prova('magia/fonte/' + v.slug, 1, magia.entries.filter(e => nomeDedica(e) === v.slug).length);
    }
    if (haMagia) for (const k of ['spellAttack', 'spellDC', 'magia/chiave scheda']) r.richiedi(prefisso + k);
    for (const e of magia.entries) {
        for (const k of ['stampa/attacco/', 'stampa/CD/', 'stampa/chiave/', 'stampa/grado/', 'pagina4/trucchetti/']) {
            r.richiedi(prefisso + k + e.id);
        }
        // Una riga e una sola per ogni voce. Le voci d'archetipo si distinguono per nome, le altre per tipo:
        // il foglio non scrive il nome dell'archetipo sulla voce di classe, nemmeno quando viene da una Dedizione.
        const sua = (x: typeof righe[number]) => x.kind === 'entry' && x.entryKind === e.kind
            && (e.kind !== 'archetype' || x.archetype === e.archetype);
        r.richiedi(prefisso + 'pagina4/voce/' + e.id);
        prova('pagina4/voce/' + e.id, 1, righe.filter(sua).length);
        const indice = righe.findIndex(sua);
        const stampata = righe[indice];
        const fine = righe.findIndex((x, i) => i > indice && x.kind === 'entry');
        const sezione = indice < 0 ? [] : righe.slice(indice + 1, fine < 0 ? undefined : fine);
        const intestazioni = sezione.flatMap(x => x.kind === 'heading' && x.id === 'cantrips' ? [x.count] : []);
        const { spells, limit } = e.cantrips;
        const v = dediche.find(x => x.slug === nomeDedica(e));
        const postiLibro = v && notiDellaDedizione(v);
        const espansione = e === principale && postiLibro
            ? voci.find(x => x.slug === 'cantrip-expansion') : undefined;
        const limiteDedica = totale(0, [...(v?.delta ?? []), ...(espansione?.delta ?? [])], 'cantrips');
        const conto = limit ? spells.length + '/' + limit : spells.length ? String(spells.length) : undefined;
        const mago = e === principale && !!stato.spellbook;
        if (mago || postiLibro) {
            const fonte = e === principale ? c.spellcasting : getArchetypeEntries(c.spellcasting).find(x => x.archetypeSlug === e.id);
            const ids = mago ? libroMago.map(x => x.spellId) : fonte?.knownSpells ?? [];
            const salvati = new Set(ids.flatMap(id => {
                const s = getSpellByStoredId(id);
                return s?.rank === 0 ? [s.name] : [];
            }));
            // Le scelte sono registrate prima della scrittura. Controllare anche
            // il salvataggio, indipendentemente da ciò che arriva in stampa.
            const copione = !mago && e === principale ? libroDedizione : undefined;
            const scelti = mago ? salvati : new Set(copione);
            const k = mago ? 'pagina4/libro/class/' : 'pagina4/libro/';
            const elenco = (nomi: Iterable<string>) => [...nomi].sort().join('|');
            if (!mago) {
                if (copione) prova(k + 'scelte', postiLibro, scelti.size);
                prova(k + 'salvati/' + e.id, elenco(scelti), elenco(salvati));
            }
            // Il copione non cambia le preparazioni iniziali delle Dedizioni.
            // Il Necromante lascia i posti vuoti. Il Mago prepara dal proprio libro.
            const pronti = mago ? spells.map(x => x.spell.name)
                : libroDellaDedizione(e.archetype)?.automatici ? [...scelti].slice(0, limiteDedica) : [];
            const gruppi: string[][] = [];
            for (const riga of sezione) {
                if (riga.kind === 'heading' && riga.id === 'cantrips') gruppi.push([]);
                else if (riga.kind === 'rank' || riga.kind === 'heading') break;
                else if (riga.kind === 'spell' && !riga.empty) gruppi.at(-1)?.push(riga.name);
            }
            prova(k + 'intestazioni', 2, intestazioni.length);
            prova(k + 'conosciuti', en['stats.knownSpells'] + ' ' + scelti.size + (mago ? '' : '/' + postiLibro), intestazioni[0]);
            prova(k + 'nomi', elenco(scelti), gruppi[0] && elenco(gruppi[0]));
            if (!mago) prova(k + 'preparati', pronti.length, spells.length);
            prova(k + 'pronti', elenco(pronti), gruppi[1] && elenco(gruppi[1]));
            const pref = en['spells.preparedCantrips'] + ' ';
            prova('pagina4/trucchetti/' + e.id, pref + pronti.length + '/' + (mago ? limit : limiteDedica), intestazioni[1]);
            if (e === principale) contoPrincipale = intestazioni[1]?.slice(pref.length);
        } else {
            prova('pagina4/trucchetti/' + e.id, conto, intestazioni[0]);
            if (e === principale) contoPrincipale = intestazioni[0];
        }
        for (const b of e.ranks) {
            const linea = sezione.find(x => x.kind === 'rank' && x.rank === b.rank);
            const k = 'pagina4/conteggio/' + e.id + '/' + b.rank;
            r.richiedi(prefisso + k);
            prova(k, b.knownLimit ? (b.knownCount ?? b.spells.length) + '/' + b.knownLimit : undefined,
                linea?.kind === 'rank' ? linea.known : undefined);
        }
        if (v || (e === principale && t.base.spellcasting)) {
            const quando = v ? attivi.find(f => voceDi(f, atteso) === v)!.level : 1;
            const iniziali = modificatori(azioni, quando, atteso.comune, r);
            const a = chiaveMagica(t, v ? [v] : [], chiave, e.keyAbility, r, prefisso + 'magia/chiave/' + e.id, iniziali.mod);
            if (v) prova('magia/trucchetti/' + e.id, limiteDedica, limit);
            for (const k of ['magia/chiave/', 'magia/attacco/', 'magia/CD/']) r.richiedi(prefisso + k + e.id);
            if (a) {
                derivato('spellAttack', a, completi.spellAttack, e.stats.spellAttack, 'magia/attacco/' + e.id, benedizione);
                derivato('spellDC', a, completi.spellDC, e.stats.spellDC, 'magia/CD/' + e.id);
                if (e === principale) {
                    prova('magia/chiave scheda', a, l.spell?.ability);
                    derivato('spellAttack', a, completi.spellAttack, l.spell?.attack, 'spellAttack', benedizione);
                    derivato('spellDC', a, completi.spellDC, l.spell?.dc);
                }
            }
        } else r.manca(prefisso + 'magia/fonte/' + e.id);
        prova('stampa/attacco/' + e.id, e.stats.spellAttack, stampata?.kind === 'entry' ? stampata.attack : undefined);
        prova('stampa/CD/' + e.id, e.stats.spellDC, stampata?.kind === 'entry' ? stampata.dc : undefined);
        prova('stampa/chiave/' + e.id, e.keyAbility, stampata?.kind === 'entry' ? stampata.keyAbility : undefined);
        prova('stampa/grado/' + e.id, e.proficiency, stampata?.kind === 'entry' ? stampata.proficiency : undefined);
    }
    const gruppi = [...magia.focus.groups.filter(g => g.spells.length), ...(magia.innate.rows.length ? [...magia.innate.strips, ...magia.innate.ownStrips] : [])];
    const stats = gruppi.map(g => ({ ...g.stats, proficiency: 'mythic' in g && g.mythic ? 'mythic' : g.stats.proficiency }));
    if (magia.innate.rows.length && magia.innate.headerStats) stats.push(magia.innate.headerStats);
    const statistiche = righe.filter(x => x.kind === 'stats');
    prova('pagina4/statistiche', stats.length, statistiche.length);
    for (const i of stats.keys()) for (const k of ['attacco', 'CD', 'chiave', 'grado']) r.richiedi(prefisso + 'pagina4/' + k + '/' + i);
    stats.forEach((g, i) => {
        prova('pagina4/attacco/' + i, g.spellAttack, statistiche[i]?.attack);
        prova('pagina4/CD/' + i, g.spellDC, statistiche[i]?.dc);
        prova('pagina4/chiave/' + i, g.keyAbility, statistiche[i]?.keyAbility);
        prova('pagina4/grado/' + i, g.proficiency, statistiche[i]?.proficiency);
    });
    const aggiunti = [
        ...sub.grants.filter(g => g.type === 'focusSpell' && (!g.when || (sub.tradition && voci.some(v => v.slug === g.when))) && g.level <= lv),
        ...sub.advancedSpell && voci.some(v => v.slug === 'advanced-school-spell') ? [sub.advancedSpell] : [],
        ...voci.flatMap(v => v.added.filter(g => g.type === 'focusSpell' || g.type === 'compositionCantrip')),
    ];
    const noti = [...magia.focus.cantrips, ...magia.focus.spells].map(x => slug(x.name));
    const insegnati = [...t.choiceLists.focusSpellFeats ?? [], ...t.choiceLists.compositionCantripFeats ?? []]
        .filter(x => voci.some(v => v.slug === x.feat)).map(x => x.spell);
    const scelteCustode = attivi.flatMap(f => {
        const voce = voceDi(f, atteso);
        const opzioni = voce?.choices.find(x => x.what.endsWith('warden spell'))?.options;
        if (!opzioni) return [];
        const scelta = slug(f.choiceMap?.wardenSpell ?? f.choices?.[0] ?? '');
        prova('custode/' + voce!.slug, true, opzioni.includes(scelta));
        return scelta ? [scelta] : [];
    });
    const concessi = new Set([...aggiunti.map(g => g.slug ?? slug(g.name)), ...insegnati, ...scelteCustode]);
    for (const nome of concessi) {
        r.richiedi(prefisso + 'focus/concesso/' + nome);
        r.richiedi(prefisso + 'pagina4/concesso/' + nome);
    }
    for (const nome of concessi) {
        verificaConcesso(r, prefisso, nome, noti, righe.flatMap(x => x.kind === 'spell' ? [slug(x.name)] : []));
    }
    if (stato.wardenRank && concessi.size) {
        prova('custode/grado', gradi[stato.wardenRank], c.spellcasting?.proficiency);
    }
    if (stato.spellbook) {
        const unificata = sub.curriculum?.length === 0;
        const attesi = stato.spellbook;
        prova('libro/trucchetti', attesi.cantrips + (unificata ? 0 : attesi.curriculumCantrips), libroMago.filter(x => !x.rank).length);
        prova('libro/incantesimi', attesi.spells + (unificata ? 1 : attesi.curriculumSpells), libroMago.filter(x => x.rank > 0).length);
        prova('vincolo/usi', (unificata ? stato.drainRanks! : 1) + Number(haTalento(attivi, 'superior-bond')), getDrainBondedItemUses(c));
    }
    if (stato.focusPoints !== undefined) {
        // La dotazione della musa al primo livello comprende già il talento che concede.
        const focus = stato.wardenRank ? Math.min(3, concessi.size)
            : Math.max(sub.focusPointsAtFirstLevel ?? 0, totale(stato.focusPoints, delta, 'focusPoints'));
        prova('focus', focus, l.focus ?? 0);
        prova('stampa/focus', focus, magia.focus.pool?.max ?? 0);
        const intestazione = righe.find(x => x.kind === 'heading' && x.id === 'focus');
        prova('pagina4/focus', focus, intestazione?.kind === 'heading' ? intestazione.points?.max ?? 0 : 0);
        for (const s of t.base.focus?.classSpells ?? []) {
            const lista = s.kind === 'composition cantrip' ? magia.focus.cantrips : magia.focus.spells;
            prova('focus/' + s.slug, s.level <= lv, lista.some(x => x.id === s.id || slug(x.name) === s.slug));
        }
    }
    if (stato.divineFont) {
        const fonte = c.spellcasting?.restrictedSlots?.find(s => s.source === 'divine-font');
        prova('fonte/slot', stato.divineFont.slots, fonte?.max);
        prova('fonte/rango', stato.divineFont.rank, fonte?.rank);
    }
    if (stato.slots) {
        // PC2, Bloodline Paragon. Il rango 10 non entra nel calcolo di altri slot.
        // La concessione resta separata dai posti ordinari anche se l'incantesimo non è noto.
        for (const v of voci) for (const d of v.delta) {
            const ammessi = listaLimitata(d);
            if (!ammessi) continue;
            const fonte = v.slug;
            const limitati = c.spellcasting?.restrictedSlots?.filter(s => s.source === t.class.slug + '-' + fonte) ?? [];
            prova(fonte + '/voci', 1, limitati.length);
            prova(fonte + '/slot', Number(d.value), limitati[0]?.max);
            prova(fonte + '/rango', d.rank ?? stato.slots.slice(0, 9).filter(n => n > 0).length, limitati[0]?.rank);
            prova(fonte + '/ammessi', ammessi.join(), limitati[0]?.allowed?.slice().sort().join());
        }
        const e = magia.entries.find(x => x.kind === 'class');
        if (stato.spellbook) {
            const ramo = sub.branches?.find(x => x.id === c.wizardRootedBranch);
            if (sub.branches?.length) prova('libro/ramo', true, !!ramo);
            const libro = libroMago.map(x => ({
                ...x, nome: slug(getSpellByStoredId(x.spellId)?.name ?? ''),
            }));
            const preparati = e?.cantrips.spells.map(x => slug(x.spell.name)) ?? [];
            const perRango = verificaLibro(sub.curriculum ?? [], ramo?.curriculum ?? [], lv, libro, preparati);
            for (const [k, valido] of Object.entries(perRango)) prova('libro/' + k, true, valido);
        }
        prova('rango/auto', stato.cantripRank, getAutoHeightenRank(lv));
        if (/2|half/i.test(formule.halfLevelRank.formula)) prova('formula/rango', Math.ceil(lv / 2), getAutoHeightenRank(lv));
        else r.manca(prefisso + 'formula/halfLevelRank');
        const curriculum = !!sub.curriculum?.length;
        // Il delta complessivo include anche le voci d'archetipo. Qui si legge la sola voce di classe.
        const diClasse = stato.spellbook ? voci.filter(v => !v.slug.endsWith('-dedication')).flatMap(v => v.delta) : delta;
        const extra = doniStregone(c).extra;
        const aggiunti = (rango: number) => [...extra.values()].filter(n => n === rango).length;
        const limite = totale(stato.cantrips!, diClasse, 'cantrips') + aggiunti(0) + (curriculum ? stato.spellbook!.curriculumCantrips : 0);
        prova('trucchetti', limite, e?.cantrips.limit);
        prova('trucchetti/scelti', limite, e?.cantrips.spells.length);
        conteggioPagina(r, prefisso + 'pagina4/trucchetti', limite, contoPrincipale);
        const liberi = repertorioLibero(stato);
        if (liberi) {
            prova('tradizione', t.base.spellcasting?.tradition, c.spellcasting?.tradition);
            const tutto = voci.some(v => v.slug === 'ultimate-polymath');
            for (const suffisso of tutto ? ['/presente', '/righe'] : ['']) r.richiedi(prefisso + 'incantesimi distintivi' + suffisso);
            verificaDistintivi(tutto, getSignatureSpellState(c),
                (stato.signatureSpells ?? 0) + (voci.some(v => v.slug === 'signature-spell-expansion') ? 2 : 0), e?.ranks.flatMap(b => b.spells) ?? [], r, prefisso + 'incantesimi distintivi');
            // Le scelte salvate dal copione più i doni della sottoclasse, dalla tabella. Quelli dati da un oggetto non sono nel repertorio.
            const sc = c.spellcasting;
            const scelti = (sc?.knownSpells ?? []).filter(id => !sc?.itemGrantedSpells?.includes(id) && !sc?.grantedSpells?.includes(id))
                .map(id => getSpellByStoredId(id)!);
            const versioni = repertoireSpellRanks(c);
            const verificaDono = (id: string, rango: number, nome: string) => {
                prova('dono/' + rango + '/' + nome, 1, sc?.knownSpells.filter(x => x === id).length ?? 0);
                // Anche se era già noto a un altro rango, il dono deve esserci al proprio.
                const appreso = rango ? versioni.get(id)?.learned.has(rango) : getSpellByStoredId(id)?.rank === 0;
                prova('dono/rango/' + rango + '/' + nome, true, appreso);
                const stampati = rango ? e?.ranks.find(b => b.rank === rango)?.spells : e?.cantrips.spells;
                prova('dono/stampa/' + rango + '/' + nome, 1, stampati?.filter(x => x.spell.id === id).length);
            };
            for (const [id, rango] of extra) verificaDono(id, rango, id);
            if (sub.tradition) for (const g of sub.grants.filter(g => g.type === 'repertoireSpell')) {
                if (g.level <= lv) verificaDono(g.id!, g.rank!, g.slug!);
                else prova('dono futuro/' + g.slug, false, !!sc?.grantedSpells?.includes(g.id!));
            }
            verificaRepertorioStampato(tutto, [
                ...scelti.filter(s => s.rank > 0).map(s => ({ nome: s.name, rango: s.rank })),
                ...sub.grants.filter(g => g.type === 'repertoireSpell' && g.rank && g.level <= lv).map(g => ({ nome: g.name, rango: g.rank! })),
            ], stato.slots.flatMap((base, i) => totale(base, delta, 'spellSlots', i + 1) ? [i + 1] : []), righe, r, prefisso + 'pagina4/repertorio');
        }
        stato.slots.forEach((base, i) => {
            const rango = i + 1;
            const blocco = e?.ranks.find(b => b.rank === rango);
            const slot = totale(base, delta, 'spellSlots', rango) + (curriculum ? stato.curriculumSlots![i] : 0);
            prova('slot/' + rango, slot, l.spellSlots?.slots[rango] ?? 0);
            prova('stampa/slot/' + rango, slot, blocco?.slotsMax ?? 0);
            const linea = righe.find(x => x.kind === 'rank' && x.rank === rango);
            // Nella stampa dei preparati c'è una casella su ciascuna riga, non un contatore sull'intestazione.
            let stampati = linea?.kind === 'rank' ? linea.boxes?.max ?? 0 : 0;
            if (linea && !liberi) {
                for (const x of righe.slice(righe.indexOf(linea) + 1)) {
                    if (x.kind !== 'spell') break;
                    if (x.slotBox) stampati++;
                }
            }
            prova('pagina4/slot/' + rango, slot, stampati);
            if (!liberi) return;
            const doni = sub.grants.filter(g => g.type === 'repertoireSpell' && g.rank === rango && g.level <= lv).length;
            const repertorio = totale(liberi[i] + doni + aggiunti(rango), delta, 'repertoire', rango);
            conteggioPagina(r, prefisso + 'pagina4/repertorio/' + rango, repertorio,
                linea?.kind === 'rank' ? linea.known : undefined);
            prova('repertorio/' + rango, repertorio, blocco?.knownLimit ?? 0);
            prova('repertorio/scelti/' + rango, repertorio, blocco?.knownCount ?? 0);
        });
    }
}

// L5 ha già letto le opzioni dai dati durante la pianificazione. La corrispondenza
// col dato di origine è una controprova, distinta dalle regole mancanti in L4.
export function daScelta(inv: Inventario, azioni: Copione, fonte: string) {
    const opzione = [...inv.dedizioni, ...inv.sottoclassi].find(x => slug(x.nome) === fonte)?.daScelta;
    const risposta = azioni.find(a => a.a === 'scelta' && slug(a.scelta.fonte) === fonte && a.scelta.flag === opzione?.flag);
    const valore = risposta?.a === 'scelta' ? risposta.scelta.valore : null;
    return valore && opzione ? (opzione.opzioni[valore] ?? []).map(slug) : [];
}

export function abilitaDivina(opzioni: string[], scelte: string[], prima: Valori) {
    const gia = opzioni.find(x => prima['training:' + x]);
    if (gia || opzioni.length === 1) return gia ?? opzioni[0];
    const scelta = scelte[prima['training:religion'] ? 1 : 0];
    return opzioni.includes(scelta) ? scelta : undefined;
}

function addestramenti(copia: CharacterFeat, v: VoceTalento, azioni: Copione, inv: Inventario, prima: Valori, r?: Risultato) {
    const indice = (k: string) => Number(k.match(/grantPick_(\d+)/)?.[1] ?? 0);
    const risposte = Object.entries(copia.choiceMap ?? {}).sort(([a], [b]) => indice(a) - indice(b));
    const scelte = risposte.filter(([k]) => /(^|_)(skill|skillOne|skillTwo|grantPick_\d+)(?:_\d+)?$/.test(k)).map(([, x]) => slug(x));
    const sostituzioni = [...new Set(risposte.filter(([k]) => /(^|_)(conditionalSkill_|grantPick_)/.test(k)).map(([, x]) => slug(x)))];
    const variabili = daScelta(inv, azioni, v.slug);
    function nomi(k: string): string[] {
        if (k === 'choice') return scelte;
        if (k === 'order' && v.slug === 'druid-dedication') {
            // Una variante aperta del copione non contiene il valore. Dalla
            // risposta ricaviamo solo il nome, l'abilità viene dalla tabella.
            const ref = risposte.find(([key]) => /(^|_)druidicOrder(?:_\d+)?$/.test(key))?.[1] ?? copia.choices?.[0];
            const ordine = getDruidOrderByRef(ref)?.name.toLowerCase().replace(/ order$/, '');
            const voce = v.choices.flatMap(c => c.options ?? []).find(o => o.startsWith(ordine + ' ('));
            const nome = voce?.match(/\((\w+)\)$/)?.[1];
            if (nome) return [nome.toLowerCase()];
        }
        if (['deity', 'order', 'mystery', 'bloodline', 'patron', 'eidolon', 'apparition'].includes(k)) {
            r?.manca('talento/' + v.slug + '/tabella/' + k);
            if (k === 'deity') return [abilitaDivina(variabili, scelte, prima) ?? ''];
            return variabili;
        }
        return [k.replace(/^lore:(.+)$/, '$1-lore')];
    }
    const indici = new Map<string, number>();
    const concessi = v.trainedSkills.map(a => {
        const i = indici.get(a.skill) ?? 0;
        indici.set(a.skill, i + 1);
        return { ...a, nome: slug(nomi(a.skill)[i] ?? '') };
    });
    return { concessi, sostituzioni };
}

/** Se la scelta del racket dà anche la chiave, svuotarla ripristina la chiave di
 * classe. Scorporiamo solo la parte calcolabile dagli aumenti del copione. */
function effettoChiave(c: Character, senza: Character, azioni: Copione, t: TabellaClasse, comune: TabellaComune, previsto: Valori, r: Risultato) {
    const { chiave, mod } = modificatori(azioni, c.level, comune, r);
    const base = t.base.keyAbility[0];
    const prima = modificatori(azioni.map(a => a.a === 'aumenti iniziali' ? { ...a, chiave: base } : a), c.level, comune, r).mod;
    const scarto = (k: AbilityName) => (mod[k] ?? 0) - (prima[k] ?? 0);
    const letti = readSheet(senza).mods;
    for (const k of CARATTERISTICHE) r.verifica('senza dedizione/' + k, prima[k], letti[k]);
    previsto.ac += scarto('dex');
    previsto.reflex += scarto('dex');
    previsto.fortitude += scarto('con');
    previsto.will += scarto('wis');
    previsto.perception += scarto('wis');
    previsto.initiative += scarto('wis');
    if (scarto('int')) {
        // Verifica il delta diretto a Int costante. La tabella non dà il numero di lingue per punto di Int.
        const stessaInt = { ...senza, abilityScores: { ...senza.abilityScores, int: c.abilityScores.int } };
        const lingue = getLanguageChoices(stessaInt).languages.length;
        if (lingue !== previsto.language) r.manca('senza dedizione/lingue da Int');
        previsto.language = lingue;
    }
    previsto.classDC += (mod[chiave] ?? 0) - (prima[base] ?? 0);
    // Anche il blocco neutro letto da readSheet risente dell'aumento di classe.
    // Se la Dedizione concede magia, confrontaTalenti ricalcola entrambi i totali con la nuova fonte.
    if (senza.spellcasting) {
        const variazione = scarto(senza.spellcasting.keyAbility);
        previsto.spellAttack += variazione;
        previsto.spellDC += variazione;
    }
    for (const k of Object.keys(previsto)) {
        if (k.startsWith('skill:')) {
            const a = skills.find(x => x.id === k.slice(6))?.ability ?? 'int';
            previsto[k] += scarto(a);
        }
        if (k.startsWith('attack:')) {
            const migliore = (m: typeof mod) => Math.max(m.str ?? 0, m.dex ?? 0);
            previsto[k] += migliore(mod) - migliore(prima);
        }
    }
}

/** Il minimo riguarda il risultato del tiro, mai il solo modificatore di un Colpo con dadi. */
export function deltaDanno(base: Valori, chiave: string, delta: number) {
    if (!chiave.startsWith('damage:')) return delta;
    const grezzo = base['primaDelMinimo:' + chiave.slice(7)];
    if (grezzo === undefined) return delta;
    // Sotto il minimo la riga si riduce a 1. Altrimenti la precisione resta un termine separato.
    if (grezzo + delta < 1) return 1 - base[chiave];
    return grezzo + delta - (base['precisione:' + chiave.slice(7)] ?? 0) - base[chiave];
}

export function applicaDelta(voce: string, senza: Valori, delta: Delta[], r: Risultato) {
    const previsto = { ...senza };
    const mancanti = new Set<string>();
    for (const d of delta) {
        const chiave = d.rank ? d.stat + ':' + d.rank : d.stat;
        const chiavi = d.stat === 'attack' || d.stat === 'damage' ? Object.keys(senza).filter(k => k.startsWith(chiave + ':')) : [chiave];
        if (!chiavi.length || !/^[-+]?\d+$/.test(d.value) || (!(chiave in senza) && !d.rank && chiavi[0] === chiave)) {
            mancanti.add(chiave);
            r.manca(voce + '/delta/' + chiave);
            continue;
        }
        for (const k of chiavi) {
            if (d.stat === 'damage' && senza['senzaDanno:' + k.slice(7)]) continue;
            const grezzo = 'primaDelMinimo:' + k.slice(7);
            if (d.stat === 'damage' && grezzo in previsto) {
                const nuovo = Math.min(d.cap ?? Infinity, previsto[grezzo] + Number(d.value));
                previsto[k] += deltaDanno(previsto, k, nuovo - previsto[grezzo]);
                previsto[grezzo] = nuovo;
                continue;
            }
            const base = previsto[k] ?? 0;
            previsto[k] = d.stat.startsWith('proficiency:') ? Math.max(base, Number(d.value))
                : Math.min(d.cap ?? Infinity, base + Number(d.value));
        }
    }
    return { previsto, mancanti };
}

/** Anche il delta vuoto percorre l'unione delle due proiezioni. */
export function verificaDelta(voce: string, previsto: Valori, con: Valori, mancanti: Set<string>, r: Risultato) {
    for (const k of new Set([...Object.keys(previsto), ...Object.keys(con)])) {
        if (mancanti.has(k) || mancanti.has(k.split(':')[0])) continue;
        const percorso = voce + '/' + k;
        r.richiedi(percorso);
        if ((!Object.hasOwn(previsto, k) && con[k] === 0) || (!Object.hasOwn(con, k) && previsto[k] === 0)) {
            r.verifica(percorso, Object.hasOwn(previsto, k), Object.hasOwn(con, k));
        } else r.verifica(percorso, previsto[k] ?? 0, con[k] ?? 0);
    }
}

export function concessioniPerse(prima: CharacterFeat[], dopo: CharacterFeat[], v: VoceTalento) {
    const figlie = (f: CharacterFeat) => f.grantedBy === v.id || f.grantedBy === v.slug;
    const rimaste = dopo.filter(figlie).map(f => f.featId);
    return prima.filter(figlie).filter(f => {
        const i = rimaste.indexOf(f.featId);
        if (i < 0) return true;
        rimaste.splice(i, 1);
        return false;
    });
}

export function confrontaTalenti(c: Character, azioni: Copione, t: TabellaClasse, atteso: Atteso, r: Risultato, inv: Inventario) {
    const copie = c.feats.flatMap((f, entryIndex) => {
        if (f.level !== c.level) return [];
        const v = voceDi(f, atteso);
        if (!v) {
            if (f.slotType === 'class' || f.grantedBy === ELDRITCH_TRICKSTER_GRANT) r.manca('talento/' + f.featId);
            return [];
        }
        return [{ f, entryIndex, v }];
    });
    if (!copie.length) return;
    const con = misura(c);
    for (const { f, entryIndex, v } of copie) {
        const id = 'talento/' + v.slug + '@' + f.level + '/' + entryIndex;
        const racket = f.grantedBy === ELDRITCH_TRICKSTER_GRANT;
        const dallaSpecializzazione = f.grantedBy?.startsWith('specialization:');
        const imposta = isClassArchetypeDedicationGrant(f.grantedBy) || !!f.grantedBy?.startsWith('doctrine:') || !!cambioFonte(c, f);
        // Il talento proprio del background (Ruin Delver dà Cat Fall) ha la riga bloccata e nessuna fonte scritta: cambiare background
        // cambierebbe anche abilità e caratteristiche, quindi si isola la sola voce.
        const daBackground = !f.grantedBy && origineDellaVoce(c, f) === 'background';
        const daTalento = daBackground || (f.grantedBy && !racket && !dallaSpecializzazione && !imposta);
        const tolto = racket ? chooseEldritchArchetype(c, '')
            : imposta ? togli(c, f)
                : dallaSpecializzazione ? applyClassSpecializationSelection(c, '')
                : daTalento ? null
                    : removeFeat(c, { entryIndex, selectionLevel: f.level, selectionSlotIndex: 0, selectionType: null }, f.featId);
        const conta = (pg: Character) => pg.feats.filter(x => voceDi(x, atteso) === v).length;
        const iniziali = conta(c);
        let senza = daTalento ? isola(c, f) : tolto && prepareCharacterUpdate(tolto);
        // Con la copia concessa accanto, Rimuovi toglie quella a mano coi suoi discendenti e nient'altro. I discendenti li dicono i legami
        // salvati (catena): Rimuovi e senzaVoci li chiedono alla stessa funzione dell'app, che qui è sotto esame.
        if (senza && !f.grantedBy && c.feats.some(x => x.grantedBy && voceDi(x, atteso) === v)) {
            const resto = { ...c, feats: c.feats.filter(x => !catena(c, x).includes(f)) };
            r.verifica(id + '/altra copia intatta', true, !differenze(senza, prepareCharacterUpdate(resto)).length);
        }
        // Una copia a mano può coprire una concessione. Se Rimuovi libera il posto
        // ma la fonte ridà il talento, isoliamo la voce ridata come per le voci concesse.
        // Si parte dal risultato del comando: ogni suo altro effetto resta nella misura.
        const ridata = senza && conta(senza) === iniziali ? ridataDallaFonte(c, senza, f) : undefined;
        if (ridata === 'incerta') {
            r.nonGiudicate.push(id + '/copia ridata non giudicata');
            continue;
        }
        if (senza && ridata) senza = isola(senza, ridata);
        const rimaste = senza ? conta(senza) : null;
        r.verifica(id + '/copie', iniziali - 1, rimaste);
        if (!senza || rimaste !== iniziali - 1) continue;
        r.talenti.push(v.slug);
        // La Dedizione imposta dal racket si rigenera a ogni ricalcolo. La UI
        // la toglie cambiando racket. Per isolare il solo delta, sulla stessa
        // scheda senza il racket reinseriamo la copia con le scelte originali.
        const isolata = imposta ? prepareCharacterUpdate({
            ...senza, feats: [...senza.feats, { ...f, grantedBy: undefined }],
        }) : undefined;
        if (isolata) r.verifica(id + '/reinserita', iniziali, conta(isolata));
        const prima = misura(senza);
        const perse = concessioniPerse(c.feats, senza.feats, v);
        const fonti = [f, ...perse];
        const contributi = fonti.flatMap(x => voceDi(x, atteso) ?? []);
        const rimasti = senza.feats.filter(x => x.level <= c.level);
        const variazioni = deltaTalenti(contributi, t.levels[c.level - 1].state, c.level, r, rimasti);
        for (const fonte of contributi.filter(x => x.delta.some(listaLimitata))) {
            const origine = t.class.slug + '-' + fonte.slug;
            r.verifica(id + '/rimosso/' + origine, false, !!senza.spellcasting?.restrictedSlots?.some(x => x.source === origine));
        }
        const { previsto, mancanti } = applicaDelta(id, prima, variazioni.filter(d => !listaLimitata(d)), r);
        if (t.class.slug === 'sorcerer') {
            for (const [pg, segno] of [[c, 1], [senza, -1]] as const) {
                for (const rango of doniStregone(pg).extra.values()) {
                    const k = rango ? 'repertoire:' + rango : 'cantrips';
                    previsto[k] = (previsto[k] ?? 0) + segno;
                }
            }
        }
        for (const d of variazioni) {
            if (d.stat === 'other' || !/^[-+]?\d+$/.test(d.value)) continue;
            const k = d.rank ? d.stat + ':' + d.rank : d.stat;
            if (k in prima || d.rank) r.verifica(id + '/delta riconosciuto/' + k, false, mancanti.has(k));
        }
        if (haTalento(fonti, 'eternal-blessing') && !haTalento(rimasti, 'eternal-blessing')) {
            for (const k of Object.keys(prima)) if (k.startsWith('attack:') || k === 'spellAttack' && prima[k]) previsto[k]++;
        }
        if (haTalento(fonti, 'agile-grace') && !haTalento(rimasti, 'agile-grace')) {
            for (const colpo of getStrikeRows(senza, { language: 'en' })) if (colpo.traits.includes('Agile')) {
                for (const n of [1, 2]) previsto['map:' + colpo.key + ':' + n] = -3 * n;
            }
        }
        // Entrambi sostituiscono il bonus di competenza. Dal 7° Improvisation
        // vale già il livello, prima di poter acquisire Eclectic Skill (8°).
        const bonusGiaPresente = haTalento(rimasti, 'untrained-improvisation') || haTalento(rimasti, 'eclectic-skill');
        for (const k of Object.keys(prima).filter(k => k.startsWith('skill:'))) {
            if (!bonusGiaPresente) previsto[k] += bonusEclettico(c.level, prima['training:' + k.slice(6)], contributi);
        }
        if (racket) effettoChiave(c, senza, azioni, t, atteso.comune, previsto, r);
        // Il piano non indossa armature. Un grado minimo superiore a quello
        // di classe cambia anche la CA, una sola volta e anche fuori dall'Ira.
        const difesa = 'proficiency:unarmored';
        if (previsto[difesa] !== prima[difesa]) {
            const base = bonusCompetenza(atteso.comune, c.level, prima[difesa]);
            const nuovo = bonusCompetenza(atteso.comune, c.level, previsto[difesa]);
            if (base === undefined || nuovo === undefined) throw new Error(id + ' grado senza armatura sconosciuto');
            previsto.ac += nuovo - base;
        }
        if (dallaSpecializzazione) {
            const sub = t.subclasses.find(s => s.grants.some(g => g.id === v.id));
            for (const g of sub?.grants ?? []) {
                if (g.type === 'repertoireSpell' && g.rank) {
                    const k = 'repertoire:' + g.rank;
                    previsto[k] = (previsto[k] ?? 0) + 1;
                }
            }
            // Senza lo stile se ne va anche l'abilità che addestra (Battledancer: Intrattenere), oltre al talento che dà.
            const scelta = sub && abilitaDellaSottoclasse(sub, azioni);
            for (const nome of [...sub?.trainedSkills?.fixed ?? [], ...scelta ? [scelta] : []]) {
                const k = 'training:' + nome;
                if (prima[k]) continue;
                previsto[k] = 1;
                previsto['skill:' + nome] += (bonusCompetenza(atteso.comune, c.level, 1) ?? NaN) - (bonusCompetenza(atteso.comune, c.level, 0) ?? NaN);
            }
            // Divine Mysteries p. 288: la metodologia Esoterica dà anche due trucchetti innati, uno divino e uno occulto, e il grado per usarli
            if (sub?.slug === 'palatine-detective') {
                previsto.cantrips = (previsto.cantrips ?? 0) + 2;
                for (const k of ['proficiency:spellAttack', 'proficiency:spellDC']) previsto[k] = Math.max(previsto[k] ?? 0, 1);
            }
        }
        for (const fonte of fonti) {
            const voce = voceDi(fonte, atteso);
            if (!voce) {
                r.manca(id + '/figlio/' + fonte.featId);
                continue;
            }
            const { concessi, sostituzioni } = addestramenti(fonte, voce, azioni, inv, prima, r);
            for (const a of concessi) {
                let nome = a.nome;
                if (prima['training:' + nome] && a.alreadyTrained !== 'not stated') {
                    nome = sostituzioni.shift() ?? '';
                }
                if (!nome) {
                    r.manca(id + '/addestramento/' + a.skill);
                    continue;
                }
                const k = 'training:' + nome;
                previsto[k] = Math.max(prima[k] ?? 0, a.rank);
                const bonus = bonusCompetenza(atteso.comune, c.level, previsto[k]);
                const base = bonusCompetenza(atteso.comune, c.level, prima[k] ?? 0);
                const mod = modificatori(azioni, c.level, atteso.comune, r).mod;
                const stat = 'skill:' + nome;
                if (bonus !== undefined && base !== undefined) previsto[stat] = (previsto[stat] ?? mod.int ?? 0) + bonus - base;
            }
        }
        if (v.slug === 'greenwatch-initiate') previsto['training:survival'] = Math.max(2, prima['training:survival'] ?? 0);
        if (v.slug === 'superior-sight') previsto.initiative += 2;
        if (v.slug === 'invulnerable-rager') previsto['proficiency:heavy'] = Math.max(prima['proficiency:heavy'], prima['proficiency:medium']);
        if (v.slug === 'bloodline-mutation') {
            const energia = f.choiceMap?.damageType ?? f.choices?.[5];
            if (energia && f.choices?.includes('resistance')) {
                const k = 'resistance:' + energia;
                previsto[k] = Math.max(20, prima[k] ?? 0);
            }
        }
        const custode = insegnaDaCustode(t, v) && t.levels[c.level - 1].state.wardenRank;
        if (custode) for (const k of ['spellAttack', 'spellDC']) {
            const grado = 'proficiency:' + k;
            previsto[grado] = Math.max(prima[grado], custode);
        }
        // Le tappe d'archetipo danno posti aggiuntivi. Il repertorio cresce
        // solo al primo posto di ciascun rango, anche con Exultant Blood Magic.
        const posti = (pg: Character) => pg.feats.map(x => ({ talento: getFeatById(x.featId)?.name ?? '', livello: x.level }));
        const dopo = magiaArchetipo(c.level, posti(c));
        if (dopo) {
            const primaMagia = magiaArchetipo(c.level, posti(senza));
            dopo.slot.forEach((n, i) => {
                const base = primaMagia?.slot[i] ?? 0;
                if (base === n) return;
                const slot = 'spellSlots:' + (i + 1), noti = 'repertoire:' + (i + 1);
                previsto[slot] = (prima[slot] ?? 0) + n - base;
                // Chi prepara tiene sulla scheda un incantesimo per slot.
                previsto[noti] = (prima[noti] ?? 0) + (dopo.preparata ? n - base : Number(n > 0) - Number(base > 0));
            });
        }
        if (custode || dedicheMagiche(t, [v]).length || (dopo && previsto['proficiency:spellAttack'] !== prima['proficiency:spellAttack'])) {
            const { chiave, mod } = modificatori(azioni, c.level, atteso.comune, r);
            const a = custode ? 'wis' : dopo?.chiave ?? chiaveMagica(t, [v], chiave, c.spellcasting?.keyAbility, r, id + '/chiave', mod);
            if (custode || dopo) r.verifica(id + '/chiave', a, c.spellcasting?.keyAbility);
            for (const k of ['spellAttack', 'spellDC'] as const) {
                const bonus = bonusCompetenza(atteso.comune, c.level, previsto['proficiency:' + k]);
                const base = k === 'spellDC' ? Number(atteso.comune.formulas.spellDC.formula.match(/\b\d+\b/)?.[0]) : 0;
                if (a && bonus !== undefined && mod[a] !== undefined) previsto[k] = base + mod[a] + bonus;
            }
        }
        verificaDelta(id, previsto, isolata ? misura(isolata) : con, mancanti, r);
    }
}
