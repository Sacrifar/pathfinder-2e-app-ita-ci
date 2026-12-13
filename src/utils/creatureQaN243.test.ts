/**
 * QA n243 (docs/report/fix-qa-n243-nomi.md): nomi di creature rimasti in inglese accanto al testo italiano (Orc Hunter, Gigantic Bee Drone,
 * Aspis Striker, Brain Guzzler, Bastion Archon) e il talento Versatile Performance, che diventa «Intrattenimento Versatile».
 */
import { describe, expect, it } from 'vitest';
import { creatureNameIt } from './creatureNames';
import { searchCreatures } from '../services/creatureSearch';
import type { CreatureIndexEntry } from '../data/creatureIndex';
import { getContentNameIt } from '../data/translations';
import { abilityNameIt, localizeSavedMonster, shownMonsterName } from './summonLocalization';
import { writtenMonsterName } from './sessionNames';
import { cleanGMMonster, isGMMonster, normalizeGMMonster } from './gmMonsterStorage';
import { exportLibrary, importLibrary } from './gmEncounterLibraryBackup';
import { withoutEnglishAlignmentTraits } from './monsterDisplay';
import { cleanCreatureText, foundryCreatureToGMMonster } from './foundryCreatureToGMMonster';
import { creatureTextKey } from './creatureTextKey';
import { loadCreature } from '../data/creatureIndex';
import { createGMMonster, type GMMonster } from '../data/gmMonsters';
import { applyAdjustment, autoAdjustedName } from './monsterAdjustments';

describe('QA n243: nomi delle creature', () => {
    it('le cinque creature del QA con le rese del glossario', () => {
        expect(creatureNameIt('Orc Hunter')).toBe('Cacciatore Orco');
        expect(creatureNameIt('Gigantic Bee Drone')).toBe("Fuco dell'Ape Gigantesca");
        expect(creatureNameIt('Aspis Striker')).toBe("Assaltatore dell'Aspis");
        expect(creatureNameIt('Brain Guzzler')).toBe('Trangugiacervelli');
        expect(creatureNameIt('Bastion Archon')).toBe('Arconte Bastione');
    });

    it('varianti Élite/Debole, tag di fonte e creature con la stessa parola base', () => {
        expect(creatureNameIt('Elite Bastion Archon')).toBe('Arconte Bastione Élite');
        expect(creatureNameIt('Weak Orc Hunter')).toBe('Cacciatore Orco Debole');
        expect(creatureNameIt('Brain Guzzler (PFS 3-99)')).toBe('Trangugiacervelli (PFS 3-99)');
        expect(creatureNameIt('Enhanced Brain Guzzler')).toBe('Trangugiacervelli Potenziato');
        expect(creatureNameIt('Star Archon')).toBe('Arconte Stellare');
        expect(creatureNameIt('Gigantic Bee Royal Guardian')).toBe("Guardia Reale dell'Ape Gigantesca");
        expect(creatureNameIt('Aspis Veteran Guard')).toBe("Guardia Veterana dell'Aspis");
        expect(creatureNameIt('Orc Spinecracker')).toBe('Spaccaschiene Orco');
    });

    it('la ricerca del bestiario in italiano trova «arconte bastione»', () => {
        const entries: CreatureIndexEntry[] = [
            { id: 'bastion-archon', name: 'Bastion Archon', level: 16, traits: ['archon', 'celestial'], rarity: 'common', size: 'huge',
                source: 'Bestiary 2', pack: 'pathfinder-bestiary-2', creatureType: 'celestial', perception: 30, remaster: false },
            { id: 'star-archon', name: 'Star Archon', level: 19, traits: ['archon', 'celestial'], rarity: 'common', size: 'lg',
                source: 'Bestiary 2', pack: 'pathfinder-bestiary-2', creatureType: 'celestial', perception: 35, remaster: false },
        ];
        expect(searchCreatures(entries, 'arconte bastione', 'it').map(e => e.id)).toEqual(['bastion-archon']);
        expect(searchCreatures(entries, 'bastion archon', 'it').map(e => e.id)).toEqual(['bastion-archon']);
    });
});

