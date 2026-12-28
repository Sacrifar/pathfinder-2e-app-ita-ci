import { describe, it, expect } from 'vitest';
import { REMASTER_ALIASES } from './remasterAliases.generated';
import { getRemasterOldNames, matchesRemasterAlias } from './remasterAliases';
import { getFeats, getSpells, getGear, getArmor, getShields, getWeapons, searchGear, searchWeapons, searchFeats, searchSpells } from './pf2e-loader';

describe('alias di ricerca Pre-Remaster', () => {
    it('Breastplate of Command -> Warleader\'s Bulwark', () => {
        expect(getRemasterOldNames('equipment', "Warleader's Bulwark")).toContain('breastplate of command');
        expect(matchesRemasterAlias('equipment', "Warleader's Bulwark", 'breastplate of')).toBe(true);
        expect(matchesRemasterAlias('equipment', "Warleader's Bulwark", 'xyz')).toBe(false);
        expect(matchesRemasterAlias('equipment', 'Altro oggetto', 'breastplate of')).toBe(false);
        expect(matchesRemasterAlias('equipment', "Warleader's Bulwark", '')).toBe(false);
    });

    it('il vecchio nome trova l\'oggetto Remaster nei dati reali', () => {
        const all = [...getGear(), ...getArmor(), ...getShields(), ...getWeapons()].map(i => i.name);
        expect(all).toContain("Warleader's Bulwark");
        expect(searchGear('bag of holding').map(g => g.name)).toContain('Spacious Pouch (Type I)');
        expect(searchFeats('align ki').map(f => f.name)).toContain('Align Qi');
        expect(searchSpells('endure elements').map(s => s.name)).toContain('Environmental Endurance');
    });

    // Il Rapier in IT e' «Spada da Lato» (nome mostrato, lotto 5); «stocco» e «fioretto», i nomi di prima, restano cercabili
    it('«stocco» trova il Rapier e le sue varianti, senza cambiare il nome mostrato', () => {
        expect(getRemasterOldNames('equipment', 'Rapier')).toContain('stocco');
        expect(matchesRemasterAlias('equipment', 'Rapier', 'stocco')).toBe(true);
        expect(matchesRemasterAlias('equipment', 'Rapier', 'stoc')).toBe(true);
        expect(matchesRemasterAlias('equipment', 'Brilliant Rapier', 'stocco')).toBe(true);
        expect(matchesRemasterAlias('equipment', 'Rapier Pistol', 'stocco')).toBe(true);
        expect(matchesRemasterAlias('equipment', 'Dagger', 'stocco')).toBe(false);
        expect(matchesRemasterAlias('equipment', 'Rapier', '')).toBe(false);
        expect(matchesRemasterAlias('equipment', 'Rapier', 'fioretto')).toBe(true);
        expect(matchesRemasterAlias('equipment', 'Dagger', 'fioretto')).toBe(false);
        // alias solo per l'equipaggiamento
        expect(matchesRemasterAlias('feats', 'Rapier', 'stocco')).toBe(false);
    });

    it('ricerca armi: «stocco» e «fioretto» trovano la Rapier (e «rapier» continua a trovarla)', () => {
        expect(searchWeapons('stocco').map(w => w.name)).toContain('Rapier');
        expect(searchWeapons('fioretto').map(w => w.name)).toContain('Rapier');
        expect(searchWeapons('rapier').map(w => w.name)).toContain('Rapier');
        expect(searchWeapons('stocco').every(w => /rapier/i.test(w.name))).toBe(true);
    });

    it('ogni alias punta a un oggetto esistente e il vecchio nome non e\' un oggetto attuale (no falsi positivi)', () => {
        const names = {
            equipment: new Set([...getGear(), ...getArmor(), ...getShields(), ...getWeapons()].map(i => i.name.toLowerCase())),
            feats: new Set(getFeats().map(i => i.name.toLowerCase())),
            spells: new Set(getSpells().map(i => i.name.toLowerCase())),
        };
        for (const cat of Object.keys(REMASTER_ALIASES) as (keyof typeof REMASTER_ALIASES)[]) {
            expect(REMASTER_ALIASES[cat].length).toBeGreaterThan(50);
            for (const [oldName, newName] of REMASTER_ALIASES[cat]) {
                expect(names[cat].has(newName.toLowerCase()), `${cat}: ${newName} assente`).toBe(true);
                expect(names[cat].has(oldName.toLowerCase()), `${cat}: ${oldName} esiste ancora`).toBe(false);
            }
        }
    });

    // Il journal di Foundry dà Planar Binding → Planar Servitor; il testo è quello di Binding Circle (Planar Servitor è il vecchio Planar Ally)
    it('Planar Binding → Binding Circle (correzione del generatore), Planar Ally → Planar Servitor', () => {
        expect(REMASTER_ALIASES.spells).toContainEqual(['Planar Binding', 'Binding Circle']);
        expect(REMASTER_ALIASES.spells).not.toContainEqual(['Planar Binding', 'Planar Servitor']);
        expect(matchesRemasterAlias('spells', 'Binding Circle', 'planar binding')).toBe(true);
        expect(matchesRemasterAlias('spells', 'Planar Servitor', 'planar binding')).toBe(false);
        expect(searchSpells('planar binding').map(s => s.name)).toContain('Binding Circle');
    });
});
