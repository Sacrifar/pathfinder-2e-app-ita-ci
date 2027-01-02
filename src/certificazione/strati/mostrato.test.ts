// @vitest-environment happy-dom
/**
 * Prove sintetiche dei confronti su ciò che la scheda mostra: ogni caso parte da un DOM giusto, senza rilievi, e introduce
 * un solo errore, che deve diventare rosso. Nessun PG intero: i numeri attesi sono scritti qui.
 */
import { describe, expect, it, vi } from 'vitest';
import { backgrounds, getActions, getFeatById, getFeats, getSpells } from '../../data';
import { loadContentTranslations } from '../../data/i18n';
import { getClassFeatureDescriptionIt } from '../../data/classFeatureDescriptionsIt';
import { getClassIdByName } from '../../data/classMetadata';
import { getDeities } from '../../data/deities';
import { getCharacterActions } from '../../utils/characterActions';
import { getSpecializationById } from '../../data/classSpecializations';
import { createEmptyCharacter } from '../../types/character';
import { RichDescription } from '../../components/common/RichDescription';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as m from './mostrato';
import { Verifica } from './scheda';

const NUMERI: Record<string, number> = {
    ac: 23, maxHP: 116, fortitude: 17, reflex: 15, will: 16, perception: 14, initiative: 14, classDC: 24, speed: 25,
    spellDC: 26, spellAttack: 16, focusPoints: 2, 'proficiency:spellDC': 2, 'proficiency:perception': 2,
    'proficiency:fortitude': 2, 'proficiency:reflex': 2, 'proficiency:will': 3,
    'proficiency:simple': 1, 'proficiency:martial': 1, 'proficiency:advanced': 0, 'proficiency:unarmed': 1,
    'proficiency:unarmored': 1, 'proficiency:light': 1, 'proficiency:medium': 1, 'proficiency:heavy': 0,
    'training:acrobatics': 1, 'skill:acrobatics': 13,
    'attack:fist-0': 13, 'map:fist-0:1': -4, 'map:fist-0:2': -8, 'dice:fist-0': 1, 'faces:fist-0': 4, 'damage:fist-0': 1,
};
const MOD = { str: 1, dex: 2, con: 4, int: 2, wis: 1, cha: 3 };
const attesi: m.Attesi = { numero: k => NUMERI[k] ?? 0, giudicato: k => NUMERI[k], mod: c => MOD[c] };
const pg = {
    ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 9, xp: 0,
    speed: { land: 25 }, senses: ['darkvision'], senseDetails: undefined, languages: ['Common', 'Elven'],
    skills: [{ name: 'Acrobatics', ability: 'dex' as const, proficiency: 'trained' as const }],
};

function dom(html: string) {
    const el = document.createElement('div');
    el.innerHTML = html;
    return el;
}
/** Il DOM giusto non dà rilievi; con la sola sostituzione indicata ne dà almeno uno che contiene `rilievo`. */
function rossoCon(html: string, prova: (v: Verifica, root: HTMLElement) => void, casi: [da: string, a: string, rilievo: string][], lingua: 'it' | 'en' = 'it') {
    const giusto = new Verifica(lingua);
    prova(giusto, dom(html));
    expect([...giusto.errori]).toEqual([]);
    for (const [da, a, rilievo] of casi) {
        expect(html, 'sostituzione senza effetto: ' + da).toContain(da);
        const v = new Verifica(lingua);
        prova(v, dom(html.replace(da, a)));
        expect([...v.errori].join('\n'), da + ' → ' + a).toContain(rilievo);
    }
}

