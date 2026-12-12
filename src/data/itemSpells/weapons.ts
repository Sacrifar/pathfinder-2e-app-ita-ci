import type { CastItemDef, CastSpellDef, ItemSpellCategory } from './define';

/** Weapons that are not invested: every one casts only while wielded (`inUse`) */
const BANE = '7ZinJNzxq0XF0oMx';
const BLESS = 'XSujb7EsSwKl19Uu';
const BLUR = '3JG1t3T4mWn6vTke';
const BULLHORN = 'W02bHXylIpoXbO4e';
const CALM = 'b515AZlB0sridKSq';
const COMMAND = 'aIHY2DArKFweIrpf';
const CONTROL_WATER = 'zfn5RqAdF63neqpP';
const COUNTER_PERFORMANCE = 'WILXkjU5Yq3yw10r';
const COURAGEOUS_ANTHEM = 'IAjvwqgiDr3qGYxY';
const CRISIS_OF_FAITH = '3x6eUCm17n6ROzUa';
const DETONATE_MAGIC = 'kUSShxXzY1sPtJA0';
const DISPEL_MAGIC = '9HpwDN4MYQJnW0LG';
const DREAM_MESSAGE = 'yM3KTTSAIHhyuP14';
const EARTHQUAKE = 'x7SPrsRxGb2Vy2nu';
const ELECTRIC_ARC = 'kBhaPuzLUSwS6vVf';
const FEAR = '4koZzrnMXhhosn0D';
const FIELD_OF_LIFE = 'x5rGOmhDRDVQPrnW';
const FIREBALL = 'sxQZ6yqTn0czJxVd';
const HARM = 'wdA52JJnsuQWeyqz';
const HASTE = 'o6YCGx4lycsYpww4';
const HEAL = 'rfZpqmj0AIIdkVIs';
const HEROISM = 'KqvqNAfGIE5a9wSv';
const HOLY_LIGHT = 'DyiD239dNS7RIxZE';
const IGNITION = '6DfLZBl8wKIV03Iq';
const ILLUSORY_DISGUISE = 'i35dpZFI7jZcRoBo';
const LIGHTNING_BOLT = '9AAkVUCwF6WVNNY2';
const LOCATE = 'LQzlKbYjZSMFQawP';
const NEVER_MIND = '5BbU1V6wGSGbrmRD';
const NOISE_BLAST = 'wzLkNU3AAqOSKFPR';
const OAKEN_RESILIENCE = 'YWrfKetOqDwVFut7';
const PARALYZE = 'DCQHaLrYXMI37dvW';
const PETRIFY = 'znv4ECL7ZtuiagtA';
const PHANTOM_PRISON = 'Pwq6T7xpfAJXV5aj';
const PLANAR_TETHER = 'ksLCg62cLOojw3gN';
const PRISMATIC_SPRAY = 'd6o52BnjViNz7Gub';
const PROTECTION = 'gMODOGamz88rgHuf';
const QUENCH = '02J0rDTk37KN2sjt';
const RALLYING_ANTHEM = 'bH0kPuf7UKxRvi2P';
const RESIST_ENERGY = 'Fr58LDSrbndgld9n';
const REVEALING_LIGHT = '0qaqksrGGDj74HXE';
const REWRITE_MEMORY = 'FhOaQDTSnsY7tiam';
const ROUSE_SKELETONS = '0JWyMwVnLxX9CDYQ';
const SPIRITUAL_ARMAMENT = 'WPu3UE3kTXSLqO40';
const STATUS = 'HTou8cG05yuSkesj';
const SUGGESTION = 'qwlh6aDgi86U3Q7H';
const SUMMON_ELEMENTAL = 'lpT6LotUaQPfinjj';
const SUNBURST = 'a3aQxCpoj1q1NQxC';
const TELEPATHY = 'HqTI6wRrck1YXp3F';
const TRANSLOCATE = 'VlNcjmYyu95vOUe8';
const VIBRANT_PATTERN = 'RQjSQVZRG497cJhX';
const VISION_OF_DEATH = 'Jmxru8zMdYMRuO5n';
const WEAPON_STORM = '8M03UxGXjYyDFAoy';

const weapon = (d: Omit<CastItemDef, 'inUse'>): CastItemDef => ({ ...d, inUse: true });

/** Aerekostes: one of six spells for one of the weapon's own 3 Mythic Points per session */
const aerekostesSpell = (spellId: string): CastSpellDef => ({ spellId, rank: 3, frequency: 'daily', uses: 3, useKey: 'mythic-points' });

