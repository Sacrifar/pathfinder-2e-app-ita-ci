/**
 * Ciò che la scheda MOSTRA contro ciò che dovrebbe mostrare: etichetta e valore insieme, sigle e suggerimenti dei gradi,
 * descrizioni complete della voce giusta, danno della finestra uguale a quello della riga, opzioni di scelta comprensibili.
 *
 * L'atteso non viene mai dal DOM né dal dizionario dell'app: i numeri dall'oracolo dove li giudica, altrimenti dallo stato
 * che lo strato `numeri` confronta già con le tabelle validate; le parole dalle tabelle qui sotto, scritte a mano da
 * docs/GLOSSARIO-IT.md (italiano) e dal Player Core (inglese); le descrizioni dai dati, lette con un secondo lettore.
 */
import type { Character } from '../../types';
import { ancestries, backgrounds, classes, getActions, getFeatById, getSpells, heritages, skills } from '../../data';
import { getClassIdByName } from '../../data/classMetadata';
import { getArcaneSchoolById, getCharacterArcaneSchool } from '../../utils/wizardArcaneSchool';
import { getDeityById } from '../../data/deities';
import { getSpecializationById } from '../../data/classSpecializations';
import { getClassFeatureByName } from '../../data/classFeatures';
import { getClassFeatureDescriptionIt } from '../../data/classFeatureDescriptionsIt';
import type { BuildChoice } from '../../components/desktop/LevelSidebar';
import { getFeatPlanChoicesCached } from '../../utils/featPlanCache';
import { getFeaturePlanChoices } from '../../utils/featurePlanChoices';
import type { PlanChoice } from '../../utils/planChoiceTypes';
import { localizedName, makePrintTranslator, type PrintLanguage } from '../../utils/printSheet';
import { getCharacterActions } from '../../utils/characterActions';
import { getEffectiveFeats } from '../../utils/featSlotUsage';
import { descriptionWithEffectiveFrequency } from '../../utils/featFrequency';
import { convertMeasuresInFallbackText } from '../../utils/formatDistance';
import { getSpellByStoredId } from '../../utils/spellSlug';
import type { Copione } from '../banco/azioni';
import { scelteDa } from '../confronto/adattatore';
import { caratteristicaAbilita } from '../oracolo/abilita';
import { calcola, type Calcolo } from '../oracolo/calcola';
import { CARATTERISTICHE, type Caratteristica } from '../oracolo/tipi';
import { gradoEsterno, misura, slug } from './numeri';
import { abilitaScheda, haTalento, type Verifica } from './scheda';

export const tutti = (selettore: string, root: ParentNode) => Array.from(root.querySelectorAll<HTMLElement>(selettore));
const pulisci = (s: string) => s.replace(/\s+/g, ' ').trim();
export const testo = (el?: Element | null) => pulisci(el?.textContent ?? '');
/** Il testo di un elemento senza le parti accessorie (note situazionali, valori già letti a parte). */
export function senza(el: Element | null | undefined, selettore: string) {
    const copia = el?.cloneNode(true) as Element | undefined;
    for (const x of Array.from(copia?.querySelectorAll(selettore) ?? [])) x.remove();
    return testo(copia);
}
export const segno = (n: number) => (n >= 0 ? '+' : '') + n;

type Parole = {
    livello: string; pe: string; taglia: string; velocita: string; sensi: string; lingue: string; ca: string; pf: string;
    percezione: string; iniziativa: string; cdClasse: (classe: string) => string;
    salvezze: Record<Salvezza, string>; sigleSalvezze: Record<Salvezza, string>;
    caratteristiche: Record<Caratteristica, string>; sigle: Record<Caratteristica, string>;
    gradi: string[]; lettere: string[];
    armi: Record<string, string>; armature: Record<string, string>;
    cdIncantesimo: string; attaccoIncantesimo: string; cd: string; trucchetti: string; gradoIncantesimo: string; focalizzazione: string;
    celle: Record<string, string[]>;
    competenza: string; livelloBreve: string; altriTiro: string; oggettoBreve: string; armaturaBreve: string; altri: string; altriMod: string;
    attacco: string; danni: string; tipiDanno: Record<string, string>;
    altreVelocita: [string, string][]; nomiSensi: Record<string, string>; acutezza: Record<string, string>;
};
type Salvezza = 'fortitude' | 'reflex' | 'will';
const SALVEZZE: [Salvezza, Caratteristica][] = [['fortitude', 'con'], ['reflex', 'dex'], ['will', 'wis']];