describe('etichetta e valore insieme', () => {
    it('Fonte Divina segue in ordine Credo di Battaglia, Sorgente Versatile attiva e dono della divinità', () => {
        const chierico = { ...pg, classId: getClassIdByName('Cleric')!, level: 2 };
        const fonte = (c: typeof chierico) => (['it', 'en'] as const).map(l => m.fonteDivinaAttesa(c, l));
        const dono = (tipo: 'heal' | 'harm' | 'both') => getDeities().find(d => d.font === tipo)!.id;
        const cura = ['(Guarigione)', '(Healing)'], danno = ['(Dannosa)', '(Harmful)'];
        const entrambi = { ...chierico, deityId: dono('both'), divineFontChoice: 'harm' as const };
        expect(fonte(entrambi)).toEqual(danno);
        expect(fonte({ ...entrambi, divineFontChoice: 'heal' })).toEqual(cura);
        expect(fonte({ ...entrambi, deityId: dono('heal') })).toEqual(cura);
        expect(fonte({ ...chierico, deityId: dono('harm') })).toEqual(danno);
        for (const featId of ['versatile-font', getFeatById('versatile-font')!.rawId!]) {
            const c = { ...entrambi, feats: [{ featId, source: 'class' as const, level: 2 }] };
            expect(fonte({ ...c, level: 1 })).toEqual(danno);
            expect(fonte(c)).toEqual(['(Versatile)', '(Versatile)']);
            expect(fonte({ ...c, classSpecializationId: 'doctrine_battle_creed' })).toEqual(['(Battaglia)', '(Battle)']);
        }
    });
    const fisico = (e: string, n: string) => `<div class="physical-stat"><span class="physical-label">${e}</span><span class="physical-value">${n}</span></div>`;
    const barra = '<div class="level-display-value"><span class="progress-label">Livello</span><span class="progress-value">9</span></div>'
        + '<div class="xp-display"><span class="progress-label">PE</span><span class="progress-value">0</span></div>'
        + fisico('Taglia', 'Medio') + fisico('Velocità', '7,5 m') + fisico('Sensi', 'Scurovisione') + fisico('Lingue', 'Comune, Elfico')
        + ([['FOR', 12, 1], ['DES', 14, 2], ['COS', 18, 4], ['INT', 14, 2], ['SAG', 12, 1], ['CAR', 16, 3]] as const).map(([s, n, x]) =>
            `<div class="ability-score-mini"><span class="ability-name">${s}</span><span class="ability-value">${n}</span><span class="ability-modifier">+${x}</span></div>`).join('');

    it('barra alta: velocità, sensi, lingue e caratteristiche', () => {
        rossoCon(barra, (v, r) => m.verificaBarra(v, r, pg, attesi), [
            ['Velocità', 'Percezione', 'manca Velocità = 7,5 m'],
            ['7,5 m', '9 m', 'in più Velocità = 9 m'],
            ['>7,5 m', '>25 ft', 'manca Velocità = 7,5 m'],
            ['>Sensi', '>Lingue', 'manca Sensi = Scurovisione'],
            ['Scurovisione', 'Visione crepuscolare', 'manca Sensi = Scurovisione'],
            ['Comune, Elfico', 'Comune', 'manca Lingue = 2'],
            ['Medio', 'Medium', 'taglia Medium'],
            // Valori giusti con le etichette scambiate: il solo valore non basta a vederlo.
            ['FOR', 'DES', 'manca FOR = +1'],
            ['>18<', '>16<', 'punteggio COS'],
        ]);
    });

    it('un senso con precisione e distanza', () => {
        const conFiuto = { ...pg, senseDetails: [{ type: 'scent', acuity: 'imprecise', range: 30, source: 'x' }] } as unknown as typeof pg;
        rossoCon(barra.replace('Scurovisione', 'Fiuto (impreciso 9 m)'), (v, r) => m.verificaBarra(v, r, conFiuto, attesi), [
            ['impreciso', 'preciso', 'manca Sensi = Fiuto (impreciso 9 m)'], ['9 m)', '30 m)', 'manca Sensi'],
        ]);
    });

    const colonna = '<div class="class-dc-display"><span class="status-label">CD di classe (Bardo)</span><span class="dc-value">24</span></div>'
        + '<div class="perception-display"><span class="status-label">Percezione</span><span class="perception-value">+14</span></div>'
        + '<div class="initiative-display"><span class="status-label">Iniziativa (Percezione)</span><span class="initiative-value">+14</span></div>';
    it('CD di classe, Percezione e iniziativa', () => {
        rossoCon(colonna, (v, r) => m.verificaColonna(v, r, pg, attesi), [
            ['CD di classe (Bardo)', 'CD incantesimo', 'manca CD di classe (Bardo) = 24'],
            ['>Percezione', '>Volontà', 'manca Percezione = +14'],
            ['Iniziativa (Percezione)', 'Iniziativa (Furtività)', 'manca Iniziativa (Percezione) = +14'],
        ]);
    });

    it('sopravvivenza sul desktop', () => {
        const ts = (s: string, nome: string, n: string) => `<div class="save-item" title="Tira ${nome}"><span class="save-label">${s}</span><span class="save-value">${n}</span></div>`;
        rossoCon('<div class="ac-value">23</div><div class="ac-label">CA</div><span class="hp-max">116</span><span class="hp-label">PF</span>'
            + ts('TEM', 'Tempra', '+17') + ts('RIF', 'Riflessi', '+15') + ts('VOL', 'Volontà', '+16'),
        (v, r) => m.verificaSopravvivenza(v, r, attesi, false), [
            ['>CA<', '>CD<', 'manca CA = 23'], ['>PF<', '>PE<', 'manca PF = 116'],
            ['>TEM<', '>RIF<', 'manca TEM = +17'], ['Tira Riflessi', 'Tira Tempra', 'suggerimento Riflessi'],
        ]);
    });

    const punti = (n: number) => `<span class="mobile-proficiency" aria-label="${['Senza addestramento', 'Addestrato', 'Esperto', 'Maestro'][n]}">`
        + [...'AEML'].map((s, i) => `<span aria-hidden="true" class="${i < n ? 'filled' : ''}">${s}</span>`).join('') + '</span>';
    it('sopravvivenza sul mobile, con le parti del totale', () => {
        const riga = (nome: string, n: string, g: number, parti: string) =>
            `<div class="mobile-stat-row"><button>${nome} <strong>${n}</strong></button>${punti(g)}<small class="mobile-stat-breakdown">${parti}</small></div>`;
        rossoCon('<div class="mobile-ac"><small>CA</small><strong>23</strong></div><span class="mobile-hp-label">PF 116/116</span>'
            + riga('Tempra', '+17', 2, 'Costituzione +4 · Comp +13 · Altri modificatori +0')
            + riga('Riflessi', '+15', 2, 'Destrezza +2 · Comp +13 · Altri modificatori +0')
            + riga('Volontà', '+16', 3, 'Saggezza +1 · Comp +15 · Altri modificatori +0'),
        (v, r) => m.verificaSopravvivenza(v, r, attesi, true), [
            ['Costituzione +4', 'Destrezza +4', 'Tempra caratteristica'], ['Comp +15', 'Comp +13', 'Volontà somma delle parti'],
            ['aria-label="Maestro"', 'aria-label="Esperto"', 'Volontà nome del grado'], ['PF 116/116', 'PF 116/115', 'manca PF = 116'],
        ]);
    });

    it('abilità: nome, grado e totale su desktop e mobile', () => {
        // Le altre abilità, senza addestramento: la scheda le elenca tutte.
        const altre = m.abilitaAttese(pg, attesi, 'it').filter(s => s.id !== 'acrobatics');
        expect(altre).toHaveLength(15);
        const riga = (nome: string, lettera: string, n: string) => `<div class="skill-item"><span class="skill-name">${nome}</span>`
            + `<span class="skill-proficiency">${lettera}</span><span class="skill-modifier">${n}</span></div>`;
        rossoCon(riga('Acrobazia', 'A', '+13') + altre.map(s => riga(s.nome, 'N', '+0')).join(''),
            (v, r) => m.verificaAbilita(v, r, pg, attesi, false),
            [['>A<', '>E<', 'manca Acrobazia = A +13'], ['>A<', '>T<', 'manca Acrobazia = A +13']]);
        const parte = (nome: string, n: string) => `<span><small>${nome}</small><strong>${n}</strong></span>`;
        rossoCon('<div class="mobile-skill-row"><button class="mobile-skill-roll"></button><button>Acrobazia <strong>+13</strong></button>' + punti(1)
            + '<small class="mobile-skill-breakdown">' + parte('Des', '+2') + parte('Comp', '+11') + parte('Ogg', '+0') + '</small></div>'
            + altre.map(s => '<div class="mobile-skill-row"><button>' + s.nome + ' <strong>+0</strong></button>' + punti(0) + '</div>').join(''),
        (v, r) => m.verificaAbilita(v, r, pg, attesi, true),
        [['>Des<', '>For<', 'caratteristica'], ['+11', '+12', 'somma delle parti'], ['>Ogg<', '>Item<', 'parte Item'], ['filled', '', 'grado']]);
    });

    it('profilo del mobile', () => {
        rossoCon('<dl class="mobile-profile-stats"><dt>PE</dt><dd>0</dd><dt>Taglia</dt><dd>Medio</dd><dt>Velocità</dt><dd>7,5 m</dd>'
            + '<dt>Sensi</dt><dd>Scurovisione</dd><dt>Lingue</dt><dd>Comune, Elfico</dd></dl>',
        (v, r) => m.verificaProfilo(v, r, pg, attesi), [['<dt>Velocità', '<dt>Sensi', 'manca Velocità = 7,5 m'], ['Scurovisione', '—', 'manca Sensi = Scurovisione']]);
    });

    it('creazione del mobile', () => {
        const righe = [['Forza', 1], ['Destrezza', 2], ['Costituzione', 4], ['Intelligenza', 2], ['Saggezza', 1], ['Carisma', 3]];
        rossoCon('<button class="mobile-abilities">' + righe.map(([e, n]) => `<span><small>${e}</small><strong>+${n}</strong></span>`).join('') + '</button>',
            (v, r) => m.verificaCreazione(v, r, attesi), [['Carisma', 'Saggezza', 'manca Carisma = +3']]);
    });

    it('altre Velocità in piedi e in metri', () => {
        const nuotatore = { ...pg, speed: { land: 25, swim: 15 }, senses: [], languages: [] };
        const v = new Verifica('en');
        m.verificaProfilo(v, dom('<dl class="mobile-profile-stats"><dt>XP</dt><dd>0</dd><dt>Size</dt><dd>Medium</dd><dt>Speed</dt><dd>25 ft, Swim 15 ft</dd>'
            + '<dt>Senses</dt><dd>—</dd><dt>Languages</dt><dd>—</dd></dl>'), nuotatore, attesi);
        expect([...v.errori]).toEqual([]);
        expect(m.distanza(5, 'it')).toBe('1,5 m');
    });
});

