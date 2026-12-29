/**
 * Le voci degli slot di modifica dell'Inventore sono quelle delle ChoiceSet del dato, con gli atomi `weapon-innovation:` letti
 * sull'arma innovativa scelta. Lo stesso lettore serve la finestra e la casella di Manifold Modifications.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types/character';
import { ancestries, classes } from '../data';
import { getArmor, getFeats, getWeapons } from '../data/pf2e-loader';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { getInventorModificationOptions, modSlug } from '../data/classFeatures';
import { recalculateCharacter } from './characterRecalculator';
import { getInventorSlotChoices, getInventorSlotOptions, modificationName } from './inventorModificationSlots';
import { getFeatChoiceDisplayLabels, hasShownFeatChoices } from './featChoiceDisplay';
import { applyWeaponInnovation, getActiveWeaponModifications } from './inventorWeapon';
import { getChosenClassFeatures } from './classFeatureChoices';

const innovations = () => getSpecializationsForClass(classes.find(c => c.name === 'Inventor')!.id).flatMap(t => t.options);

/** Inventore con l'innovazione arma e, se dato, l'arma scelta */
const sheet = (weapon?: string, mods: Array<{ name: string; level: number }> = []): Character => recalculateCharacter({
    ...createEmptyCharacter(), level: 20, classId: classes.find(c => c.name === 'Inventor')!.id, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    classSpecializationId: innovations().find(o => o.name === 'Weapon Innovation')!.id,
    feats: [{ featId: getFeats().find(f => f.name === 'Manifold Modifications')!.rawId, level: 8, source: 'class', slotType: 'class', choices: [] } as unknown as CharacterFeat],
    equipment: weapon ? [{ id: getWeapons().find(w => w.name === weapon)!.id, name: weapon, quantity: 1, bulk: 1, innovation: 'weapon' }] : [],
    inventorModifications: mods,
} as unknown as Character);

const names = (c: Character, slot: number) => getInventorSlotOptions(c, slot).map(o => o.name);

