/** Etichette localizzate dell'editor del Custom Pack (sigle caratteristiche, tipo di special). */
type Translate = (key: string) => string;

/** 'str' → "FOR" (it) / "STR" (en), come nel resto della scheda */
export const abilityShortLabel = (t: Translate, ability: string): string => {
    const key = `ability.short.${ability.toLowerCase()}`;
    const label = t(key);
    return (label === key ? ability : label).toUpperCase();
};

/** 'Barbarian Instinct' → "Istinto del Barbaro"; tipo sconosciuto → invariato */
export const specialTypeLabel = (t: Translate, specialType: string): string => {
    const key = `customPack.specialTypeName.${specialType.toLowerCase().replace(/\s+/g, '-')}`;
    const label = t(key);
    return label === key ? specialType : label;
};
