/** Letture della scheda e dei dati consegnati alle finestre, senza spendere spunte o slot. */
import type { Buff, Character, EquippedItem } from '../../types';
import type { StrikeView } from '../../types/dice';
import { getWeapons, type LoadedSpell } from '../../data';
import { getArchetypeFeatFocusGrants } from '../../utils/archetypeSpellFeats';
import { diStirpe, doniStregone } from './doniStregone';
import { getWeaponCritSpec } from '../../data/weaponCriticalSpecialization';
import { getWeaponOptionalModifiers } from '../../utils/weaponOptionalModifiers';
import { weaponTraitsMatch } from '../../utils/conditionModifiers';
import { adjustEffectValue, listEffectAdjustments } from '../../utils/featAdjustModifiers';
import { buildSpellRollData, type SpellRollContext } from '../../components/desktop/spells/buildSpellRollData';
import { getSpellPrintData } from '../../utils/printSpells';
import { makePrintTranslator } from '../../utils/printSheet';
import { getSpellcastingStats, type SpellcastingStats } from '../../utils/spellStats';
import { getDisplayedSpellDamage } from '../../utils/spellDisplayDamage';
import { getRowSpellVariant } from '../../utils/spellVariantKey';
import { getVariantCastRank } from '../../utils/spellVariants';
import { getSpellTextRolls } from '../../utils/spellTextRolls';
import { isSecondaryDamage } from '../../data/spellProseDamage';
import { getSpellPersistentRolls } from '../../utils/spellFailurePersistent';
import { getSpellHealingSteps } from '../../utils/spellTextHealing';
import { addPersistentBonusToDamageText, withPersistentBonuses } from '../../utils/persistentDamageBonus';
import { getHeightenedSpellData } from '../../utils/spellHeightening';
import { getInnateDamageRank, getInnateRowSpell } from '../../utils/innateSpellStats';
import { getSpellTextRollFormulas } from '../../components/desktop/spells/spellTextRollFormulas';
import { getCourageousAnthemModifiers, getCourageousAnthemScopedRollModifiers } from '../../utils/bardComposition';
import { dealtByWeapon } from '../../utils/runePersistent';
import { getSpellOffGuardTicks } from '../../utils/strikeActionTicks';
import { getSpellFlatDamageModifiers } from '../../utils/spellFlatDamage';
import { getSpellHealingBonusModifiers } from '../../utils/spellHealingBonus';
import { getMagicalTricksterSpellModifiers } from '../../utils/rogueSneakAttack';
import { getBloodMagicDamageModifiers } from '../../utils/sorcererBloodMagic';
import { getBloodRageSpellModifiers } from '../../utils/bloodragerSpellFeatures';
import { getElementalFuryModifier } from '../../utils/sorcererPotency';
import { getSpellPotencyModifiers } from '../../utils/spellRollModifiers';
import { applySpellcastingModifier } from '../../utils/spellText';
import { getSpellDamageRank, hasDirectSpellDamage, resolveSpellDamage } from '../../utils/spellRollModifiers';
import { spellHasAttackRoll } from '../../utils/spellModifications';
import { getEquippedStrikeItems, getStrikeLine } from '../../utils/strikeData';
import { hasNoDirectDamage } from '../../utils/strikeRuleDice';
import { getValidExtraDamage } from '../../utils/weaponCustomOptions';
import { getWeaponAttackAbility, getWeaponDamageParts } from '../../utils/pf2e-math';
import { buildWeaponStrikeViews } from '../../utils/weaponStrikeView';
import { parseDiceFormula } from '../../utils/rollFrom3DResults';
import { asThrownWeapon, buildWeaponRangeRoll, getBaseRangeIncrement } from '../../utils/weaponRange';
import { getEffectiveFeats } from '../../utils/featSlotUsage';
import { activeElementalDice } from '../../utils/conditionalDamage';
import { itemKey } from '../../utils/equipmentInstance';
import { getDebilitatingStrikeModifiers, getMasterStrikeDC, getRogueClassDC } from '../../utils/rogueDebilitations';
import { modifierAppliesToRoll, selectorMatches, type OptionalRollModifier } from '../../utils/situationalEffects';
import { filterOptionalModifiers, optionalBonusFor, scopedModifierId, stackOptionalBonus } from '../../utils/optionalRollStore';
import { getActiveRules, getAppliedClassFeatureRules, buildSheetFacts, evaluateSheetPredicate, resolveSelectionRef } from '../../utils/activeRules';
import { expandAbilityBasedSelector, getRuleSelectors, mapEquipmentSelector, mapFlatModifierSelector } from '../../utils/recalcModifiers';
import { isMeleeExtraDamageRule, isSingleRollModifier, trainedProficiencyValue } from '../../utils/recalcEffects';
import { automaticInitiativeStatistic, initiativeSelector } from '../../utils/initiativeStatistic';
import { danni, deltaDanno, haTalento, misura, type Risultato } from './numeri';

type Valori = Record<string, number>;

