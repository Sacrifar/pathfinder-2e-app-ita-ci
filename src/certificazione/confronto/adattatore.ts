/**
 * Lato app del confronto con l'oracolo (docs/certificazione/oracolo.md §4). Traduce copione e PG nelle SCELTE dell'oracolo:
 * dal copione ciò che è esplicito, dal PG solo ciò che il copione lascia aperto (abilità scelte dalla sessione,
 * talenti con le loro scelte, divinità). Nessun valore calcolato dall'app passa all'oracolo.
 * Dove copione e PG si contraddicono la discordanza diventa un avviso del confronto.
 */
import type { Character } from '../../types';
import { getFeatById } from '../../data';
import { getDeityById } from '../../data/deities';
import { getStrikeRows } from '../../utils/printStrikes';
import type { Copione } from '../banco/azioni';
import { slug } from '../oracolo/abilita';
import { PUGNO } from '../oracolo/calcola';
import type { Arma, Caratteristica, ClasseScelta, Scelte, TalentoScelto } from '../oracolo/tipi';

/**
 * `avvisi`: limiti dichiarati dell'oracolo (Colpo non descritto, equipaggiamento), che non fanno fallire.
 * `discordanze`: copione e PG non coincidono. L'oracolo calcolerebbe dalle scelte dell'app, e un errore dell'app passerebbe per
 * uguale: con CERT_ORACOLO_SEVERO fanno fallire (correttivo 1 della #819, B4).
 */
export interface Ingresso { scelte: Scelte; avvisi: string[]; discordanze: string[] }

const abilitaDi = (nome: string | undefined) => nome ? slug(nome) : undefined;

/**
 * Flag di una chiave di `choiceMap`. Il banco e l'app salvano `flag` oppure `${feat.id}_${flag}_${posizione}`
 * (banco/sessione.ts, mobileSheetUpdates.ts): l'oracolo riceve il flag nudo, come lo nominano le regole grezze.
 * Il prefisso è lo slug del talento (minuscole e trattini) e il suffisso la sola posizione numerica: un flag con un
 * trattino basso (`grantPick_0` di Quah Bond) resta intero (verifica 1 della #819, R23).
 */
export const flagDi = (chiave: string) => /^[a-z0-9]+(?:-[a-z0-9]+)*_(.+)_\d+$/.exec(chiave)?.[1] ?? chiave;

/** Talenti salvati, come slug del nome inglese e con le scelte per flag */
function talentiDi(c: Character, avvisi: string[]): TalentoScelto[] {
    return c.feats.map(f => {
        const feat = getFeatById(f.featId);
        if (!feat) avvisi.push('talento sconosciuto ai dati: ' + f.featId);
        const scelte: Record<string, string> = {};
        for (const [k, v] of Object.entries(f.choiceMap ?? {})) if (typeof v === 'string') scelte[flagDi(k)] = v;
        return { slug: feat ? slug(feat.name) : f.featId, livello: f.level, scelte };
    });
}

/** I talenti dei posti del copione contro quelli salvati: stesso nome, stesso numero di copie */
function confrontaTalenti(copione: Copione, c: Character, discordanze: string[]) {
    const conta = (nomi: string[]) => nomi.reduce<Record<string, number>>((m, n) => ({ ...m, [n]: (m[n] ?? 0) + 1 }), {});
    const delCopione = conta(copione.flatMap(a => a.a === 'talento' && a.livello <= c.level ? [slug(a.nome)] : []));
    const nome = (f: Character['feats'][number]) => { const feat = getFeatById(f.featId); return feat ? slug(feat.name) : f.featId; };
    // Copione → PG: un talento del copione può essere salvato come concesso (Avenger Dedication dall'archetipo di classe,
    // classArchetypeDedication.ts), quindi contano tutti. PG → copione: il copione non mette i talenti concessi (grantedBy)
    // né quelli dati dalla casella di un altro talento (choiceParentId).
    const tutti = conta(c.feats.map(nome));
    const propri = conta(c.feats.flatMap(f => f.grantedBy || f.choiceParentId ? [] : [nome(f)]));
    for (const [n, k] of Object.entries(delCopione)) if ((tutti[n] ?? 0) < k) discordanze.push(`talento del copione non salvato: ${n} (copione ${k}, PG ${tutti[n] ?? 0})`);
    // Copie proprie in più di quelle del copione, anche se il nome c'è (verifica 1, R21)
    for (const [n, k] of Object.entries(propri)) {
        if (k > (delCopione[n] ?? 0)) discordanze.push(`talento salvato fuori dal copione: ${n} (copione ${delCopione[n] ?? 0}, PG ${k})`);
    }
}

