/**
 * Rolls of a Strike of an animal companion (mounts and class companions too), an eidolon or the Inventor's construct.
 * - Attack: first, second and third attack with the multiple attack penalty. Their Strikes are unarmed attacks, so the critical decks take the
 *   «unarmed» row on a fumble (utils/criticalDeck.ts). A Ranger's companion with the Flurry edge also has the second and third attack against
 *   the hunted prey, with their lower penalty.
 * - Damage: the formula written on the card (`attack.damage`, already with stage, specialization and the Apocalypse Rider die), critical ×2 and
 *   triple ×3 like the character's Strikes (utils/petDamageRoll.ts). With the Ranger's Precision edge, a row against the prey adds the precision dice.
 * - Abilities: the companion's abilities that change the roll and were only text (a charge, Badger Rage, the cat's precision, Furious Strike…)
 *   are ticks above the rolls, off by default, shared by all the Strikes of the companion (utils/petStrikeOptions.ts, utils/petStrikeTicks.ts).
 *   A tick of one Strike goes off after the roll that uses it. Shred is a damage button of its own; the fire elemental's +1 fire is always added.
 * Familiars make no Strikes (Player Core, «A pet can't make Strikes»). Summons roll from their stat block (GMMonsterStatBlock).
 */
import { useLanguage } from '../../hooks/useLanguage';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { buildCheckRollDegree } from '../../utils/checkRollDegree';
import { weaponColumns } from '../../utils/criticalDeck';
import type { SourcedOutcomeNote } from '../../utils/strikeOutcomeNotes';
import { creatureDeckAttacker } from '../../utils/creatureDeckAttacker';
import { petAttackBonuses } from '../../utils/petAttackBonuses';
import { planPetDamageRoll, type PetDamageMode } from '../../utils/petDamageRoll';
import { petStrikeExtras, sumPetTicks, type PetStrikeSource, type PetStrikeTick } from '../../utils/petStrikeOptions';
import { beginPetStrike, endPetStrike, setPetTick, spendPetTicks, usePetTicks } from '../../utils/petStrikeTicks';
import { petSeparateText, petTickText } from '../../utils/petStrikeText';
import { renderRollLabel, type RollLabelPart } from '../../utils/rollLabel';
import { localizeSpellDamage } from '../../utils/spellText';
import '../../styles/pet-attack-rolls.css';
import '../../styles/pet-damage-rolls.css';

interface Named { name: string; nameIt?: string }

export interface PetAttackRollsProps {
    /** Who attacks: the pet's own name, or the bilingual name of its kind (utils/petAttackerName.ts); none = the title starts from the attack */
    pet?: Named;
    attack: Named & { attackBonus: number; damageType: string; traits?: readonly string[]; damage?: string };
    /** Penalties (positive numbers) of the second and third attack against the hunted prey (`PetPreyView.flurry`) */
    flurry?: { second: number; third: number; secondAgile: number; thirdAgile: number };
    /** Precision dice against the hunted prey, per hit of the round (`PetPreyView.precision`: Ranger's Precision edge, Masterful Companion) */
    preyPrecision?: { first: string; second?: string; third?: string };
    /** The creature's level, the character's (Player Core: «Your animal companion's level is equal to yours»): the DC of its critical cards */
    level?: number;
    /** What a hit of this Strike does with nothing to roll (the construct's runic rune): under the outcome of the attack roll, like on the character's weapons */
    outcomeNotes?: SourcedOutcomeNote[];
    /** The companion whose abilities give ticks on the roll: `key` keeps them per companion (its pet id), shared by all its Strikes */
    companion?: { key: string; abilities: PetStrikeSource['abilities']; notes?: readonly string[]; stage?: string };
}

const signed = (value: number) => (value >= 0 ? `+${value}` : `${value}`);
const DAMAGE_KEY: Record<PetDamageMode, string> = { normal: 'weapons.damage', crit: 'gm.rollCriticalDamage', triple: 'gm.rollTripleDamage' };
const FACTOR: Record<PetDamageMode, number> = { normal: 1, crit: 2, triple: 3 };
const typePart = (type: string): RollLabelPart => ({ en: type, it: localizeSpellDamage(type, 'it') });

