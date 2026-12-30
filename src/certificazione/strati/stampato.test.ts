// @vitest-environment happy-dom
/**
 * Prove sintetiche dei confronti sulla stampa e sugli usi: ogni caso parte da un foglio giusto, senza rilievi, e introduce
 * un solo errore, che deve diventare rosso. Nessun PG intero: i numeri attesi sono scritti qui.
 */
import { describe, expect, it } from 'vitest';
import { ancestries, getFeatById, getSpells } from '../../data';
import { getClassIdByName } from '../../data/classMetadata';
import { createEmptyCharacter, type Character } from '../../types/character';
import type { Copione } from '../banco/azioni';
import { caratteristicaAbilita } from '../oracolo/abilita';
import { abilitaAttese, nomeClasse, segno, type Attesi } from './mostrato';
import { Verifica } from './scheda';
import * as s from './stampato';

const NUMERI: Record<string, number> = {
    ac: 23, maxHP: 116, fortitude: 17, reflex: 15, will: 16, perception: 14, classDC: 24, speed: 25, spellDC: 26, spellAttack: 16,
    focusPoints: 2, 'proficiency:spellDC': 2, 'proficiency:perception': 2, 'proficiency:fortitude': 2, 'proficiency:reflex': 2, 'proficiency:will': 3,
    'proficiency:simple': 1, 'proficiency:martial': 1, 'proficiency:unarmed': 1, 'proficiency:unarmored': 1, 'proficiency:light': 1, 'proficiency:medium': 1,
    'training:acrobatics': 1, 'skill:acrobatics': 13,
};
const MOD = { str: 1, dex: 2, con: 4, int: 2, wis: 1, cha: 3 };
const attesi: Attesi = {
    numero: k => NUMERI[k] ?? (k.startsWith('skill:') ? MOD[caratteristicaAbilita(k.slice(6))!] : 0),
    giudicato: k => NUMERI[k], mod: c => MOD[c],
};
const id = (nome: string) => getSpells().find(x => x.name === nome)!.id;
const innato = (nome: string, fonte: string, usi: number) => ({
    spellId: id(nome), uses: usi, maxUses: usi, source: 'Feat', sourceType: 'feat' as const, sourceKey: getFeatById(fonte)!.rawId!, tradition: 'arcane' as const,
});
const base = createEmptyCharacter();
const pg = {
    ...base, name: 'Prova', classId: getClassIdByName('Bard')!, level: 9, xp: 0, heroPoints: 1, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    speed: { land: 25 }, senses: [], senseDetails: undefined, languages: ['Common', 'Elven'], currency: { pp: 0, gp: 15, sp: 0, cp: 0 },
    skills: [{ name: 'Acrobatics', ability: 'dex' as const, proficiency: 'trained' as const }],
    resistances: [{ type: 'fire', value: 5 }], weaknesses: [], immunities: [], fastHealing: [],
    spellcasting: {
        tradition: 'occult', spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'expert', knownSpells: [], focusPool: { current: 2, max: 2 },
        spellSlots: { 1: { max: 3, used: 1 } }, focusSpells: [], innateSpells: [innato('Detect Magic', 'arcane-sense', 999), innato('Grease', 'ornate-tattoo', 1)],
    },
} as unknown as Character;

function dom(html: string) {
    const el = document.createElement('div');
    el.innerHTML = html;
    return el;
}
/** Il foglio giusto non dà rilievi; con la sola sostituzione indicata ne dà almeno uno che contiene `rilievo`. */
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

const gradi = (n: number) => `<span class="ps-ranks" aria-label="${['Senza addestramento', 'Addestrato', 'Esperto', 'Maestro', 'Leggendario'][n]}">`
    + [...'AEML'].map((x, i) => `<span class="ps-box${i < n ? ' ps-box-on' : ''}" title="${x}"></span>`).join('') + '</span>';
const caselle = (piene: number, tutte: number) => '<span class="ps-ranks">'
    + Array.from({ length: tutte }, (_, i) => `<span class="ps-box${i < piene ? ' ps-box-on' : ''}"></span>`).join('') + '</span>';
