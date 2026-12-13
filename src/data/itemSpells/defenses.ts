import type { CastItemDef, ItemSpellCategory } from './define';

/** Armor and shields that are not invested: armor casts only while worn, a shield only while held (`inUse`) */
const ALARM = '4WAib3GichxLjp5p';
const BREATH_OF_LIFE = 'Hnc7eGi7vyZenAIm';
const CLEANSE_AFFLICTION = 'SUKaxVZW2TlM8lu0';
const CORAL_ERUPTION = 'h7RtKSKGViNtD5o4';
const COZY_CABIN = 'mwPfoYfVGSMAaUec';
const DIVINE_WRATH = 'hVU9msO9yGkxKZ3J';
const HEAL = 'rfZpqmj0AIIdkVIs';
const HEROISM = 'KqvqNAfGIE5a9wSv';
const ILL_OMEN = '6ZIKB0151LUR19Rw';
const MESSAGE = 'vLzFcIaSXs7YTIqJ';
const PETRIFY = 'znv4ECL7ZtuiagtA';
const RESPLENDENT_MANSION = 'KPDHmmjJiw7PhTYF';
const SAFE_PASSAGE = 'IFuEzfmmWyNwVbhY';
const SANCTUARY = '8xRzLhwGL7Dgy3EZ';
const SHIELD = 'TVKNbcgTee19PXZR';
const SPIRITUAL_GUARDIAN = 'jQdm301h6e8hIY4U';
const WALL_OF_THORNS = 'KsWhliKfUs3IpW3c';
const WATER_WALK = 'Seaah9amXg70RKw2';

const defense = (d: Omit<CastItemDef, 'inUse'>): CastItemDef => ({ ...d, inUse: true });

const helmsmansRecourse = (id: string, name: string, extra: string, extraIt: string): CastItemDef => defense({
    id,
    name,
    casts: [{ spellId: WATER_WALK, rank: 2, frequency: 'daily' }],
    note: `2 actions, once per day, while in a body of water: the shield casts it on you; for 10 minutes you don't sink and, submerged, you rise 10 feet at the end of your turn${extra}.`,
    noteIt: `2 azioni, una volta al giorno, mentre sei in uno specchio d’acqua: lo scudo lo lancia su di te; per 10 minuti non affondi e, se sei sommerso, risali di 3 m alla fine del tuo turno${extraIt}.`,
});

const herosPlate = (id: string, name: string, rank: number): CastItemDef => defense({
    id,
    name,
    casts: [{ spellId: HEROISM, rank, frequency: 'daily' }],
    note: 'Personal Legend (1 action, once per day): only on yourself.',
    noteIt: 'Leggenda Personale (1 azione, una volta al giorno): solo su di te.',
});

const lifeSaverMail = (id: string, name: string, shieldRank: number): CastItemDef => defense({
    id,
    name,
    casts: [
        { spellId: BREATH_OF_LIFE, rank: 5, frequency: 'daily' },
        { spellId: SHIELD, rank: shieldRank, frequency: 'unlimited' },
    ],
    note: 'Second Chance (reaction, once per day, when you would die): the armor casts Breath of Life on you. Shielding Light (2 actions): Shield; after a Shield Block with it you cannot cast Shield again for 10 minutes.',
    noteIt: 'Seconda Possibilità (reazione, una volta al giorno, quando moriresti): l’armatura lancia Respiro di Vita su di te. Luce Protettiva (2 azioni): Scudo; dopo un Blocco con lo Scudo non puoi lanciare di nuovo Scudo per 10 minuti.',
});

const lionsPelt = (id: string, name: string): CastItemDef => defense({
    id,
    name,
    casts: [{ spellId: MESSAGE, rank: 1, frequency: 'hour' }],
    note: 'Contact Ally (1 action, once per hour): only to someone you know is also wearing a lion’s pelt. If you share the insignia, it is heightened to 3rd rank.',
    noteIt: 'Contattare un Alleato (1 azione, una volta all’ora): solo a qualcuno che sai indossare anche una pelle di leone. Se avete lo stesso emblema, è intensificato al 3° rango.',
});

const medusasScream = (id: string, name: string, dc: number): CastItemDef => defense({
    id,
    name,
    casts: [{ spellId: PETRIFY, rank: 6, frequency: 'daily' }],
    printedStats: { dc },
    note: 'Petrifying Gaze (2 actions, once per day): one creature within 30 feet (the range of this casting).',
    noteIt: 'Sguardo Pietrificante (2 azioni, una volta al giorno): una creatura entro 9 m (è la gittata di questo lancio).',
});

