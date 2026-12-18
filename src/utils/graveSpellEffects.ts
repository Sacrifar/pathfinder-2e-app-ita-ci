/**
 * Effetti numerici delle grave spell del Necromancer (Impossible Magic), calcolati per il personaggio.
 *
 * I grave spell sono focus spell e salgono da soli a meta' livello arrotondato per eccesso. Qui si calcolano
 * dadi, CD, PF, bonus, aree e numeri delle varianti di thrall al rango corrente (`getGraveSpellRank`), partendo
 * dal rango base dell'incantesimo (Foundry `system.level`) e dalla sua sezione "Heightened". Letti dal testo
 * completo degli incantesimi in src/data/pf2e/spells.
 *
 * Funzioni pure. I bonus che il personaggio puo' attivare su se stesso (Muscle Barrier, Bind Heroic Spirit,
 * Bony Barrage) sono regole di supplemento della class feature Grave Spells con un toggle `self:effect:<slug>`
 * (vedi `graveSpellSupplementRules`, usato da classFeatureChoices).
 */

import type { Character } from '../types/character';
import { CREATE_THRALL_ID, NECROTIC_BOMB_ID, THRALL_CHARGE_ID } from '../data/necromancerData';
import { getGraveSpellRank, getGraveSpells, getThrallsPerCreateThrall } from './necromancerThralls';
import { getThrallStats, type ThrallKind, type ThrallStats } from './necromancerThrallModel';
import { getInnateSpellStats } from './innateSpellStats';
import { formatDistance } from './formatDistance';
import { calculateSpellAttackModifier, calculateSpellDCValue } from './spellRollModifiers';

export type GraveSave = 'fortitude' | 'reflex' | 'will';
export type GraveAreaType = 'emanation' | 'burst' | 'cone' | 'line';

export interface GraveDice {
    count: number;
    die: number;
    /** Danni medi (count * (die + 1) / 2) */
    average: number;
    /** "3d12" */
    text: string;
}

export interface GraveBilingual { en: string; it: string }

export interface GraveSelfEffect {
    /** Toggle situazionale (roll option) che applica il bonus */
    toggle: string;
    /** Selettori Foundry delle regole FlatModifier (attack, all-saves, ac, athletics...) */
    selectors: string[];
    value: number;
    type: 'status';
}

export interface GraveSpellEffect {
    spellId: string;
    /** Rango effettivo (meta' livello arrotondato in alto) */
    rank: number;
    baseRank: number;
    rangeFeet?: number;
    area?: { type: GraveAreaType; feet: number };
    save?: { stat: GraveSave; basic: boolean; dc: number };
    /** Danni diretti */
    damage?: GraveDice & { type: string };
    /** Danni persistenti per grado di successo (Blood Infusion / Blossoming Gore) */
    persistent?: { type: 'bleed'; success?: GraveDice | number; failure?: GraveDice | number; criticalFailure?: GraveDice | number };
    /** Danni ripetuti: ogni round (Zombie Horde) o a fine turno nemico (Bloody Tendrils) */
    recurring?: GraveDice & { type: string; basic: boolean };
    healing?: GraveDice & { fastHealing: number };
    temporaryHitPoints?: number;
    /** Bonus applicabili a se stessi / agli alleati (con toggle) */
    selfEffects: GraveSelfEffect[];
    /** Thrall distrutti dal lancio (minimo) */
    thrallsDestroyed: number;
    /** Thrall creati dal lancio, con la variante */
    thrallsCreated?: { count: number; kind: ThrallKind; stats: ThrallStats };
    /** Numeri vari del testo che non rientrano nei campi sopra */
    notes: GraveBilingual[];
    /** Durata in testo breve */
    duration?: GraveBilingual;
}

const dice = (count: number, die: number): GraveDice => ({
    count, die, average: (count * (die + 1)) / 2, text: `${count}d${die}`,
});

