/**
 * Creature uniche NON ostili (alleate o neutrali) dell'archivio del GM: copiate nel bestiario partono già come PNG
 * (`isNpc: true`, il GM può sempre cambiarlo dall'editor). Le uniche nemiche NON stanno qui e restano mostri.
 *
 * Gli slug sono gli id dell'indice creature (`CreatureIndexEntry.id`, `db:<slug>` nella sessione). La classificazione è
 * in docs/report/png-unici-classificazione/ (motivo e prova di ogni riga) e il riepilogo in docs/report/png-unici.md.
 * Un test (creatureNpcDefaults.test.ts) controlla che ogni slug esista nell'indice, sia unico e sia una creatura «unique».
 *
 * Modulo foglia, caricato solo da GMCreatureBrowser (lazy): niente import di dati di gioco.
 */
import type { GMMonster } from './gmMonsters';

export const NPC_DEFAULT_SLUGS: readonly string[] = [
    'abstalar-zantus', 'alyce-quinley', 'augrael','blessed-uirch-of-the-burning-suns', 'brinna',
    'dimari-diji', 'drusilla', 'edgrin-galesong', 'eleukas', 'emorga-all-seer', 'fallenta', 'iapholi',
    'inizkar', 'jamandi-aldori', 'kelda-halrig', 'krohan-veldollow', 'liralarue', 'lisavet', 'mpondo', 'neshkefru', 'nketiah',
    'nkiruka', 'nolly-peltry', 'ordwi', 'otari-ilvashti', 'quara-orshendiel', 'queen-telandia-edasseril', 'rain-in-cloudy-day',
    'renali', 'sakuachi', 'shou-matsuki', 'sigrid-jandevik', 'sié-goluo', 'stoneriver', 'takulu-ot',
    'temteki', 'terrion-numesti', 'uirch-of-the-burning-suns', 'usilket', 'varilyn-vare-eridge', 'warbal-bumblebrasher',
    'wendlyn', 'wrin-sivinxi', 'yoh-souran', 'zellara-esmeranda', 'zhi-hui',
];

const NPC_DEFAULT_SET: ReadonlySet<string> = new Set(NPC_DEFAULT_SLUGS);

/** True se la creatura dell'indice con questo id (slug, senza il prefisso `db:`) parte come PNG. */
export function isNpcByDefault(creatureId: string): boolean {
    return NPC_DEFAULT_SET.has(creatureId);
}

/**
 * Mostro convertito dall'archivio con il PNG di partenza: `isNpc: true` solo se lo slug è nell'elenco, altrimenti il mostro
 * resta com'è (il campo si scrive solo `true`, mai `false`). Non cambia un `isNpc` già presente.
 */
export function withNpcDefault(monster: GMMonster, creatureId: string): GMMonster {
    if (monster.isNpc === true || !isNpcByDefault(creatureId)) return monster;
    return { ...monster, isNpc: true };
}