// Controllo di coerenza, non una seconda tabella di regole. Il valore
// dichiarato da una carta o dall'aura deve arrivare al suo emittente.
export function verificaFonti(c: Character, nome: string, r: Risultato) {
    const chiavi = ['FlatModifier'];
    const fonti = [...getActiveRules(c, chiavi), ...getAppliedClassFeatureRules(c, chiavi)]
        .filter(a => a.fromAura || a.source.kind === 'effect');
    if (!fonti.length) return;
    const fatti = buildSheetFacts(c);
    const aggiustamenti = listEffectAdjustments(c);
    for (const a of fonti) {
        const { rule, source } = a;
        const carta = source.kind === 'effect';
        const statistica = carta && automaticInitiativeStatistic(a);
        if (typeof rule.value !== 'number' || !rule.value || rule.critical !== undefined || isSingleRollModifier(a)
            || (carta && isMeleeExtraDamageRule(rule))
            || (!statistica && evaluateSheetPredicate(rule.predicate, fatti) !== 'pass')) continue;
        const selettori = getRuleSelectors(rule.selector).flatMap(raw => {
            if (statistica) return [initiativeSelector(statistica)];
            const risolto = resolveSelectionRef(raw, a.selections ?? {});
            if (typeof risolto !== 'string') return [];
            const sel = risolto.toLowerCase();
            if (source.kind === 'item' || source.kind === 'classFeature') return [mapEquipmentSelector(sel)];
            return (carta && expandAbilityBasedSelector(sel)) || [mapFlatModifierSelector(sel)];
        });
        for (const s of new Set(selettori)) {
            // Tutti i selettori mappati, inclusi gli attacchi specifici. La
            // Velocità e il danno di classe hanno lettori propri fuori dai buff.
            if (!s || s === 'speed' || (source.kind === 'classFeature' && s === 'damage')) continue;
            const dove = nome + '/fonte/' + source.name + '/' + s;
            const prefisso = carta ? 'effect' : source.kind === 'item' ? 'equipment' : source.kind === 'classFeature' ? 'classFeature' : 'feat';
            const tipo = ['status', 'item', 'circumstance'].includes(String(rule.type)) ? rule.type : 'penalty';
            const valore = carta && !statistica ? trainedProficiencyValue(rule, c) ?? adjustEffectValue(rule.value, rule, aggiustamenti) : rule.value;
            const suffisso = carta ? ':' + (rule.type === 'proficiency' ? 'proficiency' : tipo)
                : prefisso === 'classFeature' || source.slot === 'armor' || source.slot === 'shield' ? '' : ':aura';
            const id = [prefisso, source.id, s].join(':') + suffisso;
            const righe = (c.buffs ?? []).filter(b => !b.condition && b.selector === s && (b.id === id || b.name === source.name));
            r.verifica(dove, Number(valore !== 0), righe.length);
            for (const b of righe) {
                r.verifica(dove + '/id', id, b.id);
                r.verifica(dove + '/nome', source.name, b.name);
                r.verifica(dove + '/origine', prefisso + ':' + source.name, b.source);
                r.verifica(dove + '/valore', valore, b.bonus);
                r.verifica(dove + '/tipo', tipo, b.type);
            }
        }
    }
}

// PC, Weapon Surge. Il +1 di status va a una sola copia e non si somma a uno già presente.
export function verificaOndata(nome: string, c: Character, arma: string | undefined, base: Valori, dopo: Valori, r: Risultato) {
    const k = 'attack:' + arma;
    r.verifica(nome + '/arma impugnata', true, !!arma && k in base);
    if (!arma || !(k in base)) return;
    const item = getEquippedStrikeItems(c, getWeapons()).find(x => (x as EquippedItem).instanceId === arma);
    const tratti = Object.keys(base).filter(x => x.startsWith('trait:' + arma + ':')).map(x => x.slice(arma.length + 7));
    const selettori = ['attack', 'strike-attack', base['ranged:' + arma] ? 'ranged-attack' : 'melee-attack'];
    if (base['attackAbility:dex:' + arma]) selettori.push('dex-attack');
    const coperto = [...c.buffs ?? [], ...item?.weaponData.effectBuffs ?? []].some(b => b.type === 'status'
        && b.bonus >= 1 && !b.condition && selettori.includes(b.selector) && weaponTraitsMatch(b.weaponTraits, tratti));
    r.verifica(nome + '/' + k, base[k] + (coperto ? 0 : 1), dopo[k]);
    for (const altra of Object.keys(base).filter(x => x !== k && (x.startsWith('attack:') || x === 'spellAttack')))
        r.verifica(nome + '/altro tiro/' + altra, base[altra], dopo[altra]);
    return k;
}

