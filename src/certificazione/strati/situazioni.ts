/** Situazioni L7. Ogni prova riparte dalla stessa scheda al 20°. */
import type { Character, EquippedItem } from '../../types';
import { getConditions, getFeatById, getShields, getWeapons, skills } from '../../data';
import { getOfferableAllyBuffs } from '../../components/desktop/MyAllyOffersSection';
import { addManualAllyOffer, ownCardId } from '../../utils/allyOffers';
import { BARD_COMPOSITION_TOGGLE, hasBardCompositionCritSpec, isBardCompositionOn } from '../../utils/bardComposition';
import { hasAvengerRacket } from '../../utils/rogueAvenger';
import { canUseDexToDamage } from '../../utils/rogueRacket';
import { addPrey, getHuntedPrey } from '../../utils/rangerHuntPrey';
import { calculateConditionPenalties, getConditionSlug, getEffectiveConditions } from '../../utils/conditionModifiers';
import { attackContribution, damageModifiers, getAbilityModifier } from '../../utils/pf2e-math';
import { getEquippedStrikeItems, getStrikeLine } from '../../utils/strikeData';
import { prepareCharacterUpdate } from '../../utils/characterUpdate';
import { getEffectSourceRule, getSuggestedEffects } from '../../utils/effectSuggestions';
import { effectChoiceFacts } from '../../utils/effectChoiceFacts';
import { initialEffectRank } from '../../utils/effectPickerRank';
import { withWeaponOptions } from '../../utils/weaponChoiceEffects';
import { createActiveEffect, defaultEffectChoices, effectChoicesComplete, normalizeEffectChoices } from '../../utils/effectInstances';
import { buyDefenseCopy } from '../../utils/sheetCharacterActions';
import { getShieldDisplayStats } from '../../utils/shieldStats';
import { activateEffect } from '../../utils/effectActivation';
import { collectSituationalEffects, groupsForPanel, listOptionalRollModifiers } from '../../utils/situationalEffects';
import { isToggleOn, setSituationToggle } from '../../utils/situationalToggles';
import { getActiveDebilitations, getAvailableDebilitations, getDebilitatingStrikeModifiers, toggleDebilitation } from '../../utils/rogueDebilitations';
import { getInitiativeCheck, getInitiativeReadiness, getInitiativeSkills } from '../../utils/initiativeSkill';
import { calculateSkills, getPerceptionMod } from '../../utils/sheetStats';
import { getSheetContext, makePrintTranslator } from '../../utils/printSheet';
import { TRAIT_IT } from '../../utils/traitLabel';
import { ABILITA, type Atteso, type TabellaClasse } from '../atteso.schema';
import type { Attesi } from '../oracolo/origine';
import { deltaDanno, haTalento, misura, slug, voceDi, type Risultato } from './numeri';
import { elementoIra, verificaIra, verificaPotenza, verificaResistenze } from './iraELancio';
import { misuraSituazione, verificaOndata, verificaSelettori } from './tiriSituazioni';

/** Le posizioni che chiedono uno scudo impugnato, e lo scudo con cui si provano (Buckler Dance vuole un brocchiere) */
const POSIZIONI_CON_SCUDO: Readonly<Record<string, string>> = { "Paragon's Guard": 'Steel Shield', 'Buckler Dance': 'Buckler' };

export function doppioni(id: string[], dove: string, r: Risultato) {
    for (const k of new Set(id)) r.verifica(dove + '/' + k, 1, id.filter(x => x === k).length);
}

type Gruppi = { toggle: string; on?: boolean; effects: { id: string; predicate?: unknown; value?: number; bonusType?: string; selectors?: string[] }[] }[];
/**
 * Un effetto che vale con l'una o con l'altra condizione (Lifeblood's Call: «wounded and doomed… whenever you have one or both») sta sotto
 * tutte e due: conta una volta sola, al primo gruppo. Vale solo se i dati le mettono nello stesso `or`, anche col grado («wounded:2»); due
 * righe nello stesso gruppo restano doppie.
 */
export function alternativa(toggle: string, e: Gruppi[number]['effects'][number], gruppi: Gruppi) {
    const primo = gruppi.find(g => g.effects.some(x => x.id === e.id))!.toggle;
    if (primo === toggle || gruppi.find(g => g.toggle === toggle)?.effects.filter(x => x.id === e.id).length !== 1) return false;
    // Il pannello può consumare l'intero predicato. Recuperalo solo se la regola è univoca.
    let predicato = e.predicate;
    // La stessa regola condizionata da due interruttori compare in entrambi i gruppi.
    // Verifica l'AND nei dati della regola, mai solo l'identità delle righe in pagina.
    const congiunta = /^feat:([^:]+):(CreatureSize|BaseSpeed):\d+$/.exec(e.id);
    if (congiunta) {
        const regole = getFeatById(congiunta[1])?.rules?.filter(x => x.key === congiunta[2]);
        const condizioni = regole?.length === 1 && regole[0].predicate;
        if (Array.isArray(condizioni) && [primo, toggle].every(t => condizioni.includes(t))) return true;
    }
    const id = /^feat:([^:]+):FlatModifier:\d+$/.exec(e.id)?.[1];
    if (id && predicato === undefined) {
        const regole = getFeatById(id)?.rules?.filter(x => x.key === 'FlatModifier' && x.value === e.value
            && x.type === e.bonusType && e.selectors?.length === 1 && x.selector === e.selectors[0]);
        if (regole?.length === 1) predicato = regole[0].predicate;
    }
    return Array.isArray(predicato) && predicato.some(p => {
        const scelte = (p as { or?: unknown[] } | null)?.or ?? [];
        // La condizione già presente arriva come alternativa soddisfatta, `{ and: [] }`
        const presente = scelte.some(x => JSON.stringify(x) === '{"and":[]}');
        return [primo, toggle].every(t => scelte.some(x => typeof x === 'string' && (x === t || x.startsWith(t + ':')))
            || presente && !!gruppi.find(g => g.toggle === t)?.on);
    });
}

