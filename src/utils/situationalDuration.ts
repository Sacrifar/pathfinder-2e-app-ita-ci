import { getFeatById } from '../data/pf2e-loader';
import { isStanceToggle } from './stanceState';
import { getEffectLibrary } from '../data/effectLibrary';
import { getProgressionValue } from '../data/classAbilityProgressions';
import { endsWithRest } from './compositionDuration';
import { foundrySlug } from './foundrySlug';
import { FEATHERLIGHT_FLETCHING_PREFIX } from './rangeToggles';
import { STRIKE_TRAIT_TOGGLES } from './strikeTraitToggles';
import { MANUAL_RULE_PREFIX } from './manualRuleKey';

// Also consumed by the turn clock. Keep its explicit deadlines separate from one-shot switches.
export const UNTIL_END_OF_TURN_ITEM_TOGGLES: readonly string[] = ['grow-icicles', 'stoke-flames', 'electrify', 'living-fortification', 'living-fortification-parry', 'snipers-aim'];
export const UNTIL_START_OF_TURN_TOGGLES: readonly string[] = [
    'raise-haft',
    ...['amulet', 'censer', 'lantern', 'weapon'].map(id => `self:effect:intensify-${id}`),
    'self:effect:extravagant-parry',
    'self:effect:meddling-futures-wanderer',
    'self:effect:tempest-metal',
];

/** Lifetime of the switch, not the frequency of the action or its saved choice.
 * "turn" includes a single trigger, check or Strike. Conditions have their own rest rules. */
export type SituationalDuration = 'turn' | 'minutes' | 'encounter' | 'daily' | 'permanent' | 'world';

const durations = new Map<string, SituationalDuration>();
function declare(duration: SituationalDuration, atoms: string[], effects: string[]) {
    for (const atom of atoms) durations.set(atom, duration);
    for (const slug of effects) durations.set('self:effect:' + slug, duration);
}

