/** Etichette localizzate dei selettori rune (livello, rarità, dadi bonus, tipo di danno). */
type Translate = (key: string) => string;

export const runeLevelLabel = (t: Translate, level: number): string => `${t('weaponOptions.levelAbbr')} ${level}`;

export const runeRarityLabel = (t: Translate, rarity: string | undefined): string => {
    if (!rarity) return '';
    const key = `runeUi.rarity.${rarity}`;
    const label = t(key);
    return label === key ? rarity : label;
};

/** "+1 dado" / "+2 dadi" */
export const runeDiceBonusLabel = (t: Translate, bonus: number): string => `+${bonus} ${t(bonus === 1 ? 'runeUi.die' : 'runeUi.dice')}`;

export const runeDamageTypeLabel = (t: Translate, type: string): string => {
    const key = `damage.${type}`;
    const label = t(key);
    return label === key ? type : label;
};
