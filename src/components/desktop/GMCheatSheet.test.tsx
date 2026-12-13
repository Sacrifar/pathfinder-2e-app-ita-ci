import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';

let currentLanguage: 'en' | 'it' = 'it';
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => {
        const dict = (currentLanguage === 'it' ? itDict : en) as Record<string, string>;
        return { t: (key: string) => dict[key] ?? key, language: currentLanguage };
    },
}));
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rolls: [], rollDiceWithResults: vi.fn(), addRoll: vi.fn() }) }));

import { CHEAT_CONDITIONS, CHEAT_SECTIONS } from '../../data/gmCheatSheet';
import { COMBAT_ACTION_CARDS, COMBAT_RULE_BLOCKS } from '../../data/gmCheatCombat';
import { MONSTER_RECHARGE_LINES, monsterAbilityNameKey } from '../../data/gmCheatMonsters';
import { GLOSSARY_ENTRIES } from '../../data/monsterAbilityGlossary';
import { getDataset } from '../browse/browseData';

// Import statico dopo i mock (che vitest solleva in cima): con isolate:false src/testSetup.ts rivaluta componenti e hook prima di
// ogni file con vi.mock, quindi i mock arrivano anche se un file precedente ha gia' caricato il componente (niente vi.resetModules,
// che ricaricava l'intero dataset: B558).
import { GMCheatSheetContent } from './GMCheatSheet';

const html = (query = '') =>
    renderToStaticMarkup(<MemoryRouter><GMCheatSheetContent query={query} onQueryChange={() => {}} /></MemoryRouter>);

describe('GMCheatSheetContent', () => {
    beforeEach(() => { currentLanguage = 'it'; });

    it('mostra tutte le sezioni nell\'indice e nel corpo', () => {
        const out = html();
        for (const s of CHEAT_SECTIONS) {
            expect(out).toContain(`id="gm-cheat-h-${s.id}"`);
            expect(out).toContain(itDict[s.titleKey]);
        }
        expect(out).toContain('gm-cheat-index');
    });

    it('italiano: nella tabella della caduta le distanze sono in metri, mai in piedi', () => {
        const out = html();
        expect(out).toContain('3 m');
        expect(out).toContain('450 m');
        expect(out).not.toMatch(/\d\s?ft\b/);
    });

    it('inglese: la tabella della caduta resta in piedi', () => {
        currentLanguage = 'en';
        expect(html()).toContain('1500 ft');
    });

    it('le tabelle sono in un riquadro con scorrimento proprio e con intestazioni di colonna', () => {
        const out = html();
        expect(out).toContain('class="gm-cheat-table-wrap"');
        expect(out).toContain('<th scope="col">');
    });

    it('una ricerca senza risultati lo dice a parole e non mostra sezioni', () => {
        const out = html('zzzz');
        expect(out).toContain('Nessuna voce corrisponde a «zzzz».');
        expect(out).not.toContain('class="gm-cheat-section"');
    });

    it('la ricerca restringe le sezioni mostrate', () => {
        const out = html('caduta');
        expect(out).toContain('id="gm-cheat-h-falling"');
        expect(out).not.toContain('id="gm-cheat-h-income"');
    });

    it('la sezione Prova semplice contiene il tiro cliccabile', () => {
        const out = html('prova semplice');
        expect(out).toContain('gm-cheat-roll');
        expect(out).toContain('Tira la prova semplice');
    });
});