describe('QA n243 FL4: tratti di allineamento solo tolti nella resa inglese', () => {
    const boneShip = '(Divine, Evil) The bone ship is compelled not by a single mind, but by the collective consciousness of dead sailors\' souls.';

    it('liste di tratti fra parentesi', () => {
        expect(withoutEnglishAlignmentTraits(boneShip)).toBe('(Divine) The bone ship is compelled not by a single mind, but by the collective consciousness of dead sailors\' souls.');
        expect(withoutEnglishAlignmentTraits('(Aura, Divine, Evil) 30 feet.')).toBe('(Aura, Divine) 30 feet.');
        expect(withoutEnglishAlignmentTraits('(Chaotic, Evil) Effect.')).toBe('Effect.');
        expect(withoutEnglishAlignmentTraits('(Evil) Effect.')).toBe('Effect.');
        expect(withoutEnglishAlignmentTraits('It gains Sneak Attack (Divine, Good, Lawful) here.')).toBe('It gains Sneak Attack (Divine) here.');
    });

    it('il resto resta com\'è', () => {
        for (const text of [
            'It casts Manipulate Luck (Good) on an ally.',
            '(Aura, Divine, Fear, Mental) 30 feet.',
            'Society Lore (Good Deeds) +12',
            '(Divine, evil spirits nearby) Effect.',
            '(range 30 feet, Evil) Effect.',
        ]) expect(withoutEnglishAlignmentTraits(text)).toBe(text);
    });

    it('il testo salvato e la sua chiave non cambiano (cleanCreatureText non tocca la lista)', () => {
        expect(cleanCreatureText(`<p>${boneShip}</p>`)).toBe(boneShip);
        expect(creatureTextKey(cleanCreatureText(`<p>${boneShip}</p>`))).toBe(creatureTextKey(boneShip));
        expect(creatureTextKey(withoutEnglishAlignmentTraits(boneShip))).not.toBe(creatureTextKey(boneShip));
    });
});

describe('QA n243b FL3: tag fra parentesi delle varianti', () => {
    it('luoghi e parole comuni si traducono come gli altri qualificatori; codici di fonte, scenari e livelli restano', () => {
        expect(creatureNameIt('Brain Guzzler (Central Research)')).toBe('Trangugiacervelli (Ricerca Centrale)');
        expect(creatureNameIt('Enhanced Brain Guzzler (Central Research)')).toBe('Trangugiacervelli Potenziato (Ricerca Centrale)');
        expect(creatureNameIt('Kobold Dragon Mage (Black, BB)')).toBe('Mago Draconico Coboldo (Nero, BB)');
        expect(creatureNameIt('Arboreal Snag (Axan Wood)')).toBe('Ceppo Arboreo (Bosco Axan)');
        expect(creatureNameIt('Elite Boggard Swampseer (PFS 1-24, Animal Staff)')).toBe('Veggente delle Paludi Boggard Élite (PFS 1-24, Bastone Animale)');
        expect(creatureNameIt('Living Graffiti (Chalk)')).toBe('Graffito Vivente (Gesso)');
        expect(creatureNameIt('Cobbleswarm (AoE)')).toBe('Sciame di Ciottoli (AoE)');
        expect(creatureNameIt('Elite Sewer Ooze (Q9)')).toBe('Melma di Fogna Élite (Q9)');
    });
});