// A una spunta senza delta completo non si attribuiscono valori attesi
// dedotti dal programma. Si circoscrive il cambiamento ai selettori
// dichiarati e si verifica il non cumulo dei modificatori di tipo noto.
export function verificaSelettori(nome: string, prima: Character, dopo: Character,
    base: Valori, v: Valori, r: Risultato, verificati = new Set<string>()) {
    const selettori = new Set<string>();
    const chiavi = new Set([...Object.keys(base), ...Object.keys(v)]);
    const scambio = [...chiavi].some(k => k.startsWith('attack:') && (k in base) !== (k in v));
    if (scambio && [...chiavi].some(k => k.startsWith('attack:') && (k in base) !== (k in v) && !verificati.has(k))) r.verifica(nome + '/caso non gestito', 'Colpi stabili', 'Colpi sostituiti');
    const tratti = (id: string) => {
        const prefisso = 'trait:' + id + ':';
        return Object.keys(base).filter(k => k.startsWith(prefisso)).map(k => k.slice(prefisso.length));
    };
    const cambiati: Buff[] = [];
    for (const [a, b] of [[prima, dopo], [dopo, prima]]) {
        for (const m of a.buffs ?? []) {
            if (m.condition || b.buffs?.some(x => x.id === m.id && x.selector === m.selector && x.bonus === m.bonus
                && x.type === m.type && x.weaponTraits?.join() === m.weaponTraits?.join() && !x.condition)) continue;
            selettori.add(m.selector);
            cambiati.push(m);
        }
    }
    const ammesso = (k: string) => {
        if (k === 'initiative' && selettori.has('perception')) return true;
        if (k === 'spellAttack') return selettori.has('attack') || selettori.has('spell-attack');
        if (k === 'spellDC') return selettori.has('spell-dc');
        if (k === 'classDC') return selettori.has('class-dc');
        if (k.startsWith('attack:')) {
            const id = k.slice(7);
            const ammessi = ['attack', 'strike-attack', base['ranged:' + id] ? 'ranged-attack' : 'melee-attack'];
            if (base['unarmed:' + id]) ammessi.push('unarmed-attack');
            if (base['attackAbility:dex:' + id]) ammessi.push('dex-attack');
            return cambiati.some(m => ammessi.includes(m.selector) && weaponTraitsMatch(m.weaponTraits, tratti(id)));
        }
        if (k.startsWith('skill:')) return [...selettori].some(s => selectorMatches(s, k.replace('skill:', 'skill-')));
        if (['fortitude', 'reflex', 'will'].includes(k) && selettori.has('all-saves')) return true;
        return selettori.has(k);
    };
    for (const k of chiavi) {
        if (scambio && /^(attack|dice|faces|ability|tipo|attackAbility|buffDamage|classDamage|critSpec):/.test(k) && (!(k in base) || !(k in v))) continue;
        if (k.startsWith('critSpec:') && nome === 'stato/composizione') {
            const id = k.slice('critSpec:'.length);
            r.verifica(nome + '/' + k, base['critEligible:' + id] ? 1 : base[k], v[k]);
        }
        if (/^classDamage:/.test(k) && base[k] !== v[k] && !verificati.has(k))
            r.verifica(nome + '/caso non gestito/' + k, base[k], v[k]);
        // Un modificatore al tiro non cambia la caratteristica, i dadi
        // o il tipo del danno di base, né i termini di cura.
        const struttura = /^(spellDice|spellFaces|spellExtra|spellAbility|ability|attackAbility|tipo|dice|faces):/.test(k);
        const stat = /^(ac|initiative|spellAttack|spellDC|classDC|fortitude|will|reflex|perception|focusPoints|maxHP|cantrips|language|bulk)$|^(skill|attack|proficiency|training|spellSlots|repertoire):/.test(k);
        if ((struttura || (stat && !ammesso(k))) && !verificati.has(k)) r.verifica(nome + '/invariato/' + k, base[k], v[k]);
        if (k.startsWith('damage:')) {
            const id = k.slice('damage:'.length);
            if (scambio && verificati.has('attack:' + id) && (!(k in base) || !(k in v))) continue;
            const buff = 'buffDamage:' + id;
            if (!base['senzaDanno:' + id] && (!(buff in base) || !(buff in v)))
                r.richiedi(nome + '/cumulo/' + buff);
            if (buff in base && buff in v && base['classDamage:' + id] === v['classDamage:' + id])
                r.verifica(nome + '/fisso/' + k, deltaDanno(base, k, v[buff] - base[buff]), v[k] - base[k]);
        }
    }
    // I bonus della Moneta Valorosa e simili appartengono alla singola
    // istanza. Ricostruire i due insiemi, anche quando cambia l'arma scelta.
    const perArma = (pg: Character) => new Map(getEquippedStrikeItems(pg, getWeapons()).map((item, i) =>
        [(item as EquippedItem).instanceId ?? item.id + '-' + i, item.weaponData.effectBuffs ?? []] as const));
    const iniziali = perArma(prima);
    const finali = perArma(dopo);
    for (const [k, valore] of Object.entries(base)) {
        if (!k.startsWith('spellDamage:') && !k.startsWith('buffDamage:')) continue;
        const magia = k.startsWith('spellDamage:');
        const selettoriDanno = magia ? ['damage'] : ['damage', 'strike-damage'];
        if (!magia && !base['ranged:' + k.slice('buffDamage:'.length)]) selettoriDanno.push('melee-damage');
        if (!magia && scambio && !(k in v)) continue;
        const id = k.slice('buffDamage:'.length);
        const arma = magia ? undefined : tratti(id);
        const totale = (pg: Character, specifici: ReturnType<typeof perArma>) => {
            const bonus = magia ? [] : specifici.get(id) ?? [];
            const attivi = [...pg.buffs ?? [], ...bonus].filter(b => !b.condition && selettoriDanno.includes(b.selector) && weaponTraitsMatch(b.weaponTraits, arma));
            let somma = attivi.filter(b => b.type === 'penalty').reduce((n, b) => n + b.bonus, 0);
            let stato = 0;
            for (const tipo of ['status', 'circumstance', 'item']) {
                const valori = attivi.filter(b => b.type === tipo).map(b => b.bonus);
                const netto = Math.max(0, ...valori) + Math.min(0, ...valori);
                if (tipo === 'status') stato = netto;
                somma += netto;
            }
            return { somma, stato, haStato: attivi.some(b => b.type === 'status') };
        };
        const da = totale(prima, iniziali), a = totale(dopo, finali);
        r.verifica(nome + '/cumulo/' + k, a.somma - da.somma, v[k] - valore);
        if (!magia && (da.haStato || a.haStato)) {
            const stato = 'statusDamage:' + id;
            const dove = nome + '/cumulo/' + stato;
            r.richiedi(dove);
            if (stato in base && stato in v) r.verifica(dove, a.stato - da.stato, v[stato] - base[stato]);
        }
    }
}