describe('sigle e suggerimenti dei gradi', () => {
    const NOMI = ['Addestrato', 'Esperto', 'Maestro', 'Leggendario'];
    const riga = (nome: string, grado: number, totale: string, titoli: boolean) => `<div class="weapon-prof-item"><span class="weapon-prof-label">${nome}</span>`
        + `<div class="proficiency-badges"${titoli && !grado ? ' title="Senza addestramento"' : ''}>`
        + [...'AEML'].map((s, i) => `<span class="prof-badge ${i < grado ? 'active' : ''}"${titoli ? ` title="${NOMI[i]}"` : ''}>${s}</span>`).join('')
        + `</div><span class="prof-total">${totale}</span></div>`;
    it('armi: sigle, titolo di ogni sigla e totale', () => {
        rossoCon(riga('Semplice', 1, '+13', true) + riga('Marziale', 1, '+13', true) + riga('Avanzata', 0, '+0', true) + riga('A mani nude', 1, '+13', true),
            (v, r) => m.verificaCompetenze(v, r, pg, attesi, 'armi'), [
                ['>A<', '>T<', 'armi Semplice sigle'], ['title="Esperto"', 'title="Maestro"', 'armi Semplice suggerimento E'],
                ['title="Esperto"', '', 'armi Semplice suggerimento E'], ['prof-badge active', 'prof-badge', 'armi Semplice grado'],
                ['title="Senza addestramento"', '', 'armi Avanzata nome del grado'], ['+13', '+11', 'armi Semplice totale'],
                ['>Marziale<', '>Avanzata<', 'armi Marziale righe'],
            ]);
    });
    it('armature: il totale è la sola competenza, il suggerimento è facoltativo ma non può mentire', () => {
        const giusto = riga('Senza armatura', 1, '+11', false) + riga('Leggera', 1, '+11', false) + riga('Media', 1, '+11', false) + riga('Pesante', 0, '+0', false);
        rossoCon(giusto, (v, r) => m.verificaCompetenze(v, r, pg, attesi, 'armature'), [
            ['+11', '+13', 'armature Senza armatura totale'], ['<span class="prof-badge active">A', '<span class="prof-badge active" title="Esperto">A', 'suggerimento A'],
        ]);
    });
    it('lettere accese non in ordine', () => {
        const v = new Verifica('it');
        m.verificaGrado(v, 'x', dom('<b class="prof-badge">A</b><b class="prof-badge active">E</b><b class="prof-badge">M</b><b class="prof-badge">L</b>'), 1);
        expect([...v.errori]).toEqual(['x grado: 0100 ≠ 1000']);
        m.verificaGrado(v, 'y', null, 1);
        expect([...v.errori]).toContain('y grado assente');
    });
    it('il residuo del tiro è obbligatorio ed entra nella somma anche con segno negativo', () => {
        const v = new Verifica('en');
        const parti = ['Cha +3', 'Prof +4', 'Lvl +9'];
        m.partiTiro(v, m.spezza([...parti, 'Other (attack) -1']), ['Cha', 3], 15);
        expect([...v.errori]).toEqual([]);
        m.partiTiro(v, m.spezza(parti), ['Cha', 3], 16);
        expect([...v.errori].join()).toContain('Other (attack)');
    });
    it('incantesimi: testata, slot, colonne e Punti Focalizzazione', () => {
        const mago = { ...pg, spellcasting: { keyAbility: 'cha', spellSlots: { 1: { max: 3, used: 0 } } } } as unknown as typeof pg;
        rossoCon('<div class="spell-stats-header"><div class="spell-dc-section"><span class="stat-label">CD incantesimo</span><span class="stat-value">CD 26</span></div>'
            + '<div class="spell-attack-section"><span class="stat-label">Attacco incantesimo</span><span class="stat-value">+16</span></div>'
            + '<div class="proficiency-badges"><span class="prof-badge active">A</span><span class="prof-badge active">E</span><span class="prof-badge">M</span><span class="prof-badge">L</span></div>'
            + '<div class="stat-breakdown"><span>Car +3</span><span class="separator">|</span><span>Comp +4</span><span>Liv. +9</span><span>Altri (tiro) +0</span></div></div>'
            + '<div class="spell-level-group"><button class="spell-rank-toggle">Grado incantesimo 1</button><span class="slot-count">3/3</span>'
            + '<div class="spell-rows" id="spell-rank-rows-1"><div class="spell-row-header"><span class="spell-row-range">Gittata</span></div>'
            + '<div class="spell-row"><span class="spell-row-duration" data-label="Durata">1 minuto</span></div></div></div>'
            + '<div class="focus-points-header"><span class="focus-label">Punti Focalizzazione</span><i class="focus-icon"></i><i class="focus-icon"></i></div>',
        (v, r) => m.verificaIncantesimi(v, r, mago, attesi), [
            ['Altri (tiro) +0', 'Altri (tiro) +1', 'somma'], ['Altri (tiro) +0', 'Oggetto +0', 'parte Oggetto'],
            ['CD incantesimo', 'CD di classe', 'manca CD incantesimo = CD 26'], ['Car +3', 'Int +3', 'caratteristica'], ['Liv. +9', 'Liv. +8', 'somma'],
            ['Grado incantesimo 1', 'Grado incantesimo 2', 'grado 1 titolo'], ['3/3', '2/2', 'slot di grado 1'], ['Gittata', 'Durata', 'colonna range Durata'],
            ['data-label="Durata"', 'data-label="Gittata"', 'colonna duration Gittata'], ['<i class="focus-icon"></i>', '', 'manca Punti Focalizzazione = 2'],
        ]);
    });
});