const searingBlade = (id: string, name: string, rank: number): CastItemDef => weapon({
    id,
    name,
    casts: [{ spellId: IGNITION, rank, frequency: 'unlimited' }],
    printedStats: { fromStrike: 'attack' },
    note: `Shoot Fire (2 actions): the sword casts the Ignition cantrip as a ${rank}th-rank arcane spell, using your melee attack modifier with this sword as the spell attack modifier.`,
    noteIt: `Sparare Fuoco (2 azioni): la spada lancia il trucchetto Accensione come incantesimo arcano di rango ${rank}, usando come modificatore di attacco con incantesimi il tuo modificatore di attacco in mischia con questa spada.`,
});

const stormFlash = (id: string, name: string, rank: number, dc: number): CastItemDef => weapon({
    id,
    name,
    casts: [{ spellId: LIGHTNING_BOLT, rank, frequency: 'daily' }],
    printedStats: { dc },
    note: 'Lightning Stab (2 actions, once per day).',
    noteIt: 'Affondo Folgorante (2 azioni, una volta al giorno).',
});

const sonicTuningMace = (id: string, name: string, rank: number, dc: number): CastItemDef => weapon({
    id,
    name,
    casts: [{ spellId: NOISE_BLAST, rank, frequency: 'daily' }],
    printedStats: { dc },
    note: 'Cacophony (2 actions, once per day): tap the mace against a nearby surface.',
    noteIt: 'Cacofonia (2 azioni, una volta al giorno): batti la mazza contro una superficie vicina.',
});

