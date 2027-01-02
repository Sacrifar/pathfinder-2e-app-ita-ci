/**
 * Witch Patron System
 *
 * This file contains the patron system for the Witch class.
 * A patron determines:
 * - Spellcasting tradition (arcane, divine, occult, primal)
 * - Patron skill (Arcana, Nature, Occultism, Religion)
 * - Initial lesson (hex cantrip + familiar spell)
 * - Familiar ability (special ability when casting/sustaining hexes)
 */

import { Character } from '@/types/character';
import { isWitchClass } from './witchClass';

export type WitchPatronId =
    | 'baba-yaga'
    | 'spinner-of-threads'
    | 'starless-shadow'
    | 'the-inscribed-one'
    | 'the-resentment'
    | 'paradox-of-opposites'
    | 'ripple-in-the-deep'
    | 'devourer-of-decay'
    | 'faiths-flamekeeper'
    | 'silence-in-snow'
    | 'the-unseen-broker'
    | 'whisper-of-wings'
    | 'wilding-steward'
    | 'cobyslarni'
    | 'seneschal'
    | 'choir-politic'
    | 'mosquito-witch';

export type WitchPatron = {
    id: WitchPatronId;
    name: string;
    nameIt: string;
    description: string;
    descriptionIt: string;
    tradition: 'arcane' | 'divine' | 'occult' | 'primal';
    skill: 'arcana' | 'nature' | 'occultism' | 'religion' | 'society';
    lesson: {
        name: string;
        nameIt: string;
        hexCantrip: string; // Spell ID
        familiarSpell: string | string[]; // Spell ID(s) - some patrons offer choice
    };
    familiarAbility: {
        name: string;
        nameIt: string;
        description: string;
        descriptionIt: string;
    };
    rarity: 'common' | 'uncommon' | 'rare';
};

