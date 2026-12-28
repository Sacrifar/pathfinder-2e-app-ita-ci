/**
 * Numeri dei compagni animali trascritti a mano dal Player Core (Remaster), «Animal Companions» pp. 206-212: solo cifre e nomi di regole.
 * NON derivano da data/pets.ts: servono a controllarlo. Foundry non ha i blocchi dei compagni, quindi l'oracolo e' il manuale.
 */
export interface OracleAttack { name: string; die: 4 | 6 | 8; type: 'piercing' | 'slashing' | 'bludgeoning'; traits: string[]; poison?: [number, number] }

export interface OracleCompanion {
    id: string;
    sizes: string[];
    hp: number;
    /** Modificatori: For, Des, Cos, Int, Sag, Car */
    attributes: [number, number, number, number, number, number];
    skill: string;
    speed: Record<string, number>;
    senses: Array<'low-light' | 'scent' | 'darkvision' | 'echolocation'>;
    attacks: OracleAttack[];
}

const a = (name: string, die: 4 | 6 | 8, type: OracleAttack['type'], ...traits: string[]): OracleAttack => ({ name, die, type, traits });

export const PLAYER_CORE_COMPANIONS: OracleCompanion[] = [
    { id: 'ape', sizes: ['small'], hp: 8, attributes: [3, 1, 2, -4, 2, 0], skill: 'intimidation', speed: { land: 25, climb: 25 }, senses: ['low-light'], attacks: [a('Fist', 8, 'bludgeoning')] },
    { id: 'arboreal-sapling', sizes: ['small'], hp: 8, attributes: [3, 1, 2, -4, 2, 0], skill: 'stealth', speed: { land: 25 }, senses: ['low-light'], attacks: [a('Branch', 8, 'bludgeoning')] },
    { id: 'badger', sizes: ['small'], hp: 8, attributes: [2, 2, 2, -4, 2, 0], skill: 'survival', speed: { land: 25, burrow: 10, climb: 10 }, senses: ['low-light', 'scent'], attacks: [a('Jaws', 8, 'piercing'), a('Claw', 6, 'slashing', 'agile')] },
    { id: 'bat', sizes: ['small'], hp: 6, attributes: [2, 3, 2, -4, 1, 0], skill: 'stealth', speed: { land: 15, fly: 30 }, senses: ['echolocation', 'low-light'], attacks: [a('Jaws', 6, 'piercing', 'finesse'), a('Wing', 4, 'slashing', 'agile', 'finesse')] },
    { id: 'bear', sizes: ['small'], hp: 8, attributes: [3, 2, 2, -4, 1, 0], skill: 'intimidation', speed: { land: 35 }, senses: ['low-light', 'scent'], attacks: [a('Jaws', 8, 'piercing'), a('Claw', 6, 'slashing', 'agile')] },
    { id: 'bird', sizes: ['small'], hp: 4, attributes: [2, 3, 1, -4, 2, 0], skill: 'stealth', speed: { land: 10, fly: 60 }, senses: ['low-light'], attacks: [a('Jaws', 6, 'piercing', 'finesse'), a('Talon', 4, 'slashing', 'agile', 'finesse')] },
    { id: 'boar', sizes: ['small'], hp: 8, attributes: [3, 1, 2, -4, 2, 0], skill: 'survival', speed: { land: 35 }, senses: ['low-light', 'scent'], attacks: [a('Tusk', 8, 'piercing')] },
    { id: 'cat', sizes: ['small'], hp: 4, attributes: [2, 3, 1, -4, 2, 0], skill: 'stealth', speed: { land: 35 }, senses: ['low-light', 'scent'], attacks: [a('Jaws', 6, 'piercing', 'finesse'), a('Claw', 4, 'slashing', 'agile', 'finesse')] },
    { id: 'crocodile', sizes: ['small'], hp: 6, attributes: [3, 2, 2, -4, 1, 0], skill: 'stealth', speed: { land: 20, swim: 25 }, senses: ['low-light'], attacks: [a('Jaws', 8, 'piercing'), a('Tail', 6, 'bludgeoning', 'agile')] },
    { id: 'dromaeosaur', sizes: ['small'], hp: 6, attributes: [2, 3, 2, -4, 1, 0], skill: 'stealth', speed: { land: 50 }, senses: ['low-light', 'scent'], attacks: [a('Jaws', 8, 'piercing', 'finesse'), a('Talon', 6, 'slashing', 'agile', 'finesse')] },
    { id: 'horse', sizes: ['medium', 'large'], hp: 8, attributes: [3, 2, 2, -4, 1, 0], skill: 'survival', speed: { land: 40 }, senses: ['low-light', 'scent'], attacks: [a('Hoof', 6, 'bludgeoning', 'agile')] },
    { id: 'riding-drake', sizes: ['large'], hp: 8, attributes: [2, 1, 2, -4, 1, 2], skill: 'intimidation', speed: { land: 45 }, senses: ['darkvision'], attacks: [a('Jaws', 8, 'piercing'), a('Tail', 6, 'bludgeoning')] },
    {
        id: 'scorpion', sizes: ['small'], hp: 6, attributes: [3, 3, 1, -4, 1, 0], skill: 'stealth', speed: { land: 30 }, senses: ['darkvision'],
        attacks: [{ name: 'Stinger', die: 6, type: 'piercing', traits: [], poison: [1, 2] }, a('Pincer', 6, 'slashing', 'agile')],
    },
    { id: 'shark', sizes: ['small'], hp: 6, attributes: [3, 2, 2, -4, 1, 0], skill: 'stealth', speed: { swim: 40 }, senses: ['scent'], attacks: [a('Jaws', 8, 'piercing')] },
    { id: 'snake', sizes: ['small'], hp: 6, attributes: [3, 3, 1, -4, 1, 0], skill: 'stealth', speed: { land: 20, climb: 20, swim: 20 }, senses: ['low-light', 'scent'], attacks: [a('Jaws', 8, 'piercing', 'finesse')] },
    { id: 'wolf', sizes: ['small'], hp: 6, attributes: [2, 3, 2, -4, 1, 0], skill: 'survival', speed: { land: 40 }, senses: ['low-light', 'scent'], attacks: [a('Jaws', 8, 'piercing', 'finesse')] },
];
