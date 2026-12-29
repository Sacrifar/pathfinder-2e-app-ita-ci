/** Danni senza formula strutturata né @Damage. Una voce per tiro, mai una somma fra alternative.
 * L'eventuale incremento vale per ciascuna parte del tiro (entrambe per Plasma Whirl). */
interface ProseDamage {
    damage: string;
    targetKey: string;
    increment?: string;
    interval: number;
}

const roll = (damage: string, targetKey: string, increment?: string, interval = 1): ProseDamage =>
    ({ damage, targetKey, increment, interval });

const physical = (dice: string, targetKey: string, increment?: string, interval = 1) =>
    ['bludgeoning', 'piercing', 'slashing'].map(type => roll(`${dice} ${type}`, targetKey, increment, interval));

export const SPELL_PROSE_DAMAGE: Readonly<Record<string, readonly ProseDamage[]>> = {
    'Spirit Object': physical('2d4', 'spell.roll.objectStrike', '2d4'),
    'Unravel Knowledge': [
        roll('3d8 mental', 'spell.roll.otherAbilities', '1d8'),
        roll('3d4 mental', 'spell.roll.basicOrUntrained', '1d4'),
    ],
    'Unsettling Perspective': [roll('2d10 mental', 'spell.roll.willSave', '1d10', 2)],
    'Phantasmal Custodians': [roll('1d6 force', 'spell.roll.hostileFist')],
    'Sacred Beasts': physical('2d6', 'spell.roll.sacredAnimal', '2d6'),
    'Threefold Limb': [
        roll('2d6 cold', 'spell.roll.ice', '2d6'),
        roll('2d6 bludgeoning', 'spell.roll.liquidWater', '2d6'),
        roll('2d6 fire', 'spell.roll.steam', '2d6'),
    ],
    'Avenging Wildwood': physical('2d8', 'spell.roll.branchesStrike', '1d8', 2),
    'Blazing Bolt': [
        roll('2d6 fire', 'spell.roll.oneAction', '1d6'),
        roll('4d6 fire', 'spell.roll.perRay', '2d6'),
    ],
    'Flame Wisp': [roll('1d4 fire', 'spell.roll.wisp', '1d4', 2)],
    'Iron Gut': [roll('1d6', 'spell.roll.expelledObject')],
    'One with Plants': [roll('10d6', 'spell.roll.damagedPlant')],
    'Cup of Dust': [
        roll('1d4', 'spell.roll.failureHourly', '1d4', 3),
        roll('2d4', 'spell.roll.criticalFailureHourly', '2d4', 3),
    ],
    'One with Stone': [roll('10d6', 'spell.roll.damagedStone')],
    'Soul Cutter': [
        roll('3d6 spirit', 'spell.roll.oneAction', '1d6'),
        roll('6d6 spirit', 'spell.roll.multipleActionsHalf', '2d6'),
    ],
    'Unseasonable Squall': [roll('2d6 bludgeoning', 'spell.roll.flying')],
    // Il persistente delle formiche ha già il suo pulsante in spellPersistentFromText.
    'Cinder Swarm': [
        roll('3d6 piercing', 'spell.roll.fireAnts', '2d6'),
        roll('3d6 fire', 'spell.roll.fireflies', '2d6'),
    ],
    'Phantasmal Protagonist': [roll('4d6+6 mental', 'spell.roll.hero', '1d6')],
    'Plasma Whirl': [
        roll('2d6 electricity + 2d6 fire', 'spell.roll.oneAction', '1d6', 2),
        roll('5d6 electricity + 5d6 fire', 'spell.roll.multipleActions', '2d6', 2),
    ],
    'Ravening Maw': [roll('5d4 mental', 'spell.roll.withoutFeeding', '1d4')],
    'Bound in Death': [roll('6d8', 'spell.roll.sustainSelf', '3d8', 2)],
    'Puppet Strings': physical('7d6', 'spell.roll.forcedStrike'),
    'Storm of Vengeance': [
        roll('4d8 acid', 'spell.roll.acidRain'),
        roll('4d10 bludgeoning', 'spell.roll.hail'),
        roll('7d6 electricity', 'spell.roll.lightning'),
    ],
    'Upheaval': [roll('11d6 bludgeoning', 'spell.roll.collapse')],
};