export const WITCH_PATRONS: Record<WitchPatronId, WitchPatron> = {
    'baba-yaga': {
        id: 'baba-yaga',
        name: 'Baba Yaga',
        nameIt: 'Baba Yaga',
        description: 'Your patron is Baba Yaga, the Queen of Witches. She may have reached out to you by sending a messenger in the form of an animated object or appeared before you herself, demanding you aid her with some nigh-impossible chore.',
        descriptionIt: 'Il tuo patrono è Baba Yaga, la Regina delle Streghe. Potrebbe averti contattato inviando un messaggero sotto forma di oggetto animato o essersi presentata di persona, chiedendoti di aiutarla in qualche compito quasi impossibile.',
        tradition: 'occult',
        skill: 'occultism',
        lesson: {
            name: 'Lesson of Baba\'s Understanding',
            nameIt: 'Lezione della Comprensione di Baba',
            hexCantrip: 'spirit-object', // Spirit Object hex cantrip
            familiarSpell: 'chilling-spray', // Chilling Spray
        },
        familiarAbility: {
            name: 'Familiar of Obscuring Snowfall',
            nameIt: 'Famiglio della Nevicata Oscurante',
            description: 'When you Cast or Sustain a hex, you can cause clinging snow to fall in a 5-foot burst centered on a square of your familiar\'s space. This snowfall remains until the start of your next turn, and enemies that enter these squares during that period are dazzled.',
            descriptionIt: 'Quando Lanci o Mantieni una fattura, puoi far cadere neve appiccicosa in un\'esplosione di 1,5 m centrata su un quadretto dello spazio del tuo famiglio. Questa nevicata rimane fino all\'inizio del tuo prossimo turno, e i nemici che entrano in questi quadretti durante quel periodo sono Abbagliati.',
        },
        rarity: 'rare',
    },
    'spinner-of-threads': {
        id: 'spinner-of-threads',
        name: 'Spinner of Threads',
        nameIt: 'La Filatrice',
        description: 'You met your patron in a memory of an encounter yet to come or a premonition of something long since passed, as they untangled and re-spun the tapestry of time and fate.',
        descriptionIt: 'Hai incontrato il tuo patrono in un ricordo di un incontro ancora avvenire o in una premonizione di qualcosa accaduto da molto tempo, mentre sciolgeva e riannodava la trama del tempo e del destino.',
        tradition: 'occult',
        skill: 'occultism',
        lesson: {
            name: 'Lesson of Fate\'s Vicissitudes',
            nameIt: 'Lezione delle Vicissitudini del Fato',
            hexCantrip: 'nudge-fate', // Nudge Fate hex cantrip
            familiarSpell: 'sure-strike', // Sure Strike
        },
        familiarAbility: {
            name: 'Familiar of Balanced Luck',
            nameIt: 'Famiglio della Fortuna Bilanciata',
            description: 'Your familiar has a spot on its body that looks like a good luck charm or a bad omen. When you Cast or Sustain a hex, one creature within 15 feet of your familiar gets your choice of either a +1 status bonus to its AC or a –1 status penalty to its AC until the start of your next turn.',
            descriptionIt: 'Il tuo famiglio ha un punto sul corpo che sembra un portafortuna o un cattivo presagio. Quando Lanci o Mantieni una fattura, una creatura entro 4,5 m dal tuo famiglio ottiene, a tua scelta, un bonus di status di +1 alla sua CA o una penalità di status di –1 alla sua CA fino all\'inizio del tuo prossimo turno.',
        },
        rarity: 'common',
    },
    'starless-shadow': {
        id: 'starless-shadow',
        name: 'Starless Shadow',
        nameIt: 'Notte Senza Stelle',
        description: 'Your patron first contacted you at the witching hour, as your body lay paralyzed by sleep while your mind had yet to escape the waking world.',
        descriptionIt: 'Il tuo patrono ti ha contattato per la prima volta all\'ora delle streghe, mentre il tuo corpo giaceva paralizzato nel sonno e la tua mente non era ancora uscita dal mondo della veglia.',
        tradition: 'occult',
        skill: 'occultism',
        lesson: {
            name: 'Lesson of Night\'s Terrors',
            nameIt: 'Lezione dei Terrori Notturni',
            hexCantrip: 'shroud-of-night', // Shroud of Night hex cantrip
            familiarSpell: 'fear', // Fear
        },
        familiarAbility: {
            name: 'Familiar of Stalking Night',
            nameIt: 'Famiglio della Notte Pedinante',
            description: 'Your familiar is dark of fur or feather. When you Cast or Sustain a hex, and your familiar is adjacent to an enemy to which it\'s concealed, hidden, or undetected, the enemy becomes frightened 1.',
            descriptionIt: 'Il tuo famiglio ha il pelo o le piume scuri. Quando Lanci o Mantieni una fattura e il tuo famiglio è adiacente a un nemico da cui è Occultato, Nascosto o Non Individuato, il nemico diventa Spaventato 1.',
        },
        rarity: 'common',
    },
    'the-inscribed-one': {
        id: 'the-inscribed-one',
        name: 'The Inscribed One',
        nameIt: 'L\'Inscritto',
        description: 'No words passed your patron\'s lips in the moment you met; instead, words and glyphs danced across their skin while symbols and numbers swam in the depths of their eyes.',
        descriptionIt: 'Nessuna parola è passata dalle labbra del tuo patrono nel momento in cui vi siete incontrati; invece, parole e glifi danzavano sulla loro pelle mentre simboli e numeri nuotavano negli abissi dei loro occhi.',
        tradition: 'arcane',
        skill: 'arcana',
        lesson: {
            name: 'Lesson of Glyph\'s Supremacy',
            nameIt: 'Lezione della Supremazia del Glifo',
            hexCantrip: 'discern-secrets', // Discern Secrets hex
            familiarSpell: 'runic-weapon', // Runic Weapon
        },
        familiarAbility: {
            name: 'Familiar of Flowing Script',
            nameIt: 'Famiglio della Scrittura Fluente',
            description: 'Your familiar is covered in letters that seem to draw attention. When you Cast or Sustain a hex, the letters begin to rapidly change, causing a distraction. Until the start of your next turn, your familiar can provide flanking.',
            descriptionIt: 'Il tuo famiglio è coperto di lettere che sembrano attirare l\'attenzione. Quando Lanci o Mantieni una fattura, le lettere iniziano a cambiare rapidamente, causando una distrazione. Fino all\'inizio del tuo prossimo turno, il tuo famiglio può fornire fiancheggiamento.',
        },
        rarity: 'common',
    },
    'the-resentment': {
        id: 'the-resentment',
        name: 'The Resentment',
        nameIt: 'Il Risentimento',
        description: 'A single feeling radiated from your patron: the desire to see every tall poppy felled and every proud nail hammered down, whether to righteously bring justice for small folk or the base urge to see the powerful defeated.',
        descriptionIt: 'Un singolo sentimento irradiava dal tuo patrono: il desiderio di vedere ogni papavero alto falciato e ogni chiodo orgoglioso martellato, sia per portare giustizia ai piccoli che per il desiderio base di vedere i potenti sconfitti.',
        tradition: 'occult',
        skill: 'occultism',
        lesson: {
            name: 'Lesson of Strength\'s Impermanence',
            nameIt: 'Lezione della Transitorietà della Forza',
            hexCantrip: 'evil-eye', // Evil Eye hex cantrip
            familiarSpell: 'enfeeble', // Enfeeble
        },
        familiarAbility: {
            name: 'Familiar of Ongoing Misery',
            nameIt: 'Famiglio della Miseria Permanente',
            description: 'Your familiar seems hostile to all creatures other than you. When you Cast or Sustain a hex, your familiar can curse a creature within 15 feet, prolonging the duration of any negative conditions affecting it by 1 round.',
            descriptionIt: 'Il tuo famiglio sembra ostile a tutte le creature tranne che a te. Quando Lanci o Mantieni una fattura, il tuo famiglio può maledire una creatura entro 4,5 m, prolungando la durata di tutte le condizioni negative che la affliggono di 1 round.',
        },
        rarity: 'common',
    },
    'paradox-of-opposites': {
        id: 'paradox-of-opposites',
        name: 'Paradox of Opposites',
        nameIt: 'Paradosso degli Opposti',
        description: 'Life and death, good and evil, light and shadow, vitality and void energy—these diametrically opposed concepts exist everywhere, and your patron walks the line between them.',
        descriptionIt: 'Vita e morte, bene e male, luce e ombra, energia vitale ed energia del vuoto—questi concetti diametralmente opposti esistono ovunque, e il tuo patrono cammina sulla linea che li divide.',
        tradition: 'divine',
        skill: 'religion',
        lesson: {
            name: 'Lesson of the Twilit Soul',
            nameIt: 'Lezione dell\'Anima del Crepuscolo',
            hexCantrip: 'trade-death-for-life', // Trade Death for Life hex cantrip
            familiarSpell: 'sleep', // Sleep
        },
        familiarAbility: {
            name: 'Familiar of Paired Perplexity',
            nameIt: 'Famiglio della Perplessità Accoppiata',
            description: 'Your familiar has twice as many of a small feature. When you Cast or Sustain a hex, your familiar seems to double. One creature you choose within 20 feet is stupefied 1 until the start of your next turn.',
            descriptionIt: 'Il tuo famiglio ha una piccola caratteristica raddoppiata. Quando Lanci o Mantieni una fattura, il tuo famiglio sembra raddoppiarsi. Una creatura a tua scelta entro 6 m diventa Sbigottita 1 fino all\'inizio del tuo prossimo turno.',
        },
        rarity: 'common',
    },
    'ripple-in-the-deep': {
        id: 'ripple-in-the-deep',
        name: 'Ripple in the Deep',
        nameIt: 'Ondulazione nelle Profondità',
        description: 'When your patron appeared, it was as an unfathomably large shadow beneath the waves, possibly as an ancient denizen of the vast waters like a kraken.',
        descriptionIt: 'Quando il tuo patrono è apparso, era come un\'ombra inconcepibilmente grande sotto le onde, forse come un antico abitante delle vaste acque come un kraken.',
        tradition: 'primal',
        skill: 'nature',
        lesson: {
            name: 'Lesson of Surface and Seas',
            nameIt: 'Lezione della Superficie e dei Mari',
            hexCantrip: 'sting-of-the-sea', // Sting of the Sea hex cantrip
            familiarSpell: ['dizzying-colors', 'grease'], // Dizzying Colors OR Grease
        },
        familiarAbility: {
            name: 'Familiar of Overwhelming Tides',
            nameIt: 'Famiglio delle Onde Soverchianti',
            description: 'Your familiar constantly drips with ocean water. When you Cast or Sustain a hex, you can cause a small wave to surge forth. One creature within 10 feet of your familiar is pushed 5 feet away.',
            descriptionIt: 'Il tuo famiglio gocciola costantemente acqua oceanica. Quando Lanci o Mantieni una fattura, puoi far sorgere una piccola ondata. Una creatura entro 3 m dal tuo famiglio viene spinta di 1,5 m.',
        },
        rarity: 'common',
    },
    'devourer-of-decay': {
        id: 'devourer-of-decay',
        name: 'Devourer of Decay',
        nameIt: 'Divoratore di Putrescenza',
        description: 'Your patron appeared at the end or near the end of a life, flickering in feverish visions or glinting mysteriously in the eyes of waiting scavengers.',
        descriptionIt: 'Il tuo patrono è apparso alla fine o vicino alla fine di una vita, tremolando in visioni febbrili o brillando misteriosamente negli occhi di spazzini attendanti.',
        tradition: 'primal',
        skill: 'nature',
        lesson: {
            name: 'Lesson of the Hungry Scavenger',
            nameIt: 'Lezione dello Spazzino Vorace',
            hexCantrip: 'scroungers-glee', // Scrounger's Glee hex cantrip
            familiarSpell: 'enfeeble', // Enfeeble
        },
        familiarAbility: {
            name: 'Familiar of Parasitic Might',
            nameIt: 'Famiglio della Forza Parassitica',
            description: 'Your familiar appears gaunt. When you Cast or Sustain a hex, your familiar can draw on the waning strength of another. One creature within 15 feet with less than half its maximum HP becomes sickened 1 unless it succeeds at a Fortitude save.',
            descriptionIt: 'Il tuo famiglio appare emaciato. Quando Lanci o Mantieni una fattura, il tuo famiglio può attingere alla forza declinante di un altro. Una creatura entro 4,5 m con meno della metà dei suoi PF massimi diventa Nauseata 1 a meno che non riesca in un tiro salvezza su Tempra.',
        },
        rarity: 'common',
    },
    'faiths-flamekeeper': {
        id: 'faiths-flamekeeper',
        name: 'Faith\'s Flamekeeper',
        nameIt: 'Custode della Fiamma della Fede',
        description: 'Your patron contacted you in a moment your willpower was close to sputtering out. Their reassuring presence was like breath and kindling bringing an ember back aflame.',
        descriptionIt: 'Il tuo patrono ti ha contattato in un momento in cui la tua forza di volontà era vicina a spegnersi. La loro presenza rassicurante era come respiro e esca che riaccendevano un brace.',
        tradition: 'divine',
        skill: 'religion',
        lesson: {
            name: 'Lesson of Fervor\'s Grasp',
            nameIt: 'Lezione della Morsa del Fervore',
            hexCantrip: 'stoke-the-heart', // Stoke the Heart hex cantrip
            familiarSpell: 'command', // Command
        },
        familiarAbility: {
            name: 'Familiar of Restored Spirit',
            nameIt: 'Famiglio dello Spirito Restaurato',
            description: 'Your familiar is pleasantly warm. When you Cast or Sustain a hex, one willing creature within 15 feet gains temporary HP equal to 2 + half your level.',
            descriptionIt: 'Il tuo famiglio è piacevolmente caldo. Quando Lanci o Mantieni una fattura, una creatura volontaria entro 4,5 m guadagna PF temporanei pari a 2 + metà del tuo livello.',
        },
        rarity: 'common',
    },
    'silence-in-snow': {
        id: 'silence-in-snow',
        name: 'Silence in Snow',
        nameIt: 'Silenzio nella Neve',
        description: 'Bitter cold heralded your patron\'s appearance, in the depths of the winter solstice or on a frozen peak at the end of the world.',
        descriptionIt: 'Un freddo amaro ha annunciato l\'apparizione del tuo patrono, nelle profondità del solstizio d\'inverno o su una vetta ghiacciata alla fine del mondo.',
        tradition: 'primal',
        skill: 'nature',
        lesson: {
            name: 'Lesson of Winter\'s Chill',
            nameIt: 'Lezione del Gelo Invernale',
            hexCantrip: 'clinging-ice', // Clinging Ice hex cantrip
            familiarSpell: 'gust-of-wind', // Gust of Wind
        },
        familiarAbility: {
            name: 'Familiar of Freezing Rime',
            nameIt: 'Famiglio della Brina Congelante',
            description: 'Your familiar is cold to the touch. When you Cast or Sustain a hex, you can cause ice to form in a 5-foot burst centered on your familiar. Those squares are difficult terrain until the start of your next turn.',
            descriptionIt: 'Il tuo famiglio è freddo al tatto. Quando Lanci o Mantieni una fattura, puoi far formare ghiaccio in un\'esplosione di 1,5 m centrata sul tuo famiglio. Quei quadretti sono terreno difficile fino all\'inizio del tuo prossimo turno.',
        },
        rarity: 'common',
    },
    'the-unseen-broker': {
        id: 'the-unseen-broker',
        name: 'The Unseen Broker',
        nameIt: 'Il Mediatore Invisibile',
        description: 'Whether in a dream, answering a feeling in your heart, or enacting a mysterious ritual, you have agreed to act as a mediator between your patron and the rest of the world.',
        descriptionIt: 'Che sia in un sogno, rispondendo a una sensazione nel tuo cuore o compiendo un rituale misterioso, hai accettato di agire come mediatore tra il tuo patrono e il resto del mondo.',
        tradition: 'occult',
        skill: 'occultism',
        lesson: {
            name: 'Lesson of the Bound Words',
            nameIt: 'Lezione delle Parole Legate',
            hexCantrip: 'pact-broker', // Pact Broker hex cantrip
            familiarSpell: 'command', // Command
        },
        familiarAbility: {
            name: 'Familiar of Enticing Negotiation',
            nameIt: 'Famiglio della Negoziazione Allettante',
            description: 'Your familiar whispers distracting offers. When you Cast or Sustain a hex and your familiar is within 10 feet of an enemy, the enemy becomes off-guard until the start of your next turn.',
            descriptionIt: 'Il tuo famiglio sussurra offerte distraenti. Quando Lanci o Mantieni una fattura e il tuo famiglio è entro 3 m da un nemico, il nemico diventa Impreparato fino all\'inizio del tuo prossimo turno.',
        },
        rarity: 'common',
    },
    'whisper-of-wings': {
        id: 'whisper-of-wings',
        name: 'Whisper of Wings',
        nameIt: "Sussurro d'Ali",
        description: 'Wings and swirling winds announced the approach of your patron, whether radiantly feathered, jeweled like a dragonfly\'s, strangely mechanical, or leathery with the scent of sulfur.',
        descriptionIt: 'Ali e venti vorticosi hanno annunciato l\'avvicinarsi del tuo patrono, siano esse radiantemente piumate, ingioiellate come quelle di una libellula, stranamente meccaniche o coriacee con l\'odore di zolfo.',
        tradition: 'primal',
        skill: 'nature',
        lesson: {
            name: 'Lesson of the Observed Sky',
            nameIt: "Lezione dell'Osservazione Celeste",
            hexCantrip: 'murmuration', // Murmuration hex cantrip
            familiarSpell: 'gentle-landing', // Gentle Landing
        },
        familiarAbility: {
            name: 'Familiar of Nimble Flight',
            nameIt: 'Famiglio del Volo Leggiadro',
            description: 'When you Cast or Sustain a hex, your familiar can Fly up to 15 feet; this movement doesn\'t trigger reactions.',
            descriptionIt: 'Quando Lanci o Mantieni una fattura, il tuo famiglio può Volare fino a 4,5 m; questo movimento non innesca reazioni.',
        },
        rarity: 'common',
    },
    'wilding-steward': {
        id: 'wilding-steward',
        name: 'Wilding Steward',
        nameIt: 'Attendente Selvatico',
        description: 'When your patron appeared before you, they moved with the grace and ferocity of the wilderness, their voice the creaking of trees and the sound of hoof against unspoiled earth.',
        descriptionIt: 'Quando il tuo patrono è apparso davanti a te, si muoveva con la grazia e la ferocia della natura selvaggia, la sua voce il crepitio degli alberi e il suono dello zoccolo contro la terra vergine.',
        tradition: 'primal',
        skill: 'nature',
        lesson: {
            name: 'Lesson of Wild Speech',
            nameIt: 'Lezione del Discorso Selvaggio',
            hexCantrip: 'wilding-word', // Wilding Word hex cantrip
            familiarSpell: ['summon-animal', 'summon-plant-or-fungus'], // Summon Animal OR Summon Plant or Fungus
        },
        familiarAbility: {
            name: 'Familiar of Keen Senses',
            nameIt: 'Famiglio dei Sensi Acuti',
            description: 'Your familiar has glinting eyes or twitching ears. When you Cast or Sustain a hex, your familiar gains imprecise scent, tremorsense, or wavesense with 60-foot range and can immediately Point Out as a free action.',
            descriptionIt: 'Il tuo famiglio ha occhi scintillanti o orecchie che si contraggono. Quando Lanci o Mantieni una fattura, il tuo famiglio ottiene fiuto impreciso, percezione tellurica o percezione delle onde con raggio di 18 m e può Indicare immediatamente come azione gratuita.',
        },
        rarity: 'common',
    },
    'cobyslarni': {
        id: 'cobyslarni',
        name: 'Cobyslarni',
        nameIt: 'Cobyslarni',
        description: 'Though Cobyslarni doesn\'t often interact directly with mortals these days, your quest for wisdom has drawn his attention. You studied at his academy or responded to his strange psychic call.',
        descriptionIt: 'Sebbene Cobyslarni non interagisca spesso direttamente con i mortali in questi giorni, la tua ricerca di saggezza ha attirato la sua attenzione. Hai studiato alla sua accademia o hai risposto alla sua strana chiamata psichica.',
        tradition: 'occult',
        skill: 'occultism',
        lesson: {
            name: 'Lesson of Wandering Mind',
            nameIt: 'Lezione della Mente Errante',
            hexCantrip: 'information-overload', // Information Overload hex cantrip
            familiarSpell: 'deja-vu', // Déjà Vu
        },
        familiarAbility: {
            name: 'Familiar of Insightful Observation',
            nameIt: 'Famiglio dell\'Osservazione Perspicace',
            description: 'Your familiar boasts a third eye. When you Cast or Sustain a hex, your familiar can attempt a Recall Knowledge check as a free action with any skill in which you\'re trained.',
            descriptionIt: 'Il tuo famiglio ha un terzo occhio. Quando Lanci o Mantieni una fattura, il tuo famiglio può tentare una prova di Ricordare Conoscenze come azione gratuita con qualsiasi abilità in cui sei addestrato.',
        },
        rarity: 'rare',
    },
    'seneschal': {
        id: 'seneschal',
        name: 'Seneschal',
        nameIt: 'Siniscalco',
        description: 'Your witch patron has gone mysteriously silent. You still have access to your abilities, and your familiar is still funneling your patron\'s power to you, but without your patron watching over your power.',
        descriptionIt: 'Il tuo patrono da fattucchiere è diventato misteriosamente silenzioso. Hai ancora accesso alle tue abilità e il tuo famiglio sta ancora incanalando il potere del tuo patrono verso di te, ma senza il tuo patrono che vigila sul tuo potere.',
        tradition: 'occult',
        skill: 'occultism',
        lesson: {
            name: 'Manifest Will',
            nameIt: 'Manifestare la Volontà',
            hexCantrip: 'manifest-will', // Manifest Will hex cantrip
            familiarSpell: 'any-1st', // Any common 1st-rank spell of your choice
        },
        familiarAbility: {
            name: 'Self-Directed Power',
            nameIt: 'Potere Autodiretto',
            description: 'Without your patron\'s guidance, you mold the power by yourself. You must select Seneschal Witch Dedication as your 2nd-level class feat.',
            descriptionIt: 'Senza la guida del tuo patrono, modelli il potere da solo. Devi selezionare Dedizione del Fattucchiere Siniscalco come tuo talento di classe di 2° livello.',
        },
        rarity: 'common',
    },
    'choir-politic': {
        id: 'choir-politic',
        name: 'Choir Politic',
        nameIt: 'Coro Politico',
        description: 'When your patron speaks, it is a chorus of voices sounding as one. With the strength of your patron behind you, you rallied the community together for a common goal. Your patron, and by extension you, understands that mortals are stronger together.',
        descriptionIt: "Quando il tuo patrono parla, è un coro di voci che suonano all'unisono. Con la forza del tuo patrono alle spalle, hai riunito la comunità per un obiettivo comune. Il tuo patrono, e di conseguenza tu, sa che i mortali sono più forti insieme.",
        tradition: 'divine',
        skill: 'society',
        lesson: {
            name: 'Lesson of Community Knowledge',
            nameIt: 'Lezione della Conoscenza Comunitaria',
            hexCantrip: 'share-vision', // Share Vision hex cantrip
            familiarSpell: 'share-lore', // Share Lore
        },
        familiarAbility: {
            name: 'Familiar of Bolstering Aid',
            nameIt: "Famiglio dell'Aiuto Rafforzante",
            description: 'When you Cast or Sustain a hex, and your familiar is adjacent to an ally, that ally gains a +2 status bonus to the next non-attack skill check that ally attempts before the start of your next turn.',
            descriptionIt: "Quando Lanci o Mantieni una fattura e il tuo famiglio è adiacente a un alleato, quell'alleato ottiene un bonus di status di +2 alla prossima prova di abilità non di attacco che tenta prima dell'inizio del tuo prossimo turno.",
        },
        rarity: 'common',
    },
    'mosquito-witch': {
        id: 'mosquito-witch',
        name: 'Mosquito Witch',
        nameIt: 'Strega delle Zanzare',
        description: 'Your patron is a mysterious being known as the Mosquito Witch. You have an affinity with insects, and typically draw their attention wherever you go.',
        descriptionIt: "Il tuo patrono è un misterioso essere noto come la Strega delle Zanzare. Hai un'affinità con gli insetti e di solito attiri la loro attenzione ovunque tu vada.",
        tradition: 'primal',
        skill: 'nature',
        lesson: {
            name: 'Lesson of the Unbridled Hive',
            nameIt: "Lezione dell'Alveare Scatenato",
            hexCantrip: 'buzzing-bites', // Buzzing Bites hex cantrip
            familiarSpell: 'pest-form', // Pest Form
        },
        familiarAbility: {
            name: "Familiar of Swarm's Heart",
            nameIt: 'Famiglio del Cuore dello Sciame',
            description: 'When you Cast or Sustain a hex, the insects swarm to protect you and your allies. Until the start of your next turn, your familiar grants concealment to you or any ally while sharing the same space.',
            descriptionIt: "Quando Lanci o Mantieni una fattura, gli insetti sciamano per proteggere te e i tuoi alleati. Fino all'inizio del tuo prossimo turno, il tuo famiglio concede occultamento a te o a qualsiasi alleato mentre condivide il suo spazio.",
        },
        rarity: 'rare',
    },
};

