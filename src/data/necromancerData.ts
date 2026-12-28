/**
 * Necromancer (Impossible Magic) static rules data.
 * Class feature / spell identifiers are Foundry `_id`s (the class id itself is resolved by name via classMetadata).
 */

export type FatalMethod = 'puppeteer' | 'reaper';
export type GrimFascination = 'blood' | 'bone' | 'flesh' | 'spirit';

export interface NecromancerOption<K extends string> {
    key: K;
    /** Foundry _id of the class feature (stored in Character.classSpecializationId) */
    id: string;
    name: string;
    nameIt: string;
}

export const FATAL_METHODS: NecromancerOption<FatalMethod>[] = [
    { key: 'puppeteer', id: 'vt0idZAV9EDD1UN1', name: 'Puppeteer', nameIt: 'Burattinaio' },
    { key: 'reaper', id: 'u9U4ySRgjX77gwsq', name: 'Reaper', nameIt: 'Mietitore' },
];

export interface FascinationOption extends NecromancerOption<GrimFascination> {
    /** Foundry _id of the grave spell granted at 1st level */
    graveSpellId: string;
    graveSpellName: string;
}

export const GRIM_FASCINATIONS: FascinationOption[] = [
    { key: 'blood', id: 'gyN8OZZ3txxIAKLf', name: 'Blood', nameIt: 'Sangue', graveSpellId: 'tFWa3ouvMC5Zz3P0', graveSpellName: 'Blood Infusion' },
    { key: 'bone', id: '4Y2Bt7bvuOeptAqS', name: 'Bone', nameIt: 'Ossa', graveSpellId: '4JXxqBXigKECcpTm', graveSpellName: 'Bone Spear' },
    { key: 'flesh', id: 'nJLKij2UY2nxVmb9', name: 'Flesh', nameIt: 'Carne', graveSpellId: '4kQMFyRKj5Gv13zl', graveSpellName: 'Dead Weight' },
    { key: 'spirit', id: 'qle7hjEReQK0nByC', name: 'Spirit', nameIt: 'Spirito', graveSpellId: 'fgmxDC2PH2TEYGKG', graveSpellName: 'Life Tap' },
];

/** Grave spells every necromancer has (Necrotic Bomb costs focus; the two cantrips are free) */
export const NECROTIC_BOMB_ID = 'cg1l2AxBenLU6JFE';
export const CREATE_THRALL_ID = '1JaRoJvlf8EPvnnD';
export const THRALL_CHARGE_ID = 'NWDTNTpfPEc821pu';
export const GRAVE_CANTRIP_IDS = [CREATE_THRALL_ID, THRALL_CHARGE_ID];

