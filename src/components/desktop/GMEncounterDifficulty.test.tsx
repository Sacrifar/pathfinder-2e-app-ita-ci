import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';

let dictionary: Record<string, string> = en;
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (key: string) => dictionary[key] ?? key, language: dictionary === en ? 'en' : 'it' }),
}));

// Import statico dopo il mock (che vitest solleva in cima): con isolate:false src/testSetup.ts rivaluta componenti e hook prima di
// ogni file con vi.mock, quindi il mock arriva anche se un file precedente ha gia' caricato il componente (niente vi.resetModules,
// che ricaricava l'intero dataset: B558).
import { GMEncounterDifficulty } from './GMEncounterDifficulty';

const levels: Record<string, number> = { orc: 3, dragon: 8 };
const render = (entries: { name: string; isMonster: boolean; monsterId?: string }[], memberLevels: (number | undefined)[]) =>
    renderToStaticMarkup(<GMEncounterDifficulty entries={entries} memberLevels={memberLevels} levelOf={id => levels[id]} />);

describe('GMEncounterDifficulty', () => {
    it('2 creature di livello 3 per 4 PG di livello 3: «Moderato (80 PE)» in italiano', () => {
        dictionary = itDict;
        const html = render(
            [{ name: 'Orco 1', isMonster: true, monsterId: 'orc' }, { name: 'Orco 2', isMonster: true, monsterId: 'orc' }],
            [3, 3, 3, 3],
        );
        expect(html).toContain('Moderato (80 PE)');
        expect(html).toContain('aria-current="step"');
        expect(html).toContain('aria-valuenow="80"');
    });
    it('una creatura di livello +5: avviso «troppo forte», non 0 XP muto', () => {
        dictionary = en;
        const html = render([{ name: 'Wyrm', isMonster: true, monsterId: 'dragon' }], [3, 3, 3, 3]);
        expect(html).toContain('Wyrm (level 8) is more than 4 levels above the party');
        // QA n256 FL14: con una creatura esclusa il conto è falso, niente «Banale»
        expect(html).toContain(en['gm.encounter.offScale']);
        expect(html).not.toContain('Trivial (0 XP)');
        expect(html).not.toContain('aria-current="step"');
    });
    it('misto: un orco contato e una creatura +5: «Fuori scala» anche in italiano', () => {
        dictionary = itDict;
        const html = render([{ name: 'Orco', isMonster: true, monsterId: 'orc' }, { name: 'Drago', isMonster: true, monsterId: 'dragon' }], [3, 3, 3, 3]);
        expect(html).toContain('Fuori scala: troppo forte');
        expect(html).not.toContain('Banale (40 PE)');
    });
    // QA ondata 3, FL-3: l'avviso diceva «Electric Eel 1» anche in italiano, mentre tracciato e scheda dicono «Anguilla Elettrica 1»
    it('l\'avviso «troppo debole» usa il nome mostrato, non quello salvato', () => {
        dictionary = itDict;
        levels.eel = 1;
        const entries = [{ name: 'Electric Eel 1', isMonster: true, monsterId: 'eel' }];
        const shownNames = renderToStaticMarkup(
            <GMEncounterDifficulty entries={entries} memberLevels={[8, 8, 8, 8]} levelOf={id => levels[id]} shownName={entry => (entry.name === 'Electric Eel 1' ? 'Anguilla Elettrica 1' : entry.name)} />,
        );
        expect(shownNames).toContain('Anguilla Elettrica 1 (livello 1) è più di 4 livelli sotto il gruppo');
        expect(shownNames).not.toContain('Electric Eel');
        // senza resa (inglese, mostro creato a mano) resta il nome salvato
        expect(render(entries, [8, 8, 8, 8])).toContain('Electric Eel 1 (livello 1) è più di 4 livelli sotto il gruppo');
        delete levels.eel;
    });
    it('senza livelli noti chiede il livello del gruppo', () => {
        dictionary = en;
        const html = render([{ name: 'Orc', isMonster: true, monsterId: 'orc' }], [undefined]);
        expect(html).toContain(en['gm.encounter.noLevel']);
        expect(html).not.toContain('role="meter"');
    });
    it('tabella senza creature del bestiario: nessuna barra', () => {
        dictionary = en;
        const html = render([{ name: 'Aria', isMonster: false }], [3, 3]);
        expect(html).toContain(en['gm.encounter.noCreatures']);
    });
    it('un livello non intero (backup importato) non rompe il pannello: avviso e voce non contata', () => {
        dictionary = en;
        levels.strange = 2.5;
        const html = render([{ name: 'Orc', isMonster: true, monsterId: 'orc' }, { name: 'Strano', isMonster: true, monsterId: 'strange' }], [3, 3, 3, 3]);
        expect(html).toContain('Strano: invalid level (2.5), it is not counted.');
        expect(html).toContain('Trivial (40 XP)');
        delete levels.strange;
    });
    it('con 1 PG la fascia «Basso» (budget 0) non compare e c\'e\' la nota', () => {
        dictionary = en;
        const html = render([{ name: 'Orc', isMonster: true, monsterId: 'orc' }], [3]);
        expect(html).not.toContain('>Low<');
        expect(html).toContain(en['gm.encounter.mergedTiers']);
    });
    it('con 4 PG compaiono tutte le fasce e nessuna nota', () => {
        dictionary = en;
        const html = render([{ name: 'Orc', isMonster: true, monsterId: 'orc' }], [3, 3, 3, 3]);
        expect(html).toContain('>Low<');
        expect(html).not.toContain(en['gm.encounter.mergedTiers']);
    });
    describe('pericoli salvati con la sessione', () => {
        const memory = new Map<string, string>();
        beforeEach(() => {
            memory.clear();
            vi.stubGlobal('localStorage', {
                getItem: (key: string) => memory.get(key) ?? null,
                setItem: (key: string, value: string) => { memory.set(key, value); },
                removeItem: (key: string) => { memory.delete(key); },
            });
        });
        afterEach(() => vi.unstubAllGlobals());
        const renderWithCode = (code: string | undefined) => renderToStaticMarkup(
            <GMEncounterDifficulty entries={[]} memberLevels={[3, 3, 3, 3]} levelOf={() => undefined} sessionCode={code} />,
        );
        it('un pericolo complesso +4 entra nel totale (150 XP → Grave) e compare nell\'elenco', () => {
            dictionary = en;
            memory.set('pf2e-gm-hazards:ABC', JSON.stringify([{ id: 'h1', level: 7, complex: true, name: 'Crusher' }]));
            const html = renderWithCode('ABC');
            expect(html).toContain('Severe (150 XP)');
            expect(html).toContain('Crusher');
            expect(html).toContain('150 XP');
        });
        it('un pericolo fuori fascia e\' segnalato e non conta', () => {
            dictionary = en;
            memory.set('pf2e-gm-hazards:ABC', JSON.stringify([{ id: 'h1', level: 9, complex: false }]));
            const html = renderWithCode('ABC');
            expect(html).toContain('Hazard (level 9) is more than 4 levels above the party');
        });
        it('i pericoli di un\'altra sessione non compaiono', () => {
            dictionary = en;
            memory.set('pf2e-gm-hazards:ABC', JSON.stringify([{ id: 'h1', level: 7, complex: true }]));
            expect(renderWithCode('ZZZ')).not.toContain('Severe');
        });
    });
    describe('FL-7: concordanza dei testi', () => {
        it('l\'avviso «fuori fascia» non ha genere (vale per creature e pericoli): niente «Non è contata»', () => {
            dictionary = itDict;
            const html = render([{ name: 'Wyrm', isMonster: true, monsterId: 'dragon' }, { name: 'Orco', isMonster: true, monsterId: 'orc' }], [3, 3, 3, 3]);
            expect(html).toContain('Wyrm (livello 8) è più di 4 livelli sopra il gruppo');
            expect(html).not.toContain('Non è contata');
            expect(html).not.toContain('per lei');
            expect(html).toContain('Non entra nel conteggio.');
        });
        it('«Budget per 1 personaggio» al singolare, «per 4 personaggi» al plurale (italiano e inglese)', () => {
            dictionary = itDict;
            const entries = [{ name: 'Orco', isMonster: true, monsterId: 'orc' }];
            expect(render(entries, [3])).toContain('Budget per 1 personaggio');
            expect(render(entries, [3])).not.toMatch(/1 personaggi\b/);
            expect(render(entries, [3, 3, 3, 3])).toContain('Budget per 4 personaggi');
            dictionary = en;
            expect(render(entries, [3])).toContain('Budget for 1 character');
            expect(render(entries, [3])).not.toContain('1 characters');
            expect(render(entries, [3, 3, 3, 3])).toContain('Budget for 4 characters');
        });
    });
    it('conta i combattenti senza livello', () => {
        dictionary = en;
        const html = render([{ name: 'Orc', isMonster: true, monsterId: 'orc' }, { name: 'Banditi', isMonster: true }], [3, 3, 3, 3]);
        expect(html).toContain('1 combatant without a bestiary level is not counted.');
    });
    it('QA n257: al plurale resta il conto', () => {
        dictionary = en;
        const html = render([{ name: 'Banditi', isMonster: true }, { name: 'Guardie', isMonster: true }], [3, 3, 3, 3]);
        expect(html).toContain('2 combatants without a bestiary level are not counted.');
    });
});
