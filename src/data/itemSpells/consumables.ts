import type { ItemFrequency } from '../spellGrantingItems';
import type { CastItemDef, ItemSpellCategory } from './define';

/**
 * Consumables other than talismans and catalysts. Using the row takes one off the stack (`consumed`): its frequency is never read.
 * Two are not consumed (the boons Elder Seed and Phoenix Cinder): the row stays with the item, with its own uses.
 */

const SPELLS = {
    peacefulRest: 'xRgU9rrhmGAgG4Rc', translocate: 'VlNcjmYyu95vOUe8', raiseDead: 'IkGYwHRLhkuoGReG', invisibility: 'XXqE1eY3w3z6xJCB',
    enlarge: 'wzctak6BxOW8xvFV', speakWithAnimals: 'BBvV7qoXGdw09q1C', speakWithPlants: 'qvwIwJ9QBihy8R0t', web: '9s5tqqXNzcoKamWx',
    summonElemental: 'lpT6LotUaQPfinjj', revealingLight: '0qaqksrGGDj74HXE', gustOfWind: 'g8QqHpv2CWDwmIm1', cleanseCuisine: 'qXTB7Ec9yYh5JPPV',
    mending: 'dINQzhqGmIsqGMUY', unbreakingWaveAdvance: 'ytboJsyZEbE1MLeV', ignition: '6DfLZBl8wKIV03Iq', regenerate: '2Vkd1IxylPceUAAF',
    oneWithStone: 'vh1RpbWfqdNC4L3P', seeTheUnseen: 'jwK43yKsHTkJQvQ9', disintegrate: 'r7ihOgKv19eJQnik', augury: '41TZEjhO6D1nWw2X',
    slow: 'WsUwpfmhKrKwoIe3', truesight: 'uqlxMQQeSGWEVjki', fieryBody: 'XS7Wyh5YC0NWeWyB', sharedInvisibility: 'I0j56TNRmGcTyoqJ',
    fly: 'A2JfEKe6BZcTG1S8', oakenResilience: 'YWrfKetOqDwVFut7', jump: 'Q7QQ91vQtyi1Ux36', haste: 'o6YCGx4lycsYpww4',
    waterBreathing: 'MZGkMsPBztFN0pUO', clearMind: 'EfFMLVbmkBWmzoLF', bullhorn: 'W02bHXylIpoXbO4e', shrink: 'PjhUmyKnq6K5uDby',
    silence: 'gIdDLrbswTV3OBJy', talkingCorpse: 'FM3SmEW8N1FCRjqt', petrify: 'znv4ECL7ZtuiagtA', lightningBolt: '9AAkVUCwF6WVNNY2',
};

type Extra = Pick<Partial<CastItemDef>, 'printedStats'>;
const dc = (value: number): Extra => ({ printedStats: { dc: value } });

/** One use, then it is gone */
const used = (id: string, name: string, spellId: string, rank: number, note: string, noteIt: string, extra: Extra = {}): CastItemDef =>
    ({ id, name, casts: [{ spellId, rank, frequency: 'daily' }], consumed: true, note, noteIt, ...extra });

const spell = (spellId: string, rank: number, frequency: ItemFrequency = 'daily') => ({ spellId, rank, frequency });

const anointingOil = (id: string, name: string, rank: number): CastItemDef => used(id, name, SPELLS.peacefulRest, rank,
    'Apply it to a corpse: Peaceful Rest on it for 24 hours.',
    'Applicalo a un cadavere: Riposo Pacifico su di esso per 24 ore.');

const swappingStone = (id: string, tier: string, value: number): CastItemDef => used(
    id, `Bonmuan Swapping Stone (${tier})`, SPELLS.translocate, 4,
    `1 action: throw it within 100 feet and it takes you there; or make a ranged Strike with it against a creature (range increment 15 feet), which on a hit moves next to you (Will DC ${value} to resist). Use it from here when you throw it, hit or miss.`,
    `1 azione: la lanci entro 30 m e ti porta lì; oppure fai un Colpo a distanza con la pietra contro una creatura (incremento di gittata 4,5 m), che se colpita ti arriva accanto (su Volontà CD ${value} per resistere). Usala da qui quando la lanci, che colpisca o no.`,
    dc(value));

