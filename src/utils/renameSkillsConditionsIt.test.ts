import { describe, expect, it } from 'vitest';
import {
    buildPhrases, codePhrases, findRenames, renameItalianText as r, renameJsonText, renameName,
} from '../../scripts/rename-skills-conditions-it.mjs';

describe('renameItalianText: decide il testo inglese', () => {
    it.each([
        ['una prova di Intimidire', 'an Intimidation check', 'una prova di Intimidazione'],
        ['Acrobazia e Intrattenere', 'Acrobatics and Performance', 'Acrobazia ed Esibizione'],
        ['addestrato in Conoscenza (Guerra)', 'trained in Warfare Lore', 'addestrato in Sapienza (Guerra)'],
        ['due Conoscenze a scelta', 'two Lore skills', 'due Sapienze a scelta'],
        ['Ricordi Conoscenza sul bersaglio', 'You Recall Knowledge about the target', 'Ricordi Conoscenze sul bersaglio'],
        ['Puoi Ricordare Conoscenza usando Conoscenza (Guerra).', 'You can Recall Knowledge using Warfare Lore.', 'Puoi Ricordare Conoscenze usando Sapienza (Guerra).'],
        ['la creatura è Infiacchita 2', 'the creature is enfeebled 2', 'la creatura è Indebolita 2'],
        ['sono Stupefatti 1', 'are stupefied 1', 'sono Sbigottiti 1'],
        ['il valore di Prosciugato', 'the drained value', 'il valore di Risucchiato'],
        ['la condizione di Velocizzato', 'the quickened condition', 'la condizione di Accelerato'],
        ['diventi Sovraccarico', 'you become encumbered', 'diventi Ingombrato'],
        ['la creatura diventa Scortese', 'the creature becomes unfriendly', 'la creatura diventa Maldisposta'],
        ['Un animale Disponibile', 'A helpful animal', 'Un animale Collaborativo'],
        ['la condizione Danni Persistenti', 'the persistent damage condition', 'la condizione Danno Persistente'],
    ])('%s -> %s', (it_, en, out) => expect(r(it_, en)).toBe(out));

    it.each([
        ['intimidire i nemici', 'frighten your foes'],
        ['La Conoscenza è potere', 'Knowledge is power'],
        ['la sua conoscenza del macabro', 'its Undead Lore'],
        ['completamente prosciugata di vitalità', 'fully drained of vitality'],
        ['Sei in Sovraccarico', 'You are in Overdrive'],
        ['le armi Disponibili', 'the available weapons'],
        ['subisce 1d6 danni persistenti da fuoco', '1d6 persistent fire damage'],
    ])('resta com’è: %s', (it_, en) => expect(r(it_, en)).toBe(it_));

    it('gli articoli seguono la parola nuova', () => {
        expect(r('il Prosciugato e lo Stupefatto', 'drained, stupefied')).toBe('il Risucchiato e lo Sbigottito');
        expect(r('valore del Velocizzato', 'quickened value')).toBe("valore dell'Accelerato");
    });

    it('le annotazioni non cambiano, l’etichetta sì', () => {
        expect(r('@UUID[Compendium.pf2e.conditionitems.Item.Drained]{Prosciugato 1}', 'x')).toBe('@UUID[Compendium.pf2e.conditionitems.Item.Drained]{Risucchiato 1}');
        expect(r('@Check[Intimidire|dc:15]', 'Intimidation')).toBe('@Check[Intimidire|dc:15]');
    });

    it('senza la parola inglese il caso è un dubbio, non un cambio', () => {
        const { edits, doubts } = findRenames('una prova di Intimidire', null);
        expect(edits).toEqual([]);
        expect(doubts.map(d => d.word)).toEqual(['Intimidire']);
    });
});

describe('nomi interi e file', () => {
    it('un nome cambia solo se l’inglese nomina l’abilità', () => {
        expect(renameName('Dwarven Lore', 'Conoscenza Nanica')).toBe('Sapienza Nanica');
        expect(renameName('Automatic Knowledge', 'Conoscenza Automatica')).toBe('Conoscenza Automatica');
        expect(renameName('Versatile Performance', 'Intrattenimento Versatile')).toBe('Esibizione Versatile');
        const phrases = buildPhrases([['Automatic Knowledge', 'Conoscenza Automatica'], ['Dwarven Lore', 'Conoscenza Nanica']]);
        expect(r('Conoscenza Automatica con Conoscenza (Guerra)', 'Automatic Knowledge with Warfare Lore', phrases)).toBe('Conoscenza Automatica con Sapienza (Guerra)');
        expect(r("t: 'La Conoscenza È Potere', u: 'Conoscenza (Guerra)'", 'trust', codePhrases(phrases))).toBe("t: 'La Conoscenza È Potere', u: 'Sapienza (Guerra)'");
    });

    it('nel JSON cambiano solo i valori italiani: chiavi, inglese, escape e spazi restano uguali', () => {
        const raw = '{\r\n  "names": { "Intimidire":  "Intimidire" },\r\n  "a": { "en": "Conoscenza", "it": "\\u00c8 \\"Prosciugato 1\\"\\n" }\r\n}';
        const { text } = renameJsonText(raw, p => (p[0] === 'names' ? { name: 'Intimidation' } : p.at(-1) === 'it' ? 'drained 1' : undefined), new Map());
        expect(text).toBe(raw.replace('"Intimidire" }', '"Intimidazione" }').replace('Prosciugato', 'Risucchiato'));
    });

    it('un secondo giro non cambia nulla', () => {
        const once = r('Ricordare Conoscenza, Conoscenza (Guerra), Infiacchito 1, Intimidire', 'Recall Knowledge, Warfare Lore, enfeebled 1, Intimidation');
        expect(r(once, 'Recall Knowledge, Warfare Lore, enfeebled 1, Intimidation')).toBe(once);
    });
});