function righe(c: Character, dove: string, r: Risultato) {
    const pannello = collectSituationalEffects(c);
    const gruppi = groupsForPanel(pannello.groups);
    doppioni(gruppi.map(g => g.toggle), dove + '/gruppi', r);
    doppioni(gruppi.flatMap(g => g.effects.filter(e => !alternativa(g.toggle, e, gruppi)).map(e => e.id)), dove + '/pannello', r);
    const spunte = listOptionalRollModifiers(c);
    doppioni(spunte.map(x => x.id), dove + '/opzioni', r);
    doppioni(listOptionalRollModifiers(c, { forStrike: true }).map(x => x.id), dove + '/opzioni-colpo', r);
    doppioni((c.activeEffects ?? []).map(e => e.effectId), dove + '/carte', r);
    return { ...pannello, spunte };
}

const contro = /\b((?:fortitude|reflex|will)(?: saves?| saving throws?)?|saves|saving throws|perception(?: checks)?|[a-z]+ checks) against ([a-z-]+)\b/g;
const possessivoContro = new RegExp('\\byour (?=' + contro.source + ')', 'g');

// Un unico soggetto comprende anche il PG. Conserva «you» per delimitare
// la clausola e togli il possessivo solo davanti a una statistica coordinata.
function testoBonus(testo: string, nonGiudicato?: (soggetto: string) => void) {
    return testo.toLowerCase().replace(/[−–]/g, '-')
        .replace(/\byou and (?:all )?(?:your )?allies(?: in the area)? (?=gain\b)/g, 'you ')
        // Altre qualifiche degli alleati: escludi la clausola anche dalle richieste di copertura.
        .replace(/\b(you and (?:[\w-]+ )*?allies(?: [\w-]+)*?) gain\b[^;.]*?(?=[;.]|$|(?:,|\b(?:and|but|while))\s+you\b)/g,
            (_, soggetto: string) => {
                nonGiudicato?.(soggetto);
                return ';';
            })
        .replace(possessivoContro, '')
        .replace(/\bagainst being controlled\b/g, 'against controlled')
        .replace(/\byour (?=(?:attack rolls|damage rolls|saves|saving throws)\b)/g, '');
}

// Accetta solo variazioni direttamente numeriche. Una condizione, una durata o una CD
// nel testo non sono, da sole, una variazione del valore sulla scheda.
export function cambi(testo: string): Map<string, number> {
    return cambiNormalizzati(testoBonus(testo));
}

function cambiNormalizzati(testo: string, diStato?: Set<string>): Map<string, number> {
    const out = new Map<string, number>();
    const nomi: Record<string, string> = {
        ac: 'ac', speed: 'speed', initiative: 'initiative', perception: 'perception', 'class dc': 'classDC',
        'spell dc': 'spellDC', 'attack rolls': 'attack', 'damage rolls': 'damage', 'spell attack': 'spellAttack',
        fortitude: 'fortitude', reflex: 'reflex', will: 'will', 'max hp': 'maxHP', 'temporary hp': 'temporaryHP',
    };
    for (const frase of testo.replace(/\byou gain (?:a )?(?=[+-]\d)/g, '').split(/[;.]/)) {
        let precedente: number | undefined;
        let stato = false;
        for (const parte of frase.split(/,|\band\b/).map(x => x.trim()).filter(Boolean)) {
            const prima = /^([+-]\d+)\s+(?:(?:status|circumstance|item) )?(?:(?:bonus|penalty) )?(?:to )?([a-z ]+)$/.exec(parte);
            const dopo = /^([a-z ]+?)\s*:?\s*([+-]\d+)$/.exec(parte);
            const nome = (prima?.[2] ?? dopo?.[1] ?? parte).replace(/^ac against (?:that|the triggering) attack$/, 'ac');
            if (prima || dopo) {
                precedente = Number(prima?.[1] ?? dopo?.[2]);
                stato = /\bstatus\b/.test(parte);
            }
            const chiavi = nome === 'saving throws' || nome === 'saves' ? ['fortitude', 'reflex', 'will'] : [nomi[nome]];
            if (!chiavi[0]) precedente = undefined;
            if (precedente !== undefined) for (const stat of chiavi) {
                out.set(stat, precedente);
                if (stato) diStato?.add(stat);
                else diStato?.delete(stat);
            }
        }
    }
    return out;
}

type Valori = Record<string, number>;
type Debilitazione = NonNullable<TabellaClasse['choiceLists']['debilitations']>[number];
type Tick = ReturnType<typeof getDebilitatingStrikeModifiers>[number];

type Dichiarazione = { changes: string; delta?: Valori };
const nessuna = (testo: string) => /^(none|nessuna|no (?:numeric )?change)\.?$/i.test(testo.trim());

export function richiestaCompleta(casi: Dichiarazione[]) {
    return casi.some(s => s.delta !== undefined || nessuna(s.changes));
}

export function dichiaraVariazione(s: Dichiarazione) {
    return richiestaCompleta([s]) || cambi(s.changes).size > 0;
}

export function verificaIniziativa(nome: string, base: Valori, dopo: Valori, r: Risultato) {
    for (const k of new Set([...Object.keys(base), ...Object.keys(dopo)])) {
        if (k !== 'initiative') r.verifica(nome + '/invariato/' + k, base[k], dopo[k]);
    }
}

// La sessione Vitest installa questa cache solo per la durata del confronto.
// Una nuova scheda immutabile (anche per un solo toggle) richiede due nuove letture.
export function spuntePerScheda(leggi: typeof listOptionalRollModifiers): typeof listOptionalRollModifiers {
    const normali = new WeakMap<Character, ReturnType<typeof leggi>>();
    const colpi = new WeakMap<Character, ReturnType<typeof leggi>>();
    return (pg, opzioni) => {
        const cache = opzioni?.forStrike ? colpi : normali;
        const note = cache.get(pg);
        if (note) return note;
        const nuove = leggi(pg, opzioni);
        cache.set(pg, nuove);
        return nuove;
    };
}

export function verificaDifferenze(nome: string, delta: Valori, base: Valori, dopo: Valori, r: Risultato) {
    for (const k of new Set([...Object.keys(base), ...Object.keys(dopo), ...Object.keys(delta)])) {
        const dove = nome + '/delta/' + k;
        if (!(k in delta)) r.verifica(dove, base[k], dopo[k]);
        else if (!(k in base) || !(k in dopo)) r.verifica(dove, 'misura presente', undefined);
        else r.verifica(dove, delta[k], dopo[k] - base[k]);
    }
}