/**
 * Colpi che l'oracolo sa descrivere: il pugno sempre, perché ogni PG lo ha (PC p. 279), anche se l'app non ne mostra la riga.
 * Una riga assente dall'app diventa un'assenza del confronto, mai un uguale.
 */
/**
 * Colpi dell'oracolo dalle righe dell'app: il pugno c'è sempre, una volta sola (ogni PG ha l'attacco senz'armi del pugno). Senza la riga l'oracolo lo
 * giudica lo stesso (e l'app risulta assente); con due righe è una discordanza (Codex R3).
 */
export function colpiDaRighe(righe: ReadonlyArray<{ id: string; key: string }>, avvisi: string[], discordanze: string[]): Record<string, Arma> {
    const out: Record<string, Arma> = {};
    for (const r of righe) {
        if (r.id === 'fist') out[r.key] = PUGNO;
        else avvisi.push('Colpo non descritto dall’oracolo: ' + r.key);
    }
    const pugni = righe.filter(r => r.id === 'fist').length;
    if (!pugni) {
        discordanze.push('riga del pugno assente nell’app');
        out['fist-0'] = PUGNO;
    } else if (pugni > 1) discordanze.push(`pugno in ${pugni} righe dell’app`);
    return out;
}

function colpiDi(c: Character, avvisi: string[], discordanze: string[]): Record<string, Arma> {
    return colpiDaRighe(getStrikeRows(c, { language: 'en' }), avvisi, discordanze);
}

/** Stirpe, retaggio e background del copione, con le risposte date alle loro caselle. L'Umano Tomb Born del piano resta quello di base. */
export function origineDi(fatte: Copione, c: Character): Scelte['origine'] {
    if (!fatte.some(a => a.a === 'origine' || a.a === 'aumenti iniziali' && a.abilitaBackground)) return undefined;
    const nome = (tipo: 'stirpe' | 'retaggio' | 'background') => {
        const a = fatte.find(x => x.a === tipo);
        if (a?.a !== tipo) throw new Error('copione senza ' + tipo);
        return slug(a.nome);
    };
    const scelte = { ...c.heritageChoices, ...c.backgroundChoices };
    // Le abilità a scelta hanno un campo proprio; la Sapienza a scelta del background sta in `backgroundLoreChoice`
    const abilita = [c.heritageSkillChoice, c.backgroundSkillChoice, c.backgroundLoreChoice].flatMap(x => x ? [slug(x)] : []);
    if (c.backgroundSkillChoice) scelte.skill = c.backgroundSkillChoice;
    return { stirpe: nome('stirpe'), retaggio: nome('retaggio'), background: nome('background'), abilita, scelte };
}

/** I gruppi scelti o quelli fissi di Warrior of Legend (War of Immortals p. 66). */
function gruppiArmiDi(fatte: Copione): string[] {
    return fatte.flatMap(a => (a.a !== 'scelta classe' ? [] : a.tipo === 'fighterWarriorOfLegend' ? ['spear', 'polearm'] : [slug(a.valore)]));
}

