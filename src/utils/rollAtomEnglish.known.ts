/**
 * Condizioni «solo se» il cui testo italiano è il ripiego dallo slug inglese (controllo: rollAtomEnglish.test.ts).
 * È un elenco che si può solo accorciare: chi traduce una condizione (rollAtomWordsIt.ts, o una voce nei dizionari) la toglie da qui.
 * Non tutte arrivano a schermo: il controllo legge ogni regola che potrebbe mostrarle. Una riga per atomo, senza «not:».
 */
const list = (atoms: string): string[] => atoms.trim().split(/\s+/);

/**
 * Parole (non atomi) che a schermo si scrivono così anche in italiano: parole uguali nelle due lingue, nomi propri e nomi che il glossario
 * lascia in originale (balisse, tennin, hryngar, strix, monitor). I numeri li riconosce il controllo.
 */
export const SAME_WORDS: ReadonlySet<string> = new Set([
    'Agile', 'Arena', 'Bola', 'Magma', 'Opera', 'Requiem',
    'Balisse', 'Hryngar', 'Monitor', 'Strix', 'Tennin', 'Xyloshi',
    'Djezet', 'Inubrix', 'Noqual', 'Siccatite',
    'Asura', 'Goblin', 'Kaiju', 'Kami', 'Linnorm', 'Nindoru', 'Rakshasa', 'Sakhil', 'Tane', 'Troll', 'Uniila',
    'Droskar', 'Pharasma', 'Urgathoa', 'Zon Kuthon',
    'Coarti', 'Levaloch', 'Sarglagon', 'Vordine', 'Brimorak', 'Kithangian', 'Vloriak', 'Lacridaemon', 'Leukodaemon', 'Meladaemon',
]);