export function controllaEffetto(nome: string, testo: string, base: Valori, dopo: Valori, r: Risultato) {
    if (nessuna(testo)) {
        verificaDifferenze(nome, {}, base, dopo, r);
        return 1;
    }
    testo = testoBonus(testo, soggetto => r.manca(nome + '/non giudicato/' + soggetto));
    // Il contratto di copertura è separato dal parser. Se il parser perde una
    // statistica richiesta, il suo contatore resta a zero anche senza scarti.
    const richieste = new Set<string>();
    const attacchi = Object.keys(base).filter(k => k.startsWith('attack:'));
    if (/\battack rolls\b/i.test(testo) && /[+−-]\d/.test(testo)) {
        for (const k of attacchi) richieste.add(k);
        if (base.spellAttack) richieste.add('spellAttack');
    }
    if (/\bto AC against that attack/i.test(testo)) richieste.add('ac');
    for (const k of richieste) r.richiedi(nome + '/' + k);
    const tiriDanno = Object.keys(base).filter(k => k.startsWith('spellDamage:') ||
        (k.startsWith('damage:') && !base['senzaDanno:' + k.slice(7)]));
    if (/\bdamage rolls\b/i.test(testo) && /[+−-]\d/.test(testo))
        for (const k of tiriDanno) r.richiedi(nome + '/' + k);
    const diStato = new Set<string>();
    const variazioni = cambiNormalizzati(testo, diStato);
    for (const [k, delta] of variazioni) {
        const chiavi = k === 'damage' ? tiriDanno : Object.keys(base).filter(x => x === k || x.startsWith(k + ':'));
        if (k === 'attack' && base.spellAttack) chiavi.push('spellAttack');
        if (!chiavi.length) r.manca(nome + '/' + k);
        for (const x of chiavi) {
            r.verifica(nome + '/' + x, deltaDanno(base, x, delta), dopo[x] - base[x]);
            if (x.startsWith('damage:') && diStato.has(k)) {
                const stato = 'statusDamage:' + x.slice(7);
                r.richiedi(nome + '/' + stato);
                if (stato in base && stato in dopo) r.verifica(nome + '/' + stato, delta, dopo[stato] - base[stato]);
            }
        }
    }
    // Un tratto non migliora il tiro ordinario. La misura del tiro con
    // spunta è un bonus netto, che può essere già disponibile a riposo.
    const attese = new Map<string, number>();
    const tratti = new Set<string>();
    // «it gets … and -2 …» mantiene il destinatario. Con un soggetto
    // esplicito dopo la congiunzione comincia invece un'altra clausola.
    const clausole = /[;.]|(?:,|\b(?:and|but|while))\s+(?=(?:(?:the|an?|your) )?(?:you|your|allies|ally|targets?|that creature|enem(?:y|ies)|foes?|it)\b)/;
    for (const frase of testo.split(clausole)) {
        if (/\b(?:allies|ally|targets?|that creature|enem(?:y|ies)|foes?|it (?:gets|takes|gains))\b/.test(frase)) continue;
        for (const m of frase.matchAll(contro)) {
            const valore = frase.slice(0, m.index).match(/[+-]\d+/g)?.at(-1);
            if (!valore || /^(you|it|them|him|her|us|that|the|this|those|these|effects?)$/.test(m[2])) continue;
            const tratto = trattoSingolare(m[2]);
            if (!tratto) {
                r.verifica(nome + '/plurale non gestito/' + m[2], 'tratto al singolare', m[2]);
                continue;
            }
            const tipo = m[1].replace(/ (?:saves?|saving throws?|checks)$/, '');
            const chiavi = tipo === 'saves' || tipo === 'saving throws' ? ['fortitude', 'reflex', 'will']
                : [m[1].endsWith(' checks') && tipo !== 'perception' ? 'skill:' + tipo : tipo];
            tratti.add(tratto);
            for (const k of chiavi) {
                r.verifica(nome + '/ordinario/' + k, base[k], dopo[k]);
                attese.set('contro:' + k + ':' + tratto, Number(valore));
            }
        }
    }
    for (const [k, valore] of attese) r.verifica(nome + '/' + k, valore, dopo[k]);
    if (tratti.size) for (const k of Object.keys(dopo)) {
        const destinatario = k.split('|')[0];
        if (destinatario.startsWith('contro:') && tratti.has(destinatario.split(':').at(-1)!) && !attese.has(destinatario))
            r.verifica(nome + '/non previsto/' + k, base[k], dopo[k]);
    }
    return variazioni.size + attese.size;
}

// Solo le chiavi del lessico, mai i valori tradotti o le spunte del PG.
function trattoSingolare(parola: string) {
    if (!parola.endsWith('s') || TRAIT_IT[parola]) return parola;
    return [parola.slice(0, -1), parola.replace(/es$/, ''), parola.replace(/ies$/, 'y')]
        .find(s => TRAIT_IT[s]);
}

export function verificaDebilitazione(d: Debilitazione, tick: Tick | undefined, cd: number, r: Risultato) {
    const nome = 'debilitazione/' + d.key;
    const dadi = d.effect.match(/\d+d\d+/)?.[0];
    if (dadi) {
        const persistente = /persistent|bleed/i.test(d.effect);
        r.verifica(nome + '/persistenti', persistente ? dadi : undefined, tick?.persistentRoll?.base);
        r.verifica(nome + '/colpo', persistente ? undefined : dadi, tick?.dice);
        if (/precision/i.test(d.effect)) r.verifica(nome + '/tipo', 'precision', tick?.bonusType);
    }
    if (d.key.startsWith('weakness')) {
        const valore = d.effect.match(/\b\d+\b/)?.[0];
        r.verifica(nome + '/debolezza', valore, tick?.source?.match(/weakness (\d+)/i)?.[1]);
    }
    if (d.key === 'critical') {
        r.verifica(nome + '/critico', true, tick?.critical);
        r.verifica(nome + '/Tempra', true, /fortitude/i.test(tick?.source ?? ''));
        r.verifica(nome + '/CD', String(cd), tick?.source?.match(/DC (\d+)/)?.[1]);
    }
}

/**
 * Le righe sull'arma con una sola debilitazione scelta: la sua, una volta, più una sola riga dei 2d6 di Debilitazioni Precise per chi le ha
 * (`precise`, dalla tabella attesa), perché valgono contro chi è già marcato. Se la scelta sono proprio i 2d6, la riga è una in tutto.
 * Il totale chiuso scopre i doppioni anche con un altro identificativo. Restituisce la riga della scelta.
 */
