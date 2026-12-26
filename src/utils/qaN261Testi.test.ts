/**
 * QA n261, fuori lista bassi sui testi: Precisione Finale lasciava «Precise Strike» in inglese e Dopo di Te diceva «Brio» invece di Panache.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { getActions, getFeatById, getFeats, getGear, getSpells } from '../data';
import { classFeatureNamesIt, getClassFeatureNameIt } from '../data/classFeatureNamesIt';
import { stripHtml } from '../data/pf2e-loader';
import { getContentNameIt } from '../data/translations';
import { loadContentTranslations } from '../data/i18n';
import actionsIt from '../data/i18n/actions.it.json';
import equipmentIt from '../data/i18n/equipment.it.json';
import equipmentCombatIt from '../data/i18n/equipment-combat.it.json';
import featsIt from '../data/i18n/feats.it.json';
import spellsIt from '../data/i18n/spells.it.json';
import { blocksToPlainText, parseDescriptionBlocks } from './richDescription';

const descriptions = featsIt.descriptions as Record<string, string>;
const shown = (id: string): string => blocksToPlainText(parseDescriptionBlocks(descriptions[id], 'it'));

/** I file che contengono testi italiani mostrati: JSON tradotti, moduli «…It», catalogo degli alleati, dizionario, righe dei mostri */
const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name).replace(/\\/g, '/');
    if (entry.isDirectory()) return ['pf2e', 'generated', 'module', 'scripts', 'util'].includes(entry.name) ? [] : walk(path);
    return /(?:\.it\.json|It\.ts|It\/[^/]+\.ts|\/translations\.ts|\/allyBuffCatalog\w*\.ts)$/.test(path) && !/\.test\./.test(path) ? [path] : [];
});
const italianTextFiles = [...walk('src/data'), 'src/i18n/it.ts', 'src/utils/monsterRowsIt.ts'];

