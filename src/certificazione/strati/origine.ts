/**
 * L'origine dei PG vari: quello che la scheda mostra (`leggiOrigine`, con le funzioni dei pannelli e della stampa) contro gli attesi scritti
 * dalle descrizioni (oracolo/origine.ts). La chiama `confrontaLivello` a ogni livello, quindi non è uno strato in più.
 */
import type { Character } from '../../types';
import { getConditions, getFeatById, getWeapons } from '../../data';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getGeneralFeatStats } from '../../utils/generalFeatEffects';
import { getGrantedSource } from '../../utils/grantedItemsLabels';
import { withPersistentBonuses } from '../../utils/persistentDamageBonus';
import { persistentRecoveryDC } from '../../utils/persistentRecovery';
import { getPrintActions } from '../../utils/printActions';
import { buildPrintPage1 } from '../../utils/printSheet';
import { getStrikeRows } from '../../utils/printStrikes';
import { getInitiativeMod } from '../../utils/sheetStats';
import { listOptionalRollModifiers } from '../../utils/situationalEffects';
import { setSituationToggle } from '../../utils/situationalToggles';
import { getSpellByStoredId } from '../../utils/spellSlug';
import { getWeaponProficiencyBonus, getWeaponProficiencyRankForWeapon } from '../../utils/weaponFamiliarity';
import { readSheet } from '../../utils/__reference__/readSheet';
import type { Copione } from '../banco/azioni';
import { origineDi } from '../confronto/adattatore';
import { equipaggia } from '../contratti/equipaggia';
import { grezzo } from '../oracolo/datiGrezzi';
import { attesiOrigine, FATTI, type Attesi, type Caso } from '../oracolo/origine';

const slug = (s: string) => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const flagDi = (k: string) => k.replace(/^.*?_/, '').replace(/_\d+$/, '');
const ordina = (x: string[]) => [...x].sort();

type Letto = Record<string, unknown>;

/** Un caso come testo, uguale per atteso e letto: l'ordine di selettori e condizioni non conta */
const testoCaso = (c: Caso) => JSON.stringify([ordina(c.su), c.grado ?? c.dadi ?? c.formula ?? c.bonus ?? 0, ordina(c.se)]);

function casiLetti(c: Character, fonti: string[]): string[] {
    return listOptionalRollModifiers(c, { forStrike: true }).filter(m => fonti.includes(m.source)).map(m => {
        const letta = m as typeof m & { persistentDice?: string; damageType?: string; weaponFormula?: string };
        return testoCaso({
            su: m.selectors, se: m.conditions, bonus: m.bonus, formula: letta.weaponFormula,
            grado: m.degreeRule && Object.entries(m.degreeRule).map(([da, a]) => `${da}>${a}`).join(','),
            // un danno persistente che scatta anche senza critico è un altro effetto
            dadi: letta.persistentDice && `${letta.persistentDice} ${letta.damageType}${m.critical ? '' : ' sempre'}`,
        });
    });
}

const danno = (testo: string) => /^(\d+d\d+)(?:[+-]\d+)? (\w+)/.exec(testo)?.slice(1).join(' ') ?? testo;

/** Le misure che una spunta può cambiare, in una forma piatta */
function misure(c: Character): Record<string, number | string> {
    const s = readSheet(c);
    const colpi = getStrikeRows(c, { language: 'en' });
    // Il Pugno è presente prima e dopo la trasformazione. La sola coppia dadi/tipo perde il termine fisso.
    const pugno = colpi.find(r => r.id === 'fist');
    return {
        dannoPugno: Number(/^\d+d\d+([+-]\d+)?/.exec(pugno?.damage.replace(/\s/g, '') ?? '')?.[1] ?? 0),
        PF: s.hp, ac: s.ac, fortitude: s.fortitude, reflex: s.reflex, will: s.will, perception: s.perception, classDC: s.classDC ?? 0,
        // il totale, non il solo bonus: due bonus di circostanza non si sommano (Ageless Patience con Elven Instincts)
        iniziativa: getInitiativeMod(c, {} as Parameters<typeof getInitiativeMod>[1]),
        terra: c.speed?.land ?? 0, taglia: buildPrintPage1(c, 'en').header.size ?? '',
        ...Object.fromEntries(Object.entries(s.skills).map(([k, v]) => ['skills/' + k, v])),
        ...Object.fromEntries(colpi.map(r => ['colpo/' + r.name, danno(r.damage)])),
    };
}

