// @vitest-environment happy-dom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ActionsPanel } from '../../components/desktop/ActionsPanel';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { makePrintTranslator } from '../../utils/printSheet';
import { initializeSpellcastingForClass } from '../../utils/spellcastingInitializer';
import { getSkillProficienciesBeforeIncrease, recalculateCharacter } from '../../utils/characterRecalculator';
import { getIncreasableSkills } from '../../utils/skillActions';
import * as host from '../../components/desktop/ClassModalHost';
import { loadSummonTexts } from '../../utils/summonTexts';
import { getActions, getFeatById, getFeats, getSpells } from '../../data';
import { actionNameTranslations } from '../../data/translations';
import { localizeTrait } from '../../utils/traitLabel';
import { perPersonaggio } from '../parte';
import { progresso } from '../progresso';
import { haTalento, campionePer, esiti, Verifica } from './scheda';
import type { Copione } from '../banco/azioni';
import { checkSlotFeatPrerequisites } from '../../utils/featOffers';
import { ambiente, monta, valori, visita, visitaPannelli, creaGiro, pulsanti, pianoVisibile, verificaRiga,
    tiri, progetti, classe, azioniAbilita } from './comandi';

vi.mock('../../utils/pwaUpdates', () => ({ pwaUpdates: {
    getSnapshot: () => false, subscribe: () => () => undefined, start() {}, reload: () => Promise.resolve(),
} }));
vi.mock('@3d-dice/dice-box', () => ({ default: class {
    init() { return Promise.reject(new Error('L9 senza 3D')); }
    clear() {}
    roll() {}
} }));

function verificaTratti(v: Verifica, pg: ReturnType<typeof createEmptyCharacter>, simulaGrezzi = false) {
    const t = makePrintTranslator(v.lingua);
    const versatile = haTalento(pg, 'versatile-performance');
    const inganno = pg.skills.find(s => s.name.toLowerCase() === 'deception')?.proficiency ?? 'untrained';
    const finta = inganno !== 'untrained' || haTalento(pg, 'eclectic-skill');
    const intrattenere = v.lingua === 'it' ? 'Esibizione' : 'Performance';
    for (const [nomeEn, nomeIt, azioni] of [
        ['Deception', 'Inganno', ['Create a Diversion', 'Feint', 'Lie']],
        ['Diplomacy', 'Diplomazia', ['Make an Impression', 'Request']],
        ['Intimidation', 'Intimidazione', ['Coerce', 'Demoralize']],
        ['Nature', 'Natura', ['Command an Animal']],
    ] as const) {
        for (const nome of azioni) {
            if (nome === 'Feint' && !finta) continue;
            const azione = getActions().find(a => a.name === nome)!;
            const abilita = v.lingua === 'it' ? nomeIt : nomeEn;
            const titolo = v.lingua === 'it' ? actionNameTranslations[nome] : nome;
            const aggiungi = (skill: string, titolo: string, tratto: string) => {
                if (pg.level !== 1 && !v.abilitaVisitate.has(skill)) return;
                const chiave = skill + ' ' + titolo;
                if (simulaGrezzi) v.trattiAttesi.add(chiave + ' grezzo traits.' + tratto);
                else {
                    const atteso = t('traits.' + tratto);
                    expect(atteso).not.toBe('traits.' + tratto);
                    expect(v.trattiVisibili.get(chiave) ?? [], chiave).toContain(atteso);
                }
            };
            for (const tratto of azione.traits) {
                if (!['auditory', 'emotion', 'fear', 'linguistic', 'mental'].includes(tratto)) continue;
                expect(localizeTrait(tratto, 'it')).not.toBe(tratto);
                aggiungi(abilita, titolo, tratto);
                if (versatile && ['Make an Impression', 'Demoralize'].includes(nome)) {
                    const variante = titolo + '(' + t('skillAct.viaPerformance') + ')';
                    aggiungi(abilita, variante, tratto);
                    aggiungi(intrattenere, variante, tratto);
                }
            }
        }
    }
    expect([...v.errori].filter(e => e.includes(' grezzo traits.')).sort()).toEqual([...v.trattiAttesi].sort());
}

const prima = valori();
// happy-dom concatena l'id a "datalist#" senza escape. Gli id di useId
// contengono due punti, validi nell'attributo list ma non in quel selettore.
const getterLista = () => Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'list')?.get;
const listaIniziale = getterLista();
function preparaLista() {
    const list = vi.spyOn(HTMLInputElement.prototype, 'list', 'get').mockImplementation(function (this: HTMLInputElement) {
        const id = this.getAttribute('list');
        const nodo = id && this.ownerDocument.getElementById(id);
        return nodo && nodo.localName === 'datalist' ? nodo as HTMLDataListElement : null;
    });
    return () => list.mockRestore();
}

function verificaArtigianato(prima: ReturnType<typeof getSkillProficienciesBeforeIncrease>, livello: number, azioni: Copione) {
    const aumento = azioni.find(a => a.livello === livello && a.a === 'abilità');
    if (aumento?.a !== 'abilità') throw new Error('Aumento di abilità assente al livello ' + livello);
    // Il copione indica il grado raggiunto. Può soddisfare il prerequisito
    // prima del talento nello stesso livello (Player Core, p. 29).
    const atteso = aumento.grado === 'master' ? 'expert' : 'master';
    expect(prima.find(s => s.name === 'Crafting')?.proficiency).toBe(atteso);
    expect(getIncreasableSkills(prima, livello).some(s => s.name === 'Crafting')).toBe(true);
}