describe('descrizione completa della voce giusta', () => {
    it('Falsa Fede, Loggia delle Ombre e Monte Argento passano la lettura italiana della scheda e dei dettagli', async () => {
        await loadContentTranslations();
        const v = new Verifica('it');
        const fede = getFeatById('false-faith')!;
        const html = m.descrizioneDati(fede, 'it');
        expect(html).toContain('componente di focalizzazione divina');
        v.descrizione('talento', html, 2, fede.level);
        const origine = backgrounds.find(b => b.name === 'Shadow Lodge Defector')!;
        const studioso = backgrounds.find(b => b.name === 'Scholar of the Sky Key')!;
        expect(m.descrizioneDati(studioso, 'it')).toContain('del Monte Argento di Numeria');
        for (const voce of [fede, origine, studioso]) {
            const vista = dom(resa(m.descrizioneDati(voce, 'it')));
            // Come comandi.leggi: unire due paragrafi creerebbe falsi atomi come «libero.Sei».
            const nodi = document.createTreeWalker(vista, NodeFilter.SHOW_TEXT);
            expect(nodi.nextNode()).not.toBeNull();
            do { v.testo(voce.name, nodi.currentNode.textContent ?? ''); } while (nodi.nextNode());
        }
        expect([...v.errori]).toEqual([]);
    }, 30000);
    const html = '<p>Colpisci il bersaglio con grande forza.</p><ul><li><strong>Uno</strong> il primo effetto dura un round</li>'
        + '<li>Il secondo effetto dura @UUID[Compendium.pf2e.x.Item.y]{Un minuto} intero e poi finisce</li></ul>'
        + '<table><tr><th>Dado</th><th>Esito</th></tr><tr><td>1</td><td>Niente</td></tr></table>';
    const resa = (h: string, lingua: 'it' | 'en' = 'it') => '<div class="detail-description">'
        + renderToStaticMarkup(createElement(RichDescription, { html: h, language: lingua })) + '</div>';
    const prova = (v: Verifica, r: HTMLElement) => m.verificaDescrizione(v, 'voce', m.testoFinestra(r), html);
    it('tutto il testo, le voci di elenco e le righe di tabella', () => {
        rossoCon(resa(html), prova, [
            ['Colpisci il bersaglio', '', 'mancano 1 parti'], ['detail-description', 'altro', 'descrizione assente'],
            ['<li class="rich-description-li">', '', 'voci di elenco: 1 ≠ 2'],
            ['<tr', '<tr><td>In più</td></tr><tr', 'righe di tabella: 3 ≠ 2'],
        ]);
    });
    it('un elenco appiattito in un solo paragrafo resta rosso anche con tutte le parole', () => {
        const v = new Verifica('it');
        m.verificaDescrizione(v, 'voce', dom(html.replace(/<[^>]+>/g, ' ').replace(/@UUID\[[^\]]*\]\{([^}]*)\}/, '$1')), html);
        expect([...v.errori]).toEqual(['voce voci di elenco: 0 ≠ 2', 'voce righe di tabella: 0 ≠ 2']);
    });
    it('un segnaposto di Foundry al posto del testo', () => {
        const grezzo = '<p>@Localize[PF2E.SpecificRule.ClassFeatures.SpellRepertoire.bard.PartOne]</p>';
        const v = new Verifica('en');
        m.verificaDescrizione(v, 'x', dom('<p>You learn two spells.</p>'), grezzo);
        expect([...v.errori]).toEqual([]);
        m.verificaDescrizione(v, 'x', dom(resa(grezzo, 'en')), grezzo);
        expect([...v.errori]).toEqual(['x descrizione: segnaposto al posto del testo, PartOne']);
    });
    it('di un privilegio comune a più classi solo il testo della classe del PG', () => {
        const comune = '<p>Testo per tutti.</p><p><strong>Bardo, Canaglia</strong> Il testo del bardo.</p><p>Il suo seguito.</p>'
            + '<p><strong>Guardiano</strong> Il testo di un altro.</p><p>Seguito di un altro.</p>';
        expect(m.soloClasse(comune, 'Bard')).toBe('<p>Testo per tutti.</p><p><strong>Bardo, Canaglia</strong> Il testo del bardo.</p><p>Il suo seguito.</p>');
        expect(m.soloClasse(comune, 'Wizard')).toBe('<p>Testo per tutti.</p>');
        expect(m.soloClasse('<p><strong>Rogue</strong> One.</p>', 'Bard')).toBe('<p><strong>Rogue</strong> One.</p>');
        expect(m.soloClasse('<p><strong>Attivazione</strong> Uno.</p>', 'Bard')).toBe('<p><strong>Attivazione</strong> Uno.</p>');
    });
    it('finestra di una riga del piano: talento e privilegio di classe', () => {
        const talento = getFeatById('fleet')!;
        const conTalento = { ...pg, feats: [{ featId: talento.rawId!, source: 'general' as const, level: 3 }] };
        const riga = (r: object) => ({ id: 'generalFeat3-0', value: 'x', ...r }) as Parameters<typeof m.verificaRigaPiano>[1];
        const prova = (r: object, h: string) => {
            const v = new Verifica('it');
            m.verificaRigaPiano(v, riga(r), dom(h), conTalento);
            return [...v.errori].join();
        };
        expect(prova({ featEntryIndex: 0 }, resa(m.descrizioneDati(talento, 'it')))).toBe('');
        expect(prova({ featEntryIndex: 0 }, '<h2>Rapido</h2>')).toContain('descrizione assente');
        // Il selettore del desktop, senza un talento premuto.
        expect(prova({ featEntryIndex: 0 }, '<div class="feat-browser-modal"></div>')).toBe('');
        const privilegio = { id: 'classFeature-Perception Mastery-11', readOnly: true };
        const testoIt = getClassFeatureDescriptionIt('Perception Mastery')!;
        expect(prova(privilegio, resa(m.soloClasse(testoIt, 'Bard')))).toBe('');
        expect(prova(privilegio, resa(m.soloClasse(testoIt, 'Barbarian')))).toContain('descrizione: mancano');
    });
    it('il Giustiziere rileva anche la perdita del beneficio nella traduzione di Viaggio Senza Tracce', async () => {
        const { makePrintTranslator } = await import('../../utils/printSheet');
        const ranger = { ...pg, classId: getClassIdByName('Ranger')!, classSpecializationId: 'edge_vindication' };
        const riga = { id: 'classFeature-Trackless Journey-5', readOnly: true } as Parameters<typeof m.verificaRigaPiano>[1];
        for (const lingua of ['it', 'en'] as const) {
            const v = new Verifica(lingua);
            const testo = makePrintTranslator(lingua)('ranger.trackless.description');
            m.verificaRigaPiano(v, riga, dom(resa(testo, lingua)), ranger);
            expect([...v.errori]).toEqual([]);
            const prima = testo.split('.')[0] + '.';
            m.verificaRigaPiano(v, riga, dom(resa(prima, lingua)), ranger);
            expect([...v.errori].join()).toContain('beneficio alla Velocità piena assente');
        }
    });
    it('Doctrine mostra la dottrina scelta, anche quando il testo generico è disponibile', () => {
        const chierico = { ...pg, classId: getClassIdByName('Cleric')!, classSpecializationId: 'doctrine_warpriest' };
        const riga = { id: 'classFeature-Doctrine-1', readOnly: true } as Parameters<typeof m.verificaRigaPiano>[1];
        for (const lingua of ['it', 'en'] as const) {
            const prova = (id: string) => {
                const v = new Verifica(lingua);
                const html = m.descrizioneDati(getSpecializationById(id)!, lingua);
                m.verificaRigaPiano(v, riga, dom(resa(html, lingua)), chierico);
                return [...v.errori];
            };
            expect(prova('doctrine_warpriest')).toEqual([]);
            expect(prova('doctrine_cloistered')).not.toEqual([]);
        }
    });
    it('Sangue della Vita mostra una sola volta i dadi al livello corrente e mantiene le altre clausole', async () => {
        await loadContentTranslations();
        const talento = getFeatById('bebyS7XJ1Z3S4Ud1')!;
        for (const [level, dadi] of [[9, '3d6'], [11, '3d6'], [12, '4d6'], [20, '8d6']] as const) {
            const c = { ...pg, level, feats: [{ featId: talento.rawId!, level: 9, source: 'ancestry' as const }] };
            for (const lingua of ['it', 'en'] as const) {
                const nome = lingua === 'it' ? talento.nameIt! : talento.name;
                const azione = getCharacterActions(c, lingua).find(a => a.name === talento.name)!;
                const html = resa(azione.rawDescription!, lingua);
                expect(dom(html).textContent).toContain(dadi + (lingua === 'it' ? ' senza tipo Punti Ferita' : ' untyped Hit Points'));
                rossoCon(html, (v, root) => m.verificaVoce(v, 'x', root, c, 'azione', nome), [
                    [dadi, '2d6', 'descrizione: mancano'],
                    [dadi, dadi + ' + 1d6', 'descrizione: mancano'],
                    ['24', '12', 'descrizione: mancano'],
                ], lingua);
            }
        }
    }, 30000);
    it('Colpo Reattivo concesso come talento usa il testo del talento, non quello dell’azione omonima', () => {
        const talento = getFeatById('reactive-strike')!;
        const azione = getActions().find(a => a.name === talento.name)!;
        const c = { ...pg, classId: getClassIdByName('Cleric')!, classSpecializationId: 'doctrine_battle_creed',
            feats: [{ featId: talento.id, level: 9, source: 'bonus' as const, grantedBy: 'doctrine:battle-creed:reactive-strike' }] };
        for (const lingua of ['it', 'en'] as const) {
            const v = new Verifica(lingua);
            const nome = lingua === 'it' ? talento.nameIt! : talento.name;
            m.verificaVoce(v, 'x', dom(resa(m.descrizioneDati(talento, lingua), lingua)), c, 'azione', nome);
            expect([...v.errori]).toEqual([]);
            m.verificaVoce(v, 'x', dom(resa(m.descrizioneDati(azione, lingua), lingua)), c, 'azione', nome);
            expect([...v.errori].join()).toContain('descrizione: mancano');
        }
    });
    it('la descrizione di un altro talento, di un’azione o di un incantesimo', () => {
        const [uno, due] = ['fleet', 'toughness'].map(id => getFeatById(id)!);
        const conTalento = { ...pg, feats: [{ featId: uno.rawId!, source: 'general' as const, level: 1 }] };
        for (const lingua of ['it', 'en'] as const) {
            const nome = lingua === 'it' ? uno.nameIt! : uno.name;
            const vista = (t: typeof uno) => dom(resa(m.descrizioneDati(t, lingua), lingua));
            const giusta = new Verifica(lingua);
            m.verificaVoce(giusta, 'x', vista(uno), conTalento, 'talento', nome);
            m.verificaTalento(giusta, 'x', vista(uno), conTalento, uno.rawId!);
            expect([...giusta.errori]).toEqual([]);
            const altra = new Verifica(lingua);
            m.verificaVoce(altra, 'x', vista(due), conTalento, 'talento', nome);
            m.verificaTalento(altra, 'y', vista(due), conTalento, uno.rawId!);
            expect([...altra.errori].filter(e => e.includes('descrizione: mancano'))).toHaveLength(2);
        }
        const paura = getSpells().find(s => s.name === 'Fear')!;
        const v = new Verifica('en');
        m.verificaVoce(v, 'x', dom(resa(m.descrizioneDati(paura, 'en'), 'en')), pg, 'incantesimo', 'Fear');
        expect([...v.errori]).toEqual([]);
        m.verificaVoce(v, 'x', dom(resa('<p>Un altro testo qualunque.</p>')), pg, 'incantesimo', 'Fear');
        expect([...v.errori].join()).toContain('descrizione: mancano');
    });
});