/** Le fonti di ogni riga stanno in docs/report/banco-mostrato.md, «Valori attesi nuovi». */
export const PAROLE: Record<PrintLanguage, Parole> = {
    it: {
        livello: 'Livello', pe: 'PE', taglia: 'Taglia', velocita: 'Velocità', sensi: 'Sensi', lingue: 'Lingue', ca: 'CA', pf: 'PF',
        percezione: 'Percezione', iniziativa: 'Iniziativa (Percezione)', cdClasse: c => 'CD di classe (' + c + ')',
        salvezze: { fortitude: 'Tempra', reflex: 'Riflessi', will: 'Volontà' },
        sigleSalvezze: { fortitude: 'TEM', reflex: 'RIF', will: 'VOL' },
        caratteristiche: { str: 'Forza', dex: 'Destrezza', con: 'Costituzione', int: 'Intelligenza', wis: 'Saggezza', cha: 'Carisma' },
        sigle: { str: 'For', dex: 'Des', con: 'Cos', int: 'Int', wis: 'Sag', cha: 'Car' },
        gradi: ['Senza addestramento', 'Addestrato', 'Esperto', 'Maestro', 'Leggendario'], lettere: ['N', 'A', 'E', 'M', 'L'],
        armi: { simple: 'Semplice', martial: 'Marziale', advanced: 'Avanzata', unarmed: 'A mani nude' },
        armature: { unarmored: 'Senza armatura', light: 'Leggera', medium: 'Media', heavy: 'Pesante' },
        cdIncantesimo: 'CD incantesimo', attaccoIncantesimo: 'Attacco incantesimo', cd: 'CD', trucchetti: 'Trucchetti',
        gradoIncantesimo: 'Grado incantesimo', focalizzazione: 'Punti Focalizzazione',
        celle: { duration: ['Durata'], range: ['Gittata'], damage: ['Danni', 'Guarigione'], area: ['Area'], uses: ['Utilizzi', 'Cariche'] },
        competenza: 'Comp', livelloBreve: 'Liv.', altriTiro: 'Altri (tiro)', oggettoBreve: 'Ogg', armaturaBreve: 'Arm', altri: 'Altri',
        altriMod: 'Altri modificatori', attacco: 'Attacco', danni: 'Danni:',
        tipiDanno: { bludgeoning: 'contundente', piercing: 'perforante', slashing: 'tagliente' },
        altreVelocita: [['swim', 'Nuoto'], ['climb', 'Scalata'], ['fly', 'Volo'], ['burrow', 'Scavo']],
        nomiSensi: { darkvision: 'Scurovisione', 'greater-darkvision': 'Scurovisione Superiore', 'low-light-vision': 'Visione crepuscolare',
            scent: 'Fiuto', tremorsense: 'Percezione Tellurica', lifesense: 'Senso Vitale', thoughtsense: 'Percezione dei Pensieri',
            wavesense: 'Percezione delle Onde', echolocation: 'Ecolocalizzazione', spiritsense: 'Percezione degli Spiriti',
            'motion-sense': 'Percezione del Movimento', truesight: 'Visione del Vero', 'see-invisibility': "Vedere l'Invisibile" },
        acutezza: { precise: 'preciso', imprecise: 'impreciso', vague: 'vago' },
    },
    en: {
        livello: 'Level', pe: 'XP', taglia: 'Size', velocita: 'Speed', sensi: 'Senses', lingue: 'Languages', ca: 'AC', pf: 'HP',
        percezione: 'Perception', iniziativa: 'Initiative (Perception)', cdClasse: c => c + ' DC',
        salvezze: { fortitude: 'Fortitude', reflex: 'Reflex', will: 'Will' },
        sigleSalvezze: { fortitude: 'FORT', reflex: 'REF', will: 'WILL' },
        caratteristiche: { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' },
        sigle: { str: 'Str', dex: 'Dex', con: 'Con', int: 'Int', wis: 'Wis', cha: 'Cha' },
        gradi: ['Untrained', 'Trained', 'Expert', 'Master', 'Legendary'], lettere: ['U', 'T', 'E', 'M', 'L'],
        armi: { simple: 'Simple', martial: 'Martial', advanced: 'Advanced', unarmed: 'Unarmed' },
        armature: { unarmored: 'Unarmored', light: 'Light', medium: 'Medium', heavy: 'Heavy' },
        cdIncantesimo: 'Spell DC', attaccoIncantesimo: 'Spell Attack', cd: 'DC', trucchetti: 'Cantrips',
        gradoIncantesimo: 'Spell Rank', focalizzazione: 'Focus Points',
        celle: { duration: ['Duration'], range: ['Range'], damage: ['Damage', 'Healing'], area: ['Area'], uses: ['Uses', 'Charges'] },
        competenza: 'Prof', livelloBreve: 'Lvl', altriTiro: 'Other (attack)', oggettoBreve: 'Item', armaturaBreve: 'Armor', altri: 'Other',
        altriMod: 'Other modifiers', attacco: 'Attack', danni: 'Damage:',
        tipiDanno: { bludgeoning: 'bludgeoning', piercing: 'piercing', slashing: 'slashing' },
        altreVelocita: [['swim', 'Swim'], ['climb', 'Climb'], ['fly', 'Fly'], ['burrow', 'Burrow']],
        nomiSensi: { darkvision: 'Darkvision', 'greater-darkvision': 'Greater Darkvision', 'low-light-vision': 'Low-Light Vision',
            scent: 'Scent', tremorsense: 'Tremorsense', lifesense: 'Lifesense', thoughtsense: 'Thoughtsense',
            wavesense: 'Wavesense', echolocation: 'Echolocation', spiritsense: 'Spiritsense',
            'motion-sense': 'Motion Sense', truesight: 'Truesight', 'see-invisibility': 'See Invisibility' },
        acutezza: { precise: 'precise', imprecise: 'imprecise', vague: 'vague' },
    },
};

/** Numeri attesi di un PG. `giudicato` dà solo ciò che l'oracolo calcola dalle scelte, senza ripiego sullo stato. */
export interface Attesi {
    numero(chiave: string): number;
    giudicato(chiave: string): number | undefined;
    mod(c: Caratteristica): number;
}

const memoria = new WeakMap<Character, Attesi>();
export function attesiDi(pg: Character, azioni: Copione): Attesi {
    const noti = memoria.get(pg);
    if (noti) return noti;
    const classe = pg.classId === getClassIdByName('Rogue') ? 'rogue' as const : pg.classId === getClassIdByName('Bard') ? 'bard' as const : undefined;
    const fatte = azioni.filter(a => a.livello <= pg.level);
    let calcolo: Calcolo | undefined;
    if (classe && fatte.some(a => a.a === 'specializzazione') && fatte.some(a => a.a === 'aumenti iniziali'))
        calcolo = calcola(scelteDa(classe, azioni, pg).scelte);
    // L'adattatore non passa l'equipaggiamento all'oracolo: con oggetti addosso CA, Velocità, abilità e Colpi li dà lo stato.
    const conOggetti = pg.equipment.length > 0;
    const giudicato = (k: string) => {
        if (conOggetti && /^(ac$|speed$|skill:|attack:|damage:|dice:|faces:|map:)/.test(k)) return undefined;
        const e = calcolo?.esiti[k];
        return e?.tipo === 'giudicata' ? e.valore : undefined;
    };
    let stato: Record<string, number> | undefined;
    const attesi: Attesi = {
        giudicato,
        numero: k => giudicato(k) ?? (stato ??= misura(pg))[k] ?? 0,
        mod: c => calcolo?.mod[c] ?? Math.floor((pg.abilityScores[c] - 10) / 2),
    };
    memoria.set(pg, attesi);
    return attesi;
}

// ---------------------------------------------------------------------------------------------------------------------
// Etichetta e valore insieme
// ---------------------------------------------------------------------------------------------------------------------

export type Coppia = [etichetta: string, valore: string | number];
/** Il valore giusto accanto all'etichetta sbagliata dà due scarti: la coppia attesa che manca e quella mostrata in più. */
export function coppie(v: Verifica, dove: string, viste: Coppia[], attese: Coppia[]) {
    const scrivi = (c: Coppia[]) => c.map(([e, n]) => e + ' = ' + n);
    v.elenco(dove, scrivi(viste), scrivi(attese));
}
const leggiCoppie = (root: ParentNode, riga: string, etichetta: string, valore: string): Coppia[] =>
    tutti(riga, root).map(r => [testo(r.querySelector(etichetta)), testo(r.querySelector(valore))]);

/** 5 piedi = 1,5 m (decisione utente 2026-11-15). */
export const distanza = (piedi: number, lingua: PrintLanguage) =>
    lingua === 'it' ? String(Math.round(piedi * 3) / 10).replace('.', ',') + ' m' : piedi + ' ft';

/** `tra`: la scheda separa le Velocità con la virgola, la stampa con un punto. */
export function velocitaAttesa(pg: Character, a: Attesi, lingua: PrintLanguage, tra = ', ') {
    return [distanza(a.numero('speed'), lingua), ...PAROLE[lingua].altreVelocita.flatMap(([tipo, nome]) => {
        const piedi = pg.speed[tipo as keyof typeof pg.speed];
        return typeof piedi === 'number' && piedi > 0 ? [nome + ' ' + distanza(piedi, lingua)] : [];
    })].join(tra);
}

/** Con `stampa` l'acutezza sta da sola fra parentesi e la distanza la segue: «Fiuto (impreciso) 9 m». */
export function sensiAttesi(v: Verifica, pg: Character, stampa = false) {
    const p = PAROLE[v.lingua];
    const dettagli: { type: string; acuity?: string; range?: number; conditional?: boolean }[] =
        pg.senseDetails ?? (pg.senses ?? []).map(type => ({ type }));
    return dettagli.filter(d => !d.conditional).map(d => {
        const nome = p.nomiSensi[d.type];
        // Un senso nuovo per il banco chiede la sua parola del glossario, non passa in silenzio.
        if (!nome) v.errori.add('senso senza etichetta attesa ' + d.type);
        const [acutezza, raggio] = [d.acuity && p.acutezza[d.acuity], d.range && distanza(d.range, v.lingua)];
        if (stampa) return (nome ?? d.type) + (acutezza ? ' (' + acutezza + ')' : '') + (raggio ? ' ' + raggio : '');
        const extra = [acutezza, raggio].filter(Boolean).join(' ');
        return (nome ?? d.type) + (extra ? ' (' + extra + ')' : '');
    }).join(', ');
}

const TAGLIE: Record<PrintLanguage, Record<string, string[]>> = {
    // Il genere italiano non è deciso nel glossario («Medio» sullo schermo, «Mastodontica» nel glossario): valgono entrambi.
    it: { tiny: ['Minuscolo', 'Minuscola'], small: ['Piccolo', 'Piccola'], medium: ['Medio', 'Media'], large: ['Grande'], huge: ['Enorme'] },
    en: { tiny: ['Tiny'], small: ['Small'], medium: ['Medium'], large: ['Large'], huge: ['Huge'] },
};
export function verificaTaglia(v: Verifica, dove: string, vista: string) {
    const nomi = Object.values(TAGLIE[v.lingua]).flat();
    if (!nomi.includes(vista)) v.errori.add(dove + ' taglia ' + vista);
}

const contaLingue = (s: string) => s && s !== '—' ? s.split(', ').length : 0;

export function nomeClasse(pg: Character, lingua: PrintLanguage) {
    if (pg.classId === getClassIdByName('Wizard')) return lingua === 'it' ? 'Mago' : 'Wizard';
    if (pg.classId === getClassIdByName('Sorcerer')) return lingua === 'it' ? 'Stregone' : 'Sorcerer';
    if (pg.classId === getClassIdByName('Ranger')) return 'Ranger';
    if (pg.classId === getClassIdByName('Barbarian')) return lingua === 'it' ? 'Barbaro' : 'Barbarian';
    if (pg.classId === getClassIdByName('Rogue')) return lingua === 'it' ? 'Canaglia' : 'Rogue';
    if (pg.classId === getClassIdByName('Bard')) return lingua === 'it' ? 'Bardo' : 'Bard';
    if (pg.classId === getClassIdByName('Cleric')) return lingua === 'it' ? 'Chierico' : 'Cleric';
    if (pg.classId === getClassIdByName('Fighter')) return lingua === 'it' ? 'Guerriero' : 'Fighter';
    if (pg.classId === getClassIdByName('Guardian')) return lingua === 'it' ? 'Guardiano' : 'Guardian';
    if (pg.classId === getClassIdByName('Swashbuckler')) return lingua === 'it' ? 'Spadaccino' : 'Swashbuckler';
    if (pg.classId === getClassIdByName('Gunslinger')) return lingua === 'it' ? 'Tiratore' : 'Gunslinger';
    if (pg.classId === getClassIdByName('Investigator')) return lingua === 'it' ? 'Investigatore' : 'Investigator';
}

/** Barra alta del desktop. */
export function verificaBarra(v: Verifica, root: ParentNode, pg: Character, a: Attesi) {
    const p = PAROLE[v.lingua];
    coppie(v, 'barra', leggiCoppie(root, '.level-display-value,.xp-display', '.progress-label', '.progress-value'),
        [[p.livello, pg.level], [p.pe, pg.xp ?? 0]]);
    const fisici = tutti('.physical-stat', root).map((r): Coppia => {
        const scelta = r.querySelector<HTMLSelectElement>('select');
        return [testo(r.querySelector('.physical-label')), scelta ? testo(scelta.selectedOptions[0]) : senza(r.querySelector('span.physical-value'), 'small')];
    });
    const valore = (nome: string) => String(fisici.find(([e]) => e === nome)?.[1] ?? '');
    verificaTaglia(v, 'barra', valore(p.taglia));
    const sensi = sensiAttesi(v, pg);
    coppie(v, 'barra', fisici.filter(([e]) => e !== p.taglia).map(([e, n]) => [e, e === p.lingue ? contaLingue(String(n)) : n]), [
        [p.velocita, velocitaAttesa(pg, a, v.lingua)],
        ...(sensi || (pg.senseDetails ?? []).some(d => d.conditional) ? [[p.sensi, sensi] as Coppia] : []),
        ...(pg.languages?.length ? [[p.lingue, pg.languages.length] as Coppia] : []),
    ]);
    coppie(v, 'barra', leggiCoppie(root, '.ability-score-mini', '.ability-name', '.ability-modifier'),
        CARATTERISTICHE.map(c => [p.sigle[c].toUpperCase(), segno(a.mod(c))]));
    for (const r of tutti('.ability-score-mini', root))
        v.uguale('barra punteggio ' + testo(r.querySelector('.ability-name')),
            segno(Math.floor((Number(testo(r.querySelector('.ability-value'))) - 10) / 2)), testo(r.querySelector('.ability-modifier')));
}

/** I modificatori nella linguetta Creazione del mobile, col nome intero. */
export function verificaCreazione(v: Verifica, root: ParentNode, a: Attesi) {
    coppie(v, 'creazione', leggiCoppie(root, '.mobile-abilities > span', 'small', 'strong'),
        CARATTERISTICHE.map(c => [PAROLE[v.lingua].caratteristiche[c], segno(a.mod(c))]));
}

/** CD di classe, Percezione e iniziativa: colonna del desktop e linguetta Attacco del mobile. */
export function verificaColonna(v: Verifica, root: ParentNode, pg: Character, a: Attesi) {
    const p = PAROLE[v.lingua];
    const classe = nomeClasse(pg, v.lingua);
    if (classe) coppie(v, 'colonna', leggiCoppie(root, '.class-dc-display', '.status-label', '.dc-value').slice(0, 1),
        [[p.cdClasse(classe), a.numero('classDC')]]);
    coppie(v, 'colonna', leggiCoppie(root, '.perception-display', '.status-label', '.perception-value'),
        [[p.percezione, segno(a.numero('perception'))]]);
    coppie(v, 'colonna', leggiCoppie(root, '.initiative-display', '.status-label', '.initiative-value'),
        [[p.iniziativa, segno(a.numero('initiative'))]]);
}

/** Abilità del PG con nome mostrato, grado e totale attesi. */
export function abilitaAttese(pg: Character, a: Attesi, lingua: PrintLanguage) {
    const mostrate = abilitaScheda(pg, lingua);
    return abilitaScheda(pg, 'en').map((s, i) => {
        const id = slug(s.nome);
        return { id, nome: mostrate[i].nome, grado: a.numero('training:' + id), totale: a.numero('skill:' + id) };
    });
}

export function verificaAbilita(v: Verifica, root: ParentNode, pg: Character, a: Attesi, mobile: boolean) {
    const p = PAROLE[v.lingua];
    const attese = abilitaAttese(pg, a, v.lingua);
    if (!mobile) {
        const viste = tutti('.skill-item', root).map((r): Coppia =>
            [testo(r.querySelector('.skill-name')), testo(r.querySelector('.skill-proficiency')) + ' ' + testo(r.querySelector('.skill-modifier'))]);
        return coppie(v, 'abilità', viste, attese.map(s => [s.nome, p.lettere[s.grado] + ' ' + segno(s.totale)]));
    }
    const righe = tutti('.mobile-skill-row', root);
    const pulsante = (r: Element) => r.querySelector('button:not(.mobile-skill-roll)');
    coppie(v, 'abilità', righe.map(r => [senza(pulsante(r), 'strong'), testo(pulsante(r)?.querySelector('strong'))]),
        attese.map(s => [s.nome, segno(s.totale)]));
    for (const s of attese) {
        const r = righe.find(r => senza(pulsante(r), 'strong') === s.nome);
        if (!r) continue;
        verificaGrado(v, 'abilità ' + s.nome, r.querySelector('.mobile-proficiency'), s.grado);
        const parti = tutti('.mobile-skill-breakdown > span', r).map((x): Coppia => [testo(x.querySelector('small')), testo(x.querySelector('strong'))]);
        const car = caratteristicaAbilita(s.id);
        if (car && parti.length) verificaParti(v, 'abilità ' + s.nome, parti, [p.sigle[car], a.mod(car)], s.totale,
            [p.competenza, p.oggettoBreve, p.armaturaBreve, p.altri]);
    }
}

/** Le parti di un totale: la prima è la caratteristica giusta, le altre hanno un nome noto e la somma torna. */
export function verificaParti(v: Verifica, dove: string, parti: Coppia[], prima: [string, number], totale: number, nomi: string[]) {
    v.uguale(dove + ' caratteristica', parti[0]?.[0] + ' ' + parti[0]?.[1], prima[0] + ' ' + segno(prima[1]));
    for (const [nome] of parti.slice(1)) if (!nomi.includes(nome)) v.errori.add(dove + ' parte ' + nome);
    v.uguale(dove + ' somma delle parti', parti.reduce((n, [, x]) => n + Number(x), 0), totale);
}

/** CA, PF e tiri salvezza: riquadro della sopravvivenza sul desktop, linguetta Difesa sul mobile. */
export function verificaSopravvivenza(v: Verifica, root: ParentNode, a: Attesi, mobile: boolean) {
    const p = PAROLE[v.lingua];
    if (!mobile) {
        coppie(v, 'sopravvivenza', [[testo(root.querySelector('.ac-label')), testo(root.querySelector('.ac-value'))],
            [testo(root.querySelector('.hp-label')), testo(root.querySelector('.hp-max'))]], [[p.ca, a.numero('ac')], [p.pf, a.numero('maxHP')]]);
        coppie(v, 'sopravvivenza', leggiCoppie(root, '.save-item', '.save-label', '.save-value'),
            SALVEZZE.map(([k]) => [p.sigleSalvezze[k], segno(a.numero(k))]));
        for (const [k] of SALVEZZE) {
            const r = tutti('.save-item', root).find(x => testo(x.querySelector('.save-label')) === p.sigleSalvezze[k]);
            if (r && !r.title.endsWith(' ' + p.salvezze[k])) v.errori.add('sopravvivenza suggerimento ' + p.salvezze[k] + ': ' + r.title);
        }
        return;
    }
    coppie(v, 'sopravvivenza', leggiCoppie(root, '.mobile-ac', 'small', 'strong'), [[p.ca, a.numero('ac')]]);
    const pf = /^(\D+?) \d+\/(\d+)/.exec(testo(root.querySelector('.mobile-hp-label')));
    coppie(v, 'sopravvivenza', pf ? [[pf[1], pf[2]]] : [], [[p.pf, a.numero('maxHP')]]);
    const righe = tutti('.mobile-stat-row', root);
    coppie(v, 'sopravvivenza', righe.map(r => [senza(r.querySelector('button'), 'strong,svg'), testo(r.querySelector('button strong'))]),
        SALVEZZE.map(([k]) => [p.salvezze[k], segno(a.numero(k))]));
    for (const [k, car] of SALVEZZE) {
        const r = righe.find(r => senza(r.querySelector('button'), 'strong,svg') === p.salvezze[k]);
        if (!r) continue;
        verificaGrado(v, p.salvezze[k], r.querySelector('.mobile-proficiency'), a.numero('proficiency:' + k));
        verificaParti(v, p.salvezze[k], spezza(testo(r.querySelector('.mobile-stat-breakdown')).split(' · ')),
            [p.caratteristiche[car], a.mod(car)], a.numero(k), [p.competenza, p.altriMod]);
    }
}
/** «Comp +13» → ['Comp', '+13'] */
export const spezza = (parti: string[]) => parti.map((x): Coppia => {
    const m = /^(.*?)\s*([+-]\d+)$/.exec(pulisci(x));
    return m ? [m[1], m[2]] : [x, ''];
});

export function verificaProfilo(v: Verifica, root: ParentNode, pg: Character, a: Attesi) {
    const p = PAROLE[v.lingua];
    const viste = tutti('.mobile-profile-stats > dt', root).map((dt): Coppia => {
        const dd = dt.nextElementSibling;
        const scelta = dd?.querySelector<HTMLSelectElement>('select');
        const valore = scelta ? testo(scelta.selectedOptions[0]) : senza(dd, 'small');
        return [testo(dt), testo(dt) === p.lingue ? contaLingue(valore) : valore];
    });
    verificaTaglia(v, 'profilo', String(viste.find(([e]) => e === p.taglia)?.[1] ?? ''));
    coppie(v, 'profilo', viste.filter(([e]) => e !== p.taglia), [[p.pe, pg.xp ?? 0], [p.velocita, velocitaAttesa(pg, a, v.lingua)],
        [p.sensi, sensiAttesi(v, pg) || '—'], [p.lingue, pg.languages?.length ?? 0]]);
}

// ---------------------------------------------------------------------------------------------------------------------
// Sigle e suggerimenti dei gradi
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Un indicatore di grado: quattro lettere accese in ordine fino al grado atteso. Il nome del grado per esteso (`title`,
 * `aria-label`) deve essere giusto dove c'è; con `suggerimento` deve anche esserci.
 */
export function verificaGrado(v: Verifica, dove: string, gruppo: Element | null | undefined, grado: number, suggerimento = false) {
    const p = PAROLE[v.lingua];
    if (!gruppo) { v.errori.add(dove + ' grado assente'); return; }
    const sigle = tutti('.prof-badge,[aria-hidden="true"]', gruppo);
    v.uguale(dove + ' sigle', sigle.map(testo).join(''), p.lettere.slice(1).join(''));
    const accese = sigle.map(s => s.matches('.active,.filled') ? '1' : '0').join('');
    v.uguale(dove + ' grado', accese, '1'.repeat(grado).padEnd(4, '0'));
    for (const [i, s] of sigle.entries()) {
        const nome = s.getAttribute('title');
        if (nome || suggerimento) v.uguale(dove + ' suggerimento ' + p.lettere[i + 1], nome, p.gradi[i + 1]);
    }
    const nome = gruppo.getAttribute('aria-label') ?? gruppo.getAttribute('title');
    if (nome || suggerimento && !grado) v.uguale(dove + ' nome del grado', nome, p.gradi[grado]);
}

/** Tabella dei gradi in Armi e in Difesa: etichetta, sigle e totale di ogni categoria. */
export function verificaCompetenze(v: Verifica, pannello: ParentNode, pg: Character, a: Attesi, quale: 'armi' | 'armature') {
    const righe = tutti('.weapon-prof-item', pannello);
    for (const [categoria, nome] of Object.entries(PAROLE[v.lingua][quale])) {
        const dove = quale + ' ' + nome;
        const trovate = righe.filter(r => testo(r.querySelector('.weapon-prof-label')) === nome);
        v.uguale(dove + ' righe', trovate.length, 1);
        if (!trovate.length) continue;
        const grado = a.numero('proficiency:' + categoria);
        verificaGrado(v, dove, trovate[0].querySelector('.proficiency-badges'), grado, quale === 'armi');
        // Senza addestramento il totale resta +0 (martialExperience.dom.test.tsx); con Martial Experience conta il livello.
        if (!grado && haTalento(pg, 'martial-experience')) continue;
        const competenza = grado ? pg.level + 2 * grado : 0;
        const migliore = quale === 'armi' && grado ? Math.max(a.mod('str'), a.mod('dex')) : 0;
        v.uguale(dove + ' totale', testo(trovate[0].querySelector('.prof-total')), segno(competenza + migliore));
    }
}

export function partiTiro(v: Verifica, parti: Coppia[], prima: [string, number], totale: number) {
    const p = PAROLE[v.lingua];
    const nomi = [p.competenza, p.livelloBreve, p.altriTiro];
    for (const nome of nomi) v.uguale('incantesimi occorrenze ' + nome, parti.filter(([n]) => n === nome).length, 1);
    verificaParti(v, 'incantesimi', parti, prima, totale, nomi);
}

/** Testata degli incantesimi di classe, contatori degli slot, nomi delle colonne, Punti Focalizzazione. */
export function verificaIncantesimi(v: Verifica, root: ParentNode, pg: Character, a: Attesi) {
    const p = PAROLE[v.lingua];
    const testata = root.querySelector('.spell-stats-header');
    if (testata) {
        coppie(v, 'incantesimi', [...leggiCoppie(testata, '.spell-dc-section', '.stat-label', '.stat-value'),
            ...leggiCoppie(testata, '.spell-attack-section', '.stat-label', '.stat-value')],
            [[p.cdIncantesimo, p.cd + ' ' + a.numero('spellDC')], [p.attaccoIncantesimo, segno(a.numero('spellAttack'))]]);
        verificaGrado(v, 'incantesimi', testata.querySelector('.proficiency-badges'),
            Math.max(a.numero('proficiency:spellDC'), gradoEsterno(pg, 'spellDC')));
        const chiave = pg.spellcasting?.keyAbility as Caratteristica | undefined;
        if (chiave) partiTiro(v, spezza(tutti('.stat-breakdown > span:not(.separator)', testata).map(testo)),
            [p.sigle[chiave], a.mod(chiave)], a.numero('spellAttack'));
    }
    for (const gruppo of tutti('.spell-level-group', root)) {
        const righe = gruppo.querySelector('.spell-rows');
        const rango = /^spell-rank-rows-(\d+)$/.exec(righe?.id ?? '')?.[1];
        if (rango === undefined) continue;
        v.uguale('grado ' + rango + ' titolo', testo(gruppo.querySelector('.spell-rank-toggle')), +rango ? p.gradoIncantesimo + ' ' + rango : p.trucchetti);
        const slot = pg.spellcasting?.spellSlots[Number(rango)];
        if (+rango && slot?.max) v.uguale('slot di grado ' + rango, testo(gruppo.querySelector('.slot-count')), (slot.max - slot.used) + '/' + slot.max);
    }
    for (const [cella, nomi] of Object.entries(p.celle)) for (const el of tutti('.spell-row-' + cella, root)) {
        const nome = el.closest('.spell-row-header') ? testo(el) : el.getAttribute('data-label');
        // I riti scrivono nella stessa cella il tempo di lancio: li legge la loro linguetta.
        if (nome !== null && !nomi.includes(nome) && !el.closest('.rituals-list,.ritual-row')) v.errori.add('colonna ' + cella + ' ' + nome);
    }
    const punti = root.querySelector('.focus-points-header');
    if (punti) coppie(v, 'focalizzazione', [[testo(punti.querySelector('.focus-label')), tutti('.focus-icon', punti).length]],
        [[p.focalizzazione, a.numero('focusPoints')]]);
}

// ---------------------------------------------------------------------------------------------------------------------
// Descrizione completa della voce giusta
// ---------------------------------------------------------------------------------------------------------------------

/** Il Credo sostituisce la fonte. La scelta tra guarire e ferire vale solo per un dono doppio. */
export function fonteDivinaAttesa(pg: Character, lingua: PrintLanguage) {
    const it = lingua === 'it';
    const dottrina = Array.isArray(pg.classSpecializationId) ? pg.classSpecializationId[0] : pg.classSpecializationId;
    if (dottrina === 'doctrine_battle_creed') return it ? '(Battaglia)' : '(Battle)';
    if (getEffectiveFeats(pg).some(f => (f.level ?? 1) <= pg.level &&
        (f.featId === 'versatileFont' || getFeatById(f.featId)?.id === 'versatile-font'))) return '(Versatile)';
    const dono = getDeityById(pg.deityId ?? '')?.font;
    if ((dono === 'both' ? pg.divineFontChoice : dono) === 'harm') return it ? '(Dannosa)' : '(Harmful)';
    return it ? '(Guarigione)' : '(Healing)';
}

type ConTesto = { description?: string; rawDescription?: string; descriptionIt?: string; rawDescriptionIt?: string };
/** La descrizione dei dati nella lingua chiesta. Senza traduzione resta l'inglese con le misure metriche. */
export function descrizioneDati(voce: ConTesto, lingua: PrintLanguage) {
    if (lingua === 'en') return voce.rawDescription || voce.description || '';
    return voce.rawDescriptionIt || voce.descriptionIt || convertMeasuresInFallbackText(voce.rawDescription || voce.description || '');
}

interface Struttura { voci: number; righe: number; titoli: number; frammenti: string[]; incluse: boolean }
const NOTA_INTERFACCIA = /\b(?:drag|trascina)\b.*\b(?:compendium|compendio|compendi)\b|apex attribute on the details tab|attributo (?:dell'apice|apice)/i;
// Un'annotazione di Foundry, con l'etichetta: il suo testo mostrato non è quello scritto.
const ANNOTAZIONE = /@\w+\[(?:[^[\]]|\[[^\]]*\])*\](?:\{[^}]*\})?|\[\[.*?\]\](?:\{[^}]*\})?/g;
/** Confronto senza spazi, maiuscole e segni: la vista ricca cambia gli a capo e i due punti, mai le parole. */
const nudo = (s: string) => s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