const campo = (e: string, n: string) => `<div class="ps-field"><div class="ps-field-value">${n}</div><div class="ps-field-label">${e}</div></div>`;
const linea = (e: string, n: string) => `<div class="ps-line"><span class="ps-muted">${e}:</span> ${n}</div>`;
const titolo = (x: string) => `<h3 class="ps-section-title">${x}</h3>`;
const salvezza = (nome: string, n: string, g: number, parti: string) =>
    `<div class="ps-save-row">${gradi(g)}<span class="ps-save-name">${nome}</span><span class="ps-save-total">${n}</span><span class="ps-parts">${parti}</span></div>`;
const cella = (e: string, n: string) => `<div class="ps-hp-cell"><div class="ps-hp-value">${n}</div><div class="ps-field-label">${e}</div></div>`;

function pagina1() {
    const sigle = { str: 'For', dex: 'Des', con: 'Cos', int: 'Int', wis: 'Sag', cha: 'Car' };
    return '<header class="ps-header">' + campo('Nome', 'Prova') + campo('Giocatore', ' ') + campo('Livello', '9') + campo('PE', ' ') + campo('Punti eroe', '1')
        + campo('Stirpe', 'Umano') + campo('Lignaggio', '') + campo('Taglia', 'Medio') + campo('Background', '') + campo('Classe', 'Bardo') + '</header>'
        + (Object.keys(MOD) as (keyof typeof MOD)[]).map(k => `<div class="ps-ability"><div class="ps-ability-label">${sigle[k]}</div><div class="ps-ability-mod">+${MOD[k]}</div>`
            + `<div class="ps-ability-score">${10 + 2 * MOD[k]}</div></div>`).join('')
        + `<div class="ps-ac">${titolo('Classe armatura')}<div class="ps-ac-total">23</div><span class="ps-parts">Des +2 · Comp +11 · Cond +0 · Altro +0</span>`
        + `<div class="ps-ac-armor"><span class="ps-muted">Armatura:</span> Senza armatura ${gradi(1)}</div><div class="ps-ac-shield"><span class="ps-muted">Scudo:</span> —</div></div>`
        + `<div class="ps-saves">${titolo('Tiri salvezza')}` + salvezza('Tempra', '+17', 2, 'Cos +4 · Comp +13 · Cond +0 · Altro +0')
        + salvezza('Riflessi', '+15', 2, 'Des +2 · Comp +13 · Cond +0 · Altro +0') + salvezza('Volontà', '+16', 3, 'Sag +1 · Comp +15 · Cond +0 · Altro +0') + '</div>'
        + `<div class="ps-perception">${titolo('Percezione')}` + salvezza('Percezione', '+14', 2, 'Sag +1 · Comp +13 · Cond +0 · Altro +0') + linea('Sensi', '—') + '</div>'
        + `<div class="ps-hp">${titolo('Punti ferita')}` + cella('Massimi', '116') + cella('Attuali', ' ') + cella('Temporanei', ' ')
        + '<div class="ps-track"><span class="ps-muted">Morente</span>' + '<span class="ps-box"></span>'.repeat(4) + '<span class="ps-muted">Ferito</span>' + '<span class="ps-box"></span>'.repeat(3) + '</div></div>'
        + '<div class="ps-defenses">' + linea('Resistenze', 'fuoco 5') + linea('Debolezze', '') + linea('Immunità', '') + linea('Guarigione rapida', '') + linea('Condizioni', '') + '</div>'
        + '<div class="ps-skill-head"><span></span><span></span><span>Mod</span><span>Tot.</span><span class="ps-skill-parts">Mod · Comp · Ogg · Arm</span></div>'
        + abilitaAttese(pg, attesi, 'it').map(x => {
            const car = caratteristicaAbilita(x.id)!;
            return `<div class="ps-skill-row">${gradi(x.grado)}<span class="ps-skill-name">${x.nome}</span><span class="ps-skill-ability">${sigle[car]}</span>`
                + `<span class="ps-skill-total">${segno(x.totale)}</span><span class="ps-skill-parts">${segno(MOD[car])} · ${x.grado ? '+11' : '+0'} · +0 · +0</span></div>`;
        }).join('')
        + '<div class="ps-other">' + linea('Velocità', '7,5 m') + linea('Lingue', 'Comune, Elfico') + linea('CD di classe', 'Bardo 24')
        + linea('Armi', 'Semplice (A), Marziale (A), A mani nude (A)') + linea('Armature', 'Senza armatura (A), Leggera (A), Media (A)') + '</div>';
}

