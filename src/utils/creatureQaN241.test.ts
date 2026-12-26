import { describe, expect, it } from 'vitest';
import { creatureNameIt } from './creatureNames';
import { convertFeetInItalianText } from './formatDistance';
import { isAlignmentTrait, monsterTraitLabels, visibleCreatureTraits } from './monsterDisplay';
import { conditionPhraseIt, monsterAcNoteIt } from './monsterRowsIt';
import { legacySpellAlias, legacySpellNameIt, spellLookupKey } from './monsterSpellNames';
import { adjustmentFragmentIt, monsterSaveNoteIt, monsterSkillNameIt, monsterSkillsTextIt, monsterSpeedsTextIt } from './monsterTextIt';
import { strikeNameIt } from './summonLocalization';

/* QA n241, fuori lista 5-11 (docs/report/fix-qa-n241-creature.md): resa italiana delle schede delle creature. */

describe('FL5: incantesimi e rituali con il nome vecchio', () => {
    it('alias verificati sui dati (stessa descrizione del nuovo incantesimo)', () => {
        expect(legacySpellAlias('True Seeing')).toBe('truesight');
        expect(legacySpellAlias('Wild Shape')).toBe('untamed form');
        expect(legacySpellAlias('Wild Morph')).toBe('untamed shift');
        expect(legacySpellAlias('Protective Ward')).toBe('protective wards');
        expect(legacySpellAlias('Planar Ally')).toBe('planar servitor');
        expect(legacySpellAlias('Infernal Pact')).toBe('diabolic pact');
        expect(legacySpellAlias('Abyssal Pact')).toBe('demonic pact');
        expect(legacySpellAlias('Fireball')).toBeUndefined();
    });

    it('parentesi aperta in coda tolta dalla chiave; Detect Alignment con la resa già approvata dei sensi', () => {
        expect(spellLookupKey('Speak with Plants (')).toBe('speak with plants');
        expect(legacySpellNameIt('Detect Alignment')).toBe("Individuazione dell'Allineamento");
    });

    it('incantesimi senza versione Remaster: i nomi approvati (utente 2026-12-05)', () => {
        expect(legacySpellNameIt('Undetectable Alignment')).toBe('Allineamento Non Individuabile');
        expect(legacySpellNameIt('Divine Vessel')).toBe('Ricettacolo Divino');
        expect(legacySpellNameIt('Empty Slot')).toBe('Slot vuoto');
        expect(legacySpellNameIt('Monstrous Bloom')).toBe('Fioritura Mostruosa');
        expect(legacySpellNameIt('Litany against Wrath')).toBe("Litania contro l'Ira");
        expect(legacySpellNameIt('Litany of Depravity')).toBe('Litania della Depravazione');
        expect(legacySpellNameIt('Perfected Form')).toBe('Forma Perfezionata');
        expect(legacySpellNameIt('Hammer Barrier')).toBe('Barriera di Martelli');
        expect(legacySpellNameIt('Glare of Obedience')).toBe("Sguardo dell'Obbedienza");
        expect(legacySpellNameIt('Fireball')).toBeUndefined();
    });
});

describe('FL8: nome del Vermlek Centauro', () => {
    it('Vermlek resta in originale, il gruppo PFS resta com\'è', () => {
        expect(creatureNameIt('Vermlek Centaur (3-4)')).toBe('Vermlek Centauro (3-4)');
        expect(creatureNameIt('Vermlek Centaur (5-6)')).toBe('Vermlek Centauro (5-6)');
        expect(creatureNameIt('Vermlek')).toBe('Vermlek');
    });
});

