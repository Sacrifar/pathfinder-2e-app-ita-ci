import type { Character } from '../types';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { getContentNameIt } from '../data/translations';
import { getEffectiveToggles } from './situationalToggles';
import type { OutcomeNote } from './situationalEffects';
import type { SourcedOutcomeNote } from './strikeOutcomeNotes';

type Reminder = OutcomeNote & { toggle?: string };
const hit = (text: string, textIt: string): Reminder => ({ outcomes: ['success', 'criticalSuccess'], text, textIt });
const crit = (text: string, textIt: string): Reminder => ({ outcomes: ['criticalSuccess'], text, textIt });
const splash = (text: string, textIt: string): Reminder => ({ outcomes: ['success', 'criticalSuccess', 'failure'], text, textIt });
const attack = (text: string, textIt: string): Reminder => ({ outcomes: ['success', 'criticalSuccess', 'failure', 'criticalFailure'], text, textIt });

const blasting = (dc: number) => splash(
    `Within 10 feet of the blast, each creature must pass a DC ${dc} Fortitude save or be Deafened through its next turn.`,
    `Entro 3 m dall’esplosione, ogni creatura che fallisce il TS su Tempra CD ${dc} è Assordata fino alla fine del proprio turno successivo.`);
const lightning = hit('The target is Off-Guard until your next turn starts.', 'Il bersaglio è Impreparato fino all’inizio del tuo prossimo turno.');
const boulder = (size: string, sizeIt: string, hardness: number, hp: number) => [
    splash(`A 5-foot cube pushes the primary target 5 feet away from you if ${size} or smaller. Splash area becomes difficult terrain until the boulder crumbles (Hardness ${hardness}, −1/round, ${hp} HP).`,
        `Il cubo di 1,5 m spinge via di 1,5 m il bersaglio principale di taglia ${sizeIt} o inferiore. Terreno difficile nell’area di spargimento finché il masso non si sgretola (Durezza ${hardness}, −1/round, ${hp} PF).`),
    crit('The target also falls Prone.', 'Il bersaglio cade anche Prono.'),
];
const chop = { ...hit('A plant or wooden target is Clumsy 1 for 1 minute.', 'Il bersaglio vegetale o di legno è Maldestro 1 per 1 minuto.'), toggle: 'chop-down' };
const crystals = hit('While bleeding, the target loses 5 feet of Speed. The target can Interact to pull out the shards and lower the recovery DC.',
    'Finché sanguina, il bersaglio subisce −1,5 m alla Velocità. Può Interagire per estrarre le schegge e ridurre la CD per fermare il sanguinamento.');

const success = (text: string, textIt: string): Reminder => ({ outcomes: ['success'], text, textIt });
const drake = (en: string, it: string) => [
    splash('Only for Drake Shot (3 actions, once daily), add 1 splash damage per weapon die to the target and creatures within 5 feet.',
        'Solo con il Colpo del Draghetto (3 azioni, una volta al giorno), aggiungi 1 danno da spargimento per dado dell’arma al bersaglio e alle creature entro 1,5 m.'),
    hit(`Only for Drake Shot, ${en}`, `Solo con il Colpo del Draghetto, ${it}`),
];
const dread = [
    success('The target is Frightened 1.', 'Il bersaglio è Spaventato 1.'),
    crit('The target is Frightened 2.', 'Il bersaglio è Spaventato 2.'),
];
const daisy = (dc: number) => hit(`The target is Dazzled for 1 round unless it passes a DC ${dc} Fortitude save.`,
    `Se fallisce il TS su Tempra CD ${dc}, il bersaglio è Abbagliato per 1 round.`);
const frost = (feet: number, metres: string) => hit(`The target takes a status penalty of ${feet} feet to all Speeds through its next turn.`,
    `Il bersaglio subisce −${metres} m di status a tutte le Velocità fino alla fine del suo prossimo turno.`);
const ghost = (value: number) => splash(`Only undead and creatures with void healing take damage. If damaged, the primary target is Enfeebled ${value} until your next turn starts.`,
    `Danni solo a non morti e creature con guarigione del vuoto. Se subisce danni, il bersaglio principale è Indebolito ${value} fino all’inizio del tuo prossimo turno.`);
