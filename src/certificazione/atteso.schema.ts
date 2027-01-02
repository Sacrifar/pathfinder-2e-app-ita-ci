/**
 * Contratto dell'atteso del banco (fase 9, lotto L4): tipi, forma, invarianti e riferimenti delle tabelle di `atteso/`, forma e
 * cricchetto di `eccezioni.json`. Il banco carica le tabelle solo da `caricaAtteso()`: una chiave sconosciuta o mancante è un
 * errore, mai un valore saltato in silenzio. Il contenuto contro i dati Foundry lo controllano atteso.test.ts e talenti.test.ts.
 * Non importa codice dell'app né src/audit.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import classi from './classi.json' with { type: 'json' };

// --- Combinatori: un controllo solo per tipo TypeScript e validazione -------------------------------------------------------

export interface Schema<T> {
    (valore: unknown, percorso: string, errori: string[]): void;
    /** Solo per i tipi: non esiste a runtime. */
    tipo?: T;
}
interface Opzionale<T> { opzionale: Schema<T> }
type Forma = Record<string, Schema<unknown> | Opzionale<unknown>>;
export type Infer<S> = S extends Schema<infer T> ? T : never;
type Facoltative<F> = { [K in keyof F]: F[K] extends Opzionale<unknown> ? K : never }[keyof F];
type Oggetto<F extends Forma> =
    { [K in Exclude<keyof F, Facoltative<F>>]: F[K] extends Schema<infer T> ? T : never }
    & { [K in Facoltative<F>]?: F[K] extends Opzionale<infer T> ? T : never };

const di = (percorso: string, chiave: string): string => (percorso ? `${percorso}.${chiave}` : chiave);
const segnala = (errori: string[], percorso: string, problema: string) => errori.push(`${percorso || '(radice)'}: ${problema}`);
const eOggetto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

const testo = (forma: RegExp = /\S/): Schema<string> => (v, p, e) => {
    if (typeof v !== 'string' || !forma.test(v)) segnala(e, p, `atteso un testo ${forma}, trovato ${JSON.stringify(v)}`);
};
const intero = (min: number, max: number): Schema<number> => (v, p, e) => {
    if (!Number.isInteger(v) || (v as number) < min || (v as number) > max) {
        segnala(e, p, `atteso un intero fra ${min} e ${max}, trovato ${JSON.stringify(v)}`);
    }
};
const booleano: Schema<boolean> = (v, p, e) => {
    if (typeof v !== 'boolean') segnala(e, p, 'atteso vero o falso');
};
function uno<const V extends readonly (string | number)[]>(...valori: V): Schema<V[number]> {
    return (v, p, e) => {
        if (!valori.includes(v as V[number])) segnala(e, p, `valore non ammesso ${JSON.stringify(v)}`);
    };
}
function elenco<T>(voce: Schema<T>, limiti: { min?: number; esatte?: number } = {}): Schema<T[]> {
    return (v, p, e) => {
        if (!Array.isArray(v)) return void segnala(e, p, 'atteso un elenco');
        if (limiti.esatte !== undefined && v.length !== limiti.esatte) segnala(e, p, `attese ${limiti.esatte} voci, sono ${v.length}`);
        if (limiti.min !== undefined && v.length < limiti.min) segnala(e, p, `attese almeno ${limiti.min} voci`);
        v.forEach((x, i) => voce(x, `${p}[${i}]`, e));
    };
}
const forse = <T>(schema: Schema<T>): Opzionale<T> => ({ opzionale: schema });
const oNullo = <T>(schema: Schema<T>): Schema<T | null> => (v, p, e) => {
    if (v !== null) schema(v, p, e);
};
/** Oggetto chiuso: ogni chiave non dichiarata è un errore. */
function oggetto<F extends Forma>(forma: F): Schema<Oggetto<F>> {
    return (v, p, e) => {
        if (!eOggetto(v)) return void segnala(e, p, 'atteso un oggetto');
        for (const chiave of Object.keys(v)) {
            if (!Object.hasOwn(forma, chiave)) segnala(e, di(p, chiave), 'chiave sconosciuta');
        }
        for (const [chiave, campo] of Object.entries(forma)) {
            const schema = typeof campo === 'function' ? campo : campo.opzionale;
            if (Object.hasOwn(v, chiave)) schema(v[chiave], di(p, chiave), e);
            else if (typeof campo === 'function') segnala(e, di(p, chiave), 'manca');
        }
    };
}
/** Oggetto con chiavi libere di una forma data (i livelli di `rankOverlay` e `countByLevel`). */
function mappa<T>(chiavi: RegExp, voce: Schema<T>, nonVuota = false): Schema<Record<string, T>> {
    return (v, p, e) => {
        if (!eOggetto(v)) return void segnala(e, p, 'atteso un oggetto');
        if (nonVuota && !Object.keys(v).length) segnala(e, p, 'almeno una voce');
        for (const [chiave, valore] of Object.entries(v)) {
            if (!chiavi.test(chiave)) segnala(e, di(p, chiave), 'chiave non ammessa');
            else voce(valore, di(p, chiave), e);
        }
    };
}

// --- Vocabolari ----------------------------------------------------------------------------------------------------------

export const ABILITA = ['acrobatics', 'arcana', 'athletics', 'crafting', 'deception', 'diplomacy', 'intimidation', 'medicine',
    'nature', 'occultism', 'performance', 'religion', 'society', 'stealth', 'survival', 'thievery'] as const;
export const CARATTERISTICHE = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const;
export const COMPETENZE = ['perception', 'fortitude', 'reflex', 'will', 'classDC', 'spellAttack', 'spellDC', 'unarmed', 'simple',
    'martial', 'advanced', 'unarmored', 'light', 'medium', 'heavy'] as const;
/** Statistiche semplici di un `delta`; le altre forme sono `skill:<abilità>` e `proficiency:<competenza>`. */
export const STATISTICHE = ['maxHP', 'ac', 'speed', 'perception', 'fortitude', 'reflex', 'will', 'initiative', 'classDC',
    'spellSlots', 'cantrips', 'repertoire', 'focusPoints', 'attack', 'damage', 'bulk', 'resistance', 'sense', 'language',
    'skillFeatPrerequisite', 'maxBoundItems', 'other'] as const;
export const TIPI_RIGA = ['action', 'activity', 'companion', 'compositionCantrip', 'familiar', 'feat', 'focusSpell', 'freeAction',
    'item', 'note', 'reaction', 'spell'] as const;
/** Abilità che dipendono da un'altra scelta del personaggio (divinità, ordine, mistero…). */
const DIPENDE_DA = ['choice', 'deity', 'order', 'mystery', 'bloodline', 'patron', 'apparition', 'eidolon'] as const;
const contiene = (lista: readonly string[], v: unknown): boolean => lista.includes(v as string);

/** Un solo vocabolario per lo schema e per talenti.test.ts. */
export function statisticaNota(stat: unknown): boolean {
    const gruppo = typeof stat === 'string' ? /^(skill|proficiency):(.*)$/.exec(stat) : null;
    if (gruppo) return contiene(gruppo[1] === 'skill' ? ABILITA : COMPETENZE, gruppo[2]);
    return contiene(STATISTICHE, stat);
}
/** Nome di una Sapienza: parole minuscole separate da un trattino (`bardic`, `sea-and-sky`), mai un trattino solo. */
const NOME_SAPIENZA = '[a-z]+(?:-[a-z]+)*';
const SAPIENZA_DI_VOCE = new RegExp(`^lore:${NOME_SAPIENZA}$`);
const SAPIENZA_DI_TABELLA = new RegExp(`^(${NOME_SAPIENZA})-lore$`);
export const abilitaDiVoceNota = (abilita: unknown): boolean =>
    contiene(ABILITA, abilita) || contiene(DIPENDE_DA, abilita) || (typeof abilita === 'string' && SAPIENZA_DI_VOCE.test(abilita));
/** La Sapienza si scrive `lore:<nome>`; le tabelle di classe usano lo slug Foundry `<nome>-lore`. */
export const abilitaCanonica = (abilita: string): string => abilita.replace(SAPIENZA_DI_TABELLA, 'lore:$1');
const COSA_SI_SCEGLIE = ['instinct', 'bloodline', 'arcane school', 'arcane thesis', 'hunters edge', '10th-rank spells', '1st-rank spells', 'cantrips', 'class skill', 'debilitation (in play)', 'deity',
    'divine font', 'doctrine', 'fighter feat (daily)', 'keyAbility', 'muse', 'racket', 'sanctification', 'signature spells',
    'swap one spell or cantrip of the repertoire for another of the same rank', 'trainedSkills', 'weapon group',
    'style', 'additional skill increase', 'restricted skill feat', 'way', 'methodology'] as const;
const DA_DOVE = ['instincts', 'bloodlines', 'accessible bloodline tradition cantrips', 'accessible bloodline tradition spells', 'common bloodline tradition 10th-rank spells',
    'arcane schools', 'arcane theses', 'hunters edges', 'acrobatics or athletics', 'any skill or Lore', 'class key attributes', 'common occult 10th-rank spells',
    'common occult cantrips, or other occult cantrips you have access to',
    'common occult spells, or other occult spells you have access to', 'debilitations', 'deities', 'dex or racket option', 'doctrines',
    'fighter feats up to 14th level', 'fighter feats up to 8th level', 'fonts of the deity', 'muses', 'new rank',
    'one per accessible rank', 'rackets', 'sanctification of the deity (or none)', 'weapon groups',
    'styles', 'acrobatics or style skill', 'ways', 'methodologies', 'Intelligence, Wisdom, Charisma or methodology skill'] as const;

// --- Tabelle di classe -----------------------------------------------------------------------------------------------------