describe('danno della riga e della finestra', () => {
    const carta = '<div class="weapon-card"><div class="attack-info-row"><div class="attack-label">Attacco</div><span class="attack-bonus-value">+13/+9/+5</span></div>'
        + '<div class="damage-row"><span class="stat-label">Danni:</span><span class="damage-value" title="1d4+1 contundente"></span></div></div>';
    const tasti = '<div class="weapon-actions-grid"><button class="damage-btn" title="Tiro del danno: 1d4+1 contundente"></button>'
        + '<button class="damage-btn crit-btn" title="Danno critico: (1d4+1)×2 contundente"></button>'
        + '<button class="damage-btn crit-btn triple-btn" title="Danno triplo (×3): (1d4+1)×3 contundente"></button></div>';
    it('riga del Colpo', () => {
        rossoCon(carta, (v, r) => m.verificaRigaColpo(v, 'Pugno', r, 'fist-0', attesi, true), [
            ['+13/+9/+5', '+13/+8/+3', 'manca Attacco = +13/+9/+5'], ['Attacco', 'Danni', 'manca Attacco'],
            ['Danni:', 'Attacco:', 'etichetta del danno'], ['1d4+1', '1d6+1', 'danno: 1d6+1'], ['contundente', 'perforante', 'danno: 1d4+1perforante'],
        ]);
    });
    it('finestra uguale alla riga, critico e triplo', () => {
        rossoCon(tasti, (v, r) => m.verificaDannoFinestra(v, 'Pugno', dom(carta), r), [
            ['danno: 1d4+1', 'danno: 1d4+2', 'danno della finestra'], ['(1d4+1)×2', '(1d4)×2', 'critico'], ['(1d4+1)×3', '(1d4+1)×2', 'triplo'],
        ]);
    });
    it('precisione fissa: nel totale della finestra, a parte nella riga', () => {
        const conPrecisione = carta.replace('1d4+1 contundente', '1d4+1 contundente + 2 precisione');
        const finestra = '<div class="weapon-actions-grid"><button class="damage-btn" title="Tiro del danno: 1d4+3 contundente (+2 precisione)"></button>'
            + '<button class="damage-btn crit-btn" title="Danno critico: (1d4+3)×2 contundente (+4 precisione)"></button>'
            + '<button class="damage-btn crit-btn triple-btn" title="Danno triplo (×3): (1d4+3)×3 contundente (+6 precisione)"></button></div>';
        rossoCon(finestra, (v, r) => m.verificaDannoFinestra(v, 'Pugno', dom(conPrecisione), r), [
            ['danno: 1d4+3', 'danno: 1d4+1', 'danno della finestra'], ['(+2 precisione)', '(+3 precisione)', 'danno della finestra'],
            ['(1d4+3)×2', '(1d4+1)×2', 'critico'], ['(+4 precisione)', '(+2 precisione)', 'critico'], ['(+6 precisione)', '(+4 precisione)', 'triplo'],
        ]);
        expect(m.separaPrecisione('1d6+2perforante(+2precisione)')).toBe('1d6perforante+2precisione');
        expect(m.separaPrecisione('1d6+2perforante')).toBe('1d6+2perforante');
    });
    it('CD e attacco nella finestra di un incantesimo', () => {
        rossoCon('<div class="weapon-action-btn">CD incantesimo 26</div><button class="weapon-action-btn attack-btn" title="Attacco (1d20+16)">Attacco</button>',
            (v, r) => m.verificaNumeriMagia(v, 'x', r, attesi), [['CD incantesimo 26', 'CD di classe 26', 'x CD'], ['+16', '+15', 'x attacco']]);
    });
});