export function PetAttackRolls({ pet, attack, flurry, preyPrecision, level, companion, outcomeNotes }: PetAttackRollsProps) {
    const { t, language } = useLanguage();
    const { rollDice } = useDiceRoller();
    const shown = (item: Named) => (language === 'it' && item.nameIt ? item.nameIt : item.name);
    const pair = (item: Named) => ({ en: item.name, it: item.nameIt || item.name });

    // A blank name never opens the title with « - » (FL-D1)
    const attacker = pet?.name.trim() ? pet : undefined;
    const whoParts: RollLabelPart[] = [...(attacker ? [pair(attacker), { s: ' - ' }] : []), pair(attack), { s: ': ' }];

    // The abilities ticked on the roll (off by default) and what they add
    const extras = companion ? petStrikeExtras({ abilities: companion.abilities, notes: companion.notes, level: level ?? 1, stage: companion.stage }, attack) : undefined;
    const on = usePetTicks(companion?.key);
    const active = (extras?.ticks ?? []).filter(tick => on.has(tick.id));
    const sum = sumPetTicks(active);
    const tickName = (tick: PetStrikeTick): RollLabelPart[] => [tick.name, ...(tick.qualifier ? [{ s: ', ' }, { k: tick.qualifier }] : [])];
    const spend = (by: 'attack' | 'damage') => {
        const spent = active.filter(tick => tick.spentBy === by).map(tick => tick.id);
        if (companion && spent.length) spendPetTicks(companion.key, spent);
    };

    const roll = (bonus: number, nth: number, vsPrey: boolean) => {
        const ordinal = `gm.attackNth${nth + 1}`;
        const ticked = active.filter(tick => tick.attackBonus);
        const labelParts: RollLabelPart[] = [...whoParts, { k: 'dice.attackRoll' }, { s: ' (' }, { k: ordinal },
            ...(vsPrey ? [{ s: ', ' }, { k: 'pets.attackVsPreyInLabel' }] : []), { s: ')' },
            ...ticked.flatMap(tick => [{ s: ` (+${tick.attackBonus} ` }, ...tickName(tick), { s: ')' }])];
        rollDice(`1d20${signed(bonus)}`, renderRollLabel(labelParts, t, language), {
            labelParts,
            deckAttack: weaponColumns({ damageType: attack.damageType, unarmed: true }),
            // a creature attacks, not the character: its card effects take a hard DC for its level (card «The Rules»), never the character's class DC.
            // On a sheet there is no list of targets: the GM's level rule does not apply (utils/criticalDeck.ts)
            deckAttacker: level === undefined ? {} : creatureDeckAttacker(level),
            // the notes need the outcome block of the dice window (AC to type); without notes the roll stays as it was
            ...(outcomeNotes?.length ? { degreeRoll: buildCheckRollDegree([], 'ac', [], { notes: outcomeNotes }) } : {}),
        });
        spend('attack');
        // a new Strike: the damage ticks still on from the previous attack roll (it missed, no damage) go off
        if (companion) beginPetStrike(companion.key, active.filter(tick => tick.spentBy === 'damage').map(tick => tick.id));
    };
    const button = (bonus: number, nth: number, vsPrey: boolean) => (
        <button
            key={nth}
            type="button"
            className="pet-attack-roll"
            title={t('gm.attackNthTitle').replace('{n}', t(`gm.attackNth${nth + 1}`)).replace('{bonus}', signed(bonus))}
            aria-label={`${t(`gm.attackNth${nth + 1}`)} ${signed(bonus)}`}
            onClick={() => roll(bonus, nth, vsPrey)}
        >
            {signed(bonus)}
        </button>
    );
    const agile = !!attack.traits?.includes('agile');
    // The ticks' circumstance bonus is in the numbers shown; Nimble Form lowers the penalty of the agile attacks (-3/-6)
    const firstBonus = attack.attackBonus + sum.attackBonus;
    const bonuses = extras?.agileMap ? [firstBonus, firstBonus - extras.agileMap[0], firstBonus - extras.agileMap[1]] : petAttackBonuses(firstBonus, attack.traits);

    // The ticks' damage in the label: «(+2d8 Rhinoceros Charge)», «(+4 Badger Rage)», «(+1 spirit Hallowed Strikes)»; the type only when it is not the Strike's
    const tickDamageParts = (): RollLabelPart[] => [
        ...active.filter(tick => tick.dice || tick.flat || tick.typed).flatMap(tick => {
            const amount = [tick.dice ? `+${tick.dice}` : '', tick.flat ? signed(tick.flat) : '', tick.typed ? `+${tick.typed.value}` : ''].filter(Boolean).join(' ');
            const type = tick.typed?.damageType ?? (tick.diceType && tick.diceType !== attack.damageType ? tick.diceType : undefined);
            return [{ s: ` (${amount} ` }, ...(type ? [typePart(type), { s: ' ' }] : []), ...tickName(tick), { s: ')' }];
        }),
        ...(extras?.always ?? []).flatMap(rule => [{ s: ` (+${rule.value} ` }, typePart(rule.damageType), { s: ' ' }, rule.name, { s: ')' }]),
    ];
    // Flat damage of another type (the ticks' and the rule's): outside the total, multiplied by a critical hit like the character's (GlobalDiceDisplay)
    const typedExtras = (mode: PetDamageMode) => {
        const merged: Array<{ damageType: string; value: number }> = [];
        for (const entry of [...(extras?.always ?? []), ...sum.typed]) {
            const same = merged.find(m => m.damageType === entry.damageType);
            if (same) same.value += entry.value;
            else merged.push({ damageType: entry.damageType, value: entry.value });
        }
        return merged.map(entry => ({ ...entry, value: entry.value * FACTOR[mode] }));
    };

    // Damage: the label names the type (an icon in the dice window), the dice of another type and the precision against the prey
    const damageLabelParts = (mode: PetDamageMode, extras: Array<{ dice: string; damageType: string }>, prey?: { dice: string; hit?: number }): RollLabelPart[] => [
        ...whoParts, { k: DAMAGE_KEY[mode] },
        ...(attack.damageType ? [{ s: ' (' }, typePart(attack.damageType), { s: ')' }] : []),
        ...extras.flatMap(extra => [{ s: ` (+${extra.dice} ` }, typePart(extra.damageType), { s: ')' }]),
        ...tickDamageParts(),
        ...(prey ? [{ s: ', ' }, { k: 'pets.attackVsPreyInLabel' }, ...(prey.hit ? [{ s: ', ' }, { k: `pets.preyHit${prey.hit}` }] : []),
            { s: ` (+${prey.dice} ` }, typePart('precision'), { s: ')' }] : []),
    ];
    const damageButton = (mode: PetDamageMode, prey?: { dice: string; hit?: number }) => {
        const plan = planPetDamageRoll(attack.damage, attack.traits, mode, prey?.dice, { dice: sum.dice, flat: sum.flat });
        if (!plan) return null;
        const title = `${t(DAMAGE_KEY[mode])}: ${plan.title}${mode === 'triple' ? `. ${t('gm.rollTripleHint')}` : ''}`;
        const onClick = () => {
            const labelParts = damageLabelParts(mode, plan.extras, prey);
            const typed = typedExtras(mode);
            rollDice(plan.formula, renderRollLabel(labelParts, t, language), {
                labelParts, damage: true, ...(plan.multiply ? { isCrit: true, multiply: plan.multiply } : {}), ...(typed.length ? { typedExtras: typed } : {}),
            });
            spend('damage');
            if (companion) endPetStrike(companion.key);
        };
        return (
            <button key={mode} type="button" className="pet-damage-roll" title={title} aria-label={title} onClick={onClick}>
                {mode === 'normal' ? plan.title : mode === 'crit' ? t('weapons.critical') : t('weapons.triple')}
            </button>
        );
    };
    const damageButtons = (prey?: { dice: string; hit?: number }) => (['normal', 'crit', 'triple'] as const).map(mode => damageButton(mode, prey));
    const hasDamage = !!planPetDamageRoll(attack.damage, attack.traits, 'normal');
    // Precision: «the first time you hit your hunted prey in a round»; Masterful Companion adds the second and third hit
    const preyHits: Array<[string, number]> = [];
    [preyPrecision?.first, preyPrecision?.second, preyPrecision?.third].forEach((dice, index) => { if (dice) preyHits.push([dice, index + 1]); });

    // A tick's text: its name, the case and what it adds («Carica del Cinghiale (+2 al tiro per colpire)»); the printed sheet writes the same
    const tickText = (tick: PetStrikeTick) => petTickText(tick, attack.damageType, language, t);
    const toggle = (tick: PetStrikeTick, value: boolean) => {
        if (!companion) return;
        const alternatives = tick.exclusiveGroup ? (extras?.ticks ?? []).filter(other => other.exclusiveGroup === tick.exclusiveGroup && other.id !== tick.id).map(other => other.id) : [];
        setPetTick(companion.key, tick.id, value, alternatives);
    };
    // Shred: a damage of its own after the jaws hit, never multiplied by the Strike's critical
    const separateButton = (separate: NonNullable<typeof extras>['separate'][number]) => {
        const labelParts: RollLabelPart[] = [...(attacker ? [pair(attacker), { s: ' - ' }] : []), separate.name, { s: ': ' }, { k: 'weapons.damage' },
            { s: ' (' }, typePart(separate.damageType), { s: ')' }];
        const title = petSeparateText(separate, language);
        return (
            <div key={separate.id} className="pet-damage-rolls-separate" role="group" aria-label={title}>
                <span className="pet-damage-rolls-label" aria-hidden="true">{language === 'it' ? separate.name.it : separate.name.en}</span>
                <button type="button" className="pet-damage-roll" title={title} aria-label={title}
                    onClick={() => rollDice(separate.dice, renderRollLabel(labelParts, t, language), { labelParts, damage: true })}>
                    {separate.dice}
                </button>
            </div>
        );
    };

    return (
        <>
            {extras && extras.ticks.length > 0 && (
                <div className="pet-strike-ticks" role="group" aria-label={`${t('pets.tick.group')}: ${shown(attack)}`}>
                    <span className="pet-attack-rolls-label" aria-hidden="true">{t('pets.tick.group')}</span>
                    {extras.ticks.map(tick => (
                        <label key={tick.id} className="pet-strike-tick" title={t(tick.spentBy ? 'pets.tick.oneStrike' : 'pets.tick.untilOff')}>
                            <input type="checkbox" checked={on.has(tick.id)} onChange={e => toggle(tick, e.target.checked)} />
                            {tickText(tick)}
                        </label>
                    ))}
                </div>
            )}
            <div className="pet-attack-rolls" role="group" aria-label={`${t('dice.attackRoll')}: ${shown(attack)}`}>
                <span className="pet-attack-rolls-label" aria-hidden="true">{t('dice.attackRoll')}</span>
                {bonuses.map((bonus, nth) => button(bonus, nth, false))}
                {flurry && (
                    <div className="pet-attack-rolls-prey" role="group" aria-label={t('pets.attackVsPrey')}>
                        <span className="pet-attack-rolls-label" aria-hidden="true">{t('pets.attackVsPrey')}</span>
                        {button(firstBonus - (agile ? flurry.secondAgile : flurry.second), 1, true)}
                        {button(firstBonus - (agile ? flurry.thirdAgile : flurry.third), 2, true)}
                    </div>
                )}
            </div>
            {hasDamage && (
                <div className="pet-damage-rolls" role="group" aria-label={`${t('dice.damageRoll')}: ${shown(attack)}`}>
                    <span className="pet-damage-rolls-label" aria-hidden="true">{t('dice.damageRoll')}</span>
                    {damageButtons()}
                    {preyHits.map(([dice, hit]) => {
                        // the hit of the round is named only when there is more than one (Masterful Companion)
                        const prey = { dice, ...(preyHits.length > 1 ? { hit } : {}) };
                        const heading = `${t('pets.attackVsPrey')}${prey.hit ? `, ${t(`pets.preyHit${hit}`)}` : ''} (+${dice})`;
                        return (
                            <div key={hit} className="pet-damage-rolls-prey" role="group" aria-label={heading}>
                                <span className="pet-damage-rolls-label" aria-hidden="true">{heading}</span>
                                {damageButtons(prey)}
                            </div>
                        );
                    })}
                    {extras?.separate.map(separateButton)}
                </div>
            )}
        </>
    );
}