// Situations without a timer of their own. The second list in each group uses self:effect: slugs.
declare('turn', [
    'abyssal-corruption', 'ageless-patience', 'agile-hand-penalty', 'analyze-weakness', 'archers-aim', 'bashing-charge',
    'benefactors-wings', 'bismuth-armor', 'bitter-taste-of-betrayal', 'blade-crimson-oath', 'blade-of-law',
    'blast-tackle', 'blessed-counterstrike', 'blessed-sentinel', 'bone-missile', 'breath-unleashed', 'bullet-split',
    'bullseye', 'burn-out-of-time', 'chimera-flail:charging-horns', 'chimera-flail:stride-half', 'clobber',
    'coiling-chain', 'commitment-to-justice', 'coral-detoxification', 'cornered-animal',
    'crimson-fulcrum-lens-strike', 'crossbow-crack-shot', 'crossbow-terror', 'crushing-embrace',
    'death-from-above-eternal-legend', 'death-roll', 'demolish-defenses', 'destined-victory', 'devils-bargain',
    'dismounting-strike', 'double-shot', 'double-slice-second', 'dragon-turtle-plate', 'dragons-flight',
    'dual-finisher-second', 'duelists-edge', 'duos-aim', 'electrogenesis', 'empathic-emissary', 'endure-deaths-touch', 'envenom-strike',
    'evanescent-wings', 'expanded-splash', 'fatal-shot', 'favorable-winds', 'feeding-frenzy', 'fiendish-brand',
    'fiendish-teleportation', 'fiendwarding-tattoo', 'fierce-grasp', 'final-horizon', 'final-shot',
    'finish-their-story', 'fledgling-flight', 'flesh-wound', 'flying-tackle', 'folding-drums-emanation',
    'forge-blessed-shot', 'fortunes-favor', 'green-dash', 'gremlin-flight', 'grievous-blow', 'grudge-strike',
    'guarded-movement', 'hamstringing-strike', 'heaven-rains-an-ending', 'hell-lancer-shot', 'hit-the-dirt', 'horned-hand-rest',
    'hunters-aim', 'hydraulic-maneuvers', 'idol-threat', 'illusory-thrash', 'incorporeal-shot', 'incredible-aim',
    'incredible-improvisation', 'interrogate', 'ironblood-surge', 'ivy-playhouse-strike', 'lead-by-example',
    'lightning-rod-resistance', 'looking-through-sight', 'make-a-wish', 'overwhelming-harm', 'phantom-charm',
    'pierce-the-eye', 'pivot-strike', 'prayer-attack', 'proud-nail', 'reaction:movement', 'reactive-resilence',
    'recharging-flurry-reduced-map', 'rejoin-in-flight', 'release-me', 'ring-of-torag', 'rip-and-tear', 'same-action',
    'scamper', 'scapular-crit-immunity', 'scapular-resist-all', 'screaming-pinion-transcendent-shot',
    'seeking-through-scope', 'self:timely-dodge', 'serpents-kiss', 'shadowpiercing-charge', 'slayers-strike',
    'soaring-flight', 'spirit-of-the-blade', 'spirit-warrior-spirit-damage', 'spiritual-strike',
    'stab-and-blast', 'stalwart-chant', 'sticky-bomb', 'stone-blows', 'strangle', 'strategic-repose', 'suplex',
    'swaggering-initiative', 'sworldlord-exile', 'tail-spin', 'take-cover', 'take-flight', 'take-wing', 'talent-envy',
    'tear-teeth', 'thermal-eruption', 'titan-swing', 'touch-focus', 'trailblazing-stride', 'trailwarding-tattoo', 'triangle-shot',
    'triggerbrand-salvo', 'tumbling-theft', 'tut-tut', 'twin-venom-strike', 'twitchy-initiative', 'unexpected-strike',
    'unstable-state', 'vicious-swing', 'void-siphon', 'wand-of-widening', 'warding-tattoo', 'wavewarding-tattoo',
    'watch-this', 'winglet-flight', 'alchemist:expanded-splash', 'perfected-form',
    'entity-is-aiding', 'lieutenants-sash', 'one-with-the-spirits-damage', 'finisher:dual',
], [
    'monster-warden-ac', 'monster-warden-save', 'esoteric-warden', 'esoteric-warden-critical-success',
    'tome-adept', 'champions-resistance', 'inhale-exhale',
    'aloof-firmament-leap', 'anchored', 'avert-gaze', 'bind-heroic-spirit', 'bony-barrage', 'cardinal-guardians',
    'champions-extra-damage', 'channeled-protection', 'channeled-protection-7th', 'defensive-stratagem',
    'deitys-protection', 'divine-weapon', 'divine-weapon-opposed', 'dueling-parry', 'exalted-reaction-desecrator',
    'force-of-nature-silver-damage', 'klingegeist', 'liberating-dive', 'muscle-barrier', 'oath-of-the-slayer-double',
    'parry', 'pennant-of-victory', 'raise-a-shield', 'raise-a-tome', 'raise-symbol', 'relinquish-control',
    'relinquish-control-save', 'return-unto-runes', 'sanctify-armament', 'seer-defense', 'selfish-shield',
    'shield-of-faith', 'smite', 'smite-master', 'smite-opposed', 'smite-opposed-master', 'spell-parry',
    'spirit-walk-first-turn', 'touch-of-the-moon:2', 'touch-of-the-moon:3', 'touch-of-the-moon:4',
    'twofold-tine-intensified', 'unleash-psyche',
    'meddling-futures-wanderer',
    'tempest-metal',
]);