describe('stampa, pagina 1', () => {
    const prova = (v: Verifica, r: HTMLElement) => s.verificaPagina1(v, r, pg, attesi);

    it('testata, caratteristiche e riquadri: etichetta e valore insieme', () => {
        rossoCon(pagina1(), prova, [
            ['>Stirpe<', '>Lignaggio<', 'manca Stirpe = Umano'],
            ['>Umano<', '>Human<', 'manca Stirpe = Umano'],
            ['>Medio<', '>Medium<', 'taglia Medium'],
            ['>Punti eroe<', '>PE<', 'manca Punti eroe = 1'],
            ['>For<', '>Des<', 'manca For = +1'],
            ['>18<', '>16<', 'punteggio Cos'],
            ['>Classe armatura<', '>Classe<', 'titolo ac'],
            ['>23<', '>24<', 'stampa Classe armatura: 24 ≠ 23'],
            ['Senza armatura <', 'Leggera <', 'manca Armatura = Senza armatura'],
            ['>Massimi<', '>Attuali<', 'manca Massimi = 116'],
            ['Velocità:', 'Volontà:', 'manca Velocità'],
            ['7,5 m', '25 ft', 'stampa Velocità: 25 ft ≠ 7,5 m'],
            ['Comune, Elfico', 'Comune', 'stampa Lingue: 1 ≠ 2'],
            ['Bardo 24', 'Bardo 26', 'Bardo 26 ≠ Bardo 24'],
            ['fuoco 5', 'fuoco 10', 'stampa Resistenze: 10 ≠ 5'],
            ['Debolezze:', 'Resistenze:', 'stampa difese'],
        ]);
    });

    it('le parti di un totale, una per una: «Altro» non copre un errore', () => {
        rossoCon(pagina1(), prova, [
            ['Des +2 · Comp +11 · Cond +0 · Altro +0', 'Des +2 · Comp +9 · Cond +0 · Altro +2', 'stampa Classe armatura manca Comp = +11'],
            ['Cos +4 · Comp +13', 'Sag +4 · Comp +13', 'stampa Tempra manca Cos = +4'],
            ['Cond +0 · Altro +0', 'Cond -1 · Altro +1', 'manca Cond = +0'],
            ['+2 · +11 · +0 · +0', '+2 · +9 · +2 · +0', 'stampa Acrobazia parti'],
            ['+2 · +11 · +0 · +0', '+2 · +11 · +1 · +0', 'stampa Acrobazia somma delle parti'],
            ['Mod · Comp · Ogg · Arm', 'Mod · Ogg · Comp · Arm', 'colonne delle abilità'],
        ]);
    });

    it('caselle dei gradi, di Morente e di Ferito', () => {
        rossoCon(pagina1(), prova, [
            [gradi(2) + '<span class="ps-save-name">Tempra', gradi(3) + '<span class="ps-save-name">Tempra', 'stampa Tempra grado: 1110 ≠ 1100'],
            ['aria-label="Maestro"', 'aria-label="Esperto"', 'stampa Volontà nome del grado'],
            ['title="A"', 'title="T"', 'stampa Classe armatura lettere: TEML ≠ AEML'],
            ['Marziale (A)', 'Marziale (E)', 'stampa Armi Marziale'],
            ['Leggera (A), ', '', 'stampa Armature Leggera'],
            ['<span class="ps-muted">Ferito</span>', '<span class="ps-box"></span><span class="ps-muted">Ferito</span>', 'stampa caselle manca Morente = 4'],
        ]);
    });

    it('con Diehard si muore a Morente 5', () => {
        const duro = { ...pg, feats: [{ level: 1, source: 'general', featId: 'diehard' }] } as Character;
        const v = new Verifica('it');
        s.verificaPagina1(v, dom(pagina1()), duro, attesi);
        expect([...v.errori].join()).toContain('stampa caselle manca Morente = 5');
    });

    it('una voce che non entra nel riquadro è contata, non persa', () => {
        const foglio = pagina1().replace('Comune, Elfico', 'Comune +1 altri');
        rossoCon(foglio, prova, [['+1 altri', '+2 altri', 'stampa Lingue: 3 ≠ 2']]);
        const riga = /<div class="ps-skill-row">.*?<\/div>/.exec(pagina1())![0];
        rossoCon(pagina1().replace(riga, '<div data-more="skills">+1 altri</div>'), prova, [['<div data-more="skills">+1 altri</div>', '', 'stampa abilità']]);
    });
});