describe('atomi weapon-innovation: sull’arma scelta', () => {
    it('arma a distanza semplice (balestra): niente modifiche da mischia; Blunt Shot e Complex Simplicity sì', () => {
        const c = sheet('Crossbow');
        for (const slot of [1, 8]) {
            expect(names(c, slot)).toEqual(expect.arrayContaining(['Blunt Shot', 'Complex Simplicity', 'Modular Head']));
            expect(names(c, slot)).not.toEqual(expect.arrayContaining(['Hampering Spikes']));
            expect(names(c, slot)).not.toContain('Razor Prongs');
            expect(names(c, slot)).not.toContain('Dynamic Weighting');
        }
        expect(names(c, 7)).toContain('Advanced Rangefinder');
        expect(names(c, 7)).not.toContain('Aerodynamic Construction');
        expect(names(c, 7)).not.toContain('Tangle Line');
    });

    it('arma da mischia a una mano (spada lunga): niente modifiche a distanza', () => {
        const c = sheet('Longsword');
        for (const slot of [1, 8]) {
            expect(names(c, slot)).toEqual(expect.arrayContaining(['Dynamic Weighting', 'Razor Prongs', 'Hampering Spikes']));
            expect(names(c, slot)).not.toContain('Blunt Shot');
            expect(names(c, slot)).not.toContain('Complex Simplicity');
        }
        expect(names(c, 7)).toContain('Aerodynamic Construction');
        expect(names(c, 7)).not.toContain('Advanced Rangefinder');
    });

    it('arma agile (pugnale): niente Dynamic Weighting; lancio (giavellotto): Tangle Line e non Rope Shot', () => {
        expect(names(sheet('Dagger'), 8)).not.toContain('Dynamic Weighting');
        const javelin = sheet('Javelin');
        expect(names(javelin, 7)).toContain('Tangle Line');
        expect(names(javelin, 7)).not.toContain('Rope Shot');
        expect(names(javelin, 8)).not.toContain('Blunt Shot');
    });

    // L'arco corto è «1+ mani»: per Foundry `usage:hands:1+`, non 1, e Integrated Gauntlet (una mano) non lo prende
    it('arma a 1+ mani (arco corto): niente Integrated Gauntlet, che la spada lunga ha', () => {
        expect(names(sheet('Shortbow'), 7)).not.toContain('Integrated Gauntlet');
        expect(names(sheet('Longsword'), 7)).toContain('Integrated Gauntlet');
    });

    // «Can't Have the Two-Hand Trait»: le armi hanno `two-hand-d12`, non `two-handed`; e conta l'arma già modificata
    it('arma con il tratto two-hand, di base o dato da Dynamic Weighting: niente Integrated Gauntlet', () => {
        expect(names(sheet('Bastard Sword'), 7)).not.toContain('Integrated Gauntlet');
        expect(names(sheet('Longsword', [{ name: 'Dynamic Weighting', level: 1 }]), 7)).not.toContain('Integrated Gauntlet');
        expect(names(sheet('Longsword', [{ name: 'Razor Prongs', level: 1 }]), 7)).toContain('Integrated Gauntlet');
    });

    // Contano solo gli slot attivi: uno rimasto più in alto non blocca né fa da prerequisito a uno più basso
    it('slot inattivi: non bloccano e non soddisfano i prerequisiti', () => {
        const armor = (level: number, mods: Array<{ name: string; level: number }>, feats?: CharacterFeat[]) => {
            const base = sheet(undefined, mods);
            return recalculateCharacter({ ...base, level, ...(feats ? { feats } : {}), classSpecializationId: innovations().find(o => o.name === 'Armor Innovation')!.id } as Character);
        };
        // Speed Boosters rimasta al 15°, personaggio di 7°: non dà Hyper Boosters al 7° e si può prendere al 1°
        expect(names(armor(7, [{ name: 'Speed Boosters', level: 15 }]), 7)).not.toContain('Hyper Boosters');
        expect(names(armor(7, [{ name: 'Speed Boosters', level: 15 }]), 1)).toContain('Speed Boosters');
        // Slot 8 senza il talento
        expect(names(armor(20, [{ name: 'Speed Boosters', level: 8 }], []), 1)).toContain('Speed Boosters');
        // Attivo più in alto: blocca il doppione, ma non è un prerequisito per il 7°
        expect(names(armor(20, [{ name: 'Speed Boosters', level: 15 }]), 1)).not.toContain('Speed Boosters');
        expect(names(armor(20, [{ name: 'Speed Boosters', level: 15 }]), 7)).not.toContain('Hyper Boosters');
        expect(names(armor(20, [{ name: 'Speed Boosters', level: 1 }]), 7)).toContain('Hyper Boosters');
    });

    // Una modifica ripresa più in basso mentre il suo slot alto era inattivo: tornando di livello è salvata due volte e vale una
    it('la stessa modifica salvata in due slot vale una volta sola', () => {
        // Ognuna sull'arma che la ammette: Complex Simplicity solo le semplici, Advanced Rangefinder solo quelle a distanza
        for (const [name, slots, weaponName] of [['Complex Simplicity', [1, 15], 'Mace'], ['Advanced Rangefinder', [7, 15], 'Crossbow'], ['Complex Simplicity', [1, 8], 'Mace']] as const) {
            const once = sheet(weaponName, [{ name, level: slots[0] }]);
            const twice = sheet(weaponName, slots.map(level => ({ name, level })));
            expect(getActiveWeaponModifications(twice)).toEqual([name]);
            const weapon = getWeapons().find(w => w.name === weaponName)!;
            expect(applyWeaponInnovation(twice, weapon)).toEqual(applyWeaponInnovation(once, weapon));
            expect(getChosenClassFeatures(twice).filter(f => f.name === name)).toHaveLength(1);
        }
    });

    // Come Precious Alloys: la scelta resta salvata con la nota e il calcolo la ignora, finché non torna adatta
    it('una modifica non valida è spenta, e torna con l’arma o l’innovazione adatta', () => {
        const prongs = [{ name: 'Razor Prongs', level: 1 }];
        const sword = sheet('Longsword', prongs);
        expect(getActiveWeaponModifications(sword)).toEqual(['Razor Prongs']);
        const crossbow = sheet('Crossbow', prongs);
        expect(getActiveWeaponModifications(crossbow)).toEqual([]);
        expect(getChosenClassFeatures(crossbow).map(f => f.name)).not.toContain('Razor Prongs');
        const base = getWeapons().find(w => w.name === 'Crossbow')!;
        expect(applyWeaponInnovation(crossbow, base).traits).toEqual(applyWeaponInnovation(sheet('Crossbow'), base).traits);
        expect(crossbow.inventorModifications).toEqual(prongs);
        expect(getActiveWeaponModifications(recalculateCharacter({ ...crossbow, equipment: sword.equipment } as Character))).toEqual(['Razor Prongs']);

        const armor = { ...sword, classSpecializationId: innovations().find(o => o.name === 'Armor Innovation')!.id } as Character;
        expect(getActiveWeaponModifications(armor)).toEqual([]);
        // Il prerequisito spento non tiene acceso chi lo richiede
        const boosters = { ...armor, inventorModifications: [{ name: 'Speed Boosters', level: 1 }, { name: 'Hyper Boosters', level: 7 }] } as Character;
        expect(getActiveWeaponModifications(boosters)).toEqual(['Speed Boosters', 'Hyper Boosters']);
        expect(getActiveWeaponModifications({ ...boosters, inventorModifications: [{ name: 'Hyper Boosters', level: 7 }] })).toEqual([]);
    });

    it('ogni modifica delle liste può essere attiva, con la sua innovazione e i prerequisiti', () => {
        for (const kind of ['weapon', 'armor', 'construct'] as const) {
            const options = getInventorModificationOptions(kind, 15);
            const needed = (o: (typeof options)[number]): Array<{ name: string; level: number }> => {
                // Le due modifiche «… Resistance» vogliono una di certe modifiche: lo dice il predicato della lista, non il testo
                const slug = o.requires?.[0] ?? ({ 'Enhanced Resistance': 'harmonic-oscillator', 'Incredible Resistance': 'dense-plating' } as Record<string, string>)[o.name];
                const first = options.find(p => modSlug(p.name) === slug);
                return first ? [...needed(first), { name: first.name, level: first.level }] : [];
            };
            const classSpecializationId = innovations().find(o => o.name.toLowerCase() === `${kind} innovation`)!.id;
            const off = options.filter(o => !getActiveWeaponModifications({ ...sheet(), classSpecializationId, inventorModifications: [...needed(o), { name: o.name, level: 15 }] }).includes(o.name));
            expect(off.map(o => o.name), kind).toEqual([]);
        }
    });

    it('arma non ancora scelta: nulla è escluso per l’arma', () => {
        expect(names(sheet(), 8)).toEqual(expect.arrayContaining(['Blunt Shot', 'Dynamic Weighting', 'Razor Prongs']));
    });

    it('Advanced Design è fra le iniziali (ChoiceSet dell’innovazione) e non fra quelle di Manifold Modifications (la sua non la elenca)', () => {
        expect(names(sheet(), 1)).toContain('Advanced Design');
        expect(names(sheet(), 8)).not.toContain('Advanced Design');
    });

    // «You can also choose an initial or breakthrough modification of the same type instead»: la lista del dato del 15° scrive due volte
    // Speed Boosters al posto di Hyper Boosters
    it('al 15° Hyper Boosters resta offerta a chi ha Speed Boosters', () => {
        const armor = recalculateCharacter({ ...sheet(), classSpecializationId: innovations().find(o => o.name === 'Armor Innovation')!.id,
            inventorModifications: [{ name: 'Speed Boosters', level: 1 }] } as Character);
        expect(names(armor, 15)).toContain('Hyper Boosters');
        expect(names(armor, 7)).toContain('Hyper Boosters');
    });

    const suits = [['Power Suit', 'Muscular Exoskeleton', 'Subtle Dampeners', 'Perfect Fortification', 'Multisensory Mask'],
        ['Subterfuge Suit', 'Subtle Dampeners', 'Muscular Exoskeleton', 'Multisensory Mask', 'Perfect Fortification']];
    it.each(suits)('tuta indossata (%s): al 7° e al 15° le voci sue e non quelle dell’altra', (suit, at7, not7, at15, not15) => {
        const armor = getArmor().find(a => a.name === suit)!;
        const c = recalculateCharacter({ ...sheet(), classSpecializationId: innovations().find(o => o.name === 'Armor Innovation')!.id,
            equipment: [{ id: armor.id, name: suit, quantity: 1, bulk: 2, worn: true }], equippedArmor: armor.id } as unknown as Character);
        expect(names(c, 7)).toContain(at7);
        expect(names(c, 7)).not.toContain(not7);
        expect(names(c, 15)).toContain(at15);
        expect(names(c, 15)).not.toContain(not15);
    });

    // Un atomo o un operatore che il lettore non conosce non escluderebbe nulla, senza avvisare
    it('le ChoiceSet usano solo atomi e operatori che il lettore conosce', () => {
        const unknown = new Set<string>();
        const walk = (predicate: unknown): void => {
            if (typeof predicate === 'string') {
                if (!/^(weapon-innovation:(ranged|melee|thrown|category:[a-z]+|trait:(agile|attached|free-hand|two-handed)|usage:hands:\d)|armor-innovation:(power|subterfuge)-suit|feature:[a-z-]+)$/.test(predicate)) unknown.add(predicate);
            } else if (Array.isArray(predicate)) predicate.forEach(walk);
            else if (predicate) for (const [operator, inner] of Object.entries(predicate)) {
                if (!['and', 'or', 'not', 'nor'].includes(operator)) unknown.add(`operatore ${operator}`);
                walk(inner);
            }
        };
        for (const kind of ['weapon', 'armor']) for (const slot of [1, 7, 8, 15]) getInventorSlotChoices(kind, slot)?.forEach(c => walk(c.predicate));
        expect([...unknown]).toEqual([]);
    });

    // Il pugnale ha il tratto «lancio 3 m»: per le regole è un'arma da lancio (Foundry la conta solo con la gittata)
    it('lancio: anche l’arma da mischia con il tratto thrown', () => {
        expect(names(sheet('Dagger'), 7)).toContain('Tangle Line');
        expect(names(sheet('Longsword'), 7)).not.toContain('Tangle Line');
    });

    // La voce del 15° del dato chiede `feature:tangle-line` (di averla già) invece di escluderla
    it('al 15° Tangle Line si offre con un’arma da lancio che non l’ha presa', () => {
        expect(names(sheet('Javelin'), 15)).toContain('Tangle Line');
        expect(names(sheet('Longsword'), 15)).not.toContain('Tangle Line');
        expect(names(sheet('Javelin', [{ name: 'Tangle Line', level: 7 }]), 15)).not.toContain('Tangle Line');
    });

    // Nessuna voce può chiedere sé stessa: non si offrirebbe mai (già presa o non presa)
    it('nessuna voce letta chiede di avere già sé stessa', () => {
        const self: string[] = [];
        for (const kind of ['weapon', 'armor']) for (const slot of [1, 7, 8, 15]) for (const c of getInventorSlotChoices(kind, slot) ?? []) {
            const slug = modificationName(c.value).toLowerCase().replace(/ /g, '-');
            if (Array.isArray(c.predicate) && c.predicate.includes(`feature:${slug}`)) self.push(`${kind} ${slot} ${slug}`);
        }
        expect(self).toEqual([]);
    });

    it('la linguetta Talenti mostra la modifica scelta con Manifold Modifications', () => {
        const labels = (language: 'it' | 'en') => ({ language, t: (k: string) => k, getName: (e: { name: string; nameIt?: string }) => (language === 'it' ? e.nameIt || e.name : e.name) });
        const c = sheet('Longsword', [{ name: 'Razor Prongs', level: 8 }]);
        expect(getFeatChoiceDisplayLabels(c, labels('it')).get(0)).toEqual(['Rebbi Affilati']);
        expect(getFeatChoiceDisplayLabels(c, labels('en')).get(0)).toEqual(['Razor Prongs']);
        expect(hasShownFeatChoices(c)).toBe(true);
        expect(getFeatChoiceDisplayLabels(sheet('Longsword'), labels('it')).get(0)).toBeUndefined();
        expect(hasShownFeatChoices(sheet('Longsword'))).toBe(false);
    });

    it('la modifica già salvata nello slot resta mostrata anche se non vale più', () => {
        const c = sheet('Crossbow', [{ name: 'Razor Prongs', level: 8 }]);
        expect(names(c, 8)).toContain('Razor Prongs');
    });
});
