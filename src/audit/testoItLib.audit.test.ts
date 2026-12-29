// @vitest-environment happy-dom
/**
 * Lo scanner dell'audit testo-it sulle stringhe dei bug storici (docs/BUG-REGISTRO.md, classe «traduzione») e su testi italiani corretti:
 * il cricchetto di testoIt.audit.test.ts vale solo se queste regole continuano a vedere ciò che i giocatori hanno già visto.
 */
import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';
import type { Lessico, Regola } from './testoItLib';

// Stesso preambolo di testoIt.audit.test.ts: con isolate:false un altro audit dello stesso worker può aver riempito le cache dei loader
// PRIMA delle traduzioni, e allora il lessico perderebbe i nomi italiani. Registro dei moduli pulito, dati e traduzioni, poi gli import.
vi.resetModules();
await import('../gameDataTestSetup');
const { loadContentTranslations } = await import('../data/i18n');
await loadContentTranslations();
const { MAIUSCOLE_SUI_TRATTI, SELETTORI_CON_MAIUSCOLE, chiaveDifetto, conMaiuscoleCss, costruisciLessico, eEtichetta, eTrattoGrezzo, extractUnits, idCaso, paroleSconosciute, scanSchermoEn, scanText, scanTextEn } = await import('./testoItLib');
const { gravitaDecisa, gravitaProposta } = await import('./testoItKnownWriter');

let lessico: Lessico;
beforeAll(() => {
    lessico = costruisciLessico();
}, 120_000);

const regole = (testo: string): Regola[] => scanText(testo, lessico).map(r => r.regola).sort();

describe('il lessico', () => {
    // Senza le traduzioni (cache dei loader riempite prima) i nomi con una resa italiana scendono di migliaia e lo scanner tace
    it('contiene i nomi dei dati con una resa italiana', () => {
        // con le traduzioni sono circa 16.800, senza circa 4.300
        expect(lessico.nomiInglesi.size).toBeGreaterThan(15_000);
    });
});

describe('l\'attesa dell\'harness', () => {
    // testoItHarness.ts riconosce i caricamenti dell'archivio creature da questi due testi: con una chiave rinominata l'attesa si spegnerebbe in silenzio
    it('legge due chiavi che il dizionario italiano ha ancora', () => {
        expect(itDict['gm.archive.loading']).toBeTruthy();
        expect(itDict['gm.archive.statblockLoading']).toBeTruthy();
        // nel giro in inglese l'attesa riconosce gli stessi due testi in en.ts
        expect(enDict['gm.archive.loading']).toBeTruthy();
        expect(enDict['gm.archive.statblockLoading']).toBeTruthy();
    });
});