export const WEAPONS: ItemSpellCategory = {
    items: [
        weapon({
            id: 'c4PSK2Q7ikF8jgrm',
            name: 'Aerekostes',
            casts: [aerekostesSpell(BANE), aerekostesSpell(BLESS), aerekostesSpell(HEROISM), aerekostesSpell(PROTECTION), aerekostesSpell(RESIST_ENERGY), aerekostesSpell(SPIRITUAL_ARMAMENT)],
            printedStats: { dc: 24 },
            note: 'Spell Reserve (1 action): Aerekostes spends one of their own 3 Mythic Points per session and casts one of these; the 3 casts here are shared by the six. They get 1 point back whenever you would regain 2 or more Mythic Points (not tracked here). Aerekostes can Sustain the spell.',
            noteIt: 'Riserva di Incantesimi (1 azione): Aerekostes spende uno dei suoi 3 Punti Mitici per sessione e ne lancia uno; i 3 usi qui sono in comune ai sei. Recupera 1 punto ogni volta che tu recupereresti 2 o più Punti Mitici (qui non conteggiato). Aerekostes può sostenere l’incantesimo.',
        }),
        weapon({
            id: '4kyf3ScoJ4TvhPG3',
            name: "Arboreal's Revenge",
            casts: [{ spellId: OAKEN_RESILIENCE, rank: 2, frequency: 'daily' }],
            note: 'Arboreal’s Grace (2 actions, once per day). Its fire weakness adds to the one of the curse, for a total of weakness 8 to fire.',
            noteIt: 'Grazia dell’Arboreo (2 azioni, una volta al giorno). La debolezza al fuoco si somma a quella della maledizione, per un totale di debolezza 8 al fuoco.',
        }),
        weapon({
            id: 'tPwYYwxNqdGQp2nW',
            name: 'Axe of the Dwarven Lords',
            casts: [{ spellId: SUMMON_ELEMENTAL, rank: 10, frequency: 'week' }],
            note: '3 actions, once per week: an elite elemental avalanche. The spell is sustained by itself and you can still command the elemental; you can Dismiss it.',
            noteIt: '3 azioni, una volta alla settimana: una valanga elementale d’élite. L’incantesimo si sostiene da solo e puoi comunque comandare l’elementale; puoi congedarlo.',
        }),
        weapon({
            id: 'KoyxJDibsKJh24am',
            name: 'Azarim',
            casts: [{ spellId: ILLUSORY_DISGUISE, rank: 2, frequency: 'unlimited' }],
            note: 'Azarim casts it on you (2 actions). It ends as soon as you no longer carry her.',
            noteIt: 'Azarim lo lancia su di te (2 azioni). Termina appena non la porti più con te.',
        }),
        weapon({
            id: 'H23XWSdTgBV1UhBq',
            name: "Belimarius's Invidious Halberd",
            casts: [
                { spellId: DETONATE_MAGIC, rank: 9, frequency: 'daily' },
                { spellId: REWRITE_MEMORY, rank: 9, frequency: 'hour' },
                { spellId: NEVER_MIND, rank: 9, frequency: 'unlimited' },
            ],
            printedStats: { dc: 37 },
            note: 'The halberd casts them with their own actions: Detonate Magic once per day, Rewrite Memory once per hour, Never Mind when they critically hit a creature that can cast arcane spells. Their spell reservoir rune also holds Slow.',
            noteIt: 'L’alabarda li lancia con le sue azioni: Detonare la Magia una volta al giorno, Riscrivere la Memoria una volta all’ora, Lascia Perdere quando mette a segno un colpo critico su una creatura che può lanciare incantesimi arcani. La sua runa serbatoio di incantesimi contiene anche Rallentare.',
        }),
        weapon({
            id: 'tD4ZNDutHoCGIFQn',
            name: 'Blade of the Black Sovereign',
            casts: [{ spellId: ELECTRIC_ARC, rank: 8, frequency: 'unlimited' }],
            printedStats: { fromStrike: 'dc' },
            note: '2 actions: the sword casts the Electric Arc cantrip as an 8th-rank primal spell; the DC is 10 + your melee attack modifier with this sword.',
            noteIt: '2 azioni: la spada lancia il trucchetto Arco Elettrico come incantesimo primevo di rango 8; la CD è 10 + il tuo modificatore di attacco in mischia con questa spada.',
        }),
        weapon({
            id: 'UFAIquTmQcgqSl7s',
            name: 'Blessed Reformer',
            casts: [
                { spellId: PROTECTION, rank: 1, frequency: 'hour' },
                { spellId: CALM, rank: 2, focusRank: true, cause: 'redemption', frequency: 'daily' },
            ],
            note: 'Protection (2 actions, once per hour) only on yourself. Calm is for a champion with the redemption cause (1 action, once per day, after you hit with the hammer): it must target the creature you hit, which takes a status penalty to the save equal to the hammer’s number of weapon damage dice.',
            noteIt: 'Protezione (2 azioni, una volta all’ora) solo su di te. Calmare è per un campione della causa della redenzione (1 azione, una volta al giorno, dopo che hai colpito con il martello): deve bersagliare la creatura colpita, che subisce al tiro salvezza una penalità di stato pari al numero di dadi di danno dell’arma.',
        }),
        weapon({
            id: 'tWoW1BeFrWm35hmV',
            name: 'Blink Blade',
            casts: [{ spellId: TRANSLOCATE, rank: 4, frequency: 'daily' }],
            note: '2 actions, once per day. Smoke fills the space you leave and the one you appear in: creatures inside are Concealed until the end of your next turn.',
            noteIt: '2 azioni, una volta al giorno. Il fumo riempie lo spazio che lasci e quello in cui appari: chi è dentro è Occultato fino alla fine del tuo prossimo turno.',
        }),
        weapon({
            id: 'y5ibQXac9BbzrYoT',
            name: "Castrovel's Beacon",
            casts: [{ spellId: VIBRANT_PATTERN, rank: 6, frequency: 'daily' }],
            printedStats: { dc: 31 },
            note: 'Starlight Burst (1 action, once per day). Elves are immune; demons take a –2 item penalty on Will saves against it.',
            noteIt: 'Esplosione di Luce Stellare (1 azione, una volta al giorno). Gli elfi sono immuni; i demoni subiscono –2 di penalità di oggetto ai tiri salvezza su Volontà contro l’effetto.',
        }),
        weapon({
            id: '0wwEdvm0u9LswjQO',
            name: 'Chain of Command',
            casts: [{ spellId: COMMAND, rank: 1, frequency: 'unlimited' }],
            printedStats: { dc: 22 },
            note: 'Will of the Commander (1 action), after a critical hit with the chain, on that target. The target is then immune for 24 hours.',
            noteIt: 'Volontà del Comandante (1 azione), dopo un colpo critico con la catena, su quel bersaglio. Il bersaglio è poi immune per 24 ore.',
        }),
        weapon({
            id: 'TD44V3u77AMbOnTo',
            name: 'Crimson Bluff',
            casts: [{ spellId: BLUR, rank: 2, frequency: 'daily' }],
            note: 'Shimmer Step (2 actions, once per day): you cast Blur and then Step or Stride. While blurred, Swap Places (reaction, once per day) lowers an enemy’s melee hit by one degree and shortens Blur by 2 rounds.',
            noteIt: 'Passo Scintillante (2 azioni, una volta al giorno): lanci Offuscamento e poi fai un Passo o ti Muovi. Mentre sei offuscato, Scambio di Posto (reazione, una volta al giorno) peggiora di un grado un colpo in mischia nemico e accorcia Offuscamento di 2 round.',
        }),
        weapon({
            id: 'TO8UvbBy1NfVbrdB',
            name: "Devil's Trident",
            casts: [
                { spellId: QUENCH, rank: 3, frequency: 'hour' },
                { spellId: PARALYZE, rank: 3, frequency: 'daily' },
            ],
            printedStats: { dc: 25 },
            note: 'Quench (2 actions, once per hour): counteract modifier +15. Paralyze (3 actions, once per day): make a Strike; on a hit the trident casts it on the target, and on a critical hit the target is Stunned 1 even if they critically succeed at the save.',
            noteIt: 'Temprare (2 azioni, una volta all’ora): modificatore di controbilanciamento +15. Paralizzare (3 azioni, una volta al giorno): compi un Colpo; se va a segno il tridente lo lancia sul bersaglio, e con un colpo critico il bersaglio è Stordito 1 anche con un successo critico al tiro salvezza.',
        }),
        weapon({
            id: 'ergvi4pLRMndtiQj',
            name: 'Dragonfire Halfbow',
            casts: [{ spellId: FIREBALL, rank: 5, frequency: 'daily' }],
            printedStats: { dc: 29 },
            note: 'Dragon’s Arrow (2 actions, once per day): draw and release without an arrow. You and your mount are immune to this Fireball.',
            noteIt: 'Freccia del Drago (2 azioni, una volta al giorno): tendi e rilasci senza freccia. Tu e la tua cavalcatura siete immuni a questa Palla di Fuoco.',
        }),
        weapon({
            id: 'w7usWIc20eklVVXT',
            name: 'Fearcutter',
            casts: [{ spellId: CRISIS_OF_FAITH, rank: 5, frequency: 'daily' }],
            printedStats: { dc: 29 },
            note: 'Cut Cruelty (2 actions, once per day): on an unholy target in range.',
            noteIt: 'Recidere la Crudeltà (2 azioni, una volta al giorno): su un bersaglio sacrilego entro gittata.',
        }),
        weapon({
            id: 'nz1v5aetUZVLBlvg',
            name: 'Final Rest',
            casts: [{ spellId: SUNBURST, rank: 7, frequency: 'daily' }],
            printedStats: { dc: 38 },
            note: '2 actions, once per day: hold the sword aloft.',
            noteIt: '2 azioni, una volta al giorno: levi in alto la spada.',
        }),
        weapon({
            id: 'Tej7JTxvq1K0qGYn',
            name: "General's Word",
            casts: [
                { spellId: BULLHORN, rank: 1, frequency: 'unlimited' },
                { spellId: TELEPATHY, rank: 4, frequency: 'daily' },
            ],
            note: 'Bullhorn at will while you wield the mace. Battlefield Broadcast (2 actions, once per day): Telepathy for 10 minutes with a range of 500 feet; it ends if you drop the mace.',
            noteIt: 'Megafono a volontà finché impugni la mazza. Trasmissione dal Campo di Battaglia (2 azioni, una volta al giorno): Telepatia per 10 minuti con gittata 150 m; termina se lasci cadere la mazza.',
        }),
        weapon({
            id: 'GQHPI84ilXlglr27',
            name: "Gravedigger's Call",
            casts: [{ spellId: ROUSE_SKELETONS, rank: 5, frequency: 'daily' }],
            printedStats: { dc: 30 },
            note: 'Call the Fallen (2 actions, once per day).',
            noteIt: 'Richiamare i Caduti (2 azioni, una volta al giorno).',
        }),
        weapon({
            id: 'zakdImp4CqahnFfc',
            name: "Habu's Cudgel",
            casts: [{ spellId: FEAR, rank: 1, frequency: 'daily' }],
            printedStats: { dc: 24 },
            note: '2 actions, once per day: point at a square within 40 feet; it targets the creature there and all adjacent ones.',
            noteIt: '2 azioni, una volta al giorno: indichi un quadretto entro 12 m; bersaglia la creatura lì e tutte quelle adiacenti.',
        }),
        weapon({
            id: 'srCxiFF44RcuRMHD',
            name: 'Heavenly Rolling Flames',
            casts: [{ spellId: HASTE, rank: 3, frequency: 'daily' }],
            pair: true,
            note: 'Speed of Heaven (2 actions, once per day): only while you wield two of the wheels, and the use counts for both. You can target only yourself.',
            noteIt: 'Velocità Celeste (2 azioni, una volta al giorno): solo se impugni due ruote, e l’uso vale per entrambe. Puoi bersagliare solo te.',
        }),
        weapon({
            id: 'BdNRM9VTxs5BYq0C',
            name: 'Jax',
            casts: [{ spellId: HEROISM, rank: 3, frequency: 'daily' }],
            note: 'Jax casts it on you (1 action, once per day). She can also cast Dominate against a wielder she deems unworthy (Will DC 24): that is the GM’s call.',
            noteIt: 'Jax lo lancia su di te (1 azione, una volta al giorno). Può anche lanciare Dominare contro chi la impugna e giudica indegno (tiro salvezza su Volontà CD 24): lo decide il GM.',
        }),
        weapon({
            id: 'KzvbL114c72EhWhd',
            name: "Jian of Life's Duality",
            casts: [
                { spellId: HARM, rank: 5, frequency: 'daily', useKey: 'duality' },
                { spellId: HEAL, rank: 5, frequency: 'daily', useKey: 'duality' },
            ],
            printedStats: { dc: 30 },
            note: 'Burst of Duality (3 actions, once per day): Harm with 3 dark charges, Heal with 3 light charges, both in their 3-action version; the sword then has 0 charges.',
            noteIt: 'Esplosione di Dualità (3 azioni, una volta al giorno): Danno con 3 cariche oscure, Guarigione con 3 cariche di luce, entrambi nella versione a 3 azioni; poi la spada ha 0 cariche.',
        }),
        weapon({
            id: '1gi4mdZYNgPrzWHc',
            name: "Life's Last Breath",
            casts: [{ spellId: PARALYZE, rank: 9, frequency: 'daily' }],
            note: 'Reaction, once per day, after you hit a creature with the sword: on that target.',
            noteIt: 'Reazione, una volta al giorno, dopo che hai colpito una creatura con la spada: su quel bersaglio.',
        }),
        weapon({
            id: 'zdTVlzR2OW17gLW6',
            name: "Lion's Call",
            casts: [{ spellId: LOCATE, rank: 5, frequency: 'daily' }],
            note: 'Find the Pride (3 actions, once per day): only to locate a Lion Blade safe house, shadow school, agent or kith, or someone else carrying a lion’s call.',
            noteIt: 'Trovare il Branco (3 azioni, una volta al giorno): solo per localizzare un rifugio, una scuola d’ombra, un agente o una cellula delle Lame del Leone, o qualcun altro che porta un richiamo del leone.',
        }),
        weapon({
            id: 'jVDSXbfq0ukHeSkK',
            name: 'Monarch',
            casts: [{ spellId: DREAM_MESSAGE, rank: 4, frequency: 'daily' }],
            note: '10 minutes, once per day: only while Monarch holds a major gift.',
            noteIt: '10 minuti, una volta al giorno: solo finché Monarca possiede un dono maggiore.',
        }),
        weapon({
            id: 'O6he0J7l1uQgsama',
            name: 'Piereta',
            casts: [{ spellId: FIELD_OF_LIFE, rank: 9, frequency: 'daily' }],
            note: 'Piereta casts it (2 actions, once per day).',
            noteIt: 'Lo lancia Piereta (2 azioni, una volta al giorno).',
        }),
        weapon({
            id: 'rvxphQJrycwqejMW',
            name: 'Rat-Catcher Trident',
            casts: [{ spellId: CONTROL_WATER, rank: 5, frequency: 'daily' }],
            note: '1 action, once per day: while floating down a river on a raft or boat, plunge the trident into the water.',
            noteIt: '1 azione, una volta al giorno: mentre scendi un fiume su una zattera o una barca, immergi il tridente nell’acqua.',
        }),
        weapon({
            id: 'py3PPoO2zMUjOzOI',
            name: 'Rime Foil',
            casts: [{ spellId: PHANTOM_PRISON, rank: 5, frequency: 'daily' }],
            printedStats: { dc: 22 },
            note: '2 actions, once per day, after you hit with the foil: on that target. DC 24 instead if a shattered plan damaged them in the last round.',
            noteIt: '2 azioni, una volta al giorno, dopo che hai colpito con il fioretto: su quel bersaglio. La CD è invece 24 se un piano infranto gli ha inflitto danni nell’ultimo round.',
        }),
        weapon({
            id: 'VOYQpn4yISYo5Ttq',
            name: 'Scarlet Queen',
            casts: [{ spellId: DISPEL_MAGIC, rank: 5, frequency: 'daily' }],
            note: '2 actions, once per day, in firearm form: against an unattended magical object, counteract +21.',
            noteIt: '2 azioni, una volta al giorno, in forma di arma da fuoco: contro un oggetto magico incustodito, controbilanciamento +21.',
        }),
        searingBlade('G3a60Ug3YNCMyMVR', 'Searing Blade', 7),
        searingBlade('pvxRcuBexbFawjCg', 'Searing Blade (Greater)', 9),
        weapon({
            id: 'OKAR7GIyJac8dmsi',
            name: 'Singing Sword',
            casts: [
                { spellId: COURAGEOUS_ANTHEM, rank: 1, frequency: 'minute' },
                { spellId: RALLYING_ANTHEM, rank: 2, frequency: 'minute' },
                { spellId: COUNTER_PERFORMANCE, rank: 1, frequency: 'hour' },
            ],
            note: 'The sword casts them as compositions: the two anthems (1 action, once per minute each) and Counter Performance (reaction, once per hour, against an auditory effect within 60 feet).',
            noteIt: 'Li lancia la spada come composizioni: i due inni (1 azione, una volta al minuto ciascuno) e Controesibizione (reazione, una volta all’ora, contro un effetto uditivo entro 18 m).',
        }),
        weapon({
            id: 'qgpufYE8gHRWUPiQ',
            name: "Songbird's Brush",
            casts: [{ spellId: PRISMATIC_SPRAY, rank: 7, frequency: 'daily' }],
            printedStats: { dc: 34 },
            note: '2 actions, once per day. It does not affect good-aligned creatures in the area.',
            noteIt: '2 azioni, una volta al giorno. Non colpisce le creature buone nell’area.',
        }),
        sonicTuningMace('B0R1MtLnQvBwnOne', 'Sonic Tuning Mace', 4, 25),
        sonicTuningMace('ak3DfubhIWT3UiCf', 'Sonic Tuning Mace (Greater)', 6, 30),
        weapon({
            id: 'wtyyxv0ffoMAGV8I',
            name: 'Soulcutter',
            casts: [{ spellId: WEAPON_STORM, rank: 7, frequency: 'daily' }],
            note: 'Soulcutting Storm (2 actions, once per day): all the damage of the spell is spirit damage; a possessed creature takes none.',
            noteIt: 'Tempesta Tagliaanime (2 azioni, una volta al giorno): tutti i danni dell’incantesimo sono spirituali; una creatura posseduta non ne subisce.',
        }),
        weapon({
            id: 'f1UCVpGYLHa089SE',
            name: 'Spark Dancer',
            casts: [
                { spellId: FIREBALL, rank: 7, frequency: 'daily', useKey: 'core' },
                { spellId: LIGHTNING_BOLT, rank: 7, frequency: 'daily', useKey: 'core' },
            ],
            printedStats: { dc: 30 },
            note: '2 actions, once per day: Fireball if the current core would deal fire damage, Lightning Bolt if electricity.',
            noteIt: '2 azioni, una volta al giorno: Palla di Fuoco se il nucleo attuale infliggerebbe danni da fuoco, Fulmine se da elettricità.',
        }),
        weapon({
            id: 'X95j0ZdqjXJkGmfZ',
            name: 'Spellender',
            casts: [{ spellId: DISPEL_MAGIC, rank: 4, frequency: 'daily' }],
            note: 'Reaction, once per day, when you critically hit: against the most powerful spell effect on that creature, counteract +15.',
            noteIt: 'Reazione, una volta al giorno, quando metti a segno un colpo critico: contro l’effetto di incantesimo più potente su quella creatura, controbilanciamento +15.',
        }),
        stormFlash('Za5Mnae009cDCwuN', 'Storm Flash', 6, 33),
        stormFlash('i9mxfSIBTTOwsSlx', 'Storm Flash (Greater)', 8, 38),
        weapon({
            id: 'zxzJzXkM2CtODNQv',
            name: 'Talonstrike Blade (Greater)',
            casts: [{ spellId: PLANAR_TETHER, rank: 5, frequency: 'daily' }],
            printedStats: { dc: 34 },
            note: 'Grasping Talons (reaction, once per day), when a melee Strike with the sword deals damage: on that creature.',
            noteIt: 'Artigli Ghermitori (reazione, una volta al giorno), quando un Colpo in mischia con la spada infligge danni: su quella creatura.',
        }),
        weapon({
            id: 'ZiaAFSG9zQY0CXdL',
            name: 'Vine of Roses',
            casts: [{ spellId: HOLY_LIGHT, rank: 3, frequency: 'daily' }],
            printedStats: { fromStrike: 'attack' },
            note: 'Reaction, once per day, on a critical success of a Strike against a fiend or undead: roll a weapon attack with the chain, at the same multiple attack penalty, in place of the spell attack.',
            noteIt: 'Reazione, una volta al giorno, con un successo critico di un Colpo contro un immondo o un non morto: al posto del tiro per colpire dell’incantesimo tiri un attacco con la catena, con la stessa penalità per attacchi multipli.',
        }),
        weapon({
            id: 'DXidUrzzkwWIMNMD',
            name: 'Whip of Compliance',
            casts: [{ spellId: SUGGESTION, rank: 4, frequency: 'unlimited' }],
            printedStats: { dc: 25 },
            note: '1 action: until the end of your turn, each animal you Strike saves; on a failure the whip casts it on the animal with a duration of 1 round (normal duration if you expend a spell of rank 4 or higher).',
            noteIt: '1 azione: fino alla fine del tuo turno ogni animale che colpisci tira il salvezza; se fallisce la frusta lancia l’incantesimo su di lui con durata 1 round (durata normale se spendi un tuo incantesimo di rango 4 o superiore).',
        }),
        weapon({
            id: 'xBp6xT689GGCYr35',
            name: 'Dazzling Shortbow',
            casts: [{ spellId: REVEALING_LIGHT, rank: 2, frequency: 'daily' }],
            printedStats: { dc: 19 },
            note: 'Show Yourself! (2 actions, once per day): fire at a spot; creatures in a 10-foot burst within 60 feet are affected.',
            noteIt: 'Mostrati! (2 azioni, una volta al giorno): tiri verso un punto; le creature in un’esplosione di 3 m entro 18 m ne subiscono l’effetto.',
        }),
        weapon({
            id: 'HWVORFebjWAPQ2NI',
            name: 'Gloaming Shard',
            casts: [{ spellId: TRANSLOCATE, rank: 4, frequency: 'hour' }],
            note: 'Umbral Jaunt (2 actions, once per hour): make a thrown Strike within 60 feet; hit or miss, you teleport next to the target and catch the dagger.',
            noteIt: 'Balzo Umbratile (2 azioni, una volta all’ora): compi un Colpo da lancio entro 18 m; che colpisca o no, ti teletrasporti accanto al bersaglio e riprendi il pugnale.',
        }),
        weapon({
            id: 'C7ca35oypTp2xJbj',
            name: "Lady's Knife",
            casts: [{ spellId: STATUS, rank: 2, frequency: 'daily' }],
            note: '2 actions, once per day: offer the dagger as a favor to an ally; for 1 day you each benefit from Status on each other.',
            noteIt: '2 azioni, una volta al giorno: offri il pugnale in pegno a un alleato; per 1 giorno beneficiate entrambi di Stato l’uno sull’altro.',
        }),
        weapon({
            id: 'lkENLG26X4ah6Eun',
            name: 'Leydroth Spellbreaker',
            // Not a cast: the counteract rank is half the item's level (17), rounded up (Player Core p. 431)
            casts: [{ spellId: DISPEL_MAGIC, rank: 9, frequency: 'daily' }],
            note: 'Dispelling Blast (2 actions, once per day): a 30-foot cone; one counteract check at +25 (counteract rank 9) against each spell or magical effect in the area, plus one item or effect on each creature there.',
            noteIt: 'Raffica Dissolvente (2 azioni, una volta al giorno): cono di 9 m; una sola prova di controbilanciamento a +25 (rango di controbilanciamento 9) contro ogni incantesimo o effetto magico nell’area, più un oggetto o effetto su ogni creatura presente.',
        }),
        weapon({
            id: 'WCWdJmR5tYO7Aulb',
            name: 'Mattock of the Titans',
            casts: [{ spellId: EARTHQUAKE, rank: 8, frequency: 'daily' }],
            note: '2 actions, once per day: you dig furiously and replicate Earthquake without magic.',
            noteIt: '2 azioni, una volta al giorno: scavi con furia e riproduci Terremoto senza magia.',
        }),
        weapon({
            id: 'ChLxhFpo4WSAKgLh',
            name: 'Petrification Cannon',
            casts: [{ spellId: PETRIFY, rank: 6, frequency: 'hour' }],
            printedStats: { dc: 34 },
            note: 'Basilisk Beam (2 actions, once per hour): a target within 60 feet.',
            noteIt: 'Raggio del Basilisco (2 azioni, una volta all’ora): un bersaglio entro 18 m.',
        }),
        weapon({
            id: 'fLqRH3XpvDZEMxOO',
            name: 'Radiant Lance',
            casts: [{ spellId: HOLY_LIGHT, rank: 7, frequency: 'daily' }],
            note: '2 actions, once per day: point the lance at a foe and call out; the beam has the effects of the spell.',
            noteIt: '2 azioni, una volta al giorno: punti la lancia contro un nemico e lanci un grido; il raggio ha gli effetti dell’incantesimo.',
        }),
        weapon({
            id: 'EtIXWXnfYdV5AGzy',
            name: "Tiger's Claw",
            casts: [{ spellId: VISION_OF_DEATH, rank: 4, frequency: 'daily' }],
            printedStats: { dc: 28 },
            note: 'Tiger Shot (2 actions, once per day): make a ranged Strike with the pistol; if it deals damage, the target is also affected. The vision always takes the shape of a tiger.',
            noteIt: 'Colpo della Tigre (2 azioni, una volta al giorno): compi un Colpo a distanza con la pistola; se infligge danni, il bersaglio subisce anche l’incantesimo. La visione ha sempre la forma di una tigre.',
        }),
    ],
    excluded: {
        'Crimson Brand': 'it only changes the area of Invoke the Crimson Oath when the wielder casts it with their own magic: the sword casts nothing',
        'Skeletal Claw': 'it triggers on a summon spell you cast yourself (temporary HP for the summoned undead): the claw casts nothing',
        "Infiltrator's Accessory": 'the sword cane itself gets the benefits of Disguise Magic to look mundane: nothing to cast',
    },
    otherCasts: {
        'Pistol of Wonder': 'Wonder Shot rolls a d% table: the spell is whatever the roll says, the player reads it there (the Dinosaur Form result is registered for the Form tab)',
    },
    notRows: {
        'Golden Blade of Mzali → Light': 'the spear glows by itself, an action only suppresses or resumes it',
        'Golden Blade of Mzali → Calm': 'what the creature suffers if it surrenders (critical failure effects), not a spell that is cast',
        'Golden Blade of Mzali → Paralyze': 'what the creature suffers if it surrenders (critical failure effects), not a spell that is cast',
    },
    noRankInText: [
        "Belimarius's Invidious Halberd → Detonate Magic",
        'Blessed Reformer → Protection',
        'Blessed Reformer → Calm',
        'Blink Blade → Translocate',
        'Chain of Command → Command',
        'Crimson Bluff → Blur',
        'Final Rest → Sunburst',
        "General's Word → Telepathy",
        "Habu's Cudgel → Fear",
        'Jax → Heroism',
        'Singing Sword → Counter Performance',
        "Songbird's Brush → Prismatic Spray",
        'Dazzling Shortbow → Revealing Light',
        'Gloaming Shard → Translocate',
        "Lady's Knife → Status",
        'Mattock of the Titans → Earthquake',
        'Petrification Cannon → Petrify',
    ],
    checkedByHand: {
        ...Object.fromEntries(['Bane', 'Bless', 'Heroism', 'Protection', 'Resist Energy', 'Spiritual Armament'].map(spell => [
            `Aerekostes → ${spell}`,
            '«casts one of the following as a 3rd-rank spell» for 1 of their 3 Mythic Points per session: the 3 casts are shared by the six',
        ])),
        'Dragonfire Halfbow → Fireball': '«Fireball (heightened to 5th rank; … save)»',
        'Singing Sword → Courageous Anthem': 'no rank stated («The singing sword casts Courageous Anthem»): the composition cantrip at its lowest rank, 1',
        'Singing Sword → Rallying Anthem': 'no rank stated («The singing sword casts Rallying Anthem»): the composition cantrip at its lowest rank, 2',
        'Spark Dancer → Fireball': '«as a 7th-rank arcane spell»',
        'Spark Dancer → Lightning Bolt': '«as a 7th-rank arcane spell»',
        'Leydroth Spellbreaker → Dispel Magic': 'no spell is cast: counteract rank = half the item level 17, rounded up (Player Core p. 431)',
    },
};
