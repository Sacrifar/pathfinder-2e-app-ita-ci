/**
 * Battle forms an item gives with an activation of its own, not with a spell (fix-investiti-2): Foundry has no effect item for them,
 * so they are written here in the same shape as a Foundry effect with a `BattleForm` rule and read by the same parser
 * (data/battleForms.ts, `getItemBattleForms`). They stay out of the Foundry catalog (`getBattleForms`): the audits compare that one
 * with the spell texts. The Form tab offers them only to who has the item invested (utils/itemBattleForms.ts, `ITEM_ACTIVATION_FORMS`).
 *
 * Leaf module: no imports.
 */

/** Speeds the player switches on while in the form (Monolith Mantle: «Activate Rotor», 1 action, during the minute) */
export interface ItemBattleFormToggle {
    id: string;
    speeds: Record<string, number>;
    /** Dictionary key of the switch's label (it names the activation and what else it does) */
    labelKey: string;
}

export interface RawItemBattleForm {
    _id: string;
    name: string;
    system: {
        level: { value: number };
        description: { value: string };
        duration: { value: number; unit: string };
        rules: Array<Record<string, unknown>>;
    };
    toggles?: ItemBattleFormToggle[];
    /** Dictionary keys of the form's own lines among the tab's warnings (what the form allows that the general rules do not) */
    noteKeys?: string[];
}

const lithicCarapace = (id: string, name: string, level: number, o: { tempHP: number; attack: number; clawDice: number; shardDice: number; rotorFly: number }): RawItemBattleForm => ({
    _id: id,
    name,
    system: {
        // the rank of the item's activation: half its level rounded up (17 -> 9, 20 -> 10)
        level: { value: Math.ceil(level / 2) },
        description: {
            value: 'Monolith Mantle, Activate—Lithic Carapace (3 actions, concentrate, polymorph), once per day: a Large battle form resembling a vault lifter, for 1 minute or until you Dismiss it. '
                + 'You have hands and can perform manipulate actions and speak; to Cast a Spell with the manipulate trait you must succeed at a DC 5 flat check or the spell is lost. '
                + 'Activate Rotor (1 action, magical): fly Speed and a 5-foot emanation aura, 4d10 slashing damage with a DC 35 basic Fortitude save to any creature that enters or starts its turn in it; on a critical success the rotor stops until you Activate Rotor again.',
        },
        duration: { value: 1, unit: 'minutes' },
        rules: [{
            key: 'BattleForm',
            hasHands: true,
            canCast: true,
            overrides: {
                armorClass: { modifier: '20 + @actor.level' },
                tempHP: o.tempHP,
                size: 'lg',
                traits: ['construct'],
                senses: { tremorsense: { acuity: 'imprecise', range: 60 } },
                speeds: { land: 30 },
                strikes: {
                    claw: {
                        ability: 'str', baseType: 'claw', category: 'unarmed', modifier: o.attack,
                        damage: { dice: o.clawDice, die: 'd10', damageType: 'slashing', modifier: 17 },
                        traits: ['unarmed', 'magical', 'reach-10'],
                    },
                    'crystal-shard': {
                        ability: 'dex', category: 'unarmed', modifier: o.attack,
                        damage: { dice: o.shardDice, die: 'd8', damageType: 'piercing', modifier: 17 },
                        traits: ['unarmed', 'earth', 'magical'],
                        range: { increment: 100 },
                    },
                },
            },
        }],
    },
    toggles: [{ id: 'rotor', speeds: { fly: o.rotorFly }, labelKey: 'battleForm.toggle.rotor' }],
    noteKeys: ['battleForm.warn.lithicCarapaceCasting'],
});

/**
 * Monolith Mantle (TDDdCLR4XAfPdGZ0, level 17) and Monolith Mantle (Greater) (02tDGgtZMH2zmmJ0, level 20), from their descriptions:
 * AC 20 + level, 30 / 50 temporary HP, Speed 30 feet, tremorsense 60 feet, construct trait, claw (reach 10 feet) 4d10 / 5d10 slashing,
 * crystal shard (range increment 100 feet) 3d8 / 4d8 piercing, attack +27 / +29, damage +17. Rotor fly Speed: 40 feet; the Greater's
 * statistics say «fly 50 feet (when rotor is active)» while its Activate Rotor text, copied from the lesser one, says 40: the statistics win.
 */
export const ITEM_BATTLE_FORMS: readonly RawItemBattleForm[] = [
    lithicCarapace('item-form-lithic-carapace', 'Lithic Carapace', 17, { tempHP: 30, attack: 27, clawDice: 4, shardDice: 3, rotorFly: 40 }),
    lithicCarapace('item-form-greater-lithic-carapace', 'Greater Lithic Carapace', 20, { tempHP: 50, attack: 29, clawDice: 5, shardDice: 4, rotorFly: 50 }),
];