describe('lo scanner vede i bug storici', () => {
    it.each<[bug: string, testo: string, regola: Regola]>([
        ['B733', 'Prezzo: 0.2 mo', 'decimale'],
        ['B662', '0 / 5 tactics', 'inglese'],
        ['B526', 'Resistenza Air, electricity', 'inglese'],
        ['B453', 'Deadly-2d8', 'inglese'],
        ['B453', 'Range 30 m', 'inglese'],
        ['B439', '(solo se: Courageous Anthem)', 'inglese'],
        ['B445', 'Hybrid', 'inglese'],
        ['B444', '1d4 fire', 'inglese'],
        ['B532', 'Speed fly: 30 ft', 'piedi'],
        ['B603', 'Area 1 piede cubo', 'piedi'],
        ['B718', 'Spellshape', 'inglese'],
        ['B628', 'serve Additional Ikon', 'inglese'],
        ['B721', 'Deed iniziale della tua Via', 'inglese'],
        ['B525', 'Fly on Shadowed Wings attivo', 'inglese'],
        ['B708', 'Warfare Lore', 'inglese'],
        ['revisione della PR 312', 'fuoco o sonoroda un incantesimo', 'doppia'],
    ])('%s «%s» → %s', (_bug, testo, regola) => {
        expect(regole(testo)).toContain(regola);
    });

    it('segnaposto, chiavi e slug grezzi', () => {
        expect(regole('esotericPolymath.inRepertoire')).toContain('grezzo');
        expect(regole('PF2E.SpecificRule.Whatever')).toContain('grezzo');
        expect(regole('Livello {level}')).toContain('grezzo');
        expect(regole('PF undefined su 20')).toContain('grezzo');
        expect(regole('Danno NaN')).toContain('grezzo');
        expect(regole('Rimuovi ( )')).toContain('grezzo');
        expect(regole('self:effect:panache')).toContain('slug');
        expect(regole('entrench-ranged')).toContain('slug');
        expect(regole('shieldHardness')).toContain('slug');
    });

    it('decisioni sulle voci dubbie: «Focus» è un difetto, «XP» è basso, le glosse volute non contano, le altre parentesi sì', () => {
        expect(regole('Punti Focus 1/1')).toContain('inglese');
        expect(regole('Amplificare il focus')).toContain('inglese');
        expect(regole('Punti Focalizzazione, incantesimo di focalizzazione')).toEqual([]);
        const xp = scanText('Banale (40 XP)', lessico);
        expect(xp.map(r => r.regola)).toEqual(['inglese']);
        expect(gravitaDecisa({ testo: 'Banale (40 XP)', dettaglio: xp[0].dettaglio })).toBe('bassa');
        expect(regole('Astuzia Superiore (Outwit)')).toEqual([]);
        expect(regole('Avanzi (Stride) e poi sei Accelerato (Quickened)')).toEqual([]);
        // la fonte di un bonus tra parentesi non è la glossa di un nome italiano
        expect(regole('Il successo diventa successo critico contro la paura (Bravery)')).toContain('inglese');
    });

    it('il bonus è «di status» (lotto 3b): «bonus di stato» e «bonus status» sono vietati dal glossario; «pet» è inglese (revisione della PR 340)', () => {
        for (const giusto of ['Un bonus di status a un set di attrezzi', 'Penalità di status pari al valore', 'Il bonus è di status.', 'Status', '+1 Status – CA', '+1 CA (status)']) {
            expect(regole(giusto), giusto).toEqual([]);
        }
        for (const sbagliato of ['Un bonus di stato a un set di attrezzi', 'Penalità di stato pari al valore', '+1 bonus status alla CA', 'Status (stato)', 'Status: attivo']) {
            expect(regole(sbagliato), sbagliato).toContain('glossario');
        }
        // chiavi, identificatori e segnaposto non sono la parola
        for (const codice of ['summon.status.ended', 'gm-treasure-status', 'self:status', 'Esito: {status}']) {
            expect(regole(codice)).not.toContain('glossario');
        }
        expect(regole('Definizione del pet non trovata')).toContain('inglese');
        expect(regole('Pet')).toContain('inglese');
    });

    it('«runa Rinforzo», «Runa di Rinforzo» e il grado senza parentesi: il nome è «Runa Rinforzante (…)»', () => {
        expect(regole('Nelle tue mani, uno scudo ottiene la runa Rinforzo minore.')).toContain('glossario');
        expect(regole('Runa rinforzo')).toContain('glossario');
        // il grado senza parentesi, come si legge a schermo nella descrizione di Scudo Benedetto
        expect(regole('Nelle tue mani, uno scudo ottiene la runa di Rinforzo minore.')).toContain('glossario');
        expect(regole('Runa di Rinforzo (Minore)')).toContain('glossario');
        expect(regole('Runa Rinforzante (Minore)')).not.toContain('glossario');
    });

    it('il testo originale inglese di un effetto non è un termine del glossario italiano, e vale solo lì', async () => {
        const { CASI } = await import('./testoIt.eccezioni');
        const { casoCopre } = await import('./testoItLib');
        const radice = document.createElement('div');
        radice.innerHTML = '<details class="effect-library-description"><summary>Testo originale (inglese)</summary><p lang="en">+1 status bonus</p></details><p>status</p>';
        const [originale, altrove] = [...radice.querySelectorAll('p')];
        const regoleVolute = (element: Element, componente: string) => CASI
            .filter(c => casoCopre(c, element.textContent ?? '', componente, element, lessico)).flatMap(c => c.regole);
        // glossario e lingua, nient'altro; e solo il paragrafo `lang="en"` di quel riquadro, in quel componente
        expect(regoleVolute(originale, 'EffectLibraryPicker')).toEqual(['glossario', 'inglese']);
        expect(regoleVolute(altrove, 'EffectLibraryPicker')).toEqual([]);
        expect(regoleVolute(originale, 'DetailModal')).toEqual([]);
        originale.removeAttribute('lang');
        expect(regoleVolute(originale, 'EffectLibraryPicker')).toEqual([]);
        const fuori = document.createElement('p');
        fuori.setAttribute('lang', 'en');
        expect(regoleVolute(fuori, 'EffectLibraryPicker')).toEqual([]);
    });

    it('una parola che si scrive uguale in italiano è un difetto solo quando è tutta l\'etichetta', () => {
        expect(regole('arcane')).toContain('inglese');
        expect(regole('scuole arcane')).toEqual([]);
    });

    it('parole doppie, termini vietati', () => {
        expect(regole('danni persistenti da acido da acido')).toContain('doppia');
        expect(regole('Il il bersaglio')).toContain('doppia');
        expect(regole('Il Negromante evoca')).toContain('glossario');
    });

    it('un testo rimasto per intero in inglese è un solo difetto', () => {
        expect(regole('You and your allies gain a +1 status bonus to attack rolls with the aura, within 30 feet of you.')).toEqual(['inglese']);
    });

    it.each([
        'Colpo +12, 1d8+4 taglienti',
        'Velocità 7,5 m, Volo 9 m',
        'Totale: 1.500 mo',
        'Prezzo: 0,2 mo',
        'Livello 3: 2 scelte da fare',
        'Un tiro per colpire contro la CA del bersaglio.',
        'Man mano che sali di livello',
        'Il morso velenoso è per forzare la porta.',
        'FOR +4, DES +2, COS +1, CD 21, PF 58/58',
        'Dedizione del Taumaturgo',
        'Le specializzazioni arcane più prestigiose',
        'Un bonus di status a un set di attrezzi',
        'Sconvolgere lo status quo',
        'Discriminare in base allo status sociale',
        'Usato per segnalare ricchezza e status.',
        'Prove di Sapienza (Lore)',
        'Pannello Game Master',
        'Contromisure Divine',
        'Medicine Meravigliose',
        'Capelli corti color rame',
        'Le creature nell\'area cadono prone',
        'Penalità 0 • Velocità -1,5 m • For +4',
        'For',
        'Torna alla home',
        '+ Aggiungi equip.',
        'Divinità · Divinità Principali · Pathfinder Lost Omens Divine Mysteries',
    ])('testo corretto, nessun rilievo: «%s»', testo => {
        expect(scanText(testo, lessico)).toEqual([]);
    });

    it('la chiave non cambia con i numeri', () => {
        expect(chiaveDifetto('decimale', 'Totale: 15.00 mo')).toBe(chiaveDifetto('decimale', 'Totale:  3.50 mo'));
    });

    it('un caso in più con la forma di una riga nota si conta: stessa chiave, caso diverso', () => {
        const [uno, due] = ['Totale: 15.00 mo', 'Totale: 99.00 mo'];
        expect(chiaveDifetto('decimale', due)).toBe(chiaveDifetto('decimale', uno));
        expect(idCaso('CurrencyEditor', undefined, due)).not.toBe(idCaso('CurrencyEditor', undefined, uno));
        // lo stesso testo in un altro punto è un altro caso; lo stesso punto riletto no, anche se cambia solo l'ora
        expect(idCaso('GearPanel', undefined, uno)).not.toBe(idCaso('CurrencyEditor', undefined, uno));
        expect(idCaso('CurrencyEditor', 'title', uno)).not.toBe(idCaso('CurrencyEditor', undefined, uno));
        expect(idCaso('SessionPanel', undefined, 'Roll at 12:03')).toBe(idCaso('SessionPanel', undefined, 'Roll at 12:04'));
        // due testi che coincidono nella parte tenuta dalla chiave restano due casi
        const lungo = 'You and your allies gain a +1 status bonus to attack rolls while within the emanation, once per round until the end of ';
        expect(chiaveDifetto('inglese', `${lungo}your turn`)).toBe(chiaveDifetto('inglese', `${lungo}the next one`));
        expect(idCaso('DetailModal', undefined, `${lungo}your turn`)).not.toBe(idCaso('DetailModal', undefined, `${lungo}the next one`));
    });

    it('gravità proposta', () => {
        expect(gravitaProposta({ regola: 'grezzo' })).toBe('alta');
        expect(gravitaProposta({ regola: 'grezzo', attributo: 'title' })).toBe('bassa');
        expect(gravitaProposta({ regola: 'inglese' })).toBe('media');
        expect(gravitaProposta({ regola: 'decimale' })).toBe('bassa');
    });
});