// Una voce per termine, compresi quelli non sommabili al danno diretto.
// Il fisso del primo danno diretto è quello su cui si misura «damage rolls».
export function partiMagia(id: string, formula: string, cura = false): Valori {
    const v: Valori = {};
    let diretto = false;
    for (const [i, parte] of formula.split(/\s+\+\s+/).entries()) {
        const m = /^(?:(\d+)d(\d+)(?:\s*([+-])\s*(\d+))?|(\d+))\s*(.*)$/.exec(parte.trim());
        if (!m) {
            v['formula:' + id + ':' + i + ':' + parte] = 1;
            continue;
        }
        const chiave = id + ':' + i + ':' + m[6];
        const fisso = Number(m[5] ?? ((m[3] ?? '') + (m[4] ?? '0')));
        v['spellDice:' + chiave] = Number(m[1] ?? 0);
        v['spellFaces:' + chiave] = Number(m[2] ?? 0);
        if (!cura && !diretto && hasDirectSpellDamage(parte)) {
            v['spellDamage:' + id] = fisso;
            diretto = true;
        } else v['spellExtra:' + chiave] = fisso;
    }
    return v;
}

function potenziata(base: LoadedSpell, rank: number): LoadedSpell {
    if (base.heightenedLevel === rank) return base;
    return { ...base, baseRank: base.rank, rank, heightenedLevel: rank, ...getHeightenedSpellData(base, rank) };
}

// Confronto bidirezionale con i produttori, prima di applicare le spunte.
// Conserva anche combinazioni, soli dadi, tipo, esito e pulsanti persistenti.
function spunteFinestra(dove: string, chiave: string, attese: OptionalRollModifier[], lette: OptionalRollModifier[] = [],
    v: Valori, r: Risultato) {
    const firme = (lista: OptionalRollModifier[]) => lista.map(m => JSON.stringify(m)).sort().join('\n');
    r.verifica(dove + '/spunte', firme(attese), firme(lette));
    for (const m of lette) {
        const campi = [m.id, m.bonusType, m.dice, m.diceType, m.persistentRoll?.base, m.persistentRoll?.damageType];
        for (const s of m.selectors) v['spunta:' + chiave + ':' + s + ':' + campi.join(':')] = optionalBonusFor(m, s);
    }
}

/**
 * Incantesimi che lanciandoli non fanno danni: arrivano dopo, da altro (spells/…, `description`). Un bonus ai danni di chi lancia non li tocca.
 * Cup of Dust: «1d4 damage each hour»; Unravel Knowledge: quando il bersaglio usa la capacità; Bound in Death: a chi lancia, mantenendolo;
 * Ravening Maw: nei round in cui il bersaglio non si sfama; Flame Wisp: dopo un Colpo riuscito; Iron Gut, One with Plants, One with Stone: a chi lancia,
 * se finisce male; Phantasmal Custodians: i Colpi delle creature del rituale fallito.
 */
const DOPO_IL_LANCIO = new Set(['Cup of Dust', 'Unravel Knowledge', 'Bound in Death', 'Ravening Maw', 'Flame Wisp', 'Iron Gut', 'One with Plants',
    'One with Stone', 'Phantasmal Custodians']);

// PC2 149–153. Il diritto alla spunta dipende dalla fonte della singola
// riga. I doni della linea primaria vengono dall'atteso, i secondari dalle risposte.
export function fontiDelSangue(c: Character) {
    const { linea, primari, secondari } = doniStregone(c);
    const attivi = getEffectiveFeats(c).filter(f => f.level <= c.level);
    const ancestrale = haTalento(attivi, 'ancestral-blood-magic');
    type Innato = NonNullable<SpellRollContext['innateEntry']>;
    return (spell: LoadedSpell, focus: boolean, innato?: Innato) => {
        if (!spell.rank || spell.traits.includes('cantrip')) return false;
        if (innato) return ancestrale && diStirpe(innato);
        if (focus) return !!linea?.grants.some(g => g.type === 'focusSpell' && g.id === spell.id
            && g.level <= c.level && (!g.when || haTalento(attivi, g.when)))
            || getArchetypeFeatFocusGrants(c).some(g => g.archetype === 'sorcerer' && g.spellId === spell.id);
        if (ancestrale && haTalento(attivi, 'ancestral-mage') && c.spellcasting?.grantedSpells?.includes(spell.id)
            && c.spellcasting.innateSpells?.some(riga => riga.spellId === spell.id && diStirpe(riga))) return true;
        return !!linea && (primari.has(spell.id) || secondari.has(spell.id));
    };
}

