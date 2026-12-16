/** L7. Gli ingressi dell'oracolo sono le scelte del copione e le tabelle validate.
 * I lettori della scheda e della stampa sono il lato osservato del confronto. */
import type { AbilityName, Character, CharacterFeat } from '../../types';
import { getAncestryById, getFeatById, skills } from '../../data';
import { getReachedClassFeatures } from '../../utils/activeRules';
import { readSheet, type SheetReading } from '../../utils/__reference__/readSheet';
import { prepareCharacterUpdate } from '../../utils/characterUpdate';
import { applyClassSpecializationSelection } from '../../utils/characterSelections';
import { isClassArchetypeDedicationGrant } from '../../utils/classArchetypeDedication';
import { getDeityById } from '../../data/deities';
import { getDedicationBloodlineSkills } from '../../utils/bloodlineSkills';
import { getDedicationDruidOrder } from '../../utils/druidOrderSystem';
import { getDedicationMystery, getWitchDedicationPatronSkill } from '../../utils/featSkillGrantWalk';
import { getMysterySkills } from '../../utils/oracleMystery';
import { getDedicationEidolonSkills } from '../../utils/summonerDedication';
import { getDedicationApparition } from '../../utils/animistApparitions';
import { avengerFavoredWeaponRank } from '../../utils/weaponFamiliarity';
import { withoutFeatEntries } from '../../utils/featSelection';
import { removeFeat } from '../../utils/featActions';
import { chooseEldritchArchetype } from '../../utils/rogueChoices';
import { ELDRITCH_TRICKSTER_GRANT } from '../../utils/rogueEldritchTrickster';
import { getSneakAttackFaces } from '../../utils/rogueRacket';
import { getWeaponSpecializationDamage } from '../../utils/weaponSpecialization';
import { getSaveDegreeAdjustments } from '../../utils/saveDegreeUpgrades';
import { getAutoHeightenRank } from '../../utils/spellHeightening';
import { getSignatureSpellState } from '../../utils/signatureSpellRules';
import { getSpellBaseProficiency, getSpellSources } from '../../utils/spellSources';
import { getLanguageChoices } from '../../utils/recalcMovementSenses';
import { buildPrintPage1, getSheetContext } from '../../utils/printSheet';
import { buildPrintPage4 } from '../../utils/printSpellPage';
import { getSpellPrintData } from '../../utils/printSpells';
import { getStrikeRows } from '../../utils/printStrikes';
import { getBulkStatus } from '../../utils/encumbrance';
import { calculateSkills, getInitiativeMod } from '../../utils/sheetStats';
import { getSkillTrainingSlots } from '../../utils/skillTrainingSlots';
import { DEFENSE_DC_KEYS, defenseDCValue, statContext } from '../../utils/defenseDCs';
import { ABILITA, CARATTERISTICHE, COMPETENZE, type Atteso, type TabellaClasse, type TabellaComune, type VoceTalento } from '../atteso.schema';
import type { Copione } from '../banco/azioni';

export function parte<T>(tutti: T[], indice = Number(process.env.CERT_PARTE ?? 0), totale = Number(process.env.CERT_PARTI ?? 1)) {
    if (!Number.isSafeInteger(indice) || !Number.isSafeInteger(totale) || indice < 0 || indice >= totale) {
        throw new Error(`Parte non valida: ${indice}/${totale}`);
    }
    return tutti.filter((_, i) => i % totale === indice);
}

export class Risultato {
    confronti = 0;
    rossi: string[] = [];
    mancanti: string[] = [];
    talenti: string[] = [];
    situazioni = 0;

    verifica(voce: string, atteso: unknown, letto: unknown) {
        this.confronti++;
        if (atteso !== letto) this.rossi.push(`${voce} (${atteso} → ${letto})`);
    }