describe('stampa, pagine 2, 3 e 4', () => {
    it('slot dei talenti, inventario, intestazione e costo delle azioni', () => {
        const talento = getFeatById('ornate-tattoo')!;
        const conTalento = { ...pg, feats: [{ level: 5, source: 'ancestry', featId: talento.id }] } as Character;
        const azioni = [{ a: 'talento', posto: 'ancestry', nome: talento.name, livello: 5 }] as Copione;
        rossoCon('<header class="ps-subhead"><span class="ps-subhead-name">Prova</span><span class="ps-subhead-info">Livello 9 · Bardo</span></header>'
            + `<div class="ps-level-row" data-level="5"><div class="ps-slot"><span class="ps-slot-tag">Talento di stirpe</span><span class="ps-slot-name">${talento.nameIt}</span></div></div>`
            + '<div class="ps-inventory"><div class="ps-line-strip">Volume: 0 (ingombrato oltre 6 · max 11) · Investiti: 0/10</div>'
            + '<div class="ps-line-strip">Ricchezza: 0 MP · 15 MO · 0 MA · 0 MR</div></div>'
            + '<div><span class="ps-act-cost" data-cost="2">◆◆</span><span class="ps-act-name">Prova</span></div>',
        (v, r) => s.verificaPagine23(v, r, conTalento, azioni), [
            ['Livello 9', 'Livello 8', 'stampa intestazione'],
            ['Talento di stirpe', 'Talento generico', 'Talento generico ≠ Talento di stirpe'],
            ['Volume: 0', 'Volume: 1', 'stampa Volume'],
            ['0/10', '0/12', 'stampa Investiti'],
            ['15 MO', '15 MP', 'stampa Ricchezza'],
            ['>◆◆<', '>◆<', 'stampa costo Prova'],
        ]);
    });

    const riga = (nome: string, usi: string) => `<div class="ps-sp-line ps-sp-spell"><span class="ps-sp-name">${nome}</span><span class="ps-sp-usage">${usi}</span></div>`;
    const nome = (x: string) => getSpells().find(y => y.name === x)!.nameIt!;
    const pagina4 = '<section class="ps-page-4"><div class="ps-sp-col"><div class="ps-sp-entry" data-entry="class"><div class="ps-sp-entry-title">Occulto · Spontaneo</div>'
        + '<div class="ps-sp-entry-stats">Car · Attacco +16 · CD 26 · Esperto</div></div>'
        + '<div class="ps-sp-heading" data-heading="cantrips"><span>Trucchetti</span></div>'
        + `<div data-rank="1"><span class="ps-sp-rank-name">Grado 1</span>${caselle(1, 3)}</div>`
        + `<div class="ps-sp-heading" data-heading="focus"><span>Incantesimi di focalizzazione</span><span class="ps-sp-heading-count">Punti Focalizzazione</span>${caselle(0, 2)}</div>`
        + '<div class="ps-sp-heading" data-heading="innate"><span>Incantesimi innati</span></div>'
        + riga(nome('Detect Magic'), '∞') + riga(nome('Grease'), caselle(0, 1)) + '</div></section>';

    it('voce di classe, slot, Punti Focalizzazione e usi degli innati', () => {
        rossoCon(pagina4, (v, r) => s.verificaPagina4(v, r, pg, attesi), [
            ['Occulto', 'Arcano', 'stampa voce: Arcano'],
            ['Attacco +16 · CD 26', 'CD +16 · Attacco 26', 'stampa numeri della voce'],
            ['Car · ', 'Int · ', 'stampa numeri della voce'],
            ['Esperto', 'Addestrato', 'stampa numeri della voce'],
            ['Grado 1', 'Livello 1', 'manca Grado 1 = 2/3'],
            [caselle(1, 3), caselle(1, 4), 'manca Grado 1 = 2/3'],
            [caselle(0, 2), caselle(0, 3), 'manca Punti Focalizzazione = 2/2'],
            ['>Incantesimi innati<', '>Rituali<', 'stampa innati'],
            ['∞', caselle(0, 1), 'stampa usi innati manca ' + nome('Detect Magic') + ' = ∞'],
            [riga(nome('Grease'), caselle(0, 1)), riga(nome('Grease'), caselle(0, 2)), 'stampa usi innati manca ' + nome('Grease') + ' = 1/1'],
        ]);
    });

    it('il Mago stampa il nome e le caselle per preparazione', () => {
        const mago: Character = { ...pg, classId: getClassIdByName('Wizard')!, spellcasting: {
            ...pg.spellcasting!, tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int',
            preparedSlots: { 1: [{ spellId: id('Bless'), expended: true }, { spellId: null }, { spellId: null }] },
        } };
        expect(nomeClasse(mago, 'it')).toBe('Mago');
        const vuoto = '<div class="ps-sp-spell"><span class="ps-box"></span></div>';
        const usato = '<div class="ps-sp-spell"><span class="ps-box ps-box-on"></span></div>';
        const foglio = pagina4.replace('Occulto · Spontaneo', 'Arcano · Preparato').replace('Car · ', 'Int · ')
            .replace(caselle(1, 3) + '</div>', '</div>' + usato + vuoto.repeat(2));
        rossoCon(foglio, (v, r) => s.verificaPagina4(v, r, mago, attesi), [
            [vuoto, '', 'stampa slot'], [usato, vuoto, 'stampa slot'],
        ]);
    });

    it('il Chierico ha una casella per preparato, anche vuoto, e la fonte separata', () => {
        const chierico: Character = { ...pg, classId: getClassIdByName('Cleric')!, spellcasting: {
            ...pg.spellcasting!, tradition: 'divine', spellcastingType: 'prepared', keyAbility: 'wis',
            preparedSlots: { 1: [{ spellId: id('Bless'), expended: true }, { spellId: null }, { spellId: null }] },
            restrictedSlots: [{ source: 'divine-font', rank: 5, max: 5, used: 0, allowed: ['heal'] }],
        } };
        const vuoto = '<div class="ps-sp-spell"><span class="ps-box"></span></div>';
        const usato = '<div class="ps-sp-spell"><span class="ps-box ps-box-on"></span>Benedizione</div>';
        const fonte = '<div data-restricted="divine-font"><span class="ps-sp-rank-name">Sorgente divina · Grado 5</span>' + caselle(0, 5) + '</div>';
        const foglio = pagina4.replace('Occulto · Spontaneo', 'Divino · Preparato').replace('Car · ', 'Sag · ')
            .replace(caselle(1, 3) + '</div>', '</div>' + usato + vuoto.repeat(2) + fonte);
        rossoCon(foglio, (v, r) => s.verificaPagina4(v, r, chierico, attesi), [
            [vuoto, '', 'stampa slot'],
            [usato + vuoto, vuoto + usato, 'stampa slot'],
            [fonte, '', 'stampa fonte'],
            ['Sorgente divina', 'divine-font', 'stampa fonte'],
            [caselle(0, 5), caselle(0, 4), 'stampa fonte'],
        ]);
    });

    it('i Colpi stampati sono quelli della scheda aperta', () => {
        const tabella = (tipo: string, righe: string) => `<div class="ps-strikes"><div class="ps-strikes-head"><span>${tipo}</span><span>Attacco</span><span>Danni</span></div>${righe}</div>`;
        const foglio = tabella('Mischia', '<div class="ps-strike-row"><div class="ps-strike-name">Pugno</div><div class="ps-strike-attack">+13/+9/+5</div>'
            + '<div class="ps-strike-damage">1d4 + 1 contundente</div></div><div class="ps-strike-row ps-strike-blank"></div>') + tabella('Distanza', '');
        const scheda = dom('<div class="weapon-card"><span class="weapon-name">Pugno</span><span class="attack-bonus-value">+13/+9/+5</span>'
            + '<div class="damage-row"><span class="damage-value" title="1d4+1 contundente">1d4+1 C</span></div></div>');
        rossoCon(foglio, (v, r) => s.verificaColpiStampati(v, r, scheda), [
            ['1d4 + 1', '1d6 + 1', 'Colpo diverso dalla scheda: Pugno +13/+9/+5 1d6+1contundente'],
            ['+13/+9/+5', '+13/+8/+3', 'Colpo diverso dalla scheda'],
            ['>Attacco<', '>Danni<', 'colonne dei Colpi'],
            ['>Mischia<', '>Distanza<', 'colonne dei Colpi'],
            ['class="ps-strike-row"', 'class="ps-strike-row ps-strike-blank"', 'numero dei Colpi: 0 ≠ 1'],
        ]);
    });
});

