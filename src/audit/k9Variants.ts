/**
 * Perturbazioni dichiarate dell'audit K9. Le fixture sono a riposo, i bug storici no: ogni variante accende lo stato che li faceva emergere.
 * Una variante restituisce `undefined` quando sul personaggio non cambia niente (cosi' non si ripete il confronto «base»).
 */
import type { Character, EquippedItem, WeaponCustomization, WeaponRunes } from '../types';
import { getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { itemKey } from '../utils/equipmentInstance';
import { conditionalDamageKey } from '../utils/conditionalDamage';
import { toggleWeaponGrip } from '../utils/weaponInventory';

export interface Variant { name: string; apply: (c: Character) => Character | undefined }

/** Applica `change` a ogni voce di inventario che e' un'arma impugnata */
function onWieldedWeapons(c: Character, change: (entry: EquippedItem, weapon: ReturnType<typeof getWeapons>[number]) => EquippedItem): Character | undefined {
    const weapons = new Map(getWeapons().map(w => [w.id, w]));
    let touched = 0;
    const equipment = (c.equipment ?? []).map(e => {
        const w = e.wielded ? weapons.get(e.id) : undefined;
        if (!w) return e;
        touched++;
        return change(e, w);
    });
    return touched ? { ...c, equipment } : undefined;
}

/** B735: «Tagliente» scritto a mano su un'arma che non lo e' */
export const customDamageType: Variant = {
    name: 'tipo-personalizzato',
    apply: c => {
        const next = onWieldedWeapons(c, (e, w) => ({
            ...e,
            customization: { ...(e.customization as WeaponCustomization | undefined), customDamageType: w.damageType === 'slashing' ? 'piercing' : 'slashing' } as EquippedItem['customization'],
        }));
        return next && recalculateCharacter(next);
    },
};

/** Opzioni libere dell'arma: danno extra di un altro tipo (dadi e piatto) e dello stesso tipo, bonus manuali, dado alzato */
export const customOptions: Variant = {
    name: 'opzioni-arma',
    apply: c => {
        const next = onWieldedWeapons(c, e => ({
            ...e,
            customization: {
                ...(e.customization as WeaponCustomization | undefined),
                bonusAttack: 1, bonusDamage: 2, increaseDiceSteps: 1,
                extraDamage: [{ id: 'k9-a', amount: '1d4', damageType: 'fire' }, { id: 'k9-b', amount: '3', damageType: 'cold' }],
            } as EquippedItem['customization'],
        }));
        return next && recalculateCharacter(next);
    },
};

/** Condizioni che toccano attacco e danno piu' buff sempre attivi di tipi diversi */
export const conditionsAndBuffs: Variant = {
    name: 'condizioni-e-buff',
    apply: c => recalculateCharacter({
        ...c,
        conditions: [...(c.conditions ?? []).filter(x => !['frightened', 'enfeebled', 'clumsy'].includes(x.id)), { id: 'frightened', value: 1 }, { id: 'enfeebled', value: 1 }, { id: 'clumsy', value: 2 }],
        buffs: [...(c.buffs ?? []),
            { id: 'k9-atk', name: 'K9 attacco', bonus: 2, type: 'circumstance', selector: 'attack' },
            { id: 'k9-dmg', name: 'K9 danno', bonus: 2, type: 'status', selector: 'damage' },
        ],
    }),
};

/** B164: rune incise (colpire superiore + fiammante accesa sull'arma) */
export const runes: Variant = {
    name: 'rune',
    apply: c => {
        const on: string[] = [];
        const next = onWieldedWeapons(c, e => {
            on.push(conditionalDamageKey(itemKey(e), 'flaming'));
            const own = (e.runes ?? {}) as WeaponRunes;
            return { ...e, runes: { ...own, potencyRune: 2, strikingRune: 'greater-striking', propertyRunes: [...new Set([...(own.propertyRunes ?? []), 'flaming'])] } as EquippedItem['runes'] };
        });
        return next && recalculateCharacter({ ...next, activeConditionalDamage: [...(next.activeConditionalDamage ?? []), ...on] });
    },
};

/** Presa cambiata sulle armi che hanno il pulsante 1M/2M */
export const grip: Variant = {
    name: 'presa',
    apply: c => {
        const weapons = new Map(getWeapons().map(w => [w.id, w]));
        const keys = (c.equipment ?? []).filter(e => e.wielded && weapons.get(e.id)?.traits.some(t => t.startsWith('two-hand'))).map(e => itemKey(e));
        if (keys.length === 0) return undefined;
        return recalculateCharacter({ ...c, equipment: keys.reduce((eq, key) => toggleWeaponGrip(eq, key), c.equipment) });
    },
};

export const STRIKE_VARIANTS: Variant[] = [customDamageType, customOptions, conditionsAndBuffs, runes, grip];

/**
 * B734: quello che il giocatore scrive a mano nel «tipo di danno personalizzato» (schede salvate). `expected` e' il valore GREZZO che deve arrivare al
 * tiro, scritto a mano e non calcolato con il lettore dell'app: una parola che nomina un tipo diventa il tipo canonico, un testo libero resta com'e'.
 * `shownInEnglish` e' la parola che carta ed etichetta scrivono in INGLESE: in italiano il testo grezzo «tagliente» si leggerebbe come quello giusto.
 * La variante aggiunge anche un danno extra piatto TAGLIENTE: sta nel totale se il tipo scritto nomina «slashing», a parte se no.
 * Non stanno in `STRIKE_VARIANTS`: le coppie di quella famiglia normalizzano le parole italiane su tutti e due i lati (`canonicalType`) e non le vedrebbero.
 */
export interface TypedDamageVariant extends Variant { written: string; expected: string; shownInEnglish: RegExp }

export const TYPED_EXTRA_FLAT = { id: 'k9-stesso-tipo', amount: '3', damageType: 'slashing' };

const typedByHand = (name: string, written: string, expected: string, shownInEnglish: RegExp): TypedDamageVariant => ({
    name, written, expected, shownInEnglish,
    apply: c => {
        const next = onWieldedWeapons(c, e => ({
            ...e,
            customization: { ...(e.customization as WeaponCustomization | undefined), customDamageType: written, extraDamage: [{ ...TYPED_EXTRA_FLAT }] } as EquippedItem['customization'],
        }));
        return next && recalculateCharacter(next);
    },
});

export const TYPED_DAMAGE_VARIANTS: TypedDamageVariant[] = [
    typedByHand('tipo-in-italiano', 'tagliente', 'slashing', /\bslashing\b/i),
    typedByHand('tipo-con-spazi', ' Taglienti ', 'slashing', /\bslashing\b/i),
    typedByHand('tipo-libero', 'energia arcana', 'energia arcana', /energia arcana/i),
];