export function verificaRigheDebilitazione(id: string, tick: Tick[], precise: boolean, r: Risultato): Tick | undefined {
    const nome = 'debilitazione/' + id;
    const scelte = tick.filter(x => x.id.split(':').at(-1) === id);
    r.verifica(nome + '/scelta', 1, scelte.length);
    r.verifica(nome + '/2d6', precise ? 1 : 0, tick.filter(x => x.dice === '2d6' && x.bonusType === 'precision').length);
    r.verifica(nome + '/righe', precise && id !== 'precision-damage' ? 2 : 1, tick.length);
    return scelte[0];
}

export function elencoAtteso(nome: string, attese: string[], lette: string[], r: Risultato) {
    for (const k of attese) {
        r.richiedi(nome + '/' + k);
        r.verifica(nome + '/' + k, 1, lette.filter(x => x === k).length);
    }
}

// Player Core, appendice delle condizioni. Una sola condizione per prova,
// valore 2 per le graduate. Le concessioni sono incluse nel delta finale.
export function verificaPenalita(nome: string, base: Valori, dopo: Valori, r: Risultato, c?: Character, ingrandito?: Set<string>) {
    const cond = nome.split('/').at(-1);
    const chiavi = Object.keys(base);
    const salvezze = ['fortitude', 'reflex', 'will'];
    const prove = chiavi.filter(k => k.startsWith('skill:'));
    const attacchi = chiavi.filter(k => k.startsWith('attack:'));
    const finestre = chiavi.filter(k => /^window(DC|Attack):/.test(k));
    const magia = ['spellAttack', 'spellDC', ...finestre];
    const magieDi = (...attributi: string[]) => finestre.filter(k =>
        attributi.some(a => base['windowAbility:' + a + k.slice(k.indexOf(':'))]));
    const attacchiMagici = ['spellAttack', ...finestre.filter(k => k.startsWith('windowAttack:'))];
    const valori = new Map<string, number>();
    const applica = (n: number, ...voci: string[]) => {
        for (const k of voci) if (k in base) valori.set(k, n);
    };
    const attributi = (...nomi: string[]) => prove.filter(k => {
        const a = skills.find(s => s.id === k.slice(6))?.ability ?? 'int';
        return nomi.includes(a);
    });
    const classe = c?.classKeyAbility ?? (c?.classDCs?.[0]?.ability);
    // Misura anche il cambio di caratteristica. Il Pugno è accurato come le armi con il tratto.
    const cambi = new Map<string, number | undefined>();
    const colpi = (a: 'str' | 'dex', n: number) => {
        const accurata = (id: string) => base['trait:' + id + ':finesse'] && !base['ranged:' + id];
        const prima = calculateConditionPenalties(c ? getEffectiveConditions(c) : []);
        const con = { ...prima, ...(a === 'str' ? { strBased: Math.min(prima.strBased, n) } : { dexBased: Math.min(prima.dexBased, n) }) };
        // Ricostruisci le alternative dalla scheda di partenza, senza leggere la scelta osservata dopo.
        const armi = new Map((c ? getEquippedStrikeItems(c, getWeapons()) : []).map((item, i) =>
            [(item as EquippedItem).instanceId ?? item.id + '-' + i, item] as const));
        const contesto = { language: 'en' as const, t: makePrintTranslator('en') };
        const forzaBase = getAbilityModifier(c?.abilityScores.str ?? 10);
        const desBase = getAbilityModifier(c?.abilityScores.dex ?? 10);
        for (const k of attacchi) {
            const id = k.slice(7);
            if (c && accurata(id) && !base['attackOverride:' + id]) {
                const item = armi.get(id);
                const linea = item && getStrikeLine(c, item, contesto);
                const arma = linea?.weapon ?? { traits: ['finesse'], range: null };
                const totale = (car: 'str' | 'dex', p: typeof prima) => attackContribution(c, arma, car, p, linea?.weaponRunes?.potencyRune).total;
                const forza = totale('str', con), des = totale('dex', con);
                applica(Math.max(forza, des) - Math.max(totale('str', prima), totale('dex', prima)), k);
                cambi.set('attackAbility:str:' + id, forza >= des ? 1 : undefined);
                cambi.set('attackAbility:dex:' + id, des > forza ? 1 : undefined);
            } else if (base['attackAbility:' + a + ':' + id]) applica(n, k);
        }
        if (ingrandito) return;
        for (const k of chiavi.filter(k => k.startsWith('damage:'))) {
            const id = k.slice(7);
            // Conta la caratteristica anche a modificatore zero. Un arco semplice non ne somma nessuna.
            const usa = a === 'dex' ? ('ability:dexterity:' + id) in base
                : ('ability:strength:' + id) in base || ('ability:propulsive:' + id) in base;
            const thief = c && accurata(id) && canUseDexToDamage(c) && !base['senzaDanno:' + id];
            let delta = usa ? n : 0;
            let deltaBuff = delta;
            let deltaStato = delta;
            if (thief) {
                const arma = armi.get(id)?.weaponData ?? { traits: ['finesse'], range: null };
                const migliore = (p: typeof prima) => {
                    const forza = damageModifiers(c, arma, 'strength', p);
                    const des = damageModifiers(c, arma, 'dexterity', p);
                    const usaDes = desBase + des.bonus > forzaBase + forza.bonus;
                    const { bonus, existing } = usaDes ? des : forza;
                    const stati = existing.filter(b => b.type === 'status').map(b => b.bonus);
                    const stato = Math.max(0, ...stati) + Math.min(0, ...stati);
                    return { usaDes, totale: (usaDes ? desBase : forzaBase) + bonus, bonus, stato };
                };
                const iniziale = migliore(prima), finale = migliore(con);
                delta = finale.totale - iniziale.totale;
                deltaBuff = finale.bonus - iniziale.bonus;
                deltaStato = finale.stato - iniziale.stato;
                cambi.set('ability:strength:' + id, finale.usaDes ? undefined : forzaBase);
                cambi.set('ability:dexterity:' + id, finale.usaDes ? desBase : undefined);
            }
            if (!base['senzaDanno:' + id]) {
                applica(deltaDanno(base, k, delta), k);
                if ('primaDelMinimo:' + id in base) applica(delta, 'primaDelMinimo:' + id);
                // Una lettura richiesta deve fallire anche se manca sia prima sia dopo.
                for (const prefisso of ['buffDamage:', 'statusDamage:']) {
                    const misura = prefisso + id;
                    if (!(misura in base) || !(misura in dopo)) r.richiedi(nome + '/penalità/' + misura);
                    else applica(prefisso === 'buffDamage:' ? deltaBuff : deltaStato, misura);
                }
            }
        }
    };
    switch (cond) {
        case 'persistent-damage': case 'wounded':
            if (c && haTalento(c.feats.filter(f => f.level <= c.level), "death's-drums")) applica(2, 'fortitude');
            break;
        case 'frightened': case 'sickened':
            applica(-2, 'ac', 'classDC', 'perception', 'initiative', ...salvezze, ...prove, ...attacchi, ...magia);
            break;
        case 'clumsy': case 'encumbered': {
            const n = cond === 'clumsy' && !ingrandito ? -2 : -1;
            applica(n, 'ac', 'reflex', ...attributi('dex'), ...magieDi('dex'));
            colpi('dex', n);
            if (classe === 'dex') applica(n, 'classDC');
            if (cond === 'encumbered') applica(Math.max(5 - base.speed, -10), 'speed');
            break;
        }
        case 'enfeebled': {
            const penalita = -2;
            applica(penalita, ...attributi('str'), ...magieDi('str'));
            colpi('str', penalita);
            if (classe === 'str') applica(penalita, 'classDC');
            break;
        }
        case 'drained':
            applica(-2, 'fortitude', ...magieDi('con'));
            if (c) applica(-2 * c.level, 'maxHP');
            break;
        case 'stupefied':
            applica(-2, 'will', 'perception', 'initiative', ...attributi('int', 'wis', 'cha'),
                'spellAttack', 'spellDC', ...magieDi('int', 'wis', 'cha'));
            if (classe && ['int', 'wis', 'cha'].includes(classe)) applica(-2, 'classDC');
            break;
        case 'fatigued': applica(-1, 'ac', ...salvezze); break;
        case 'fascinated': applica(-2, 'perception', 'initiative', ...prove); break;
        case 'blinded': applica(-4, 'perception', 'initiative'); break;
        case 'deafened': applica(-2, 'initiative'); break;
        case 'confused': case 'grabbed': case 'off-guard': case 'paralyzed': case 'restrained':
            applica(-2, 'ac');
            break;
        case 'prone': applica(-2, 'ac', ...attacchi, ...attacchiMagici); break;
        case 'dying': case 'unconscious':
            applica(-6, 'ac');
            applica(-4, 'perception', 'initiative', 'reflex');
            applica(-2, ...attacchi, ...attacchiMagici);
            break;
        case 'petrified': applica(9 - base.ac, 'ac'); break;
    }
    for (const k of valori.keys()) r.richiedi(nome + '/penalità/' + k);
    for (const [k, delta] of valori) r.verifica(nome + '/penalità/' + k, delta, dopo[k] - base[k]);
    for (const [k, atteso] of cambi) r.verifica(nome + '/caratteristica/' + k, atteso, dopo[k]);
    // Per Ingrandire il resto passa dai selettori, compreso il bonus ai danni da mischia.
    if (ingrandito) {
        for (const k of [...valori.keys(), ...cambi.keys()]) ingrandito.add(k);
        return valori.size;
    }
    // Anche una condizione senza variazioni dichiarate passa dal confronto.
    // Le opzioni possono comparire o sparire senza modificare il tiro ordinario.
    for (const k of new Set([...chiavi, ...Object.keys(dopo)])) {
        if (valori.has(k) || cambi.has(k) || /^(spunta|contro):/.test(k)) continue;
        r.verifica(nome + '/invariato/' + k, base[k], dopo[k]);
    }
    return valori.size;
}