describe('QA n243b FL2: la copia Élite/Debole salva il nome italiano tradotto', () => {
    const orcHunter = async () => foundryCreatureToGMMonster((await loadCreature('orc-hunter'))!, { id: 'db:orc-hunter' });
    const adjusted = async (kind: 'elite' | 'weak', monster?: GMMonster) => {
        const result = applyAdjustment(monster ?? await orcHunter(), kind);
        if (!result.ok) throw new Error(`rifiutato: ${result.reason}`);
        return result.monster;
    };

    it('Cacciatore Orco: nameIt salvato «Cacciatore Orco (Élite)», lo stesso nome del tavolo e della lista', async () => {
        const elite = await adjusted('elite');
        expect(elite.name).toBe('Orc Hunter (Elite)');
        expect(elite.nameIt).toBe('Cacciatore Orco (Élite)');
        expect(shownMonsterName(elite, 'it')).toBe('Cacciatore Orco (Élite)');
        expect((await adjusted('weak')).nameIt).toBe('Cacciatore Orco (Debole)');
    });

    it('resta un nome composto dall\'app: il registro di sessione riceve il nome inglese, come prima', async () => {
        expect(autoAdjustedName(await adjusted('elite'))).toEqual({ base: 'Orc Hunter', suffixIt: 'Élite' });
        expect(autoAdjustedName({ name: 'Orc Hunter (Elite)', nameIt: 'Il capo dei cacciatori' })).toBeUndefined();
    });

    it('un mostro creato a mano non si traduce; un nome italiano scritto dal GM vince', async () => {
        const handMade: GMMonster = { ...await orcHunter(), source: undefined };
        expect((await adjusted('elite', handMade)).nameIt).toBe('Orc Hunter (Élite)');
        expect((await adjusted('elite', { ...await orcHunter(), nameIt: 'Il capo' })).nameIt).toBe('Il capo (Élite)');
        expect((await adjusted('elite', { ...await orcHunter(), nameIt: 'Il capo' })).nameItAuto).toBeUndefined();
    });

    it('rev. #521 M1: la copia porta il segno nameItAuto; con il segno una traduzione invecchiata resta un nome dell\'app', async () => {
        expect((await adjusted('elite')).nameItAuto).toBe(true);
        expect((await adjusted('elite', { ...await orcHunter(), source: undefined })).nameItAuto).toBe(true);
        // La traduzione salvata è quella di un giorno passato: in sessione va l'inglese, a schermo la traduzione di oggi
        const stale: GMMonster = { ...await adjusted('elite'), nameIt: 'Vecchio Nome (Élite)' };
        expect(stale.source).toBeTruthy();
        expect(autoAdjustedName(stale)).toEqual({ base: 'Orc Hunter', suffixIt: 'Élite' });
        expect(writtenMonsterName(stale, 'it')).toBe('Orc Hunter (Elite)');
        expect(shownMonsterName(stale, 'it')).toBe('Cacciatore Orco (Élite)');
        expect(localizeSavedMonster(stale, 'it').nameIt).toBe('Cacciatore Orco (Élite)');
        expect(shownMonsterName(stale, 'en')).toBe('Orc Hunter (Elite)');
    });

    it('le copie salvate prima del segno funzionano come prima', async () => {
        const { nameItAuto: _flag, ...legacy } = await adjusted('elite');
        for (const nameIt of ['Orc Hunter (Élite)', 'Cacciatore Orco (Élite)']) {
            const copy: GMMonster = { ...legacy, nameIt };
            expect(autoAdjustedName(copy)).toEqual({ base: 'Orc Hunter', suffixIt: 'Élite' });
            expect(writtenMonsterName(copy, 'it')).toBe('Orc Hunter (Elite)');
            expect(shownMonsterName(copy, 'it')).toBe('Cacciatore Orco (Élite)');
        }
        // Senza segno, un nome diverso dalle due forme resta del GM (anche in sessione)
        const written: GMMonster = { ...legacy, nameIt: 'Vecchio Nome (Élite)' };
        expect(autoAdjustedName(written)).toBeUndefined();
        expect(writtenMonsterName(written, 'it')).toBe('Vecchio Nome (Élite)');
        expect(shownMonsterName(written, 'it')).toBe('Vecchio Nome (Élite)');
    });

    it('il segno sopravvive al salvataggio, all\'export/import JSON e alla pulizia dei campi; un valore diverso da true si scarta', () => {
        const copy: GMMonster = { ...createGMMonster(), name: 'Orc Hunter (Elite)', nameIt: 'Cacciatore Orco (Élite)', nameItAuto: true, source: 'Pathfinder NPC Core', adjustment: 'elite' };
        expect(cleanGMMonster(copy).nameItAuto).toBe(true);
        expect('nameItAuto' in cleanGMMonster({ ...copy, nameItAuto: 'sì' as unknown as boolean })).toBe(false);
        const imported = importLibrary(exportLibrary({ monsters: [copy], encounters: [] }));
        if (!imported.ok) throw new Error(imported.error);
        expect(imported.monsters[0]).toMatchObject({ nameIt: 'Cacciatore Orco (Élite)', nameItAuto: true });
        expect(isGMMonster(JSON.parse(JSON.stringify(copy)))).toBe(true);
        expect(normalizeGMMonster(JSON.parse(JSON.stringify(copy))).nameItAuto).toBe(true);
    });
});

describe('QA n243: Intrattenimento Versatile', () => {
    it('il talento (e la capacità omonima delle creature) si chiama «Intrattenimento Versatile»', () => {
        expect(getContentNameIt('feat', 'Versatile Performance')).toBe('Intrattenimento Versatile');
        expect(abilityNameIt('Versatile Performance')).toBe('Intrattenimento Versatile');
    });
});
