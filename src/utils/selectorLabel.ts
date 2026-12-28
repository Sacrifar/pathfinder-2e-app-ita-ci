import { prettifySlug } from './rollAtomLabel';

export interface SelectorLabelContext {
    /** UI translation lookup (returns the key itself when missing) */
    t: (key: string) => string;
    /** Localized skill name for a slug ("stealth" -> "Furtività"), undefined when it is not a skill */
    skillName?: (slug: string) => string | undefined;
}

/**
 * Readable label for a Foundry roll selector ("ac", "stealth", "skill-athletics", "*", "saving-throw").
 * Known selectors use `situational.selector.<selector>`, skills use the skill name, anything else a prettified slug.
 */
export function formatSelector(selector: string, ctx: SelectorLabelContext): string {
    // `slug-<strike>-damage`: our selector for the damage of ONE Strike (the Foundry `<strike>-damage`, situationalEffects.ts strikeSlugDamageSelector): the label is the Foundry one
    const sel = selector.trim().replace(/^slug-(.+-damage)$/, '$1');
    // '*' = every roll, 'skill-*' (Continuous Flair, Untrained Improvisation) = every skill check
    const key = `situational.selector.${sel === '*' ? 'all' : sel === 'skill-*' ? 'all-skills' : sel}`;
    const known = ctx.t(key);
    if (known && known !== key) return known;
    // "initiative-<skill>" (initiativeStatistic.ts): initiative rolled with that skill
    const initiative = sel.match(/^initiative-(.+)$/);
    if (initiative) return `${ctx.t('situational.selector.initiative')} (${ctx.skillName?.(initiative[1]) ?? prettifySlug(initiative[1])})`;
    // "<group>-weapon-group-damage" (Warrior of Legend, Gunslinger): damage of the weapons of a group
    // (`group-<group>-damage` is the same thing as offered per weapon, see weaponGroupDamageSelector)
    const groupMatch = sel.match(/^([a-z]+)-weapon-group-damage$/) ?? sel.match(/^group-([a-z]+)-damage$/);
    if (groupMatch) {
        const tpl = ctx.t('situational.selector.weaponGroupDamage');
        const gKey = `situational.weaponGroup.${groupMatch[1]}`;
        const g = ctx.t(gKey);
        if (tpl && tpl !== 'situational.selector.weaponGroupDamage') return tpl.replace('{group}', g && g !== gKey ? g : prettifySlug(groupMatch[1]));
    }
    // "<group>-group-attack-roll" (Archer's Aim): attack rolls with the weapons of a group
    const groupAttack = sel.match(/^([a-z]+)-group-attack-roll$/);
    if (groupAttack) {
        const tpl = ctx.t('situational.selector.weaponGroupAttack');
        const gKey = `situational.weaponGroup.${groupAttack[1]}`;
        const g = ctx.t(gKey);
        if (tpl && tpl !== 'situational.selector.weaponGroupAttack') return tpl.replace('{group}', g && g !== gKey ? g : prettifySlug(groupAttack[1]));
    }
    // Attack/damage selectors of one natural or special weapon ("jaws-damage", "spectral-dagger-damage")
    const own = sel.match(/^([a-z-]+)-(damage|attack)$/);
    if (own && !ctx.skillName?.(own[1])) {
        const tplKey = `situational.selector.${own[2] === 'damage' ? 'weaponNamedDamage' : 'weaponNamedAttack'}`;
        const tpl = ctx.t(tplKey);
        if (tpl && tpl !== tplKey) return tpl.replace('{name}', prettifySlug(own[1]));
    }
    const slug = sel.replace(/^skill-/, '');
    return ctx.skillName?.(slug) ?? prettifySlug(slug);
}

export function formatSelectors(selectors: readonly string[], ctx: SelectorLabelContext): string {
    // A selector that still holds a choice reference ("{item|flags...}-damage") has no readable name
    return selectors.filter(s => !/\{[A-Za-z]+\|[^}]*\}/.test(s)).map(s => formatSelector(s, ctx)).join(', ');
}