export function scelteDa(classe: ClasseScelta, copione: Copione, c: Character): Ingresso {
    const avvisi: string[] = [];
    const discordanze: string[] = [];
    const fatte = copione.filter(a => a.livello <= c.level);
    const scuola = fatte.find(a => a.a === 'privilegio' && a.casella === 'wizard-school');
    const arcana = classe === 'wizard' && scuola?.a === 'privilegio' ? scuola.valore : undefined;
    const sottoclasse = fatte.find(a => a.a === 'specializzazione');
    const inizio = fatte.filter(a => a.a === 'aumenti iniziali').at(-1);
    if ((!sottoclasse && !arcana && !['fighter', 'guardian'].includes(classe)) || !inizio || inizio.a !== 'aumenti iniziali') {
        throw new Error('copione senza sottoclasse o aumenti iniziali');
    }
    const livelli: Record<number, Caratteristica[]> = {};
    for (const a of fatte) if (a.a === 'aumenti') livelli[a.livello] = [...a.nomi];

    // Abilità al 1°: quelle del copione e quelle che la sessione ha scelto per completarlo.
    const manuali = (c.manualSkillTraining ?? []).map(slug);
    const dalCopione = fatte.flatMap(a => a.a === 'addestramento' ? a.nomi.map(slug) : []);
    for (const a of dalCopione) if (!manuali.includes(a)) discordanze.push('abilità del copione non salvata fra le iniziali: ' + a);
    const iniziali = [...new Set([...dalCopione, ...manuali])];
    if (inizio.abilitaBackground) iniziali.push(slug(inizio.abilitaBackground));
    // Sovrapposizione fra background e classe (PC p. 38): l'abilità sostitutiva sta al livello 0.
    const sostituta = abilitaDi(c.skillIncreases?.[0]);
    if (sostituta) iniziali.push(sostituta);

    const aumentiAbilita: Record<number, string> = {};
    for (const [l, nome] of Object.entries(c.skillIncreases ?? {})) if (Number(l) > 0 && nome) aumentiAbilita[Number(l)] = slug(nome);
    for (const a of fatte) {
        if (a.a !== 'abilità' || !a.nome) continue;
        const salvata = aumentiAbilita[a.livello];
        if (salvata !== slug(a.nome)) {
            discordanze.push(`aumento di abilità al ${a.livello}° del copione (${slug(a.nome)}) salvato come ${salvata ?? 'niente'}`);
            // L'atteso segue il copione, non il salvataggio dell'app (Codex R12).
            aumentiAbilita[a.livello] = slug(a.nome);
        }
    }
    const abilitaInt: Record<number, string[]> = {};
    for (const [l, nomi] of Object.entries(c.intBonusSkills ?? {})) abilitaInt[Number(l)] = (nomi ?? []).map(slug);

    const nome = sottoclasse?.a === 'specializzazione' ? sottoclasse.nome : arcana ?? '';
    const esemplare = fatte.find(a => a.a === 'privilegio' && a.casella === 'sorcerer-exemplar');
    const associata = esemplare?.a === 'privilegio' && esemplare.valore
        ? ({ arcane: 'arcana', divine: 'religion', occult: 'occultism', primal: 'nature' } as Record<string, string>)[esemplare.valore] : undefined;
    const gruppiArmi = gruppiArmiDi(fatte);
    const delCopione = fatte.find(a => a.a === 'divinità');
    const divinita = delCopione?.a === 'divinità' ? delCopione.nome : nome === 'Avenger' && c.deityId ? getDeityById(c.deityId)?.name : undefined;
    const origine = origineDi(fatte, c);
    const scelte: Scelte = {
        classe, sottoclasse: nome, livello: c.level, ...(gruppiArmi.length ? { gruppiArmi } : {}),
        aumenti: { stirpe: [...inizio.stirpe], background: [...inizio.background], classe: inizio.chiave, liberi: [...inizio.liberi], livelli,
            ...(inizio.difetti ? { difetti: [...inizio.difetti] } : {}) },
        ...(origine ? { origine } : {}),
        abilitaIniziali: [...new Set(iniziali)],
        abilitaInt, aumentiAbilita,
        // Correzione dopo il primo confronto: la scelta del Mastermind sta in `mastermindSkill`, non in `classSkillChoice`.
        abilitaSottoclasse: nome === 'Mastermind' && c.mastermindSkill ? [slug(c.mastermindSkill)] : associata ? [associata] : [],
        ...(divinita ? { divinita: slug(divinita) } : {}),
        ...(c.deitySkillChoice ? { abilitaDivina: slug(c.deitySkillChoice) } : {}),
        talenti: talentiDi(c, avvisi),
        colpi: colpiDi(c, avvisi, discordanze),
    };
    confrontaTalenti(fatte, c, discordanze);
    if (nome === 'Mastermind' && !c.mastermindSkill) discordanze.push('Mastermind senza abilità scelta');
    if ((c.equipment?.length ?? 0) > 0) avvisi.push('PG con equipaggiamento: CA e Colpi armati fuori dall’oracolo');
    return { scelte, avvisi, discordanze };
}