function magie(c: Character, dati: ReturnType<typeof getSpellPrintData>, v: Valori, nome: string, r: Risultato,
    spunte: OptionalRollModifier[]) {
    const focusSpellIdSet = new Set(dati.focus.groups.flatMap(g => g.spells.map(s => s.id)));
    const sangue = fontiDelSangue(c);
    const mainStats = getSpellcastingStats(c);
    const t = makePrintTranslator('en');
    const generali = filterOptionalModifiers(spunte, ['spell-attack']);
    const misuraRiga = (fonte: string, spell: LoadedSpell, stats: SpellcastingStats, rango?: number,
        innateEntry?: SpellRollContext['innateEntry']) => {
        const rank = getSpellDamageRank(c, spell, rango);
        const id = fonte + ':' + spell.id + ':' + rank;
        const dove = nome + '/magia/' + id;
        const origine = innateEntry ? 'innate' : fonte === 'class' || fonte.startsWith('focus:') ? 'class' : 'archetype';
        const castSource = origine === 'archetype' ? 'archetype' : innateEntry ? 'other' : 'slot';
        const variante = getRowSpellVariant(spell, {}, castSource, getVariantCastRank(spell, c.level, rango));
        const base = variante?.damage || getDisplayedSpellDamage(spell, c.level, rango);
        const attacco = spellHasAttackRoll(c, spell, rank);
        const passi = getSpellHealingSteps(spell.name, rank);
        const testo = base || passi ? [] : getSpellTextRolls(c, spell, rank);
        const alternative = testo.length > 1 || testo[0]?.targetKey ? getSpellTextRollFormulas(c, spell, rank, {
            armed: true, classSpell: origine === 'class', origin: origine, castRank: rank,
        }) : undefined;
        const persistenti = getSpellPersistentRolls(spell, rank).map(p => ({
            ...p, damage: addPersistentBonusToDamageText(c, p.damage),
        }));
        const formula = passi?.[0] ?? (base ? applySpellcastingModifier(base, stats.keyMod)
            : (testo.find(x => !x.healing) ?? testo[0])?.damage);
        const senzaBonus = testo[0]?.kind === 'secondary';
        const iniziale = !isSecondaryDamage(testo[0]?.kind);
        const dettaglio = resolveSpellDamage(c, spell, senzaBonus ? undefined : formula, rank, variante?.extraHealing ?? 0, origine, iniziale);
        const danno = senzaBonus ? formula : dettaglio.damage ? withPersistentBonuses(c, dettaglio.damage) : undefined;
        const cura = alternative?.find(x => x.healing)?.damage ?? dettaglio.healing;
        const daSlot = origine !== 'innate' && spell.rank > 0 && !spell.traits.includes('focus') && !spell.traits.includes('cantrip');
        const inno = getCourageousAnthemScopedRollModifiers(c, 'spell', 'spell:' + spell.id, dettaglio.alwaysOnStatus);
        const proprie: OptionalRollModifier[] = [];
        if (spell.healingOnly || cura !== undefined) proprie.push(...getSpellHealingBonusModifiers(c, spell));
        if (attacco) proprie.push(...getSpellOffGuardTicks(c));
        if (danno && !senzaBonus) {
            proprie.push(...getSpellFlatDamageModifiers(c, { ...spell, damage: danno }, rank));
            if (daSlot && iniziale) proprie.push(...getSpellPotencyModifiers(c, rank, { ...dettaglio, healing: cura }));
            if (!spell.healingOnly && sangue(spell, fonte.startsWith('focus:'), innateEntry)) {
                const grado = fonte.startsWith('focus:') ? Math.ceil(c.level / 2) : rank;
                const furia = getElementalFuryModifier(c, grado);
                if (furia) proprie.push(furia);
                proprie.push(...getBloodMagicDamageModifiers(c, grado));
            }
            proprie.push(...getBloodRageSpellModifiers(c, spell, undefined));
        }
        if (attacco && (danno || spell.traits.includes('attack'))) proprie.push(...getMagicalTricksterSpellModifiers(c));
        // Come in SpellsPanel, solo la dedica passa statistiche esplicite.
        // Per innati e focus il tiro deve trovare da sé la fonte corretta.
        const { spellData } = buildSpellRollData({
            character: c, spell, mainStats, heightenedLevel: rango, innateEntry, castSource,
            ...(castSource === 'archetype' && { statsOverride: stats, variantSourceKey: fonte,
                mainStats: { ...mainStats, keyAbility: stats.keyAbility } }),
            focusSpellIdSet, variantActions: {}, t, language: 'en', getName: s => s.name,
            spellRequiresAttackRoll: (s, n) => spellHasAttackRoll(c, s, n), bloodragerCastDrained: () => undefined,
        });
        r.verifica(dove + '/CD', stats.spellDC, spellData.spellDC);
        r.verifica(dove + '/attacco', stats.spellAttack, spellData.spellAttack);
        spunteFinestra(dove, 'magia:' + id, senzaBonus ? [] : [...generali,
            ...inno.modifiers.filter(m => m.selectors[0] === 'spell-attack' ? attacco : danno && !spell.healingOnly),
            ...proprie.map(m => ({ ...m, castBound: true }))], spellData.optionalModifiers, v, r);
        v['windowAbility:' + stats.keyAbility + ':' + id] = 1;
        v['windowDC:' + id] = spellData.spellDC;
        v['windowAttack:' + id] = spellData.spellAttack;
        if (base && base !== formula) v['spellAbility:' + id] = stats.keyMod;
        r.verifica(dove + '/danno', danno, spellData.damage);
        r.verifica(dove + '/cura', dettaglio.healing, spellData.healing);
        // Player Core 2 p. 97, Heal Mount sostituisce la cura con 10 PF per rango.
        const cavalcatura = spell.name === 'Lay on Hands' && haTalento(getEffectiveFeats(c), 'heal-mount')
            ? 10 * rank + ' vitality' : undefined;
        r.verifica(dove + '/cavalcatura', cavalcatura, spellData.mountHealing);
        if (spellData.mountHealing) Object.assign(v, partiMagia(id + ':cavalcatura', spellData.mountHealing, true));
        r.verifica(dove + '/solo cura', !!spell.healingOnly, !!spellData.healingOnly);
        r.verifica(dove + '/passi', JSON.stringify(passi), JSON.stringify(spellData.healingSteps));
        r.verifica(dove + '/alternative', JSON.stringify(alternative), JSON.stringify(spellData.textRolls));
        r.verifica(dove + '/persistente', JSON.stringify(persistenti), JSON.stringify(spellData.conditionalPersistent ?? []));
        // Un danno che non arriva al lancio si misura come le cure: nessun bonus ai danni di chi lancia lo cambia
        if (testo[0] && (senzaBonus || DOPO_IL_LANCIO.has(spell.name))) r.verifica(dove + '/danno dopo il lancio', DOPO_IL_LANCIO.has(spell.name), senzaBonus);
        if (spellData.damage) Object.assign(v, partiMagia(id, spellData.damage, spellData.healingOnly || senzaBonus));
        if (spellData.healing) Object.assign(v, partiMagia(id + ':cura', spellData.healing, true));
        for (const [i, passo] of (spellData.healingSteps ?? []).entries())
            Object.assign(v, partiMagia(id + ':passo:' + i, passo, true));
        for (const [i, p] of (spellData.conditionalPersistent ?? []).entries())
            Object.assign(v, partiMagia(id + ':persistente:' + i + ':' + p.on, p.damage, true));
        for (const [i, p] of (spellData.textRolls ?? []).entries())
            Object.assign(v, partiMagia(id + ':alternativa:' + i, p.damage, p.healing || senzaBonus));
    };
    for (const e of dati.entries) {
        const righe = [...e.cantrips.spells, ...e.ranks.flatMap(b => [...b.spells,
            ...(b.preparedSlots ?? []).flatMap(p => [p.spell, p.altSpell])])];
        for (const ref of righe) if (ref) {
            const spell = ref.heightened && ref.rank > ref.spell.rank ? potenziata(ref.spell, ref.rank) : ref.spell;
            misuraRiga(e.id, spell, e.stats, ref.heightened ? ref.rank : undefined);
        }
    }
    for (const g of dati.focus.groups) for (const s of g.spells) misuraRiga('focus:' + g.key, s, g.stats);
    for (const [i, row] of dati.innate.rows.entries()) {
        const { keyAbility, tradition } = row;
        const spell = getInnateRowSpell(row.spell, row, potenziata);
        misuraRiga('innate:' + i, spell, getSpellcastingStats(c, { kind: 'innate', keyAbility, tradition }),
            getInnateDamageRank(row.spell, row.heightenedRank), row);
    }
}