/** Da tradurre (nomi da proporre) */
export const UNTRANSLATED_ATOMS = list(`
aberrant-form:ofalth aberrant-form:otyugh action:antenna-disarm action:breath-weapon action:detect-haunt
action:detect-incorporeal-undead action:disbelieve action:frightful-presence action:gambling action:implant-graft action:navigate
action:pull action:sudden-charge action:swarming-bites action:swarming-stings alchemist-goggles-failure
alternate-amp angel-form:choral animal-feature:claw animal-feature:jaws
arcane-cascade-damage:weapon-damage artifex-telluria ascended-celestial-will attribute:str:mod awakening:titan-swing:bleed
background-variant:family:bickering bastardhall-topic beastmasters-sigil:beastmasters-sigil
beastmasters-sigil:beastmasters-sigil-greater beastmasters-sigil:beastmasters-sigil-major being-watched
blessing-of-defiance-save:fortitude blessing-of-defiance-save:reflex bolts-of-starlight bomb-attached bomber-advanced-vials
celestial-privilege chaplains-cudgel:bow-to-a-higher-power chaplains-cudgel:two-action-spell
check:statistic:base:esoteric-lore check:statistic:base:occultism check:statistic:perception check:total:delta check:total:natural:1
chirurgeon-greater-field-discovery claim-ignorance coiling-chain coloration-matches cosmic-form:moon cosmic-form:sun
creature-of-myth:baleful-body crushing-embrace dance-of-intercession:1 dance-of-intercession:2 dealWithGardenOfDeath
deplorable-influences devouring-dark-form:cave-worm dice:slug:base dice:slug:mindshift dice:slug:slingers-precision-firearm
disguise:human-self disguise:non-strix dismiss-funeral-flames diverse-mystery:spray-of-stars dragon-form:bog dragon-form:brine
dragon-form:rime dragon-form:sea dragon-form:underworld dragon-form:vizier
eagle-wing:in-the-air emblazon-energy:domain:no emblazon-energy:domain:yes emotional-catharsis:joy emotional-catharsis:love
enlarge:huge enlarge:large entertain environment:spiritual-disturbance environmental-hazard eutropia-supporter
exemplar-spirit-damage expanded-buckler feature:draconic-benefactor fey-form:elanax fey-form:unicorn fey-influence:unicorn
fiendwarding-tattoo finisher:bleeding finisher:illimitable finisher:lethal finisher:perfect flaming-star:flaming-star-greater
flaming-star:flaming-star-major fully-flighted:2 gem-twist gourd-head grim-sandglass:grim-sandglass-greater
grim-sandglass:grim-sandglass-major guided-by-the-stars:skill-check haggle hands-free hands-free:but-really harrow-omen:books
harrow-omen:crowns harrow-omen:hammers harrow-omen:keys hireling hit:second-in-round hit:third-in-round horned-hand-rest hp-percent
hunker-down ideaform illusory-thrash in-the-chair item:base:alchemical-bomb item:base:jaws
item:damage:category:physical item:damage:type:bleed item:hands-held:1 item:proficiency:rank item:reload:0
item:slug:elixir-of-life-greater item:slug:elixir-of-life-lesser item:slug:elixir-of-life-major item:slug:elixir-of-life-minor
item:slug:elixir-of-life-moderate item:slug:elixir-of-life-true item:slug:falling-star item:slug:flurry-of-claws
item:slug:irongut-jaws item:slug:lay-on-hands item:slug:razortooth-jaws item:tag:amped item:tag:hungerseed-horns
item:tag:mindshifted item:tag:psi-cantrip item:thrown-melee item:trait:posion item:type:action item:type:feat item:usage:hands:1
item:usage:hands:2 jolt-coil:jolt-coil-greater jolt-coil:jolt-coil-major lantern-implement-bonus light:bright light:dim
lightning-rod-resistance lit-torch locate-food-or-drink looking-through-sight map:increases mapped-area medics-armband
mindshift:add-remove-energy monastic-archer:half-increment monstrosity-form:cave-worm monstrosity-form:phoenix
mutate-weapon-bonus:accuracy navigate-water numerical observe-mirror observe-sky on-all-fours one-with-the-spirits-damage
ooze-form:black-pudding ooze-form:gray-ooze ooze-form:ochre-jelly origin:tag:agent-of-tanglebriar origin:trait:terrain
paragon-tome-initiative parent:tag:adept-benefit parent:tag:greater-blazing-banner parent:tag:greater-knaves-standard
parent:tag:major-blazing-banner parent:tag:major-hexwise-banner parent:tag:major-knaves-standard
phantasmal-doorknob:phantasmal-doorknob-greater phantasmal-doorknob:phantasmal-doorknob-major
pickled-demon-tongue:pickled-demon-tongue-greater pickled-demon-tongue:pickled-demon-tongue-major playing
playing-conductors-instrument polished-demon-horn:polished-demon-horn-greater polished-demon-horn:polished-demon-horn-major
precision-hunters-edge:second-hit precision-hunters-edge:third-hit reaction:movement rime-crystal:rime-crystal-greater
rime-crystal:rime-crystal-major roar-of-the-dragon-area same-action sanguine-fang:sanguine-fang-greater
sanguine-fang:sanguine-fang-major scapular-crit-immunity scapular-resist-all seasonal-boon secret-doors-or-traps
seeking-through-scope self:condition:cursebound:4 self:cover-level:greater-prone
self:type:npc sense:precise serpents-kiss servers-stew-language shisk-quills shovel-mode sinous-recorder
slayers-stone:fungus-and-plant soothing-tonic:soothing-tonic-greater soothing-tonic:soothing-tonic-lesser
soothing-tonic:soothing-tonic-major soothing-tonic:soothing-tonic-moderate spiny-lodestone:spiny-lodestone-greater
spiny-lodestone:spiny-lodestone-major spirit-of-the-beast:insight spirit-of-the-beast:might spirit-of-the-beast:swiftness
spirit-rage storytelling strength-of-the-eight-legions sweet-breath swimming-animal:water-dwelling target-bears-rune
target:absalom-politician target:adventurer target:audible target:convict target:forebear target:foreign-quarter
target:freelance-adventurer target:graycloak target:harbor-guard target:high-rank-criminal target:learned-guard target:level:17
target:lotus-guard target:mark:champions-extra-damage target:mark:devise-a-stratagem target:mercenary target:mode:living
target:muckrucker target:native-darklands target:not-from-universe target:physically-menaced target:post-guard
target:previously-smelled target:priest target:range-increment target:ship-captain target:sleepless-suns target:tag:dryad
target:tag:honors-flood-truce target:tag:nobility target:tag:politician target:token-guard target:trait:contruct
target:trait:enchanted target:within-30 taste tell-truth
thorn-triad:thorn-triad-greater thorn-triad:thorn-triad-major time-curse-defend-against trailwarding-tattoo
trinity-geode:trinity-geode-greater trinity-geode:trinity-geode-major troll-plagued-community two-hand-d10 two-hand-d12 two-hand-d6
two-hand-d8 unexpected-strike unstable-state used-diverse-mystery vernais-ire voice-only wavewarding-tattoo wooden-rage
worm-form:purple-worm
`);
