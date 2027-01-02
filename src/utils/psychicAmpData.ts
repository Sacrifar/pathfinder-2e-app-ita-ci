/**
 * Psychic amp data (Remaster, Dark Archive). Verified against the class-feature JSON of the six conscious minds
 * (src/data/pf2e/class-features/the-*.json) and the amp feats. Texts are short summaries, not the book text.
 * `numeric` gives the amp's number at a given spell rank when the rule has an unambiguous one (the spell rank of a
 * psi cantrip is half the level rounded up).
 */

export interface AmpNumeric {
    /** Short label key ('damage', 'tempHp', 'saveBonus', ...) shown next to the value */
    kind: 'damage' | 'splash' | 'temp-hp' | 'status-save' | 'resistance' | 'hp-cost' | 'aura-damage' | 'persistent-damage';
    /** Value as dice/number text for the given spell rank, e.g. "5d4", "+2" */
    value: (rank: number) => string;
    labelEn: string;
    labelIt: string;
}

export interface StandardAmp {
    /** Spell slug (Foundry) */
    slug: string;
    /** 'unique' includes surface, deeper and deepest cantrips. */
    kind: 'standard' | 'unique';
    mindId: string;
    textEn: string;
    textIt: string;
    numeric?: AmpNumeric[];
}

const dice = (n: number, d: number) => `${n}d${d}`;
const half = (rank: number) => Math.floor((rank - 1) / 2);

