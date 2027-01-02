/**
 * La stampa come esce sulla carta (etichetta e valore insieme, caselle dei gradi, Colpi uguali alla scheda) e il numero di
 * usi di innati e risorse, sulla scheda e sulla stampa.
 *
 * Stesse regole di `mostrato.ts`: i numeri vengono da `Attesi`, le parole dalle tabelle scritte a mano, gli usi dal testo
 * della fonte nei dati. Mai dal registro degli innati né dal numero salvato nel personaggio.
 */
import { getCharacterArcaneSchool } from '../../utils/wizardArcaneSchool';
import type { Character } from '../../types';
import { ancestries, backgrounds, getFeatById, getSpells, heritages } from '../../data';
import { localizedName, type PrintLanguage } from '../../utils/printSheet';
import { getInnateSpellList } from '../../utils/spellListData';
import { getSpellByStoredId } from '../../utils/spellSlug';
import type { Copione } from '../banco/azioni';
import type { TipoPosto } from '../banco/piano';
import { caratteristicaAbilita } from '../oracolo/abilita';
import { CARATTERISTICHE, type Caratteristica } from '../oracolo/tipi';
import {
    abilitaAttese, coppie, formula, nomeClasse, PAROLE, segno, sensiAttesi, senza, spezza, testo, tutti, velocitaAttesa, verificaTaglia,
    type Attesi, type Coppia,
} from './mostrato';
import { grezzo } from '../oracolo/datiGrezzi';
import { gradoEsterno } from './numeri';
import { haTalento, type Verifica } from './scheda';

type ParoleStampa = {
    nome: string; giocatore: string; puntiEroe: string; stirpe: string; lignaggio: string; background: string; classe: string;
    ca: string; salvezze: string; pf: string; massimi: string; attuali: string; temporanei: string; morente: string; ferito: string;
    armatura: string; scudo: string; cond: string; altro: string; totale: string; mod: string; cdClasse: string; armi: string; armature: string;
    difese: string[]; mischia: string; distanza: string; posti: Record<TipoPosto, string>;
    volume: string; investiti: string; ricchezza: string; monete: Record<'pp' | 'gp' | 'sp' | 'cp', string>;
    azioni: Record<string, string>; tradizioni: Record<string, string>; tipi: Record<string, string>;
    grado: string; focalizzazione: string; innati: string; giornaliero: string; costante: string;
};

/** Le fonti di ogni riga stanno in docs/report/banco-mostrato.md, «Valori attesi nuovi». */
export const PAROLE_STAMPA: Record<PrintLanguage, ParoleStampa> = {
    it: {
        nome: 'Nome', giocatore: 'Giocatore', puntiEroe: 'Punti eroe', stirpe: 'Stirpe', lignaggio: 'Lignaggio', background: 'Background',
        classe: 'Classe', ca: 'Classe armatura', salvezze: 'Tiri salvezza', pf: 'Punti ferita', massimi: 'Massimi', attuali: 'Attuali',
        temporanei: 'Temporanei', morente: 'Morente', ferito: 'Ferito', armatura: 'Armatura', scudo: 'Scudo', cond: 'Cond', altro: 'Altro',
        totale: 'Tot.', mod: 'Mod', cdClasse: 'CD di classe', armi: 'Armi', armature: 'Armature',
        difese: ['Resistenze', 'Debolezze', 'Immunità', 'Guarigione rapida', 'Condizioni'], mischia: 'Mischia', distanza: 'Distanza',
        posti: { ancestry: 'Talento di stirpe', class: 'Talento di classe', general: 'Talento generico', skill: 'Talento di abilità' },
        volume: 'Volume', investiti: 'Investiti', ricchezza: 'Ricchezza', monete: { pp: 'MP', gp: 'MO', sp: 'MA', cp: 'MR' },
        azioni: { free: 'Gratuita', reaction: 'Reazione' },
        tradizioni: { arcane: 'Arcano', divine: 'Divino', occult: 'Occulto', primal: 'Primevo' },
        tipi: { spontaneous: 'Spontaneo', prepared: 'Preparato' },
        grado: 'Grado', focalizzazione: 'Incantesimi di focalizzazione', innati: 'Incantesimi innati', giornaliero: 'Giornaliero', costante: 'Costante',
    },
    en: {
        nome: 'Name', giocatore: 'Player', puntiEroe: 'Hero Points', stirpe: 'Ancestry', lignaggio: 'Heritage', background: 'Background',
        classe: 'Class', ca: 'Armor Class', salvezze: 'Saving throws', pf: 'Hit Points', massimi: 'Maximum', attuali: 'Current',
        temporanei: 'Temporary', morente: 'Dying', ferito: 'Wounded', armatura: 'Armor', scudo: 'Shield', cond: 'Cond', altro: 'Other',
        totale: 'Total', mod: 'Mod', cdClasse: 'Class DC', armi: 'Weapons', armature: 'Armor',
        difese: ['Resistances', 'Weaknesses', 'Immunities', 'Fast healing', 'Conditions'], mischia: 'Melee', distanza: 'Ranged',
        posti: { ancestry: 'Ancestry Feat', class: 'Class Feat', general: 'General Feat', skill: 'Skill Feat' },
        volume: 'Bulk', investiti: 'Invested', ricchezza: 'Wealth', monete: { pp: 'PP', gp: 'GP', sp: 'SP', cp: 'CP' },
        azioni: { free: 'Free', reaction: 'Reaction' },
        tradizioni: { arcane: 'Arcane', divine: 'Divine', occult: 'Occult', primal: 'Primal' },
        tipi: { spontaneous: 'Spontaneous', prepared: 'Prepared' },
        grado: 'Rank', focalizzazione: 'Focus Spells', innati: 'Innate spells', giornaliero: 'Daily', costante: 'Constant',
    },
};

