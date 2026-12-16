/** Situazioni L7. Ogni prova riparte dalla stessa scheda al 20°. */
import type { Character } from '../../types';
import { getConditions, skills } from '../../data';
import { getOfferableAllyBuffs } from '../../components/desktop/MyAllyOffersSection';
import { addManualAllyOffer, ownCardId } from '../../utils/allyOffers';
import { BARD_COMPOSITION_TOGGLE, hasBardCompositionCritSpec, isBardCompositionOn } from '../../utils/bardComposition';
import { hasAvengerRacket } from '../../utils/rogueAvenger';
import { addPrey, getHuntedPrey } from '../../utils/rangerHuntPrey';
import { getConditionSlug, getEffectiveConditions } from '../../utils/conditionModifiers';
import { prepareCharacterUpdate } from '../../utils/characterUpdate';
import { getEffectSourceRule, getSuggestedEffects } from '../../utils/effectSuggestions';
import { effectChoiceFacts } from '../../utils/effectChoiceFacts';
import { initialEffectRank } from '../../utils/effectPickerRank';
import { withWeaponOptions } from '../../utils/weaponChoiceEffects';
import { createActiveEffect, defaultEffectChoices, effectChoicesComplete } from '../../utils/effectInstances';
import { activateEffect } from '../../utils/effectActivation';
import { collectSituationalEffects, groupsForPanel, listOptionalRollModifiers } from '../../utils/situationalEffects';
import { isToggleOn, setSituationToggle } from '../../utils/situationalToggles';
import { getActiveDebilitations, getAvailableDebilitations, getDebilitatingStrikeModifiers, toggleDebilitation } from '../../utils/rogueDebilitations';
import { getInitiativeCheck, getInitiativeReadiness, getInitiativeSkills } from '../../utils/initiativeSkill';
import { calculateSkills, getPerceptionMod } from '../../utils/sheetStats';
import { getSheetContext } from '../../utils/printSheet';
import { ABILITA, type Atteso, type TabellaClasse } from '../atteso.schema';
import { haTalento, misura, slug, voceDi, type Risultato } from './numeri';

export function doppioni(id: string[], dove: string, r: Risultato) {
    for (const k of new Set(id)) r.verifica(dove + '/' + k, 1, id.filter(x => x === k).length);
}

function righe(c: Character, dove: string, r: Risultato) {
    const pannello = collectSituationalEffects(c);
    const gruppi = groupsForPanel(pannello.groups);
    doppioni(gruppi.map(g => g.toggle), dove + '/gruppi', r);
    doppioni(gruppi.flatMap(g => g.effects.map(e => e.id)), dove + '/pannello', r);
    doppioni(listOptionalRollModifiers(c).map(x => x.id), dove + '/opzioni', r);
    doppioni(listOptionalRollModifiers(c, { forStrike: true }).map(x => x.id), dove + '/opzioni-colpo', r);
    doppioni((c.activeEffects ?? []).map(e => e.effectId), dove + '/carte', r);
    return pannello;
}

// Accetta solo variazioni direttamente numeriche. Una condizione, una durata o una CD
// nel testo non sono, da sole, una variazione del valore sulla scheda.
export function cambi(testo: string): Map<string, number> {
    const out = new Map<string, number>();
    const nomi: Record<string, string> = {
        ac: 'ac', speed: 'speed', initiative: 'initiative', perception: 'perception', 'class dc': 'classDC',
        'spell dc': 'spellDC', 'attack rolls': 'attack', 'damage rolls': 'damage', 'spell attack': 'spellAttack',
        fortitude: 'fortitude', reflex: 'reflex', will: 'will', 'max hp': 'maxHP', 'temporary hp': 'temporaryHP',
    };
    for (const frase of testo.toLowerCase().replace(/−/g, '-').split(/[;.]/)) {
        let precedente: number | undefined;
        for (const parte of frase.split(/,|\band\b/).map(x => x.trim()).filter(Boolean)) {
            const prima = /^([+-]\d+)\s+(?:(?:status|circumstance|item) )?(?:(?:bonus|penalty) )?(?:to )?([a-z ]+)$/.exec(parte);
            const dopo = /^([a-z ]+?)\s*:?\s*([+-]\d+)$/.exec(parte);
            const nome = (prima?.[2] ?? dopo?.[1] ?? parte).replace(/^ac against (?:that|the triggering) attack$/, 'ac');
            if (prima || dopo) precedente = Number(prima?.[1] ?? dopo?.[2]);
            const chiavi = nome === 'saving throws' || nome === 'saves' ? ['fortitude', 'reflex', 'will'] : [nomi[nome]];
            if (!chiavi[0]) precedente = undefined;
            if (precedente !== undefined) for (const stat of chiavi) out.set(stat, precedente);
        }
    }
    return out;
}