export const STANDARD_AMPS: StandardAmp[] = [
    {
        slug: 'vector-screen', kind: 'unique', mindId: 'the-distant-grasp',
        textEn: 'Lasts 1 minute. When you Dismiss the screen, you can cast Telekinetic Projectile with trapped ammunition against one creature, measuring range from the screen.',
        textIt: 'Dura 1 minuto. Quando Interrompi lo schermo puoi lanciare Proiettile Telecinetico con le munizioni intrappolate contro una creatura, misurando la gittata dallo schermo.',
    },
    {
        slug: 'omnidirectional-scan', kind: 'unique', mindId: 'the-infinite-eye',
        textEn: 'Learn the highest and lowest saves. You and allies within 30 feet gain +1 circumstance to attacks and damage against the target. For the attack you Aid this becomes +2 on success or +3 on critical success (+4 if legendary in spell attacks).',
        textIt: 'Scopri il TS più alto e il più basso. Tu e gli alleati entro 9 m ottenete +1 di circostanza agli attacchi e ai danni contro il bersaglio. Per l’attacco che Aiuti il bonus diventa +2 con un successo o +3 con un successo critico (+4 se sei leggendario negli attacchi con incantesimo).',
    },
    {
        slug: 'foresee-the-path', kind: 'unique', mindId: 'the-infinite-eye',
        textEn: 'Failure counts as success. Critical failure has no effect. Each time you Sustain, you can extend the same benefit to one more ally.',
        textIt: 'Il fallimento vale come successo. Il fallimento critico non ha effetto. Ogni volta che Mantieni puoi estendere lo stesso beneficio a un altro alleato.',
    },
    {
        slug: 'entropic-wheel', kind: 'unique', mindId: 'the-oscillating-wave',
        textEn: 'Gain two motes when casting and whenever the wheel gains a mote, up to the spell’s rank. It can gain motes only once per turn.',
        textIt: 'Ottieni due particelle al lancio e ogni volta che la ruota ne guadagna una, fino al grado dell’incantesimo. La ruota può accumularne solo una volta per turno.',
    },
    {
        slug: 'redistribute-potential', kind: 'unique', mindId: 'the-oscillating-wave',
        textEn: 'Two adjacent 10-foot bursts can overlap. Choose one area per creature. Basic Fortitude save, conditions last 1 minute.',
        textIt: 'Due esplosioni adiacenti di 3 m possono sovrapporsi. Scegli una sola area per creatura. TS base su Tempra, le condizioni durano 1 minuto.',
        numeric: [{ kind: 'damage', labelEn: 'Cold or fire damage', labelIt: 'Danni da freddo o fuoco', value: r => dice(6 + 2 * (r - 5), 6) }],
    },
    {
        slug: 'shatter-mind', kind: 'unique', mindId: 'the-silent-whisper',
        textEn: '30- or 60-foot cone, basic Will save for enemies only. On failure, stupefied 1 (2 on critical failure) until the start of your next turn.',
        textIt: 'Cono di 9 o 18 m, TS base su Volontà solo per i nemici. Con un fallimento il nemico è Sbigottito 1 (2 con fallimento critico) fino all’inizio del tuo prossimo turno.',
        numeric: [{ kind: 'damage', labelEn: 'Mental damage', labelIt: 'Danni mentali', value: r => dice(r, 10) }],
    },
    {
        slug: 'contagious-idea', kind: 'unique', mindId: 'the-silent-whisper',
        textEn: 'You can spread the thought to a third target within 30 feet of the second. A pleasant thought grants double temporary HP for 1 minute.',
        textIt: 'Puoi trasmettere il pensiero a un terzo bersaglio entro 9 m dal secondo. Un pensiero piacevole concede il doppio dei PF temporanei per 1 minuto.',
        numeric: [{ kind: 'temp-hp', labelEn: 'Temporary HP', labelIt: 'PF temporanei', value: r => String(2 * r) }],
    },
    {
        slug: 'astral-rain', kind: 'unique', mindId: 'the-tangible-dream',
        textEn: '5-foot burst. Sustain for up to 1 minute. The first time you Sustain each round, you can move the burst up to 20 feet.',
        textIt: 'Esplosione di 1,5 m. Puoi Mantenere fino a 1 minuto. La prima volta che Mantieni in ciascun round puoi spostare l’esplosione fino a 6 m.',
    },
    {
        slug: 'hologram-cage', kind: 'unique', mindId: 'the-tangible-dream',
        textEn: 'Physical walls. Each 10-foot square section has AC 10, Hardness twice the rank and HP four times the rank. A wall crossing a creature at casting disrupts the spell.',
        textIt: 'Pareti fisiche. Ogni sezione di 3 m per 3 m ha CA 10, Durezza pari al doppio del grado e PF pari al quadruplo. Se una parete attraversa una creatura al lancio, l’incantesimo è interrotto.',
    },
    {
        slug: 'ghostly-shift', kind: 'unique', mindId: 'the-unbound-step',
        textEn: 'Once per round when Striding, Burrowing, Swimming or Flying, pass through one creature without a check. It makes a basic Fortitude save. You cannot end your turn in its space.',
        textIt: 'Una volta per round, quando Avanzi, Scavi, Nuoti o Voli, puoi attraversare una creatura senza prove. La creatura effettua un TS base su Tempra. Non puoi terminare il turno nel suo spazio.',
        numeric: [{ kind: 'damage', labelEn: 'Force damage', labelIt: 'Danni da forza', value: r => dice(2 + Math.floor((r - 3) / 2), 6) }],
    },
    {
        slug: 'tesseract-tunnel', kind: 'unique', mindId: 'the-unbound-step',
        textEn: 'Place the exit within your Speed without moving. You can teleport there immediately. The tunnel works both ways for 1 minute and can be Dismissed.',
        textIt: 'Senza muoverti, colloca l’uscita entro la tua Velocità. Puoi teletrasportarti subito lì. Il tunnel funziona in entrambi i sensi per 1 minuto e puoi Interromperlo.',
    },
    // The Distant Grasp
    {
        slug: 'telekinetic-hand', kind: 'standard', mindId: 'the-distant-grasp',
        textEn: 'Target a Medium or smaller creature and Shove it with a spell attack vs Fortitude DC; -10 ft circumstance penalty to its Speeds. From the following round, you can Shove again the first time you Sustain each round. At rank 4+ you can Disarm instead.',
        textIt: 'Bersaglia una creatura Media o più piccola e Spingila con un tiro per colpire con incantesimo contro la CD su Tempra; penalità di circostanza di -3 m alle sue Velocità. Dal round successivo puoi Spingere di nuovo la prima volta che Mantieni in ciascun round. Dal grado 4 puoi invece Disarmare.',
    },
    {
        slug: 'telekinetic-projectile', kind: 'standard', mindId: 'the-distant-grasp',
        textEn: 'On a success push the target 5 ft, on a critical success 10 ft and the damage is doubled. Damage increases by 2d6 per rank instead of 1d6.',
        textIt: 'Con un successo spingi il bersaglio di 1,5 m, con un successo critico di 3 m e il danno è doppio. Il danno aumenta di 2d6 per grado invece di 1d6.',
        numeric: [{ kind: 'damage', labelEn: 'Extra damage vs unamped', labelIt: 'Danno extra rispetto al non potenziato', value: r => dice(r - 1, 6) }],
    },
    {
        slug: 'telekinetic-rend', kind: 'unique', mindId: 'the-distant-grasp',
        textEn: 'The bursts deal 1d6 bludgeoning and 1d6 slashing instead of the usual damage; a critical failure also leaves the creature Stunned 1. Every +2 ranks both damage types grow by 1d6 and a third burst is added.',
        textIt: 'Le esplosioni infliggono 1d6 contundente e 1d6 tagliente invece del danno normale; un fallimento critico lascia anche la creatura Stordita 1. Ogni +2 gradi entrambi i tipi di danno crescono di 1d6 e si aggiunge una terza esplosione.',
        numeric: [{ kind: 'damage', labelEn: 'Damage per type', labelIt: 'Danno per tipo', value: r => dice(1 + half(r), 6) }],
    },
    // The Distant Grasp, deepest psi cantrip (level 10): Parallel Breakthrough carries the same amp rule (DamageDice `override` d10 on spell-damage for dancing-blade)
    {
        slug: 'dancing-blade', kind: 'unique', mindId: 'the-distant-grasp',
        textEn: 'The weapon\'s Strike dice change from d6s to d10s. When you Cast or Sustain the spell you can also choose Guard (instead of attacking, the weapon gives the creature it follows +2 circumstance to AC against melee attacks until the start of your next turn or until it changes target) or Push (attack: the weapon tries to Push its target, using your spell attack roll).',
        textIt: 'I dadi del Colpo dell\'arma passano da d6 a d10. Quando lanci o Mantieni l\'incantesimo puoi scegliere anche Guardia (invece di attaccare, l\'arma dà alla creatura che segue +2 di circostanza alla CA contro gli attacchi in mischia fino all\'inizio del tuo prossimo turno o finché cambia bersaglio) o Spingere (attacco: l\'arma tenta di Spingere il suo bersaglio, usando il tuo tiro per colpire con incantesimo).',
        numeric: [{ kind: 'damage', labelEn: 'Weapon damage (amped, d10)', labelIt: 'Danno dell\'arma (potenziato, d10)', value: r => dice(3 + Math.floor((r - 5) / 2), 10) }],
    },
    // The Infinite Eye
    {
        slug: 'detect-magic', kind: 'standard', mindId: 'the-infinite-eye',
        textEn: 'Enemies and hazards with magic you detect give you a status bonus to saves against magic from them for 3 rounds.',
        textIt: 'Verso nemici e pericoli con magia rilevata ottieni un bonus di status ai tiri salvezza contro la loro magia per 3 round.',
        numeric: [{ kind: 'status-save', labelEn: 'Status bonus to saves', labelIt: 'Bonus di status ai TS', value: r => (r >= 7 ? '+2' : '+1') }],
    },
    {
        slug: 'guidance', kind: 'standard', mindId: 'the-infinite-eye',
        textEn: 'No temporary immunity for the target; you can cast it as a reaction when an ally fails a check, and the bonus applies retroactively.',
        textIt: 'Il bersaglio non diventa temporaneamente immune; puoi lanciarlo come reazione quando un alleato fallisce una prova e il bonus si applica retroattivamente.',
        numeric: [{ kind: 'status-save', labelEn: 'Bonus of the spell', labelIt: 'Bonus dell\'incantesimo', value: r => (r >= 6 ? '+2' : '+1') }],
    },
    {
        slug: 'glimpse-weakness', kind: 'unique', mindId: 'the-infinite-eye',
        textEn: 'The additional precision damage is 1d4+1, growing by 1d4+1 every +2 ranks.',
        textIt: 'Il danno di precisione aggiuntivo è 1d4+1 e cresce di 1d4+1 ogni +2 gradi.',
        numeric: [{ kind: 'damage', labelEn: 'Precision damage', labelIt: 'Danno di precisione', value: r => `${1 + half(r)}d4+${1 + half(r)}` }],
    },
    // The Oscillating Wave
    {
        slug: 'frostbite', kind: 'standard', mindId: 'the-oscillating-wave',
        textEn: 'The orb deals 3d4 cold damage (+2d4 per rank); you gain temporary HP equal to half the damage taken for 1 minute. On a critical failure, weakness increases by 1 per rank above 1st.',
        textIt: 'L\'orbe infligge 3d4 danni da freddo (+2d4 per grado); ottieni PF temporanei pari a metà del danno subito dal bersaglio per 1 minuto. Con un fallimento critico la debolezza aumenta di 1 per grado oltre il primo.',
        numeric: [{ kind: 'damage', labelEn: 'Cold damage', labelIt: 'Danno da freddo', value: r => dice(3 + 2 * (r - 1), 4) }],
    },
    {
        slug: 'ignition', kind: 'standard', mindId: 'the-oscillating-wave',
        textEn: 'Initial damage 1d10 fire (1d12 melee) plus 1 fire splash, +1d10 (1d12) and +1 splash per rank; you are not hurt by the splash. Critical hit adds +1d4 persistent fire damage per rank above 1st.',
        textIt: 'Danno iniziale 1d10 fuoco (1d12 in mischia) più 1 danno da spargimento, +1d10 (1d12) e +1 da spargimento per grado; non subisci lo spargimento. Con un colpo critico aggiungi +1d4 danni persistenti da fuoco per grado oltre il primo.',
        numeric: [
            { kind: 'damage', labelEn: 'Fire damage (ranged)', labelIt: 'Danno da fuoco (a distanza)', value: r => dice(r, 10) },
            { kind: 'damage', labelEn: 'Fire damage (melee)', labelIt: 'Danno da fuoco (mischia)', value: r => dice(r, 12) },
            { kind: 'splash', labelEn: 'Splash', labelIt: 'Spargimento', value: r => String(r) },
        ],
    },
    {
        slug: 'thermal-stasis', kind: 'unique', mindId: 'the-oscillating-wave',
        textEn: 'The spell\'s duration becomes 1 minute.',
        textIt: 'La durata dell\'incantesimo diventa 1 minuto.',
    },
    // The Silent Whisper
    {
        slug: 'daze', kind: 'standard', mindId: 'the-silent-whisper',
        textEn: 'Damage becomes 1d10 (+2d10 every +2 ranks); on a failed Will save the target gains weakness to mental damage (1, 3 on a critical failure, +1 every +2 ranks) and -1 status to Will.',
        textIt: 'Il danno diventa 1d10 (+2d10 ogni +2 gradi); con un TS su Volontà fallito il bersaglio ottiene debolezza ai danni mentali (1, 3 con fallimento critico, +1 ogni +2 gradi) e -1 di status ai TS su Volontà.',
        numeric: [{ kind: 'damage', labelEn: 'Mental damage', labelIt: 'Danno mentale', value: r => dice(1 + 2 * half(r), 10) }],
    },
    {
        slug: 'message', kind: 'standard', mindId: 'the-silent-whisper',
        textEn: 'The target can immediately use its reaction to Step or Stride (at rank 4+ also Shove, Strike or Trip).',
        textIt: 'Il bersaglio può usare subito la reazione per Fare un Passo o Avanzare (dal grado 4 anche Spingere, Colpire o Sbilanciare).',
    },
    {
        slug: 'forbidden-thought', kind: 'unique', mindId: 'the-silent-whisper',
        textEn: 'If the target fails its save it is also Stunned 1.',
        textIt: 'Se il bersaglio fallisce il tiro salvezza è anche Stordito 1.',
    },
    // The Tangible Dream
    {
        slug: 'figment', kind: 'standard', mindId: 'the-tangible-dream',
        textEn: 'The illusion provides flanking in a chosen unoccupied square for one melee attack before your next turn.',
        textIt: 'L\'illusione fornisce fiancheggiamento in una casella libera scelta per un attacco in mischia prima del tuo prossimo turno.',
    },
    {
        slug: 'shield', kind: 'standard', mindId: 'the-tangible-dream',
        textEn: 'Three layered shields: sustained up to 1 minute; each Shield Block breaks a layer (break 2 layers: Hardness x1.5, all 3: x2); once the last layer breaks you cannot cast it for 10 minutes.',
        textIt: 'Tre scudi sovrapposti: mantenuto fino a 1 minuto; ogni Parare con lo Scudo rompe uno strato (2 strati: Durezza x1,5, 3 strati: x2); quando l\'ultimo strato si rompe non puoi lanciarlo per 10 minuti.',
        numeric: [{ kind: 'resistance', labelEn: 'Hardness (1 layer)', labelIt: 'Durezza (1 strato)', value: r => String(5 * (1 + Math.floor((r - 1) / 2))) }],
    },
    {
        slug: 'imaginary-weapon', kind: 'unique', mindId: 'the-tangible-dream',
        textEn: 'You can target two creatures (an attack against each, MAP applied after both rolls). Damage grows by 2d6 per rank instead of 1d6.',
        textIt: 'Puoi bersagliare due creature (un attacco contro ciascuna, la penalità agli attacchi multipli si applica dopo entrambi i tiri). Il danno cresce di 2d6 per grado invece di 1d6.',
        numeric: [{ kind: 'damage', labelEn: 'Extra damage vs unamped', labelIt: 'Danno extra rispetto al non potenziato', value: r => dice(r - 1, 6) }],
    },
    // The Unbound Step
    {
        slug: 'phase-bolt', kind: 'standard', mindId: 'the-unbound-step',
        textEn: 'The bolt becomes invisible and intangible: the target is off-guard to the attack and the bolt ignores Hardness/resistance to piercing equal to half the rank. Damage grows by 2d4 per rank instead of 1d4.',
        textIt: 'Il dardo diventa invisibile e incorporeo: il bersaglio è Impreparato contro l\'attacco e il dardo ignora Durezza/resistenza al perforante pari a metà del grado. Il danno cresce di 2d4 per grado invece di 1d4.',
        numeric: [{ kind: 'damage', labelEn: 'Extra damage vs unamped', labelIt: 'Danno extra rispetto al non potenziato', value: r => dice(r - 1, 4) }],
    },
    {
        slug: 'warp-step', kind: 'standard', mindId: 'the-unbound-step',
        textEn: 'You cast it as a single action. At rank 4+ you can instead teleport within line of sight up to double your Speed.',
        textIt: 'Lo lanci come azione singola. Dal grado 4 puoi invece teletrasportarti entro la linea di vista fino al doppio della tua Velocità.',
    },
    {
        slug: 'distortion-lens', kind: 'unique', mindId: 'the-unbound-step',
        textEn: 'Duration 1 minute (no repositioning); a Medium or smaller ally moves through the lens at no cost, and it is difficult terrain for enemies.',
        textIt: 'Durata 1 minuto (non puoi riposizionarla); un alleato Medio o più piccolo si muove nella lente senza costo ed è terreno difficile per i nemici.',
    },
];