export function misuraSpunte(c: Character, v: Valori, spunte: OptionalRollModifier[], nome: string, r: Risultato) {
    const tiri = ['fortitude', 'reflex', 'will', 'perception', 'initiative', 'attack', 'spell-attack', 'damage', 'spell-damage',
        ...Object.keys(v).filter(k => k.startsWith('skill:'))];
    for (const tiro of tiri) {
        const selettore = tiro.replace('skill:', 'skill-');
        const gruppi = new Map<string, OptionalRollModifier[]>();
        for (const m of spunte) {
            if (!modifierAppliesToRoll(m, [selettore])) continue;
            if (!optionalBonusFor(m, selettore) && !m.dice && !m.persistentRoll) continue;
            const bonus = stackOptionalBonus([m], selettore, c.buffs);
            v['spunta:' + tiro + ':' + m.id] = bonus;
            // Un aumento di Pursue a Lead («that bonus increases by 1») non è un secondo bonus: contro sé stesso non dice nulla sul cumulo
            if (!m.leadBonus && ['circumstance', 'status', 'item', 'proficiency'].includes(m.bonusType))
                r.verifica(nome + '/cumulo/' + tiro + '/' + m.id, bonus, stackOptionalBonus([m, m], selettore, c.buffs));
            if (m.conditions.length > 1 && m.conditionsJoin !== 'or') continue;
            for (const a of m.conditions) {
                const tratto = a.split(':').at(-1)!;
                v['contro:' + tiro + ':' + tratto + '|' + m.id] = bonus;
                const lista = gruppi.get(tratto) ?? [];
                if (!lista.includes(m)) lista.push(m);
                gruppi.set(tratto, lista);
            }
        }
        for (const [tratto, lista] of gruppi)
            v['contro:' + tiro + ':' + tratto] = stackOptionalBonus(lista, selettore, c.buffs);
    }
}