function conCondizioni(c: Character, valori: Record<string, number>): Character {
    const conditions = Object.entries(valori).filter(([, value]) => value > 0).map(([nome, value]) => {
        const trovata = getConditions().find(x => x.name.toLowerCase() === nome);
        if (!trovata) throw new Error('condizione sconosciuta ' + nome);
        return { id: trovata.id, value };
    });
    // Ferito non conta a PF pieni: si è feriti perché si è stati a 0
    return { ...c, conditions, hitPoints: { ...c.hitPoints, current: Math.max(1, c.hitPoints.max - 1) } };
}

/** Le stesse voci degli attesi, lette dalla scheda. Solo ciò che un'altra fonte non può dare entra come elenco completo */
export function leggiOrigine(c: Character, a: Attesi): Letto {
    const p = buildPrintPage1(c, 'en');
    const base = readSheet(c);
    const colpi = getStrikeRows(c, { language: 'en' });
    const letto: Letto = {
        pf: undefined, taglia: p.header.size, sensi: ordina(p.senses),
        resistenze: ordina(p.defenses.resistances), immunità: ordina(p.defenses.immunities),
        colpi: ordina(colpi.map(x => x.name)),
        recupero: getGeneralFeatStats(c).recoveryDcModifier,
        iniziativa: getInitiativeMod(c, {} as Parameters<typeof getInitiativeMod>[1]) - base.perception,
        casi: ordina(casiLetti(c, a.fonti)),
        persistente: withPersistentBonuses(c, '1d4 persistent fire'),
    };
    const bleed = persistentRecoveryDC(c, 'bleed');
    letto.sanguinamento = [bleed.dc, bleed.assistedDc];
    // Anche i movimenti che l'oracolo non prevede. confrontaVoci visita l'unione delle chiavi.
    for (const [k, v] of Object.entries(c.speed)) if (v !== undefined) letto['passo/' + k] = v;
    for (const x of a.colpi) {
        const riga = colpi.find(r => r.name === x.nome);
        letto['colpo/' + x.nome] = riga && [danno(riga.damage), ordina(riga.traits), riga.kind, passoMAP(riga.attackWithMAP)];
    }
    const azioni = getPrintActions(c, 'en').map(x => x.name);
    for (const x of a.azioni) letto['azione/' + x] = azioni.includes(x);
    const talenti = c.feats.map(f => getFeatById(f.featId)?.name);
    for (const x of a.talenti) letto['talento/' + x] = talenti.includes(x);
    // Il pugnale può essere aggiunto a mano anche dopo la sostituzione con la pistola. Non contare le concessioni inattive.
    const oggetti = (c.equipment ?? []).filter(e => {
        if (e.grantedInactive) return false;
        const fonte = getGrantedSource(e);
        return ['Clan Dagger', 'Clan Pistol', ...a.oggetti, ...a.fonti].includes(e.name)
            || fonte?.kind === 'ancestry' || (fonte && a.fonti.includes(fonte.name));
    });
    letto.oggetti = ordina(oggetti.map(e => (e.quantity ?? 1) === 1 ? e.name : e.name + ' × ' + e.quantity));
    // Anche gli innati inattesi, salvo quelli identificabili come concessioni di un altro talento (es. Minor Magic).
    const innati = (c.spellcasting?.innateSpells ?? []).filter(i => i.sourceType !== 'feat'
        || a.fonti.some(f => i.source.includes(f)) || !talenti.some(t => t && i.source.includes(t)));
    letto.innati = ordina(innati.map(i => getSpellByStoredId(i.spellId)?.name ?? i.spellId));
    for (const x of a.innati) {
        const riga = innati.find(i => getSpellByStoredId(i.spellId)?.name === x.nome && a.fonti.some(f => i.source.includes(f)));
        letto['innato/' + x.nome] = riga && [riga.tradition, riga.maxUses >= 999 ? 'a volontà' : riga.maxUses, x.rango === undefined ? undefined : riga.heightenedRank];
    }
    // L'app conta i gradi a due a due (addestrato 2, esperto 4); il bonus li vuole così
    const doppio = (arma: ReturnType<typeof getWeapons>[number]) => getWeaponProficiencyRankForWeapon(c, arma);
    letto.armi = armiCampione(a).map(({ arma }) => [arma.name, doppio(arma) / 2]);
    for (const { arma } of armiImpugnate(a)) {
        letto['specializzazione critica/' + arma.name] = getStrikeRows(equipaggia(c, 'arma', arma.name), { language: 'en' })
            .find(r => r.id === arma.id)?.critSpecEnabled;
    }
    // Un'arma avanzata che nessuna familiarità dei PG vari tocca
    const estranea = getWeapons().find(w => w.name === 'Sawtooth Saber')!;
    letto.nonAddestrate = [doppio(estranea) / 2, getWeaponProficiencyBonus(c, estranea.category, doppio(estranea))];
    const prima = misure(c), casiPrima = casiLetti(c, a.fonti);
    for (const [nome, s] of Object.entries(a.spunte)) {
        const con = recalculateCharacter(s.condizioni ? conCondizioni(c, s.condizioni) : setSituationToggle(c, nome, true));
        const dopo = misure(con);
        const cambi = [...new Set([...Object.keys(prima), ...Object.keys(dopo)])].filter(k => prima[k] !== dopo[k])
            // Condannato e Ferito spostano solo i casi: le altre misure le giudica lo strato delle condizioni
            .filter(() => !s.condizioni);
        letto['spunta/' + nome] = Object.fromEntries(cambi.sort().map(k => [k, typeof dopo[k] === 'number' && typeof prima[k] === 'number' ? Number(dopo[k]) - Number(prima[k]) : dopo[k]]));
        letto['spunta/' + nome + '/casi'] = ordina(casiLetti(con, a.fonti).filter(x => !casiPrima.includes(x)));
    }
    return letto;
}