describe('L9 regressioni dei comandi', () => {
    it('R35 ammette maestro ottenuto con l’aumento prima del talento nello stesso livello', () => {
        const talento = getFeatById('legendary-tattoo-artist')!;
        const base = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 19,
            manualSkillTraining: ['Crafting'], skillIncreases: { 17: 'Crafting' },
            feats: [{ featId: 'tattoo-artist', source: 'skill', level: 10 }] });
        expect(checkSlotFeatPrerequisites(talento, base, base).met).toBe(false);
        const maestro = recalculateCharacter({ ...base, skillIncreases: { ...base.skillIncreases, 19: 'Crafting' } });
        expect(maestro.skills.find(s => s.name === 'Crafting')?.proficiency).toBe('master');
        expect(checkSlotFeatPrerequisites(talento, maestro, maestro).met).toBe(true);
        const pg = recalculateCharacter({ ...maestro, feats: [...maestro.feats,
            { featId: talento.rawId!, source: 'general', level: 19 }] });
        expect(pg.skills.find(s => s.name === 'Crafting')?.proficiency).toBe('legendary');
        const prima = getSkillProficienciesBeforeIncrease(pg, pg.level);
        const azioni: Copione = [
            { a: 'abilità', livello: 17, nome: 'crafting', grado: 'expert', riservate: [] },
            { a: 'abilità', livello: 19, nome: 'crafting', grado: 'master', riservate: [] },
        ];
        verificaArtigianato(prima, pg.level, azioni);
        expect(() => verificaArtigianato(maestro.skills, pg.level, azioni)).toThrow(/expert/);
    });
    it('R35 respinge il menu senza la riga Artigianato del Tatuatore Leggendario', () => {
        const pg = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 15,
            manualSkillTraining: ['Crafting'], skillIncreases: { 3: 'Crafting', 7: 'Crafting', 15: 'Crafting' },
            feats: [{ featId: 'tattoo-artist', source: 'skill', level: 2 },
                { featId: 'legendary-tattoo-artist', source: 'skill', level: 15 }] });
        const prima = getSkillProficienciesBeforeIncrease(pg, pg.level);
        const azioni: Copione = [{ a: 'abilità', livello: 15, riservate: [] }];
        verificaArtigianato(prima, pg.level, azioni);
        expect(() => verificaArtigianato(prima.filter(s => s.name !== 'Crafting'), pg.level, azioni)).toThrow(/master/);
    });
    beforeEach(() => preparaLista());
    const t = makePrintTranslator('en');
    const pg = createEmptyCharacter();
    const giro = () => creaGiro(new Verifica('en'), 375, new Set(), false, pg);
    const riga = { id: 'classFeat1-0', label: 'Feat', type: 'feat', value: 'Test', required: true, onClick() {} };
    function dom(html: string) {
        const el = document.createElement('div');
        el.innerHTML = html;
        document.body.append(el);
        return el;
    }
    function apre(el: Element, contenuto: string) {
        el.addEventListener('click', () => {
            const m = dom('<div class="modal-overlay">' + contenuto + '<button class="modal-close"></button></div>');
            m.querySelector('.modal-close')!.addEventListener('click', () => m.remove());
        });
    }
    beforeEach(() => {
        const fine = ambiente();
        return () => { fine(); vi.restoreAllMocks(); };
    });

    it('R1 attiva e disattiva Melodious Spell senza finestra', async () => {
        const root = dom('<button class="spell-action-btn" aria-pressed="false">Melodious Spell</button>');
        const b = root.querySelector('button')!;
        let clic = 0;
        b.onclick = () => b.setAttribute('aria-pressed', String(++clic === 1));
        await pulsanti(root, 'spells', giro());
        expect(clic).toBe(2);
    }, 20_000);

    it.each(['it', 'en'] as const)('Necromante apre Aggiungi senza rimuovere i trucchetti in %s', async lingua => {
        const traduci = makePrintTranslator(lingua);
        const root = dom('<div class="spell-actions-row"><button class="spell-action-btn"></button>'
            + '<button class="spell-action-btn">Detect Magic</button></div>');
        const [aggiungi, rimuovi] = root.querySelectorAll('button');
        aggiungi.textContent = traduci('actions.addSpell');
        rimuovi.title = traduci('actions.removeSpell');
        const clic = vi.fn();
        rimuovi.addEventListener('click', clic);
        apre(aggiungi, '<h2>Browser</h2>');
        apre(rimuovi, '<h2>Rimozione inattesa</h2>');
        const v = new Verifica(lingua);
        await pulsanti(root, 'spells', creaGiro(v, 375, new Set(), false, pg));
        expect(clic).not.toHaveBeenCalled();
        expect(v.comandi).toBe(1);
    });

    it('R2 Polymath con Inganno non addestrato ha 33 coppie', () => {
        const bardo = createEmptyCharacter();
        bardo.feats = [{ level: 1, source: 'class', featId: getFeatById('versatile-performance')!.rawId! }];
        bardo.skills = [{ name: 'Deception', ability: 'cha', proficiency: 'untrained' }];
        const v = new Verifica('en');
        const impression = 'auditory linguistic mental';
        const demoralize = 'auditory emotion fear mental';
        for (const [azione, tratti] of [
            ['Deception Create a Diversion', 'mental'],
            ['Deception Lie', 'auditory linguistic mental'],
            ['Diplomacy Make an Impression', impression],
            ['Diplomacy Request', 'auditory linguistic mental'],
            ['Intimidation Coerce', 'auditory emotion linguistic mental'],
            ['Intimidation Demoralize', demoralize],
            ['Nature Command an Animal', 'auditory'],
            ['Diplomacy Make an Impression(via Performance)', impression],
            ['Performance Make an Impression(via Performance)', impression],
            ['Intimidation Demoralize(via Performance)', demoralize],
            ['Performance Demoralize(via Performance)', demoralize],
        ]) {
            for (const tratto of tratti.split(' ')) v.errori.add(azione + ' grezzo traits.' + tratto);
        }
        expect(v.errori.size).toBe(33);
        verificaTratti(v, bardo, true);
        v.errori.delete('Performance Demoralize(via Performance) grezzo traits.fear');
        expect(() => verificaTratti(v, bardo, true)).toThrow();
    });

    it('R4 riapre Arcano dopo Assured Knowledge e rileva il risultato omesso', async () => {
        const v = new Verifica('en');
        const visite = new Set<string>();
        const el = dom('<div class="skill-item clickable"><span class="skill-name">Arcana</span></div>');
        apre(el.firstElementChild!, '<h2>Arcana</h2>');
        await azioniAbilita(creaGiro(v, 1440, visite, false, pg));
        const bardo = createEmptyCharacter();
        bardo.level = 6;
        bardo.feats = [{ level: 6, source: 'class', featId: 'assured-knowledge' }];
        bardo.skills = [{ name: 'Arcana', ability: 'int', proficiency: 'trained' }];
        await azioniAbilita(creaGiro(v, 1440, visite, false, bardo));
        expect(v.comandi).toBe(2);
        expect([...v.errori].join()).toContain('18');
    });

    it("R4 riapre Arcano quando diventa attiva Enigma's Knowledge con entrambi gli identificatori", async () => {
        const talento = getFeats().find(f => f.name === "Enigma's Knowledge")!;
        const el = dom('<div class="skill-item clickable"><span class="skill-name">Arcana</span></div>');
        apre(el.firstElementChild!, '<h2>Arcana</h2>');
        for (const featId of [talento.id, talento.rawId!]) {
            const v = new Verifica('en');
            const visite = new Set<string>();
            const bardo = createEmptyCharacter();
            bardo.feats = [{ level: 12, source: 'class', featId }];
            for (const level of [11, 12, 12]) await azioniAbilita(creaGiro(v, 1440, visite, false, { ...bardo, level }));
            expect.soft(v.comandi, featId).toBe(2);
        }
    });

    it('R4 riapre le due abilità di Versatile Performance quando cambia un solo modificatore', async () => {
        const bardo = createEmptyCharacter();
        bardo.feats = [{ level: 1, source: 'class', featId: 'versatile-performance' }];
        bardo.skills = [
            { name: 'Diplomacy', ability: 'cha', proficiency: 'trained' },
            { name: 'Performance', ability: 'cha', proficiency: 'trained' },
        ];
        for (const nome of ['Performance', 'Diplomacy']) {
            const el = dom('<div class="skill-item clickable"><span class="skill-name">' + nome + '</span></div>');
            apre(el.firstElementChild!, '<h2>' + nome + '</h2>');
        }
        const v = new Verifica('en');
        const visite = new Set<string>();
        const visitaAbilita = () => azioniAbilita(creaGiro(v, 1440, visite, false, bardo));
        await visitaAbilita();
        await visitaAbilita();
        expect(v.comandi).toBe(2);
        bardo.skills[1].proficiency = 'expert';
        await visitaAbilita();
        expect.soft(v.comandi).toBe(4);
        bardo.skills[0].proficiency = 'expert';
        await visitaAbilita();
        expect.soft(v.comandi).toBe(6);
    });

    it('R5 richiede Compagni per le concessioni del copione anche senza animali salvati', async () => {
        dom('<nav class="mobile-sheet-tabs"><button id="s-build" aria-selected="true"></button></nav>');
        for (const nome of ['Witch Dedication', 'Summoner Dedication', 'Beastmaster Dedication', 'Pet']) {
            for (const livello of [1, 2]) {
                const v = new Verifica('en');
                await visitaPannelli(pg, v, 375, new Set(), [{ a: 'concessione', livello, nome, copia: 0 }]);
                expect.soft([...v.errori].some(e => e.includes('scheda pets')), nome).toBe(livello === 1);
            }
        }
        const bardo = initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName('Bard')! });
        for (const [nome, attesa] of [['summon-fey', true], ['summon-dragon', false], ['fear', false]] as const) {
            const v = new Verifica('en');
            const spellcasting = { ...bardo.spellcasting!, knownSpells: [nome] };
            await visitaPannelli({ ...bardo, spellcasting }, v, 375, new Set(), [{ a: 'repertorio', livello: 1 }]);
            expect.soft([...v.errori].some(e => e.includes('scheda pets')), nome).toBe(attesa);
        }
    });

    it('D2 il rituale salvato non ha un comando di tiro', async () => {
        dom('<nav class="mobile-sheet-tabs"><button id="s-spells" aria-selected="true"></button></nav>'
            + '<div class="mobile-sheet-content"><button class="subtab-btn">' + t('tabs.rituals') + '</button>'
            + '<div class="spell-row"><span class="spell-row-name">Consecrate</span><span class="spell-row-actions">2</span>'
            + '<span class="spell-row-duration">1 day</span><button class="spell-remove-btn"></button></div></div>');
        const v = new Verifica('en');
        await visitaPannelli(pg, v, 375, new Set(), []);
        expect([...v.errori].filter(e => e.includes('Consecrate'))).toEqual([]);
    });

    it('R5 la sola scheda di costruzione non basta', async () => {
        dom('<nav class="mobile-sheet-tabs"><button id="s-build" aria-selected="true"></button></nav>');
        const v = new Verifica('en');
        await visitaPannelli(pg, v, 375, new Set(), []);
        expect([...v.errori].join()).toContain('feats');
    });

    it('R6 Pugno disabilitato e tiro di magia mancante', async () => {
        const g = giro();
        await tiri(dom('<div class="weapon-card"><span class="weapon-name">Fist</span><button class="main-attack" disabled></button></div>'), 'offense', g);
        await tiri(dom('<div class="spell-row"><span class="spell-row-name clickable">Fear</span></div>'), 'spells', g);
        expect([...g.v.errori].join()).toContain('Fist');
        expect([...g.v.errori].join()).toContain('Fear');
    });

    it('il tiro di archetipo controlla il rango della voce secondaria', async () => {
        const root = dom('<div class="spell-rows" id="spell-rank-rows-a:oracle:3"><div class="spell-row">'
            + '<span class="spell-row-name">Fear</span><button class="spell-row-actions clickable"></button></div></div>');
        apre(root.querySelector('button')!, '<div class="weapon-actions-title">Fear (Rank 3)</div>');
        const g = giro();
        await tiri(root, 'spells', g);
        expect([...g.v.errori]).toEqual([]);
    });

    it('il trucchetto innato accetta il nome semplice o il rango esatto', async () => {
        for (const suffisso of ['', ' (Rank 4)', ' (Rank 3)', ' (Rango 4)']) {
            const g = giro();
            const root = dom('<div class="spell-row"><span class="spell-name-text">Detect Magic<span> (4)</span></span></div>');
            apre(root.firstElementChild!, '<div class="weapon-actions-title">Detect Magic' + suffisso + '</div>');
            await tiri(root, 'spells', g);
            expect.soft(g.v.errori.size, suffisso).toBe(suffisso === '' || suffisso === ' (Rank 4)' ? 0 : 1);
        }
    });

    // Le righe come le scrive l'app: SpellRow, ArchetypeSpellEntry e InnateSpellsTab.
    const nomeNormale = '<span class="spell-row-name clickable" title="Fear" role="button"><span class="spell-name-text">Fear</span></span>';
    const nomeSenzaSpan = '<span class="spell-row-name clickable">Fear</span>';
    const rigaNormale = (nome: string) => '<div class="spell-rows" id="spell-rank-rows-3"><div class="spell-row">' + nome
        + '<button class="spell-row-actions clickable"></button></div></div>';
    const rigaInnata = (grado = ' (3)') => '<div class="spell-row"><span class="spell-row-name"><span class="spell-name-text">Fear<!-- -->' + grado + '</span></span></div>';
    const rigaArchetipo = '<div class="archetype-spellcasting-section"><div class="spell-rows" id="spell-rank-rows-a:cleric:3"><div class="spell-row">'
        + '<span class="spell-row-name"><span class="spell-name-text" title="Fear">Fear</span></span><button class="spell-row-actions clickable"></button></div></div></div>';

    it('la riga normale prende il rango dal gruppo in entrambe le forme del nome', async () => {
        for (const html of [rigaNormale(nomeNormale), rigaNormale(nomeSenzaSpan), rigaArchetipo]) {
            for (const [suffisso, errori] of [[' (Rank 3)', 0], ['', 1], [' (Rank 4)', 1]] as const) {
                const g = giro();
                const root = dom(html);
                apre(root.querySelector('button')!, '<div class="weapon-actions-title">Fear' + suffisso + '</div>');
                await tiri(root, 'spells', g);
                expect.soft([...g.v.errori], html + suffisso).toHaveLength(errori);
            }
        }
    });

    it('la riga innata prende il rango dal proprio nome', async () => {
        for (const [grado, suffisso, errori] of [[' (3)', ' (Rank 3)', 0], [' (3)', ' (Rank 4)', 1], [' (3)', '', 1], ['', ' (Rank 3)', 1]] as const) {
            const g = giro();
            const root = dom(rigaInnata(grado));
            apre(root.firstElementChild!, '<div class="weapon-actions-title">Fear' + suffisso + '</div>');
            await tiri(root, 'spells', g);
            expect.soft([...g.v.errori], grado + suffisso).toHaveLength(errori);
        }
    });

    it('un innato mancante resta rosso e una riga normale non conta come innata', async () => {
        const fear = getSpells().find(s => s.name === 'Fear')!;
        const conInnato = { ...pg, spellcasting: { ...pg.spellcasting!, innateSpells: [
            { spellId: fear.id, uses: 1, maxUses: 1, heightenedRank: 3, source: 'Test', sourceType: 'feat' as const }] } };
        for (const [righe, atteso] of [
            [rigaInnata(), []], ['', ['manca']], [rigaNormale(nomeNormale), ['manca']], [rigaArchetipo, ['manca']],
            [rigaInnata() + rigaNormale(nomeNormale) + rigaArchetipo, []], [rigaInnata() + rigaInnata(), ['in più']],
        ] as const) {
            document.body.replaceChildren();
            const root = dom('<nav class="mobile-sheet-tabs"><button id="s-spells" aria-selected="true"></button></nav>'
                + '<div class="mobile-sheet-content"><button class="subtab-btn">' + t('tabs.innateSpells') + '</button>' + righe + '</div>');
            for (const r of root.querySelectorAll('.spell-row')) apre(r, '<div class="weapon-actions-title">Fear (Rank 3)</div>');
            const v = new Verifica('en');
            await visitaPannelli(conInnato, v, 375, new Set(), []);
            const innati = [...v.errori].filter(e => e.includes('innati'));
            expect.soft(innati.map(e => e.includes('manca') ? 'manca' : 'in più'), righe + innati.join()).toEqual(atteso);
        }
    });

    it('il nome si apre una volta per riga e quello di archetipo, che non è un comando, non si preme', async () => {
        const g = giro();
        const root = dom(rigaNormale(nomeNormale) + rigaInnata() + rigaArchetipo);
        const premuti: string[] = [];
        for (const [chi, sel] of [['normale', '.spell-row-name.clickable'], ['innata', '.spell-row-name:not(.clickable) > .spell-name-text:not([title])']]) {
            const el = root.querySelector(sel)!;
            el.addEventListener('click', () => premuti.push(chi));
            apre(el, '<div class="detail-header"><h3>Fear</h3></div>');
        }
        root.querySelector('.archetype-spellcasting-section')!.addEventListener('click', () => premuti.push('archetipo'));
        await pulsanti(root, 'Incantesimi', g).catch(e => g.v.errori.add(String(e)));
        expect.soft([...g.v.errori]).toEqual([]);
        expect(premuti).toEqual(['normale', 'innata']);
    });

    it('il danno del Pugno si legge nella griglia anche con un tiro aggiuntivo', async () => {
        const g = giro();
        const root = dom('<div class="weapon-card"><span class="weapon-name">Fist</span><button class="main-attack"></button></div>');
        apre(root.querySelector('button')!, '<div class="weapon-actions-title">Fist</div>'
            + '<button class="weapon-action-btn damage-btn" title="1d6"></button>'
            + '<div class="weapon-actions-grid"><button class="weapon-action-btn damage-btn" title="Damage: 9d12"></button></div>');
        await tiri(root, 'offense', g);
        const errori = [...g.v.errori];
        expect.soft(errori.join()).not.toContain('NaN 0');
        expect(errori.find(e => e.includes('danni'))).toContain('9d12');
    });

    it.each(['it', 'en'] as const)('la penalità degli attacchi vuole la sigla della lingua e il numero giusto in %s', async lingua => {
        const [pugno, sigla, altra] = lingua === 'it' ? ['Pugno', 'PAM', 'MAP'] : ['Fist', 'MAP', 'PAM'];
        for (const [scritta, passo, rossi] of [[sigla, 4, 0], [altra, 4, 2], [sigla, 5, 2], ['', 4, 2]] as const) {
            const v = new Verifica(lingua);
            const root = dom('<div class="weapon-card"><span class="weapon-name">' + pugno + '</span><button class="main-attack"></button></div>');
            apre(root.querySelector('button')!, '<div class="weapon-actions-title">' + pugno + '</div>' + [0, 1, 2].map(i =>
                '<button class="weapon-action-btn attack-btn" title="2 (' + scritta + ' -' + i * passo + ')">-' + i * 4 + '</button>').join(''));
            await tiri(root, 'offense', creaGiro(v, 1440, new Set(), false, pg));
            root.remove();
            expect.soft([...v.errori].filter(e => / MAP \d: /.test(e)), scritta + passo).toHaveLength(rossi);
        }
    });

    it.each(['it', 'en'] as const)('la carta dell’azione separa il nome dalla riga del tempo e controlla entrambi in %s', async lingua => {
        // La lingua va in una memoria finta: quella vera deve restare com'era (ultima prova del file).
        vi.stubGlobal('localStorage', new Storage());
        const ripara = lingua === 'it' ? 'Riparare' : 'Repair';
        const colpo = lingua === 'it' ? actionNameTranslations.Strike : 'Strike';
        const ladro = recalculateCharacter({ ...createEmptyCharacter(), level: 1, classId: getClassIdByName('Rogue')!, manualSkillTraining: ['Crafting'] });
        const visita = async (guasto: (nome: Element, titolo: string) => void) => {
            localStorage.setItem('pf2e-language', lingua);
            const v = new Verifica(lingua);
            const host = dom('');
            const root = createRoot(host);
            await act(async () => root.render(createElement(LanguageProvider, null, createElement(ActionsPanel, { character: ladro,
                onActionClick: a => {
                    const m = dom('<div class="modal-overlay"><div class="detail-header"><h3></h3></div><button class="modal-close"></button></div>');
                    m.querySelector('h3')!.textContent = a.name;
                    m.querySelector('.modal-close')!.addEventListener('click', () => m.remove());
                } }))));
            const nomi = [...host.querySelectorAll('.action-card .action-name')];
            expect(nomi.some(n => n.firstChild?.textContent === ripara && n.querySelector('small'))).toBe(true);
            for (const n of nomi) guasto(n, n.firstChild?.textContent ?? '');
            await pulsanti(host, 'azioni', creaGiro(v, 1440, new Set(), false, ladro));
            await act(async () => root.unmount());
            host.remove();
            return [...v.errori].filter(e => e.startsWith('azioni'));
        };
        expect(await visita(() => {})).toEqual([]);
        // Il nome sbagliato resta rosso anche sopra un tempo giusto.
        expect((await visita((n, nome) => { if (nome === ripara) n.firstChild!.textContent = ripara + ' X'; })).join()).toContain(ripara + ' ≠ ' + ripara + ' X');
        // Tempo cambiato, tolto, oppure scritto sotto un'azione che non lo ha.
        const cambiato = await visita((n, nome) => { if (nome === ripara) n.querySelector('small')!.textContent = '1 min'; });
        expect(cambiato).toHaveLength(2);
        expect(cambiato.join()).toContain('in più ' + ripara + ' | 1 min');
        const tolto = await visita((n, nome) => { if (nome === ripara) n.querySelector('small')!.remove(); });
        expect(tolto).toHaveLength(1);
        expect(tolto[0]).toContain('manca ' + ripara + ' | ');
        const aggiunto = await visita((n, nome) => { if (nome === colpo) n.append(Object.assign(document.createElement('small'), { textContent: '10 min' })); });
        expect(aggiunto).toEqual(['azioni tempo in più ' + colpo + ' | 10 min']);
    }, 120_000);

    it('R7 condizione apre per errore i benefici', async () => {
        const g = giro();
        const root = dom('<button class="survival-action-btn">' + t('survival.addCondition') + '</button>');
        apre(root.firstElementChild!, '<h2>' + t('browser.addBuff') + '</h2>');
        await pulsanti(root, 'scheda', g);
        expect([...g.v.errori].join()).toContain(t('browser.conditions'));
    });

    it('R8 il dettaglio del talento mobile deve offrire Modifica', async () => {
        const g = giro();
        const root = dom('<div class="mobile-tab-build"><div class="mobile-level-section"><button class="mobile-build-choice"><small>Feat</small><strong>Test</strong></button></div></div>');
        apre(root.querySelector('button')!, '<h2>Test</h2>');
        await pianoVisibile(pg, [{ level: 1, choices: [{ ...riga, featEntryIndex: 0 }] }], g);
        expect([...g.v.errori].join()).toContain('Modifica');
    });

    it('confronta il dettaglio anche se happy-dom conserva una classe non stringa', async () => {
        const m = dom('<div class=""><h3>Rogue</h3></div>');
        Reflect.set(m.firstElementChild!.getAttributeNode('class')!, 'value', ['detail-header']);
        const v = new Verifica('en');
        await verificaRiga(v, { ...riga, id: 'class', value: 'Bard' }, 'Class', m, false, 1, pg);
        expect([...v.errori]).toEqual(['class selezione: Rogue ≠ Bard']);
    });

    it('R9 scelta testuale errata o scomparsa', async () => {
        const conLista = dom('<input class="choice-select" value="Test" list=":r1:-suggestions"><datalist id=":r1:-suggestions"></datalist>');
        expect(conLista.querySelector('input')!.list).toBe(conLista.querySelector('datalist'));
        for (const html of ['<input class="choice-select" value="No">', '']) {
            const v = new Verifica('en');
            await verificaRiga(v, { ...riga, parentId: 'a' }, 'Feat', dom('<h2>Feat</h2>' + html), true, 1, pg);
            expect(v.errori.size).toBeGreaterThan(0);
        }
    });

    it('R10 il Ladro scomparso dal selettore è uno scarto', async () => {
        const g = giro();
        vi.spyOn(host, 'getAvailableClassModals').mockReturnValue([]);
        const root = dom('<div class="mobile-tab-build"><button class="mobile-primary-button"></button></div>');
        apre(root.querySelector('button')!, '<h2>Class mechanics</h2>');
        await classe({ ...pg, classId: getClassIdByName('Rogue')! }, g);
        expect(g.v.errori.size).toBeGreaterThan(0);
    });

    it('R11 addestramento scambiato a parità di conteggio', async () => {
        const g = giro();
        const m = dom('<div class="skill-info-row selected"><span class="info-value">1/1</span></div><div class="skill-option selected"><span class="skill-name">Arcana</span></div>');
        await verificaRiga(g.v, { ...riga, id: 'skillTraining', currentCount: 1, maxValue: 1 }, 'Skills', m, true, 1, { ...pg, manualSkillTraining: ['Nature'] });
        expect([...g.v.errori].join()).toContain('Nature');
    });

    it('R12 un titolo esatto non basta e un suffisso arbitrario non è un rango', async () => {
        const g = giro();
        const root = dom('<div class="weapon-card"><span class="weapon-name">Fist</span><button class="main-attack"></button></div><div class="spell-row"><span class="spell-row-name clickable">Fear</span><button class="spell-row-actions clickable"></button></div>');
        apre(root.querySelector('.main-attack')!, '<div class="weapon-actions-title">Fist</div><button class="attack-btn" title="(1d20+99)"></button>');
        apre(root.querySelector('.spell-row-actions')!, '<div class="weapon-actions-title">Fear (Rank 9)</div>');
        await tiri(root, 'offense', g);
        expect([...g.v.errori].join()).toContain('Fist');
        expect([...g.v.errori].join()).toContain('Fear');
    });

    it('distingue il dettaglio mobile dalle concessioni del selettore del Comandante', async () => {
        const nome = getFeatById('commander-dedication')!.nameIt!;
        for (const browser of [false, true]) {
            const v = new Verifica('it');
            const root = dom('<div class="feat-list"><button class="feat-item"><span class="feat-name">' + nome + '</span></button></div>');
            apre(root.querySelector('button')!, browser
                ? '<div class="feat-browser-modal"><div class="detail-header"><h3>' + nome + '</h3></div><span class="granted-item-name">Tactics</span></div>'
                : '<h2 class="modal-title">' + nome + '</h2>');
            await pulsanti(root, 'Talenti', creaGiro(v, browser ? 1440 : 375, new Set(), false, pg));
            expect(v.dettagliInglesi).toHaveLength(browser ? 1 : 0);
            const dove = 'Talenti .feat-list .feat-item0 ' + nome;
            expect([...v.errori]).toEqual(browser ? [dove + ' privilegio commander-dedication: 0 ≠ 1', dove + ' inglese Tactics'] : []);
        }
    });

    it('il contatore delle tattiche è il rapporto nella riga anche su desktop', async () => {
        const root = dom('<div data-level-section><div class="choice-card" data-pending="true"><div class="choice-label">Tactics</div><div class="choice-value">0/2</div></div></div><div class="level-pending-badge">' + t('builder.choicesToMakeOne') + '</div>');
        const scelta = { ...riga, id: 'tactics2', type: 'tactics', label: 'Tactics', value: '0/2', currentCount: 0, maxValue: 2 };
        for (const maxValue of [2, 3]) {
            const v = new Verifica('en');
            const g = creaGiro(v, 1440, new Set(), false, pg);
            await pianoVisibile(pg, [{ level: 1, choices: [{ ...scelta, maxValue }] }], { ...g, nuovo: () => false });
            expect([...v.errori], root.textContent ?? '').toHaveLength(maxValue === 2 ? 0 : 1);
        }
    });

    it('R13 apre il riepilogo prima di premere la sottoscheda', async () => {
        const root = dom('<details class="mobile-crafting-section"><summary>Crafting</summary><button class="crafting-tab">Projects</button></details>');
        let aperto = false;
        root.querySelector('button')!.onclick = () => { aperto = root.querySelector('details')!.open; };
        await progetti(root, giro());
        expect(aperto).toBe(true);
    });

    it('R24 ripristina anche la lingua della pagina', () => {
        const lang = document.documentElement.lang;
        const fine = ambiente();
        document.documentElement.lang = 'fr';
        fine();
        expect(document.documentElement.lang).toBe(lang);
    });
});
describe('L9 sulla scheda vera', () => {
    beforeEach(() => preparaLista());
    let ripristina: () => void;
    beforeAll(async () => {
        ripristina = ambiente();
        await loadSummonTexts();
    });
    // unstubGlobals ripristina anche gli stub installati in beforeAll prima della singola prova.
    beforeEach(() => {
        vi.stubGlobal('localStorage', new Storage());
        vi.stubGlobal('sessionStorage', new Storage());
        expect(localStorage).not.toBe(prima[8]);
        expect(sessionStorage).not.toBe(prima[9]);
    });
    afterAll(() => {
        ripristina();
        vi.unstubAllGlobals();
        vi.doUnmock('../../utils/pwaUpdates');
        vi.doUnmock('@3d-dice/dice-box');
        vi.resetModules();
    });

    it('usa i dadi finti durante il montaggio', async () => {
        expect(String((await import('@3d-dice/dice-box')).default)).toContain('L9 senza 3D');
    });

    it('apre il Comandante da solo o dal selettore insieme al Ladro', async () => {
        const { getSpecializationsForClass } = await import('../../data/classSpecializations');
        for (const nome of ['Bard', 'Rogue']) {
            const featId = nome === 'Bard' ? 'commander-dedication' : getFeatById('commander-dedication')!.rawId!;
            const classId = getClassIdByName(nome)!;
            const racket = getSpecializationsForClass(classId).flatMap(s => s.options).find(s => s.name === 'Eldritch Trickster');
            const pg = recalculateCharacter({
                ...createEmptyCharacter(), classId, classSpecializationId: racket?.id, level: 2,
                feats: [{ level: 2, source: 'class', featId }],
            });
            for (const [lingua, larghezza] of [['it', 1440], ['en', 375]] as const) {
                const v = new Verifica(lingua);
                await monta(pg, lingua, larghezza, () => classe(pg, creaGiro(v, larghezza, new Set(), false, pg)));
                expect([...v.errori]).toEqual([]);
                expect(v.comandi).toBeGreaterThanOrEqual(nome === 'Bard' ? 5 : 12);
            }
        }
    });

    it.each(['en', 'it'] as const)('verifica nel DOM i tratti di Esecuzione Versatile in %s', async lingua => {
        const pg = recalculateCharacter({ ...createEmptyCharacter(), level: 1, classId: getClassIdByName('Bard')!,
            classSpecializationId: 'muse_polymath', feats: [{ level: 1, source: 'class', featId: 'versatile-performance' }] });
        const leggi = async () => {
            const v = new Verifica(lingua);
            await monta(pg, lingua, 1440, () => azioniAbilita(creaGiro(v, 1440, new Set(), false, pg)));
            return v;
        };
        verificaTratti(await leggi(), pg);
        const t = makePrintTranslator(lingua);
        let rimossi = 0;
        const observer = new MutationObserver(() => {
            for (const tag of document.querySelectorAll('.action-traits .trait-tag')) {
                const titolo = tag.closest('.skill-action-card')?.querySelector('.action-title')?.textContent;
                if (titolo?.includes(t('skillAct.viaPerformance')) && tag.textContent === t('traits.fear')) {
                    tag.remove();
                    rimossi++;
                }
            }
        });
        observer.observe(document.body, { childList: true, subtree: true });
        try {
            const guasto = await leggi();
            expect(rimossi).toBeGreaterThan(0);
            expect(() => verificaTratti(guasto, pg)).toThrow();
        } finally { observer.disconnect(); }
    }, 60_000);

    let campione: ReturnType<typeof campionePer>;
    async function esegui(esamina: typeof visita) {
        vi.stubGlobal('fetch', () => Promise.reject(new Error('rete assente')));
        const risultati: string[][] = [];
        const controllo = esamina === visita ? 'comandi' : 'pannelli';
        campione ??= campionePer(controllo);
        const finito = progresso(controllo, campione.length);
        const interrotti = await perPersonaggio(campione, x => x.id, async (caso) => {
            if ('errore' in caso) throw caso.errore;
            const inizio = performance.now();
            const voci = [];
            const visitati = new Set<string>();
            for (const { pg, azioni } of caso.livelli) {
                const nuovi = pg.feats.filter(f => f.level === pg.level).map(f => getFeatById(f.featId)?.id);
                if (esamina === visita && nuovi.includes('legendary-tattoo-artist') && pg.skillIncreases[pg.level] === 'Crafting') {
                    const prima = getSkillProficienciesBeforeIncrease(pg, pg.level);
                    verificaArtigianato(prima, pg.level, azioni);
                    expect(pg.skills.find(s => s.name === 'Crafting')?.proficiency).toBe('legendary');
                }
                for (const lingua of ['it', 'en'] as const) {
                    for (const larghezza of [1440, 375]) {
                        const v = new Verifica(lingua);
                        await monta(pg, lingua, larghezza, () => esamina(pg, v, larghezza, visitati, azioni));
                        if (esamina === visitaPannelli) verificaTratti(v, pg);
                        if (esamina === visita && lingua === 'it' && pg.feats.some(f => f.level === pg.level && getFeatById(f.featId)?.id === 'witch-dedication'))
                            expect(v.dettagliStrega.size).toBeGreaterThan(0);
                        if (esamina === visita && lingua === 'it') {
                            for (const slug of ['oracle-dedication', 'commander-dedication', 'steel-your-resolve']) {
                                if (!nuovi.includes(slug)) continue;
                                // Il dettaglio mobile delle dedizioni non elenca le concessioni.
                                // Una dedizione gratuita si apre anche dal piano, nel selettore completo.
                                const concessione = azioni.some(a => a.a === 'concessione' && a.nome === getFeatById(slug)?.name);
                                if (larghezza === 1440 || concessione || slug === 'steel-your-resolve')
                                    expect(v.dettagliInglesi.some(([fonte]) => fonte === slug), slug).toBe(true);
                            }
                        }
                        voci.push({ livello: pg.level, v, larghezza });
                    }
                }
                const problemi = voci.slice(-4).flatMap(r => [...r.v.errori].filter(e => !r.v.trattiAttesi.has(e)));
                process.stdout.write(JSON.stringify([pg.name, pg.level, Math.round(performance.now() - inizio), [...new Set(problemi)]]) + '\n');
            }
            expect(voci).toHaveLength(80);
            const scarti = esiti(controllo, caso, voci, inizio);
            risultati.push(scarti);
            finito(caso.id, scarti.length);
        });
        expect.soft(interrotti).toEqual([]);
        expect(risultati.flat()).toEqual([]);
    }

    it('apre e richiude i comandi in due ordini e verifica la vista contro il piano', async () => {
        await esegui(visita);
    }, 21_600_000);

    it('controlla tiri, progetti, compagni, repertorio e i tratti visibili delle otto azioni di abilità', async () => {
        await esegui(visitaPannelli);
    }, 21_600_000);
});

it('ripristina i valori effettivi dei globali, il DOM e i moduli dopo afterAll', async () => {
    expect(getterLista()).toBe(listaIniziale);
    valori().forEach((valore, i) => expect(valore, String(i)).toBe(prima[i]));
    expect(String((await import('@3d-dice/dice-box')).default)).not.toContain('L9 senza 3D');
});