describe('FL5, FL11: tratti di allineamento', () => {
    it('buono, malvagio, legale e caotico non si mostrano; sacro e sacrilego sì', () => {
        expect(['good', 'evil', 'lawful', 'chaotic', ' Evil '].every(isAlignmentTrait)).toBe(true);
        expect(isAlignmentTrait('unholy')).toBe(false);
        expect(visibleCreatureTraits('devil, evil, fiend, lawful, unholy')).toEqual(['devil', 'fiend', 'unholy']);
        expect(visibleCreatureTraits(['chaotic', 'elemental', 'evil', 'troll'])).toEqual(['elemental', 'troll']);
        expect(visibleCreatureTraits(undefined)).toEqual([]);
    });

    it('etichette italiane senza «Malvagio» e «Legale»', () => {
        const labels = monsterTraitLabels('devil, evil, fiend, lawful, unholy', 'it', key => key);
        expect(labels).toHaveLength(3);
        expect(labels.join(' ')).not.toMatch(/Malvagio|Legale|evil|lawful/i);
    });
});

describe('FL6: Colpi che sono oggetti con il grado', () => {
    it('il grado davanti diventa il grado tra parentesi dei dati', () => {
        expect(strikeNameIt('Greater Thunderstone')).toBe('Pietra Tonante (Superiore)');
        expect(strikeNameIt('Greater Acid Flask')).toBe("Ampolla d'Acido (Superiore)");
        expect(strikeNameIt("Greater Alchemist's Fire")).toBe("Fuoco dell'Alchimista (Superiore)");
        expect(strikeNameIt('Major Bottled Lightning')).toBe('Fulmine in Bottiglia (Maggiore)');
    });

    it('la tabella dei Colpi vince sulla regola; un oggetto ignoto resta inglese', () => {
        expect(strikeNameIt('Greater Frost Rapier')).toBe('Spada da Lato Gelida Superiore');
        expect(strikeNameIt('Greater Flaming Greataxe')).toBe('Grande Ascia Infuocata Superiore');
        expect(strikeNameIt('Greater Nonexistent Widget')).toBe('Greater Nonexistent Widget');
    });
});