/**
 * A DamageDice rule of Parallel Breakthrough (an amp of a psi cantrip written as a rule: `override` of the die or of the dice number, predicate `item:slug:<cantrip>`
 * and `item:tag:amped`): the numbers are the `numeric` of that cantrip's amp here, shown by the amp panel (getAmpNumerics). The audit asks here (lotto H3).
 */
export function ampDamageRuleRead(rule: { predicate?: unknown }): boolean {
    const slugs = (JSON.stringify(rule.predicate ?? '').match(/item:slug:([a-z-]+)/g) ?? []).map(s => s.slice('item:slug:'.length));
    return slugs.length > 0 && slugs.every(s => !!getStandardAmp(s)?.numeric?.some(n => n.kind === 'damage'));
}

export function getStandardAmp(slug: string): StandardAmp | undefined {
    return STANDARD_AMPS.find(a => a.slug === slug);
}

// ============================================
// Alternate amps (feats) and Strain Mind
// ============================================

export type AlternateAmpId =
    | 'mental-balm' | 'warp-space' | 'homing-beacon' | 'inertial-barrier'
    | 'remove-presence' | 'whispering-steps' | 'shatter-space' | 'target-of-psychic-ire';

export interface AlternateAmp {
    id: AlternateAmpId;
    /** Feat slug (the feat name in kebab-case) */
    featSlug: string;
    featName: string;
    textEn: string;
    textIt: string;
    /** Cantrip requirements checked from the spell data when possible */
    minActions?: number;
    needsRange?: boolean;
    /** Requirements that can't be verified from the spell data (target, attack/save), shown as a reminder */
    reminderEn?: string;
    reminderIt?: string;
    numeric?: AmpNumeric[];
}