/** Rango base (Foundry system.level) di ogni grave spell che sale con il rango. */
const BASE_RANK: Record<string, number> = {
    cg1l2AxBenLU6JFE: 1, // Necrotic Bomb
    aIPa7Yp4vGeKIKNG: 1, // Deathly Scream
    lbQCmM0e89Y4ou7F: 1, // Muscle Barrier
    oRKmyZPwGafCaFT2: 1, // Song of the Soul
    tFWa3ouvMC5Zz3P0: 1, // Blood Infusion
    '4JXxqBXigKECcpTm': 1, // Bone Spear
    yfaTZv8nCsS4GtrA: 2, // Bony Barrage
    NjSzfuDu5i4rUR3a: 3, // Bind Heroic Spirit
    qy5NVKy2A3LwNleW: 3, // Bloody Tendrils
    ziujByCygD3MO2CK: 3, // Zombie Horde
    '2isMyTRtpZy0Xinj': 4, // Conglomerate of Limbs
    '77Zvk75oywQ7MBVV': 5, // Blossoming Gore
    yXZMG66ROw3TjRRo: 6, // Bridge of Graves
    ecXhGEAX3PYd6FqK: 7, // Recurring Nightmare
    '7wxPCEuw7XHhnfgf': 7, // Skeletal Lancers
};

/** Toggle (roll option) dei bonus che il personaggio puo' attivare, per incantesimo. */
export const GRAVE_SPELL_TOGGLES = {
    muscleBarrier: 'self:effect:muscle-barrier',
    bindHeroicSpirit: 'self:effect:bind-heroic-spirit',
    bonyBarrage: 'self:effect:bony-barrage',
} as const;

const BONY_BARRAGE_ID = 'yfaTZv8nCsS4GtrA';
const MUSCLE_BARRIER_ID = 'lbQCmM0e89Y4ou7F';
const BIND_HEROIC_SPIRIT_ID = 'NjSzfuDu5i4rUR3a';

/**
 * CD dell'incantesimo e modificatore di attacco: occulto, Intelligenza (Necromancer), rango di competenza della classe,
 * con condizioni e buff del personaggio (stesse regole di CD/attacco degli altri incantesimi: bonus e penalità dello
 * stesso tipo non si sommano). I non morti (thrall) sono creature a parte e usano il valore base, senza le condizioni.
 */
export function getNecromancerSpellStats(character: Character) {
    const { spellDC, spellAttack, proficiency } = getInnateSpellStats(character, 'occult', 'int');
    return {
        spellDC: calculateSpellDCValue(character, 'int', spellDC),
        spellAttack: calculateSpellAttackModifier(character, 'int', spellAttack),
        proficiency,
    };
}

/** Modificatore con il segno ("+5", "-1", "+0"): un valore negativo non diventa "+-1". */
export function formatSignedModifier(value: number): string {
    return value >= 0 ? `+${value}` : `${value}`;
}

/** Passi di "Heightened (+N)" fra il rango base e quello corrente. */
const steps = (rank: number, base: number, every = 1): number => Math.max(0, Math.floor((rank - base) / every));

/**
 * Effetto numerico di un grave spell per il personaggio, o undefined se non e' uno di quelli gestiti.
 * Il rango e' quello automatico dei focus spell (meta' livello, arrotondato in alto) salvo `rankOverride`.
 */