describe('la parola sconosciuta sulle etichette brevi (A23)', () => {
    it('«Chair», che non sta né in it.ts né in en.ts: le altre regole non la vedono, questa sì', () => {
        expect(regole('Chair')).toEqual([]);
        expect(paroleSconosciute('Chair', lessico)).toEqual(['Chair']);
        expect(paroleSconosciute('Deedi Accessibili', lessico)).toEqual(['Deedi']);
    });

    it('il dizionario di base conosce l\'italiano, i nomi delle lingue e delle creature evocabili, e le eccezioni motivate', () => {
        for (const testo of ['Sedia', 'Forma ibrida', 'Akitoniano', 'Ape Operaia Gigante', 'Scuola di Ars Grammatica', 'Torna alla home', 'PF +2']) {
            expect(paroleSconosciute(testo, lessico), testo).toEqual([]);
        }
    });

    it('vale per le righe del pannello situazionale, i pulsanti e le schede, non per il resto; solo per etichette brevi', () => {
        const radice = document.createElement('div');
        radice.innerHTML = '<span id="a">Chair</span><button><span id="b">Chair</span></button><div role="tab" id="c">Chair</div><h3 id="d">Chair</h3>';
        const el = (id: string) => radice.querySelector(`#${id}`)!;
        expect(eEtichetta('Chair', el('a'), undefined, 'SituationalEffectsPanel')).toBe(true);
        expect(eEtichetta('Chair', el('a'), undefined, 'GearPanel')).toBe(false);
        expect(eEtichetta('Chair', el('b'), undefined, 'GearPanel')).toBe(true);
        expect(eEtichetta('Chair', el('c'), undefined, 'GearPanel')).toBe(true);
        expect(eEtichetta('Chair', el('d'), undefined, 'GearPanel')).toBe(false);
        expect(eEtichetta('Chair', el('b'), 'value', 'GearPanel')).toBe(false);
        expect(eEtichetta('una frase lunga che non è una etichetta', el('b'), undefined, 'GearPanel')).toBe(false);
    });
});