const psycheSalts = (id: string, tier: string, rank: number, counteract: number, bonus: number): CastItemDef => used(
    id, `Psyche Salts (${tier})`, SPELLS.clearMind, rank,
    `1 action, on an adjacent creature: counteract modifier +${counteract} and a +${bonus} item bonus to saves against mental effects for 10 minutes.`,
    `1 azione, su una creatura adiacente: modificatore di controbilanciamento +${counteract} e bonus di oggetto +${bonus} ai tiri salvezza contro gli effetti mentali per 10 minuti.`);

const roaringPotion = (id: string, tier: string, rank: number, dice: string, value: number): CastItemDef => used(
    id, `Roaring Potion (${tier})`, SPELLS.bullhorn, rank,
    `Use it when you drink the potion (1 action): for 1 hour you can use Bullhorn (1 action) and, once every 1d4 rounds, scream in a 15-foot cone for ${dice} sonic damage (Fortitude DC ${value}).`,
    `Usala quando bevi la pozione (1 azione): per 1 ora puoi usare Megafono (1 azione) e, una volta ogni 1d4 round, urlare in un cono di 4,5 m per ${dice} danni sonori (su Tempra CD ${value}).`,
    dc(value));

/** The nine Frozen Lava beads share the activation and differ in dice and DC */
const frozenLava = ['', ' of Barrowsiege', ' of Blackpeak', " of Droskar's Crag", ' of Ka', ' of Mhar Massif', ' of Pale Mountain', ' of Sakalayo'];
const FROZEN_LAVA_REASON = 'dadi e CD sono suoi (da 5d6 a 19d6 di fuoco), non quelli di un rango di Palla di Fuoco: il tiro è nelle attivazioni dell\'oggetto';

