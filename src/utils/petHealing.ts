/**
 * Healing abilities of a companion with dice of their own, for the card's button (PetHealingRoll.tsx) and the print sheet (printCompanions.ts).
 * Today only the unicorn's Invigorating Nobility (advanced maneuver, so it is among the stats' abilities only once the unicorn is nimble or
 * savage): «restores 2d8 + your level Hit Points».
 */
const UNICORN_HEAL = 'ac-unicorn-invigorating-nobility';

export interface PetHealing {
    name: { en: string; it: string };
    formula: string;
    detail: { en: string; it: string };
}

export function getPetHealing(abilities: ReadonlyArray<{ id: string }>, level: number): PetHealing | null {
    if (!abilities.some(ability => ability.id === UNICORN_HEAL)) return null;
    return {
        name: { en: 'Invigorating Nobility', it: 'Nobiltà Rinvigorente' },
        formula: `2d8+${level}`,
        detail: {
            en: 'Adjacent creature; then immune for 10 minutes. If it is prone, it can Stand as a free action.',
            it: 'Creatura adiacente; poi immune per 10 minuti. Se è Prona può Rialzarsi come azione gratuita.',
        },
    };
}