describe('il giro in inglese: grezzo, slug e «persistent, <tipo>» (C1, C2)', () => {
    const inglesi = (testo: string) => scanTextEn(testo).map(r => r.regola).sort();

    it('la virgola del danno persistente, nei due ordini', () => {
        expect(inglesi('2d6 persistent, fire damage')).toEqual(['persistente-virgola']);
        expect(inglesi('takes 1d4 bleed, persistent damage')).toEqual(['persistente-virgola']);
        expect(inglesi('2d6 persistent fire damage')).toEqual([]);
        expect(inglesi('The damage is persistent, and it stacks')).toEqual([]);
    });

    it('valori grezzi e slug; le parole inglesi col trattino sono parole', () => {
        expect(inglesi('Level {level}')).toEqual(['grezzo']);
        expect(inglesi('HP undefined')).toEqual(['grezzo']);
        expect(inglesi('entrench-ranged')).toEqual(['slug']);
        expect(inglesi('self:effect:panache')).toEqual(['slug']);
        for (const frase of ['You are off-guard against it', 'Two-Handed +1d4', 'Off-Guard']) expect(inglesi(frase), frase).toEqual([]);
    });

    it('un tratto scritto come nei dati in un elenco di tratti', () => {
        const radice = document.createElement('div');
        radice.innerHTML = '<span class="trait trait-common" id="a">concentrate</span><span class="trait" id="b">Concentrate</span><span id="c">concentrate</span>';
        const el = (id: string) => radice.querySelector(`#${id}`)!;
        expect(eTrattoGrezzo('concentrate', el('a'))).toBe(true);
        expect(eTrattoGrezzo('deadly-d10', el('a'))).toBe(true);
        expect(eTrattoGrezzo('Concentrate', el('b'))).toBe(false);
        expect(eTrattoGrezzo('concentrate', el('c'))).toBe(false);
    });

    // happy-dom non carica i CSS: dove il CSS mette le maiuscole, a schermo lo slug di una parola si legge come l'etichetta
    it('dentro un elemento con le maiuscole del CSS restano difetti le cifre e gli slug che non si leggono come l\'etichetta', () => {
        const radice = document.createElement('div');
        radice.innerHTML = '<span class="badge trait" id="a">flourish</span><div class="badge trait"><span id="b">flourish</span></div><span class="trait-tag" id="c">flourish</span>';
        const el = (id: string) => radice.querySelector(`#${id}`)!;
        expect(eTrattoGrezzo('flourish', el('a'))).toBe(false);
        expect(eTrattoGrezzo('flourish', el('b'))).toBe(false); // la proprietà si eredita
        expect(eTrattoGrezzo('flourish', el('c'))).toBe(true); // qui il CSS non mette niente: si legge in minuscolo
        for (const slug of ['versatile-p', 'deadly-d8', 'additive1']) expect(eTrattoGrezzo(slug, el('a')), slug).toBe(true);
        expect(['flourish', 'versatile-p', 'deadly-d8', 'off-guard'].map(conMaiuscoleCss)).toEqual(['Flourish', 'Versatile-P', 'Deadly-D8', 'Off-Guard']);
        // «off-guard» col CSS si legge «Off-Guard», come l'etichetta dell'app: non è un difetto, nemmeno per la regola degli slug
        expect(scanTextEn('off-guard').map(r => r.regola)).toEqual(['slug']);
        expect(scanSchermoEn('off-guard', el('a'))).toEqual([]);
        expect(scanSchermoEn(' flourish ', el('b'))).toEqual([]);
        expect(scanSchermoEn('off-guard', el('c'))).toEqual([{ regola: 'tratto-slug', dettaglio: 'off-guard' }]);
        expect(scanSchermoEn('deadly-d8', el('a'))).toEqual([{ regola: 'tratto-slug', dettaglio: 'deadly-d8' }]);
        // fuori da un elenco di tratti restano le regole inglesi solite
        expect(scanSchermoEn('off-guard', document.createElement('span')).map(r => r.regola)).toEqual(['slug']);
    });

    // le classi che cambiano le maiuscole non hanno sempre «trait» nel nome: `badge trait` (capitalize di .badge) e la stampa
    it('anche `badge trait`, la riga dei tratti della stampa e il distintivo del GM hanno le maiuscole', () => {
        const radice = document.createElement('div');
        radice.innerHTML = '<span class="badge trait" id="a">human</span><span class="ps-act-traits" id="b">infusion</span><span class="gm-trait-badge" id="c">undead</span><span class="trait-badge trait-human" id="d">human</span>';
        const el = (id: string) => radice.querySelector(`#${id}`)!;
        expect(['a', 'b', 'c'].map(id => eTrattoGrezzo(el(id).textContent!, el(id)))).toEqual([false, false, false]);
        expect(eTrattoGrezzo('two-hand-d8', el('a'))).toBe(true);
        expect(eTrattoGrezzo('human', el('d'))).toBe(true); // `trait-badge` non è `badge trait`: lì il CSS non mette niente
    });

    // l'elenco è dichiarato a mano: se i fogli di stile o le classi dei componenti cambiano, deve cambiare con loro
    const regoleCss = (): Array<{ selettore: string; ultimo: string; trasforma: string }> => {
        const cartella = path.resolve(__dirname, '..', 'styles');
        return fs.readdirSync(cartella).filter(f => f.endsWith('.css')).flatMap(f =>
            [...fs.readFileSync(path.join(cartella, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ' ').matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(m => {
                const trasforma = /text-transform\s*:\s*([a-z]+)/i.exec(m[2])?.[1];
                return trasforma ? m[1].split(',').map(s => ({ selettore: s.trim(), ultimo: s.trim().split(/[\s>+~]+/).pop()!, trasforma })) : [];
            }));
    };
    const maiuscole = (trasforma: string) => trasforma === 'capitalize' || trasforma === 'uppercase';

    it('ogni voce dell\'elenco ha la sua regola nei fogli di stile, e le regole sui tratti sono tutte in elenco', () => {
        const regole = regoleCss();
        for (const voce of MAIUSCOLE_SUI_TRATTI) {
            expect(regole.some(r => r.selettore === voce.regola && r.trasforma === voce.trasforma), voce.elemento).toBe(true);
        }
        const suiTratti = [...new Set(regole.filter(r => /trait/i.test(r.ultimo) && maiuscole(r.trasforma)).map(r => r.ultimo))];
        expect(suiTratti.filter(ultimo => !SELETTORI_CON_MAIUSCOLE.includes(ultimo))).toEqual([]);
        // nessuna regola toglie le maiuscole a un elemento dell'elenco
        expect(regole.filter(r => SELETTORI_CON_MAIUSCOLE.includes(r.ultimo) && !maiuscole(r.trasforma))).toEqual([]);
    });

    it('nei componenti, una classe di tratto insieme a una classe che mette le maiuscole è in elenco', () => {
        // le classi che da sole (`.classe { … }`) cambiano le maiuscole
        const trasformanti = new Set(regoleCss().filter(r => /^\.[\w-]+$/.test(r.selettore) && maiuscole(r.trasforma)).map(r => r.selettore.slice(1)));
        const cammina = (cartella: string): string[] => fs.readdirSync(cartella, { withFileTypes: true }).flatMap(e => {
            const p = path.join(cartella, e.name);
            return e.isDirectory() ? cammina(p) : p.endsWith('.tsx') && !p.endsWith('.test.tsx') ? [p] : [];
        });
        const scoperte: string[] = [];
        let lette = 0;
        for (const file of ['components', 'pages'].flatMap(c => cammina(path.resolve(__dirname, '..', c)))) {
            for (const m of fs.readFileSync(file, 'utf8').matchAll(/className=(?:"([^"]*)"|\{`([^`]*)`\})/g)) {
                const classi = (m[1] ?? m[2]).replace(/\$\{[^}]*\}/g, ' ').split(/\s+/).filter(Boolean);
                if (!classi.some(c => /trait/i.test(c)) || !classi.some(c => trasformanti.has(c))) continue;
                lette++;
                if (!SELETTORI_CON_MAIUSCOLE.some(s => s.split('.').filter(Boolean).every(c => classi.includes(c)))) scoperte.push(`${path.basename(file)}: ${classi.join(' ')}`);
            }
        }
        expect(lette).toBeGreaterThan(5);
        expect(scoperte).toEqual([]);
    });
});

describe('estrazione dal DOM', () => {
    it('legge frasi con tag in linea, attributi e voci di menu; salta script e valori dei campi', () => {
        const radice = document.createElement('div');
        radice.innerHTML = '<p>Infligge <strong>danni</strong> da fuoco</p><button aria-label="Chiudi" title="Chiudi la finestra"></button>'
            + '<select><option>Fuoco</option></select><input value="scritto dall\'utente" placeholder="Cerca"><script>const x = 1;</script>'
            + '<div><span>Livello</span><span>3</span></div>';
        expect(extractUnits(radice).map(u => u.text)).toEqual(['Infligge danni da fuoco', 'Chiudi la finestra', 'Chiudi', 'Fuoco', 'Cerca', 'Livello', '3']);
    });
});
