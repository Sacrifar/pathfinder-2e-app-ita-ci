export interface StanceStrikeDef {
    /** Toggle id stored in `activeToggles` */
    toggle: string;
    name: string;
    nameIt: string;
    /** Name of the feat that grants the stance */
    grantedBy: string;
    /** AC while the stance is on (Crane +1 circumstance, Mountain +4 item and Dexterity cap 0) */
    ac?: { circumstance?: number; item?: number; status?: number; dexCap?: number };
    /** Feet taken off every Speed while the stance is on (Mountain Stance 5) */
    speedPenalty?: number;
    /**
     * `false`: the stance ADDS its Strike and leaves the others (Stonestrike Stance: «allowing you to make stonestrike attacks», no «only»). Default `true`: the stance's Strikes are the only
     * ones you can make (Monk stances, Claw / Talon Stance: «the only Strikes you can make are…»).
     */
    exclusive?: boolean;
    strike: {
        rangeMax?: number;
        id: string;
        name: string;
        nameIt: string;
        damage: string;
        damageType: string;
        group: string;
        traits: string[];
    };
}

export const STANCE_STRIKES: StanceStrikeDef[] = [
    {
        toggle: 'stance:vitality-manipulating-stance', name: 'Vitality-Manipulating Stance', nameIt: 'Posizione che Manipola la Vitalità',
        grantedBy: 'Vitality-Manipulating Stance', exclusive: false,
        strike: { id: 'stance-vitality-blast', name: 'Vitality Blast', nameIt: 'Esplosione di Vitalità', damage: '1d4', damageType: 'void', group: '', rangeMax: 30, traits: ['unarmed', 'versatile-vitality'] },
    },
    {
        toggle: 'stance:claw-stance', name: 'Claw Stance', nameIt: "Posizione dell'Artiglio", grantedBy: 'Clawdancer Dedication',
        strike: { id: 'stance-frenzied-claw', name: 'Frenzied Claw', nameIt: 'Artiglio Frenetico', damage: '1d6', damageType: 'slashing', group: 'brawling', traits: ['agile', 'finesse', 'grapple', 'unarmed', 'versatile-p'] },
    },
    {
        toggle: 'stance:talon-stance', name: 'Talon Stance', nameIt: 'Posizione del Rapace', grantedBy: 'Clawdancer Dedication',
        strike: { id: 'stance-spinning-talon', name: 'Spinning Talon', nameIt: 'Sperone Rotante', damage: '1d8', damageType: 'slashing', group: 'brawling', traits: ['finesse', 'sweep', 'unarmed'] },
    },
    // Stone Brawler (Dedication): the stance the dedication grants (action Stonestrike Stance; the effect «Stance: Stonestrike Stance» has the Strike rule `slug: stonestrike`):
    // «You enter the stance of unyielding stone … allowing you to make stonestrike attacks. These deal 1d8 bludgeoning damage, are in the brawling group, and have the forceful, magical,
    // and unarmed traits.» (Requirements: you are standing on the ground). The Strike's slug is its name's (`stonestrike`): Stonebane's `stonestrike-damage` and the `item:slug:stonestrike`
    // of Ore Fists / Adamantine Fists read it.
    {
        toggle: 'stance:stonestrike-stance', name: 'Stonestrike Stance', nameIt: 'Posizione del Colpo di Pietra', grantedBy: 'Stone Brawler Dedication', exclusive: false,
        strike: { id: 'stance-stonestrike', name: 'Stonestrike', nameIt: 'Colpo di Pietra', damage: '1d8', damageType: 'bludgeoning', group: 'brawling', traits: ['forceful', 'magical', 'unarmed'] },
    },
    // Monk stances (Monk class feats, and the 4th-level Additional Feats of the Martial Artist archetype); rules text from the pf2e data
    {
        toggle: 'stance:crane-stance', name: 'Crane Stance', nameIt: 'Posizione della Gru', grantedBy: 'Crane Stance', ac: { circumstance: 1 },
        strike: { id: 'stance-crane-wing', name: 'Crane Wing', nameIt: 'Ala della Gru', damage: '1d6', damageType: 'bludgeoning', group: 'brawling', traits: ['agile', 'finesse', 'nonlethal', 'unarmed'] },
    },
    {
        toggle: 'stance:dragon-stance', name: 'Dragon Stance', nameIt: 'Posizione del Drago', grantedBy: 'Dragon Stance',
        strike: { id: 'stance-dragon-tail', name: 'Dragon Tail', nameIt: 'Coda del Drago', damage: '1d10', damageType: 'bludgeoning', group: 'brawling', traits: ['backswing', 'nonlethal', 'unarmed'] },
    },
    {
        toggle: 'stance:mountain-stance', name: 'Mountain Stance', nameIt: 'Posizione della Montagna', grantedBy: 'Mountain Stance', ac: { item: 4, dexCap: 0 }, speedPenalty: 5,
        strike: { id: 'stance-falling-stone', name: 'Falling Stone', nameIt: 'Pietra Cadente', damage: '1d8', damageType: 'bludgeoning', group: 'brawling', traits: ['forceful', 'nonlethal', 'unarmed'] },
    },
    {
        toggle: 'stance:stumbling-stance', name: 'Stumbling Stance', nameIt: 'Posizione Barcollante', grantedBy: 'Stumbling Stance',
        strike: { id: 'stance-stumbling-swing', name: 'Stumbling Swing', nameIt: 'Colpo Barcollante', damage: '1d8', damageType: 'bludgeoning', group: 'brawling', traits: ['agile', 'backstabber', 'finesse', 'nonlethal', 'unarmed'] },
    },
    {
        toggle: 'stance:tiger-stance', name: 'Tiger Stance', nameIt: 'Posizione della Tigre', grantedBy: 'Tiger Stance',
        strike: { id: 'stance-tiger-claw', name: 'Tiger Claw', nameIt: 'Artiglio della Tigre', damage: '1d8', damageType: 'slashing', group: 'brawling', traits: ['agile', 'finesse', 'nonlethal', 'unarmed'] },
    },
    {
        toggle: 'stance:wolf-stance', name: 'Wolf Stance', nameIt: 'Posizione del Lupo', grantedBy: 'Wolf Stance',
        strike: { id: 'stance-wolf-jaw', name: 'Wolf Jaw', nameIt: 'Fauci del Lupo', damage: '1d8', damageType: 'piercing', group: 'brawling', traits: ['agile', 'backstabber', 'finesse', 'nonlethal', 'unarmed'] },
    },
    // More Monk stances (rules text from the pf2e feat descriptions). Not modelled: Speed/save/skill bonuses, resistances, size, rider effects.
    {
        toggle: 'stance:flood-stance', name: 'Flood Stance', nameIt: 'Posizione dell\'Inondazione', grantedBy: 'Flood Stance',
        strike: { id: 'stance-flooded-river', name: 'Flooded River', nameIt: 'Fiume in Piena', damage: '1d8', damageType: 'bludgeoning', group: 'brawling', traits: ['nonlethal', 'trip', 'unarmed', 'water'] },
    },
    {
        toggle: 'stance:gorilla-stance', name: 'Gorilla Stance', nameIt: 'Posizione del Gorilla', grantedBy: 'Gorilla Stance',
        strike: { id: 'stance-gorilla-slam', name: 'Gorilla Slam', nameIt: 'Schianto del Gorilla', damage: '1d8', damageType: 'bludgeoning', group: 'brawling', traits: ['backswing', 'forceful', 'grapple', 'nonlethal', 'unarmed'] },
    },
    {
        toggle: 'stance:rain-of-embers-stance', name: 'Rain of Embers Stance', nameIt: 'Posizione della Pioggia di Braci', grantedBy: 'Rain of Embers Stance', ac: { status: 1 },
        strike: { id: 'stance-fire-talon', name: 'Fire Talon', nameIt: 'Sperone di Fuoco', damage: '1d4', damageType: 'fire', group: 'brawling', traits: ['agile', 'finesse', 'fire', 'nonlethal', 'unarmed'] },
    },
    {
        toggle: 'stance:reflective-ripple-stance', name: 'Reflective Ripple Stance', nameIt: 'Posizione dell\'Onda Riflessa', grantedBy: 'Reflective Ripple Stance',
        strike: { id: 'stance-flowing-wave', name: 'Flowing Wave', nameIt: 'Onda Fluente', damage: '1d6', damageType: 'bludgeoning', group: 'brawling', traits: ['agile', 'disarm', 'finesse', 'nonlethal', 'trip', 'unarmed', 'water'] },
    },
    {
        toggle: 'stance:rushing-goat-stance', name: 'Rushing Goat Stance', nameIt: 'Posizione della Capra Impetuosa', grantedBy: 'Rushing Goat Stance',
        strike: { id: 'stance-ramming-horn', name: 'Ramming Horn', nameIt: 'Corno Cozzante', damage: '1d8', damageType: 'bludgeoning', group: 'brawling', traits: ['forceful', 'nonlethal', 'shove', 'unarmed'] },
    },
    {
        toggle: 'stance:stoked-flame-stance', name: 'Stoked Flame Stance', nameIt: 'Posizione della Fiamma Alimentata', grantedBy: 'Stoked Flame Stance',
        strike: { id: 'stance-flashing-spark', name: 'Flashing Spark', nameIt: 'Scintilla Lampeggiante', damage: '1d8', damageType: 'slashing', group: 'brawling', traits: ['forceful', 'nonlethal', 'sweep', 'unarmed'] },
    },
    {
        toggle: 'stance:twisting-petal-stance', name: 'Twisting Petal Stance', nameIt: 'Posizione del Petalo Contorto', grantedBy: 'Twisting Petal Stance',
        strike: { id: 'stance-gale-blossom', name: 'Gale Blossom', nameIt: 'Fiore di Tempesta', damage: '1d6', damageType: 'slashing', group: 'brawling', traits: ['agile', 'finesse', 'nonlethal', 'shove', 'unarmed'] },
    },
    {
        toggle: 'stance:cobra-stance', name: 'Cobra Stance', nameIt: 'Posizione del Cobra', grantedBy: 'Cobra Stance',
        strike: { id: 'stance-cobra-fang', name: 'Cobra Fang', nameIt: 'Zanna di Cobra', damage: '1d4', damageType: 'piercing', group: 'brawling', traits: ['agile', 'deadly-d10', 'finesse', 'unarmed', 'venomous'] },
    },
    {
        toggle: 'stance:ironblood-stance', name: 'Ironblood Stance', nameIt: 'Posizione del Sangue di Ferro', grantedBy: 'Ironblood Stance',
        strike: { id: 'stance-iron-sweep', name: 'Iron Sweep', nameIt: 'Falciata di Ferro', damage: '1d8', damageType: 'bludgeoning', group: 'brawling', traits: ['nonlethal', 'parry', 'sweep', 'unarmed'] },
    },
    {
        toggle: 'stance:jellyfish-stance', name: 'Jellyfish Stance', nameIt: 'Posizione della Medusa', grantedBy: 'Jellyfish Stance',
        strike: { id: 'stance-stinging-lash', name: 'Stinging Lash', nameIt: 'Sferzata Urticante', damage: '1d6', damageType: 'slashing', group: 'brawling', traits: ['finesse', 'nonlethal', 'reach', 'unarmed'] },
    },
    {
        toggle: 'stance:kaiju-stance', name: 'Kaiju Stance', nameIt: 'Posizione Kaiju', grantedBy: 'Kaiju Stance',
        strike: { id: 'stance-shattering-earth', name: 'Shattering Earth', nameIt: 'Terra in Frantumi', damage: '1d8', damageType: 'bludgeoning', group: 'brawling', traits: ['backswing', 'fatal-d12', 'reach', 'unarmed'] },
    },
    {
        toggle: 'stance:tangled-forest-stance', name: 'Tangled Forest Stance', nameIt: 'Posizione della Foresta Intricata', grantedBy: 'Tangled Forest Stance',
        strike: { id: 'stance-lashing-branch', name: 'Lashing Branch', nameIt: 'Ramo Sferzante', damage: '1d8', damageType: 'slashing', group: 'brawling', traits: ['agile', 'finesse', 'nonlethal', 'unarmed'] },
    },
    // Animist: roots and vines as unarmed attacks (no striking runes; handwraps item bonus and property runes apply). Requirement (Forest/Herbalism Lore on the attuned apparition) is not checked.
    {
        toggle: 'stance:forests-heart', name: "Forest's Heart", nameIt: 'Cuore della Foresta', grantedBy: "Forest's Heart",
        strike: { id: 'stance-forest-roots', name: 'Roots and Vines', nameIt: 'Radici e Rampicanti', damage: '4d8', damageType: 'bludgeoning', group: 'brawling', traits: ['finesse', 'grapple', 'reach-30', 'unarmed'] },
    },
];