type Valori = Record<string, number>;
type Debilitazione = NonNullable<TabellaClasse['choiceLists']['debilitations']>[number];
type Tick = ReturnType<typeof getDebilitatingStrikeModifiers>[number];

export function controllaEffetto(nome: string, testo: string, base: Valori, dopo: Valori, r: Risultato) {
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
    if (/\bdamage rolls\b/i.test(testo) && /[+−-]\d/.test(testo)) {
        for (const k of Object.keys(base).filter(x => x.startsWith('damage:'))) r.richiedi(nome + '/' + k);
    }
    const variazioni = cambi(testo);
    for (const [k, delta] of variazioni) {
        const chiavi = Object.keys(base).filter(x => x === k || x.startsWith(k + ':'));
        if (k === 'attack' && base.spellAttack) chiavi.push('spellAttack');
        if (!chiavi.length) r.manca(nome + '/' + k);
        for (const x of chiavi) r.verifica(nome + '/' + x, delta, dopo[x] - base[x]);
    }
    return variazioni.size;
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

export function elencoAtteso(nome: string, attese: string[], lette: string[], r: Risultato) {
    for (const k of attese) {
        r.richiedi(nome + '/' + k);
        r.verifica(nome + '/' + k, 1, lette.filter(x => x === k).length);
    }
}

// Player Core, appendice delle condizioni. Una sola condizione per prova,
// valore 2 per le graduate. Le concessioni sono incluse nel delta finale.
export function verificaPenalita(nome: string, base: Valori, dopo: Valori, r: Risultato, c?: Character) {
    const cond = nome.split('/').at(-1);
    const chiavi = Object.keys(base);
    const salvezze = ['fortitude', 'reflex', 'will'];
    const prove = chiavi.filter(k => k.startsWith('skill:'));
    const attacchi = chiavi.filter(k => k.startsWith('attack:'));
    const magia = ['spellAttack', 'spellDC'];
    const valori = new Map<string, number>();
    const applica = (n: number, ...voci: string[]) => {
        for (const k of voci) if (k in base) valori.set(k, n);
    };
    const attributi = (...nomi: string[]) => prove.filter(k => {
        const a = skills.find(s => s.id === k.slice(6))?.ability ?? 'int';
        return nomi.includes(a);
    });
    const classe = c?.classKeyAbility ?? (c?.classDCs?.[0]?.ability);
    switch (cond) {
        case 'frightened': case 'sickened':
            applica(-2, 'ac', 'classDC', 'perception', 'initiative', ...salvezze, ...prove, ...attacchi, ...magia);
            break;
        case 'clumsy': case 'encumbered': {
            const n = cond === 'clumsy' ? -2 : -1;
            applica(n, 'ac', 'reflex', ...attributi('dex'));
            if (classe === 'dex') applica(n, 'classDC');
            if (cond === 'encumbered') applica(Math.max(5 - base.speed, -10), 'speed');
            break;
        }
        case 'enfeebled':
            applica(-2, ...attributi('str'));
            if (classe === 'str') applica(-2, 'classDC');
            break;
        case 'drained':
            applica(-2, 'fortitude');
            if (c) applica(-2 * c.level, 'maxHP');
            break;
        case 'stupefied':
            applica(-2, 'will', 'perception', 'initiative', ...attributi('int', 'wis', 'cha'), ...magia);
            if (classe && ['int', 'wis', 'cha'].includes(classe)) applica(-2, 'classDC');
            break;
        case 'fatigued': applica(-1, 'ac', ...salvezze); break;
        case 'fascinated': applica(-2, 'perception', 'initiative', ...prove); break;
        case 'blinded': applica(-4, 'perception', 'initiative'); break;
        case 'deafened': applica(-2, 'initiative'); break;
        case 'confused': case 'grabbed': case 'off-guard': case 'paralyzed': case 'restrained':
            applica(-2, 'ac');
            break;
        case 'prone': applica(-2, 'ac', ...attacchi, 'spellAttack'); break;
        case 'dying': case 'unconscious':
            applica(-6, 'ac');
            applica(-4, 'perception', 'initiative', 'reflex');
            applica(-2, ...attacchi, 'spellAttack');
            break;
        case 'petrified': applica(9 - base.ac, 'ac'); break;
    }
    for (const k of valori.keys()) r.richiedi(nome + '/penalità/' + k);
    for (const [k, delta] of valori) r.verifica(nome + '/penalità/' + k, delta, dopo[k] - base[k]);
    return valori.size;
}

export function verificaBase(nome: string, base: number | undefined, tiro: number, r: Risultato,
    totale?: number, talenti: Character['feats'] = []) {
    r.verifica(nome + '/senza bonus', base, tiro);
    if (totale !== undefined) {
        const bonus = haTalento(talenti, 'incredible-initiative') ? 2 : 0;
        r.verifica(nome + '/totale', base === undefined ? undefined : base + bonus, totale);
    }
}

export function verificaComposizioni(bardo: boolean, spunta: boolean, offerte: number, r: Risultato) {
    r.verifica('composizione/disponibile', bardo, spunta);
    if (bardo) r.verifica('composizioni/offerte', true, offerte > 0);
}

export function confrontaSituazioni(c: Character, t: TabellaClasse, atteso: Atteso, r: Risultato, sottoclasse: string) {
    const base = misura(c);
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
    const verifica = (nome: string, pg: Character, fonti: string[], iniziativa?: number) => {
        r.situazioni++;
        const dopo = misura(pg);
        if (iniziativa !== undefined) dopo.initiative = iniziativa;
        righe(pg, nome, r);
        const fontiNote = new Set(fonti.map(slug));
        const dichiarate = casi.filter(s => fontiNote.has(s.source) || fontiNote.has(slug(s.when)));
        const n = dichiarate.reduce((n, s) => n + controllaEffetto(nome, s.changes, base, dopo, r), 0);
        const penalita = nome.startsWith('condizione/') ? verificaPenalita(nome, base, dopo, r, c) : 0;
        if (!n && !penalita) r.manca(nome);
        for (const fonte of fontiObbligatorie) {
            if (fontiNote.has(fonte)) {
                r.verifica('delta/' + nome.split('/')[0] + '/' + fonte, true,
                    dichiarate.some(s => s.source === fonte && cambi(s.changes).size > 0));
            }
        }
    };
    const pannello = righe(c, 'base', r);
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
        r.verifica(nome + '/attivo', !g.on, isToggleOn(pg, g.toggle));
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
        for (const k of ['attiva', 'righe']) r.richiedi('debilitazione/' + chiave(d) + '/' + k);
        if (/\d+d\d+/.test(d.effect)) for (const k of ['colpo', 'persistenti']) r.richiedi('debilitazione/' + d.key + '/' + k);
        if (d.key.startsWith('weakness')) r.richiedi('debilitazione/' + d.key + '/debolezza');
        if (d.key === 'critical') for (const k of ['critico', 'Tempra', 'CD']) r.richiedi('debilitazione/critical/' + k);
    }
    for (const d of opzioni) {
        const nome = 'debilitazione/' + d.id;
        const pg = prepareCharacterUpdate({ ...c, rogueDebilitations: toggleDebilitation(c, d.id) });
        r.verifica(nome + '/attiva', true, getActiveDebilitations(pg).some(x => x.id === d.id));
        const tick = getDebilitatingStrikeModifiers(pg);
        r.verifica(nome + '/righe', 1, tick.length);
        const dichiarata = previste.find(x => chiave(x) === d.id);
        if (dichiarata) verificaDebilitazione(dichiarata, tick[0], base.classDC, r);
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
        const choices = defaultEffectChoices(def, fatti);
        const completa = effectChoicesComplete(def, choices, fatti);
        r.verifica(nome + '/scelte disponibili', true, completa);
        if (!completa) continue;
        const effetto = createActiveEffect(def, nome, { rank: initialEffectRank(def, c), choices });
        const pg = prepareCharacterUpdate(activateEffect(c, effetto));
        r.verifica(nome + '/attivo', true, pg.activeEffects?.some(x => x.id === nome));
        // Se occorrono più fonti insieme la variante ha un effetto proprio.
        const regola = getEffectSourceRule(def);
        const fonti = regola?.all && regola.names.length > 1 ? [regola.names.join(' ')] : s.sourceNames;
        verifica(nome, pg, [def.name, ...fonti]);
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
        verificaBase(nome, s?.modifier, pulito.modifier, r, tiro.modifier, c.feats.filter(f => f.level <= c.level));
        // Il bonus specifico può restare. Con due basi diverse deve restare identica la differenza.
        const aumentate = abilita.map(x => x === s ? { ...x, modifier: x.modifier + 1 } : x);
        const altro = getInitiativeCheck(pg, percezione, aumentate);
        r.verifica(nome + '/base', 1, altro.modifier - tiro.modifier);
        verifica(nome, pg, [id, 'initiative'], tiro.modifier);
    }
}