/**
 * Get patron by ID
 */
export function getWitchPatron(patronId: string | undefined): WitchPatron | null {
    if (!patronId) return null;
    return WITCH_PATRONS[patronId as WitchPatronId] || null;
}

/**
 * Get patron from character
 */
export function getCharacterWitchPatron(character: Character): WitchPatron | null {
    if (!isWitchClass(character)) return null;
    // The patron is stored in classSpecializationId
    const specializationId = typeof character.classSpecializationId === 'string'
        ? character.classSpecializationId
        : Array.isArray(character.classSpecializationId)
            ? character.classSpecializationId[0]
            : undefined;
    const selected = getWitchPatron(specializationId) ?? getWitchPatron(character.witchPatron);
    if (selected?.id !== 'seneschal') return selected;
    const original = getWitchPatron(character.witchPatron);
    // Keep the old occult fallback until the original patron is chosen on the plan.
    return original && original.id !== 'seneschal' ? { ...original, lesson: selected.lesson } : selected;
}

/**
 * Get all patrons
 */
export function getAllWitchPatrons(): WitchPatron[] {
    return Object.values(WITCH_PATRONS).filter(p => p.id !== 'seneschal');
}

/**
 * Get patrons by tradition
 */
export function getPatronsByTradition(tradition: 'arcane' | 'divine' | 'occult' | 'primal'): WitchPatron[] {
    return Object.values(WITCH_PATRONS).filter(p => p.tradition === tradition);
}

/**
 * Get patrons by rarity
 */
export function getPatronsByRarity(rarity: 'common' | 'uncommon' | 'rare'): WitchPatron[] {
    return Object.values(WITCH_PATRONS).filter(p => p.rarity === rarity);
}

/**
 * Check if character has a witch patron
 */
export function hasWitchPatron(character: Character): boolean {
    return isWitchClass(character) && !!character.classSpecializationId;
}

/**
 * Get hex cantrip from patron
 */
export function getPatronHexCantrip(character: Character): string | null {
    const patron = getCharacterWitchPatron(character);
    return patron?.lesson.hexCantrip || null;
}

/**
 * Get patron skill name
 */
export function getPatronSkillName(character: Character): string | null {
    const patron = getCharacterWitchPatron(character);
    return patron?.skill || null;
}