const slug = testo(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const foundryId = testo(/^[A-Za-z0-9]{16}$/);
const nome = testo();
const livello = intero(1, 20);
const grado = intero(0, 4);
const abilita = uno(...ABILITA);
const caratteristica = uno(...CARATTERISTICHE);
const LIVELLI = /^([1-9]|1\d|20)$/;
const perLivello = <T>(voce: Schema<T>) => mappa(LIVELLI, voce);
const soglie = oggetto({ expert: intero(0, 20), master: intero(0, 20), legendary: intero(0, 20) });
const documento = oggetto({ name: nome, slug, id: foundryId });
const talentoRef = oggetto({ slug, id: foundryId, level: livello });
const talentoObbligato = oggetto({ level: livello, slot: uno('class'), name: nome, slug, id: foundryId });
const insegna = oggetto({ feat: slug, featId: foundryId, level: livello, spell: slug });
const miglioramentoTiro = testo(/^(fortitude|reflex|will):(successToCritical|criticalFailureToFailure|halfDamageOnFailure)$/);
const slotPerRango = elenco(intero(0, 5), { esatte: 10 });
// Nel libro si contano a parte le scelte vincolate. L'indice 0 del curriculum è per i trucchetti.
const libro = oggetto({
    cantrips: intero(0, 20), spells: intero(0, 100), curriculumCantrips: intero(0, 1), curriculumSpells: intero(0, 10),
});
const curriculum = elenco(elenco(slug));
/** Slot della Fonte Divina: quanti e di che rango. */
const fonteDivina = oggetto({ slots: intero(4, 6), rank: intero(1, 10) });
/**
 * Gradi di una sottoclasse (o di un archetipo di classe) a soglie: dal livello scritto il grado SOSTITUISCE quello di
 * `levels[].state.ranks`, anche al ribasso (la Volontà del Credo della Battaglia, l'armatura pesante del Guerriero della Leggenda).
 */
const gradiASoglie = oggetto(Object.fromEntries([...COMPETENZE, 'deityFavoredWeapon']
    .map((c) => [c, forse(perLivello(grado))])) as Record<(typeof COMPETENZE)[number] | 'deityFavoredWeapon', Opzionale<Record<string, number>>>);
const talentoAggiuntivo = oggetto({ slug, id: foundryId, takenAt: livello });

const riga = oggetto({
    level: livello,
    gains: oggetto({
        features: elenco(documento),
        feats: oggetto({ class: intero(0, 1), skill: intero(0, 1), general: intero(0, 1), ancestry: intero(0, 1) }),
        skillIncreases: intero(0, 1),
        attributeBoosts: intero(0, 4),
        spellbook: forse(libro),
        classFeatOptions: forse(oggetto({ all: intero(1, 500), remaster: intero(1, 500) })),
        choices: elenco(oggetto({
            what: uno(...COSA_SI_SCEGLIE),
            count: ((v, p, e) => {
                if (typeof v === 'string') testo(/^\d+\+Int( \(.+\))?$/)(v, p, e);
                else intero(1, 20)(v, p, e);
            }) as Schema<number | string>,
            from: forse(uno(...DA_DOVE)),
            optional: forse(booleano),
        })),
        repertoire: forse(oggetto({ cantrips: forse(intero(1, 10)), rank: intero(1, 10), count: intero(1, 10) })),
    }),
    state: oggetto({
        classHP: intero(1, 300),
        ranks: oggetto(Object.fromEntries(COMPETENZE.map((c) => [c, grado])) as Record<(typeof COMPETENZE)[number], Schema<number>>),
        sneakAttack: forse(testo(/^\d+d6$/)),
        weaponSpecialization: oNullo(soglie),
        maxSkillRank: intero(2, 4),
        saveUpgrades: elenco(miglioramentoTiro),
        cantrips: forse(intero(0, 10)),
        cantripRank: forse(intero(1, 10)),
        slots: forse(slotPerRango),
        curriculumSlots: forse(slotPerRango),
        spellbook: forse(libro),
        drainRanks: forse(intero(1, 9)),
        wardenRank: forse(grado),
        repertoireBeforeBloodline: forse(elenco(intero(0, 10), { esatte: 10 })),
        repertoireBeforeMuse: forse(elenco(intero(0, 10), { esatte: 10 })),
        signatureSpells: forse(intero(0, 10)),
        focusPoints: forse(intero(0, 3)),
        divineFont: forse(fonteDivina),
        /** Gradi con il gruppo d'arma scelto; null prima che si scelga. */
        weaponGroup: forse(oNullo(oggetto({ simpleMartialUnarmed: grado, advanced: grado }))),
        /** Livello massimo di ogni talento da guerriero scelto alla preparazione giornaliera. */
        combatFlexibility: forse(elenco(livello)),
        /** Guardian's Armor: resistenza fisica e categorie che la danno. */
        guardianArmor: forse(oggetto({ physical: intero(1, 11), categories: elenco(uno('medium', 'heavy'), { esatte: 2 }) })),
        /** Reazioni riservate al Guardiano: all'iniziativa (Ever Ready) e in più a ogni proprio turno. */
        guardianReactions: forse(oggetto({ initiative: intero(1, 2), extraPerTurn: intero(0, 1) })),
        /** Precise Strike: danno fisso del Colpo e dadi del Finalizzatore che lo sostituiscono. */
        preciseStrike: forse(oggetto({ strike: intero(2, 6), finisher: testo(/^[2-6]d6$/) })),
        /** Stylish Combatant e Vivacious Speed: bonus alle prove di Spavalderia e alle Velocità, in piedi. */
        stylishCombatant: forse(oggetto({
            bravado: intero(1, 2), exploration: booleano, withPanache: intero(5, 30), withoutPanache: intero(0, 15),
        })),
        /** Gradi del Tiratore con armi da fuoco e balestre, a parte da quelli delle altre armi della stessa categoria. */
        firearmsAndCrossbows: forse(oggetto({ simple: grado, martial: grado, advanced: grado, criticalSpecialization: booleano })),
        /** Slinger's Precision: dado con le armi da fuoco, danno con le balestre, nulla con quelle a ripetizione. */
        slingersPrecision: forse(oggetto({ firearm: testo(/^1d[46]$/), crossbow: intero(2, 3), repeating: intero(0, 0) })),
        /** One Shot, One Kill della Via del Cecchino. */
        oneShotOneKill: forse(testo(/^[1-3]d6$/)),
        /** Strategic Strike: dadi con lo Stratagemma, niente senza, danno fisso con Ongoing Strategy (talento del 10°). */
        strategicStrike: forse(oggetto({
            withIntelligence: testo(/^[1-5]d6$/), withoutStratagem: intero(0, 0), withOngoingStrategy: oNullo(intero(3, 5)),
        })),
        /** On the Case, Skill Stratagem e le prove senza addestramento di Keen Recollection e Deductive Improvisation. */
        investigation: forse(oggetto({
            bonus: intero(1, 2), skillStratagem: intero(2, 3), untrainedRecall: intero(0, 20), deductiveImprovisation: booleano,
        })),
    }),
});

const tradizione = uno('arcane', 'divine', 'occult', 'primal');
const danniIra = oggetto({ 1: intero(1, 20), 7: intero(1, 20), 15: intero(1, 20) });
const magiaDiRango = oggetto({ name: nome, slug, id: foundryId, rank: intero(1, 10) });
const chiaveVariante = /^[a-z][a-z-]*$/;
const sottoclasse = oggetto({
    rage: forse(oggetto({
        when: nome, damage: danniIra, againstCaster: forse(danniIra),
        resistance: elenco(nome, { min: 1 }), anathema: oNullo(nome),
    })),
    bonusClassFeat: forse(oggetto({ level: livello, maxLevel: livello, options: elenco(slug, { min: 1 }) })),
    tradition: forse(uno('arcane', 'divine', 'occult', 'primal', 'exemplar')),
    variants: forse(mappa(chiaveVariante, oggetto({ tradition: forse(tradizione), skill: forse(abilita), damage: forse(slug) }), true)),
    name: nome,
    slug,
    id: foundryId,
    source: nome,
    remaster: booleano,
    curriculum: forse(curriculum),
    advancedSpell: forse(documento),
    branches: forse(elenco(oggetto({ name: nome, slug, id: foundryId, curriculum }))),
    keyAbilityOptions: forse(elenco(caratteristica)),
    trainedSkills: forse(oggetto({
        // Le tabelle di classe scrivono la Sapienza come `bardic-lore`, le voci dei talenti come `lore:bardic`.
        fixed: elenco(((v, p, e) => {
            if (!(typeof v === 'string' && SAPIENZA_DI_TABELLA.test(v))) abilita(v, p, e);
        }) as Schema<string>),
        chooseOne: forse(elenco(uno(...ABILITA, 'lore'), { min: 2 })),
        replaceBase: forse(booleano),
        deityDivineSkill: forse(nome),
        additionalBeforeInt: forse(intero(0, 10)),
        note: forse(nome),
    })),
    rankOverlay: forse(gradiASoglie),
    // Come rankOverlay: dal livello scritto sostituiscono i campi omonimi di `state`.
    saveUpgradesOverlay: forse(perLivello(elenco(miglioramentoTiro))),
    slotsOverlay: forse(perLivello(slotPerRango)),
    divineFontOverlay: forse(perLivello(fonteDivina)),
    /** Privilegi propri della sottoclasse, al livello in cui arrivano. */
    features: forse(elenco(oggetto({ level: livello, name: nome, slug, id: foundryId }))),
    grants: elenco(oggetto({
        level: livello,
        /** Il privilegio che la dà, di `features` o della classe (le imprese del Tiratore), se non arriva con la scelta della sottoclasse. */
        feature: forse(slug),
        /** Condizione della concessione. */
        when: forse(nome),
        type: uno('action', 'activity', 'feat', 'focusSpell', 'freeAction', 'reaction', 'repertoireSpell'),
        name: nome,
        slug: forse(slug),
        id: forse(foundryId),
        rank: forse(intero(0, 10)),
        choiceList: forse(uno('eldritchDedications')),
    })),
    effects: forse(elenco(nome)),
    classFeats: elenco(talentoRef),
    keyAbilityRule: forse(nome),
    classArchetype: forse(booleano),
    suppresses: forse(elenco(slug)),
    forcedFeats: forse(elenco(talentoObbligato)),
    choices: forse(elenco(oggetto({ level: livello, what: uno('deity'), count: intero(1, 1), from: uno('deities') }))),
    additionalClassFeats: forse(elenco(talentoAggiuntivo)),
    archetypeFeats: forse(elenco(talentoRef)),
    focusPointsAtFirstLevel: forse(intero(0, 3)),
    /** La caratteristica della CD di classe, quando non è quella chiave (Via dello Spellshot). */
    classDCAbility: forse(caratteristica),
    /** Alchimia della metodologia: formule iniziali, formule per livello, fiale al giorno e categorie ammesse. */
    alchemy: forse(oggetto({
        startingFormulas: intero(1, 10), perLevel: intero(0, 2), vials: caratteristica, categories: elenco(uno('elixir', 'tool'), { min: 1 }),
    })),
    /** Trucchetti innati a volontà, uno per tradizione. */
    innateCantrips: forse(oggetto({ divine: intero(1, 1), occult: intero(1, 1), ability: caratteristica, rarity: uno('common') })),
});

const incantesimoRef = oggetto({ name: nome, slug, id: foundryId });
const dominio = oggetto({ domain: slug, initial: incantesimoRef, advanced: incantesimoRef });
const divinita = oggetto({
    name: nome,
    slug,
    id: foundryId,
    /** Più di una: se ne sceglie una. */
    divineSkill: elenco(abilita, { min: 1 }),
    favoredWeapon: slug,
    font: elenco(uno('harm', 'heal'), { min: 1 }),
    /** `can`: scelta facoltativa; `must`: automatica; null: nessuna. */
    sanctification: oNullo(oggetto({ modal: uno('can', 'must'), what: elenco(uno('holy', 'unholy'), { min: 1 }) })),
    domains: elenco(slug, { min: 1 }),
    /** Incantesimi da chierico della divinità: rango → slug. */
    spells: mappa(/^[1-9]$/, slug, true),
});

const requisito = oggetto({
    name: forse(nome),
    slug: forse(slug),
    id: forse(foundryId),
    level: livello,
    racket: forse(testo()),
    anyOf: forse(elenco(slug, { min: 2 })),
    skill: forse(nome),
    trigger: forse(nome),
});

// Differenze esaustive rispetto al PG a riposo. Una mappa vuota dichiara
// esplicitamente «nessuna», come changes: "none", anche per una fonte obbligatoria.
// situationDeltas vale per tutti i PG della classe. Per prove o misure che
// dipendono dalle scelte usare situationDeltasByCharacter[id del copione].
const deltaSituazione = mappa(/^\S.*$/, intero(-10000, 10000));
const deltaPerProva = mappa(/^(?:condizione|stato|effetto|composizione|debilitazione|iniziativa)\/\S+$/, deltaSituazione);
const CONDIZIONI = new Set((
    'blinded broken clumsy concealed confused controlled cursebound dazzled deafened doomed drained dying encumbered enfeebled ' +
    'fascinated fatigued fleeing friendly frightened grabbed helpful hidden hostile immobilized indifferent invisible observed ' +
    'off-guard paralyzed persistent-damage petrified prone quickened restrained sickened slowed stunned stupefied unconscious ' +
    'undetected unfriendly unnoticed wounded'
).split(' '));
const variazione = { when: nome, changes: nome, delta: forse(deltaSituazione) };
const tabellaClasse = oggetto({
    schemaVersion: uno(1),
    class: oggetto({ name: nome, slug, id: foundryId, source: nome }),
    rankValues: oggetto({ 0: uno('untrained'), 1: uno('trained'), 2: uno('expert'), 3: uno('master'), 4: uno('legendary') }),
    base: oggetto({
        hpPerLevel: intero(6, 12),
        keyAbility: elenco(caratteristica, { min: 1 }),
        trainedSkills: oggetto({
            fixed: elenco(abilita),
            chooseOne: forse(elenco(abilita, { min: 2 })),
            additionalBeforeInt: intero(0, 10),
            plus: forse(nome),
        }),
        classDCKey: slug,
        firstLevelBoosts: oggetto({ free: uno(4), also: elenco(nome) }),
        spellcasting: forse(oggetto({ tradition: uno('arcane', 'divine', 'occult', 'primal', 'bloodline'), ability: caratteristica, type: nome })),
        focus: forse(oggetto({
            poolRule: nome,
            rank: nome,
            classSpells: elenco(oggetto({ level: livello, name: nome, slug, id: foundryId, kind: uno('focus spell', 'composition cantrip') })),
        })),
    }),
    levels: elenco(riga, { esatte: 20 }),
    /** Talenti e azioni che un privilegio della classe dà a tutti, al suo livello. */
    classGrants: forse(elenco(oggetto({
        level: livello, feature: slug, type: uno('action', 'activity', 'feat', 'freeAction', 'reaction'), name: nome, slug, id: foundryId,
    }))),
    // Il Guerriero non ha sottoclassi: niente etichetta ed elenco vuoto (le due cose vanno insieme, vedi le invarianti).
    subclassTag: forse(slug),
    subclasses: elenco(sottoclasse),
    situations: elenco(oggetto({ source: slug, from: livello, ...variazione })),
    situationDeltas: forse(deltaPerProva),
    // piano.ts usa padStart(2). La classe si controlla nelle invarianti,
    // l'esistenza dell'id sul piano intero in numeri.cert.test.ts.
    situationDeltasByCharacter: forse(mappa(/^[a-z][a-z-]*-\d{2,}$/, deltaPerProva, true)),
    classArchetypes: elenco(oggetto({
        name: nome,
        slug,
        id: foundryId,
        source: nome,
        remaster: booleano,
        forcedFeats: elenco(talentoObbligato),
        slotModifier: oggetto({ perRank: intero(-3, 3), cantrips: intero(-3, 3) }),
        /** Massimo di slot per rango, dopo `slotModifier`. */
        slotCap: forse(intero(1, 5)),
        effects: elenco(nome),
        suppresses: forse(elenco(slug)),
        rankOverlay: forse(gradiASoglie),
        trainedSkills: forse(oggetto({ fixed: elenco(abilita, { min: 1 }), note: forse(nome) })),
        /** Gruppi d'arma che prendono, insieme, i privilegi che altrimenti ne fanno scegliere uno. */
        weaponGroups: forse(elenco(slug, { min: 1 })),
        grants: forse(elenco(oggetto({ level: livello, type: uno('feat'), name: nome, slug, id: foundryId }))),
        choices: forse(elenco(oggetto({ level: livello, what: nome, count: intero(1, 5), options: elenco(nome, { min: 2 }) }))),
        additionalClassFeats: forse(elenco(talentoAggiuntivo)),
        archetypeFeats: forse(elenco(talentoRef)),
    })),
    excludedClassArchetypes: elenco(oggetto({ slug, reason: nome })),
    interpretations: elenco(oggetto({
        path: nome,
        value: ((v, p, e) => { if (typeof v !== 'number') nome(v, p, e); }) as Schema<number | string>,
        alternative: ((v, p, e) => { if (typeof v !== 'number') nome(v, p, e); }) as Schema<number | string>,
        reason: nome,
        commonOnlyAtLevel20: forse(intero(0, 500)),
    })),
    choiceLists: oggetto({
        instincts: forse(elenco(slug)),
        bloodlines: forse(elenco(slug)),
        animals: forse(mappa(chiaveVariante, elenco(nome, { min: 1 }), true)),
        elements: forse(mappa(chiaveVariante, elenco(slug, { min: 1 }), true)),
        dragons: forse(mappa(chiaveVariante, oggetto({ tradition: tradizione, damage: slug }), true)),
        wyrmblessedDragons: forse(mappa(chiaveVariante, slug, true)),
        elementalistFocusSpells: forse(mappa(chiaveVariante, oggetto({ initial: magiaDiRango, advanced: magiaDiRango }), true)),
        rackets: forse(elenco(slug)),
        muses: forse(elenco(slug)),
        doctrines: forse(elenco(slug)),
        arcaneSchools: forse(elenco(slug)),
        arcaneTheses: forse(elenco(oggetto({ name: nome, slug, id: foundryId, effect: nome }))),
        huntersEdges: forse(elenco(slug)),
        weaponGroups: forse(elenco(slug)),
        styles: forse(elenco(slug)),
        ways: forse(elenco(slug)),
        methodologies: forse(elenco(slug)),
        deities: forse(elenco(divinita)),
        domains: forse(elenco(dominio)),
        eldritchDedications: forse(elenco(oggetto({ slug, id: foundryId, ability: elenco(caratteristica, { min: 1 }) }))),
        debilitations: forse(elenco(oggetto({ key: slug, effect: nome, requires: oNullo(requisito) }))),
        focusSpellFeats: forse(elenco(insegna)),
        compositionCantripFeats: forse(elenco(insegna)),
    }),
    slotArrayOrder: forse(nome),
});
export type TabellaClasse = Infer<typeof tabellaClasse>;

// --- Valori comuni e talenti -----------------------------------------------------------------------------------------------

const formula = oggetto({ formula: nome, note: forse(nome), source: nome });
export const FORMULE = ['maxHP', 'armorClass', 'perception', 'fortitude', 'reflex', 'will', 'skill', 'statisticDC', 'classDC',
    'spellDC', 'spellAttack', 'meleeAttack', 'rangedAttack', 'meleeDamage', 'rangedDamage', 'halfLevelRank',
    'attributeBoost'] as const;
const conteggio = oggetto({ all: intero(0, 500), remaster: intero(0, 500) });
const RANGHI = ['cantrip', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'] as const;

const tabellaComune = oggetto({
    schemaVersion: uno(1),
    proficiencyBonus: formula,
    formulas: oggetto(Object.fromEntries(FORMULE.map((f) => [f, formula])) as Record<(typeof FORMULE)[number], typeof formula>),
    alreadyTrained: oggetto({ class: nome, sources: nome, dedications: nome }),
    skills: elenco(abilita, { esatte: ABILITA.length }),
    loreNote: nome,
    attributes: elenco(caratteristica, { esatte: CARATTERISTICHE.length }),
    occultSpellLists: oggetto({
        filter: nome,
        countByRank: oggetto(Object.fromEntries(RANGHI.map((r) => [r, conteggio])) as Record<(typeof RANGHI)[number], typeof conteggio>),
        note: nome,
    }),
});
export type TabellaComune = Infer<typeof tabellaComune>;

const voceTalento = oggetto({
    slug,
    id: foundryId,
    level: livello,
    remaster: booleano,
    rarity: forse(uno('common', 'uncommon', 'rare', 'unique')),
    prerequisites: elenco(nome),
    delta: elenco(oggetto({
        stat: ((v, p, e) => {
            if (!statisticaNota(v)) segnala(e, p, `valore non ammesso ${JSON.stringify(v)}`);
        }) as Schema<string>,
        value: nome,
        cap: forse(intero(1, 10)),
        note: forse(nome),
        rank: forse(intero(1, 10)),
        /** Slot in più che accettano solo certi incantesimi: quali. */
        restricted: forse(nome),
    })),
    trainedSkills: elenco(oggetto({
        skill: ((v, p, e) => {
            if (!abilitaDiVoceNota(v)) segnala(e, p, `valore non ammesso ${JSON.stringify(v)}`);
        }) as Schema<string>,
        // Un talento dà «addestrato»: nessuna voce del perimetro concede di più.
        rank: uno(1),
        // Player Core p. 225: una Sapienza già addestrata si sostituisce solo con un'altra Sapienza.
        alreadyTrained: uno('another skill of your choice', 'another Lore of your choice', 'not stated'),
    })),
    added: elenco(oggetto({ type: uno(...TIPI_RIGA), name: nome, slug: forse(slug) })),
    choices: elenco(oggetto({
        what: nome,
        when: forse(nome),
        count: forse(intero(1, 40)),
        countByLevel: forse(mappa(LIVELLI, intero(1, 40), true)),
        filter: forse(nome),
        options: forse(elenco(nome, { min: 1 })),
    })),
    situational: elenco(oggetto(variazione)),
    divergence: forse(nome),
    expectedPrerequisites: forse(elenco(nome)),
});
export type VoceTalento = Infer<typeof voceTalento>;
const fileTalenti = oggetto({ schemaVersion: uno(1), feats: elenco(voceTalento) });

// --- Invarianti che la forma non dice ----------------------------------------------------------------------------------------

/** Campi di `state` che o ci sono a tutti i livelli (per chi ne ha diritto) o non ci sono mai. */
const SOLO_INCANTATORI = ['cantrips', 'cantripRank', 'slots'] as const;
/** Posti liberi, senza contare una seconda volta i doni. */
export function repertorioLibero(stato: TabellaClasse['levels'][number]['state']) {
    return stato.repertoireBeforeMuse ?? stato.repertoireBeforeBloodline;
}
/** Chi prepara gli incantesimi (Chierico) non ha repertorio né incantesimi distintivi. */
const spontaneo = (t: TabellaClasse): boolean => t.base.spellcasting?.type.startsWith('spontaneous') ?? false;
const haPrivilegio = (t: TabellaClasse, slugPrivilegio: string): boolean =>
    t.levels.some((l) => l.gains.features.some((f) => f.slug === slugPrivilegio));

function ripetuti(valori: string[], percorso: (i: number) => string, errori: string[]): void {
    valori.forEach((v, i) => {
        if (valori.indexOf(v) !== i) segnala(errori, percorso(i), `ripetuto: ${v}`);
    });
}

/** `talenti/<slug>.<campo>`: il campo è un percorso come gli altri, da risolvere sulla voce. */
const PERCORSO_DI_TALENTO = /^talenti\/([a-z0-9-]+)\.(.+)$/;
const SELETTORE = String.raw`\[(?:\d+(?:\.\.\d+)?|[a-z0-9-]*)\]`;
/** Un segmento comincia con una lettera o una cifra (le chiavi di `rankOverlay` e `countByLevel` sono livelli: `medium.13`). */
const SEGMENTO = String.raw`[A-Za-z0-9][\w-]*(?:${SELETTORE})?`;
const PERCORSO = new RegExp(`^${SEGMENTO}(?:\\.${SEGMENTO})*$`);

/**
 * Il percorso di un'interpretazione (`levels[18..19].state.x`, `subclasses[slug].grants.tipo`) deve essere scritto per intero
 * secondo la grammatica e portare a qualcosa: `[]` basta che un elemento arrivi in fondo, `[n..m]` vuole tutti i livelli del
 * tratto, `[slug]` l'elemento con quello slug.
 */
function raggiunge(radice: unknown, percorso: string): boolean {
    if (!PERCORSO.test(percorso)) return false;
    const scendi = (nodo: unknown, segmenti: string[]): boolean => {
        if (!segmenti.length) return true;
        const [segmento, ...resto] = segmenti;
        const [, chiave, selettore] = /^([^[]+)(?:\[([^\]]*)\])?$/.exec(segmento)!;
        const figli: unknown[] = Array.isArray(nodo)
            ? nodo.filter((x) => eOggetto(x) && (x.type === chiave || x.slug === chiave))
            : eOggetto(nodo) && Object.hasOwn(nodo, chiave) ? [nodo[chiave]] : [];
        if (selettore === undefined) return figli.some((f) => scendi(f, resto));
        return figli.some((lista) => {
            if (!Array.isArray(lista)) return false;
            if (selettore === '') return lista.some((x) => scendi(x, resto));
            const indici = /^(\d+)(?:\.\.(\d+))?$/.exec(selettore);
            if (indici) {
                const primo = Number(indici[1]);
                const ultimo = Number(indici[2] ?? indici[1]);
                return primo <= ultimo && ultimo < lista.length && lista.slice(primo, ultimo + 1).every((x) => scendi(x, resto));
            }
            return lista.some((x) => eOggetto(x) && x.slug === selettore && scendi(x, resto));
        });
    };
    return scendi(radice, percorso.match(new RegExp(SEGMENTO, 'g'))!);
}

const SCAMBIO = 'swap one spell or cantrip of the repertoire for another of the same rank';
/** Da dove si sceglie ciò che si sceglie: la scelta e la sua fonte vanno insieme (`undefined`: nessuna fonte). */
const FONTE_DELLA_SCELTA: Record<(typeof COSA_SI_SCEGLIE)[number], readonly (string | undefined)[]> = {
    'arcane school': ['arcane schools'],
    'arcane thesis': ['arcane theses'],
    'hunters edge': ['hunters edges'],
    instinct: ['instincts'], bloodline: ['bloodlines'],
    '10th-rank spells': ['common bloodline tradition 10th-rank spells', 'common occult 10th-rank spells'],
    '1st-rank spells': ['accessible bloodline tradition spells', 'common occult spells, or other occult spells you have access to'],
    cantrips: ['accessible bloodline tradition cantrips', 'common occult cantrips, or other occult cantrips you have access to'],
    'class skill': ['acrobatics or athletics'],
    'debilitation (in play)': ['debilitations'],
    deity: ['deities'],
    'divine font': ['fonts of the deity'],
    doctrine: ['doctrines'],
    'fighter feat (daily)': ['fighter feats up to 8th level', 'fighter feats up to 14th level'],
    keyAbility: ['dex or racket option', 'class key attributes'],
    muse: ['muses'],
    racket: ['rackets'],
    sanctification: ['sanctification of the deity (or none)'],
    'signature spells': ['one per accessible rank', 'new rank'],
    [SCAMBIO]: [undefined],
    trainedSkills: ['any skill or Lore'],
    'weapon group': ['weapon groups'],
    style: ['styles'],
    'additional skill increase': ['acrobatics or style skill'],
    'restricted skill feat': ['acrobatics or style skill', 'Intelligence, Wisdom, Charisma or methodology skill'],
    way: ['ways'], methodology: ['methodologies'],
};
/** Le scelte che si fanno da un elenco di `choiceLists`. */
const ELENCO_DELLA_SCELTA = {
    'arcane school': 'arcaneSchools', 'arcane thesis': 'arcaneTheses', 'hunters edge': 'huntersEdges',
    instinct: 'instincts', bloodline: 'bloodlines', muse: 'muses', racket: 'rackets', doctrine: 'doctrines', deity: 'deities', 'weapon group': 'weaponGroups',
    'debilitation (in play)': 'debilitations', style: 'styles', way: 'ways', methodology: 'methodologies',
} as const;
/** Le scelte che porta un privilegio, al livello in cui arriva: una per ciascuno. */
const SCELTA_DEL_PRIVILEGIO: Record<string, readonly (typeof COSA_SI_SCEGLIE)[number][]> = {
    instinct: ['instinct'], bloodline: ['bloodline'],
    'arcane-school': ['arcane school'],
    'arcane-thesis': ['arcane thesis'],
    'hunters-edge': ['hunters edge'],
    'deity-cleric': ['deity', 'sanctification'],
    'divine-font': ['divine font'],
    'fighter-weapon-mastery': ['weapon group'],
    'weapon-legend': ['weapon group'],
    'combat-flexibility': ['fighter feat (daily)'],
    'improved-flexibility': ['fighter feat (daily)'],
    'swashbucklers-style': ['style'],
    'gunslingers-way': ['way'],
    methodology: ['methodology'],
};
/**
 * Le scelte che un privilegio ripete a più livelli, oltre a quello in cui arriva. Il talento vincolato occupa il posto di abilità
 * già contato in `gains.feats.skill`, l'aumento si somma a quello ordinario.
 */
const SCELTE_RICORRENTI: Record<string, { livelli: readonly number[]; cosa: readonly (typeof COSA_SI_SCEGLIE)[number][] }> = {
    'stylish-tricks': { livelli: [3, 7, 15], cosa: ['additional skill increase', 'restricted skill feat'] },
    'skillful-lessons': { livelli: [3, 5, 7, 9, 11, 13, 15, 17, 19], cosa: ['restricted skill feat'] },
};
/** Il tetto di livello del talento giornaliero in più di ogni privilegio, e la fonte che lo dice. */
const FLESSIBILITA = { 'combat-flexibility': 8, 'improved-flexibility': 14 } as const;
const DA_INCANTATORE: readonly string[] = ['10th-rank spells', '1st-rank spells', 'cantrips', 'signature spells', SCAMBIO];

/** I numeri delle scelte ripetono repertorio, trucchetti, distintivi, abilità e debilitazioni: devono combaciare. */
function invariantiScelte(t: TabellaClasse, errori: string[]): void {
    const incantatore = t.base.spellcasting !== undefined;
    // Le scelte che devono esserci: la sottoclasse e, se qualcuna la varia, la caratteristica al 1°; le debilitazioni dove
    // arrivano Debilitating Strike (una) e Double Debilitation (due).
    const sottoclasseDaScegliere = t.subclassTag?.split('-').slice(1).join(' ');
    if ((t.subclassTag === undefined) !== (t.subclasses.length === 0)) segnala(errori, 'subclassTag', 'va con almeno una sottoclasse');
    const sottoclasseVariaLaCaratteristica = t.subclasses.some((s) => s.keyAbilityOptions !== undefined);
    const variaLaCaratteristica = sottoclasseVariaLaCaratteristica || t.base.keyAbility.length > 1;
    const abilitaAl1 = `${t.base.trainedSkills.additionalBeforeInt}+Int` + t.subclasses
        .filter((s) => s.trainedSkills?.additionalBeforeInt !== undefined)
        .map((s) => ` (${s.name} ${s.trainedSkills!.additionalBeforeInt}+Int)`)
        .join('');
    const perLinea = t.base.spellcasting?.tradition === 'bloodline';
    const liberi = Array<number>(10).fill(0);
    let trucchetti = perLinea ? 1 : 0;
    let distintivi = 0;

    t.levels.forEach((riga, i) => {
        const p = `levels[${i}]`;
        // Facoltativo può essere solo lo scambio (controllato sotto): ogni altra scelta conta sempre.
        const scelte = riga.gains.choices;
        const numero = (cosa: string) => scelte.filter((c) => c.what === cosa).reduce((somma, c) => somma + Number(c.count), 0);
        const confronta = (cosa: string, ora: number | string, giusto: number | string) => {
            if (ora !== giusto) segnala(errori, `${p}.gains.choices`, `${cosa}: atteso ${giusto}, trovato ${ora}`);
        };

        for (const [rango, cosa] of [[1, '1st-rank spells'], [10, '10th-rank spells']] as const) {
            const primo = t.levels.findIndex((l) => l.gains.repertoire?.rank === rango);
            confronta(cosa, numero(cosa), i === primo ? riga.gains.repertoire!.count : 0);
        }
        confronta('cantrips', numero('cantrips'), riga.gains.repertoire?.cantrips ?? 0);
        const abilita = scelte.filter((c) => c.what === 'trainedSkills').map((c) => c.count).join(' e ');
        confronta('trainedSkills', abilita, riga.level === 1 ? abilitaAl1 : '');
        const al1 = riga.level === 1 ? 1 : 0;
        for (const cosa of ['muse', 'racket', 'doctrine']) confronta(cosa, numero(cosa), cosa === sottoclasseDaScegliere ? al1 : 0);
        confronta('keyAbility', numero('keyAbility'), variaLaCaratteristica ? al1 : 0);
        confronta('class skill', numero('class skill'), t.base.trainedSkills.chooseOne ? al1 : 0);
        const arriva = (slugPrivilegio: string) => riga.gains.features.some((f) => f.slug === slugPrivilegio);
        for (const cosa of new Set(Object.values(SCELTA_DEL_PRIVILEGIO).flat())) {
            confronta(cosa, numero(cosa), Object.keys(SCELTA_DEL_PRIVILEGIO).filter((p) => arriva(p) && SCELTA_DEL_PRIVILEGIO[p].includes(cosa)).length);
        }
        for (const cosa of ['additional skill increase', 'restricted skill feat'] as const) {
            confronta(cosa, numero(cosa), Object.entries(SCELTE_RICORRENTI)
                .filter(([nome, r]) => haPrivilegio(t, nome) && r.cosa.includes(cosa) && r.livelli.includes(riga.level)).length);
        }
        if (numero('restricted skill feat') > riga.gains.feats.skill) segnala(errori, `${p}.gains.feats.skill`, 'manca il posto del talento vincolato');
        // Il talento giornaliero dice fino a che livello si può prendere, e lo stato lo ripete.
        for (const c of scelte.filter((x) => x.what === 'fighter feat (daily)')) {
            const tetto = arriva('improved-flexibility') ? FLESSIBILITA['improved-flexibility'] : FLESSIBILITA['combat-flexibility'];
            confronta('fighter feat (daily)', c.from ?? '', `fighter feats up to ${tetto}th level`);
        }
        for (const c of scelte.filter((x) => x.what === 'keyAbility' && x.from)) {
            confronta('keyAbility', c.from!, sottoclasseVariaLaCaratteristica ? 'dex or racket option' : 'class key attributes');
        }
        confronta('debilitation (in play)', numero('debilitation (in play)'),
            arriva('double-debilitation') ? 2 : arriva('debilitating-strike') ? 1 : 0);

        // Uno scambio a ogni livello dopo il primo in cui il repertorio cresce: non ripetibile e mai obbligatorio.
        confronta(SCAMBIO, numero(SCAMBIO), riga.gains.repertoire && riga.level >= 2 ? 1 : 0);
        riga.gains.choices.forEach((c, j) => {
            const cp = `${p}.gains.choices[${j}]`;
            const tutte = FONTE_DELLA_SCELTA[c.what];
            const fonti = tutte.some(f => f?.includes('bloodline tradition'))
                ? tutte.filter(f => !!f?.includes('bloodline tradition') === perLinea) : tutte;
            if (!fonti.includes(c.from)) {
                segnala(errori, `${cp}.from`, `atteso ${fonti.filter(Boolean).join(' oppure ') || 'nessuna fonte'}, trovato ${c.from}`);
            }
            if ((c.optional === true) !== (c.what === SCAMBIO)) {
                segnala(errori, `${cp}.optional`, c.what === SCAMBIO ? 'lo scambio è facoltativo' : 'solo lo scambio è facoltativo');
            }
            if (!incantatore && DA_INCANTATORE.includes(c.what)) segnala(errori, `${cp}.what`, `${c.what}: solo per chi lancia incantesimi`);
        });
        if (!spontaneo(t) && riga.gains.repertoire) segnala(errori, `${p}.gains.repertoire`, 'di troppo');

        trucchetti += riga.gains.repertoire?.cantrips ?? 0;
        const nuovi = riga.gains.repertoire;
        if (nuovi) liberi[nuovi.rank - 1] += nuovi.count;
        if (perLinea) {
            liberi.forEach((totale, n) => {
                if (riga.state.repertoireBeforeBloodline?.[n] !== totale) segnala(errori, `${p}.state.repertoireBeforeBloodline[${n}]`, `atteso ${totale}`);
            });
        }
        // Gli incantesimi distintivi: al primo livello uno per ogni rango accessibile, poi uno per ogni rango nuovo.
        if (numero('signature spells') > 0) {
            const primo = distintivi === 0;
            const fonteGiusta = primo ? 'one per accessible rank' : 'new rank';
            // Tutte le righe di questo livello vengono dalla fonte giusta (una riga «uno per rango» e una «nuovo rango» non si sommano).
            const tutteGiuste = scelte.filter((c) => c.what === 'signature spells').every((c) => c.from === fonteGiusta);
            if (!tutteGiuste || numero('signature spells') !== (primo ? riga.gains.repertoire?.rank : 1)) {
                segnala(errori, `${p}.gains.choices`, 'signature spells: il primo livello ne dà uno per ogni rango accessibile («one per accessible rank»), i successivi uno per rango nuovo («new rank»)');
            }
        }
        distintivi += numero('signature spells');
        if (!spontaneo(t)) return;
        if (riga.state.cantrips !== trucchetti) segnala(errori, `${p}.state.cantrips`, `atteso ${trucchetti}`);
        if (riga.state.signatureSpells !== distintivi) segnala(errori, `${p}.state.signatureSpells`, `atteso ${distintivi}`);
    });

    // Una scelta obbligatoria vuole il suo elenco da cui scegliere.
    for (const [cosa, elencoDelleScelte] of Object.entries(ELENCO_DELLA_SCELTA)) {
        const usata = t.levels.some((l) => l.gains.choices.some((c) => c.what === cosa));
        const voci = (t.choiceLists as Record<string, unknown[] | undefined>)[elencoDelleScelte];
        if (usata && !voci?.length) segnala(errori, `choiceLists.${elencoDelleScelte}`, `serve alla scelta ${cosa}`);
    }

    const sottoclasseAl = t.levels.find((l) => l.gains.choices.some((c) => sottoclasseDaScegliere === c.what))?.level;
    t.subclasses.forEach((s, i) => {
        s.choices?.forEach((c, j) => {
            if (c.level !== sottoclasseAl) segnala(errori, `subclasses[${i}].choices[${j}].level`, `atteso ${sottoclasseAl}`);
        });
        // La divinità si sceglie una volta, e solo se da lei viene un'abilità.
        const divinita = (s.choices ?? []).filter((c) => c.what === 'deity').length;
        if (divinita !== (s.trainedSkills?.deityDivineSkill !== undefined ? 1 : 0)) {
            segnala(errori, `subclasses[${i}].choices`, 'serve una sola scelta della divinità, e solo con l\'abilità della divinità');
        }
        const abilita = [...(s.trainedSkills?.fixed ?? []), ...(s.trainedSkills?.chooseOne ?? [])];
        ripetuti(abilita, () => `subclasses[${i}].trainedSkills`, errori);
        // Empirismo offre «any Intelligence skill», Società compresa: un doppione si cambia con un'altra abilità.
        if (!s.trainedSkills?.replaceBase && !/Replace duplicate training/.test(s.trainedSkills?.note ?? '')) {
            for (const x of s.trainedSkills?.chooseOne ?? []) {
                if ((t.base.trainedSkills.fixed as string[]).includes(x)) segnala(errori, `subclasses[${i}].trainedSkills.chooseOne`, `già concessa dalla classe: ${x}`);
            }
        }
        // Le concessioni arrivano quando si sceglie la sottoclasse; una concessione da elenco vuole l'elenco.
        const p = 'subclasses[' + i + ']';
        if (t.base.spellcasting?.tradition === 'bloodline') invariantiLinea(s, p, errori);
        if (t.choiceLists.instincts) {
            if (!s.rage) segnala(errori, p, 'manca Ira');
            for (const d of [s.rage?.damage, s.rage?.againstCaster]) {
                if (d && !(d[1] < d[7] && d[7] < d[15])) segnala(errori, p, 'danni Ira non crescenti');
            }
            if (!!s.bonusClassFeat !== (s.slug === 'fury-instinct')) segnala(errori, p, 'talento bonus di Furia');
            if (s.bonusClassFeat) {
                const b = s.bonusClassFeat;
                if (b.level !== 1 || b.maxLevel !== 1 || new Set(b.options).size !== 6 || b.options.length !== 6) segnala(errori, p, 'scelte di Furia');
            }
        }
        s.grants.forEach((g, j) => {
            // Una concessione più tarda deve dire quale privilegio della sottoclasse la dà.
            const privilegio = s.features?.find((f) => f.slug === g.feature)
                ?? t.levels.find((l) => l.gains.features.some((f) => f.slug === g.feature));
            if (g.feature && !privilegio) segnala(errori, `subclasses[${i}].grants[${j}].feature`, `privilegio sconosciuto: ${g.feature}`);
            const rango = g.type === 'repertoireSpell' ? g.rank : undefined;
            const daRango = rango !== undefined ? t.levels.find(l => rango === 0 ? l.state.cantrips : l.state.slots?.[rango - 1])?.level : undefined;
            const daTalento = g.when === 'advanced-bloodline' ? 6 : g.when === 'greater-bloodline' ? 10 : undefined;
            const giusto = privilegio?.level ?? daTalento ?? daRango ?? sottoclasseAl;
            if (g.level !== giusto) segnala(errori, `subclasses[${i}].grants[${j}].level`, `atteso ${giusto}`);
            if (g.choiceList && !t.choiceLists[g.choiceList]?.length) {
                segnala(errori, `subclasses[${i}].grants[${j}].choiceList`, `${g.choiceList} senza elenco`);
            }
        });
    });
    if (t.choiceLists.eldritchDedications?.length && !t.subclasses.some((s) => s.grants.some((g) => g.choiceList === 'eldritchDedications'))) {
        segnala(errori, 'choiceLists.eldritchDedications', 'nessuna concessione la usa');
    }
}

function invariantiLinea(s: TabellaClasse['subclasses'][number], p: string, errori: string[]) {
    const errore = (motivo: string) => segnala(errori, p, motivo);
    if (!s.tradition) errore('tradizione assente');
    const varianti = Object.keys(s.variants ?? {});
    if (s.tradition === 'exemplar') {
        const abilita = { arcane: 'arcana', divine: 'religion', occult: 'occultism', primal: 'nature' };
        for (const tradizione of Object.keys(abilita)) {
            if (s.variants?.[tradizione]?.tradition !== tradizione) errore('manca esemplare ' + tradizione);
        }
        for (const [k, v] of Object.entries(s.variants ?? {})) {
            if (!v.tradition || v.skill !== abilita[v.tradition] || !s.trainedSkills?.chooseOne?.includes(v.skill!)) errore('abilità esemplare ' + k);
        }
    }
    const focus = s.grants.filter(g => g.type === 'focusSpell');
    const attesi = [[1, undefined], [6, 'advanced-bloodline'], [10, 'greater-bloodline']] as const;
    if (focus.length !== attesi.length || attesi.some(([l, quando]) => !focus.some(g => g.level === l && g.when === quando))) {
        errore('livello o condizione dei focalizzati');
    }
    const doni = s.grants.filter(g => g.type === 'repertoireSpell');
    if (doni.length + focus.length !== s.grants.length || doni.some(g => g.when && !varianti.includes(g.when))) errore('concessione o variante sconosciuta');
    for (const k of varianti.length ? varianti : ['']) {
        const ramo = doni.filter(g => !g.when || g.when === k);
        if (ramo.length !== 10 || new Set(ramo.map(g => g.id)).size !== 10) errore('attesi dieci doni distinti ' + k);
        for (let rango = 0; rango < 10; rango++) {
            if (!ramo.some(g => g.rank === rango && g.level === Math.max(1, 2 * rango - 1))) errore('manca dono di rango ' + rango + ' ' + k);
        }
    }
}

/** I campi di `state` che stanno a tutti i livelli se la classe prende quel privilegio, e mai altrimenti. */
const STATO_DEL_PRIVILEGIO = [
    ['guardianArmor', 'guardians-armor'], ['guardianReactions', 'guardians-techniques'],
    ['preciseStrike', 'precise-strike'], ['stylishCombatant', 'stylish-combatant'],
    ['firearmsAndCrossbows', 'slingers-precision'], ['slingersPrecision', 'slingers-precision'], ['oneShotOneKill', 'gunslingers-way'],
    ['strategicStrike', 'strategic-strike'], ['investigation', 'on-the-case'],
] as const;

/** Una concessione di classe arriva con il suo privilegio, al suo livello. */
function invariantiConcessioni(t: TabellaClasse, errori: string[]): void {
    t.classGrants?.forEach((g, i) => {
        const arriva = t.levels.find((l) => l.gains.features.some((f) => f.slug === g.feature))?.level;
        if (arriva === undefined) segnala(errori, `classGrants[${i}].feature`, `privilegio sconosciuto: ${g.feature}`);
        else if (arriva !== g.level) segnala(errori, `classGrants[${i}].level`, `atteso ${arriva}`);
    });
    ripetuti((t.classGrants ?? []).map((g) => `${g.type} ${g.slug}`), (i) => `classGrants[${i}]`, errori);
}

function invariantiClasse(t: TabellaClasse, errori: string[]): void {
    invariantiScelte(t, errori);
    invariantiConcessioni(t, errori);
    const domini: Record<string, Set<string>> = {
        condizione: CONDIZIONI, iniziativa: new Set(ABILITA),
        debilitazione: new Set(t.choiceLists.debilitations?.map(d => d.key === 'weakness' ? 'weakness-vicious' : d.key)),
    };
    const validaProve = (dove: string, prove: NonNullable<TabellaClasse['situationDeltas']>) => {
        for (const nome of Object.keys(prove)) {
            const tipo = nome.slice(0, nome.indexOf('/'));
            if (domini[tipo] && !domini[tipo].has(nome.slice(tipo.length + 1)))
                segnala(errori, di(dove, nome), 'situazione sconosciuta');
        }
    };
    validaProve('situationDeltas', t.situationDeltas ?? {});
    for (const [id, prove] of Object.entries(t.situationDeltasByCharacter ?? {})) {
        const dove = 'situationDeltasByCharacter.' + id;
        if (id.slice(0, id.lastIndexOf('-')) !== t.class.slug) segnala(errori, dove, 'copione di altra classe');
        validaProve(dove, prove);
    }
    const incantatore = t.base.spellcasting !== undefined;
    // L'Attacco Furtivo c'è in `state` a ogni livello se, e solo se, la classe prende il privilegio.
    const furtivo = t.levels.some((l) => l.gains.features.some((f) => f.slug === 'sneak-attack'));
    t.levels.forEach((riga, i) => {
        const p = `levels[${i}]`;
        if (riga.level !== i + 1) segnala(errori, `${p}.level`, `atteso ${i + 1}`);
        const stato = riga.state;
        if (stato.classHP !== t.base.hpPerLevel * riga.level) {
            segnala(errori, `${p}.state.classHP`, `atteso ${t.base.hpPerLevel * riga.level}`);
        }
        const presente = (chiave: keyof typeof stato, serve: boolean) => {
            if (serve && stato[chiave] === undefined) segnala(errori, `${p}.state.${chiave}`, 'manca');
            if (!serve && stato[chiave] !== undefined) segnala(errori, `${p}.state.${chiave}`, 'di troppo');
        };
        for (const chiave of SOLO_INCANTATORI) presente(chiave, incantatore);
        presente('signatureSpells', spontaneo(t));
        const perLinea = t.base.spellcasting?.tradition === 'bloodline';
        presente('repertoireBeforeBloodline', perLinea);
        presente('repertoireBeforeMuse', spontaneo(t) && !perLinea);
        presente('divineFont', haPrivilegio(t, 'divine-font'));
        presente('wardenRank', haPrivilegio(t, 'ranger-expertise'));
        presente('drainRanks', haPrivilegio(t, 'arcane-bond'));
        presente('curriculumSlots', haPrivilegio(t, 'arcane-school'));
        presente('spellbook', haPrivilegio(t, 'wizard-spellcasting'));
        if (stato.spellbook) {
            const nuove = riga.gains.spellbook;
            if (!nuove) segnala(errori, `${p}.gains.spellbook`, 'manca');
            else for (const k of Object.keys(nuove) as (keyof typeof nuove)[]) {
                const totale = (t.levels[i - 1]?.state.spellbook?.[k] ?? 0) + nuove[k];
                if (stato.spellbook[k] !== totale) segnala(errori, `${p}.state.spellbook.${k}`, `atteso ${totale}`);
            }
        } else if (riga.gains.spellbook) segnala(errori, `${p}.gains.spellbook`, 'di troppo');
        presente('weaponGroup', haPrivilegio(t, 'fighter-weapon-mastery'));
        presente('combatFlexibility', haPrivilegio(t, 'combat-flexibility'));
        if (stato.combatFlexibility) {
            const giusta = Object.entries(FLESSIBILITA)
                .filter(([slugPrivilegio]) => t.levels.some((l) => l.level <= riga.level && l.gains.features.some((f) => f.slug === slugPrivilegio)))
                .map(([, tetto]) => tetto).join();
            if (stato.combatFlexibility.join() !== giusta) segnala(errori, `${p}.state.combatFlexibility`, `atteso [${giusta}]`);
        }
        for (const [chiave, fonte] of STATO_DEL_PRIVILEGIO) presente(chiave, haPrivilegio(t, fonte));
        if (stato.guardianArmor && stato.guardianArmor.physical !== 1 + Math.floor(riga.level / 2)) {
            segnala(errori, `${p}.state.guardianArmor.physical`, `atteso ${1 + Math.floor(riga.level / 2)}`);
        }
        if (stato.preciseStrike && stato.preciseStrike.finisher !== `${stato.preciseStrike.strike}d6`) {
            segnala(errori, `${p}.state.preciseStrike.finisher`, `atteso ${stato.preciseStrike.strike}d6`);
        }
        presente('focusPoints', t.base.focus !== undefined);
        presente('sneakAttack', furtivo);
        if (riga.gains.feats.class && !riga.gains.classFeatOptions) segnala(errori, `${p}.gains.classFeatOptions`, 'manca');
        if (!riga.gains.feats.class && riga.gains.classFeatOptions) segnala(errori, `${p}.gains.classFeatOptions`, 'di troppo');

        const prima = t.levels[i - 1]?.state;
        if (!prima) return;
        const nonScende = (dove: string, ora: number | undefined, precedente: number | undefined) => {
            if (ora !== undefined && precedente !== undefined && ora < precedente) segnala(errori, `${p}.state.${dove}`, 'scende');
        };
        for (const c of COMPETENZE) nonScende(`ranks.${c}`, stato.ranks[c], prima.ranks[c]);
        nonScende('maxSkillRank', stato.maxSkillRank, prima.maxSkillRank);
        nonScende('sneakAttack', stato.sneakAttack ? parseInt(stato.sneakAttack, 10) : undefined,
            prima.sneakAttack ? parseInt(prima.sneakAttack, 10) : undefined);
        nonScende('cantrips', stato.cantrips, prima.cantrips);
        nonScende('focusPoints', stato.focusPoints, prima.focusPoints);
        nonScende('divineFont.slots', stato.divineFont?.slots, prima.divineFont?.slots);
        nonScende('divineFont.rank', stato.divineFont?.rank, prima.divineFont?.rank);
        nonScende('weaponGroup', stato.weaponGroup?.simpleMartialUnarmed ?? 0, prima.weaponGroup?.simpleMartialUnarmed ?? 0);
        nonScende('weaponGroup', stato.weaponGroup?.advanced ?? 0, prima.weaponGroup?.advanced ?? 0);
        stato.slots?.forEach((n, rango) => nonScende(`slots[${rango}]`, n, prima.slots?.[rango]));
    });

    ripetuti(t.subclasses.map((s) => s.slug), (i) => `subclasses[${i}].slug`, errori);
    const privilegi = new Set(t.levels.flatMap((l) => l.gains.features.map((f) => f.slug)));
    t.subclasses.forEach((s, i) => {
        s.grants.forEach((g, j) => {
            if ((g.slug === undefined) !== (g.id === undefined)) segnala(errori, `subclasses[${i}].grants[${j}]`, 'slug e id vanno insieme');
            // Solo la concessione da elenco non ha un documento suo: ogni altra deve dire quale (e quindi poterlo confrontare).
            else if (g.slug === undefined && g.choiceList === undefined) segnala(errori, `subclasses[${i}].grants[${j}]`, 'serve slug e id');
        });
        s.suppresses?.forEach((x, j) => {
            if (!privilegi.has(x)) segnala(errori, `subclasses[${i}].suppresses[${j}]`, `privilegio sconosciuto: ${x}`);
        });
    });
    t.classArchetypes.forEach((a, i) => {
        a.suppresses?.forEach((x, j) => {
            if (!privilegi.has(x)) segnala(errori, `classArchetypes[${i}].suppresses[${j}]`, `privilegio sconosciuto: ${x}`);
        });
        a.weaponGroups?.forEach((x, j) => {
            if (!t.choiceLists.weaponGroups?.includes(x)) segnala(errori, `classArchetypes[${i}].weaponGroups[${j}]`, `gruppo sconosciuto: ${x}`);
        });
    });
    ripetuti((t.choiceLists.deities ?? []).map((d) => d.slug), (i) => `choiceLists.deities[${i}].slug`, errori);
    ripetuti((t.choiceLists.domains ?? []).map((d) => d.domain), (i) => `choiceLists.domains[${i}].domain`, errori);
    t.choiceLists.deities?.forEach((d, i) => d.domains.forEach((x, j) => {
        if (!t.choiceLists.domains?.some((y) => y.domain === x)) segnala(errori, `choiceLists.deities[${i}].domains[${j}]`, `dominio sconosciuto: ${x}`);
    }));
    const sottoclassi = new Set(t.subclasses.map((s) => s.slug));
    t.choiceLists.debilitations?.forEach((d, i) => {
        const r = d.requires;
        if (!r) return;
        const p = `choiceLists.debilitations[${i}].requires`;
        if ((r.slug === undefined) === (r.anyOf === undefined)) segnala(errori, p, 'serve slug oppure anyOf');
        if ((r.slug === undefined) !== (r.id === undefined)) segnala(errori, p, 'slug e id vanno insieme');
        for (const racket of r.racket?.split(' or ') ?? []) {
            if (!sottoclassi.has(racket)) segnala(errori, `${p}.racket`, `sottoclasse sconosciuta: ${racket}`);
        }
    });
    t.interpretations.forEach((x, i) => {
        // I percorsi `talenti/<slug>.<campo>` si risolvono sulle voci, non sulla tabella (validaRiferimenti).
        if (x.path.startsWith('talenti/')) {
            if (!PERCORSO_DI_TALENTO.test(x.path)) segnala(errori, `interpretations[${i}].path`, `percorso di talento incompleto: ${x.path}`);
        } else if (!raggiunge(t, x.path)) {
            segnala(errori, `interpretations[${i}].path`, `non porta a nulla: ${x.path}`);
        }
    });
}

/**
 * Quanto può dare al massimo un talento: 3 Punti Focalizzazione (Player Core), 10 trucchetti e uno slot (l'unico talento del
 * perimetro che ne dà è Perfect Encore, un solo slot di 10° rango: chi ne aggiungerà di più alza il limite con il testo davanti).
 */
const LIMITE_DEL_DELTA: Record<string, number | undefined> = { cantrips: 10, focusPoints: 3, spellSlots: 1 };
/** Due per Creed Magic, quattro per Spell Mastery (PC 205), uno per ciascun incantesimo scelto. */
const LIMITE_SLOT_RISERVATI = 4;

function invariantiTalenti(file: Infer<typeof fileTalenti>, errori: string[]): void {
    file.feats.forEach((voce, i) => {
        voce.delta.forEach((d, j) => {
            const p = `feats[${i}].delta[${j}].value`;
            if (d.restricted && d.stat !== 'spellSlots') segnala(errori, `feats[${i}].delta[${j}].restricted`, 'solo per gli slot');
            const massimo = d.restricted ? LIMITE_SLOT_RISERVATI : LIMITE_DEL_DELTA[d.stat];
            if (massimo !== undefined) {
                const piu = /^\+(\d+)$/.exec(d.value);
                const tetto = Math.min(d.cap ?? massimo, massimo);
                if (!piu) segnala(errori, p, 'atteso «+N»');
                else if (Number(piu[1]) < 1 || Number(piu[1]) > tetto) segnala(errori, p, `atteso fra +1 e +${tetto}`);
            }
            if (d.stat.startsWith('proficiency:') && !/^[1-4]$/.test(d.value)) segnala(errori, p, 'atteso un grado da 1 a 4');
        });
        voce.choices.forEach((c, j) => {
            if ((c.count === undefined) === (c.countByLevel === undefined)) {
                segnala(errori, `feats[${i}].choices[${j}]`, 'serve count oppure countByLevel, uno solo');
            }
            // Un conteggio per livello deve dire quanto si sceglie già al livello del talento.
            if (c.countByLevel && !Object.keys(c.countByLevel).some((livello) => Number(livello) <= voce.level)) {
                segnala(errori, `feats[${i}].choices[${j}].countByLevel`, 'manca il conteggio al livello del talento');
            }
        });
    });
}

/** Forma e, solo se la forma è giusta, invarianti: un controllo sugli invarianti di dati malformati andrebbe in eccezione. */
function valida<T>(schema: Schema<T>, invarianti: (dati: T, errori: string[]) => void) {
    return (dati: unknown): string[] => {
        const errori: string[] = [];
        schema(dati, '', errori);
        if (!errori.length) invarianti(dati as T, errori);
        return errori;
    };
}
export const validaTabellaClasse = valida(tabellaClasse, invariantiClasse);
export const validaTabellaComune = valida(tabellaComune, (t, errori) => {
    ripetuti(t.skills, (i) => `skills[${i}]`, errori);
    ripetuti(t.attributes, (i) => `attributes[${i}]`, errori);
});
export const validaFileTalenti = valida(fileTalenti, invariantiTalenti);

// --- Riferimenti fra le tabelle -------------------------------------------------------------------------------------------

/** Tipo storico dei contratti del pilota. Per le classi configurate usare ClasseAttesa. */
export type Classe = 'rogue' | 'bard';
/** Ordine stabile per piano, partizione CI e confronto finale. */
export type ClasseAttesa = keyof typeof classi;
export const CLASSI_ATTESE = Object.keys(classi) as ClasseAttesa[];

/** `slot`: talento imposto in uno slot di classe («as your 2nd-level class feat»), a quel livello lo slot deve esserci. */
interface Rimando { dove: string; slug: string; id?: string; level?: number; takenAt?: number; slot?: 'class' }

function rimandi(classe: ClasseAttesa, t: TabellaClasse): Rimando[] {
    const out: Rimando[] = [];
    const aggiungi = (dove: string, lista: readonly Omit<Rimando, 'dove'>[] | undefined) =>
        lista?.forEach((r, i) => out.push({ ...r, dove: `${classe}.${dove}[${i}]` }));
    t.subclasses.forEach((s, i) => {
        aggiungi(`subclasses[${i}].classFeats`, s.classFeats);
        aggiungi(`subclasses[${i}].bonusClassFeat.options`, s.bonusClassFeat?.options.map(slug => ({ slug, takenAt: s.bonusClassFeat?.maxLevel })));
        aggiungi(`subclasses[${i}].archetypeFeats`, s.archetypeFeats);
        aggiungi(`subclasses[${i}].forcedFeats`, s.forcedFeats);
        aggiungi(`subclasses[${i}].additionalClassFeats`, s.additionalClassFeats);
    });
    t.classArchetypes.forEach((a, i) => {
        aggiungi(`classArchetypes[${i}].forcedFeats`, a.forcedFeats);
        aggiungi(`classArchetypes[${i}].archetypeFeats`, a.archetypeFeats);
        aggiungi(`classArchetypes[${i}].additionalClassFeats`, a.additionalClassFeats);
    });
    aggiungi('choiceLists.eldritchDedications', t.choiceLists.eldritchDedications?.map(({ slug, id }) => ({ slug, id })));
    for (const lista of ['focusSpellFeats', 'compositionCantripFeats'] as const) {
        aggiungi(`choiceLists.${lista}`, t.choiceLists[lista]?.map((x) => ({ slug: x.feat, id: x.featId, level: x.level })));
    }
    t.choiceLists.debilitations?.forEach((d, i) => {
        const r = d.requires;
        for (const slug of r?.anyOf ?? (r?.slug ? [r.slug] : [])) {
            out.push({ dove: `${classe}.choiceLists.debilitations[${i}]`, slug, id: r!.slug ? r!.id : undefined, level: r!.level });
        }
    });
    return out;
}

export function validaRiferimenti(classi: Record<ClasseAttesa, TabellaClasse>, voci: VoceTalento[]): string[] {
    const errori: string[] = [];
    const perSlug = new Map(voci.map((v) => [v.slug, v]));
    voci.forEach((v, i) => {
        if (voci.findIndex((x) => x.slug === v.slug || x.id === v.id) !== i) segnala(errori, `talenti.${v.slug}`, 'voce ripetuta');
    });
    for (const classe of CLASSI_ATTESE) {
        const t = classi[classe];
        if (t.class.slug !== classe) segnala(errori, `${classe}.class.slug`, `atteso ${classe}`);
        for (const r of rimandi(classe, t)) {
            const voce = perSlug.get(r.slug);
            if (!voce) {
                segnala(errori, r.dove, `${r.slug} senza voce in talenti`);
                continue;
            }
            if (r.id !== undefined && r.id !== voce.id) segnala(errori, r.dove, `${r.slug}: _id diverso dalla voce`);
            if (r.level !== undefined && r.level !== voce.level) segnala(errori, r.dove, `${r.slug}: livello diverso dalla voce`);
            if (r.takenAt !== undefined && r.takenAt < voce.level) segnala(errori, r.dove, `${r.slug}: takenAt sotto il livello del talento`);
            if (r.slot === 'class' && !t.levels[r.level! - 1]?.gains.feats.class) {
                segnala(errori, r.dove, `${r.slug}: a quel livello non c'è un talento di classe`);
            }
        }
        t.subclasses.forEach((s, i) => {
            for (const lore of s.trainedSkills?.fixed.filter((x) => x.endsWith('-lore')) ?? []) {
                const concessa = s.grants.some((g) => g.type === 'feat' && g.slug !== undefined
                    && perSlug.get(g.slug)?.trainedSkills.some((x) => x.skill === abilitaCanonica(lore)));
                if (!concessa) {
                    segnala(errori, `${classe}.subclasses[${i}].trainedSkills.fixed`,
                        `${lore} senza un talento concesso che dia ${abilitaCanonica(lore)}`);
                }
            }
        });
        t.interpretations.forEach((x, i) => {
            const m = PERCORSO_DI_TALENTO.exec(x.path);
            if (m && !raggiunge(perSlug.get(m[1]), m[2])) segnala(errori, `${classe}.interpretations[${i}].path`, `non porta a nulla: ${x.path}`);
        });
    }
    return errori;
}

// --- Caricamento ----------------------------------------------------------------------------------------------------------

export interface Grezzo extends Record<ClasseAttesa, unknown> { comune: unknown; talenti: unknown[] }
export interface Atteso {
    classi: Record<ClasseAttesa, TabellaClasse>;
    comune: TabellaComune;
    /** Tutte le voci di `talenti/`, per slug: il nome del file non è la classe. */
    talenti: Map<string, VoceTalento>;
}

export const leggiJson = (percorso: string): unknown => JSON.parse(readFileSync(percorso, 'utf8'));
// Non `new URL('.', import.meta.url)`: nei file di prova con happy-dom Vite lo riscrive in un indirizzo http.
const cartella = dirname(fileURLToPath(import.meta.url));

export function leggiGrezzo(): Grezzo {
    const dir = join(cartella, 'atteso');
    return {
        ...Object.fromEntries(CLASSI_ATTESE.map(k => [k, leggiJson(join(dir, k + '.json'))])) as Record<ClasseAttesa, unknown>,
        comune: leggiJson(join(dir, 'comune.json')),
        talenti: readdirSync(join(dir, 'talenti'))
            .filter((f) => f.endsWith('.json'))
            .sort()
            .map((f) => leggiJson(join(dir, 'talenti', f))),
    };
}

/** Valida tutto e lancia con l'elenco completo degli errori. */
export function componiAtteso(grezzo: Grezzo): Atteso {
    const sotto = (dove: string, errori: string[]) => errori.map((e) => `${dove}.${e}`);
    let errori = [
        ...CLASSI_ATTESE.flatMap((classe) => sotto(classe, validaTabellaClasse(grezzo[classe]))),
        ...sotto('comune', validaTabellaComune(grezzo.comune)),
        ...grezzo.talenti.flatMap((f, i) => sotto(`talenti[${i}]`, validaFileTalenti(f))),
    ];
    const classi = Object.fromEntries(CLASSI_ATTESE.map((classe) => [classe, grezzo[classe]])) as Record<ClasseAttesa, TabellaClasse>;
    let voci: VoceTalento[] = [];
    if (!errori.length) {
        voci = (grezzo.talenti as Infer<typeof fileTalenti>[]).flatMap((f) => f.feats);
        errori = validaRiferimenti(classi, voci);
    }
    if (errori.length) throw new Error(`atteso non valido:\n${errori.join('\n')}`);
    return { classi, comune: grezzo.comune as TabellaComune, talenti: new Map(voci.map((v) => [v.slug, v])) };
}

export const caricaAtteso = (): Atteso => componiAtteso(leggiGrezzo());

// --- Eccezioni -------------------------------------------------------------------------------------------------------------

/** Le parti del banco che possono dichiarare un'eccezione (progetto §2.1). */
export const CONTROLLI = ['inventario', 'piano', 'sessione', 'numeri', 'situazioni', 'scelte', 'proprieta', 'scheda', 'comandi',
    'salvataggio', 'rimozione', 'stato', 'offerta', 'apertura', 'copie', 'oggetti'] as const;
export type Controllo = (typeof CONTROLLI)[number];

const eccezione = oggetto({
    id: slug,
    classe: uno(...CLASSI_ATTESE),
    controllo: uno(...CONTROLLI),
    /** Chiave del rilievo come la produce il controllo: il confronto è esatto. */
    voce: nome,
    /** Solo per una causa che vale in più casi (contratti/scenari.ts): l'elenco chiuso di quelli noti. Un caso in più è un rilievo nuovo. */
    casi: forse(elenco(nome, { min: 1 })),
    motivo: testo(/\S\s+\S/),
    /** Test positivo: dimostra come la cosa esclusa è comunque provata, o perché non può esserlo. */
    prova: oggetto({
        // Sotto src/, senza segmenti «.» o «..» (aggirerebbero il divieto di provare con eccezioni.test.ts).
        file: testo(/^src(\/(?!\.{1,2}(\/|$))[\w\-.]+)+\.test\.tsx?$/),
        // Un titolo di soli segnaposto e punteggiatura («[%s] %s: %s») non dice quale test: servono due parole oltre a quelli.
        test: ((v, p, e) => {
            const parole = typeof v === 'string' ? v.replace(/%[a-z#%]|\$[\w.#]+/gi, ' ').match(/[\p{L}\p{N}]+/gu) ?? [] : [];
            if (parole.length < 2) segnala(e, p, `atteso il titolo di un test, trovato ${JSON.stringify(v)}`);
        }) as Schema<string>,
    }),
});
export type Eccezione = Infer<typeof eccezione>;

export const validaEccezioni = valida(oggetto({ schemaVersion: uno(1), eccezioni: elenco(eccezione) }), (t, errori) => {
    ripetuti(t.eccezioni.map((e) => e.id), (i) => `eccezioni[${i}].id`, errori);
    ripetuti(t.eccezioni.map((e) => `${e.controllo}/${e.classe}/${e.voce}`), (i) => `eccezioni[${i}].voce`, errori);
    t.eccezioni.forEach((e, i) => {
        ripetuti(e.casi ?? [], (n) => `eccezioni[${i}].casi[${n}]`, errori);
        // Le voci degli scenari le legge solo contratti/scenari.cert.test.ts, che confronta i casi: scritte altrove non le controlla nessuno.
        const scenario = e.voce.startsWith('scenario ');
        if (scenario && e.controllo !== 'rimozione') errori.push(`eccezioni[${i}].controllo: una voce «scenario » vuole «rimozione»`);
        if (scenario && !e.casi) errori.push(`eccezioni[${i}].casi: manca, una voce «scenario » elenca i suoi casi`);
        if (!scenario && e.casi) errori.push(`eccezioni[${i}].casi: ammesso solo con una voce «scenario »`);
    });
});

export function caricaEccezioni(): Eccezione[] {
    const dati = leggiJson(join(cartella, 'eccezioni.json'));
    const errori = validaEccezioni(dati);
    if (errori.length) throw new Error(`eccezioni.json non valido:\n${errori.join('\n')}`);
    return (dati as { eccezioni: Eccezione[] }).eccezioni;
}

/**
 * Cricchetto, da chiamare con TUTTI i rilievi di un controllo per una classe (non con quelli di una sola parte del banco: le voci
 * delle altre parti risulterebbero superate). Chi chiama pretende vuoti entrambi gli elenchi: `nonDichiarati` è un rosso nuovo,
 * `superate` sono voci non più vere, da togliere.
 */
export function confrontaEccezioni(eccezioni: Eccezione[], controllo: Controllo, classe: ClasseAttesa, rilievi: string[]) {
    const pertinenti = eccezioni.filter((e) => e.controllo === controllo && e.classe === classe);
    return {
        nonDichiarati: rilievi.filter((r) => !pertinenti.some((e) => e.voce === r)),
        superate: pertinenti.filter((e) => !rilievi.includes(e.voce)),
    };
}
