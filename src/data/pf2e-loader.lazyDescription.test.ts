import { describe, it, expect } from 'vitest';
import { getFeats, getSpells, getGear, getActions, getArmor, getShields, getWeapons, stripHtml } from './pf2e-loader';

// description / descriptionIt are cleaned lazily (first read): the value must be exactly what the eager stripHtml gave.
describe('descrizioni lazy del loader', () => {
    it('description coincide con stripHtml(rawDescription) per ogni talento, incantesimo, azione e oggetto', () => {
        const groups = [
            ['feat', getFeats()],
            ['spell', getSpells()],
            ['gear', getGear()],
            ['action', getActions()],
            ['armor', getArmor()],
            ['shield', getShields()],
        ] as const;
        for (const [label, items] of groups) {
            expect(items.length, label).toBeGreaterThan(20);
            for (const item of items as ReadonlyArray<{ id: string; description: string; rawDescription?: string }>) {
                if (item.rawDescription === undefined) continue;
                expect(item.description, `${label} ${item.id}`).toBe(stripHtml(item.rawDescription));
            }
        }
    });

    it('descriptionIt coincide con stripHtml(rawDescriptionIt, true) quando esiste', () => {
        let checked = 0;
        for (const item of [...getFeats(), ...getSpells(), ...getGear()]) {
            if (!item.rawDescriptionIt) continue;
            expect(item.descriptionIt, item.id).toBe(stripHtml(item.rawDescriptionIt, true));
            checked++;
        }
        expect(checked).toBeGreaterThan(0);
    });

    it('i campi restano enumerabili e compatibili con spread, JSON e assegnazione', () => {
        const feat = getFeats().find(f => f.rawDescription && f.rawDescription.length > 50)!;
        expect(Object.keys(feat)).toContain('description');
        const copy = { ...feat };
        expect(copy.description).toBe(stripHtml(feat.rawDescription!));
        expect(JSON.parse(JSON.stringify(feat)).description).toBe(copy.description);
        expect(structuredClone({ ...feat }).description).toBe(copy.description);
        // dopo la prima lettura la proprieta' e' un dato normale
        const desc = Object.getOwnPropertyDescriptor(feat, 'description')!;
        expect(desc.value).toBe(copy.description);
        expect(desc.get).toBeUndefined();

        // assegnazione senza lettura precedente
        const other = getWeapons()[1];
        const original = Object.getOwnPropertyDescriptor(other, 'description')!;
        try {
            other.description = 'custom';
            expect(other.description).toBe('custom');
            expect(Object.getOwnPropertyDescriptor(other, 'description')!.enumerable).toBe(true);
        } finally {
            // la cache e' condivisa tra i file (isolate: false): ripristina il descrittore
            Object.defineProperty(other, 'description', original);
        }
    });
});