/** Necromancer class feats (Foundry _id) that grant a grave spell (focus spell), with the spell _id. */
export const FEAT_GRAVE_SPELLS: Record<string, { feat: string; spellId: string }> = {
    'lCUHxfZsMo0z6Qn7': { feat: 'Deathly Scream', spellId: 'aIPa7Yp4vGeKIKNG' },
    'hZPdVb05uIxCwq6g': { feat: 'Muscle Barrier', spellId: 'lbQCmM0e89Y4ou7F' },
    'iNlJL6UNe2RMHSv0': { feat: 'Song of the Soul', spellId: 'oRKmyZPwGafCaFT2' },
    'vVk7neSp6wrwyKDd': { feat: 'Bony Barrage', spellId: 'yfaTZv8nCsS4GtrA' },
    'bZpXETFW4TRKR7ac': { feat: 'Bind Heroic Spirit', spellId: 'NjSzfuDu5i4rUR3a' },
    'kQbv3yCW1yhaKSJU': { feat: 'Bloody Tendrils', spellId: 'qy5NVKy2A3LwNleW' },
    'w8tnb88wkkNLPpPN': { feat: 'Zombie Horde (Necromancer)', spellId: 'ziujByCygD3MO2CK' },
    '5CMXD8D08D7jDpom': { feat: 'Conglomerate of Limbs', spellId: '2isMyTRtpZy0Xinj' },
    '2SOiraJesv3dQY4J': { feat: 'Sanguine Transference', spellId: 'IwwEHnmVbmZpXioJ' },
    '3SpiiD1fCCCxJQOk': { feat: 'Blossoming Gore', spellId: '77Zvk75oywQ7MBVV' },
    '9f46En6U90ieEXsH': { feat: 'Bridge of Graves', spellId: 'yXZMG66ROw3TjRRo' },
    'kpIQnOMFUwfOPzYv': { feat: 'Recurring Nightmare', spellId: 'ecXhGEAX3PYd6FqK' },
    'YpTbTWdsciIRYRzN': { feat: 'Skeletal Lancers', spellId: '7wxPCEuw7XHhnfgf' },
    'sCUVKFGfaZzx6kz1': { feat: 'Flesh Tsunami', spellId: 'jtACJQc6n9ZaG9kA' },
    'ZPg2U5FEXMvH2dal': { feat: 'Temporary Possession', spellId: 'yZpWaJzm7kUjKvlQ' },
    'RgqD6qQa7ibt4meJ': { feat: 'Calcification', spellId: 'L13n9NKvfGLApse1' },
    'SeY3bzy47DQAMEDl': { feat: 'Dread Mosquito Storm', spellId: 'Q6cvsLytYffpeN3g' },
    'wT6No3nyea1djz1d': { feat: 'Reanimate Foe', spellId: 'jtvMJEkiads8a4zj' },
    'tCi9hIvIWMXV2ziz': { feat: 'Living Graveyard', spellId: 'iCzdCea2tm1oVpRf' },
    'o7Nrbfq9VCVNYK9G': { feat: 'Perfected Thrall', spellId: '34d5j4TJFMwz4b8f' },
};

const slugifyName = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Same grants keyed by feat slug (migrateFeatIds rewrites featId from Foundry _id to slug when a sheet is opened). */
export const FEAT_GRAVE_SPELLS_BY_SLUG: Record<string, { feat: string; spellId: string }> = Object.fromEntries(
    Object.values(FEAT_GRAVE_SPELLS).map(g => [slugifyName(g.feat), g]),
);

/** Grave spell granted by a feat, whether the character stores its Foundry _id or its slug. */
export function getFeatGraveSpell(featId: string | undefined): { feat: string; spellId: string } | undefined {
    if (!featId) return undefined;
    return FEAT_GRAVE_SPELLS[featId] ?? FEAT_GRAVE_SPELLS_BY_SLUG[featId];
}

/** Maximum Focus Points a focus pool can hold (Player Core) */
export const MAX_FOCUS_POOL = 3;

/** Necromancer feats with simple mechanical effects (Foundry _id) */
export const NECROMANCER_FEAT_IDS = {
    DEATH_SPEAKER: 'Olqa9St9mtKsRKN6',
    REACH_OF_THE_DEAD: 'Vc3TsH5y2vsCawLy',
    HALLOWED_DEAD: 'CSyjg8ao4jKpUibR',
    UNHOLY_DEAD: 'RILJjpTU4WKK6wVk',
    UNDEAD_FAMILIAR: 'IrR9DjX72s5RVCBs',
    WIDESPREAD_FASCINATION: 'SXFz4JqJdg60uo9u',
    INVERT_HARM: 'UL7J1su8fxuL6MXf',
    MOBILE_THRALLS: 'SrDN6mzZZ3XVx9FU',
    DRAINING_STRIKE: '7dRLt7NO4AxziQ8T',
    BODY_SHIELD: 'XnFSS0nBcEMPA8oZ',
    ENDLESS_RETURN: 'GXTB1hr7fvOw7PaU',
    GRAVE_FOCUS: 'SxRlPreuyiksnfrM',
    THICK_SKIN: '2fUO5XltBN7oV6m8',
    POWER_HUNGRY: 'J5HRgWdM6IfhQ0hY',
    MORTEM_ULTIMATUM: 'mSHBwDB1M1zghDDP',
    RECLAIM_POWER: 'IkqhUNVXUmi8ePEJ',
    INSTINCTUAL_CREATION: 'EEPefggvOCFHApGD',
    INSTANT_ARMY: 'FWAiNuqFQiCgJrWj',
    CONJURER_OF_CORPSES: 'lBo4ddvo98PEUiIJ',
    FINAL_UNION: 'e2tvXcAf6cOXkw3A',
    UNHOLY_RESURRECTION: 'z20cgfTqQaf18hRr',
    VAMPIRIC_SPELL: 'YhTYFymFFVceP7ti',
    UNDEAD_CREATOR: 'RDVkxam8T6khP1XX',
} as const;

