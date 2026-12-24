/**
 * The size of a weapon's damage die. «You can't increase your weapon damage die size more than once» (Player Core, Increasing Die Size): whoever makes
 * the die of a Strike grow (Deadly Simplicity, Deific Weapon, an innovation, Diamond Fists, an ItemAlteration rule, Mutate Weapon) goes through
 * `increaseWeaponDie`, which marks the Strike's copy of the weapon (`dieIncreased`); the roll (`getWeaponDamageParts`) reads the mark before its own step
 * (Shield Warfare, Everstand Stance, Humble Strikes). The steps the player types in the weapon's options are a manual change: they are not counted here.
 * Leaf module: no imports.
 */
const DIE_FACES = [4, 6, 8, 10, 12];

/** The weapon with its die one size larger ("1d4" -> "1d6"), or as it is when an increase is already in it, at d12, or without dice */
export function increaseWeaponDie<T extends { damage: string; dieIncreased?: boolean }>(weapon: T): T {
    if (weapon.dieIncreased) return weapon;
    const damage = weapon.damage.replace(/^(\d+)d(\d+)/, (whole, n: string, faces: string) => {
        const i = DIE_FACES.indexOf(Number(faces));
        return i < 0 ? whole : `${n}d${DIE_FACES[Math.min(DIE_FACES.length - 1, i + 1)]}`;
    });
    return damage === weapon.damage ? weapon : { ...weapon, damage, dieIncreased: true };
}