describe('GMCheatSheetContent: gruppi, schede e condizioni (L17-2)', () => {
    beforeEach(() => { currentLanguage = 'it'; });

    it('l\'indice è raggruppato: In combattimento, Mostri, Numeri e viaggio, in quest\'ordine', () => {
        const out = html();
        const a = out.indexOf('In combattimento');
        const b = out.indexOf('>Mostri<');
        const c = out.indexOf('Numeri e viaggio');
        expect(a).toBeGreaterThan(-1);
        expect(b).toBeGreaterThan(a);
        expect(c).toBeGreaterThan(b);
        expect(out).toContain('gm-cheat-index-group-title');
    });

    it('ogni scheda d\'azione è un <details> chiuso con nome e costo, e ha il suo «Testo completo»', () => {
        const out = html();
        // Schede d'azione di combattimento + schede delle abilità dei mostri (L17-11), tutte chiuse
        expect(out.match(/<details class="gm-cheat-card"/g)).toHaveLength(COMBAT_ACTION_CARDS.length + GLOSSARY_ENTRIES.length);
        expect(out).not.toContain('<details class="gm-cheat-card" open');
        expect(out).toContain('aria-label="Testo completo: Afferrare"');
        expect(out).toContain('Successo critico');
        expect(out).toContain('Tratto attacco');
    });

    it('le sezioni di regole di combattimento mostrano le loro righe', () => {
        const out = html();
        for (const b of COMBAT_RULE_BLOCKS) {
            expect(out).toContain(`id="gm-cheat-h-combat-${b.id}"`);
            for (const k of b.lineKeys) expect(out).toContain(itDict[k].replace(/'/g, '&#x27;'));
        }
    });

    it('condizioni frequenti: una pillola con il nome per ogni voce e la riga d\'effetto', () => {
        const out = html();
        expect(out.match(/class="gm-cheat-cond-pill"/g)).toHaveLength(CHEAT_CONDITIONS.length);
        expect(out).toContain('aria-label="Testo completo: Spaventato"');
        expect(out).toContain('Penalità di stato pari al valore');
    });

    it('«grapple» e «afferrare» mostrano le manovre e nascondono le tabelle estranee', () => {
        for (const q of ['grapple', 'afferrare']) {
            const out = html(q);
            expect(out, q).toContain('id="gm-cheat-h-actions-maneuvers"');
            expect(out, q).not.toContain('id="gm-cheat-h-income"');
        }
        // senza sezioni dei mostri/numeri il loro titolo di gruppo non resta nell'indice
        expect(html('grapple')).not.toContain('Numeri e viaggio');
    });

    it('ogni scheda e ogni condizione ha la voce corrispondente nel browser dei contenuti (testo completo)', () => {
        const actions = new Map(getDataset('actions').items.map((i) => [i.id, i.name]));
        for (const c of COMBAT_ACTION_CARDS) expect(actions.get(c.id), c.slug).toBe(c.nameEn);
        const conditions = new Map(getDataset('conditions').items.map((i) => [i.id, i.name]));
        for (const c of CHEAT_CONDITIONS) expect(conditions.get(c.id)?.toLowerCase(), c.slug).toBe(c.nameEn.toLowerCase());
    });

    it('gruppo Mostri (L17-11): abilità e ricariche vengono prima della tabella XP, ogni voce del glossario ha la sua scheda chiusa', () => {
        const out = html();
        const abilities = out.indexOf('id="gm-cheat-h-monster-abilities"');
        const recharge = out.indexOf('id="gm-cheat-h-monster-recharge"');
        const xp = out.indexOf('id="gm-cheat-h-xp"');
        expect(abilities).toBeGreaterThan(-1);
        expect(recharge).toBeGreaterThan(abilities);
        expect(xp).toBeGreaterThan(recharge);
        const body = out.slice(abilities, recharge);
        expect(body.match(/<details class="gm-cheat-card"/g)).toHaveLength(GLOSSARY_ENTRIES.length);
        expect(body).not.toContain('<details class="gm-cheat-card" open');
        for (const entry of GLOSSARY_ENTRIES) {
            // Italiano: «Nome (English)» salvo i nomi uguali (Aura); l'apostrofo è codificato nell'HTML
            const itName = itDict[monsterAbilityNameKey(entry.slug)];
            expect(body, entry.slug).toContain((itName === entry.name ? entry.name : `${itName} (${entry.name})`).replace(/'/g, '&#x27;'));
        }
    });

    it('le schede dei mostri usano il testo del glossario e, per i Colpi, prova, costo e penalità per attacchi multipli', () => {
        const out = html('afferrare');
        expect(out).toContain('id="gm-cheat-h-monster-abilities"');
        expect(out).toContain(itDict['gm.glossary.grab'].replace(/'/g, '&#x27;'));
        expect(out).toContain('Atletica contro la CD su Tempra del bersaglio');
        expect(out).toContain('Azione gratuita (subito dopo il Colpo)');
        expect(out).toContain('Non subisce né aumenta la penalità per attacchi multipli.');
        expect(out).toContain('Effetto sul Colpo');
    });

    it('«stritolare», «constrict» e «swallow» mostrano la sezione delle abilità; «ricarica» e «breath weapon» quella delle ricariche', () => {
        for (const q of ['stritolare', 'constrict', 'swallow']) expect(html(q), q).toContain('id="gm-cheat-h-monster-abilities"');
        for (const q of ['ricarica', 'breath weapon']) {
            const out = html(q);
            expect(out, q).toContain('id="gm-cheat-h-monster-recharge"');
            for (const k of MONSTER_RECHARGE_LINES) expect(out, `${q} ${k}`).toContain(itDict[k].replace(/'/g, '&#x27;').replace(/"/g, '&quot;'));
        }
    });

    it('inglese: le schede dei mostri mostrano il solo nome inglese', () => {
        currentLanguage = 'en';
        const out = html('constrict');
        expect(out).toContain('id="gm-cheat-h-monster-abilities"');
        expect(out).toContain('Monster abilities');
        expect(out).not.toContain('Stritolare');
    });

    it('Controbilanciare: nel gruppo combattimento con le righe di regola e il calcolatore, trovata da counterspell, dispel e controincantesimo', () => {
        const out = html();
        expect(out).toContain('id="gm-cheat-h-counteract"');
        for (const k of ['critSuccess', 'success', 'failure', 'critFailure', 'counterspell', 'dispel']) {
            expect(out, k).toContain(itDict[`gmCheat.counteract.${k}`].replace(/'/g, '&#x27;'));
        }
        expect(out).toContain('class="gm-cheat-flat gm-cheat-counteract"');
        expect(out).toContain(itDict['gmCheat.counteract.calc.missing']);
        for (const q of ['counterspell', 'dispel', 'controincantesimo', 'dissolvere', 'counteract', 'controbilanciare', 'controbilanciamento']) {
            expect(html(q), q).toContain('id="gm-cheat-h-counteract"');
        }
    });

    it('Controbilanciare: il calcolatore parte dai valori di esempio e dice cosa manca', () => {
        const out = html('counterspell');
        expect(out).toContain('Il tuo rango di controbilanciamento: 3');
        expect(out).toContain('Rango di controbilanciamento del bersaglio: 3');
        // I due campi del grado hanno etichette diverse (il tuo / il bersaglio)
        expect(out).toContain('Rango dell&#x27;incantesimo bersaglio (0-10)');
        expect(out).toContain('Rango dell&#x27;incantesimo (0-10)');
        expect(out).not.toMatch(/\d\s?ft\b/);
    });

    it('inglese: nomi e gruppi in inglese', () => {
        currentLanguage = 'en';
        const out = html();
        expect(out).toContain('In combat');
        expect(out).toContain('Common conditions');
        expect(out).toContain('aria-label="Full text: Grapple"');
    });
});