export const ALTERNATE_AMPS: AlternateAmp[] = [
    {
        id: 'mental-balm', featSlug: 'mental-balm', featName: 'Mental Balm',
        textEn: 'You or one ally within 30 ft gains a +2 status bonus to Will saves against emotion for 1 minute; the cantrip can counteract a frightened effect or a stupefied effect of 1 hour or less.',
        textIt: 'Tu o un alleato entro 9 m ottieni un bonus di status +2 ai TS su Volontà contro le emozioni per 1 minuto; il trucchetto può contrastare un effetto Spaventato o un effetto Sbigottito di durata pari o inferiore a 1 ora.',
        reminderEn: 'Only for a psi cantrip that affects you or allies and no enemies.',
        reminderIt: 'Solo per un trucchetto psi che riguarda te o alleati e nessun nemico.',
        numeric: [{ kind: 'status-save', labelEn: 'Status bonus to Will vs emotion', labelIt: 'Bonus di status Volontà vs emozioni', value: () => '+2' }],
    },
    {
        id: 'warp-space', featSlug: 'warp-space', featName: 'Warp Space', needsRange: true,
        textEn: 'Choose a square within 30 ft; line of effect, line of sight and cover are determined from there, and the range counts from that square.',
        textIt: 'Scegli una casella entro 9 m; linea di effetto, linea di vista e copertura si determinano da lì e la gittata si misura da quella casella.',
    },
    {
        id: 'homing-beacon', featSlug: 'homing-beacon', featName: 'Homing Beacon',
        textEn: 'One creature hit (or failing its save) is revealed for 1 minute: invisible becomes concealed, concealed becomes unconcealed.',
        textIt: 'Una creatura colpita (o che fallisce il TS) viene rivelata per 1 minuto. Se fosse Invisibile, è invece Occultata. Se fosse Occultata, non lo è più.',
        reminderEn: 'Needs a target and an attack roll or a save.',
        reminderIt: 'Richiede un bersaglio e un tiro per colpire o un tiro salvezza.',
    },
    {
        id: 'inertial-barrier', featSlug: 'inertial-barrier', featName: 'Inertial Barrier',
        textEn: 'You or one target of the spell gains resistance to physical damage equal to 2 + the spell rank until the start of your next turn.',
        textIt: 'Tu o un bersaglio dell\'incantesimo ottieni resistenza ai danni fisici pari a 2 + il grado dell\'incantesimo fino all\'inizio del tuo prossimo turno.',
        numeric: [{ kind: 'resistance', labelEn: 'Physical resistance', labelIt: 'Resistenza al fisico', value: r => String(2 + r) }],
    },
    {
        id: 'remove-presence', featSlug: 'remove-presence', featName: 'Remove Presence',
        textEn: 'One target hit (or failing its save) can no longer perceive you: you are undetected by it for 1 minute or until you act hostilely.',
        textIt: 'Un bersaglio colpito (o che fallisce il TS) non ti percepisce più: sei Non Individuato per lui per 1 minuto o finché non compi un\'azione ostile.',
        reminderEn: 'Needs a target and an attack roll or a save.',
        reminderIt: 'Richiede un bersaglio e un tiro per colpire o un tiro salvezza.',
    },
    {
        id: 'whispering-steps', featSlug: 'whispering-steps', featName: 'Whispering Steps', minActions: 2,
        textEn: 'One enemy hit (or failing its save) is forced to Stride up to half its Speed in a direction you choose; then it is immune to this amp for 24 hours.',
        textIt: 'Un nemico colpito (o che fallisce il TS) è costretto ad Avanzare fino a metà della sua Velocità in una direzione a tua scelta; poi è immune a questo potenziamento per 24 ore.',
        reminderEn: 'Needs a creature target and an attack roll or a save.',
        reminderIt: 'Richiede una creatura bersaglio e un tiro per colpire o un tiro salvezza.',
    },
    {
        id: 'shatter-space', featSlug: 'shatter-space', featName: 'Shatter Space', minActions: 2,
        textEn: 'An emanation of torn space (radius up to 20 ft) surrounds you or a target until the start of your next turn; creatures starting or entering it take slashing damage with a basic Reflex save, prone on a critical failure.',
        textIt: 'Un\'emanazione di spazio lacerato (raggio fino a 6 m) circonda te o un bersaglio fino all\'inizio del tuo prossimo turno; le creature che vi iniziano il turno o vi entrano subiscono danni taglienti con TS base su Riflessi, a terra con fallimento critico.',
        numeric: [{ kind: 'aura-damage', labelEn: 'Slashing damage', labelIt: 'Danni taglienti', value: r => dice(r, 6) }],
    },
    {
        id: 'target-of-psychic-ire', featSlug: 'target-of-psychic-ire', featName: 'Target of Psychic Ire', minActions: 2,
        textEn: 'One target takes bludgeoning damage at the start of each of its turns for 3 rounds (basic Reflex save).',
        textIt: 'Un bersaglio subisce danni contundenti all\'inizio di ogni suo turno per 3 round (TS base su Riflessi).',
        reminderEn: 'The cantrip must target a creature.',
        reminderIt: 'Il trucchetto deve bersagliare una creatura.',
        numeric: [{ kind: 'aura-damage', labelEn: 'Bludgeoning per turn', labelIt: 'Contundente per turno', value: r => dice(r, 4) }],
    },
];

export function getAlternateAmp(id: string): AlternateAmp | undefined {
    return ALTERNATE_AMPS.find(a => a.id === id);
}