export function verificaBase(nome: string, base: number | undefined, tiro: number, r: Risultato,
    totale?: number, talenti: Character['feats'] = [], origine = 0) {
    r.verifica(nome + '/senza bonus', base, tiro);
    if (totale !== undefined) {
        // Tutti e due di circostanza: vale il più alto
        const bonus = Math.max(haTalento(talenti, 'incredible-initiative') ? 2 : 0, origine);
        r.verifica(nome + '/totale', base === undefined ? undefined : base + bonus, totale);
    }
}

export function verificaComposizioni(bardo: boolean, spunta: boolean, offerte: number, r: Risultato) {
    r.verifica('composizione/disponibile', bardo, spunta);
    if (bardo) r.verifica('composizioni/offerte', true, offerte > 0);
}

export function confrontaSituazioni(c: Character, t: TabellaClasse, atteso: Atteso, r: Risultato, sottoclasse: string, id = c.name, origine?: Attesi) {
    const pannello = righe(c, 'base', r);
    const ladro = t.class.slug === 'rogue';
    const ordinaria: Valori = {};
    const base = misuraSituazione(c, 'base', r, pannello.spunte, ladro, ordinaria);
    const sub = t.subclasses.find(x => x.name === sottoclasse);
    if (sub?.rage) {
        verificaIra(c, sub, t, r);
        verificaResistenze(c, sub, t, r);
    }
    if (t.situations.some(x => x.source === 'sorcerous-potency')) verificaPotenza(c, base, r);
    const delta = { ...t.situationDeltas, ...t.situationDeltasByCharacter?.[id] };
    const daVisitare = new Set(Object.keys(delta));
    const casi = [
        ...t.situations.filter(s => s.from <= c.level),
        ...c.feats.flatMap(f => {
            const v = voceDi(f, atteso);
            return v?.situational.map(s => ({ ...s, source: v.slug })) ?? [];
        }),
    ];
    const talenti = new Set(c.feats.flatMap(f => voceDi(f, atteso)?.slug ?? []));
    const bardo = t.class.slug === 'bard';
    // Una carta e un'offerta per la composizione di base. La scomparsa della
    // situazione o del collegamento alla sua fonte non deve svuotare il ciclo.
    const fontiObbligatorie = new Set<string>();
    for (const s of t.base.focus?.classSpells ?? []) {
        if (s.kind !== 'composition cantrip' || s.level > c.level) continue;
        fontiObbligatorie.add(s.slug);
        for (const tipo of ['composizione', 'effetto']) r.richiedi('delta/' + tipo + '/' + s.slug);
    }
    if (talenti.has('nimble-dodge')) {
        fontiObbligatorie.add('nimble-dodge');
        r.richiedi('delta/stato/nimble-dodge');
    }
    for (const id of ABILITA) {
        for (const k of ['disponibile', 'selezione', 'senza bonus', 'base', 'totale']) r.richiedi('iniziativa/' + id + '/' + k);
    }
    const verifica = (nome: string, pg: Character, fonti: string[], iniziativa?: number, carta?: string) => {
        r.situazioni++;
        const { spunte } = righe(pg, nome, r);
        // Il cambio della sola abilità di iniziativa non richiede una nuova
        // costruzione di tutte le finestre degli incantesimi.
        const fontiNote = new Set(fonti.map(slug));
        const dichiarate = casi.filter(s => fontiNote.has(s.source) || fontiNote.has(slug(s.when)));
        const specifico = delta[nome];
        const completa = iniziativa === undefined || specifico !== undefined || richiestaCompleta(dichiarate);
        const dopo = completa ? misuraSituazione(pg, nome, r, spunte, ladro) : misura(pg);
        if (iniziativa !== undefined) dopo.initiative = iniziativa;
        if (!completa) verificaIniziativa(nome, ordinaria, dopo, r);
        if (specifico) {
            verificaDifferenze(nome, specifico, base, dopo, r);
            daVisitare.delete(nome);
        }
        const mancantiPrima = r.mancanti.length;
        const verificati = new Set<string>();
        if (carta === 'Conductive Weapon') {
            const arma = pg.activeEffects?.find(x => x.id === nome)?.choices?.weapon;
            const tiro = 'attack:' + arma;
            const oggetto = c.equipment.find(x => x.instanceId === arma);
            r.verifica(nome + '/arma impugnata', true, !!oggetto && tiro in base);
            r.verifica(nome + '/' + tiro, base[tiro] + (oggetto?.runes && 'potencyRune' in oggetto.runes && (oggetto.runes.potencyRune ?? 0) >= 1 ? 0 : 1), dopo[tiro]);
            verificati.add(tiro);
        }
        if (carta === 'Weapon Surge') {
            const arma = pg.activeEffects?.find(x => x.id === nome)?.choices?.spellEffectWeaponSurge;
            const tiro = verificaOndata(nome, c, arma, base, dopo, r);
            if (tiro) verificati.add(tiro);
        }
        if (carta === 'Enlarge' || nome === 'stato/self:effect:giants-stature' && !isToggleOn(c, 'self:effect:giants-stature')) {
            const goffo = getEffectiveConditions(pg).find(x => getConditionSlug(x.id) === 'clumsy');
            r.verifica(nome + '/goffo', 1, goffo?.value);
            verificaPenalita(nome + '/clumsy', base, dopo, r, c, verificati);
        }
        if (sub?.rage && !c.activeRage && pg.activeRage) {
            if (haTalento(c.feats, 'adrenaline-rush')) {
                r.verifica(nome + '/bulk', base.bulk + 2, dopo.bulk);
                verificati.add('bulk');
            }
            const ira = sub.rage;
            const opzionale = ['draconic rage', 'rotting rage', 'larger weapon', 'wooden rage', 'spirit rage'].includes(ira.when);
            const potenziata = pg.activeRage.instinctEmpowered;
            const bonus = opzionale && !potenziata ? 2 : (potenziata && ira.againstCaster || ira.damage)[c.level >= 15 ? 15 : c.level >= 7 ? 7 : 1];
            for (const k of Object.keys(dopo).filter(k => k.startsWith('attack:'))) {
                const id = k.slice(7);
                if (dopo['ranged:' + id] || dopo['senzaDanno:' + id]) continue;
                const chiave = 'classDamage:' + id;
                // PC2 74–75. Solo i Colpi concessi dall'animale usano la sua
                // specializzazione. Gli altri senz'armi conservano il bonus base.
                const pieno = sub.slug === 'animal-instinct' && !id.startsWith('animal-instinct-') ? ira.damage[1] : bonus;
                const valore = dopo['trait:' + id + ':agile'] ? Math.floor(pieno / 2) : pieno;
                r.verifica(nome + '/ira/' + id, valore, dopo[chiave] - (base[chiave] ?? 0));
                verificati.add(chiave);
                const elemento = sub.slug === 'elemental-instinct' && elementoIra(pg, t, !!potenziata);
                if (elemento) {
                    r.verifica(nome + '/tipo/' + id, valore, dopo[chiave + ':' + elemento]);
                    verificati.add(chiave + ':' + elemento);
                }
            }
            const animale = pg.barbarianInstinctChoice?.animal;
            if (sub.slug === 'animal-instinct' && animale) {
                const attacchi = t.choiceLists.animals?.[animale] ?? [];
                const presenti = Object.keys(dopo).filter(x => x.startsWith('attack:animal-instinct-' + animale + '-'));
                r.verifica(nome + '/attacchi animali', attacchi.length, presenti.length);
                for (const k of presenti) {
                    const id = k.slice(7);
                    if (id.startsWith('animal-instinct-spider-web-')) {
                        r.verifica(nome + '/ragnatela/distanza', 1, dopo['ranged:' + id]);
                        r.verifica(nome + '/ragnatela/senza danno', 1, dopo['senzaDanno:' + id]);
                        r.verifica(nome + '/ragnatela/danno', 0, dopo['damage:' + id]);
                    } else r.verifica(nome + '/modificatori/' + id, true, 'buffDamage:' + id in dopo);
                    verificati.add(k);
                }
                const pugni = (v: Valori) => Object.keys(v).filter(k => /^attack:fist-\d+$/.test(k)).length;
                r.verifica(nome + '/pugni conservati', pugni(base), pugni(dopo));
            }
        }
        if (nome === 'stato/strength-of-the-eight-legions') {
            r.verifica(nome + '/PF', c.level, dopo.maxHP - base.maxHP);
            verificati.add('maxHP');
        }
        const n = specifico ? 1 : dichiarate.reduce((n, s) => {
            // WoI. La spunta indica che stiamo tirando proprio contro gli
            // incantesimi della creatura. «its» è il possessivo, non un tratto.
            if (s.source === 'bloodrager-dedication' && nome === 'stato/self:effect:harvest-blood'
                && s.changes.includes('+1 circumstance to saves against its spells')) {
                return n + controllaEffetto(nome, '+1 circumstance to saves', base, dopo, r);
            }
            if (s.source === 'eternal-blessing' && nome === 'stato/self:effect:eternal-blessing') {
                r.verifica(nome + '/attiva in partenza', true, isToggleOn(c, 'self:effect:eternal-blessing'));
                return n + controllaEffetto(nome, '-1 status to attack rolls', base, dopo, r);
            }
            if (s.source === 'emblazon-armament' && carta === 'Emblazon Armament' && s.changes.includes('damage rolls')) {
                const arma = pg.activeEffects?.find(x => x.id === nome)?.choices?.weapon;
                r.verifica(nome + '/arma impugnata', true, !!arma && 'damage:' + arma in base);
                for (const k of Object.keys(base).filter(x => /^(damage|spellDamage|statusDamage):/.test(x))) {
                    const bonus = k === 'damage:' + arma || k === 'statusDamage:' + arma ? 1 : 0;
                    r.richiedi(nome + '/' + k);
                    r.verifica(nome + '/' + k, deltaDanno(base, k, bonus), dopo[k] - base[k]);
                }
                return n + 1;
            }
            if (s.source === 'draconic-arrogance') {
                return n + controllaEffetto(nome, s.changes.replace(/saves\b/, 'saves against emotion'), base, dopo, r);
            }
            if (!s.delta) return n + controllaEffetto(nome, s.changes, base, dopo, r);
            verificaDifferenze(nome, s.delta, base, dopo, r);
            return n + 1;
        }, Number(carta === 'Weapon Surge'));
        const penalita = !specifico && nome.startsWith('condizione/') ? verificaPenalita(nome, base, dopo, r, c) : 0;
        if (!specifico && !dichiarate.some(s => s.delta) && !nome.startsWith('condizione/') && iniziativa === undefined)
            verificaSelettori(nome, c, pg, base, dopo, r, verificati);
        if (!specifico && !n && !penalita && r.mancanti.length === mancantiPrima) r.manca(nome);
        for (const fonte of fontiObbligatorie) {
            if (fontiNote.has(fonte)) {
                r.verifica('delta/' + nome.split('/')[0] + '/' + fonte, true,
                    !!specifico || dichiarate.some(s => s.source === fonte && dichiaraVariazione(s)));
            }
        }
    };
    const condizioni = getConditions();
    r.verifica('condizioni/copertura', 43, condizioni.length);
    for (const cond of condizioni) r.richiedi('condizione/' + getConditionSlug(cond.id) + '/attiva');
    for (const cond of condizioni) {
        const key = getConditionSlug(cond.id);
        const nome = 'condizione/' + key;
        const pg = prepareCharacterUpdate({ ...c, conditions: [{ id: cond.id, ...(cond.isValued ? { value: 2 } : {}) }] });
        r.verifica(nome + '/attiva', true, getEffectiveConditions(pg).some(x => getConditionSlug(x.id) === key));
        verifica(nome, pg, [key]);
    }
    for (const g of pannello.groups) {
        const nome = 'stato/' + g.toggle;
        const pg = prepareCharacterUpdate(setSituationToggle(c, g.toggle, !g.on));
        // Una condizione non è una spunta salvata: conta che la casella del pannello segua la barra delle condizioni
        const acceso = g.toggle.startsWith('self:condition:') ? collectSituationalEffects(pg).groups.find(x => x.toggle === g.toggle)?.on : isToggleOn(pg, g.toggle);
        r.verifica(nome + '/attivo', !g.on, acceso);
        // Le spunte della stirpe e del retaggio le giudica già origine.ts, variazione per variazione; qui basta che si accendano
        if (origine?.spunte[g.toggle]) { r.situazioni++; continue; }
        verifica(nome, pg, [g.toggle, ...g.effects.map(e => e.source.slug ?? e.source.name)]);
    }
    // Le spunte della riga del Colpo e della finestra di classe hanno comandi propri.
    if (bardo) {
        r.richiedi('composizione/attiva');
        const pg = prepareCharacterUpdate(setSituationToggle(c, BARD_COMPOSITION_TOGGLE, true));
        r.verifica('composizione/attiva', true, isBardCompositionOn(pg));
        verifica('stato/composizione', pg, [BARD_COMPOSITION_TOGGLE, 'bard-weapon-expertise']);
    }
    const preda = t.subclasses.find(x => x.name === sottoclasse)?.grants.some(g => g.slug === 'hunt-prey') ?? false;
    r.verifica('preda/disponibile', preda, hasAvengerRacket(c));
    if (preda) {
        const pg = prepareCharacterUpdate(addPrey(c, 'Prey'));
        r.verifica('preda/attiva', 1, getHuntedPrey(pg).filter(p => p.isHunted).length);
        verifica('stato/preda', pg, ['hunt-prey', 'avenger']);
    }
    const previste = (t.choiceLists.debilitations ?? []).filter(({ requires: q }) => !q || q.level <= c.level
        && (!q.slug || talenti.has(q.slug)) && (!q.anyOf || q.anyOf.some(x => talenti.has(x))));
    const chiave = (d: Debilitazione) => d.key === 'weakness' ? 'weakness-vicious' : d.key;
    const opzioni = getAvailableDebilitations(c);
    elencoAtteso('debilitazioni', previste.map(chiave), opzioni.map(x => x.id), r);
    for (const d of previste) {
        for (const k of ['attiva', 'scelta', '2d6', 'righe']) r.richiedi('debilitazione/' + chiave(d) + '/' + k);
        if (/\d+d\d+/.test(d.effect)) for (const k of ['colpo', 'persistenti']) r.richiedi('debilitazione/' + d.key + '/' + k);
        if (d.key.startsWith('weakness')) r.richiedi('debilitazione/' + d.key + '/debolezza');
        if (d.key === 'critical') for (const k of ['critico', 'Tempra', 'CD']) r.richiedi('debilitazione/critical/' + k);
    }
    const precise = previste.some(d => d.key === 'precision-damage');
    for (const d of opzioni) {
        const nome = 'debilitazione/' + d.id;
        const pg = prepareCharacterUpdate({ ...c, rogueDebilitations: toggleDebilitation(c, d.id) });
        r.verifica(nome + '/attiva', true, getActiveDebilitations(pg).some(x => x.id === d.id));
        const riga = verificaRigheDebilitazione(d.id, getDebilitatingStrikeModifiers(pg), precise, r);
        const dichiarata = previste.find(x => chiave(x) === d.id);
        if (dichiarata) verificaDebilitazione(dichiarata, riga, base.classDC, r);
        else r.manca(nome + '/requisito');
        verifica(nome, pg, [d.id]);
    }
    const composizioni = getOfferableAllyBuffs(c).filter(x => x.entry.category === 'composition');
    verificaComposizioni(bardo, hasBardCompositionCritSpec(c), composizioni.length, r);
    doppioni(composizioni.map(x => x.entry.key), 'composizioni', r);
    for (const { entry, def, sourceNames } of composizioni) {
        const nome = 'composizione/' + entry.key;
        const pg = prepareCharacterUpdate(addManualAllyOffer(c, { key: entry.key, choices: defaultEffectChoices(def) }));
        r.verifica(nome + '/attiva', true, pg.activeEffects?.some(x => x.id === ownCardId(entry.key)));
        verifica(nome, pg, [def.name, ...sourceNames]);
    }
    const suggerite = getSuggestedEffects(c);
    if (bardo) r.verifica('composizioni/carte', true, suggerite.length > 0);
    doppioni(suggerite.map(x => x.def.id), 'suggerimenti', r);
    const fatti = effectChoiceFacts(c);
    for (const s of suggerite) {
        const def = withWeaponOptions(s.def, c, 'en', 'Missing weapon');
        const nome = 'effetto/' + def.id;
        const simbolo = def.name === 'Emblazon Armament';
        const choices = defaultEffectChoices(def, fatti);
        const completa = effectChoicesComplete(def, choices, fatti);
        r.verifica(nome + '/scelte disponibili', true, completa);
        if (!completa) continue;
        const effetto = createActiveEffect(def, nome, { rank: initialEffectRank(def, c), choices });
        const pg = prepareCharacterUpdate(activateEffect(c, effetto));
        const richiesto = POSIZIONI_CON_SCUDO[def.name];
        if (richiesto && !c.equippedShield) {
            r.verifica(nome + '/senza scudo', false, !!pg.activeEffects?.some(x => x.id === nome));
            const scudo = getShields().find(x => x.name === richiesto)!;
            const pronto = prepareCharacterUpdate({ ...c, equippedShield: scudo.id, shieldState: { raised: false, currentHp: scudo.maxHp } });
            const difeso = prepareCharacterUpdate(activateEffect(pronto, effetto));
            r.verifica(nome + '/attivo', true, difeso.activeEffects?.some(x => x.id === nome));
            const prima = misuraSituazione(pronto, nome + '/pronto', r, righe(pronto, nome + '/pronto', r).spunte, ladro);
            const dopo = misuraSituazione(difeso, nome, r, righe(difeso, nome, r).spunte, ladro);
            r.verifica(nome + '/CA', scudo.acBonus, dopo.ac - prima.ac);
            verificaSelettori(nome, pronto, difeso, prima, dopo, r, new Set(['ac']));
            r.situazioni++;
            continue;
        }
        if (simbolo) {
            const scudo = getShields().find(x => x.name === 'Steel Shield')!;
            const copia = buyDefenseCopy(c, scudo, 'shield', false)!;
            const conScudo = withWeaponOptions(s.def, copia.character, 'en', 'Missing shield');
            // errataSystem unifica i due menu nel solo flag weapon, anche per lo scudo.
            const scelta = normalizeEffectChoices(conScudo, { weapon: copia.entryKey }, fatti);
            const attivo = activateEffect(copia.character, createActiveEffect(conScudo, nome, { choices: scelta }));
            const durezza = (x: Character) => getShieldDisplayStats(x, scudo, x.equipment.find(e => e.instanceId === copia.entryKey)).hardness;
            r.verifica(nome + '/scudo', copia.entryKey, scelta.weapon);
            r.verifica(nome + '/durezza', 1, durezza(attivo) - durezza(copia.character));
        }
        r.verifica(nome + '/attivo', true, pg.activeEffects?.some(x => x.id === nome));
        // Se occorrono più fonti insieme la variante ha un effetto proprio.
        const regola = getEffectSourceRule(def);
        const fonti = regola?.all && regola.names.length > 1 ? [regola.names.join(' ')] : s.sourceNames;
        verifica(nome, pg, [def.name, ...fonti], undefined, def.name);
    }
    const { conditionPenalties, armorPenaltyInfo } = getSheetContext(c);
    const abilita = calculateSkills(c, conditionPenalties, armorPenaltyInfo);
    const percezione = getPerceptionMod(c, conditionPenalties);
    const gm = { ...c, initiativeContext: 'gm' as const };
    const offerte = getInitiativeSkills(c);
    const giocatore = ['perception', 'stealth'];
    elencoAtteso('iniziativa/ordinaria', giocatore, offerte.map(x => x.id), r);
    const estese = getInitiativeSkills(gm);
    elencoAtteso('iniziativa/GM', [...ABILITA], estese.map(x => x.id), r);
    for (const { id } of estese) {
        if (id === 'perception') continue;
        const nome = 'iniziativa/' + id;
        const pg = { ...(giocatore.includes(id) || offerte.some(x => x.id === id) ? c : gm), initiativeSkill: id, initiativeRequirementsMet: true };
        r.verifica(nome + '/disponibile', true, getInitiativeReadiness(pg, id).canRoll);
        const tiro = getInitiativeCheck(pg, percezione, abilita);
        r.verifica(nome + '/selezione', id, tiro.skill);
        const s = abilita.find(x => slug(x.name) === id || slug(x.id) === id);
        const pulito = getInitiativeCheck({ ...pg, buffs: [] }, percezione, abilita);
        verificaBase(nome, s?.modifier, pulito.modifier, r, tiro.modifier, c.feats.filter(f => f.level <= c.level), origine?.iniziativaConAbilita);
        // Il bonus specifico può restare. Con due basi diverse deve restare identica la differenza.
        const aumentate = abilita.map(x => x === s ? { ...x, modifier: x.modifier + 1 } : x);
        const altro = getInitiativeCheck(pg, percezione, aumentate);
        r.verifica(nome + '/base', 1, altro.modifier - tiro.modifier);
        verifica(nome, pg, [id, 'initiative'], tiro.modifier);
    }
    for (const nome of daVisitare) r.verifica('copertura/delta/' + nome, 'eseguita', 'assente');
}