describe('QA n261: testi italiani', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    // La finestra mostra `descriptionIt` del talento caricato (testo appiattito dal loader), non il JSON passato al parser ricco
    it('Precisione Finale nomina il privilegio «Colpo Preciso»', () => {
        const text = getFeatById('finishing-precision')!.descriptionIt!;
        expect(text).toContain('Colpo Preciso');
        expect(text).not.toContain('Precise Strike');
    });

    it('ogni privilegio di classe linkato senza etichetta nei testi italiani ha un nome italiano', () => {
        const links = [featsIt, actionsIt, equipmentIt, spellsIt]
            .flatMap(file => Object.values((file as { descriptions?: Record<string, string> }).descriptions ?? {}))
            .flatMap(text => [...text.matchAll(/@UUID\[Compendium\.pf2e\.classfeatures\.Item\.([^\]]+)\](?!\{)/g)].map(m => m[1]));
        expect(links.length).toBeGreaterThan(40);
        expect([...new Set(links)].filter(name => !getClassFeatureNameIt(name))).toEqual([]);
    });

    it.each(['qeLpqH2cMSmIrILV', 'qgNc5XwjsaWET0Op'])('il talento %s chiama il danno «colpo preciso» e le azioni in italiano', (id) => {
        const text = shown(id);
        expect(text).toMatch(/del tuo colpo preciso/);
        expect(text).not.toMatch(/colpo di precisione|Confident Finisher|Precise Strike/);
    });

    it.each(['3kH0fGOIoYvPNQsq', '5HDBvVbfoaXljbch', '5lGNRo5QarJHrkaA'])('il talento %s chiama panache il panache', (id) => {
        const text = shown(id);
        expect(text).toMatch(/panache/i);
        expect(text).not.toMatch(/\bbrio\b/i);
    });

    it.each([
        ['feat', 'Plant Banner', 'Pianta Stendardo'],
        ['feat', 'Exacting Strike', 'Colpo Incisivo'],
        ['action', 'Reposition', 'Riposizionare'],
    ] as const)('nome italiano: %s %s = %s', (category, name, italian) => {
        expect(getContentNameIt(category, name)).toBe(italian);
    });

    // «Colpo Preciso» resta il nome del solo Precise Strike
    it('nessun altro talento si chiama «Colpo Preciso»', () => {
        expect(Object.entries((featsIt as { names: Record<string, string> }).names).filter(([, it]) => it === 'Colpo Preciso')).toEqual([]);
    });

    it.each([
        ['recupera @Damage[10d6[healing]] Punti Ferita', 'recupera 10d6 Punti Ferita'],
        ['Ripristini @Damage[80[healing]|traits:healing] Punti Ferita a ogni alleato', 'Ripristini 80 Punti Ferita a ogni alleato'],
        ['recupera @Damage[2d8[healing]] PF e ottiene', 'recupera 2d8 PF e ottiene'],
        ['riceve @Damage[5d4[healing]] punti di guarigione', 'riceve 5d4 punti di guarigione'],
        ['riceve @Damage[1d4[healing]] guarigione e ottiene', 'riceve 1d4 di guarigione e ottiene'],
        // Revisione #606: la parola c'è già prima, nella stessa frase → solo i dadi
        ['La guarigione aumenta a @Damage[7d8[healing]] se sei di 15° livello', 'La guarigione aumenta a 7d8 se sei di 15° livello'],
        ['La quantità di Punti Ferita recuperati aumenta a @Damage[5d8[healing]] se sei almeno di 15° livello, @Damage[6d8[healing]] se sei almeno di 17° livello e @Damage[7d8[healing]] se sei almeno di 19° livello.',
            'La quantità di Punti Ferita recuperati aumenta a 5d8 se sei almeno di 15° livello, 6d8 se sei almeno di 17° livello e 7d8 se sei almeno di 19° livello.'],
        ['la quantità curata aumenta a @Damage[3d8[healing]].', 'la quantità curata aumenta a 3d8.'],
        // «recuperi X» senza dire che cosa: si aggiungono i Punti Ferita
        ['Scegli uno dei seguenti effetti: recuperi @Damage[2d8[healing]]; riduci la condizione', 'Scegli uno dei seguenti effetti: recuperi 2d8 Punti Ferita; riduci la condizione'],
        // La frase di prima non conta
        ['Recuperi Punti Ferita. Il dado è @Damage[1d6[healing]].', 'Recuperi Punti Ferita. Il dado è 1d6 di guarigione.'],
    ])('guarigione: %s', (source, expected) => {
        expect(stripHtml(source, true)).toBe(expected);
        expect(blocksToPlainText(parseDescriptionBlocks(`<p>${source}</p>`, 'it'))).toBe(expected);
    });

    // Revisione #606: gli oggetti veri dove i Punti Ferita stanno prima dell'annotazione, o mancano
    it.each([
        ['3twiNkpDG862fnnY', equipmentIt, ['aumenta a 7d8+28 se sei', '8d8+32 se sei', '9d8+36 se sei']],
        ['XshcAhe0ZbhpqIq0', equipmentIt, ['aumenta a 5d8+20 se sei', '6d8+24 se sei', '7d8+28 se sei']],
        ['bcZB7xmlQy8UWqe1', equipmentCombatIt, ['recuperi 2d8 Punti Ferita;']],
    ] as const)('oggetto vero %s', (id, file, expected) => {
        const source = (file as { descriptions: Record<string, string> }).descriptions[id];
        for (const text of [stripHtml(source, true), blocksToPlainText(parseDescriptionBlocks(source, 'it'))]) {
            const plain = text.replace(/[()]/g, '');
            for (const words of expected) expect(plain).toContain(words);
            expect(text).not.toMatch(/\d\)? di guarigione/);
        }
    });

    // Revisione #606: «la caratteristica Attacco Furtivo» è un privilegio di classe
    it('nessuna «caratteristica» davanti al nome di un privilegio di classe', () => {
        const names = [...new Set(Object.values(classFeatureNamesIt))].map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        const pattern = new RegExp(`[Cc]aratteristic(?:a|he) (?:@UUID\\[Compendium\\.pf2e\\.classfeatures|(?:${names.join('|')})(?!\\p{L}))`, 'u');
        expect(italianTextFiles.filter(file => pattern.test(readFileSync(file, 'utf8')))).toEqual([]);
    });

    // I casi veri hanno anche formule (`max(…)`, `@actor.level`): nessuna deve lasciare il tipo davanti ai Punti Ferita
    it('guarigione: nessun testo vero scrive «guarigione» davanti ai Punti Ferita', () => {
        const texts = [...getFeats(), ...getActions(), ...getSpells(), ...getGear()];
        expect(texts.length).toBeGreaterThan(5000);
        expect(texts.filter(x => /(?:\d|\))\s+(?:di )?guarigione\s+(?:Punt[io] Ferita|PF(?!\p{L}))/u.test(x.descriptionIt ?? '')).map(x => x.name)).toEqual([]);
        // «X di guarigione» resta solo dopo «riceve» (colpo di vita): altrove la frase dice già che cosa si recupera
        const kept = texts.flatMap(x => [...(x.descriptionIt ?? '').matchAll(/.{0,40}\d\)? di guarigione/g)].map(m => m[0]));
        expect(kept.filter(words => !/riceve (?:invece )?\(?[\dd+]+\)? di guarigione$/.test(words))).toEqual([]);
    });

    it.each([
        ['Rivitalizzazione Sanguigna', 'recupera 10d6 Punti Ferita'],
        ['Carica della Valchiria', 'Ripristini 80 Punti Ferita'],
        ['Coordinare le Manovre', 'tentare di Riposizionare quel bersaglio come reazione'],
        ['Addestramento Navale', 'Velocità di nuoto di 6 m'],
    ])('azione vera %s: «%s»', (nameIt, expected) => {
        expect(getActions().find(x => x.nameIt === nameIt)?.descriptionIt).toContain(expected);
    });

    // Scansione dei testi italiani: le forme corrette il 2026-12-08 non tornano
    it.each([
        ['Stendardo Vegetale', /stendardo vegetale/i],
        ['Velocità di nuotare', /velocità (?:di|per) nuotare/i],
        ['caratteristica di classe', /caratteristic(?:a|he) di classe/i],
        // maiuscola = nome dell'azione, che è transitiva; il riflessivo vero («ordina agli alleati di riposizionarsi») resta
        ['Riposizionarsi (azione)', /Riposizionarsi/],
    ])('nessun «%s» nei testi italiani', (_label, pattern) => {
        expect(italianTextFiles.length).toBeGreaterThan(100);
        expect(italianTextFiles.filter(file => pattern.test(readFileSync(file, 'utf8')))).toEqual([]);
    });
});