/** Feats shown as optional reminders / small actions in the modal (Foundry _id) */
export const NECROMANCER_FEAT_IDS_EXTRA = {
    VOID_SIPHON: 'Uiabur0YPdwoZmVH', // void-siphon-necromancer
    INFUSE_VOID: 'nUKEfj7fI91JwO3o',
    OVERBURDENING: 'dqzpn2ApipUI6cOl', // overburdening-spell
    SKELETAL_EXTENSION: 'KMbCpuGO6dvdSaBD',
    OVERWHELMING_HARM: 'n0k48pnJWIl9kMem',
    BECOME_AS_SPIRIT: 'JmDl4GXZEAomZYRO',
} as const;

/** Slug aliases of the feats above (some code paths store the slug instead of the Foundry _id) */
export const NECROMANCER_FEAT_SLUGS: Record<string, string> = {
    [NECROMANCER_FEAT_IDS.WIDESPREAD_FASCINATION]: 'widespread-fascination',
    [NECROMANCER_FEAT_IDS.CONJURER_OF_CORPSES]: 'conjurer-of-corpses',
    [NECROMANCER_FEAT_IDS.FINAL_UNION]: 'final-union',
    [NECROMANCER_FEAT_IDS.MORTEM_ULTIMATUM]: 'mortem-ultimatum',
    [NECROMANCER_FEAT_IDS.GRAVE_FOCUS]: 'grave-focus',
    [NECROMANCER_FEAT_IDS.POWER_HUNGRY]: 'power-hungry',
    [NECROMANCER_FEAT_IDS.THICK_SKIN]: 'thick-skin',
    [NECROMANCER_FEAT_IDS.RECLAIM_POWER]: 'reclaim-power',
    [NECROMANCER_FEAT_IDS.INSTINCTUAL_CREATION]: 'instinctual-creation',
    [NECROMANCER_FEAT_IDS.INSTANT_ARMY]: 'instant-army',
    [NECROMANCER_FEAT_IDS.ENDLESS_RETURN]: 'endless-return',
    [NECROMANCER_FEAT_IDS.MOBILE_THRALLS]: 'mobile-thralls',
    [NECROMANCER_FEAT_IDS.DRAINING_STRIKE]: 'draining-strike',
    [NECROMANCER_FEAT_IDS.BODY_SHIELD]: 'body-shield',
    [NECROMANCER_FEAT_IDS.INVERT_HARM]: 'invert-harm',
    [NECROMANCER_FEAT_IDS.UNHOLY_RESURRECTION]: 'unholy-resurrection',
    [NECROMANCER_FEAT_IDS.VAMPIRIC_SPELL]: 'vampiric-spell',
    [NECROMANCER_FEAT_IDS.UNDEAD_CREATOR]: 'undead-creator',
    [NECROMANCER_FEAT_IDS_EXTRA.VOID_SIPHON]: 'void-siphon-necromancer',
    [NECROMANCER_FEAT_IDS_EXTRA.INFUSE_VOID]: 'infuse-void',
    [NECROMANCER_FEAT_IDS_EXTRA.OVERBURDENING]: 'overburdening-spell',
    [NECROMANCER_FEAT_IDS_EXTRA.SKELETAL_EXTENSION]: 'skeletal-extension',
    [NECROMANCER_FEAT_IDS_EXTRA.OVERWHELMING_HARM]: 'overwhelming-harm',
    [NECROMANCER_FEAT_IDS_EXTRA.BECOME_AS_SPIRIT]: 'become-as-spirit',
};

/** Summon Undead (Conjurer of Corpses learns it and gets a slot that can only hold it) */
export const SUMMON_UNDEAD_NAME = 'Summon Undead';