const strutture = new Map<string, Struttura>();
/** Secondo lettore dell'HTML dei dati: il parser del browser, non quello dell'app. */
export function strutturaDi(html: string): Struttura {
    const nota = strutture.get(html);
    if (nota) return nota;
    const root = document.createElement('div');
    // Il segno di un'annotazione fa da confine anche quando contiene markup.
    root.innerHTML = html.replace(ANNOTAZIONE, '\uE000');
    for (const p of Array.from(root.querySelectorAll('p'))) if (NOTA_INTERFACCIA.test(testo(p)) && p.querySelector('em')) p.remove();
    const proprio = (li: Element) => senza(li, 'ul,ol').replace(/\uE000/g, 'x');
    const frammenti: string[] = [];
    const visita = (nodo: Node) => {
        if (nodo.nodeType === Node.TEXT_NODE) {
            const pezzi = (nodo.textContent ?? '').split('\uE000');
            for (const [i, pezzo] of pezzi.entries()) {
                // L'app unisce all'annotazione la parola che la segue o la precede («danni», «saving throw»): due per lato non si giudicano.
                const parole = pulisci(pezzo).split(' ').slice(i ? 2 : 0, i < pezzi.length - 1 ? -2 : undefined);
                if (parole.length >= 3) frammenti.push(parole.join(' '));
            }
        } else for (const figlio of Array.from(nodo.childNodes)) visita(figlio);
    };
    visita(root);
    const struttura = {
        voci: Array.from(root.querySelectorAll('li')).filter(proprio).length,
        righe: Array.from(root.querySelectorAll('tr')).filter(r => testo(r)).length,
        titoli: Array.from(root.querySelectorAll('h1,h2,h3,h4,h5,h6')).filter(h => testo(h)).length,
        frammenti, incluse: /@Embed\[/.test(html),
    };
    strutture.set(html, struttura);
    return struttura;
}

export function verificaDescrizione(v: Verifica, dove: string, contenitore: Element | null | undefined, html: string) {
    if (!html.trim()) return;
    if (!contenitore) { v.errori.add(dove + ' descrizione assente'); return; }
    const attesa = strutturaDi(html);
    const vista = nudo(contenitore.textContent ?? '');
    let da = 0;
    const persi = attesa.frammenti.filter(f => {
        const i = vista.indexOf(nudo(f), da);
        if (i >= 0) da = i + nudo(f).length;
        return i < 0;
    });
    if (persi.length) v.errori.add(dove + ' descrizione: mancano ' + persi.length + ' parti su ' + attesa.frammenti.length + ', «' + persi[0].slice(0, 80) + '»');
    // Un rimando ai testi di Foundry che non abbiamo: a schermo resta il nome della chiave («Part One») al posto della regola.
    const chiavi = [...html.matchAll(/@Localize\[PF2E\.SpecificRule\.[^\]]*?\.?(\w+)\](?!\{)/g)].map(x => x[1]).filter(k => vista.includes(nudo(k)));
    if (chiavi.length) v.errori.add(dove + ' descrizione: segnaposto al posto del testo, ' + [...new Set(chiavi)].join(', '));
    const conta = (nome: string, selettore: string, attese: number) => {
        const viste = contenitore.querySelectorAll(selettore).length;
        // Un testo incluso da un'altra voce aggiunge le sue righe a quelle proprie.
        if (attesa.incluse ? viste < attese : viste !== attese) v.errori.add(dove + ' ' + nome + ': ' + viste + ' ≠ ' + attese);
    };
    conta('voci di elenco', 'li', attesa.voci);
    conta('righe di tabella', 'tr', attesa.righe);
    conta('titoli', '.rich-description-heading', attesa.titoli);
}

const CONTENITORI = '.detail-description,.action-full-description,.spell-description,.feat-description,.plan-choice-description';
export const testoFinestra = (m: ParentNode) => m.querySelector(CONTENITORI);

/** Talento del PG aperto da una riga: con la frequenza e i dadi che la scheda gli dà. */
export function verificaTalento(v: Verifica, dove: string, m: ParentNode, pg: Character, featId: string) {
    const talento = getFeatById(featId);
    if (!talento) { v.errori.add(dove + ' talento sconosciuto ' + featId); return; }
    const html = descrizioneDati(talento, v.lingua);
    // La finestra del piano mostra il testo dei dati, quella dei talenti la frequenza effettiva: basta che una delle due torni.
    provaTesti(v, dove, testoFinestra(m), [html, descriptionWithEffectiveFrequency(html, pg, { featId })]);
}

/** Le scelte figlie del piano, con tutte le opzioni offerte. Il piano è lo stesso a ogni visita dello stesso PG. */
const scelteViste = new WeakMap<Character, Map<PrintLanguage, Map<string, PlanChoice>>>();
export function sceltaDelPiano(pg: Character, lingua: PrintLanguage, id: string) {
    const perLingua = scelteViste.get(pg) ?? new Map<PrintLanguage, Map<string, PlanChoice>>();
    scelteViste.set(pg, perLingua);
    let scelte = perLingua.get(lingua);
    if (!scelte) {
        const labels = { language: lingua, t: makePrintTranslator(lingua), getName: (e: { name: string; nameIt?: string }) => localizedName(e, lingua) };
        scelte = new Map([...getFeaturePlanChoices(pg, labels), ...getFeatPlanChoicesCached(pg, labels)].map(s => [s.id, s]));
        perLingua.set(lingua, scelte);
    }
    return scelte.get(id);
}

/**
 * Un privilegio comune a più classi ha un paragrafo per classe («Bard, Gunslinger, Rogue …»): valgono il testo prima del
 * primo e quelli della classe data. Se la classe non c'è e non c'è testo comune resta tutto.
 */
export function soloClasse(html: string, nome: string | undefined) {
    const nomi = new Map(classes.flatMap(c => [c.name, c.nameIt].filter(Boolean).map(n => [n!.toLowerCase(), c.name] as const)));
    const root = document.createElement('div');
    root.innerHTML = html;
    let propria: boolean | undefined;
    const scartati: Element[] = [];
    for (const el of Array.from(root.children)) {
        const primo = el.firstElementChild;
        const titolo = primo?.matches('strong') && testo(el).startsWith(testo(primo)) ? testo(primo).split(/\s*,\s*|\s+(?:and|e)\s+/) : [];
        const elencate = titolo.map(n => nomi.get(n.toLowerCase()));
        if (elencate.length && elencate.every(Boolean)) propria = elencate.includes(nome);
        if (propria === false) scartati.push(el);
    }
    if (scartati.length === root.children.length) return html;
    for (const el of scartati) el.remove();
    return root.innerHTML;
}

/** Finestra aperta da una riga del piano: talento preso, privilegio di classe, azione concessa. */
export function verificaRigaPiano(v: Verifica, r: BuildChoice, m: ParentNode, pg: Character) {
    if (r.lockedNote || r.parentId) return;
    const dove = 'piano ' + r.id;
    const talento = r.featEntryIndex !== undefined && r.featEntryIndex >= 0 ? pg.feats[r.featEntryIndex] : undefined;
    if (talento && r.value && !r.readOnly) {
        // Sul desktop uno slot apre il selettore del livello, che non mostra nessun talento finché non se ne preme uno.
        if (m.querySelector('.feat-browser-modal') && !m.querySelector('.detail-header h3')) return;
        return verificaTalento(v, dove, m, pg, talento.featId);
    }
    const privilegio = /^(?:granted)?[cC]lassFeature-(.+)-\d+$/.exec(r.id)?.[1];
    if (privilegio) {
        const classe = classes.find(c => c.id === pg.classId);
        // WoI 64. Nella variante del Giustiziere il testo offre entrambi i terreni.
        if (privilegio === 'Trackless Journey' && classe?.name === 'Ranger' && pg.classSpecializationId === 'edge_vindication') {
            const testo = testoFinestra(m);
            const beneficio = v.lingua === 'it' ? 'Coprire Tracce senza muoverti a metà della tua Velocità'
                : 'Cover Tracks without moving at half your Speed';
            if (!nudo(testo?.textContent ?? '').includes(nudo(beneficio))) v.errori.add(dove + ' beneficio alla Velocità piena assente');
            return verificaDescrizione(v, dove, testo, makePrintTranslator(v.lingua)('ranger.trackless.description'));
        }
        // War of Immortals pp. 66–67. I gruppi sono fissi e non si migliora l'armatura pesante.
        if (classe?.name === 'Fighter' && pg.fighterWarriorOfLegend) {
            const testi: Record<string, string> = {
                'Fighter Weapon Mastery': 'mastery', 'Weapon Legend': 'legend',
                'Armor Expertise': 'armorExpertise', 'Armor Mastery': 'armorMastery',
            };
            const chiave = testi[privilegio];
            if (chiave) return verificaDescrizione(v, dove, testoFinestra(m), makePrintTranslator(v.lingua)('fighter.warriorOfLegend.' + chiave));
        }
        const fonte = classe?.features.find(f => f.name === privilegio)?.sourceName ?? privilegio;
        const proprio = v.lingua === 'it' && getClassFeatureDescriptionIt(privilegio) || getClassFeatureByName(fonte)?.description;
        // Doctrine è il contenitore. First Doctrine e i passi successivi hanno testi propri.
        if (classe?.name === 'Cleric' && privilegio === 'Doctrine') {
            const scelta = getSpecializationById(String(pg.classSpecializationId));
            if (scelta) return verificaDescrizione(v, dove, testoFinestra(m), descrizioneDati(scelta, v.lingua));
        }
        // Un privilegio contenitore (Racket, Muse) mostra il testo della sottoclasse scelta.
        const spec = privilegio === 'Arcane School' ? getCharacterArcaneSchool(pg)
            : /^(?:(?:Rogue's )?Racket|Muses?|Instinct|Bloodline|Hunter's Edge|Swashbuckler's Style|Gunslinger's Way|Methodology)$/i.test(privilegio)
                ? getSpecializationById(String(pg.classSpecializationId)) as Voce | undefined : undefined;
        if (spec && (privilegio === "Rogue's Racket" || privilegio === 'Muses')) {
            return verificaDescrizione(v, dove, testoFinestra(m), descrizioneDati(spec, v.lingua));
        }
        const testi = [proprio && soloClasse(proprio, classe?.name), spec && descrizioneDati(spec, v.lingua)].filter((x): x is string => !!x?.trim());
        if (!testi.length) v.errori.add(dove + ' privilegio senza descrizione nei dati');
        return provaTesti(v, dove, testoFinestra(m), testi);
    }
    const azione = /^grantedAction-(.+)-\d+$/.exec(r.id)?.[1];
    const dati = azione && getActions().find(a => a.id === azione);
    // PC 198. La tesi sostituisce l'azione, inclusa la condizione sull'oggetto.
    if (dati && dati.name === 'Drain Bonded Item' && pg.wizardArcaneThesis === 'improved-familiar-attunement'
        && nomeClasse(pg, 'en') === 'Wizard') {
        const it = v.lingua === 'it';
        v.uguale(dove + ' azione del legame', m.textContent?.includes(it ? 'Scaricare Famiglio' : 'Drain Familiar'), true);
        return verificaDescrizione(v, dove, testoFinestra(m), it
            ? 'Una volta al giorno, attingi al potere del tuo famiglio. In questo turno puoi lanciare di nuovo un incantesimo che hai preparato oggi e già lanciato, senza spendere uno slot. Devi comunque Lanciare un Incantesimo e soddisfarne gli altri requisiti.'
            : 'Once per day, draw on the magic of your familiar. This turn you can cast a spell you prepared today and already cast without spending a spell slot. You must still Cast a Spell and meet its other requirements.');
    }
    if (dati) verificaDescrizione(v, dove, testoFinestra(m), descrizioneDati(dati, v.lingua));
}

/** Più voci dei dati possono portare lo stesso nome mostrato: deve tornare per intero almeno una. */
export function provaTesti(v: Verifica, dove: string, contenitore: Element | null, testi: string[]) {
    let primi: string[] | undefined;
    for (const html of new Set(testi)) {
        const prova = { errori: new Set<string>() } as Verifica;
        verificaDescrizione(prova, dove, contenitore, html);
        if (!prova.errori.size) return;
        primi ??= [...prova.errori];
    }
    for (const e of primi ?? []) v.errori.add(e);
}

/** In un'azione il tiro può già includere la crescita. Sostituiamo solo la coppia formula e
 * incremento equivalente, così il confronto verifica anche i dadi e il testo che li circonda. */
function testoAzioneDaTalento(html: string, livello: number, lingua: PrintLanguage) {
    // Tian Xia Character Guide, Life's Blood, pp. 57–58.
    const tiro = '@Damage[(max(3,floor((@actor.level -4)/2))d6)[untyped]]';
    const unita = lingua === 'it' ? 'Punti Ferita' : 'Hit Points';
    const crescita = lingua === 'it' ? 'più 1d6 Punti Ferita aggiuntivi ogni 2 livelli oltre il 10°'
        : 'plus an additional 1d6 Hit Points for every 2 levels you have beyond 10th';
    const dadi = 3 + Math.floor(Math.max(0, livello - 10) / 2);
    const tipo = lingua === 'it' ? 'senza tipo' : 'untyped';
    return html.replace(tiro + ' ' + unita + ', ' + crescita, dadi + 'd6 ' + tipo + ' ' + unita);
}

/** Incantesimo, azione o talento aperto dalla sua linguetta. */
export function verificaVoce(v: Verifica, dove: string, m: ParentNode, pg: Character, tipo: 'talento' | 'azione' | 'incantesimo', nome: string) {
    const conNome = <T extends { name: string; nameIt?: string }>(voci: T[]) => voci.filter(x => localizedName(x, v.lingua) === nome);
    const contenitore = testoFinestra(m);
    if (tipo === 'talento') {
        const talenti = pg.feats.filter(f => localizedName(getFeatById(f.featId), v.lingua) === nome);
        return provaTesti(v, dove, contenitore, talenti.flatMap(f => {
            const html = descrizioneDati(getFeatById(f.featId)!, v.lingua);
            return [html, descriptionWithEffectiveFrequency(html, pg, f)];
        }));
    }
    // Un talento con azione può essere omonimo di un'azione del catalogo, ma avere un testo proprio.
    if (tipo === 'azione') {
        const fonti = conNome(getCharacterActions(pg, v.lingua)).flatMap(a => {
            const id = a.source === 'feat' && a.id.startsWith('feat-') ? a.id.slice(5) : undefined;
            // Prima il talento del PG: Keep Up the Good Fight del Guardiano ha lo slug di quello del Knight Vigilant
            const f = id && (pg.feats.map(x => getFeatById(x.featId)).find(x => x?.id === id || x?.rawId === id) ?? getFeatById(id));
            return f && localizedName(f, v.lingua) === nome
                ? [testoAzioneDaTalento(descrizioneDati(f, v.lingua), pg.level, v.lingua)] : [];
        });
        if (fonti.length) return provaTesti(v, dove, contenitore, fonti);
    }
    const voci = tipo === 'azione' ? conNome(getActions()) : conNome(getSpells());
    provaTesti(v, dove, contenitore, voci.map(x => descrizioneDati(x, v.lingua)));
}

// ---------------------------------------------------------------------------------------------------------------------
// Danno della finestra e della riga
// ---------------------------------------------------------------------------------------------------------------------

export const formula = (s: string) => s.replace(/\s/g, '').replace(/\+0(?!\d)/g, '').toLowerCase();

/**
 * La finestra del tiro somma al totale il danno di precisione fisso e lo ripete fra parentesi («1d4+3 contundente (+2 precisione)»);
 * la riga lo scrive a parte («1d4+1 contundente + 2 precisione»). Porta la prima forma nella seconda, anche nel critico e nel triplo.
 */
export const separaPrecisione = (s: string) => s
    .replace(/^(\d+d\d+)([+-]\d+)([a-zà-ù]+)\(\+(\d+)(precisione?)\)/, (_, dadi: string, totale: string, tipo: string, p: string, parola: string) => {
        const fisso = Number(totale) - Number(p);
        return dadi + (fisso ? segno(fisso) : '') + tipo + '+' + p + parola;
    })
    .replace(/^\((\d+d\d+)([+-]\d+)\)×(\d)([a-zà-ù]+)\(\+(\d+)(precisione?)\)/, (tutto, dadi: string, totale: string, volte: string, tipo: string, p: string, parola: string) => {
        const fisso = Number(totale) - Number(p) / Number(volte);
        // una precisione che non è un multiplo è sbagliata: resta com'è, e il confronto la rifiuta
        if (!Number.isInteger(fisso)) return tutto;
        return '(' + dadi + (fisso ? segno(fisso) : '') + ')×' + volte + tipo + '+' + p + parola;
    });

/** La riga di un Colpo: etichette, tre attacchi e danno, con l'atteso dell'oracolo dove lo giudica. */
export function verificaRigaColpo(v: Verifica, dove: string, carta: ParentNode, chiave: string, a: Attesi, pugno: boolean) {
    const p = PAROLE[v.lingua];
    const attacco = a.numero('attack:' + chiave);
    coppie(v, dove, leggiCoppie(carta, '.attack-info-row', '.attack-label', '.attack-bonus-value'),
        [[p.attacco, [0, 1, 2].map(i => segno(attacco + a.numero('map:' + chiave + ':' + i))).join('/')]]);
    const riga = carta.querySelector<HTMLElement>('.damage-row');
    v.uguale(dove + ' etichetta del danno', testo(riga?.querySelector('.stat-label')), p.danni);
    const [dadi, facce, fisso] = ['dice:', 'faces:', 'damage:'].map(k => a.giudicato(k + chiave));
    if (!pugno || dadi === undefined || facce === undefined || fisso === undefined) return;
    const atteso = dadi + 'd' + facce + (fisso ? segno(fisso) : '');
    const visto = formula(riga?.querySelector<HTMLElement>('.damage-value')?.title ?? '');
    // Termini di altre fonti (precisione, Ispirazione) seguono il danno dell'arma: qui si giudica il suo.
    if (!visto.startsWith(atteso + p.tipiDanno.bludgeoning)) v.errori.add(dove + ' danno: ' + visto + ' ≠ ' + atteso + p.tipiDanno.bludgeoning);
}

/** La finestra del tiro ripete il danno della riga; critico e triplo moltiplicano quella formula. */
export function verificaDannoFinestra(v: Verifica, dove: string, carta: ParentNode, m: ParentNode) {
    const riga = formula(carta.querySelector<HTMLElement>('.damage-row .damage-value')?.title ?? '');
    if (!riga) return;
    const griglia = m.querySelector('.weapon-actions-grid') ?? m;
    const titolo = (sel: string) => separaPrecisione(formula(griglia.querySelector<HTMLElement>(sel)?.title.split(': ').slice(1).join(': ') ?? ''));
    v.uguale(dove + ' danno della finestra', titolo('.damage-btn:not(.crit-btn)'), riga);
    const dadi = /^\d+(?:d\d+)?(?:[+-]\d+(?![\dd]))?/.exec(riga)?.[0];
    if (!dadi) return;
    for (const [nome, sel, volte] of [['critico', '.crit-btn:not(.triple-btn)', '×2'], ['triplo', '.triple-btn', '×3']]) {
        const visto = titolo(sel);
        if (!griglia.querySelector(sel)) continue;
        if (!visto.includes(dadi) || !visto.includes(volte)) v.errori.add(dove + ' ' + nome + ': ' + visto + ' ≠ (' + dadi + ')' + volte);
    }
}

/** Finestra di un incantesimo di classe: la CD e l'attacco sono quelli della testata. */
export function verificaNumeriMagia(v: Verifica, dove: string, m: ParentNode, a: Attesi) {
    const p = PAROLE[v.lingua];
    for (const b of tutti('.weapon-action-btn', m)) {
        const cd = /^(.*\D)\s?(\d+)$/.exec(testo(b));
        if (cd && !b.matches('.attack-btn,.damage-btn')) v.uguale(dove + ' CD', testo(b), p.cdIncantesimo + ' ' + a.numero('spellDC'));
    }
    const tiro = /1d20([+-]\d+)/.exec(m.querySelector<HTMLElement>('.weapon-action-btn.attack-btn')?.title ?? '')?.[1];
    if (tiro) v.uguale(dove + ' attacco', tiro, segno(a.numero('spellAttack')));
}

// ---------------------------------------------------------------------------------------------------------------------
// Opzioni di scelta
// ---------------------------------------------------------------------------------------------------------------------

/** Due opzioni con lo stesso testo nello stesso elenco: chi sceglie non può distinguerle. */
export function verificaDoppioni(v: Verifica, dove: string, root: ParentNode) {
    const elenchi: [string, string[]][] = [
        ...tutti('select', root).map((s): [string, string[]] => [s.getAttribute('aria-label') ?? '', tutti('option', s).map(testo)]),
        ...tutti('datalist', root).map((s): [string, string[]] => ['', tutti('option', s).map(o => o.getAttribute('value') ?? testo(o))]),
        ...tutti('.browser-list', root).map((s): [string, string[]] => ['', tutti('.browser-item', s).map(testo)]),
    ];
    for (const [nome, voci] of elenchi) {
        const viste = new Set<string>();
        for (const voce of voci) {
            if (voce && viste.has(voce)) v.errori.add(dove + (nome ? ' ' + nome : '') + ' doppione ' + voce);
            viste.add(voce);
        }
    }
}

const FOUNDRY_ID = /^[A-Za-z0-9]{16}$/;
type Voce = ConTesto & { name: string; nameIt?: string };
type Scelta = Pick<PlanChoice, 'options'> & { id?: string };
const FONTI: ((valore: string) => Voce | null | undefined)[] = [
    getFeatById, x => getSpellByStoredId(x) ?? getSpells().find(s => s.name === x), x => getActions().find(a => a.id === x), x => getSpecializationById(x) as Voce | undefined,
    ...[heritages, ancestries, backgrounds].map(l => (x: string) => (l as (Voce & { id: string })[]).find(y => y.id === x)),
];
/**
 * La voce dei dati a cui rimanda ogni opzione. Un `_id` la indica da solo. Uno slug o un nome no: «darkness» è un dominio e un
 * incantesimo, «darkvision» un senso e un incantesimo. Valgono solo se tutte le opzioni della scelta sono voci dello stesso tipo.
 */
export function vociDelleOpzioni({ options, id }: Scelta, lingua: PrintLanguage): (Voce | undefined)[] {
    // La Dedizione mostra la specializzazione completa di curriculum (B1940).
    // Solo la casella della scuola di classe usa la scheda introduttiva.
    if (id === 'wizard-school')
        return options.map(o => getArcaneSchoolById(o.value) ?? undefined);
    const testuali = options.filter(o => !FOUNDRY_ID.test(o.value));
    const diTutte = testuali.length > 1 ? FONTI.find(fonte => testuali.every(o => {
        const voce = fonte(o.value);
        return voce && localizedName(voce, lingua) === o.label;
    })) : undefined;
    return options.map(({ value }) => {
        const voce = FOUNDRY_ID.test(value) ? FONTI.map(fonte => fonte(value)).find(Boolean) : diTutte?.(value);
        // Un'abilità ha un testo proprio, ma chi sceglie dove addestrarsi la riconosce dal nome.
        return voce && !skills.some(s => s.id === value || s.name === value) && descrizioneDati(voce, lingua).trim() ? voce : undefined;
    });
}

/**
 * Le capacità dell'animaletto non sono voci dei dati: le spiega il testo del talento Pet, che la finestra mostra. «Scurovisione»
 * è anche un incantesimo e «Ecolocalizzazione» un talento, ma non sono quelle.
 */
const capacitaAnimaletto = (scelta: Scelta) => /-pet(?:Ability\d|Fixed-[\w-]+)$/.test(scelta.id ?? '') ? getFeatById('pet') as Voce | undefined : undefined;

/** Ogni opzione che è una voce dei dati porta la sua descrizione, non quella del talento che la offre. */
export function verificaOpzioni(v: Verifica, dove: string, scelta: Scelta) {
    const pet = capacitaAnimaletto(scelta);
    if (pet) {
        const spiegate = pulisci(descrizioneDati(pet, 'en').replace(/<[^>]*>/g, ' ')).toLowerCase();
        for (const o of scelta.options) if (!o.description?.trim() && !spiegate.includes(String(o.value).replace(/-/g, ' ')))
            v.errori.add(dove + ' opzione senza descrizione ' + o.label);
        return;
    }
    const voci = vociDelleOpzioni(scelta, v.lingua);
    for (const [i, o] of scelta.options.entries()) {
        const voce = voci[i];
        if (!voce) continue;
        if (!o.description?.trim()) { v.errori.add(dove + ' opzione senza descrizione ' + o.label); continue; }
        const mostrata = nudo(o.description.replace(ANNOTAZIONE, ' ').replace(/<[^>]*>/g, ' '));
        const primo = strutturaDi(descrizioneDati(voce, v.lingua)).frammenti[0];
        if (primo && !mostrata.includes(nudo(primo))) v.errori.add(dove + ' descrizione di un’altra voce ' + o.label);
    }
}

/** L'opzione premuta nella finestra mostra titolo e testo propri. `premi` è il clic dentro act() di chi chiama. */
export async function verificaAnteprime(v: Verifica, dove: string, m: HTMLElement, scelta: Scelta, premi: (el: HTMLElement) => Promise<void>) {
    const righe = tutti('.plan-choice-list .browser-item', m);
    if (!righe.length) return;
    v.elenco(dove + ' opzioni', righe.map(testo), scelta.options.map(o => pulisci(o.label)));
    const pet = capacitaAnimaletto(scelta);
    const tutte = vociDelleOpzioni(scelta, v.lingua);
    // La prima e l'ultima: ogni anteprima costa un ridisegno, e il testo di tutte è già letto da verificaOpzioni.
    for (const i of new Set([0, righe.length - 1])) {
        const riga = tutti('.plan-choice-list .browser-item', m)[i];
        const nome = testo(riga);
        await premi(riga);
        v.uguale(dove + ' anteprima', testo(m.querySelector('.plan-choice-detail h3')), nome);
        // Due opzioni con lo stesso nome: vale il testo di una delle due.
        const voci = pet ? [pet] : tutte.filter((x, j): x is Voce => !!x && pulisci(scelta.options[j].label) === nome);
        if (voci.length) provaTesti(v, dove + ' ' + nome, m.querySelector('.plan-choice-description'), voci.map(x => descrizioneDati(x, v.lingua)));
    }
}