/** Di quanto scende il secondo attacco: 4 con agile, 5 senza */
const passoMAP = (attacchi: string) => { const [uno, due] = attacchi.split('/').map(Number); return uno - due; };

/** Per ogni familiarità un'arma avanzata del tratto (o la prima marziale) e ogni arma nominata */
function armiCampione(a: Attesi) {
    const armi = getWeapons();
    return a.familiari.flatMap(f => {
        const delTratto = f.tratto ? ['advanced', 'martial'].flatMap(k => armi.filter(w => w.category === k && w.traits.includes(f.tratto!)).slice(0, 2)) : [];
        const nominate = (f.armi ?? []).map(x => {
            const arma = armi.find(w => w.id === x || slug(w.name) === x);
            if (!arma) throw new Error('arma sconosciuta ' + x);
            return arma;
        });
        return [...delTratto, ...nominate].map(arma => ({ arma }));
    });
}

/** Impugnarle ricalcola la scheda: bastano la prima e l'ultima arma di ogni familiarità */
const armiImpugnate = (a: Attesi) => a.familiari.flatMap(f => armiCampione({ ...a, familiari: [f] })).filter((_, i, v) => i === 0 || i === v.length - 1);

/** Gli attesi nella stessa forma. `gradi`: quelli della classe nelle categorie, dalla sua tabella */
export function comeLetto(a: Attesi, gradi: { simple: number; martial: number; advanced: number }): Letto {
    const v: Letto = {
        pf: undefined, taglia: a.taglia, sensi: ordina(a.sensi),
        resistenze: ordina(Object.entries(a.resistenze).map(([k, n]) => `${k} ${n}`)),
        colpi: ordina([...new Set([...a.pugno ? ['Fist'] : [], ...a.colpi.map(x => x.nome)])]),
        recupero: a.recupero, iniziativa: a.iniziativa, casi: ordina(a.casi.map(testoCaso)),
        persistente: a.fuoco ? '1d4+1 persistent fire' : '1d4 persistent fire',
        sanguinamento: a.sanguinamento,
    };
    for (const [k, n] of Object.entries(a.passo)) if (n !== undefined) v['passo/' + k] = n;
    for (const x of a.colpi) v['colpo/' + x.nome] = [x.danno, ordina(x.tratti), x.aDistanza ? 'ranged' : 'melee', x.agile ? 4 : 5];
    for (const x of a.azioni) v['azione/' + x] = true;
    for (const x of a.talenti) v['talento/' + x] = true;
    v.immunità = [];
    v.oggetti = ordina(a.oggetti);
    v.innati = ordina(a.innati.map(x => x.nome));
    for (const x of a.innati) v['innato/' + x.nome] = [x.tradizione, x.alGiorno, x.rango];
    const minimo = a.nonAddestrate.grado;
    v.armi = armiCampione(a).map(({ arma }) => [arma.name,Math.max(minimo, arma.category === 'advanced' ? gradi.martial : gradi.simple)]);
    // «At 5th level, whenever you get a critical hit with one of these weapons, you get its critical specialization effect»
    for (const { arma } of armiImpugnate(a)) v['specializzazione critica/' + arma.name] = a.livello >= 5;
    const grado = Math.max(minimo, gradi.advanced);
    v.nonAddestrate = [grado, grado ? undefined : a.nonAddestrate.bonus ?? 0];
    for (const [nome, s] of Object.entries(a.spunte)) {
        v['spunta/' + nome] = Object.fromEntries(Object.entries(s.misure ?? {}).sort(([x], [y]) => x < y ? -1 : 1));
        v['spunta/' + nome + '/casi'] = ordina((s.casi ?? []).map(testoCaso));
    }
    return v;
}