declare('minutes', [
    'briny-beverage', 'chimera-flail:bursting-breath-used', 'chimera-flail:charging-horns-used',
    'chimera-flail:pouncing-whirl-used', 'ideaform', 'janns-prism', 'kin-hunter', 'overdrive-fire-damage',
    'resolute-mind-wrap-shield-thoughts', 'righteous-resistance', 'sparkshade-parasol',
    'vessels-form', 'ghoul-satiated', 'ghoul-fully-satiated', 'lit-fire-poi', 'lit-torch', 'spell-trickster:agile-hand',
    'alchemist:bestial-physique', 'alchemist:juggernaut-physique', 'alchemist:quicksilver-physique',
], [
    'animal-feature-claws', 'animal-feature-jaws', 'bard-composition', 'bestial-mutagen-greater',
    'bestial-mutagen-lesser', 'bestial-mutagen-major', 'bestial-mutagen-moderate', 'bickering-family',
    'channel-divine-spark', 'dragons-rage-wings', 'elemental-form', 'embodiment-of-battle', 'figment', 'fly-on-shadowed-wings',
    'furnace-form', 'harvest-blood', 'juggernaut-mutagen-greater', 'juggernaut-mutagen-lesser',
    'juggernaut-mutagen-major', 'juggernaut-mutagen-moderate', 'knowledge-is-power', 'overdrive-critical-success',
    'overdrive-failure', 'overdrive-success', 'plant-form', 'rise-up', 'sanguine-evasion',
    'song-of-glorious-invocation', 'spell-protection-array', 'starlit-transformation', 'unlimited-ghost-flight',
    'untamed-form', 'vapor-form', 'wind-seeker-form',
]);

declare('encounter', [
    'innate-state:curse-maelstrom', 'sanguine-mastery', 'telekinetic-slip',
    'guards-fury-adjacent', 'hunker-down', 'target:effect:taunt:{actor|signature}', 'vow-of-mortal-defiance',
], [
    'arcane-cascade', 'come-and-get-me', 'crowned-in-tempests-fury', 'desperate-wrath', 'enforce-oath',
    'mimic-protections', 'channel-draconic-essence',
    'enforce-oath-others', 'giants-stature', 'jesters-gambol', 'panache', 'rage', 'titans-stature',
]);

declare('daily', [
    'demon-hunter', 'splithead-bow-healing', 'used-elemental-form',
], [
    'hunt-prey',
]);

declare('permanent', [
    'winged-warrior-dedication-fly-bonus',
    'blast-resistance-adjustment', 'ceremony-of-growth', 'commanders-banner', 'oath-of-the-avenger',
    'strength-of-the-eight-legions', 'vengeful-oath',
], [
    'champions-aura', 'eternal-blessing', 'marshals-aura',
]);