describe('opzioni di scelta', () => {
    it('due opzioni con lo stesso testo', () => {
        for (const html of ['<select><option>Uno</option><option>Due</option></select>', '<datalist><option value="Uno"></option><option value="Due"></option></datalist>',
            '<div class="browser-list"><button class="browser-item">Uno</button><button class="browser-item">Due</button></div>'])
            rossoCon(html, (v, r) => m.verificaDoppioni(v, 'x', r), [['Due', 'Uno', 'doppione Uno']]);
    });
    const [uno, due] = getFeats().filter(f => f.rawId && f.nameIt && f.rawDescriptionIt && !/@Embed/.test(f.rawDescriptionIt)).slice(0, 2);
    const opzione = (f: typeof uno, description: string | undefined = f.rawDescriptionIt) => ({ value: f.rawId!, label: f.nameIt!, description });
    it('l’opzione porta la descrizione della sua voce', () => {
        const v = new Verifica('it');
        m.verificaOpzioni(v, 'x', { options: [opzione(uno), opzione(due), { value: 'fire', label: 'Fuoco' }, { value: 'acrobatics', label: 'Acrobazia' }] });
        expect([...v.errori]).toEqual([]);
        m.verificaOpzioni(v, 'x', { options: [{ ...opzione(uno), description: undefined }, opzione(due, uno.rawDescriptionIt)] });
        expect([...v.errori]).toEqual(['x opzione senza descrizione ' + uno.nameIt, 'x descrizione di un’altra voce ' + due.nameIt]);
    });
    it('uno slug o un nome vale come voce solo se tutte le opzioni sono voci dello stesso tipo', () => {
        const di = (nome: string, valore: 'slug' | 'nome') => {
            const s = getSpells().find(x => x.name === nome)!;
            return { value: valore === 'slug' ? nome.toLowerCase().replace(/ /g, '-') : nome, label: s.nameIt! };
        };
        for (const valore of ['slug', 'nome'] as const) {
            const v = new Verifica('it');
            m.verificaOpzioni(v, 'x', { options: [di('Animal Form', valore), di('Insect Form', valore)] });
            expect([...v.errori]).toHaveLength(2);
        }
        // Domini: «Oscurità» e «Creazione» sono anche incantesimi, «Fuoco» no.
        const v = new Verifica('it');
        m.verificaOpzioni(v, 'x', { options: [di('Darkness', 'slug'), di('Creation', 'slug'), { value: 'fire', label: 'Fuoco' }] });
        expect([...v.errori]).toEqual([]);
    });
    it('una capacità dell’animaletto è spiegata dal talento Pet, non dall’incantesimo omonimo', async () => {
        const scelta = { id: 'feat-13-petAbility1', options: [{ value: 'darkvision', label: 'Scurovisione' }, { value: 'fast-movement', label: 'Movimento veloce' }] };
        const v = new Verifica('it');
        m.verificaOpzioni(v, 'x', scelta);
        expect([...v.errori]).toEqual([]);
        // «accompanist» il talento Pet non lo spiega.
        m.verificaOpzioni(v, 'y', { id: 'feat-13-petAbility3', options: [{ value: 'accompanist', label: 'Accompagnatore' }] });
        expect([...v.errori]).toEqual(['y opzione senza descrizione Accompagnatore']);
        const finestra = (html: string) => dom('<div class="plan-choice-list"><button class="browser-item">Scurovisione</button><button class="browser-item">Movimento veloce</button></div>'
            + '<section class="plan-choice-detail"><h3>Scurovisione</h3><div class="plan-choice-description">'
            + renderToStaticMarkup(createElement(RichDescription, { html, language: 'it' })) + '</div></section>');
        for (const [html, rossi] of [[getFeatById('pet')!.rawDescriptionIt!, false], [uno.rawDescriptionIt!, true]] as const) {
            const w = new Verifica('it');
            await m.verificaAnteprime(w, 'x', finestra(html), scelta, async () => {});
            expect([...w.errori].some(e => e.startsWith('x Scurovisione descrizione: mancano')), String(rossi)).toBe(rossi);
        }
    });
    it('l’anteprima mostra il testo dell’opzione, non quello del talento che la offre', async () => {
        const scelta = { options: [opzione(uno), opzione(due)] };
        const finestra = (testoDi: (f: typeof uno) => string) => {
            const el = dom('<div class="plan-choice-list">' + [uno, due].map(f => `<button class="browser-item">${f.nameIt}</button>`).join('')
                + '</div><section class="plan-choice-detail"></section>');
            el.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => {
                el.querySelector('section')!.innerHTML = `<h3>${b.textContent}</h3><div class="plan-choice-description">`
                    + renderToStaticMarkup(createElement(RichDescription, { html: testoDi([uno, due][i]), language: 'it' })) + '</div>';
            }));
            return el;
        };
        const premi = vi.fn(async (el: HTMLElement) => { el.click(); });
        const v = new Verifica('it');
        await m.verificaAnteprime(v, 'x', finestra(f => f.rawDescriptionIt!), scelta, premi);
        expect([...v.errori]).toEqual([]);
        expect(premi).toHaveBeenCalledTimes(2);
        await m.verificaAnteprime(v, 'x', finestra(() => uno.rawDescriptionIt!), scelta, premi);
        expect([...v.errori].join()).toContain('x ' + due.nameIt + ' descrizione: mancano');
        const persa = new Verifica('it');
        await m.verificaAnteprime(persa, 'x', finestra(f => f.rawDescriptionIt!), { options: [...scelta.options, { value: 'z', label: 'Terza' }] }, premi);
        expect([...persa.errori]).toContain('x opzioni manca Terza');
    });
});