export function ingressoOrigine(c: Character, azioni: Copione, des: boolean) {
    // Solo i copioni con le caselle esplicite di origine hanno la matrice FATTI.
    // La rotazione resta in origineDi per K7, PF, abilità e maschere dei dati grezzi.
    if (!azioni.some(a => a.a === 'origine' && a.livello <= c.level)) return undefined;
    const o = origineDi(azioni.filter(a => a.livello <= c.level), c);
    if (!o) return undefined;
    const attivi = c.feats.filter(f => f.level <= c.level).sort((a, b) => a.level - b.level).map(f => {
        const feat = getFeatById(f.featId);
        const scelte = Object.fromEntries(Object.entries(f.choiceMap ?? {}).flatMap(([k, v]) => typeof v === 'string' ? [[flagDi(k), v]] : []));
        return { slug: feat ? slug(feat.name) : f.featId, scelte };
    });
    // Un talento di stirpe senza attesi deve lanciare; uno di un'altra categoria entra solo se lo dà l'origine
    const talenti = attivi.filter(t => t.slug in FATTI || grezzo('feats', t.slug)?.system.category === 'ancestry');
    const atleticaLeggendaria = azioni.some(a => a.a === 'abilità' && a.livello <= c.level && a.nome === 'athletics' && a.grado === 'legendary');
    return { stirpe: o.stirpe, retaggio: o.retaggio, background: o.background, livello: c.level, scelte: o.scelte, talenti,
        posseduti: attivi.map(t => t.slug), atleticaLeggendaria, des };
}

export function confrontaVoci(attese: Letto, lette: Letto, prova: (voce: string, atteso: unknown, letto: unknown) => void) {
    // I PF e il bonus di chi è addestrato li giudica già confrontaLivello
    const togli = (k: string, x: unknown) => k === 'nonAddestrate' && (attese[k] as unknown[])[1] === undefined ? (x as unknown[])[0] : x;
    for (const k of new Set([...Object.keys(attese), ...Object.keys(lette)])) if (k !== 'pf') {
        prova(k, JSON.stringify(togli(k, attese[k])), JSON.stringify(togli(k, lette[k])));
    }
}

/** Attesi supplementari delle origini con copione esplicito, oltre ai confronti comuni. */
export function attesiDi(c: Character, azioni: Copione, des: boolean): Attesi | undefined {
    const ingresso = ingressoOrigine(c, azioni, des);
    return ingresso && attesiOrigine(ingresso);
}
