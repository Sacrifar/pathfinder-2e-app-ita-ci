// Innati, quarto giro: Kitsune (Figment), Kirakor con Fey Cantrips, Commandeer Hellmouth.
import { beforeAll, describe, expect, it } from 'vitest';
import { getFeatById, getSpellById } from './pf2e-loader';
import { loadContentTranslations } from './i18n';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { getFeatPlanChoices } from '../utils/featPlanChoices';
import { getInnateSpellList } from '../utils/spellListData';
import { innateRowKey, restInnateUses, spendInnateUse } from '../utils/innateRows';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';

const withFeats = (level: number, feats: Partial<CharacterFeat>[], extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(),
    level,
    ...extra,
    feats: feats.map(feat => ({ level: 1, source: 'ancestry', slotType: 'ancestry', choices: [], ...feat }) as CharacterFeat),
});

const rows = (character: Character) => character.spellcasting?.innateSpells ?? [];

const labels = { language: 'en' as const, t: (key: string) => key, getName: (entity: { name: string }) => entity.name };

// Kitsune Spell Familiarity (Ancestry Guide, pre-Remaster) nomina Ghost Sound, che nel Remaster è Figment
describe('Kitsune Spell Familiarity: Figment al posto di Ghost Sound', () => {
    const GHOST_SOUND = 'atlgGNI1E1Ox3O3a';
    const FIGMENT = '0zU8CPejjQFnhZFI';
    const spellSlot = (character: Character) => getFeatPlanChoices(character, labels).find(s => s.options.some(o => o.label === 'Daze'))!;

    beforeAll(async () => { await loadContentTranslations(); });

    it('si sceglie tra Daze, Forbidding Ward e Figment', () => {
        const options = spellSlot(withFeats(1, [{ featId: 'kitsune-spell-familiarity' }])).options.map(o => o.label);
        expect([...options].sort()).toEqual(['Daze', 'Figment', 'Forbidding Ward']);
    });

    it.each([
        ['_id salvato', { choiceMap: { spell: GHOST_SOUND } }],
        ['slug salvato', { choices: ['ghost-sound'] }],
    ])('chi aveva scelto Ghost Sound ha Figment, con la scelta compilata nel Piano (%s)', (_label, saved) => {
        const character = withFeats(5, [{ featId: 'kitsune-spell-familiarity', ...saved }]);
        expect(rows(character).map(r => [getSpellById(r.spellId)!.name, r.tradition, r.maxUses])).toEqual([['Figment', 'divine', 999]]);
        expect(spellSlot(character).value).toBe(FIGMENT);
    });

    it('il testo del talento nomina Figment in inglese e in italiano', () => {
        const feat = getFeatById('kitsune-spell-familiarity')! as { rawDescription?: string; rawDescriptionIt?: string; descriptionIt?: string };
        expect(feat.rawDescription).toContain('Item.Figment');
        expect(feat.rawDescription).not.toContain('Ghost Sound');
        const italian = `${feat.rawDescriptionIt ?? ''}${feat.descriptionIt ?? ''}`;
        expect(italian).toContain('Figment');
        expect(italian).not.toContain('Ghost Sound');
        expect(italian).not.toContain('Suono Spettrale');
    });
});

// «You can cast a 6th-rank teleport once per day […] By spending 8 hours poring over your contracts, you can instead cast interplanar
// teleport but can only travel to Hell (and not back)»: un uso solo, due incantesimi
describe('Commandeer Hellmouth: Teleport oppure Interplanar Teleport', () => {
    const holder = (level: number) => withFeats(level, [
        { featId: 'infernal-pactbreaker-dedication', level: 2, source: 'class', slotType: 'class' },
        { featId: 'commandeer-hellmouth', level: 12, source: 'class', slotType: 'class' },
    ]);

    it('due righe, ognuna col suo rango, con l’uso condiviso e il limite solo sulla seconda', () => {
        expect(rows(holder(20)).map(r => [getSpellById(r.spellId)!.name, r.heightenedRank, r.maxUses, r.usesGroup, r.tradition, r.conditionKey ?? null])).toEqual([
            ['Teleport', 6, 1, 'NKCeu18Y8VoZyfsX', 'divine', null],
            ['Interplanar Teleport', 7, 1, 'NKCeu18Y8VoZyfsX', 'divine', 'spells.innate.condition.hellmouth'],
        ]);
    });

    it('lanciato l’uno, anche l’altro resta senza usi; il riposo li ridà entrambi', () => {
        const character = holder(20);
        const spent = { ...character, spellcasting: { ...character.spellcasting!, innateSpells: spendInnateUse(rows(character), innateRowKey(rows(character)[1])) } };
        expect(rows(spent).map(r => r.uses)).toEqual([0, 0]);
        expect(rows(recalculateCharacter(spent)).map(r => r.uses)).toEqual([0, 0]);
        expect(restInnateUses(rows(spent), r => r.maxUses, false).map(r => r.uses)).toEqual([1, 1]);
    });

    it('chi aveva già speso Teleport prima della riga nuova non la trova carica', () => {
        const character = holder(20);
        const before = rows(character).slice(0, 1).map(r => ({ ...r, uses: 0, usesGroup: undefined }));
        const reloaded = recalculateCharacter({ ...character, spellcasting: { ...character.spellcasting!, innateSpells: before } });
        expect(rows(reloaded).map(r => r.uses)).toEqual([0, 0]);
    });
});

// Fey Cantrips: «If you have the kirakor sprite heritage, you also gain detect magic and can use figment to create sounds or visions»
describe('Sprite Kirakor con Fey Cantrips: Figment anche per le visioni', () => {
    const KIRAKOR = 'gfXSF1TafBAmZo2u';
    const shown = (character: Character) => getInnateSpellList(character, id => getSpellById(id))
        .map(r => [r.spell.name, r.sourceKey, r.conditionKey ?? null]);
    const kirakor = (level: number, feats: Partial<CharacterFeat>[]) => withFeats(level, feats, { heritageId: KIRAKOR });
    const soundsOnly = [['Figment', KIRAKOR, 'spells.innate.condition.soundsOnly']];

    it('senza il talento il Figment del retaggio fa solo suoni', () => {
        expect(shown(kirakor(5, []))).toEqual(soundsOnly);
    });

    it.each(['fey-cantrips', 'gozOYxLVx7PQvOSj'])('con Fey Cantrips (%s) resta una sola riga di Figment, senza limite', featId => {
        expect(shown(kirakor(5, [{ featId }]))).toEqual([
            ['Detect Magic', 'gozOYxLVx7PQvOSj', null],
            ['Figment', KIRAKOR, null],
            ['Light', 'gozOYxLVx7PQvOSj', null],
        ]);
    });

    it('un Fey Cantrips sopra il livello attuale non toglie il limite', () => {
        expect(shown(kirakor(1, [{ featId: 'fey-cantrips', level: 5 }]))).toEqual(soundsOnly);
    });
});