    manca(voce: string) {
        this.mancanti.push(voce);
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
export function misura(c: Character): Valori {
    const l = readSheet(c);
    const { conditionPenalties, armorPenaltyInfo } = getSheetContext(c);
    const magie = getSpellPrintData(c);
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
        const danno = /^(\d+)d(\d+)([+-]\d+)?/.exec(colpo.damage.replace(/\s/g, ''));
        if (danno) {
            v['dice:' + colpo.key] = Number(danno[1]);
            v['faces:' + colpo.key] = Number(danno[2]);
            v['damage:' + colpo.key] = Number(danno[3] ?? 0);
        }
    }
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
        const n = aumenti.filter(a => a === k).length;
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
function deltaDi(v: VoceTalento): Delta[] {
    return v.delta.map(d => d.stat === 'spellSlots' && d.rank === undefined && v.slug === 'perfect-encore'
        ? { ...d, rank: 10 } : d);
}

function totale(base: number, delta: Delta[], stat: string, rango?: number) {
    return delta.filter(d => d.stat === stat && d.rank === rango).reduce((n, d) =>
        Math.min(d.cap ?? Infinity, n + Number(d.value)), base);
}

export function confrontaLivello(c: Character, azioni: Copione, t: TabellaClasse, atteso: Atteso, r: Risultato) {
    const lv = c.level;
    const sub = t.subclasses.find(s => azioni.some(a => a.a === 'specializzazione' && a.nome === s.name));
    if (!sub) throw new Error(c.name + ' senza sottoclasse attesa');
    const { state: stato } = t.levels[lv - 1];
    const voci = c.feats.flatMap(f => voceDi(f, atteso) ?? []);
    const delta = voci.flatMap(deltaDi);
    const l = readSheet(c);
    const p = buildPrintPage1(c, 'en');
    const prefisso = 'L' + lv + '/';
    const prova = (k: string, n: unknown, letto: unknown) => r.verifica(prefisso + k, n, letto);
    const previsto = gradiAttesi(stato, sub, lv, delta);
    const letti = competenze(c, l);
    // I talenti di riempimento non hanno una tabella L4. Misuriamo separatamente il
    // contributo che sparisce togliendoli. Il grado di classe deve comunque essere esatto.
    const extra = c.feats.filter(f => !voceDi(f, atteso));
    const isolato = prepareCharacterUpdate(withoutFeatEntries(c, extra));
    const senzaExtra = competenze(isolato, readSheet(isolato));
    const diClasse = { ...senzaExtra };
    // La progressione degli innati è una seconda fonte anche per i talenti di classe.
    const sc = isolato.spellcasting;
    if (sc?.innateSpells?.length) {
        const base = getSpellBaseProficiency({ ...isolato, spellcasting: { ...sc, innateSpells: [] } });
        diClasse.spellAttack = diClasse.spellDC = grado(base);
    }
    for (const k of COMPETENZE) {
        prova('grado/' + k, previsto[k], diClasse[k]);
        if (diClasse[k] !== senzaExtra[k]) r.manca(prefisso + 'innati/grado/' + k);
        prova('scheda/grado/' + k, true, letti[k] >= previsto[k]);
        if (letti[k] !== senzaExtra[k]) r.manca(prefisso + 'talenti fuori tabella/grado/' + k);
    }
    const divinita = c.deityId && getDeityById(c.deityId);
    if (sub.rankOverlay?.deityFavoredWeapon) {
        const armi = divinita ? divinita.favoredWeapons : [];
        prova('arma preferita', true, armi.length > 0);
        for (const arma of armi) prova('grado/' + arma.id, overlay(sub.rankOverlay.deityFavoredWeapon, lv),
            avengerFavoredWeaponRank(c, { name: arma.id, category: '', traits: [] }));
    }
    const { mod, chiave } = modificatori(azioni, lv, atteso.comune, r);
    const formule = atteso.comune.formulas;
    const prof = (g: number) => bonusCompetenza(atteso.comune, lv, g);
    const derivato = (k: keyof typeof formule, a: AbilityName, g: number, letto: number | undefined, voce: string = k, extra = 0) => {
        const formula = formule[k].formula;
        const dc = ['classDC', 'spellDC', 'armorClass'].includes(k);
        const base = dc ? Number(formula.match(/\b\d+\b/)?.[0]) : 0;
        const bonus = prof(g);
        if (mod[a] === undefined || bonus === undefined || !Number.isFinite(base) || !formula.includes('+')) {
            r.manca(prefisso + 'formula/' + voce);
        } else prova(voce, base + mod[a] + bonus + extra, letto);
    };
    for (const k of CARATTERISTICHE) {
        if (mod[k] !== undefined) prova('mod/' + k, mod[k], l.mods[k]);
        prova('stampa/' + k, l.mods[k], p.abilities.find(a => a.key === k)?.modifier);
    }
    const stirpe = getAncestryById(c.ancestryId);
    if (stirpe && mod.con !== undefined && /con/i.test(formule.maxHP.formula)) {
        prova('PF', totale(stirpe.hitPoints + stato.classHP + lv * mod.con, delta, 'maxHP'), l.hp);
    } else r.manca(prefisso + 'formula/maxHP');
    prova('stampa/PF', l.hp, p.hitPoints.max);
    derivato('armorClass', 'dex', letti.unarmored, l.ac);
    prova('stampa/CA', l.ac, p.ac.total);
    derivato('classDC', chiave, letti.classDC, l.classDC);
    prova('stampa/CD', l.classDC, p.classDCs[0]?.value);
    const upgrades = getSaveDegreeAdjustments(c);
    for (const k of ['fortitude', 'reflex', 'will', 'perception'] as const) {
        derivato(k, k === 'fortitude' ? 'con' : k === 'reflex' ? 'dex' : 'wis', letti[k], l[k]);
        const stampa = k === 'perception' ? p.perception : p.saves.find(s => s.key === k);
        prova('stampa/' + k, l[k], stampa?.total);
        if (prof(letti[k]) !== undefined) prova('competenza/' + k, prof(letti[k]), stampa?.proficiency);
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
    const fisse = [...(sub.trainedSkills?.replaceBase ? [] : t.base.trainedSkills.fixed), ...sub.trainedSkills?.fixed ?? []];
    if (sub.trainedSkills?.chooseOne) {
        const scelta = azioni.find(a => a.a === 'scelta' && a.scelta.fonte === sub.name && a.scelta.valore
            && sub.trainedSkills?.chooseOne?.includes(a.scelta.valore as typeof ABILITA[number]));
        if (scelta?.a === 'scelta' && scelta.scelta.valore) fisse.push(scelta.scelta.valore);
        else r.manca(prefisso + 'addestramento/scelta');
    }
    if (sub.trainedSkills?.deityDivineSkill && divinita) {
        prova('addestramento/divinità', true, divinita.skills.some(x => grado(p.skills.find(s => s.key === x.id)?.rank) > 0));
    }
    for (const nome of fisse.filter(x => x.endsWith('-lore'))) {
        prova('addestramento/' + nome, true, grado(p.skills.find(s => slug(s.name) === nome)?.rank) > 0);
    }
    for (const k of ABILITA) {
        const s = p.skills.find(x => x.key === k);
        const g = grado(s?.rank);
        prova('stampa/' + k, l.skills[k], s?.total);
        prova('limite/' + k, true, g >= 0 && g <= stato.maxSkillRank);
        if (fisse.includes(k)) prova('addestramento/' + k, true, g >= 1);
        derivato('skill', skills.find(x => x.id === k)!.ability, g, l.skills[k], 'abilità/' + k, (s?.item ?? 0) + (s?.armor ?? 0));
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
    for (const g of ['expert', 'master', 'legendary'] as const) {
        prova('specializzazione/' + g, stato.weaponSpecialization?.[g] ?? 0, getWeaponSpecializationDamage(c, grado(g) * 2));
    }
    const colpi = getStrikeRows(c, { language: 'en' });
    prova('colpi/presenti', true, colpi.length > 0);
    prova('stampa/colpi', colpi.length, p.strikes.melee.length + p.strikes.ranged.length);
    for (const colpo of colpi) {
        const stampato = p.strikes[colpo.kind].find(x => x.key === colpo.key);
        prova('stampa/attacco/' + colpo.key, colpo.attackWithMAP, stampato?.attackWithMAP);
        prova('stampa/danno/' + colpo.key, colpo.damage, stampato?.damage);
        const distanza = colpo.kind === 'ranged';
        const a = distanza || (colpo.traits.includes('Finesse') && (mod.dex ?? 0) > (mod.str ?? 0)) ? 'dex' : 'str';
        // Il copione non equipaggia oggetti. Le righe di serie sono gli attacchi senz'armi.
        derivato(distanza ? 'rangedAttack' : 'meleeAttack', a, letti.unarmed, colpo.attackBonus, 'attacco/' + colpo.key);
        const danno = (distanza ? formule.rangedDamage : formule.meleeDamage).formula;
        const spec = stato.weaponSpecialization?.[gradi[letti.unarmed] as keyof NonNullable<Stato['weaponSpecialization']>] ?? 0;
        const destrezza = colpo.traits.includes('Finesse') && sub.effects?.some(s => /dex.*damage|damage.*dex/i.test(s));
        const forza = !distanza && /str/i.test(danno) ? mod[destrezza ? 'dex' : 'str'] : 0;
        const fisso = /^(?:\d+d\d+)([+-]\d+)?/.exec(colpo.damage.replace(/\s/g, ''));
        if (forza !== undefined && fisso) prova('danno/' + colpo.key, forza + spec, Number(fisso[1] ?? 0));
        else r.manca(prefisso + 'danno/' + colpo.key);
    }
    const magia = getSpellPrintData(c);
    const pagina = buildPrintPage4(c, 'en');
    prova('stampa/magia', magia.hasContent, pagina !== null);
    const righe = pagina?.columns.columns.flat() ?? [];
    for (const e of magia.entries) {
        const stampata = righe.find(x => x.kind === 'entry' && x.entryKind === e.kind && x.archetype === e.archetype);
        const dedica = t.choiceLists.eldritchDedications?.find(d => d.slug === e.id || d.slug === e.id + '-dedication');
        if (dedica) prova('magia/chiave/' + e.id, true, dedica.ability.includes(e.keyAbility));
        derivato('spellAttack', e.keyAbility, grado(e.proficiency), e.stats.spellAttack, 'magia/attacco/' + e.id);
        derivato('spellDC', e.keyAbility, grado(e.proficiency), e.stats.spellDC, 'magia/CD/' + e.id);
        prova('stampa/attacco/' + e.id, e.stats.spellAttack, stampata?.kind === 'entry' ? stampata.attack : undefined);
        prova('stampa/CD/' + e.id, e.stats.spellDC, stampata?.kind === 'entry' ? stampata.dc : undefined);
    }
    if (getSpellSources(c).length && l.spell) {
        const a = t.base.spellcasting?.ability ?? l.spell.ability;
        derivato('spellAttack', a, letti.spellAttack, l.spell.attack);
        derivato('spellDC', a, letti.spellDC, l.spell.dc);
    }
    if (stato.focusPoints !== undefined) {
        // La dotazione della musa al primo livello comprende già il talento che concede.
        const focus = Math.max(sub.focusPointsAtFirstLevel ?? 0, totale(stato.focusPoints, delta, 'focusPoints'));
        prova('focus', focus, l.focus);
        prova('stampa/focus', focus, magia.focus.pool?.max);
        const intestazione = righe.find(x => x.kind === 'heading' && x.id === 'focus');
        prova('pagina4/focus', focus, intestazione?.kind === 'heading' ? intestazione.points?.max : undefined);
        for (const s of t.base.focus?.classSpells ?? []) {
            const lista = s.kind === 'composition cantrip' ? magia.focus.cantrips : magia.focus.spells;
            prova('focus/' + s.slug, s.level <= lv, lista.some(x => x.id === s.id || slug(x.name) === s.slug));
        }
    }
    if (stato.slots) {
        const e = magia.entries.find(x => x.kind === 'class');
        prova('rango/auto', stato.cantripRank, getAutoHeightenRank(lv));
        if (/2|half/i.test(formule.halfLevelRank.formula)) prova('formula/rango', Math.ceil(lv / 2), getAutoHeightenRank(lv));
        else r.manca(prefisso + 'formula/halfLevelRank');
        const limite = totale(stato.cantrips!, delta, 'cantrips');
        prova('trucchetti', limite, e?.cantrips.limit);
        prova('trucchetti/scelti', limite, e?.cantrips.spells.length);
        const firme = getSignatureSpellState(c);
        if (firme.all) r.manca(prefisso + 'firme/intero repertorio');
        else prova('firme', stato.signatureSpells, firme.active.length);
        stato.slots.forEach((base, i) => {
            const rango = i + 1;
            const blocco = e?.ranks.find(b => b.rank === rango);
            const slot = totale(base, delta, 'spellSlots', rango);
            const musa = sub.grants.filter(g => g.type === 'repertoireSpell' && g.rank === rango && g.level <= lv).length;
            const repertorio = totale(stato.repertoireBeforeMuse![i] + musa, delta, 'repertoire', rango);
            prova('slot/' + rango, slot, l.spellSlots?.slots[rango] ?? 0);
            prova('stampa/slot/' + rango, slot, blocco?.slotsMax ?? 0);
            const linea = righe.find(x => x.kind === 'rank' && x.rank === rango);
            prova('pagina4/slot/' + rango, slot, linea?.kind === 'rank' ? linea.boxes?.max ?? 0 : 0);
            prova('repertorio/' + rango, repertorio, blocco?.knownLimit ?? 0);
            prova('repertorio/scelti/' + rango, repertorio, blocco?.knownCount ?? 0);
        });
    }
}

/** Le fonti variabili vengono risolte dalla scelta della copia, mai dal grado finale. */
function addestramenti(c: Character, copia: CharacterFeat, v: VoceTalento) {
    const risposte = Object.entries(copia.choiceMap ?? {});
    const scelte = risposte.filter(([k]) => /(^|_)(skill|skillOne|skillTwo|grantPick_\d+)$/.test(k)).map(([, x]) => x);
    const sostituzioni = [...new Set(risposte.filter(([k]) => /(^|_)(conditionalSkill_|grantPick_)/.test(k)).map(([, x]) => slug(x)))];
    function nomi(k: string): string[] {
        switch (k) {
            case 'choice': return scelte;
            case 'deity': return c.deityId ? getDeityById(c.deityId)?.skills.map(s => s.id) ?? [] : [];
            case 'order': return [getDedicationDruidOrder(c)?.orderSkill ?? ''];
            case 'mystery': return getMysterySkills(getDedicationMystery(copia));
            case 'bloodline': return getDedicationBloodlineSkills(c);
            case 'patron': return [getWitchDedicationPatronSkill(c) ?? ''];
            case 'eidolon': return getDedicationEidolonSkills(c);
            case 'apparition': return getDedicationApparition(c, true)?.loreSkills ?? [];
            default: return [k.replace(/^lore:(.+)$/, '$1-lore')];
        }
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
        if (!mancanti.has(k) && !mancanti.has(k.split(':')[0])) r.verifica(voce + '/' + k, previsto[k] ?? 0, con[k] ?? 0);
    }
}

export function confrontaTalenti(c: Character, azioni: Copione, t: TabellaClasse, atteso: Atteso, r: Risultato) {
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
        const imposta = isClassArchetypeDedicationGrant(f.grantedBy);
        const tolto = racket ? chooseEldritchArchetype(c, '')
            : dallaSpecializzazione || imposta ? applyClassSpecializationSelection(c, '')
                : f.grantedBy ? withoutFeatEntries(c, [f])
                    : removeFeat(c, { entryIndex, selectionLevel: f.level, selectionSlotIndex: 0, selectionType: null }, f.featId);
        const senza = tolto && prepareCharacterUpdate(tolto);
        const conta = (pg: Character) => pg.feats.filter(x => voceDi(x, atteso) === v).length;
        r.verifica(id + '/copie', conta(c) - 1, senza ? conta(senza) : null);
        if (!senza || conta(senza) !== conta(c) - 1) continue;
        r.talenti.push(v.slug);
        // La Dedizione imposta dal racket si rigenera a ogni ricalcolo. La UI
        // la toglie cambiando racket. Per isolare il solo delta, sulla stessa
        // scheda senza il racket reinseriamo la copia con le scelte originali.
        const isolata = imposta ? prepareCharacterUpdate({
            ...senza, feats: [...senza.feats, { ...f, grantedBy: undefined }],
        }) : undefined;
        if (isolata) r.verifica(id + '/reinserita', conta(c), conta(isolata));
        const prima = misura(senza);
        const { previsto, mancanti } = applicaDelta(id, prima, deltaDi(v), r);
        if (racket) effettoChiave(c, senza, azioni, t, atteso.comune, previsto, r);
        if (dallaSpecializzazione) {
            const sub = t.subclasses.find(s => s.grants.some(g => g.id === v.id));
            for (const g of sub?.grants ?? []) {
                if (g.type === 'repertoireSpell' && g.rank) {
                    const k = 'repertoire:' + g.rank;
                    previsto[k] = (previsto[k] ?? 0) + 1;
                }
            }
        }
        const { concessi, sostituzioni } = addestramenti(c, f, v);
        for (const a of concessi) {
            let nome = a.nome;
            if (prima['training:' + nome] && a.alreadyTrained === 'another skill of your choice') {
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
        if (racket || v.delta.some(d => d.stat.startsWith('proficiency:spell'))) {
            const a = c.spellcasting?.keyAbility;
            const mod = modificatori(azioni, c.level, atteso.comune, r).mod;
            for (const k of ['spellAttack', 'spellDC'] as const) {
                const bonus = bonusCompetenza(atteso.comune, c.level, previsto['proficiency:' + k]);
                const base = k === 'spellDC' ? Number(atteso.comune.formulas.spellDC.formula.match(/\b\d+\b/)?.[0]) : 0;
                if (a && bonus !== undefined && mod[a] !== undefined) previsto[k] = base + mod[a] + bonus;
            }
        }
        verificaDelta(id, previsto, isolata ? misura(isolata) : con, mancanti, r);
    }
}
