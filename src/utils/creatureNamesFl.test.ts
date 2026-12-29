import { describe, expect, it } from 'vitest';
import { creatureNameIt } from './creatureNames';

/* Fuori lista dei QA delle creature (n234, n236; docs/report/fix-fl-creature.md): nomi rimasti in inglese nelle ricerche dell'archivio. */
describe('fix-fl-creature: nomi delle creature', () => {
    it('ruolo prima, stirpe come aggettivo (regola N2): Biloko', () => {
        expect(creatureNameIt('Biloko Warrior')).toBe('Guerriero Biloko');
        expect(creatureNameIt('Biloko Veteran')).toBe('Veterano Biloko');
        expect(creatureNameIt('Biloko Veteran (1-16)')).toBe('Veterano Biloko (1-16)');
        expect(creatureNameIt('Biloko Reaver')).toBe('Predone Biloko');
    });

    it('qualificatori di allineamento pre-Remaster: forma invariabile', () => {
        expect(creatureNameIt('Soulbound Doll (Chaotic Evil)')).toBe("Bambola Vincolata all'Anima (Caotico Malvagio)");
        expect(creatureNameIt('Soulbound Doll (Chaotic Good)')).toBe("Bambola Vincolata all'Anima (Caotico Buono)");
        expect(creatureNameIt('Soulbound Doll (Chaotic Neutral)')).toBe("Bambola Vincolata all'Anima (Caotico Neutrale)");
        expect(creatureNameIt('Soulbound Doll (Lawful Good)')).toBe("Bambola Vincolata all'Anima (Legale Buono)");
        expect(creatureNameIt('Soulbound Doll (Lawful Neutral)')).toBe("Bambola Vincolata all'Anima (Legale Neutrale)");
        expect(creatureNameIt('Soulbound Doll (Lawful Evil)')).toBe("Bambola Vincolata all'Anima (Legale Malvagio)");
        expect(creatureNameIt('Soulbound Doll (Neutral Good)')).toBe("Bambola Vincolata all'Anima (Neutrale Buono)");
        expect(creatureNameIt('Soulbound Doll (Neutral Evil)')).toBe("Bambola Vincolata all'Anima (Neutrale Malvagio)");
        expect(creatureNameIt('Soulbound Doll (True Neutral)')).toBe("Bambola Vincolata all'Anima (Neutrale)");
        // i qualificatori di carattere restano al femminile come prima
        expect(creatureNameIt('Soulbound Doll (Gentle)')).toBe("Bambola Vincolata all'Anima (Gentile)");
    });

    it('arcidraghi: tipo di drago dalla stessa tabella dei draghi', () => {
        expect(creatureNameIt('Horned Archdragon')).toBe('Arcidrago Cornuto');
        expect(creatureNameIt('Horned Archdragon (Spellcaster)')).toBe('Arcidrago Cornuto (Incantatore)');
        expect(creatureNameIt('Adamantine Archdragon')).toBe('Arcidrago Adamantino');
        expect(creatureNameIt('Diabolic Archdragon')).toBe('Arcidrago Diabolico');
        expect(creatureNameIt('Bog Archdragon')).toBe('Arcidrago della Palude');
        // un tipo ignoto lascia il nome inglese
        expect(creatureNameIt('Zzzfoo Archdragon')).toBe('Zzzfoo Archdragon');
    });

    it('Weak X / Elite X: aggettivo in coda (precedente «Conte Vampiro Evasivo Debole»), solo se X ha un nome italiano', () => {
        expect(creatureNameIt('Weak Spider Swarm')).toBe('Sciame di Ragni Debole');
        expect(creatureNameIt('Weak Lion')).toBe('Leone Debole');
        expect(creatureNameIt('Weak Evasive Vampire Count')).toBe('Conte Vampiro Evasivo Debole');
        expect(creatureNameIt('Elite Spider Swarm')).toBe('Sciame di Ragni Élite');
        expect(creatureNameIt('Weak Zzzfoo')).toBe('Weak Zzzfoo');
    });

    it('nomi derivati da regole approvate: Animato, Mannaro, ghoul come «zombie», Essiccata', () => {
        expect(creatureNameIt('Animated Leather Armor')).toBe('Armatura di Cuoio Animata');
        expect(creatureNameIt('Animated Leather Armor (4-99)')).toBe('Armatura di Cuoio Animata (4-99)');
        expect(creatureNameIt('Animated Dagger')).toBe('Pugnale Animato');
        expect(creatureNameIt('Animated Full Plate (PFS 3-99)')).toBe('Armatura Completa Animata (PFS 3-99)');
        expect(creatureNameIt('Werecrocodile')).toBe('Coccodrillo Mannaro');
        expect(creatureNameIt('Werebat')).toBe('Pipistrello Mannaro');
        expect(creatureNameIt('Wereboar')).toBe('Cinghiale Mannaro');
        expect(creatureNameIt('Wereshark')).toBe('Squalo Mannaro');
        expect(creatureNameIt('Ghoul Crocodile')).toBe('Coccodrillo Ghoul');
        expect(creatureNameIt('Desiccated Giant Crawling Hand')).toBe('Mano Strisciante Gigante Essiccata');
    });
});
