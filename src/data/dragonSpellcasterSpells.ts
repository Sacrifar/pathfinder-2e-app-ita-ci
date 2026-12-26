/**
 * Draconic benefactor (Dracomancer / Elite Dracomancer): per ogni tipo di drago la tradizione (tabella del Draconic Benefactor)
 * e gli incantesimi di rango 1-4 «elencati per un drago incantatore» del tipo: quelli preparati o spontanei delle sue schede da
 * incantatore (giovane, adulto, antico, arcidrago), cioè il riquadro Spellcasters del manuale, al rango a cui la scheda li
 * elenca. Gli innati del drago base, i trucchetti, gli incantesimi di focalizzazione e i rituali non contano. La seconda voce è
 * la resa italiana del tipo (`dragonKinds` in creatures-summon.json). La guardia dragonSpellcasterSpells.test.ts la ricalcola
 * dai file e diventa rossa se un aggiornamento dei dati la cambia.
 */
import type { InnateTradition } from './innateSpellSources';

type DragonRow = [tradition: InnateTradition, nameIt: string, rank1: string, rank2: string, rank3: string, rank4: string];

export const DRAGON_SPELLCASTERS: Record<string, DragonRow> = {
    adamantine: ['primal', 'Adamantino', 'air-bubble tailwind vanishing-tracks', 'darkness shatter water-walk', 'earthbind one-with-stone slow', 'shape-stone unfettered-movement vapor-form'],
    barrage: ['arcane', 'della Raffica', 'dizzying-colors force-barrage pummeling-rubble', 'blazing-bolt telekinetic-maneuver', 'lightning-bolt wall-of-wind', 'containment creation flicker'],
    bog: ['primal', 'della Palude', 'fear harm mud-pit vanishing-tracks', 'acid-grip mist sudden-blight vomit-swarm', 'aqueous-orb earthbind wall-of-thorns', 'hydraulic-torrent misty-memory vapor-form'],
    brine: ['primal', 'di Salamoia', 'air-bubble create-water hydraulic-push', 'acid-grip darkness water-breathing', 'aqueous-orb crashing-wave feet-to-fins slow', 'hydraulic-torrent unfettered-movement'],
    cinder: ['primal', 'di Cenere', 'cleanse-cuisine fear ventriloquism', 'blazing-bolt dispel-magic floating-flame mist revealing-light', 'fireball haste', 'fire-shield mountain-resilience wall-of-fire'],
    cloud: ['primal', 'delle Nuvole', 'tailwind thunderstrike ventriloquism', 'humanoid-form resist-energy sure-footing', 'haste lightning-bolt slow', 'mirage vapor-form'],
    conspirator: ['occult', 'Cospiratore', 'bane fear phantom-pain', 'calm invisibility paranoia', 'clairaudience paralyze veil-of-privacy', 'clairvoyance honeyed-words suggestion'],
    coral: ['primal', 'di Corallo', 'air-bubble create-water tailwind', 'mist water-breathing water-walk', 'aqueous-orb crashing-wave slow', 'hydraulic-torrent mirage vapor-form'],
    crystal: ['primal', 'di Cristallo', 'pummeling-rubble shattering-gem shockwave', 'burrow-ward everlight expeditious-excavation shatter', 'cave-fangs earthbind one-with-stone', 'creation mountain-resilience shape-stone'],
    delight: ['divine', 'della Gioia', 'concordant-choir item-facade ventriloquism', 'cleanse-affliction clear-mind dispel-magic laughing-fit noise-blast revealing-light', 'cozy-cabin heroism locate', 'vital-beacon'],
    despair: ['occult', 'della Disperazione', 'command ill-omen sleep ventriloquism', 'darkness noise-blast paranoia stupefy', 'mind-reading slow', 'detect-scrying nightmare'],
    diabolic: ['divine', 'Diabolico', 'command fear harm', 'blood-vendetta darkness translate', 'blindness chilling-darkness', 'dispelling-globe divine-wrath planar-tether translocate'],
    empyreal: ['divine', 'Empireo', 'bless mending sanctuary', 'clear-mind dispel-magic everlight share-life sound-body', 'bind-undead ring-of-truth', 'unfettered-movement vital-beacon'],
    executor: ['divine', 'Esecutore', 'bless infuse-vitality sanctuary', 'deafness revealing-light spiritual-armament', 'blindness holy-light ring-of-truth', 'divine-wrath unfettered-movement'],
    forest: ['primal', 'della Foresta', 'goblin-pox pest-form weaken-earth', 'animal-messenger darkness gecko-grip', 'insect-form mad-monkeys speak-with-plants wall-of-thorns', 'mirage vapor-form'],
    fortune: ['arcane', 'della Fortuna', 'grease gust-of-wind item-facade phantasmal-minion', 'invisibility mist web', 'aqueous-orb haste', 'flicker translocate vision-of-death'],
    horned: ['primal', 'Cornuto', 'gust-of-wind vanishing-tracks ventriloquism', 'dispel-magic humanoid-form one-with-plants sound-body', 'slow veil-of-privacy wall-of-thorns', 'hydraulic-torrent mountain-resilience unfettered-movement'],
    magma: ['primal', 'di Magma', 'air-bubble grease vanishing-tracks', 'mist revealing-light sound-body', 'fireball haste slow', 'mountain-resilience wall-of-fire'],
    mirage: ['arcane', 'del Miraggio', 'disguise-magic item-facade phantasmal-minion ventriloquism', 'embed-message revealing-light see-the-unseen', 'enthrall hypnotize', 'confusion vapor-form vision-of-death'],
    mocking: ['occult', 'Beffardo', 'dizzying-colors fear sleep', 'blur dispel-magic illusory-creature phantasmal-treasure', 'hypnotize paralyze slow', 'confusion mirage'],
    oath: ['divine', 'del Giuramento', 'heal protection spirit-link thoughtful-gift', 'cleanse-affliction clear-mind dispel-magic resist-energy sound-body status translate', 'heroism', 'vital-beacon'],
    omen: ['occult', 'del Presagio', 'command fear protection', 'clear-mind status stupefy', 'dream-message hypercognition locate', 'clairvoyance confusion read-omens'],
    phase: ['arcane', 'di Fase', 'ant-haul force-barrage tailwind', 'blur dispel-magic humanoid-form', 'clairaudience haste safe-passage', 'liminal-doorway mirage unfettered-movement'],
    requiem: ['divine', 'del Requiem', 'protection sanctuary spirit-link thoughtful-gift', 'see-the-unseen share-life', 'ring-of-truth safe-passage', 'ghostly-tragedy talking-corpse vital-beacon'],
    resurrection: ['divine', 'della Resurrezione', 'command grim-tendrils harm heal infuse-vitality summon-undead', 'dispel-magic final-sacrifice share-life spirit-sense sudden-blight', 'vampiric-feast', 'talking-corpse'],
    rime: ['primal', 'di Brina', 'chilling-spray hydraulic-push vanishing-tracks', 'dismantle environmental-endurance shatter', 'aqueous-orb slow', 'ice-storm shape-stone unfettered-movement'],
    rune: ['arcane', 'Runico', 'alarm fear gust-of-wind', 'blur dispel-magic embed-message translate', 'fireball gravity-well veil-of-privacy', 'wall-of-fire'],
    sage: ['occult', 'Saggio', 'command deja-vu ill-omen', 'humanoid-form stupefy translate', 'haste hypercognition mind-reading', 'confusion dispelling-globe translocate'],
    sea: ['arcane', 'del Mare', 'air-bubble grease grim-tendrils', 'laughing-fit resist-energy water-breathing', 'feet-to-fins haste wall-of-wind', 'dispelling-globe translocate vapor-form'],
    sky: ['divine', 'del Cielo', 'alarm bless sanctuary', 'augury create-food dispel-magic translate', 'dream-message heroism locate', 'divine-wrath read-omens'],
    sovereign: ['occult', 'Sovrano', 'command illusory-disguise sure-strike', 'clear-mind silence status translate', 'enthrall heroism hypnotize', 'detect-scrying flicker'],
    stormcrown: ['primal', 'Corona di Tempesta', 'charm create-water grease heal', 'deafness mist shatter', 'blindness haste tempest-cloak', 'bestial-curse hydraulic-torrent stifling-stillness zephyr-slip'],
    time: ['arcane', 'del Tempo', 'phantasmal-minion sure-strike', 'blur loose-times-arrow see-the-unseen', 'enthrall haste temporal-twin', 'flicker unfettered-movement vision-of-death'],
    umbral: ['occult', 'Umbrale', 'disguise-magic fear grim-tendrils', 'dispel-magic humanoid-form paranoia reapers-lantern', 'bind-undead veil-of-privacy', 'nightmare vision-of-death whispers-of-the-void'],
    underworld: ['arcane', 'del Sottosuolo', 'carryall enfeeble force-barrage', 'knock resist-energy revealing-light', 'earthbind fireball slow', 'mirage peaceful-bubble translocate'],
    vizier: ['occult', 'Visir', 'mindlink sanctuary spirit-link', 'clear-mind dispel-magic sound-body', 'enthrall locate ring-of-truth', 'confusion honeyed-words nightmare'],
    vorpal: ['arcane', 'Vorpal', 'alarm illusory-disguise mending sure-strike thoughtful-gift ventriloquism', 'create-food enlarge revealing-light', 'clairaudience haste slow', 'clairvoyance unfettered-movement'],
    wailing: ['arcane', 'Gemente', 'command sure-strike tailwind', 'dispel-magic mist translate', 'clairaudience wall-of-wind', 'seal-fate whispers-of-the-void'],
    whisper: ['occult', 'del Sussurro', 'command disguise-magic mindlink', 'clear-mind humanoid-form see-the-unseen', 'dream-message hypercognition ring-of-truth', 'confusion detect-scrying rewrite-memory'],
    wish: ['arcane', 'del Desiderio', 'deja-vu force-barrage item-facade', 'charitable-urge phantasmal-treasure revealing-light', 'earthbind lightning-bolt mind-reading', 'confusion suggestion translocate'],
};

/** Slug degli incantesimi di quel rango (1-4) per quel tipo di drago */
export const dragonSpellSlugs = (dragon: string, rank: number): string[] =>
    (DRAGON_SPELLCASTERS[dragon]?.[rank + 1] ?? '').split(' ').filter(Boolean);