function verificaDannoColpo(dove: string, id: string, testo: string, v: Valori, view: StrikeView, r: Risultato) {
    const conDado = ('dice:' + id) in v;
    r.verifica(dove + '/fisso/presenza', !v['senzaDanno:' + id], !!view.damage);
    // Come in useDiceRoller, somma dadi e fissi di tutti i tipi diretti. Persistente e spargimento si tirano a parte.
    const tiro = parseDiceFormula(view.damage);
    const dadi = tiro.dice.map(d => d.count + 'd' + d.sides);
    const termini = testo.replace(/−/g, '-').split(/\s+(?=[+-])/);
    const tipo = termini[0].split(/\s+/).at(-1);
    const extra = termini.slice(1).map(s => s.replace(/\s+/g, '').replace(/^\+/, ''));
    const dadiExtra = extra.filter(s => /^\d+d/.test(s));
    const tipi = view.diceGroupTypes ?? [];
    const inizioExtra = conDado ? 1 : 0;
    if (conDado) r.verifica(dove + '/dadi', v['dice:' + id] + 'd' + v['faces:' + id], dadi[0]);
    r.verifica(dove + '/dadi/tipi', dadi.length, tipi.length);
    r.verifica(dove + '/dadi/extra', dadiExtra.slice().sort().join('|'),
        dadi.slice(inizioExtra).map((d, j) => d + (tipi[j + inizioExtra] ?? tipo)).sort().join('|'));
    const etichette = (view.extraTypedDice ?? []).map(d => d.dice + d.damageType);
    const senzaTipo = dadi.slice(inizioExtra).flatMap((d, j) => tipi[j + inizioExtra] ? [] : [d + tipo]);
    r.verifica(dove + '/dadi/etichette', dadiExtra.sort().join('|'), [...etichette, ...senzaTipo].sort().join('|'));
    const precisione = (view.labelTypedDamage ?? []).filter(x => x.damageType === 'precision').reduce((n, d) => n + d.value, 0);
    const minimo = v['primaDelMinimo:' + id] < 1;
    if (minimo) r.verifica(dove + '/precisione prima del minimo', v['precisione:' + id] ?? 0, precisione);
    r.verifica(dove + '/fisso', v['damage:' + id] + (minimo ? 0 : precisione), tiro.modifier);
    const fissi = [...view.extraTypedDamage ?? [], ...(!minimo && precisione ? [{ value: precisione, damageType: 'precision' }] : [])];
    r.verifica(dove + '/fisso/tipi', extra.filter(s => !/^\d+d/.test(s)).sort().join('|'),
        fissi.map(d => d.value + d.damageType).sort().join('|'));
}