describe('FL7-FL9: note «while/when»', () => {
    it('conditionPhraseIt: mentre / quando, anche con «not»; stato ignoto = undefined', () => {
        expect(conditionPhraseIt('while Inhabiting a Centaur Body')).toBe('mentre abita un corpo di centauro');
        expect(conditionPhraseIt('while not Inhabiting a Centaur Body')).toBe('mentre non abita un corpo di centauro');
        expect(conditionPhraseIt('when posing as a mundane wooden statue')).toBe('quando finge di essere una comune statua di legno');
        expect(conditionPhraseIt('when not attached to the throne')).toBe('quando non è attaccato al trono');
        expect(conditionPhraseIt('while flying upside down')).toBeUndefined();
        expect(conditionPhraseIt('in water')).toBeUndefined();
    });

    it('FL7 Bestia Intagliata: nota dell\'abilità', () => {
        expect(monsterSkillsTextIt('Athletics +15, Nature +15, Stealth +16 (+19 when posing as a mundane wooden statue)'))
            .toBe('Atletica +15, Natura +15, Furtività +16 (+19 quando finge di essere una comune statua di legno)');
        expect(monsterSkillsTextIt('Stealth +12 (+14 in dungeons while wearing camouflage suit)')).toBe('Furtività +12 (+14 nei dungeon mentre indossa la tuta mimetica)');
        expect(monsterSkillsTextIt('Athletics +12 (+14 to Leap while Water Striding or Swimming)')).toBe("Atletica +12 (+14 a Saltare mentre cammina sull'acqua o nuota)");
        expect(monsterSkillsTextIt('Stealth +10 (+12 while flying upside down)')).toBe('Furtività +10 (+12 while flying upside down)');
    });

    it('FL8 Vermlek Centauro: velocità con le parentesi annidate dei dati', () => {
        expect(monsterSpeedsTextIt('25 ft (40 feet (while Inhabiting a Centaur Body), 25 feet, burrow 15 feet (while not Inhabiting a Centaur Body))'))
            .toBe('25 ft (40 feet (mentre abita un corpo di centauro), 25 feet, scavo 15 feet (mentre non abita un corpo di centauro))');
        expect(monsterSpeedsTextIt('20 ft ((25 feet when not attached to the throne))')).toBe('20 ft ((25 feet quando non è attaccato al trono))');
        expect(monsterSpeedsTextIt('30 ft (unfettered movement while in the forest)')).toBe('30 ft (movimento libero mentre è nella foresta)');
        // Revisione #488 B1: una velocità annidata con altro testo dopo la distanza si traduce intera o resta tutta inglese
        expect(monsterSpeedsTextIt('25 ft (fly 30 feet in dim light)')).toBe('25 ft (volo 30 feet in luce fioca)');
        // a schermo la scheda passa poi per convertFeetInItalianText: nota tutta italiana, distanza in metri
        expect(convertFeetInItalianText(monsterSpeedsTextIt('25 ft (fly 30 feet in dim light)'))).toBe('7,5 m (volo 9 m in luce fioca)');
        expect(monsterSpeedsTextIt('25 ft (40ft in Wheels Up)')).toBe('25 ft (40ft in Wheels Up)');
        expect(monsterSpeedsTextIt('25 ft (fly 30 feet in bright moonlight)')).toBe('25 ft (fly 30 feet in bright moonlight)');
        // Le altre forme restano quelle di prima
        expect(monsterSpeedsTextIt('25 ft, burrow 20 ft (ice burrow only)')).toBe('25 ft, scavo 20 ft (scavo solo nel ghiaccio)');
    });

    it('FL9 Yoh Souran: nota dei TS, CA e Sapienza con il nome proprio in originale', () => {
        expect(monsterSaveNoteIt('+4 to all saves while piloting Solar Jian II')).toBe('+4 a tutti i tiri salvezza mentre pilota Solar Jian II');
        expect(monsterSaveNoteIt('+6 status to all defenses while driving')).toBe('+6 di status a tutte le difese mentre guida');
        expect(monsterAcNoteIt('42 while piloting Solar Jian II')).toBe('42 mentre pilota Solar Jian II');
        expect(monsterSkillNameIt('Ruby Phoenix Tournament Lore')).toBe('Sapienza (Ruby Phoenix Tournament)');
    });
});

describe('FL10: danni dell\'anteprima Élite/Debole', () => {
    it('forma del glossario («danni contundenti», «danni da fuoco»), CD', () => {
        expect(adjustmentFragmentIt('1d6+4 bludgeoning damage')).toBe('1d6+4 danni contundenti');
        expect(adjustmentFragmentIt('16d6+4 fire damage')).toBe('16d6+4 danni da fuoco');
        expect(adjustmentFragmentIt('8d6+2 mental damage')).toBe('8d6+2 danni mentali');
        expect(adjustmentFragmentIt('4d8+2 untyped damage')).toBe('4d8+2 danni senza tipo');
        expect(adjustmentFragmentIt('1d4+2 additional damage')).toBe('1d4+2 danni aggiuntivi');
        expect(adjustmentFragmentIt('2d6+2 extra damage')).toBe('2d6+2 danni extra');
        expect(adjustmentFragmentIt('2d6+2 piercing or slashing damage')).toBe('2d6+2 danni perforanti o taglienti');
        expect(adjustmentFragmentIt('2d6+2 cold or fire damage')).toBe('2d6+2 danni da freddo o da fuoco');
        expect(adjustmentFragmentIt('DC 22')).toBe('CD 22');
    });

    it('tutto o niente: una parola che non è un tipo di danno lascia il frammento com\'è', () => {
        expect(adjustmentFragmentIt('1d6+2 healing damage')).toBe('1d6+2 healing damage');
        expect(adjustmentFragmentIt('1d6+2 fire or healing damage')).toBe('1d6+2 fire or healing damage');
    });
});