const SALVEZZE = [['fortitude', 'con'], ['reflex', 'dex'], ['will', 'wis']] as const;
const competenza = (grado: number, livello: number) => grado ? livello + 2 * grado : 0;

// ---------------------------------------------------------------------------------------------------------------------
// Usi di innati e risorse
// ---------------------------------------------------------------------------------------------------------------------

export type Usi = number | 'a volontà';
const CONTEGGI: [RegExp, (m: RegExpExecArray) => Usi][] = [
    [/\bat will\b/gi, () => 'a volontà'],
    [/\b(once|one spell|twice|two times|three times) (?:per|each|a|every) (?:day|week|hour)\b/gi,
        m => ({ once: 1, 'one spell': 1, twice: 2, 'two times': 2 })[m[1].toLowerCase()] ?? 3],
    [/\bonce every \d+ (?:minutes|hours)\b/gi, () => 1],
];

/** Il testo dei dati senza markup: un rimando `@UUID[…Item.Nome]` diventa il nome. */
const leggibile = (html: string) => html.replace(/@UUID\[[^\]]*?\.([^.\]]+)\](?:\{([^}]*)\})?/g, (_, nome, etichetta) => etichetta ?? nome)
    .replace(/<\/(?:p|li)>/g, '. ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

/**
 * Quante volte la fonte lascia usare l'incantesimo, dal suo testo inglese. Vale la frase che nomina l'incantesimo o dice
 * «innate»; se tutte le frasi della fonte danno un numero solo vale quello. Due numeri diversi non si indovinano: undefined.
 * Un trucchetto innato senza frequenza è a volontà (Player Core, Innate Spells).
 */
export function usiDalTesto(html: string, incantesimo?: string, trucchetto = false): Usi | undefined {
    const frasi = leggibile(html).split(/(?<=[.!?;])\s+/);
    const conteggi = (scelte: string[]) => new Set(scelte.flatMap(f => CONTEGGI.flatMap(([re, usi]) => [...f.matchAll(re)].map(m => usi(m as RegExpExecArray)))));
    const nome = incantesimo?.toLowerCase();
    for (const scelte of [frasi.filter(f => nome && f.toLowerCase().includes(nome)), frasi.filter(f => /\binnate\b/i.test(f)), frasi]) {
        const trovati = conteggi(scelte);
        if (trovati.size === 1) return [...trovati][0];
        if (trovati.size > 1) return undefined;
    }
    return trucchetto ? 'a volontà' : undefined;
}

type Fonte = { name: string; description?: string; rawDescription?: string };
function testoFonte(chiave: string | undefined): Fonte | undefined {
    if (!chiave) return undefined;
    return getFeatById(chiave) as Fonte | undefined ?? (heritages as (Fonte & { id: string })[]).find(x => x.id === chiave)
        ?? (backgrounds as (Fonte & { id: string })[]).find(x => x.id === chiave);
}

const scriviUsi = (usi: Usi) => usi === 'a volontà' ? '∞' : usi + '/' + usi;

/** Gli innati del PG col nome mostrato e gli usi a riposo. Quelli di un oggetto creato dal giocatore li decide lui. */
export function innatiAttesi(v: Verifica, pg: Character): Coppia[] {
    return getInnateSpellList(pg, id => getSpellByStoredId(id) ?? undefined).filter(r => !r.itemGrantKey).map((r): Coppia => {
        const magia = getSpells().find(s => s.id === r.spell.id) ?? r.spell;
        const nome = localizedName(magia, v.lingua);
        // I trucchetti della metodologia Esoterica non hanno una chiave di fonte: li dà il privilegio Palatine Detective
        const fonte = testoFonte(r.sourceKey) ?? (r.source?.startsWith('Esoterica (')
            ? { name: r.source, description: grezzo('class-features', 'palatine-detective')!.system.description.value } : undefined);
        const usi = fonte && usiDalTesto(fonte.rawDescription || fonte.description || '', magia.name, magia.rank === 0 || magia.traits.includes('cantrip'));
        // Una fonte che il banco non sa leggere non passa in silenzio.
        if (!usi) v.errori.add('usi non leggibili dai dati: ' + magia.name + ' da ' + (fonte?.name ?? r.sourceKey ?? r.source));
        return [nome, usi ? scriviUsi(usi) : '?'];
    });
}

/** Linguetta Innati della scheda. */
export function verificaUsiInnati(v: Verifica, root: ParentNode, pg: Character) {
    if (!root.querySelector('.innate-spells-header')) return;
    // Le righe degli oggetti portano il titolo con la nota dell'oggetto.
    const righe = tutti('.spell-row', root).filter(r => r.querySelector('.spell-name-text:not([title])') && r.querySelector('.spell-row-uses')
        && !r.closest('.archetype-spellcasting-section') && !r.querySelector('.spell-row-name.clickable'));
    coppie(v, 'usi innati', righe.map(r => [senza(r.querySelector('.spell-name-text'), 'small').replace(/ \(\d+\)$/, ''),
        testo(r.querySelector('.spell-row-uses'))]), innatiAttesi(v, pg));
}

/** Frequenza della risorsa, distinta dalla frequenza di lancio delle magie concesse. */
const CON_RISORSA = ['studious-capacity', 'linked-focus', 'occult-evolution', 'greater-vital-evolution',
    'greater-physical-evolution', 'infinite-possibilities', 'bloodline-conduit', 'scroll-adept'];
export function verificaRisorse(v: Verifica, root: ParentNode, pg: Character, attesi?: Attesi) {
    const p = PAROLE_STAMPA[v.lingua];
    const attese = CON_RISORSA.filter(slug => haTalento(pg, slug)).map((slug): Coppia => {
        const talento = getFeatById(slug)!;
        const usi = slug === 'studious-capacity' ? usiDalTesto(talento.rawDescription || talento.description)
            : slug === 'scroll-adept' ? Math.max(2, attesi?.numero('proficiency:spellDC') ?? 0, gradoEsterno(pg, 'spellDC'))
            : slug === 'greater-vital-evolution' ? 2 : 1;
        const periodo = slug === 'bloodline-conduit' ? v.lingua === 'it' ? 'Per incontro' : 'Per Encounter' : p.giornaliero;
        if (typeof usi !== 'number') v.errori.add('usi non leggibili dai dati: ' + talento.name);
        return [localizedName(talento, v.lingua), periodo + ' ' + usi + ' / ' + usi];
    });
    if (nomeClasse(pg, 'en') === 'Wizard') {
        const it = v.lingua === 'it';
        const nome = pg.wizardArcaneThesis === 'improved-familiar-attunement'
            ? it ? 'Scaricare Famiglio' : 'Drain Familiar' : it ? 'Scaricare Oggetto Legato' : 'Drain Bonded Item';
        const base = getCharacterArcaneSchool(pg)?.name === 'School of Unified Magical Theory' ? Math.min(9, Math.ceil(pg.level / 2)) : 1;
        const usi = base + Number(haTalento(pg, 'superior-bond'));
        attese.push([nome, p.giornaliero + ' ' + usi + ' / ' + usi]);
    }
    coppie(v, 'risorse', tutti('.resource-card', root).map(r => [testo(r.querySelector('.resource-name')),
        testo(r.querySelector('.resource-frequency')) + ' ' + testo(r.querySelector('.resource-value'))]), attese);
}

// ---------------------------------------------------------------------------------------------------------------------
// Stampa
// ---------------------------------------------------------------------------------------------------------------------

const ALTRI = /(?:^| )\+(\d+) (?:altri|more)$/;
/** «a, b +2 altri» → le voci scritte e quante ne restano fuori dal riquadro. */
function voci(scritto: string, tra = ', ') {
    const fuori = Number(ALTRI.exec(scritto)?.[1] ?? 0);
    const resto = scritto.replace(ALTRI, '');
    return { scritte: resto && resto !== '—' ? resto.split(tra) : [], fuori };
}

/** Le quattro caselle di un grado: piene in ordine, con la lettera nel suggerimento e il nome letto ad alta voce. */
export function verificaCaselle(v: Verifica, dove: string, gruppo: Element | null | undefined, grado: number) {
    const p = PAROLE[v.lingua];
    if (!gruppo) { v.errori.add(dove + ' caselle assenti'); return; }
    const caselle = tutti('.ps-box', gruppo);
    v.uguale(dove + ' lettere', caselle.map(c => c.title).join(''), p.lettere.slice(1).join(''));
    v.uguale(dove + ' grado', caselle.map(c => c.matches('.ps-box-on') ? '1' : '0').join(''), '1'.repeat(grado).padEnd(4, '0'));
    v.uguale(dove + ' nome del grado', gruppo.getAttribute('aria-label'), p.gradi[grado]);
}

/** Le parti sotto un totale. «Altro» assorbe il resto: si controlla ogni parte, non solo la somma. */
function verificaPartiStampa(v: Verifica, dove: string, parti: Element | null, [car, valore]: [Caratteristica, number], comp: number, totale: number) {
    const p = PAROLE[v.lingua], s = PAROLE_STAMPA[v.lingua];
    coppie(v, dove, spezza(testo(parti).split(' · ')),
        [[p.sigle[car], segno(valore)], [p.competenza, segno(comp)], [s.cond, segno(0)], [s.altro, segno(totale - valore - comp)]]);
}

const campi = (root: ParentNode) => tutti('.ps-field', root).map((f): Coppia => [testo(f.querySelector('.ps-field-label')), testo(f.querySelector('.ps-field-value'))]);
/** «Velocità: 7,5 m» → ['Velocità', '7,5 m'] */
const riga = (r: Element): Coppia => [testo(r.querySelector('.ps-muted')).replace(/:$/, ''), senza(r, '.ps-muted')];

export function verificaPagina1(v: Verifica, root: ParentNode, pg: Character, a: Attesi) {
    const p = PAROLE[v.lingua], s = PAROLE_STAMPA[v.lingua];
    const nome = (voce?: { name: string; nameIt?: string }) => voce ? localizedName(voce, v.lingua) : '';
    const testata = campi(root.querySelector('.ps-header') ?? document.createElement('div'));
    verificaTaglia(v, 'stampa', String(testata.find(([e]) => e === p.taglia)?.[1] ?? ''));
    // PE e Punti eroe a zero restano vuoti, da scrivere a penna.
    coppie(v, 'stampa', testata.filter(([e]) => e !== p.taglia), [
        [s.nome, pg.name], [s.giocatore, pg.player ?? ''], [p.livello, pg.level], [p.pe, pg.xp || ''], [s.puntiEroe, pg.heroPoints || ''],
        [s.stirpe, nome(ancestries.find(x => x.id === pg.ancestryId))], [s.lignaggio, nome(heritages.find(x => x.id === pg.heritageId))],
        [s.background, nome(backgrounds.find(x => x.id === pg.backgroundId))], [s.classe, nomeClasse(pg, v.lingua) ?? ''],
    ]);
    coppie(v, 'stampa', tutti('.ps-ability', root).map(r => [testo(r.querySelector('.ps-ability-label')), testo(r.querySelector('.ps-ability-mod'))]),
        CARATTERISTICHE.map(c => [p.sigle[c], segno(a.mod(c))]));
    for (const r of tutti('.ps-ability', root))
        v.uguale('stampa punteggio ' + testo(r.querySelector('.ps-ability-label')),
            segno(Math.floor((Number(testo(r.querySelector('.ps-ability-score'))) - 10) / 2)), testo(r.querySelector('.ps-ability-mod')));

    const riquadro = (classe: string, titolo: string) => {
        const el = root.querySelector('.ps-' + classe);
        v.uguale('stampa titolo ' + classe, testo(el?.querySelector('.ps-section-title')), titolo);
        return el ?? document.createElement('div');
    };
    const ca = riquadro('ac', s.ca);
    v.uguale('stampa ' + s.ca, testo(ca.querySelector('.ps-ac-total')), String(a.numero('ac')));
    // Con un'armatura la Destrezza ha un massimale e il grado è quello della sua categoria: qui si giudica chi non la porta.
    if (!pg.equippedArmor) {
        const grado = a.numero('proficiency:unarmored');
        verificaPartiStampa(v, 'stampa ' + s.ca, ca.querySelector('.ps-parts'), ['dex', a.mod('dex')], competenza(grado, pg.level), a.numero('ac') - 10);
        verificaCaselle(v, 'stampa ' + s.ca, ca.querySelector('.ps-ranks'), grado);
        coppie(v, 'stampa', [riga(ca.querySelector('.ps-ac-armor') ?? ca)], [[s.armatura, p.armature.unarmored]]);
    }
    if (!pg.equippedShield) coppie(v, 'stampa', [riga(ca.querySelector('.ps-ac-shield') ?? ca)], [[s.scudo, '—']]);

    const ts = riquadro('saves', s.salvezze);
    const righeTs = tutti('.ps-save-row', ts);
    const nomeTotale = (r: Element): Coppia => [testo(r.querySelector('.ps-save-name')), testo(r.querySelector('.ps-save-total'))];
    coppie(v, 'stampa', righeTs.map(nomeTotale), SALVEZZE.map(([k]) => [p.salvezze[k], segno(a.numero(k))]));
    for (const [k, car] of SALVEZZE) {
        const r = righeTs.find(x => nomeTotale(x)[0] === p.salvezze[k]);
        if (!r) continue;
        const grado = a.numero('proficiency:' + k);
        verificaCaselle(v, 'stampa ' + p.salvezze[k], r.querySelector('.ps-ranks'), grado);
        verificaPartiStampa(v, 'stampa ' + p.salvezze[k], r.querySelector('.ps-parts'), [car, a.mod(car)], competenza(grado, pg.level), a.numero(k));
    }
    const perc = riquadro('perception', p.percezione);
    const gradoPerc = a.numero('proficiency:perception');
    coppie(v, 'stampa', tutti('.ps-save-row', perc).map(nomeTotale), [[p.percezione, segno(a.numero('perception'))]]);
    verificaCaselle(v, 'stampa ' + p.percezione, perc.querySelector('.ps-ranks'), gradoPerc);
    verificaPartiStampa(v, 'stampa ' + p.percezione, perc.querySelector('.ps-parts'), ['wis', a.mod('wis')], competenza(gradoPerc, pg.level), a.numero('perception'));
    coppie(v, 'stampa', tutti('.ps-line', perc).map(riga), [[p.sensi, sensiAttesi(v, pg, true) || '—']]);

    const pf = riquadro('hp', s.pf);
    coppie(v, 'stampa', tutti('.ps-hp-cell', pf).map(c => [testo(c.querySelector('.ps-field-label')), testo(c.querySelector('.ps-hp-value'))]),
        [[s.massimi, a.numero('maxHP')], [s.attuali, ''], [s.temporanei, '']]);
    // Si muore a Morente 4, a 5 con Diehard (Player Core). Ferito conta fino a uno in meno.
    const gruppi = new Map<string, number>();
    let gruppo = '';
    for (const x of tutti('.ps-track > *', pf)) {
        if (x.matches('.ps-muted')) gruppi.set(gruppo = testo(x), 0);
        else gruppi.set(gruppo, (gruppi.get(gruppo) ?? 0) + 1);
    }
    const morte = haTalento(pg, 'diehard') ? 5 : 4;
    coppie(v, 'stampa caselle', [...gruppi], [[s.morente, morte], [s.ferito, morte - 1]]);
    verificaDifese(v, tutti('.ps-defenses .ps-line', root).map(riga), pg);

    const mostrate = tutti('.ps-skill-row', root);
    const attese = abilitaAttese(pg, a, v.lingua);
    const fuori = Number(/\+(\d+)/.exec(testo(root.querySelector('[data-more="skills"]')))?.[1] ?? 0);
    v.uguale('stampa abilità', mostrate.length + fuori, attese.length);
    v.uguale('stampa colonne delle abilità', tutti('.ps-skill-head > span', root).map(testo).filter(Boolean).join(' | '),
        [s.mod, s.totale, [s.mod, p.competenza, p.oggettoBreve, p.armaturaBreve].join(' · ')].join(' | '));
    for (const r of mostrate) {
        const scritto = testo(r.querySelector('.ps-skill-name'));
        const x = attese.find(y => y.nome === scritto);
        if (!x) { v.errori.add('stampa abilità in più ' + scritto); continue; }
        const dove = 'stampa ' + scritto;
        const car = caratteristicaAbilita(x.id);
        verificaCaselle(v, dove, r.querySelector('.ps-ranks'), x.grado);
        v.uguale(dove + ' totale', testo(r.querySelector('.ps-skill-total')), segno(x.totale));
        if (!car) continue;
        v.uguale(dove + ' caratteristica', testo(r.querySelector('.ps-skill-ability')), p.sigle[car]);
        const parti = testo(r.querySelector('.ps-skill-parts')).split(' · ');
        // Senza addestramento la competenza può venire da Sapienza Bardica o Improvvisazione Istintiva: conta la somma.
        v.uguale(dove + ' parti', parti.slice(0, x.grado ? 2 : 1).join(' '), [a.mod(car), ...(x.grado ? [competenza(x.grado, pg.level)] : [])].map(segno).join(' '));
        v.uguale(dove + ' somma delle parti', parti.length === 4 ? parti.reduce((n, y) => n + Number(y), 0) : parti.join(' '), x.totale);
    }

    const altro = new Map(tutti('.ps-other .ps-line', root).map(riga));
    coppie(v, 'stampa', [...altro.keys()].map(k => [k, '']), [p.velocita, p.lingue, s.cdClasse, s.armi, s.armature].map(k => [k, '']));
    const valore = (k: string) => String(altro.get(k) ?? '');
    v.uguale('stampa ' + p.velocita, valore(p.velocita).replace(ALTRI, ''), velocitaAttesa(pg, a, v.lingua, ' · '));
    const lingue = voci(valore(p.lingue));
    v.uguale('stampa ' + p.lingue, lingue.scritte.length + lingue.fuori, pg.languages?.length ?? 0);
    const classe = nomeClasse(pg, v.lingua);
    if (classe) v.uguale('stampa ' + s.cdClasse, voci(valore(s.cdClasse), ' · ').scritte[0], classe + ' ' + a.numero('classDC'));
    for (const [k, nomi] of [[s.armi, p.armi], [s.armature, p.armature]] as const) {
        const { scritte, fuori } = voci(valore(k));
        for (const [categoria, etichetta] of Object.entries(nomi)) {
            const grado = a.numero('proficiency:' + categoria);
            const trovata = scritte.filter(x => x.startsWith(etichetta + ' ('));
            // Una categoria senza addestramento può mancare; una addestrata manca solo se il riquadro è pieno.
            if (trovata.length || grado && !fuori) v.uguale('stampa ' + k + ' ' + etichetta, trovata.join(', '), etichetta + ' (' + p.lettere[grado] + ')');
        }
    }
}

/** Difese: le cinque voci in ordine, ognuna coi numeri del suo elenco. */
function verificaDifese(v: Verifica, righe: Coppia[], pg: Character) {
    const s = PAROLE_STAMPA[v.lingua];
    v.uguale('stampa difese', righe.slice(0, 4).concat(righe.slice(-1)).map(([e]) => e).join(', '), s.difese.join(', '));
    const numeri: (number[] | undefined)[] = [pg.resistances?.map(r => r.value), pg.weaknesses?.map(r => r.value), undefined, pg.fastHealing?.map(r => Number(r.value))];
    for (const [i, valori] of numeri.entries()) {
        const scritto = String(righe[i]?.[1] ?? '');
        if (!valori || ALTRI.test(scritto)) continue;
        v.uguale('stampa ' + s.difese[i], (scritto.match(/(?<![\d,.])\d+(?![\d,.]*\s*m\b)/g) ?? []).slice(0, valori.length).join(' '), valori.join(' '));
        if (!valori.length) v.uguale('stampa ' + s.difese[i] + ' vuote', scritto, '');
    }
}

/** Pagine 2 e 3: intestazione, slot dei talenti col loro nome, inventario, costo delle azioni. */
export function verificaPagine23(v: Verifica, root: ParentNode, pg: Character, azioni: Copione) {
    const p = PAROLE[v.lingua], s = PAROLE_STAMPA[v.lingua];
    const classe = nomeClasse(pg, v.lingua);
    for (const h of tutti('.ps-subhead', root)) if (classe)
        coppie(v, 'stampa intestazione', [[testo(h.querySelector('.ps-subhead-name')), testo(h.querySelector('.ps-subhead-info'))]],
            [[pg.name, p.livello + ' ' + pg.level + ' · ' + classe]]);
    for (const x of azioni) {
        if (x.a !== 'talento' || x.livello > pg.level) continue;
        const talento = pg.feats.find(f => f.level === x.livello && getFeatById(f.featId)?.name === x.nome);
        const blocco = root.querySelector('.ps-level-row[data-level="' + x.livello + '"]');
        if (!talento || !blocco) continue;
        const nome = localizedName(getFeatById(talento.featId), v.lingua);
        const etichette = tutti('.ps-slot', blocco).filter(r => testo(r.querySelector('.ps-slot-name')) === nome).map(r => testo(r.querySelector('.ps-slot-tag')));
        if (!etichette.length && blocco.querySelector('[data-more="level"]')) continue;
        if (!etichette.includes(s.posti[x.posto])) v.errori.add('stampa livello ' + x.livello + ' ' + nome + ': ' + etichette.join(', ') + ' ≠ ' + s.posti[x.posto]);
    }
    if (!pg.equipment.length) {
        const [volume, ricchezza] = tutti('.ps-inventory .ps-line-strip', root).map(r => testo(r));
        v.uguale('stampa ' + s.volume, /^\S+ \S+/.exec(volume ?? '')?.[0], s.volume + ': 0');
        // Si investono al massimo 10 oggetti al giorno (GM Core).
        v.uguale('stampa ' + s.investiti, (volume ?? '').split(' · ').at(-1), s.investiti + ': 0/10');
        v.uguale('stampa ' + s.ricchezza, ricchezza, s.ricchezza + ': '
            + (['pp', 'gp', 'sp', 'cp'] as const).map(c => (pg.currency?.[c] ?? 0) + ' ' + s.monete[c]).join(' · '));
    }
    const segni: Record<string, string> = { '1': '◆', '2': '◆◆', '3': '◆◆◆', ...s.azioni };
    for (const r of tutti('.ps-act-cost', root)) {
        const atteso = segni[r.dataset.cost ?? ''];
        // Una voce passiva non ha simbolo.
        if (atteso && testo(r) && testo(r) !== atteso) v.errori.add('stampa costo ' + testo(r.parentElement?.querySelector('.ps-act-name')) + ': ' + testo(r) + ' ≠ ' + atteso);
    }
}

/** Le caselle di una riga: «rimasti/massimo», come il contatore della scheda. */
const contaCaselle = (el: Element | null | undefined) => {
    const caselle = el ? tutti('.ps-box', el) : [];
    return caselle.filter(c => !c.matches('.ps-box-on')).length + '/' + caselle.length;
};

/** Pagina 4: numeri della voce di classe, caselle degli slot, Punti Focalizzazione, usi degli innati. */
export function verificaPagina4(v: Verifica, root: ParentNode, pg: Character, a: Attesi) {
    const p = PAROLE[v.lingua], s = PAROLE_STAMPA[v.lingua];
    const sc = pg.spellcasting;
    const righe = tutti('.ps-page-4 .ps-sp-col > *', root);
    const numeri = new RegExp('^(?:(?:' + Object.values(s.tradizioni).join('|') + ') · )?(?:' + Object.values(p.sigle).join('|') + ') · ' + p.attacco
        + ' [+-]\\d+ · ' + p.cd + ' \\d+ · (?:' + p.gradi.join('|') + ')$');
    for (const r of tutti('.ps-page-4 .ps-sp-entry-stats', root)) if (!numeri.test(testo(r))) v.errori.add('stampa numeri della voce ' + testo(r));

    const inizio = righe.findIndex(r => r.matches('[data-entry="class"]'));
    const bardo = !!sc && a.giudicato('spellDC') !== undefined && nomeClasse(pg, 'en') === 'Bard';
    const chierico = nomeClasse(pg, 'en') === 'Cleric';
    const mago = nomeClasse(pg, 'en') === 'Wizard';
    if ((bardo || chierico || mago || nomeClasse(pg, 'en') === 'Sorcerer') && inizio < 0) v.errori.add('stampa voce di classe assente');
    if (sc && inizio >= 0) {
        const voce = righe[inizio];
        if (bardo) v.uguale('stampa voce', testo(voce.querySelector('.ps-sp-entry-title')), s.tradizioni.occult + ' · ' + s.tipi.spontaneous);
        if (mago) v.uguale('stampa voce', testo(voce.querySelector('.ps-sp-entry-title')), s.tradizioni.arcane + ' · ' + s.tipi.prepared);
        if (chierico) v.uguale('stampa voce', testo(voce.querySelector('.ps-sp-entry-title')), s.tradizioni.divine + ' · ' + s.tipi.prepared);
        const chiave = sc.keyAbility as Caratteristica;
        v.uguale('stampa numeri della voce', testo(voce.querySelector('.ps-sp-entry-stats')), [p.sigle[chiave], p.attacco + ' ' + segno(a.numero('spellAttack')),
            p.cd + ' ' + a.numero('spellDC'), p.gradi[Math.max(a.numero('proficiency:spellDC'), gradoEsterno(pg, 'spellDC'))]].join(' · '));
        const fine = righe.findIndex((r, i) => i > inizio && r.matches('.ps-sp-entry,[data-heading]:not([data-heading="cantrips"])'));
        const blocco = righe.slice(inizio, fine < 0 ? undefined : fine);
        const ranghi = blocco.filter(r => r.matches('[data-rank]'));
        const slot = Object.entries(sc.spellSlots).filter(([g, x]) => +g && x?.max);
        if (chierico || mago) {
            // Una casella per riga, anche per gli slot vuoti. L'ordine distingue quale preparazione è stata spesa.
            coppie(v, 'stampa slot', ranghi.map(r => {
                const stati = [];
                for (const x of blocco.slice(blocco.indexOf(r) + 1)) {
                    if (!x.matches('.ps-sp-spell')) break;
                    stati.push(contaCaselle(x));
                }
                v.uguale('stampa slot in intestazione', tutti('.ps-box', r).length, 0);
                return [testo(r.querySelector('.ps-sp-rank-name')), stati.join(' ')];
            }), slot.map(([g, x]) => [s.grado + ' ' + g, Array.from({ length: x.max }, (_, i) =>
                sc.preparedSlots?.[+g]?.[i]?.expended ? '0/1' : '1/1').join(' ')]));
            const fonte = v.lingua === 'it' ? 'Sorgente divina' : 'Divine Font';
            coppie(v, 'stampa fonte', blocco.filter(r => r.matches('[data-restricted="divine-font"]'))
                .map(r => [testo(r.querySelector('.ps-sp-rank-name')), contaCaselle(r.querySelector('.ps-ranks'))]),
            (sc.restrictedSlots ?? []).filter(x => x.source === 'divine-font')
                .map(x => [fonte + ' · ' + s.grado + ' ' + x.rank, (x.max - x.used) + '/' + x.max]));
        } else {
            coppie(v, 'stampa slot', ranghi.map(r => [testo(r.querySelector('.ps-sp-rank-name')), contaCaselle(r.querySelector('.ps-ranks'))]),
                slot.map(([g, x]) => [s.grado + ' ' + g, (x.max - x.used) + '/' + x.max]));
        }
        const trucchetti = righe.slice(inizio, fine < 0 ? undefined : fine).find(r => r.matches('[data-heading="cantrips"]'));
        if (trucchetti) v.uguale('stampa trucchetti', testo(trucchetti.querySelector('span')), p.trucchetti);
    }
    const focus = righe.find(r => r.matches('[data-heading="focus"]'));
    const punti = a.numero('focusPoints');
    if (focus) coppie(v, 'stampa', [[testo(focus.querySelector('span')), ''], [testo(focus.querySelector('.ps-sp-heading-count')), contaCaselle(focus.querySelector('.ps-ranks'))]],
        [[s.focalizzazione, ''], [p.focalizzazione, punti + '/' + punti]]);
    else if (punti && sc?.focusSpells?.length) v.errori.add('stampa ' + s.focalizzazione + ' assenti');

    const attesi = innatiAttesi(v, pg);
    const innati = righe.findIndex(r => r.matches('[data-heading="innate"]'));
    if (innati >= 0) v.uguale('stampa innati', testo(righe[innati].querySelector('span')), s.innati);
    const fine = righe.findIndex((r, i) => i > innati && r.matches('[data-heading],.ps-sp-entry'));
    const scritti = innati < 0 ? [] : righe.slice(innati + 1, fine < 0 ? undefined : fine).filter(r => r.matches('.ps-sp-spell'));
    coppie(v, 'stampa usi innati', scritti.map(r => {
        const usi = r.querySelector('.ps-sp-usage');
        return [testo(r.querySelector('.ps-sp-name')), usi?.querySelector('.ps-box') ? contaCaselle(usi) : testo(usi)];
    }), attesi);
}

/** I Colpi della pagina 1 contro le righe della scheda aperta: stesso nome, stessi attacchi, stesso danno. */
export function verificaColpiStampati(v: Verifica, stampa: ParentNode, pannello: ParentNode) {
    const p = PAROLE[v.lingua], s = PAROLE_STAMPA[v.lingua];
    const tabelle = tutti('.ps-strikes', stampa);
    v.uguale('stampa colonne dei Colpi', tabelle.map(t => tutti('.ps-strikes-head > span', t).map(testo).join(' ')).join(' | '),
        [s.mischia, s.distanza].map(k => [k, p.attacco, p.danni.replace(/:$/, '')].join(' ')).join(' | '));
    const scrivi = (nome: string, attacco: string, danno: string) => nome + ' ' + attacco + ' ' + formula(danno);
    const stampati = tutti('.ps-strike-row:not(.ps-strike-blank)', stampa).map(r =>
        scrivi(testo(r.querySelector('.ps-strike-name')), testo(r.querySelector('.ps-strike-attack')), testo(r.querySelector('.ps-strike-damage'))));
    const scheda = tutti('.weapon-card', pannello).map(c => scrivi(testo(c.querySelector('.weapon-name')), testo(c.querySelector('.attack-bonus-value')),
        c.querySelector<HTMLElement>('.damage-row .damage-value')?.title ?? ''));
    const fuori = tutti('[data-more="strikes"]', stampa).reduce((n, x) => n + Number(/\d+/.exec(testo(x))?.[0] ?? 0), 0);
    v.uguale('stampa numero dei Colpi', stampati.length + fuori, scheda.length);
    const residui = [...scheda];
    for (const colpo of stampati) {
        const i = residui.indexOf(colpo);
        if (i < 0) v.errori.add('stampa Colpo diverso dalla scheda: ' + colpo);
        else residui.splice(i, 1);
    }
}

export function verificaStampa(v: Verifica, stampa: ParentNode, pg: Character, a: Attesi, azioni: Copione) {
    verificaPagina1(v, stampa, pg, a);
    verificaPagine23(v, stampa, pg, azioni);
    verificaPagina4(v, stampa, pg, a);
}