const remove = (dc: number) => ({
    en: `The target can Escape (DC ${dc}) or spend 3 Interact actions in total to end all effects. Others can help.`,
    it: `Per terminare tutti gli effetti il bersaglio può Sfuggire (CD ${dc}) o Interagire 3 volte in totale, anche con l’aiuto di altri.`,
});
const glue = (feet: number, metres: string, dc: number) => [
    hit(`Outside water, the target takes a status penalty of ${feet} feet to all Speeds for 1 minute. ${remove(dc).en}`,
        `Fuori dall’acqua, il bersaglio subisce −${metres} m di status a tutte le Velocità per 1 minuto. ${remove(dc).it}`),
    crit('Outside water, the target is also Immobilized against a solid surface for 1 round. A winged flier lands safely and can’t Fly for 1 round.',
        'Fuori dall’acqua, se tocca una superficie solida è anche Immobilizzato per 1 round. Se vola con le ali, atterra senza danni e non può Volare per 1 round.'),
];
const goo = (feet: number, metres: string, dc: number) => hit(`The target takes a circumstance penalty of ${feet} feet to all Speeds. ${remove(dc).en}`,
    `Il bersaglio subisce −${metres} m di circostanza a tutte le Velocità. ${remove(dc).it}`);
const mud = crit('The target is Dazzled until your next turn starts.', 'Il bersaglio è Abbagliato fino all’inizio del tuo prossimo turno.');
const necrotic = (value: number) => [
    splash('Only living creatures take damage.', 'Danni solo alle creature viventi.'),
    crit(`The primary target is Sickened ${value}.`, `Il bersaglio principale è Nauseato ${value}.`),
];

const peshpine = (value: number) => hit(`The target is Stupefied ${value} through its next turn.`,
    `Il bersaglio è Sbigottito ${value} fino alla fine del suo prossimo turno.`);
const pressure = (size: string, sizeIt: string) => [
    hit(`Push the target 5 feet away from you if ${size} or smaller.`,
        `Spingi via di 1,5 m il bersaglio se è di taglia ${sizeIt} o inferiore.`),
    crit('The target falls Prone.', 'Il bersaglio cade Prono.'),
];
const redpitch = (value: number) => crit(`The target is Clumsy ${value} until your next turn starts.`,
    `Il bersaglio è Maldestro ${value} fino all’inizio del tuo prossimo turno.`);
const skunk = (dc: number) => splash(
    `Fortitude DC ${dc} for creatures hit or in the splash area (one degree better for splash). Critical success negates. Success gives Sickened 1. Failure adds Slowed 1 while sickened. Critical failure gives Sickened 2, the same slowing and Blinded for 1 round.`,
    `Tempra CD ${dc} per chi è colpito o nell’area di spargimento (un grado meglio nell’area). Successo critico senza effetti. Successo, Nauseato 1. Fallimento, anche Rallentato 1 finché Nauseato. Fallimento critico, Nauseato 2, stesso rallentamento e Accecato per 1 round.`);
const spider = crit('Instead of critical specialization, apply persistent poison damage of 1d4 plus the number of weapon damage dice.',
    'Al posto della specializzazione critica, infliggi danni persistenti da veleno pari a 1d4 più il numero di dadi di danno dell’arma.');
const sulfur = [
    success('The target takes a −1 status penalty to Perception checks and attack rolls through its next turn, with 1 minute of immunity to further effects.',
        'Il bersaglio subisce −1 di status alle prove di Percezione e ai tiri per colpire fino alla fine del suo prossimo turno. Immunità a nuovi effetti per 1 minuto.'),
    crit('The target becomes Sickened 1 and is immune to further effects for 1 minute.',
        'Il bersaglio diventa Nauseato 1 ed è immune a nuovi effetti per 1 minuto.'),
];
const tallow = crit('A living target is Sickened 1 and can’t reduce it below 1 while taking persistent fire damage from this bomb.',
    'Il bersaglio vivente è Nauseato 1 e non può scendere sotto 1 finché subisce i danni persistenti da fuoco della bomba.');