export function misuraSituazione(c: Character, nome: string, r: Risultato, spunte: OptionalRollModifier[], ladro: boolean,
    ordinaria?: Valori) {
    const dati = getSpellPrintData(c);
    const v = misura(c, dati);
    if (ordinaria) Object.assign(ordinaria, v);
    verificaFonti(c, nome, r);
    if (ladro) {
        r.verifica(nome + '/CD/dettaglio', v.classDC, getMasterStrikeDC(c));
        r.verifica(nome + '/CD/debilitazione', v.classDC, getRogueClassDC(c));
    }
    for (const [i, item] of getEquippedStrikeItems(c, getWeapons()).entries()) {
        const id = (item as EquippedItem).instanceId ?? item.id + '-' + i;
        const contesto = { language: 'en' as const, t: makePrintTranslator('en') };
        const linea = getStrikeLine(c, item, contesto);
        const { view, thrown, weapon } = buildWeaponStrikeViews(c, item.weaponData, item as EquippedItem, linea.isTwoHanded,
            rune => activeElementalDice(rune, c.activeConditionalDamage, itemKey(item)));
        const parti = getWeaponDamageParts(c, linea.weapon, linea.isTwoHanded, {
            instanceId: (item as EquippedItem).instanceId, runes: linea.weaponRunes, customization: linea.weaponCustomization,
        });
        const dove = nome + '/colpo/' + id;
        r.verifica(dove + '/attacco', v['attack:' + id], view.attackBonus);
        const arma = { ...linea.weapon, traits: linea.strikeTraits };
        const lancio = !!buildWeaponRangeRoll(c, arma, linea.weaponRunes)?.canMelee;
        r.verifica(dove + '/lancio', lancio, !!thrown);
        const diClasse = [...getDebilitatingStrikeModifiers(c), ...getCourageousAnthemModifiers(c)];
        for (const [modo, lanciata] of [[view, false], [thrown, true]] as const) {
            if (!modo) continue;
            const percorso = dove + (lanciata ? '/lancio' : '');
            const chiave = 'colpo:' + id + (lanciata ? ':lancio' : '');
            const base = lanciata ? asThrownWeapon(item.weaponData, getBaseRangeIncrement(arma).value) : item.weaponData;
            // Ricostruisci la riga a distanza: i termini riservati alla mischia non passano al lancio.
            const testo = lanciata ? getStrikeLine(c, { ...item, weaponData: base }, contesto).damageText : linea.damageText;
            const senzaBase = hasNoDirectDamage(base.damage);
            const extra = senzaBase && getValidExtraDamage(linea.weaponCustomization).some(e =>
                e.damageType !== 'precision' && (e.parsed.kind === 'dice' || e.parsed.value > 0));
            r.verifica(percorso + '/effetto a segno', extra, !!modo.onHitOnly);
            if (extra && !lanciata) {
                r.verifica(percorso + '/solo extra', 1, v['soloExtra:' + id]);
                r.verifica(percorso + '/tipo extra', true, ('tipo:' + id + ':' + weapon.damageType) in v);
            }
            r.verifica(percorso + '/danno diretto', !senzaBase || extra, !!testo);
            verificaDannoColpo(percorso, id, testo, lanciata ? danni(id, testo) : v, modo, r);
            const attese = getWeaponOptionalModifiers(c, base, linea.weaponRunes, linea.weaponCustomization,
                itemKey(item), { hands: linea.isTwoHanded ? 2 : 1 });
            spunteFinestra(percorso, chiave, attese, modo.optionalModifiers, v, r);
            // Destinatari effettivi dopo i filtri per arma e modalità. L'id
            // distingue la fonte già presente da una nuova dello stesso tratto.
            for (const m of modo.optionalModifiers ?? []) {
                if (m.conditions.length > 1 && m.conditionsJoin !== 'or') continue;
                for (const s of m.selectors) {
                    if (!/(?:^|-)(?:attack|damage)$/.test(s)) continue;
                    for (const a of m.conditions)
                        v['contro:' + chiave + ':' + s + ':' + a.split(':').at(-1) + '|' + m.id] = optionalBonusFor(m, s);
                }
            }
            // Anche se il raccoglitore perdesse una fonte intera.
            for (const m of dealtByWeapon(diClasse, linea.weaponRunes?.propertyRunes ?? [])) {
                if (senzaBase && !extra && !m.persistentRoll && m.selectors.every(s => /(?:^|-)damage$/.test(s))) continue;
                const offerte = modo.optionalModifiers?.filter(x => x.id === scopedModifierId(itemKey(item), m.id)) ?? [];
                const voce = percorso + '/spunte/' + m.id;
                r.verifica(voce, 1, offerte.length);
                for (const tick of offerte) {
                    r.verifica(voce + '/bonus', m.bonus, tick.bonus);
                    r.verifica(voce + '/tipo', m.bonusType, tick.bonusType);
                    r.verifica(voce + '/dadi', m.dice, tick.dice);
                    r.verifica(voce + '/persistente', m.persistentRoll?.base, tick.persistentRoll?.base);
                }
            }
        }
        v['critSpec:' + id] = Number(!!linea.critSpecEffect);
        v['critSpecEnabled:' + id] = Number(linea.critSpecEnabled);
        v['critEligible:' + id] = Number(['unarmed', 'simple', 'martial'].includes(linea.weapon.category)
            && !!getWeaponCritSpec(linea.weapon.group, 'en'));
        v['unarmed:' + id] = Number(linea.weapon.category === 'unarmed');
        v['ranged:' + id] = Number(view.isRanged);
        for (const tratto of linea.strikeTraits) v['trait:' + id + ':' + tratto] = 1;
        const override = linea.weaponCustomization?.attackAbilityOverride;
        if (override && override !== 'auto') v['attackOverride:' + id] = 1;
        const attributo = getWeaponAttackAbility(c, linea.weapon, override, undefined, linea.weaponRunes?.potencyRune);
        v['attackAbility:' + attributo + ':' + id] = 1;
        if (parti) {
            v['ability:' + parti.abilityKind + ':' + id] = parti.ability;
            v['classDamage:' + id] = parti.rage + parti.classFeaturesTotal;
            for (const d of parti.typedOther) v['classDamage:' + id + ':' + d.damageType] = d.value;
            v['buffDamage:' + id] = parti.buffs;
            const stato = (view.existingBonuses?.damage ?? []).filter(b => b.type === 'status').map(b => b.bonus);
            v['statusDamage:' + id] = Math.max(0, ...stato) + Math.min(0, ...stato);
            if (parti.baseFixed && !view.damage.includes('d')) {
                r.verifica(dove + '/prima del minimo', v['primaDelMinimo:' + id], parseDiceFormula(view.damageBeforeMinimum ?? view.damage).modifier);
            }
        }
        for (const [j, d] of (view.extraTypedDice ?? []).entries())
            v['extraDice:' + id + ':' + j + ':' + d.damageType + ':' + d.dice] = 1;
        for (const d of view.extraTypedDamage ?? []) v['extraFlat:' + id + ':' + d.damageType] = d.value;
    }
    misuraSpunte(c, v, spunte, nome, r);
    magie(c, dati, v, nome, r, spunte);
    return v;
}
