import { describe, expect, it } from 'vitest';
import { creatureNameIt, strikeTableNameIt } from './creatureNames';
import { isLeftOriginal } from './creatureOriginal';
import { strikeNameIt } from './summonLocalization';
import { traitNameIt } from './traitLabel';

/* Creature N2 (nomi di Monster Core 1, approvati dall'utente il 2026-12-03 in blocco; docs/report/creature-n2.md). */
describe('N2: nomi di creatura di Monster Core 1', () => {
    it('ruolo prima, stirpe come aggettivo (D1)', () => {
        expect(creatureNameIt('Kobold Warrior')).toBe('Guerriero Coboldo');
        expect(creatureNameIt('Goblin Warrior')).toBe('Guerriero Goblin');
        expect(creatureNameIt('Boggard Swampseer')).toBe('Veggente delle Paludi Boggard');
        expect(creatureNameIt('Lawbringer Warpriest')).toBe('Guerriero Sacro Portatore della Legge');
        expect(creatureNameIt('Umbral Gnome Rockwarden')).toBe('Custode della Roccia Gnomo Umbrale');
    });

    it('famiglie regolari e creature singole', () => {
        expect(creatureNameIt('Wrathspawn')).toBe("Progenie dell'Ira");
        expect(creatureNameIt('Sea Hag')).toBe('Megera del Mare');
        expect(creatureNameIt('Werewolf')).toBe('Lupo Mannaro');
        expect(creatureNameIt('Ice Linnorm')).toBe('Linnorm di Ghiaccio');
        expect(creatureNameIt('Sea Serpent')).toBe('Serpente di Mare');
        expect(creatureNameIt('Graveknight')).toBe('Cavaliere Tombale');
    });

    it('draghi cornuti e qualificatore «Ancient» (anche sui draghi già tradotti)', () => {
        expect(creatureNameIt('Horned Dragon (Young, Spellcaster)')).toBe('Drago Cornuto (Giovane, Incantatore)');
        expect(creatureNameIt('Horned Dragon (Ancient)')).toBe('Drago Cornuto (Antico)');
        expect(creatureNameIt('Adamantine Dragon (Ancient, Spellcaster)')).toBe('Drago Adamantino (Antico, Incantatore)');
    });

    it('bambole e manticore: nome base più qualificatori, Gentle e Kind diversi', () => {
        expect(creatureNameIt('Soulbound Doll (Gentle)')).toBe("Bambola Vincolata all'Anima (Gentile)");
        expect(creatureNameIt('Soulbound Doll (Kind)')).toBe("Bambola Vincolata all'Anima (Buona)");
        expect(creatureNameIt('Manticore (Quill Tail)')).toBe('Manticora (Coda di Aculei)');
    });

    it('«in originale»: nomi propri senza resa diversa', () => {
        // Treerazer non è più qui: l'editore italiano lo chiama Fitànatos (utente 2026-12-23)
        expect(creatureNameIt('Treerazer')).toBe('Fitànatos');
        for (const name of ['Gargoyle', 'Choral', 'Pipefox', 'Quai Dau To', 'Raja-Krodha', 'Lich']) {
            expect(isLeftOriginal('names', name)).toBe(true);
            expect(creatureNameIt(name)).toBe(name);
        }
        expect(isLeftOriginal('names', 'Medusa')).toBe(false);
    });
});

describe('N2: Colpi', () => {
    it('rune composte dai nomi delle armi, nomi verbatim di Foundry', () => {
        expect(strikeTableNameIt('Keen Returning Hatchet')).toBe('Accetta Affilata Ritornante');
        expect(strikeTableNameIt('Frost Greatsword')).toBe('Spadone Gelido');
        expect(strikeTableNameIt('Hand Of Fate')).toBe('Mano del Fato');
        expect(strikeTableNameIt('Thunderbolt')).toBe('Saetta');
        expect(strikeNameIt('Glaive')).toBe('Falcione');
        expect(isLeftOriginal('strikes', 'Taravari')).toBe(true);
    });
});

describe('N2: tratti', () => {
    it('tradotti, slug pre-Remaster con il nome Remaster (D3), zombie = Zombie (D4)', () => {
        expect(traitNameIt('psychopomp')).toBe('Psicopompo');
        expect(traitNameIt('phantom')).toBe('Fantasmatico');
        expect(traitNameIt('ghost')).toBe('Fantasma');
        expect(traitNameIt('gnoll')).toBe('Kholo');
        expect(traitNameIt('duergar')).toBe('Hryngar');
        expect(traitNameIt('locathah')).toBe('Athamaru');
        expect(traitNameIt('zombie')).toBe('Zombie');
    });

    it('in originale', () => {
        for (const trait of ['oni', 'qlippoth', 'wraith', 'troll']) {
            expect(traitNameIt(trait)).toBeUndefined();
            expect(isLeftOriginal('traits', trait)).toBe(true);
        }
    });
});
