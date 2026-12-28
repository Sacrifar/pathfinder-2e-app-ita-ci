/**
 * Archetype feats whose text says "you learn either X or Y focus spell": the player picks the spell on the feat itself
 * (flag `archetypeSpell`, see featChoiceParsing.ts). Data only, so featChoiceParsing and archetypeSpellFeats can both read it
 * without a circular import. Verified by hand against the full descriptions (audit archetype B9).
 * The `Special` text lets most of them be taken a second time for the other spell: each pick counts once.
 */
export const ARCHETYPE_SPELL_PICK_FLAG = 'archetypeSpell';

export const ARCHETYPE_SPELL_PICKS: Record<string, string[]> = {
    'Hallowed Initiate': ['Call of the Grave', "Death's Call"],
    'Advanced Hallowed Spell': ['Life Siphon', 'Eradicate Undeath'],
    'Deathly Secrets': ['Eyes of the Dead', 'Subjugate Undead'],
    'Greater Deathly Secrets': ['Malignant Sustenance', 'Grasping Grave'],
    "Chronomancer's Secrets": ['Stasis', 'Path of Least Resistance'],
    'Primal Guardian': ['Elemental Sheath', 'Vicious Howl'],
    'Wyldsinger': ['Menacing Lament', 'Valiant Anthem'],
    "Night's Glow": ['Moonbeam', 'Zenith Star'],
    "Night's Shine": ['Asterism', 'Touch of the Moon'],
    'Special Sentinel Technique': ['Luminous Stardust Healing', 'Shining Starlight Attack'],
    // Domain Initiate with knowledge / secrecy / truth: the domain's initial spell (up to three times, a different domain each time)
    'Seeker of Truths': ['Scholarly Recollection', 'Whispering Quiet', 'Word of Truth'],
};