const reefHeart = (id: string, name: string, rank: number): CastItemDef => defense({
    id,
    name,
    casts: [{ spellId: CORAL_ERUPTION, rank, frequency: 'daily' }],
    note: '3 actions, once per day. Coral conjured underwater stops dealing damage after 1 minute but stays.',
    noteIt: '3 azioni, una volta al giorno. Il corallo evocato sott’acqua smette di infliggere danni dopo 1 minuto ma resta.',
});

const wardingEscutcheon = (id: string, name: string, spellId: string, rank: number): CastItemDef => defense({
    id,
    name,
    casts: [{ spellId, rank, frequency: 'daily' }],
    note: '1 minute, once per day: a stone building rises around the shield, which becomes its door. The shield can also become a locked door in an adjacent space (a separate activation, not a spell).',
    noteIt: '1 minuto, una volta al giorno: attorno allo scudo sorge un edificio di pietra di cui lo scudo diventa la porta. Lo scudo può anche trasformarsi in una porta chiusa a chiave in uno spazio adiacente (un’attivazione a parte, non un incantesimo).',
});

export const DEFENSES: ItemSpellCategory = {
    items: [
        defense({
            id: 'TPiF3YBADh10JDPV',
            name: 'Amaranthine Pavise',
            casts: [{ spellId: DIVINE_WRATH, rank: 4, frequency: 'daily' }],
            printedStats: { dc: 27 },
            note: '2 actions, once per day. The wrath is good-aligned.',
            noteIt: '2 azioni, una volta al giorno. L’ira è di allineamento buono.',
        }),
        defense({
            id: 'VioxW97SUADl3zTt',
            name: 'Cursebreak Bulwark',
            casts: [{ spellId: CLEANSE_AFFLICTION, rank: 8, frequency: 'daily' }],
            note: 'Reaction, once per day, when a curse spell targets you and the shield is raised: counteract modifier +27 against that curse.',
            noteIt: 'Reazione, una volta al giorno, quando un incantesimo di maledizione ti bersaglia e lo scudo è alzato: modificatore di controbilanciamento +27 contro quella maledizione.',
        }),
        defense({
            id: 'WgxgGLp3q9Et6BwC',
            name: "Faerie Queen's Bower",
            casts: [{ spellId: SAFE_PASSAGE, rank: 4, frequency: 'daily' }],
            note: 'The armor casts it (2 actions, once per day), from your square to a place of relative safety.',
            noteIt: 'Lo lancia l’armatura (2 azioni, una volta al giorno), dal tuo quadretto fino a un luogo relativamente sicuro.',
        }),
        defense({
            id: 'tLNsmY90aN668PMG',
            name: 'Glorious Plate',
            casts: [{ spellId: SANCTUARY, rank: 1, frequency: 'unlimited' }],
            note: 'The armor casts it on you (2 actions).',
            noteIt: 'L’armatura lo lancia su di te (2 azioni).',
        }),
        defense({
            id: 'hY6Qn7HwKxYaGk2S',
            name: 'Guardian Shield',
            casts: [{ spellId: SPIRITUAL_GUARDIAN, rank: 5, frequency: 'daily', noRolls: true }],
            note: '2 actions, once per day, sustained: the guardian carries a shield and cannot attack. It appears next to an ally and Raises a Shield: +2 circumstance bonus to AC; each Sustain it moves to the ally and Raises it again. Reaction, when the ally takes damage beyond the 10 redirected to the guardian: 20 more is prevented and the guardian is Dismissed.',
            noteIt: '2 azioni, una volta al giorno, sostenuta: il guardiano porta uno scudo e non attacca. Appare accanto a un alleato e Alza lo Scudo: bonus di circostanza +2 alla CA; a ogni Sostenere raggiunge l’alleato e lo alza di nuovo. Reazione, quando l’alleato subisce danni oltre i 10 deviati sul guardiano: ne impedisce altri 20 e il guardiano è Congedato.',
        }),
        helmsmansRecourse('19T3MHwhB6Wk4AjV', "Helmsman's Recourse (Greater)", '', ''),
        helmsmansRecourse('kSjfrC31qFi2qovr', "Helmsman's Recourse (Major)", '. You can also breathe underwater for 10 minutes', '. Puoi anche respirare sott’acqua per 10 minuti'),
        herosPlate('qiRJhMvDnuorQZ62', "Hero's Plate", 3),
        herosPlate('ziESwPW9EostyeQn', "Hero's Plate (Greater)", 6),
        defense({
            id: 'jiC2ufyGZmmxiEAm',
            name: "Kizidhar's Shield",
            casts: [
                { spellId: WALL_OF_THORNS, rank: 3, frequency: 'daily', useKey: 'secure-site' },
                { spellId: HEAL, rank: 4, frequency: 'daily', useKey: 'secure-site' },
            ],
            note: 'Secure Site (10 minutes, once per day): plant the shield at the edge of a camp no more than 30 feet on a side. Thorns like Wall of Thorns protect it for 8 hours, and every creature inside is affected by a 3-action Heal. One use covers both.',
            noteIt: 'Mettere al Sicuro il Campo (10 minuti, una volta al giorno): pianti lo scudo al bordo di un accampamento di non più di 9 m di lato. Spine come Muro di Spine lo proteggono per 8 ore, e ogni creatura al suo interno riceve una Guarigione a 3 azioni. Un solo uso vale per entrambi.',
        }),
        lifeSaverMail('h9sZfo6UmHIOU5wb', 'Life-Saver Mail', 5),
        lifeSaverMail('oRBcuFdQDRCn1pwo', 'Life-Saver Mail (Greater)', 9),
        lionsPelt('kPHVVkNSEi1QeEIO', "Lion's Pelt (Chain)"),
        lionsPelt('dXCdg96HwVGT1URT', "Lion's Pelt (Leather)"),
        medusasScream('nzQKwdUxzmmwWtzT', "Medusa's Scream", 30),
        medusasScream('TyW1XOWYMM2xHGaI', "Medusa's Scream (Greater)", 35),
        defense({
            id: 'ScU1DrBKn0ONHnq4',
            name: 'Pillow Shield',
            casts: [{ spellId: ALARM, rank: 1, frequency: 'daily' }],
            note: '2 actions, once per day: centered on the shield, with a mental or an audible alarm.',
            noteIt: '2 azioni, una volta al giorno: centrato sullo scudo, con allarme mentale o sonoro.',
        }),
        reefHeart('uuBhzN6xrplrwKyI', 'Reef Heart', 4),
        reefHeart('RODC2TYO4cUg6fXu', 'Reef Heart (Greater)', 7),
        defense({
            id: '7jGnVnqFt2gFtU1g',
            name: 'Tideplate',
            casts: [{ spellId: WATER_WALK, rank: 2, frequency: 'hour' }],
            note: 'Ride the Waves (2 actions, once per hour): the armor casts it on you.',
            noteIt: 'Cavalcare le Onde (2 azioni, una volta all’ora): l’armatura lo lancia su di te.',
        }),
        defense({
            id: '4MVVw0ExHFqLvKXL',
            name: 'Tiger Shield',
            casts: [{ spellId: ILL_OMEN, rank: 1, frequency: 'daily' }],
            printedStats: { dc: 20 },
            note: 'Tiger’s Eyes (1 action, once per day), with the shield raised: on a target within your melee reach.',
            noteIt: 'Occhi di Tigre (1 azione, una volta al giorno), con lo scudo alzato: su un bersaglio entro la tua portata in mischia.',
        }),
        wardingEscutcheon('TxQvgyLziolSVfqY', 'Warding Escutcheon', COZY_CABIN, 3),
        wardingEscutcheon('K5IWk98rsEMyJ1Xb', 'Warding Escutcheon (Greater)', RESPLENDENT_MANSION, 9),
    ],
    excluded: {},
    otherCasts: {},
    noRankInText: [
        'Amaranthine Pavise → Divine Wrath',
        'Glorious Plate → Sanctuary',
        'Guardian Shield → Spiritual Guardian',
        "Helmsman's Recourse (Greater) → Water Walk",
        "Helmsman's Recourse (Major) → Water Walk",
        "Hero's Plate → Heroism",
        "Kizidhar's Shield → Wall of Thorns",
        'Life-Saver Mail → Breath of Life',
        'Life-Saver Mail (Greater) → Breath of Life',
        "Medusa's Scream → Petrify",
        "Medusa's Scream (Greater) → Petrify",
        'Pillow Shield → Alarm',
        'Reef Heart → Coral Eruption',
        'Tideplate → Water Walk',
        'Tiger Shield → Ill Omen',
        'Warding Escutcheon → Cozy Cabin',
        'Warding Escutcheon (Greater) → Resplendent Mansion',
    ],
    checkedByHand: {
        "Kizidhar's Shield → Heal": '«a three-action Heal spell cast at 4th rank by the shield»',
    },
};
