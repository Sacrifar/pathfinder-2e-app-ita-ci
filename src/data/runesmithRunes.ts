/**
 * Runesmith rune catalogue (Impossible Magic).
 * Summaries are short paraphrases of the mechanics (numbers only), not the book text.
 * Italian names: the proper rune name is kept, the epithet is translated (unofficial).
 */

export interface RunesmithRune {
    id: string;
    name: string;
    nameIt: string;
    level: 1 | 5 | 9 | 13 | 17;
    diacritic: boolean;
    traits: string[];
    /** What it is drawn on */
    usage: string;
    /** Short passive effect summary */
    passive?: string;
    /** Short invocation effect summary */
    invocation?: string;
    /** How it scales with level */
    heightened?: string;
    /** Only one copy of this diacritic can be applied at a time (and it has a 10-minute lockout after use). */
    uniqueApplied?: boolean;
}

const R = (
    id: string, name: string, nameIt: string, level: RunesmithRune['level'], traits: string[], usage: string,
    passive?: string, invocation?: string, heightened?: string,
): RunesmithRune => ({ id, name, nameIt, level, diacritic: name.includes('Diacritic'), traits, usage, passive, invocation, heightened });

export const RUNESMITH_RUNES: RunesmithRune[] = [
    // ---- Level 1 ----
    R('atryl', 'Atryl, Rune of Fire', 'Atryl, Runa del Fuoco', 1, ['fire', 'primal'], 'creature or object',
        'Bearer has fire resistance reduced by 5.', '1d8 fire, basic Fortitude; dazzled 1 round on crit fail.', 'Level (+2): resistance reduction +1, damage +1d8.'),
    R('baruiel', "Baruiel, Rune of Hold's Bravery", 'Baruiel, Runa del Coraggio di Hold', 1, ['emotion', 'magical', 'mental'], 'willing creature',
        'Near an ally, reduces frightened by 2 instead of 1.', 'Allies in a 10-ft emanation reduce frightened by 2.'),
    R('camonica', 'Camonica, Rune of Perplexity', 'Camonica, Runa della Perplessità', 1, ['mental', 'occult'], 'creature',
        'First concentrate action each round: 2 mental damage to bearer.', '1d4 mental, basic Will; stupefied 1 (2 on crit fail) for 1 round.', 'Level (+2): passive +1, invocation +1d4.'),
    R('esvadir', 'Esvadir, Rune of Whetstones', 'Esvadir, Runa delle Cote', 1, ['magical'], 'weapon or unarmed attack dealing piercing or slashing',
        '+2 persistent bleed per weapon damage die.', '1d8 slashing to a creature adjacent to bearer, basic Reflex.', 'Level (+2): invocation +1d8.'),
    R('holtrik', 'Holtrik, Rune of Dwarven Ramparts', 'Holtrik, Runa dei Bastioni Nanici', 1, ['magical'], 'shield',
        '+1 status bonus to AC while shield raised.', 'Raise the shield; the status bonus lasts until the start of the bearer\'s next turn.'),
    R('ledria', 'Ledria, Rune of Appeal', 'Ledria, Runa del Fascino', 1, ['occult'], 'creature',
        '+1 status bonus to Deception, Diplomacy, Performance.', 'Creatures within 30 ft may Step closer to the bearer as a free action.', 'Level (9th): +2. Level (17th): +3.'),
    R('lyskel', 'Lyskel, Rune of Frost', 'Lyskel, Runa del Gelo', 1, ['cold', 'primal'], 'creature or object',
        '-5 ft circumstance penalty to Speeds; clumsy 1 if bearer takes a move action.', '1d4 cold, basic Fortitude; nearby ground becomes difficult terrain 1 round.', 'Level (+2): invocation +1d4.'),
    R('marssyl', 'Marssyl, Rune of Impact', 'Marssyl, Runa dell\'Impatto', 1, ['magical'], 'weapon or unarmed attack dealing bludgeoning',
        '1 bludgeoning splash per weapon damage die.', 'Next successful Strike before the end of its wielder\'s next turn deals an extra die; Fortitude vs class DC or pushed 10 ft (20 on crit fail).'),
    R('oljinex', "Oljinex, Rune of Cowards' Bane", 'Oljinex, Runa della Rovina dei Codardi', 1, ['arcane'], 'shield',
        '+2 status bonus to Hardness vs physical ranged damage.', 'Adjacent creatures can\'t willingly move away for 1 round (illusion; Seek ends it).', 'Level (+4): Hardness bonus +1.'),
    R('pluuna', 'Pluuna, Rune of Illumination', 'Pluuna, Runa dell\'Illuminazione', 1, ['light', 'magical'], 'creature or armor',
        'Sheds bright light 20 ft (dim 40 ft); creatures in it take -1 item penalty to Stealth.', 'Creatures in the light: Fortitude vs class DC or dazzled 1 round.'),
    R('ranshu', 'Ranshu, Rune of Thunder', 'Ranshu, Runa del Tuono', 1, ['electricity', 'primal'], 'creature or object',
        'If bearer takes no move action on its turn: 3 electricity damage.', '1d8 electricity, basic Fortitude.', 'Level (+2): passive +1, invocation +1d8.'),
    R('rehgog', 'Rehgog, Rune of Bestial Might', 'Rehgog, Runa della Potenza Bestiale', 1, ['morph', 'primal'], 'willing creature',
        'Imprecise scent 30 ft.', 'Free Step; next unarmed Strike before your next turn deals an extra die.'),
    R('sertum', 'Sertum, Rune of Preparedness', 'Sertum, Runa della Preparazione', 1, ['primal'], 'creature',
        '+1 status bonus to Survival and terrain Lore (chosen terrain); can roll initiative with Survival.', 'Bearer can Step up to 3 times as a free action.', 'Level (9th): +2. Level (17th): +3.'),
    R('thullax', 'Thullax, Rune of Corrosion', 'Thullax, Runa della Corrosione', 1, ['acid', 'arcane'], 'creature or object',
        'Physical resistances reduced by 1.', '1d6 acid, basic Fortitude; 1 persistent acid on crit fail.', 'Level (+2): resistance reduction +1, damage +1d6, persistent +1.'),
    R('tilus', 'Tilus, Rune of Vocabulary', 'Tilus, Runa del Vocabolario', 1, ['arcane', 'mental'], 'creature',
        'Speak/understand one chosen language; +1 status to Society and writing-related Lore.', 'Auto-succeed flat checks that disrupt auditory actions for 1 round; can speak freely against compulsion.', 'Level (9th): +2. Level (17th): +3.'),
    R('zohk', 'Zohk, Rune of Homecoming', 'Zohk, Runa del Ritorno', 1, ['arcane'], 'creature',
        '+15 ft status bonus to Speeds when movement ends closer to you.', 'Teleport the bearer to an empty square adjacent to you (unwilling: Will save).'),

    // ---- Level 5 diacritics ----
    R('av', 'Av-, Diacritic Rune of Succession', 'Av-, Runa Diacritica della Successione', 5, ['diacritic', 'magical'], 'a rune',
        undefined, 'Free action: Invoke one Rune on a different bearer within 15 ft of the original.', 'Only one at a time; 10 minutes before re-etching/tracing after use.'),
    R('en', 'En-, Diacritic Rune of Expansion', 'En-, Runa Diacritica dell\'Espansione', 5, ['diacritic', 'magical'], 'a rune that deals damage',
        undefined, 'Base rune also affects creatures in a 15-ft emanation around the bearer (once each).'),
    R('fob', 'Fob-, Diacritic Rune of Doubling', 'Fob-, Runa Diacritica del Raddoppio', 5, ['diacritic', 'magical'], 'a rune that does not deal damage',
        undefined, 'You may also be affected by the base rune\'s invocation.'),
    R('kit', 'Kit-, Diacritic Rune of Mercy', 'Kit-, Runa Diacritica della Clemenza', 5, ['diacritic', 'magical'], 'a damaging rune without death/void trait',
        undefined, 'Base rune gains nonlethal; bearer takes -1 status penalty to saves.'),
    R('per', 'Per-, Diacritic Rune of Continuum', 'Per-, Runa Diacritica del Continuum', 5, ['diacritic', 'magical'], 'a rune',
        undefined, 'After invocation, base rune traces itself on a different target within 15 ft.', 'Only one at a time; 10 minute lockout after use.'),
    R('sun', 'Sun-, Diacritic Rune of Preservation', 'Sun-, Runa Diacritica della Conservazione', 5, ['diacritic', 'magical'], 'a rune',
        undefined, 'After invocation, base rune traces itself again on the same target.', 'Only one at a time; 10 minute lockout after use.'),
    R('ti', 'Ti-, Diacritic Rune of Fundaments', 'Ti-, Runa Diacritica dei Fondamenti', 5, ['diacritic', 'magical'], 'a rune dealing acid, cold, electricity or fire damage',
        undefined, 'Change the invocation damage type to acid, cold, electricity or fire.'),
    R('ur', 'Ur-, Diacritic Rune of Intensity', 'Ur-, Runa Diacritica dell\'Intensità', 5, ['diacritic', 'magical'], 'a rune that deals damage',
        undefined, 'Invocation gains status bonus to damage equal to 2 + half your level.'),

    // ---- Level 9 ----
    R('astillu', 'Astillu, Rune of Submersion', 'Astillu, Runa dell\'Immersione', 9, ['magical', 'water'], 'creature',
        'Breathe underwater; swim Speed = land Speed or 30 ft (higher); no water penalty to melee.', 'Swim up to 60 ft as a free action without triggering reactions.'),
    R('cruonign', 'Cruonign, Rune of Leeching', 'Cruonign, Runa del Risucchio', 9, ['death', 'magical', 'void'], 'slashing or piercing weapon',
        'Strikes deal +3 void damage; wielder gains temp HP equal to void damage dealt (1 round).', '30-ft cone, 4d10 void, basic Fortitude; wielder heals 12 if any damaged.', 'Level (+2): extra void +1, invocation +1d10, healing +3.'),
    R('feikris', 'Feikris, Rune of Gravity', 'Feikris, Runa della Gravità', 9, ['arcane'], 'creature wearing armor',
        '+2 status bonus to Athletics; Disarm/Grapple/Reposition/Shove/Trip up to two sizes larger (three if legendary).', 'Creatures in a 15-ft emanation: Fortitude or pulled 5 ft (10 on crit fail).', 'Level (17th): bonus +3.'),
    R('germantria', 'Germantria, Rune of Partnership', 'Germantria, Runa della Collaborazione', 9, ['magical'], 'creature',
        'While within 1 mile, bearer takes half HP damage and you take the rest (no resistances).', 'Both you and the bearer regain 20 HP; link severed.', 'Level (+2): healing +5.'),
    R('ichelsu', 'Ichelsu, Rune of Observation', 'Ichelsu, Runa dell\'Osservazione', 9, ['occult'], 'creature',
        'See the unseen and all-around vision (cannot be flanked).', 'Eyes attach to creatures in a 20-ft emanation: invisible become concealed, concealed become not concealed (2 rounds).'),
    R('jurroz', 'Jurroz, Rune of Dragon Fury', 'Jurroz, Runa della Furia del Drago', 9, ['magical'], 'creature',
        'Enemies that Strike or Steal from the bearer become off-guard 1 round.', 'Free action: Fly up to 60 ft toward an enemy that harmed you; off-guard if you end adjacent.'),
    R('kojastri', 'Kojastri, Rune of Insulation', 'Kojastri, Runa dell\'Isolamento', 9, ['arcane'], 'armor',
        'Resistance 4 to chosen cold/electricity/fire; attackers touching bearer take 2 of that type.', 'A creature that has the wearer engulfed, grabbed, restrained or swallowed whole takes 8d4 chosen damage, basic Reflex vs class DC; on a failure it releases the wearer.', 'Level (+2): resistance and passive +1, invocation +2d4.'),
    R('oraloq', 'Oraloq, Rune of Inarticulateness', 'Oraloq, Runa dell\'Inarticolazione', 9, ['magical', 'mental'], 'creature',
        'Linguistic actions or non-subtle spells need a DC 5 flat check or are lost.', 'Will save or 20 mental damage (double on crit fail) the first time bearer uses language/casts non-subtle spell.', 'Level (+2): invocation +5.'),
    R('piteregrin', 'Piteregrin, Rune of Transposition', 'Piteregrin, Runa della Trasposizione', 9, ['magical'], 'creature',
        'Single action: swap places with a willing rune-bearer within 15 ft.', 'Bearer and adjacent Large-or-smaller creatures are teleported within a 15-ft emanation (unwilling: Will vs class DC).'),
    R('trolistri', 'Trolistri, Rune of Forlorn Sorrow', 'Trolistri, Runa del Dolore Struggente', 9, ['arcane', 'emotion', 'mental'], 'creature',
        'Enemies within 20 ft treat spaces toward the bearer as difficult terrain.', 'Enemies in a 15-ft emanation: Will or slowed 1 (2 on crit fail) for 1 round; then immune 1 hour.'),
    R('ulgatus', 'Ulgatus, Rune of Restraint', 'Ulgatus, Runa della Moderazione', 9, ['magical'], 'armor',
        'Flat DC 15 check to avoid gaining/increasing drained, enfeebled, sickened; goes dormant 10 min on success.', 'Resistance 10 to critical hits for 1 minute.', 'Level (17th): flat DC 10, resistance 20.'),
    R('yudici', 'Yudici, Rune of Remonstrance', 'Yudici, Runa del Rimprovero', 9, ['aura', 'divine', 'magical'], 'shield',
        'While raised: 10-ft aura, allies +1 circumstance bonus to AC.', 'Shield regains 40 HP; allies in the aura get +1 status to attack rolls and skill checks 1 round.', 'Level (+3): shield HP +10.'),

    // ---- Level 13 diacritics ----
    R('eck', 'Eck-, Diacritic Rune of Phantasma', 'Eck-, Runa Diacritica della Fantasmagoria', 13, ['diacritic', 'magical'], 'a rune that deals damage',
        undefined, 'Base damage becomes spirit; adjacent enemies of the bearer take 1d8 persistent spirit.', 'Level (17th): persistent +1d8.'),
    R('inth', 'Inth-, Diacritic Rune of Corruption', 'Inth-, Runa Diacritica della Corruzione', 13, ['diacritic', 'divine', 'unholy'], 'a rune',
        'Base rune and its damage gain unholy; holy bearer is enfeebled 2.', 'Target also takes 2d4 persistent fire.', 'Level (+2): persistent +2d4.'),
    R('nesh', 'Nesh-, Diacritic Rune of Contingency', 'Nesh-, Runa Diacritica della Contingenza', 13, ['diacritic', 'magical'], 'a rune',
        undefined, 'Choose a trigger (as Ready); when met, Invoke the base rune as a reaction.', 'Only one at a time; 10 minute lockout after use.'),
    R('sar', 'Sar-, Diacritic Rune of Righteousness', 'Sar-, Runa Diacritica della Rettitudine', 13, ['diacritic', 'divine', 'holy'], 'a rune',
        'Base rune and its damage gain holy; unholy bearer is enfeebled 2.', 'Target is also drained 1.'),

    // ---- Level 17 ----
    R('aiuen', 'Aiuen, the Elf-Gate Key', 'Aiuen, la Chiave della Porta Elfica', 17, ['arcane', 'teleportation'], 'creature',
        'Once per turn, when Striding, bearer can teleport a distance equal to its Speed instead.', 'Teleport the bearer adjacent to any of your other runes on the same plane (unwilling: max 60 ft, Will vs class DC).'),
    R('ochygholl', 'Ochygholl, the Poisoned Star', 'Ochygholl, la Stella Avvelenata', 17, ['magical'], 'creature',
        'Bearer is doomed 1; allies starting their turn adjacent to it are doomed 1 for 1 round. A doomed creature takes 10 mental damage the first time each round it makes an attack roll or skill check.',
        'A meteor falls on the bearer: 3d10 bludgeoning in a 10-ft burst centered on a corner of its space (basic Reflex), then 8d6 fire in a 40-ft burst from the same corner (basic Reflex). Has the death trait against doomed creatures.'),
    R('rovan', 'Rovan, Seal of the Dead Vault', 'Rovan, il Sigillo della Cripta dei Morti', 17, ['divine', 'earth'], 'creature',
        'Bearer takes -20 ft land Speed and -40 ft other Speeds.', 'Incapacitation: permanent difficult terrain in 10 ft; Fortitude save: success slowed 1 for 1 round, failure slowed 2 for 1 round, crit fail restrained+blinded in an earth sphere (also slowed 2 while restrained; petrified if not free in 3 rounds); bearer then immune to your Rovan runes 24 h.'),
    R('xinsala', 'Xinsala, the Well of Virtues', 'Xinsala, il Pozzo delle Virtù', 17, ['magical'], 'an unoccupied square',
        '30-ft aura: you and allies get +1 status to AC and saves vs magic, resistance 10 to magical damage.', 'Heals creatures in the area for 70 HP total (you divide it); you and allies get +20 ft status to Speeds and quickened 1 round (Stride/Strike only).'),
];

const UNIQUE_DIACRITICS = new Set(['av', 'per', 'sun', 'nesh']);
for (const r of RUNESMITH_RUNES) if (UNIQUE_DIACRITICS.has(r.id)) r.uniqueApplied = true;

export function getRuneById(id: string): RunesmithRune | undefined {
    return RUNESMITH_RUNES.find(r => r.id === id);
}

/** Look up by id or by exact name (case-insensitive); used to resolve legacy free-text repertoire entries. */
export function findRune(idOrName: string): RunesmithRune | undefined {
    const k = idOrName.trim().toLowerCase();
    return RUNESMITH_RUNES.find(r => r.id === k || r.name.toLowerCase() === k);
}

/** Runes a character of the given level may add (rune level <= character level). */
export function getRunesAvailableAtLevel(level: number): RunesmithRune[] {
    return RUNESMITH_RUNES.filter(r => r.level <= level);
}

/** Diacritic runes are applied to a base rune, so they can't be etched/traced alone; helper for the UI. */
export function isDiacriticRune(idOrName: string): boolean {
    return !!findRune(idOrName)?.diacritic;
}
