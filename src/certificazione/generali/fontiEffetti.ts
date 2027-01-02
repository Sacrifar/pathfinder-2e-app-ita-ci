import { readFileSync } from 'node:fs';
import type { Grezzo } from '../dati/grezzi';

// Perimetro di consegna fd74e2b06, fissato una volta per nome di file.
// Un'aggiunta alla libreria richiede di verificare e includere qui il nuovo
// sorgente. ID, nomi e regole sono letti dai singoli JSON, senza l'indice UI.
const pacchetti: [string, string][] = [
    ['spell-effects/spell-effect-', `
        adapt-self-darkvision adapt-self-swim adaptive-ablation agile-feet albatross-curse-critical-failure
        albatross-curse-failure ancestral-form angelic-wings anointed-ground arcane-countermeasure armor-of-bones
        athletic-rush bathe-in-blood battlefield-persistence benediction bit-of-luck bless blessing-of-defiance
        blood-ward bottle-the-storm call-the-ten call-to-arms canopy-crawler charged-javelin-attacker
        chromatic-armor clinging-ice conductive-weapon courageous-anthem cutting-eye dancing-shield darkened-sight
        darkvision darkvision-24-hours death-ward discern-secrets discomfiting-whispers domoras-defense downpour
        dragon-wings draw-the-lightning dutiful-challenge elemental-betrayal elemental-motion elemental-sheath
        embrace-nothingness embrace-the-pit endure enduring-might energy-absorption energy-aegis enlarge
        entreat-spirit euphoric-renewal extract-poison face-in-the-crowd faerie-dust-critical-failure
        faerie-dust-failure false-vitality fire-shield flame-barrier fleet-step flicker fly forbidding-ward
        forge-critical-failure frenzied-revelry frenzied-revelry-critical funeral-flames
        garden-of-death-critical-success garden-of-healing gecko-grip ghostly-shift glass-shield
        guided-introspection helpful-reload heroism hidden-mind hidebound hyperfocus ill-omen illusory-disguise
        illusory-shroud imitate-fauna incendiary-ashes-failure incendiary-ashes-success infectious-enthusiasm
        inspire-heroics-courage-2 inspire-heroics-courage-3 inspire-heroics-defense-2 inspire-heroics-defense-3
        inspire-heroics-strength-2 inspire-heroics-strength-3 keen-smell leaden-steps life-boost lifelink-surge
        lift-natures-caul-bonus loremasters-etude magic-hide magics-vessel magics-vessel-resistance
        malignant-sustenance mountain-resilience musical-accompaniment nymphs-token oaken-resilience
        oaken-resilience-arboreals-revenge outcasts-curse-failure outcasts-curse-success pact-broker phoenix-ward
        physical-boost precious-gleam prismatic-armor protect-companion protection protective-wards
        protectors-sphere rallying-anthem rapid-retreat regenerate reinforce-eidolon repel-metal resist-energy
        return-the-favor river-carving-mountains roar-of-the-dragon safeguard-secret sages-curse-failure
        sages-curse-success sand-form sepulchral-mask serrate share-vision shield shillelagh song-of-strength
        soothe speaking-sky spirit-of-the-beast spiritual-renewal sting-of-the-sea stoke-the-heart
        stormwind-flight stumbling-curse suns-fury sure-strike tailwind take-its-course-affliction-help
        take-its-course-affliction-hinder tempest-form tempest-touch tempt-fate thermal-stasis threefold-limb-ice
        touch-of-the-moon trade-death-for-life travelers-transit triple-time true-target unblinking-flame-aura
        unbreaking-wave-barrier untwisting-iron-pillar unusual-anatomy valiant-anthem vapor-form
        vision-of-weakness warping-pull weapon-surge wind-jump wish-twisted-form-failure wish-twisted-form-success
        word-of-truth zealous-conviction`],
    ['equipment-effects/effect-', `
        ablative-armor-plating-greater ablative-armor-plating-lesser ablative-armor-plating-major
        ablative-armor-plating-moderate ablative-armor-plating-true aeon-stone-black-pearl
        aeon-stone-resonance-amplifying aeon-stone-resonance-pearly-white-spindle ankhrav-carapace
        applereed-mutagen-greater applereed-mutagen-lesser applereed-mutagen-moderate
        arboreals-revenge-speed-penalty architects-pattern-book beastmasters-sigil-ranged-weapon
        belt-of-the-five-kings-allies belt-of-the-five-kings-wearer bendy-arm-mutagen-greater
        bendy-arm-mutagen-lesser bendy-arm-mutagen-major bendy-arm-mutagen-moderate bestial-mutagen-greater
        bestial-mutagen-lesser bestial-mutagen-major bestial-mutagen-moderate blast-boots-major blaze
        boots-of-elvenkind bottled-omen boulderhead-bock bracelet-of-dashing catch-pole chatterer-of-follies
        cheetahs-elixir-greater cheetahs-elixir-lesser cheetahs-elixir-moderate cloak-of-the-bat clockwork-cloak
        cloud-buns cloud-buns-greater codex-of-destruction-and-renewal cognitive-mutagen-greater
        cognitive-mutagen-lesser cognitive-mutagen-major cognitive-mutagen-moderate commandants-scabbard
        commanding-draw conduct-energy darkvision-elixir-greater darkvision-elixir-lesser
        darkvision-elixir-moderate dawnfire-beacon-major deadweight-mutagen-greater deadweight-mutagen-lesser
        deadweight-mutagen-major deadweight-mutagen-moderate deadweight-snare-failure-critical-failure
        deadweight-snare-success defense-of-liberty demon-dust-stage-1 demon-dust-stage-2 discord-fulu
        dragonscale-amulet drake-rifle-cold drakeheart-mutagen-greater drakeheart-mutagen-lesser
        drakeheart-mutagen-major drakeheart-mutagen-moderate drop-of-convergent-waters drowsy-sun-eye-drops
        energized-cartridge energizing-rune energy-mutagen-greater energy-mutagen-lesser energy-mutagen-major
        energy-mutagen-moderate energy-robe-of-electricity energy-robe-of-fire euryale-curse-card
        eye-of-the-unseen fire-and-iceberg fire-and-iceberg-greater fire-and-iceberg-major flaming-star-weapon
        flask-of-fellowship force-shield forge-warden forgefathers-seal-stalwart-sacrifice gecko-potion
        ghost-fowl-porridge glittering-snare-critical-failure glittering-snare-failure glittering-snare-success
        grasping-snare grim-sandglass-weapon grindlegrub-steak grudgestone hand-chords hobbling-snare
        hydra-mutagen ichthyosis-mutagen immortal-bastion impossible-cake impossible-cake-greater
        impossible-cake-major iron-wine-weakness irondust-stew jacks-tattered-cape jolt-coil-weapon
        journeybread-power juggernaut-mutagen-greater juggernaut-mutagen-lesser juggernaut-mutagen-major
        juggernaut-mutagen-moderate krakens-guard leopards-armor lovers-gloves malleable-mixture-greater
        malleable-mixture-lesser mighty-counterweight oath-of-the-devoted obsidian-goggles ommatophoric-mutagen
        orchestral-brooch overconfident-facade pallesthetic-mutagen parry phantasmal-doorknob-weapon
        pickled-demon-tongue-weapon polished-demon-horn-weapon potion-of-flying-greater potion-of-flying-standard
        potion-of-swimming potion-of-swimming-greater preserved-moonflower prey-mutagen prey-mutagen-lesser
        prey-mutagen-moderate private-workshop-using-for-crafting quicksilver-mutagen-greater
        quicksilver-mutagen-lesser quicksilver-mutagen-major quicksilver-mutagen-moderate rainbow-vinegar-weakness
        rally-the-troops ride-them-down rime-crystal-weapon rolling-flight sairazul-blue sanguine-fang-weapon
        sanguine-mutagen-greater sanguine-mutagen-lesser sanguine-mutagen-major sanguine-mutagen-moderate
        sea-touch-elixir-greater sea-touch-elixir-lesser sea-touch-elixir-moderate serene-mutagen-greater
        serene-mutagen-lesser serene-mutagen-major serene-mutagen-moderate servers-stew shielding-salve
        silkspinners-shield-animated-strike silkspinners-shield-climb silvertongue-mutagen-greater
        silvertongue-mutagen-lesser silvertongue-mutagen-major silvertongue-mutagen-moderate
        skeptics-elixir-greater skeptics-elixir-lesser skeptics-elixir-moderate skinstitch-salve skyrider-sword
        slayers-stone slippers-of-spider-climbing soothing-tonic spiderfoot-brew-greater spiderfoot-brew-lesser
        spiderfoot-brew-moderate spiny-lodestone-weapon spun-cloud-blue spun-cloud-white stalwarts-ring
        static-muscular-relay static-snare stole-of-civility stone-body-mutagen-greater stone-body-mutagen-lesser
        stone-body-mutagen-moderate storm-chair stormbreaker-fulu succubus-kiss-stage-1 succubus-kiss-stage-2
        sulfur-bomb sun-orchid-poultice taldogis-badge talented-tap-shoes theatrical-mutagen-greater
        theatrical-mutagen-lesser theatrical-mutagen-major theatrical-mutagen-moderate therapeutic-snap-peas
        thorn-triad-weapon throne-card tremorsensors trinity-geode-weapon valorous-coin vanguards-shield
        wand-of-fey-flames war-blood-mutagen-greater war-blood-mutagen-lesser war-blood-mutagen-major
        war-blood-mutagen-moderate watery-form whispering-staff-ally wine-of-the-blood`],
    ['feat-effects/', `
        effect-aldori-parry effect-apparitions-enhancement effect-arcane-propulsion effect-armored-courage effect-ascend
        effect-ascended-celestial-nimbus effect-aura-junction-air effect-aura-junction-water
        effect-aura-of-despair effect-aura-of-life effect-aura-of-righteousness effect-benevolent-spirit-deck
        effect-bless-ally effect-blizzard-evasion effect-blood-and-spirit effect-born-to-the-trees effect-cat-nap
        effect-cavaliers-banner effect-celestial-armaments effect-celestial-armaments-allies
        effect-ceremony-of-protection effect-chaotic-spell effect-consume-energy-augment-strike effect-core-cannon
        effect-corpse-killers-defiance effect-corpse-killers-defiance-lower-level effect-curse-maelstrom-state
        effect-cyclonic-ascent effect-daydream-trance effect-defensive-instincts effect-devrins-cunning-stance
        effect-divine-invulnerability effect-divine-invulnerability-domain-spell effect-divine-wings
        effect-dueling-parry effect-emblazon-antimagic effect-emblazon-armament effect-emblazon-energy
        effect-energize-wings effect-enter-spirit-trance effect-expel-maelstrom-failure-or-critical-failure
        effect-expel-maelstrom-misfortune effect-expel-maelstrom-success effect-eye-of-the-arclords
        effect-flamboyant-cruelty effect-fortunate-blow effect-fresh-produce effect-geobukseon-retaliation
        effect-ghosts-in-the-storm effect-guardians-deflection effect-guide-the-timeline
        effect-guided-by-the-stars effect-guiding-words effect-helpful-tinkering effect-heralds-weapon
        effect-heroes-call effect-high-speed-regeneration-speed-boost effect-hungry-goblin
        effect-hydraulic-deflection effect-inspired-stratagem effect-inspiring-marshal-stance
        effect-invoke-defense effect-invoke-movement effect-invoke-offense effect-juvenile-flight
        effect-kindle-inner-flames effect-kishin-rage effect-lava-leap effect-left-hand-blood
        effect-life-giving-magic effect-lightning-armillary effect-living-for-the-applause effect-maidens-mending
        effect-marshals-aura effect-monarch-wings effect-mountain-stronghold effect-mutate-weapon
        effect-mythic-allies-circumstance-bonus effect-oceans-balm effect-one-with-the-spirits
        effect-ongoing-selfishness effect-orchards-endurance effect-overclock-senses effect-overwatch-field
        effect-pale-horse effect-prayer-touched-weapon effect-propulsive-leap effect-purifying-breeze
        effect-push-back-the-dead effect-race-the-skies effect-reckless-abandon-goblin effect-reflexive-shield
        effect-repair-module effect-roll-the-bones-of-fate-good effect-saoc-astrology effect-sea-glass-guardians
        effect-shared-sight effect-shattershields effect-shining-arms effect-silk-bracelet effect-spike-skin
        effect-staggering-fire effect-starlight-armor effect-starlit-transformation effect-tail-toxin
        effect-tap-the-past effect-terrain-attunement-aquatic effect-terrain-attunement-gravelands
        effect-terrain-attunement-mountain effect-terrain-attunement-plains effect-terrain-attunement-underground
        effect-the-truth-as-i-see-it effect-thermal-nimbus effect-tough-cookie effect-tributary-circulation effect-undying-conviction
        effect-unending-subsistence effect-vellumis-excision effect-victorious-vigor effect-vivacious-bravado
        effect-weapon-tampered-with-critical-success effect-weapon-tampered-with-success effect-wings-of-air
        effect-wish-for-luck effect-youre-an-embarrassment stance-assume-earths-mantle stance-buckler-dance
        stance-cenotaph-stance stance-masquerade-of-seasons-stance stance-paragons-guard stance-six-pillars-stance
        stance-sky-and-heaven-stance stance-steam-knight stance-stunt-performer-stance stance-whirlwind-stance`],
    ['other-effects/effect-', `
        2-circumstance-bonus-to-ac 2-circumstance-penalty-to-attack-rolls-made-with-this-attack-until-healed
        2-circumstance-penalty-to-attack-rolls-with-this-weapon aid aquatic-combat avert-gaze cover
        desperate-swing disarm-success follow-the-expert scout treat-disease treat-poison`],
    ['bestiary-effects/effect-', `
        root-in-place temper-armament`],
    ['../custom-items/effects/effect-', `
        spiritual-armament spiritual-guardian spiritual-weapon trance-of-celerity zerk-stage-1 zerk-stage-2`],
];

// Quattro carte adattate. Body of Air usa il file di Vapor Form.
const varianti: Record<string, [string, string]> = {
    'equipment-effects/effect-cloak-of-the-bat': ['Cloak of the Bat', ''],
    'spell-effects/spell-effect-vapor-form': ['Body of Air', ':body-of-air'],
    'feat-effects/effect-daydream-trance': ['Daydream Trance', ''],
    'feat-effects/effect-enter-spirit-trance': ['Enter Spirit Trance', ''],
};

export function fontiEffetti() {
    return pacchetti.flatMap(([prefisso, nomi]) => nomi.trim().split(/\s+/).map(nome => {
        const file = prefisso + nome;
        const voce: Grezzo = JSON.parse(readFileSync('src/data/pf2e/' + file + '.json', 'utf8'));
        const [titolo, suffisso] = varianti[file] ?? [voce.name.replace(/^(?:Spell Effect|Effect|Stance): /, ''), ''];
        return { voce, id: voce._id + suffisso, titolo };
    }));
}