declare('world', [
    'large-weapon:no-clumsy', 'multisensory-mask', 'unstable-malfunction',
    'agile-shield-grip', 'analyze-idiolect', 'animal-call', 'bioluminescent-stripes', 'boarding-party',
    'bomb-attached', 'bomb-launcher', 'bored-weapon', 'buoyant-buckle', 'can-clearly-identify-the-stars',
    'canopy-predator', 'chelaxian-scion', 'clandestine-cloak', 'close-formation', 'concealed-holster',
    'confabulator-instrument', 'crystal-hazard', 'curse-marked:cursed', 'devil-in-disguise', 'dire-growth',
    'discern-weather', 'environment:severe-cold', 'expanded-buckler',
    'fascinate-outdoors-in-bright-sun', 'fey-dragonet-wing-color', 'field-guide', 'fiend-eternal',
    'fighters-fork:fluid-length', 'fleshwarp-researcher', 'grasping-reach',
    'has-sarangay-head-gem', 'headbands-of-translocation', 'heart-of-earth-tremorsense', 'held-object',
    'high-contrast-goggles', 'hunters-bow-extra-dice', 'implement-held', 'in-the-chair', 'insulted-weapon',
    'jousting-mount', 'know-the-beat', 'lawbringers-lasso', 'lighting:darkness',
    'lighting:dim-light', 'lumber-lords-axe-fungus-plant', 'mageslayer',
    'manipulate-soul', 'near-the-ocean', 'nighttime-with-visible-moon', 'observe-mirror', 'observe-sky',
    'obsidian-goggles-greater', 'obsidian-goggles-major', 'on-all-fours',
    'pack-attack', 'palatine-strike', 'playing', 'playing-conductors-instrument', 'receive-prayers', 'reveal-beasts',
    'rope-runner', 'seek-the-hidden-glyphs', 'self:battle-scars', 'self:flanking',
    'soaring-dynamo', 'spider-lily-tattoo', 'student-of-the-canon', 'superior-catch-pole', 'sure-step-crampons',
    'target-bears-rune', 'target:forebear', 'target:necromancer', 'target:negative-healing', 'target:oathbow',
    'telluric-power', 'terrain:dreamlands', 'terrain:forest', 'terrain:moonlight', 'toppling-dance', 'trap-finder',
    'tricksterbane-oath', 'unassuming-laborer', 'vernais-ire', 'walking-cauldron-walking', 'web-hunter-same-object',
    'wielding-your-staff', 'winters-embrace',
], [
    'blazing-banner', 'blazing-banner-greater', 'blazing-banner-major', 'cover-vs-ranged', 'dawnfire-beacon-major',
    'deteriorated', 'favored-terrain-plains',
    'follow-the-expert', 'hexwise-banner', 'hexwise-banner-major', 'knaves-standard',
    'knaves-standard-greater', 'knaves-standard-major', 'lantern-aura', 'ranger-prey-crit-spec', 'undersea-privateer',
    'ultimatum-of-liberation',
    'personal-antithesis', 'pursue-a-lead', 'regalia-aura', 'sacred-defender-opposed',
    'shadowpiercer', 'spirit-walk-exploration', 'ursine-avenger-form', 'worm-form',
]);

/** Unknown atoms survive a load (including custom packs). The panel guard rejects unclassified catalog rows. */
export function situationalDuration(atom: string, level = 1): SituationalDuration | undefined {
    if (atom.startsWith('off:')) return situationalDuration(atom.slice(4), level);
    if (isStanceToggle(atom)) return 'encounter';
    // Manual predicates and saved selections describe the context, not a timed activation.
    if (atom.startsWith(MANUAL_RULE_PREFIX) || /^(self:condition:|change-shape:|dynamo-config:|chimera-flail:head:|alchemist:mutagen-tier:|(?:second-)?blood-magic:)/.test(atom)) return 'world';
    if (atom.startsWith(FEATHERLIGHT_FLETCHING_PREFIX)) return 'minutes';
    if (atom === 'wings-of-bone-and-sinew') return getProgressionValue<SituationalDuration>(atom, level);
    if (UNTIL_START_OF_TURN_TOGGLES.includes(atom) || UNTIL_END_OF_TURN_ITEM_TOGGLES.includes(atom)
        || STRIKE_TRAIT_TOGGLES.some(t => t.singleUse && t.slug === atom)) return 'turn';

    const slug = atom.replace(/^self:effect:/, '');
    const feat = getFeatById(slug);
    const declared = durations.get(atom);
    if (declared) return declared;
    if (feat?.actionType === 'reaction') return 'turn';
    if (slug !== atom) {
        const effect = getEffectLibrary().find(d => foundrySlug(d.name) === slug);
        if (effect && endsWithRest(effect)) {
            if (effect.duration?.endsWith(' encounter')) return 'encounter';
            return / (rounds?|turn-start)$/.test(effect.duration ?? '') ? 'turn' : 'minutes';
        }
    }
    return undefined;
}

export function endsOnLongRest(atom: string, level: number): boolean {
    // Daily activations expire at preparations. Keep the chosen demon and other saved picks.
    if (atom.startsWith('off:')) return endsOnLongRest(atom.slice(4), level);
    if (atom === 'self:effect:hunt-prey' || atom === 'used-elemental-form' || atom === 'splithead-bow-healing') return true;
    const duration = situationalDuration(atom, level);
    return duration === 'turn' || duration === 'minutes' || duration === 'encounter';
}