describe('usi di innati e risorse', () => {
    it.each([
        ['You can cast this spell once per day as an arcane innate spell.', undefined, false, 1],
        ['You can cast it twice per day as a 2nd-rank occult innate spell.', undefined, false, 2],
        ['You can cast it three times per day as an innate spell.', undefined, false, 3],
        ['You can cast @UUID[Compendium.pf2e.spells-srd.Item.Shield] at will as an innate spell.', 'Shield', true, 'a volontà'],
        // Due incantesimi con usi diversi: vale la frase che nomina quello cercato.
        ['Cast Fly once per day as an innate spell. Cast Fear at will as an innate spell.', 'Fear', false, 'a volontà'],
        ['You can cast one spell each day even after you run out of slots.', undefined, false, 1],
        // La frequenza del talento non è quella dell'innato che nomina.
        ['<p>Frequency once per day</p><p>You can cast Fly twice per day as an innate spell.</p>', 'Fly', false, 2],
        ['You gain two cantrips as innate spells.', 'Shield', true, 'a volontà'],
        ['You gain an innate spell.', 'Fly', false, undefined],
        ['Cast Fly once per day or twice per day as an innate spell.', 'Fly', false, undefined],
    ] as const)('legge la frequenza dal testo: %s', (testo, nome, trucchetto, atteso) => {
        expect(s.usiDalTesto(testo, nome, trucchetto)).toBe(atteso);
    });

    it('linguetta Innati: un uso in più, un trucchetto contato, il nome scambiato', () => {
        const nome = (x: string) => getSpells().find(y => y.name === x)!.nameIt!;
        const riga = (n: string, usi: string) => `<div class="spell-row"><span class="spell-row-name"><span class="spell-name-text">${n}<small> · nota</small></span></span><span class="spell-row-uses">${usi}</span></div>`;
        rossoCon('<div class="innate-spells-header"></div>' + riga(nome('Detect Magic') + ' (3)', '∞') + riga(nome('Grease'), '1/1')
            // Un incantesimo dato da un oggetto non è un innato del PG.
            + '<div class="spell-row"><span class="spell-name-text" title="">Altro</span><span class="spell-row-uses">3/3</span></div>',
        (v, r) => s.verificaUsiInnati(v, r, pg), [
            ['1/1', '2/2', 'usi innati manca ' + nome('Grease') + ' = 1/1'],
            ['1/1', '1/2', 'usi innati manca ' + nome('Grease') + ' = 1/1'],
            ['∞', '1/1', 'usi innati manca ' + nome('Detect Magic') + ' = ∞'],
            [nome('Grease'), nome('Shield'), 'usi innati manca ' + nome('Grease')],
        ]);
    });

    it('una fonte che non dice quante volte non passa in silenzio', () => {
        const muto = { ...pg, spellcasting: { ...pg.spellcasting!, innateSpells: [innato('Grease', 'fleet', 1)] } } as Character;
        const v = new Verifica('it');
        s.innatiAttesi(v, muto);
        expect([...v.errori].join()).toContain('usi non leggibili dai dati: Grease');
    });

    it('pannello Risorse', () => {
        const talento = getFeatById('studious-capacity')!;
        const bardo = { ...pg, level: 16, feats: [{ level: 16, source: 'class', featId: talento.id }] } as Character;
        rossoCon(`<div class="resource-card"><span class="resource-name">${talento.nameIt}</span><span class="resource-frequency">Giornaliero</span><span class="resource-value">1 / 1</span></div>`,
            (v, r) => s.verificaRisorse(v, r, bardo), [
                ['1 / 1', '1 / 2', 'risorse manca ' + talento.nameIt],
                ['Giornaliero', 'Per incontro', 'risorse manca ' + talento.nameIt],
                [talento.nameIt!, talento.name, 'risorse manca ' + talento.nameIt],
            ]);
        const v = new Verifica('it');
        s.verificaRisorse(v, dom(''), bardo);
        expect([...v.errori].join()).toContain('risorse manca');
        s.verificaRisorse(v, dom('<div class="resource-card"><span class="resource-name">X</span></div>'), pg);
        expect([...v.errori].join()).toContain('risorse in più X');
    });
});