export const CONSUMABLES: ItemSpellCategory = {
    items: [
        anointingOil('89955RkZoEmVNo3V', 'Anointing Oil', 2),
        anointingOil('znITT3WIS59TYtCu', 'Anointing Oil (Greater)', 5),
        swappingStone('ARY8jRkg8aUJ6Zdv', 'Lesser', 28),
        swappingStone('JukXiZWas5RJaE3M', 'Moderate', 31),
        swappingStone('eoSvkOAkx4YGLQ2O', 'Greater', 37),
        swappingStone('X3DCIU2fmj97pi1J', 'Major', 43),
        used('ktAjhlI9NxpFJMdp', 'Celestial Peach (Life)', SPELLS.raiseDead, 10,
            '1 action: put the peach in the mouth of an intact corpse that died within the last year.',
            '1 azione: metti la pesca in bocca a un cadavere integro morto da meno di un anno.'),
        used('9XSOAzq3xp9g6qkF', 'Dust of Disappearance', SPELLS.invisibility, 4,
            '1 action, on you or a creature within reach, for 1 minute. Spells of rank 3 or lower and items of level 5 or lower cannot negate it or see through it.',
            '1 azione, su di te o su una creatura entro portata, per 1 minuto. Incantesimi di rango 3 o inferiore e oggetti di livello 5 o inferiore non possono annullarla né vederci attraverso.'),
        {
            id: 'uf05VGoYSaeKtUG1', name: 'Elder Seed',
            casts: [spell(SPELLS.enlarge, 2), spell(SPELLS.speakWithAnimals, 2), spell(SPELLS.speakWithPlants, 3), spell(SPELLS.web, 2)],
            note: 'Only after you swallow the seed and fail the save against its boon (stage 1 or higher): keep it in your inventory while the boon lasts. Primal innate spells, each once per day; from stage 3 you can cast Enlarge at 4th rank.',
            noteIt: 'Solo dopo aver ingoiato il seme e fallito il tiro salvezza contro il suo dono (stadio 1 o più): tienilo nell\'inventario finché il dono dura. Incantesimi innati primevi, ognuno una volta al giorno; dallo stadio 3 puoi lanciare Ingrandire di 4° rango.',
        },
        used('TgZdamADHuaKyriW', 'Elemental Gem', SPELLS.summonElemental, 5,
            '2 actions: shatter it; the elemental stays as long as you Sustain. The colour decides which: transparent a living whirlwind, light brown a living landslide, reddish orange a living wildfire, blue-green a living waterfall.',
            '2 azioni: la infrangi; l\'elementale resta finché Sostieni. Il colore decide quale: trasparente un turbine vivente, marrone chiaro una frana vivente, arancio rossastro un incendio vivente, verde azzurro una cascata vivente.'),
        used('QfdcOOHve9eNpsB9', 'Fairy Bullet', SPELLS.revealingLight, 2,
            '2 actions, then Strike: on a hit the burst starts from a corner of the target\'s space that you choose (Reflex DC 23). Use it from here when you fire it.',
            '2 azioni, poi il Colpo: se colpisce, l\'esplosione parte da un angolo dello spazio del bersaglio che scegli tu (su Riflessi CD 23). Usalo da qui quando lo spari.',
            dc(23)),
        used('3Fmbw9wJkqZBV9De', 'Feather Token (Fan)', SPELLS.gustOfWind, 1,
            '1 action: fanned toward a sail it gives the vessel +10 feet of Speed for 8 hours; in any other direction, Gust of Wind (DC 20).',
            '1 azione: sventolato verso una vela dà all\'imbarcazione +3 m di Velocità per 8 ore; in qualunque altra direzione, Raffica di Vento (CD 20).',
            dc(20)),
        used('ukTlC4G83aVQEg7u', 'Nectar of Purification', SPELLS.cleanseCuisine, 1,
            '1 action: pour it over food or drink.',
            '1 azione: versalo su cibo o bevande.'),
        used('QN8UIz0nMcnLUWHu', 'Oil of Mending', SPELLS.mending, 2,
            '1 minute: apply it to the item to repair.',
            '1 minuto: applicalo all\'oggetto da riparare.'),
        used('00p14e3pfEMBB1Xq', "Perfection's First Step", SPELLS.unbreakingWaveAdvance, 3,
            '1 action, after completing the treatise (10 minutes, at any time before): DC 19. No benefit from other copies until your next daily preparations.',
            '1 azione, dopo aver completato il trattato (10 minuti, in qualunque momento prima): CD 19. Nessun beneficio da altre copie fino alle prossime preparazioni giornaliere.',
            dc(19)),
        {
            id: 'po3Lhiccc0RQYikr', name: 'Phoenix Cinder',
            casts: [spell(SPELLS.ignition, 0, 'unlimited')],
            note: 'Only after you take in the boon (stage 1 or higher): keep it in your inventory while the boon lasts. The first time, you are also affected by Regenerate; the flame shroud is an activation of the item (2d6 fire).',
            noteIt: 'Solo dopo aver assorbito il dono (stadio 1 o più): tienilo nell\'inventario finché il dono dura. La prima volta hai anche l\'effetto di Rigenerare; il manto di fiamme è un\'attivazione dell\'oggetto (2d6 di fuoco).',
        },
        used('KsoofB7FCppaBTdK', 'Celestial Peach (Rejuvenation)', SPELLS.regenerate, 7,
            '1 action: eat it. Regenerate and Cleanse Affliction of 7th rank on you; counteract modifier +27.',
            '1 azione: la mangi. Rigenerare e Purificare Afflizione di 7° rango su di te; modificatore di controbilanciamento +27.'),
        used('tB1NYErrB94dTFuh', 'Charm of the Ordinary', SPELLS.oneWithStone, 3,
            '2 actions: it becomes the full-size object and you merge with it for 10 minutes; you hear but cannot see, and cannot cast spells.',
            '2 azioni: diventa l\'oggetto a grandezza naturale e ti ci fondi per 10 minuti; senti ma non vedi, e non puoi lanciare incantesimi.'),
        used('MywpJQc2lVjWvAGA', 'Clockwork Goggles (Major)', SPELLS.seeTheUnseen, 2,
            '2 actions: low-light vision, darkvision and See the Unseen for 10 minutes.',
            '2 azioni: visione crepuscolare, scurovisione e Vedere l\'Invisibile per 10 minuti.'),
        used('Gfew65lwkzZc3mUV', 'Disintegration Bolt', SPELLS.disintegrate, 6,
            '1 action, then Strike: on a hit the target saves (Fortitude DC 34), one degree worse on a critical hit. The attack is your Strike. Use it from here when you shoot it.',
            '1 azione, poi il Colpo: se colpisce, il bersaglio tira su Tempra CD 34, un grado peggio con un colpo critico. L\'attacco è il tuo Colpo. Usalo da qui quando lo scocchi.',
            dc(34)),
        used('dwaF9zHPK9823COa', 'Dreamtime Tea', SPELLS.augury, 2,
            'At stage 2 of the drug (Fortitude DC 21) you are unconscious and ask one question; the flat check DC is 10.',
            'Allo stadio 2 della droga (su Tempra CD 21) sei privo di sensi e fai una domanda; la CD della prova semplice è 10.'),
        used('4gAndhLFJ4Is3NJ2', 'Drought Powder', SPELLS.slow, 3,
            '1 action: flung in a 10-foot burst within 5 feet, it affects the creatures with the water trait (DC 28). The other uses (staying dry, lowering water) are not spells.',
            '1 azione: gettata in un\'esplosione di 3 m entro 1,5 m, colpisce le creature con il tratto acqua (CD 28). Gli altri usi (restare asciutti, abbassare l\'acqua) non sono incantesimi.',
            dc(28)),
        used('EmuRXJpGelePyaO5', 'Enigma-Sight Potion', SPELLS.truesight, 6,
            '1 action: the secret counteract check uses your Perception modifier and half your level (rounded up); on a critical failure you are stupefied 1 for 1d4 rounds and stunned 1.',
            '1 azione: la prova segreta di controbilanciamento usa il tuo modificatore di Percezione e metà del tuo livello (arrotondata per eccesso); con un fallimento critico sei istupidito 1 per 1d4 round e stordito 1.'),
        used('bWFubxY5J82D5qbY', 'Flame Layer Balm', SPELLS.fieryBody, 7,
            '3 actions on a suit of armor, lasts 1 hour: the first time the wearer takes fire damage, they gain Fiery Body for 1 minute. Use it from here when you apply it.',
            '3 azioni su un\'armatura, dura 1 ora: la prima volta che chi la indossa subisce danni da fuoco, ottiene Corpo Fiammeggiante per 1 minuto. Usalo da qui quando lo applichi.'),
        used('yYkxdzogiH7FPWVP', 'Fulu of Concealment', SPELLS.sharedInvisibility, 3,
            'Four pieces around a 10-foot radius circle, 1 hour: whoever is inside is invisible only to creatures with the trait you choose. Moving or destroying a piece ends it.',
            'Quattro pezzi attorno a un cerchio di 3 m di raggio, 1 ora: chi è dentro è invisibile solo alle creature con il tratto che scegli. Spostare o distruggere un pezzo la fa finire.'),
        used('bikFUFRLwfdvX2x2', 'Invisibility Potion', SPELLS.invisibility, 2,
            '1 action: drink it.', '1 azione: la bevi.'),
        used('NLUsrnvQsYK0CYp3', 'Nimbus Breath', SPELLS.fly, 4,
            '1 action: resistance 5 to electricity and Fly while you hold your breath. Exhaling (1 action) makes a Gust of Wind (DC 24) and ends the effect.',
            '1 azione: resistenza 5 all\'elettricità e Volo finché trattieni il respiro. Espirare (1 azione) crea una Raffica di Vento (CD 24) e chiude l\'effetto.'),
        used('zC7LipQPHRYw2RXx', 'Oak Potion', SPELLS.oakenResilience, 2,
            '1 action: lasts 10 minutes.', '1 azione: dura 10 minuti.'),
        used('rzEQvcWfhR3T4FNd', 'Potion of Leaping', SPELLS.jump, 1,
            '1 action: for 1 minute, every time you Leap you get the effect of Jump.',
            '1 azione: per 1 minuto, ogni volta che fai un Balzo hai l\'effetto di Salto.'),
        used('kORpovlPYicysr2g', 'Potion of Quickness', SPELLS.haste, 3,
            '1 action: Haste for 1 minute.', '1 azione: Velocità per 1 minuto.'),
        used('UblsH5cGyUdXypek', 'Potion of Undetectability', SPELLS.invisibility, 4,
            '1 action, 10 minutes: also Hidden Mind without the bonus against mental effects. The invisibility resists See the Unseen of rank 8 or lower and has DC 36 against Truesight.',
            '1 azione, 10 minuti: anche Mente Nascosta senza il bonus contro gli effetti mentali. L\'invisibilità resiste a Vedere l\'Invisibile di rango 8 o inferiore e ha CD 36 contro Vista Verace.'),
        used('WQhnfj1LbrEzvh8z', 'Potion of Water Breathing', SPELLS.waterBreathing, 2,
            '1 action: lasts 1 hour.', '1 azione: dura 1 ora.'),
        psycheSalts('ue0MB4HnIQ9iCwWb', 'Lesser', 2, 11, 1),
        psycheSalts('aQ2PgxzGbqU5rKx9', 'Moderate', 4, 17, 2),
        psycheSalts('eOUZqtwBKdXagplE', 'Greater', 8, 27, 3),
        roaringPotion('oYjlcrarrZoA01D0', 'Lesser', 0, '4d4', 24),
        roaringPotion('Vm0xyg3xE4iMq3V3', 'Moderate', 5, '6d4', 30),
        roaringPotion('m6oNZUSSWYMnk7ii', 'Greater', 7, '10d4', 38),
        used('FqbDpztscJfM4XMe', 'Shrinking Potion', SPELLS.shrink, 2,
            '1 action, onset 1 minute, then you stay small for 10 minutes.',
            '1 azione, insorgenza 1 minuto, poi resti piccolo per 10 minuti.'),
        used('5xsfj30uXMKINxnk', 'Shrinking Potion (Greater)', SPELLS.shrink, 4,
            '1 action, no onset, lasts 1 hour; +2 item bonus to Stealth checks while shrunken.',
            '1 azione, senza insorgenza, dura 1 ora; bonus di oggetto +2 alle prove di Furtività da rimpicciolito.'),
        used('PkksgUAYXJeewn7T', 'Silencing Shot', SPELLS.silence, 4,
            '1 action, then Strike: a creature hit is affected unless it succeeds at a Will save (DC 25). Use it from here when you shoot it.',
            '1 azione, poi il Colpo: la creatura colpita subisce l\'effetto, a meno di riuscire un tiro salvezza su Volontà CD 25. Usalo da qui quando lo spari.',
            dc(25)),
        used('Ty50ZJBt1jcScfWU', 'Sparkling Pomegranate', SPELLS.talkingCorpse, 4,
            'Eat it and put one seed in the mouth of an adjacent corpse (Will DC 24); only you hear the answers. You also save (Will DC 24) or take a -1 item penalty to saves against spells and fey for 24 hours.',
            'La mangi e metti un seme in bocca a un cadavere adiacente (su Volontà CD 24); le risposte le senti solo tu. Tiri anche su Volontà CD 24 o hai penalità di oggetto -1 ai tiri salvezza contro incantesimi e folletti per 24 ore.',
            dc(24)),
        used('wTVBD8XHPG810rlH', 'Stone Bullet', SPELLS.petrify, 6,
            '1 action, then Strike: a creature hit is subject to the spell (Fortitude DC 34). Use it from here when you shoot it.',
            '1 azione, poi il Colpo: la creatura colpita subisce l\'incantesimo (su Tempra CD 34). Usalo da qui quando lo scagli.',
            dc(34)),
        used('wDhqRxuXPQfyD0eX', 'Trident of Lightning', SPELLS.lightningBolt, 4,
            '2 actions: hurl it and it shatters into a lightning bolt from your space (basic Reflex DC 25).',
            '2 azioni: lo scagli e si frantuma in un fulmine che parte dal tuo spazio (su Riflessi CD 25, base).',
            dc(25)),
        used('CoMwPsQ8mPj5Evti', 'Truesight Potion', SPELLS.truesight, 7,
            '1 action: counteract modifier +25.', '1 azione: modificatore di controbilanciamento +25.'),
    ],
    excluded: {
        "Achaekek's Kiss": 'veleno: dice solo cosa fa Riposo Pacifico lanciato da altri sul cadavere',
        'Anathema Fulu': 'accompagna un Esilio che lanci tu: l\'oggetto non lancia niente',
        "Bargainer's Instrument": 'lancia un rituale (1 ora) e poi è una gara di Intrattenimento, come il Violino delle Onde',
        'Void Fragment': 'dono: i suoi effetti sono passivi per tutta la durata, non c\'è niente da lanciare',
        'Blooming Lotus Seed Pod': 'Incubo è nominato solo come immunità di chi dorme vicino al fiore',
        'Rose of Loves Lost': 'oggetto maledetto che funziona solo se chi lo regala non conosce la maledizione',
        ...Object.fromEntries(frozenLava.map(volcano => [`Frozen Lava${volcano}`, FROZEN_LAVA_REASON])),
    },
    otherCasts: {},
    notRows: {
        'Phoenix Cinder → Regenerate': 'vale una volta, quando entri per la prima volta nello stadio 1: non è un incantesimo da lanciare',
        'Celestial Peach (Rejuvenation) → Cleanse Affliction': 'stessa attivazione di Rigenerare: una riga sola, la pesca si consuma una volta',
        'Potion of Undetectability → Hidden Mind': 'stessa attivazione dell\'Invisibilità: una riga sola, la pozione si consuma una volta',
    },
    noRankInText: [
        'Anointing Oil → Peaceful Rest', 'Bonmuan Swapping Stone (Lesser) → Translocate', 'Bonmuan Swapping Stone (Moderate) → Translocate',
        'Bonmuan Swapping Stone (Greater) → Translocate', 'Bonmuan Swapping Stone (Major) → Translocate', 'Elder Seed → Enlarge',
        'Elder Seed → Speak with Animals', 'Elder Seed → Speak with Plants', 'Elder Seed → Web', 'Fairy Bullet → Revealing Light',
        'Feather Token (Fan) → Gust of Wind', "Perfection's First Step → Unbreaking Wave Advance", 'Charm of the Ordinary → One with Stone',
        'Clockwork Goggles (Major) → See the Unseen', 'Disintegration Bolt → Disintegrate', 'Dreamtime Tea → Augury', 'Drought Powder → Slow',
        'Enigma-Sight Potion → Truesight', 'Flame Layer Balm → Fiery Body', 'Fulu of Concealment → Shared Invisibility', 'Nimbus Breath → Fly',
        'Potion of Quickness → Haste', 'Shrinking Potion → Shrink', 'Sparkling Pomegranate → Talking Corpse',
    ],
};