const vapor = [
    success('Through its next turn the target must pass a DC 5 flat check before each concentrate action.',
        'Fino alla fine del suo prossimo turno, il bersaglio deve superare una prova semplice CD 5 prima di ogni azione con il tratto concentrazione.'),
    crit('For 1 minute the target must pass a DC 5 flat check before each concentrate action.',
        'Per 1 minuto il bersaglio deve superare una prova semplice CD 5 prima di ogni azione con il tratto concentrazione.'),
];
const water = hit('The target can immediately attempt a DC 10 flat check to end persistent acid or fire damage.',
    'Il bersaglio può tentare subito una prova semplice CD 10 per terminare i danni persistenti da acido o fuoco.');
const douse = [water, hit('A hit extinguishes an unattended nonmagical fire (one square for a larger fire).',
    'Se colpisci un fuoco non magico incustodito, lo spegni (un quadretto se è più grande).')];
const douseArea = [water, splash('Extinguish nonmagical fires in the splash area.', 'Spegni i fuochi non magici nell’area di spargimento.')];

// Foundry weapon ids. Only reminders for the table, never another copy of the dice already in the roll.
const notes: Record<string, Reminder[]> = {
    'jkwhiuaoSsJAgkgi': [crit('Expose the target to black scorpion venom (Fortitude DC 36, up to 6 rounds).',
        'Esponi il bersaglio al veleno di scorpione nero (Tempra CD 36, massimo 6 round).')], // Black Scorpion Stingmace
    'tNue4PqJe85ZEE5v': [crit('If the target wasn’t already bleeding, gain 1d8 temporary HP for 1 minute.',
        'Se il bersaglio non sanguinava già, ottieni 1d8 PF temporanei per 1 minuto.')], // Bloodletting Kukri
    '7irlzyZA50KqTwce': [{ ...attack('While insulted, check for a misfire before each attack (DC 5 flat check). Failure jams the gun and makes the Strike a critical failure.',
        'Finché è Insultato, verifica l’inceppamento prima di ogni attacco (prova semplice CD 5). Se fallisci, l’arma si inceppa e il Colpo è un fallimento critico.'), toggle: 'insulted-weapon' }], // Boastful Hunter
    'h2UebueRKfVLwKOa': [hit('Apply a Warpwave to the creature hit.', 'Applica un’Ondata Deformante alla creatura colpita.')], // Cane of the Maelstrom
    'xBp6xT689GGCYr35': [crit('On a ranged hit, the target is Dazzled for 1 minute unless it passes a DC 19 Fortitude save.',
        'Se il Colpo è a distanza, il bersaglio è Abbagliato per 1 minuto se fallisce il TS su Tempra CD 19.')], // Dazzling Shortbow
    'XOXUFjBGO6azymyb': [attack('Roll 1d8 for the type of all weapon damage. Roll 1d8 again and add 1d6 damage of the second type. In order: acid, cold, electricity, fire, sonic, bludgeoning, piercing, slashing.',
        'Tira 1d8 per il tipo di danno dell’arma. Tira di nuovo 1d8 e aggiungi 1d6 danni del secondo tipo. In ordine: acido, freddo, elettricità, fuoco, sonoro, contundente, perforante, tagliente.')], // Erraticannon
    'w7usWIc20eklVVXT': [crit('An unholy target becomes Frightened 1.', 'Se ha il tratto sacrilego, il bersaglio è Spaventato 1.')], // Fearcutter
    'dfheZ5lK0thQUTVT': [hit('Use 1d8 instead of 1d6 for the wounding rune. While bleeding, the target takes a −2 status penalty to saves against disease.',
        'Usa 1d8 al posto di 1d6 per la runa di Ferimento. Finché sanguina, il bersaglio subisce −2 di status ai TS contro le malattie.')], // Flaying Knife
    '2z4GSaKaVX22kzPU': [crit('For 1 minute the target is Enfeebled 1 and you gain 1d8 temporary HP.',
        'Per 1 minuto il bersaglio è Indebolito 1 e tu ottieni 1d8 PF temporanei.')], // Gluttonous Spear
    'dIUmjoLjlcrKgXbH': [crit('One successful flat check ends both persistent fire and bleed damage.',
        'Una sola prova semplice riuscita termina sia i danni persistenti da fuoco sia il sanguinamento.')], // Golden Blade of Mzali
    'z9T4c1hXwOotsMCp': [splash('Only unholy creatures take damage.', 'Solo le creature con il tratto sacrilego subiscono danni.')], // Holy Water
    'O7pgJB6M5UqUZ9Qq': [hit('All fire damage from this weapon ignores fire resistance, including persistent damage and venom.',
        'Tutti i danni da fuoco dell’arma ignorano la resistenza al fuoco, compresi quelli persistenti e del veleno.')], // Hyldarf's Fang
    'vVVorEuulaPUDHM0': [crit('A construct must pass a DC 35 Fortitude save or become Stunned 1.',
        'Un costrutto che fallisce il TS su Tempra CD 35 è Stordito 1.')], // Jistkan Colossus Crusher
    'Hz9ivObyYZryi8uW': [hit('Other enemies within 30 feet who see the target as an ally take 1d6 mental damage. Double mental damage for a close or magical bond.',
        'Gli altri nemici entro 9 m che considerano il bersaglio un alleato subiscono 1d6 danni mentali. Raddoppia i danni mentali per legami stretti o magici.')], // Kithrender
    'RgVOC3rpptrwENbu': [crit('Once per 10 minutes, Leap as a free action (Spring-Heeled Jack can Vault).',
        'Una volta ogni 10 minuti puoi Saltare come azione gratuita (o Volteggiare, se sei Spring-Heeled Jack).')], // Little Love
    'ZvIEJCY60fHqzl6r': [crit('Poison makes the target Sickened 1 unless it passes a DC 19 Fortitude save.',
        'Se fallisce il TS su Tempra CD 19, il bersaglio è Nauseato 1 per il veleno.')], // Serpent Dagger
    'bL0FbIMucp28oocF': [crit('You take 1d6 persistent bleed damage and −2 to the flat check to stop it. Success exposes you to Verex’s Ruin (Fortitude DC 22).',
        'Subisci 1d6 danni persistenti da sanguinamento e −2 alla prova semplice per fermarli. Se riesci, ti esponi alla Rovina di Verex (Tempra CD 22).')], // Shard of Self-Destruction
    'EGhUorZhB7nV73Ev': [splash('Only creatures with the holy trait take damage.', 'Solo le creature con il tratto sacro subiscono danni.')], // Unholy Water
    'dsMkvuLgpOOGLWDy': [blasting(28)], // Blasting Stone (Greater)
    'Xnqglykl3Cif8rN9': [blasting(17)], // Blasting Stone (Lesser)
    'IuGydh0En8LbfnWo': [blasting(36)], // Blasting Stone (Major)
    'JOaELkzLWTywhn5Z': [blasting(20)], // Blasting Stone (Moderate)
    'r2iTRbt1zpkAqHj2': [lightning], // Bottled Lightning (Greater)
    'AFR01HVd7DcZvkpP': [lightning], // Bottled Lightning (Lesser)
    'rpbbfkexLhtadBDV': [lightning], // Bottled Lightning (Major)
    '97QyNEOAyYLdGaYc': [lightning], // Bottled Lightning (Moderate)
    'sjOkiftTv4KbR2c0': boulder('Medium', 'Media', 5, 20), // Boulder Seed
    'OHwsumgfO1oyH7KL': boulder('Large', 'Grande', 10, 40), // Boulder Seed (Greater)
    '0liiZqvhcM69tKl9': [chop], // Carver-cutter
    'MNx8UznusoyRy06k': [chop], // Carver-cutter (Greater)
    'O5PgCWNhFtTFL7S5': [chop], // Carver-cutter (Major)
    'ePmUVkh4NgM4eGdR': [chop], // Carver-cutter (True)
    'ivaL0xt33k6QNwQK': [crystals], // Crystal Shards (Greater)
    'V2knI4GpdJYLupjg': [crystals], // Crystal Shards (Major)
    'V4wgOWYmHlbSZsVG': [crystals], // Crystal Shards (Moderate)
    'FU9tZ3neEPM8szay': drake('the target is Sickened 1.', 'il bersaglio è Nauseato 1.'), // Drake Rifle (Acid)
    '5TOdQaW1XEjDhTP0': drake('the target takes a status penalty of 10 feet to all Speeds for 1 minute.', 'il bersaglio subisce −3 m di status a tutte le Velocità per 1 minuto.'), // Drake Rifle (Cold)
    'h1G2xCiMrHd7uFko': drake('the target is Dazzled and Off-Guard for 1d4 rounds.', 'il bersaglio è Abbagliato e Impreparato per 1d4 round.'), // Drake Rifle (Electricity)
    'Gfu13B6b9eDdHCtV': drake('push the target 10 feet away. If on the ground, it falls Prone.', 'spingi via il bersaglio di 3 m. Se poggia al suolo, cade Prono.'), // Drake Rifle (Fire)
    'ywUMtG1viqbnDFYT': drake('the target is Enfeebled 1 and Clumsy 1 for 1 minute.', 'il bersaglio è Indebolito 1 e Maldestro 1 per 1 minuto.'), // Drake Rifle (Poison)
    'kpJmjm843vaMZjIu': dread, // Dread Ampoule (Greater)
    'ds0OdA989ZZw9km1': dread, // Dread Ampoule (Lesser)
    'MCHYtxP8E7njLC3s': dread, // Dread Ampoule (Major)
    'IvFEJqp2MUew65nQ': dread, // Dread Ampoule (Moderate)
    'xZFT5JdEvDi7q467': [daisy(16)], // Dwarven Daisy (Lesser)
    'Do4rJuA1nhr2TTiF': [daisy(18)], // Dwarven Daisy (Moderate)
    'intVPcEzbE9o4NQd': [frost(10, '3')], // Frost Vial (Greater)
    'EpxmUtLpCkE8R6KJ': [frost(5, '1,5')], // Frost Vial (Lesser)
    '4DJQID8GIlxQ7b9C': [frost(15, '4,5')], // Frost Vial (Major)
    'nVvH1ZcM7OwIVIs8': [frost(10, '3')], // Frost Vial (Moderate)
    '28osNZINXLWzqzUL': [ghost(2)], // Ghost Charge (Greater)
    'LNd5u19GqC51ngby': [ghost(1)], // Ghost Charge (Lesser)
    'i7bJcib5TUJKOd4Z': [ghost(2)], // Ghost Charge (Major)
    'Wf94e8YNhZdIvWc9': [ghost(1)], // Ghost Charge (Moderate)
    '5Qkz4RVJr2Kx3RL6': glue(15, '4,5', 28), // Glue Bomb (Greater)
    'T6Appwwl6nUl56Xj': glue(10, '3', 17), // Glue Bomb (Lesser)
    'BxJNWWvpxacDIsdt': glue(20, '6', 37), // Glue Bomb (Major)
    'evBPzM1VsuYcoenn': glue(15, '4,5', 19), // Glue Bomb (Moderate)
    'SAtG9jrqey2y8EGb': [goo(10, '3', 26)], // Goo Grenade (Greater)
    't2A5PzInAqmErLzK': [goo(5, '1,5', 15)], // Goo Grenade (Lesser)
    'W0RWd2E0jkF2ZXhf': [goo(10, '3', 35)], // Goo Grenade (Major)
    'wi97vRj8IXx3wLmZ': [goo(5, '1,5', 17)], // Goo Grenade (Moderate)
    '9j3sqH9sG5mUe6rI': [mud], // Mud Bomb (Greater)
    'HtBqmBFYuxJp2QiZ': [mud], // Mud Bomb (Lesser)
    'Djp91D21I6QW6dlw': [mud], // Mud Bomb (Major)
    '0U4qXSxfZDMIJDtA': [mud], // Mud Bomb (Moderate)
    'u41wQz3bgu6J1XKo': necrotic(3), // Necrotic Bomb (Greater)
    '8JnOYyTdatqRnAV4': necrotic(1), // Necrotic Bomb (Lesser)
    'RC8EmoFiMITFUopr': necrotic(4), // Necrotic Bomb (Major)
    'moBSgma1rtJqh7Rp': necrotic(2), // Necrotic Bomb (Moderate)
    'ZVhSxudgfnSO4AMd': [peshpine(2)], // Peshpine Grenade (Greater)
    'c124j3cpv8rl5MLp': [peshpine(1)], // Peshpine Grenade (Lesser)
    'b1gx7ZhuFJAyJOo8': [peshpine(3)], // Peshpine Grenade (Major)
    'AvGZqDfalwwbYFvA': [peshpine(1)], // Peshpine Grenade (Moderate)
    'DheIz1WCPXwUhxQD': pressure('Medium', 'Media'), // Pressure Bomb (Greater)
    'HYxnpGzoDL70FrVs': pressure('Tiny', 'Minuscola'), // Pressure Bomb (Lesser)
    'Otd9pV58s2LFK1gW': [
        hit('First push Medium or smaller creatures taking splash damage 5 feet away from the target.', // Pressure Bomb (Major)
            'Prima allontana di 1,5 m dal bersaglio le creature di taglia Media o inferiore che subiscono danni da spargimento.'),
        ...pressure('Large', 'Grande'),
    ],
    'da6nSPRUwGicvx3c': pressure('Small', 'Piccola'), // Pressure Bomb (Moderate)
    'CS3mKu9koUfRiHJo': [redpitch(2)], // Redpitch Bomb (Greater)
    'HtcjYkGS8vuC0e7T': [redpitch(1)], // Redpitch Bomb (Lesser)
    'riHdB9PBAXZUMsWC': [redpitch(3)], // Redpitch Bomb (Major)
    'qWRigVOjyLvSW6UA': [redpitch(1)], // Redpitch Bomb (Moderate)
    '7WwKI53IcXVIHbkh': [skunk(28)], // Skunk Bomb (Greater)
    '3Sij5RwC6Z1ZVuFp': [skunk(15)], // Skunk Bomb (Lesser)
    'Dv1bozSbR39McpWd': [skunk(37)], // Skunk Bomb (Major)
    'm091zbWD9EoH6kWC': [skunk(17)], // Skunk Bomb (Moderate)
    '70H54rIRjO9fJkdt': [spider], // Spider Gun
    'ET88qMrIBXBCWI5J': [spider], // Spider Gun (Greater)
    'LGbyZ4z6SLRC1cuB': [spider], // Spider Gun (Major)
    '2GngLv6m3uHObFGZ': sulfur, // Sulfur Bomb (Greater)
    'ndVATyJ2c8Ka3HKm': sulfur, // Sulfur Bomb (Lesser)
    'yPndyLkx3Nj2GMiz': sulfur, // Sulfur Bomb (Major)
    '2pfEtA97lpG93kG2': sulfur, // Sulfur Bomb (Moderate)
    '5IUyrJItXkMASgmq': [tallow], // Tallow Bomb (Greater)
    'OOqno1OwqJQBEtXe': [tallow], // Tallow Bomb (Lesser)
    'l29fzEJ6SSIP2wJn': [tallow], // Tallow Bomb (Major)
    '4pVGwkVi6izoUuLC': [tallow], // Tallow Bomb (Moderate)
    '0MPBjp2lOYVCsgeg': vapor, // Vexing Vapor (Greater)
    'Bb3cvysXG8rCM5FM': vapor, // Vexing Vapor (Lesser)
    'RXpM5Kbuf3BYfK6f': vapor, // Vexing Vapor (Major)
    'Z9TThSU2KtCX9gfD': vapor, // Vexing Vapor (Moderate)
    'itn6l0yJGRw7EFwu': douseArea, // Water Bomb (Greater)
    'BG04L9GjWerSgWX3': douse, // Water Bomb (Lesser)
    'EjJUCXG4Yr3T6DTM': douseArea, // Water Bomb (Major)
    'hZ0s1gz0Cr0LGOLG': douse, // Water Bomb (Moderate)
};

export function hasWeaponStrikeNote(weapon: LoadedWeapon): boolean {
    return Object.prototype.hasOwnProperty.call(notes, weapon.id);
}

export function weaponStrikeNotes(character: Character, weapon: LoadedWeapon): SourcedOutcomeNote[] {
    if (!hasWeaponStrikeNote(weapon)) return [];
    const source = weapon.name;
    const sourceIt = getContentNameIt('equipment', source);
    return notes[weapon.id].filter(n => !n.toggle || getEffectiveToggles(character).has(n.toggle))
        .map(({ outcomes, text, textIt }) => ({ source, sourceIt, outcomes, text, textIt }));
}