export function getGraveSpellEffect(character: Character, spellId: string, rankOverride?: number): GraveSpellEffect | undefined {
    const level = character.level || 1;
    const rank = Math.max(1, rankOverride ?? getGraveSpellRank(level));
    const { spellDC } = getNecromancerSpellStats(character);
    const baseRank = BASE_RANK[spellId] ?? 1;
    const n = steps(rank, baseRank);
    const base = { spellId, rank, baseRank, selfEffects: [] as GraveSelfEffect[], thrallsDestroyed: 1, notes: [] as GraveBilingual[] };
    const saveOf = (stat: GraveSave, basic: boolean) => ({ stat, basic, dc: spellDC });
    const thrallsOf = (kind: ThrallKind, count: number) => ({ count, kind, stats: getThrallStats(character, kind) });

    switch (spellId) {
        case NECROTIC_BOMB_ID:
            return { ...base, rangeFeet: 30, area: { type: 'emanation', feet: 10 }, save: saveOf('fortitude', true), damage: { ...dice(rank, 12), type: 'void' } };

        case 'aIPa7Yp4vGeKIKNG': // Deathly Scream
            return {
                ...base, rangeFeet: 30, area: { type: 'emanation', feet: 5 }, save: saveOf('will', false), damage: { ...dice(rank, 4), type: 'mental' },
                notes: [{ en: 'Failure: Frightened 1 (critical failure: double damage and Frightened 2).', it: 'Fallimento: Spaventato 1 (fallimento critico: danni doppi e Spaventato 2).' }],
            };

        case '4JXxqBXigKECcpTm': // Bone Spear
            return { ...base, rangeFeet: 30, area: { type: 'line', feet: 15 }, save: saveOf('reflex', true), damage: { ...dice(2 * rank, 6), type: 'piercing' } };

        case BONY_BARRAGE_ID:
            return {
                ...base, rangeFeet: 30, area: { type: 'cone', feet: 30 }, save: saveOf('reflex', true), damage: { ...dice(rank, 10), type: 'piercing' },
                thrallsDestroyed: 1,
                selfEffects: [{ toggle: GRAVE_SPELL_TOGGLES.bonyBarrage, selectors: ['ac'], value: 1, type: 'status' }],
                notes: [{ en: 'Destroying a second thrall in the cone: you and allies in it take no damage and gain +1 status to AC until your next turn.', it: 'Distruggendo un secondo schiavo nel cono: tu e gli alleati nell\'area non subite danni e ottieni +1 di stato alla CA fino al tuo prossimo turno.' }],
            };

        case 'ziujByCygD3MO2CK': // Zombie Horde
            return {
                ...base, rangeFeet: 30, area: { type: 'burst', feet: 10 }, save: saveOf('fortitude', true),
                recurring: { ...dice(rank, 4), type: 'bludgeoning', basic: true },
                notes: [{ en: 'Each thrall in the horde at the start of your turn is destroyed and widens the burst by 5 feet (maximum 30 ft).', it: 'Ogni schiavo nell\'orda all\'inizio del tuo turno viene distrutto e allarga l\'area di 1,5 m (massimo 9 m).' }],
                duration: { en: '1 minute', it: '1 minuto' },
            };

        case 'qy5NVKy2A3LwNleW': { // Bloody Tendrils
            const count = 3 + steps(rank, 3, 3);
            return {
                ...base, rangeFeet: 30, thrallsDestroyed: 0, save: saveOf('reflex', true),
                recurring: { ...dice(1 + steps(rank, 3, 3), 12), type: 'bludgeoning', basic: true },
                thrallsCreated: thrallsOf('bloody-tendril', count), duration: { en: '1 minute', it: '1 minuto' },
            };
        }

        case '77Zvk75oywQ7MBVV': // Blossoming Gore
            return {
                ...base, rangeFeet: 60, area: { type: 'burst', feet: 20 }, save: saveOf('fortitude', false),
                persistent: { type: 'bleed', success: 10 + 2 * n },
                notes: [{ en: 'Bleeding creature ending its turn in the area: Fortitude. Success Drained 1; failure Drained 1 and 1 thrall; critical failure Drained 2 and 2 thralls.', it: 'Creatura che sanguina e finisce il turno nell\'area: Tempra. Successo Prosciugato 1; fallimento Prosciugato 1 e 1 schiavo; fallimento critico Prosciugato 2 e 2 schiavi.' }],
                duration: { en: '1 minute', it: '1 minuto' },
            };

        case 'tFWa3ouvMC5Zz3P0': // Blood Infusion
            return {
                ...base, rangeFeet: 30, save: saveOf('fortitude', false),
                persistent: { type: 'bleed', success: rank, failure: dice(rank, 6), criticalFailure: dice(2 * rank, 6) },
                duration: { en: '1 minute', it: '1 minuto' },
            };

        case 'oRKmyZPwGafCaFT2': // Song of the Soul
            return {
                ...base, rangeFeet: 30, healing: { ...dice(rank, 8), fastHealing: rank },
                notes: [{ en: 'Vitality trait on a living creature, void on an undead one. Fast healing lasts while the target stays within 15 ft of the thrall.', it: 'Tratto vitalità su una creatura vivente, vuoto su un non morto. La guarigione rapida dura finché il bersaglio resta entro 4,5 m dallo schiavo.' }],
                duration: { en: '1 minute', it: '1 minuto' },
            };

        case MUSCLE_BARRIER_ID:
            return {
                ...base, rangeFeet: 30, temporaryHitPoints: 10 * rank,
                selfEffects: [{ toggle: GRAVE_SPELL_TOGGLES.muscleBarrier, selectors: ['athletics'], value: 1, type: 'status' }],
                notes: [{ en: 'The spell ends when the temporary Hit Points are gone.', it: 'L\'incantesimo termina quando i Punti Ferita temporanei sono esauriti.' }],
                duration: { en: '1 minute', it: '1 minuto' },
            };

        case BIND_HEROIC_SPIRIT_ID:
            return {
                ...base, rangeFeet: 30,
                selfEffects: [{ toggle: GRAVE_SPELL_TOGGLES.bindHeroicSpirit, selectors: ['attack', 'all-saves'], value: rank >= 6 ? 2 : 1, type: 'status' }],
                notes: [{ en: 'On a critical hit with a Strike you can create a thrall adjacent to the target.', it: 'Con un colpo critico di un Colpo puoi creare uno schiavo adiacente al bersaglio.' }],
                duration: { en: '1 minute', it: '1 minuto' },
            };

        case '2isMyTRtpZy0Xinj': // Conglomerate of Limbs
            return {
                ...base, rangeFeet: 30, thrallsDestroyed: 0, thrallsCreated: thrallsOf('conglomerate-of-limbs', 1),
                notes: [{ en: `Two Strikes per Thrall Charge; a creature hit saves Fortitude (DC ${spellDC}) or is Grabbed (Restrained on a critical failure). Escape DC ${spellDC}.`, it: `Due Colpi per Carica dello Schiavo; chi viene colpito fa un tiro salvezza su Tempra (CD ${spellDC}) o è Afferrato (Trattenuto con fallimento critico). CD per Liberarsi ${spellDC}.` }],
                duration: { en: '1 minute', it: '1 minuto' },
            };

        case 'yXZMG66ROw3TjRRo': // Bridge of Graves
            return {
                ...base, rangeFeet: 30, thrallsDestroyed: 0,
                notes: [{ en: `Bridge 10 ft wide (up to +${5 * n} ft), ${120 + 20 * n} ft long, AC 10, Hardness 30, ${40 + 20 * n} HP.`, it: `Ponte largo ${formatDistance(10, 'it')} (fino a +${formatDistance(5 * n, 'it')}), lungo ${formatDistance(120 + 20 * n, 'it')}, CA 10, Durezza 30, ${40 + 20 * n} PF.` }],
                duration: { en: '10 minutes', it: '10 minuti' },
            };

        case 'ecXhGEAX3PYd6FqK': // Recurring Nightmare
            return {
                ...base, rangeFeet: 60, thrallsDestroyed: 0, save: saveOf('will', false), thrallsCreated: thrallsOf('recurring-nightmare', 1),
                notes: [{ en: 'A creature in its space must succeed at a Will save or be Frightened 1 (2 on a critical failure). Sustain to resummon once per round.', it: 'Una creatura nel suo spazio deve superare un tiro salvezza su Volontà o è Spaventata 1 (2 con fallimento critico). Sostieni per rievocarlo una volta per round.' }],
                duration: { en: '1 minute', it: '1 minuto' },
            };

        case '7wxPCEuw7XHhnfgf': // Skeletal Lancers
            return {
                ...base, rangeFeet: 60, thrallsDestroyed: 0, thrallsCreated: thrallsOf('skeletal-lancer', 5),
                notes: [{ en: 'An enemy that Strikes within 10 ft of a lancer takes 5 piercing damage (once per Strike).', it: 'Un nemico che effettua un Colpo entro 3 m da un lanciere subisce 5 danni perforanti (una volta per Colpo).' }],
                duration: { en: '1 minute', it: '1 minuto' },
            };

        case 'iCzdCea2tm1oVpRf': // Living Graveyard
            return {
                ...base, rangeFeet: 120, thrallsDestroyed: 0, area: { type: 'emanation', feet: 10 }, save: saveOf('fortitude', false),
                thrallsCreated: thrallsOf('living-graveyard', 1),
                notes: [{ en: 'Creatures in the emanation fall Prone on a failed save; five base thralls appear adjacent, and five more each time it Strides.', it: 'Le creature nell\'emanazione cadono Prone se falliscono; cinque schiavi base compaiono adiacenti e altri cinque a ogni Passo.' }],
                duration: { en: '1 minute', it: '1 minuto' },
            };

        case '34d5j4TJFMwz4b8f': // Perfected Thrall
            return {
                ...base, rangeFeet: 60, thrallsDestroyed: 0, thrallsCreated: thrallsOf('perfected', 1),
                notes: [{ en: 'Abilities that would destroy it cost 20 HP instead. On a critical hit create up to 4 thralls adjacent to it or its target.', it: 'Le capacità che lo distruggerebbero gli tolgono invece 20 PF. Con un colpo critico crei fino a 4 schiavi adiacenti a lui o al bersaglio.' }],
                duration: { en: '1 minute', it: '1 minuto' },
            };

        case 'Q6cvsLytYffpeN3g': // Dread Mosquito Storm
            return {
                ...base, rangeFeet: 120, thrallsDestroyed: 0, area: { type: 'burst', feet: 60 }, save: saveOf('fortitude', false),
                notes: [{ en: '1 void damage on entering or starting a turn in the area. Necrotic blood: stage 1 3d10 void, Sickened 1; stage 2 4d10, Sickened 2; stage 3 5d10, Sickened 3 (weakness to bleed 5/10/20).', it: '1 danno da vuoto a chi entra o inizia il turno nell\'area. Sangue necrotico: stadio 1 3d10 vuoto, Nauseato 1; stadio 2 4d10, Nauseato 2; stadio 3 5d10, Nauseato 3 (debolezza al sanguinamento 5/10/20).' }],
                duration: { en: '1 minute', it: '1 minuto' },
            };

        case 'L13n9NKvfGLApse1': // Calcification
            return {
                ...base, rangeFeet: 30, save: saveOf('fortitude', false),
                notes: [{ en: 'Success: Slowed 1 and weakness 5 to bludgeoning for 1 round. Failure: Slowed 1, weakness 10, ongoing Fortitude each turn (critical failure: Slowed 2).', it: 'Successo: Rallentato 1 e debolezza 5 al contundente per 1 round. Fallimento: Rallentato 1, debolezza 10, tiro salvezza su Tempra ripetuto a ogni turno (fallimento critico: Rallentato 2).' }],
            };

        case 'yZpWaJzm7kUjKvlQ': // Temporary Possession
            return {
                ...base, rangeFeet: 30, save: saveOf('will', false),
                notes: [{ en: 'Success: 1 action; failure: up to 2 actions; critical failure: up to 3. Afterwards the creature is Stunned 1.', it: 'Successo: 1 azione; fallimento: fino a 2 azioni; fallimento critico: fino a 3. Poi la creatura è Stordita 1.' }],
            };

        case 'jtvMJEkiads8a4zj': // Reanimate Foe
            return {
                ...base, rangeFeet: 30,
                notes: [{ en: 'Undead Lore check against the standard DC of the corpse\'s level. Success: 100 HP, loses 15 HP each turn; failure: half damage, loses 50 HP each turn.', it: 'Prova di Conoscenza (Non Morti) contro la CD standard del livello del cadavere. Successo: 100 PF, perde 15 PF a ogni turno; fallimento: metà danni, perde 50 PF a ogni turno.' }],
                duration: { en: '1 minute', it: '1 minuto' },
            };

        case 'IwwEHnmVbmZpXioJ': // Sanguine Transference
            return { ...base, rangeFeet: 60 };

        case '4kQMFyRKj5Gv13zl': // Dead Weight
            return {
                ...base, rangeFeet: 30, save: saveOf('fortitude', false),
                notes: [{ en: 'Success: Off-Guard. Failure: Slowed 1 and Off-Guard. Critical failure: Slowed 2 and Off-Guard.', it: 'Successo: Impreparato. Fallimento: Rallentato 1 e Impreparato. Fallimento critico: Rallentato 2 e Impreparato.' }],
            };

        case 'fgmxDC2PH2TEYGKG': // Life Tap
            return {
                ...base, rangeFeet: 30, save: saveOf('fortitude', false),
                notes: [{ en: 'Success: Drained 1 (failure 2, critical failure 3). You or an ally within 30 ft regain double the HP the creature lost (once per creature every 10 minutes).', it: 'Successo: Prosciugato 1 (fallimento 2, fallimento critico 3). Tu o un alleato entro 9 m recuperate il doppio dei PF persi dalla creatura (una volta per creatura ogni 10 minuti).' }],
            };

        case 'jtACJQc6n9ZaG9kA': // Flesh Tsunami
            return {
                ...base, rangeFeet: 30, area: { type: 'cone', feet: 60 }, save: saveOf('fortitude', false),
                notes: [{ en: 'Greater difficult terrain. A second thrall destroyed in the cone makes enemies Immobilized unless they succeed at the save.', it: 'Terreno difficile maggiore. Un secondo schiavo distrutto nel cono Immobilizza i nemici che falliscono la prova.' }],
            };

        case CREATE_THRALL_ID:
            return { ...base, thrallsDestroyed: 0, rangeFeet: 30, thrallsCreated: thrallsOf('standard', getThrallsPerCreateThrall(character)) };

        case THRALL_CHARGE_ID: {
            const stats = getThrallStats(character, 'standard');
            return {
                ...base, thrallsDestroyed: 0, rangeFeet: 30,
                notes: [{
                    en: `Strike +${stats.attackModifier}: ${stats.strikeDice}d6 + ${stats.chargeExtraDice}d6; destroying the thrall adds +${stats.chargeDestroyBonus} status damage.`,
                    it: `Colpo +${stats.attackModifier}: ${stats.strikeDice}d6 + ${stats.chargeExtraDice}d6; distruggendo lo schiavo si aggiunge +${stats.chargeDestroyBonus} di stato ai danni.`,
                }],
            };
        }
        default:
            return undefined;
    }
}

/** Effetti di tutti i grave spell che il personaggio conosce (talenti sopra il livello esclusi). */
export function getKnownGraveSpellEffects(character: Character): GraveSpellEffect[] {
    const { focus, cantrips } = getGraveSpells(character);
    return [...focus, ...cantrips]
        .map(id => getGraveSpellEffect(character, id))
        .filter((e): e is GraveSpellEffect => !!e);
}

/**
 * Regole FlatModifier di supplemento per la class feature Grave Spells: un bonus di stato per ogni grave spell
 * conosciuto che dia un bonus a se stessi, acceso dal toggle `self:effect:<slug>` (pannello situazionale).
 */
export function graveSpellSupplementRules(character: Character): Array<Record<string, unknown>> {
    const known = new Set(getGraveSpells(character).focus);
    const out: Array<Record<string, unknown>> = [];
    for (const id of known) {
        const effect = getGraveSpellEffect(character, id);
        for (const self of effect?.selfEffects ?? []) {
            out.push({
                key: 'FlatModifier', selector: self.selectors, slug: self.toggle.replace('self:effect:', ''),
                type: self.type, value: self.value, predicate: [self.toggle],
            });
        }
    }
    return out;
}
