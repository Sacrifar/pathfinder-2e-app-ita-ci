import { describe, it, expect } from 'vitest';
import { stripHtml } from './pf2e-loader';

describe('stripHtml: riferimenti Foundry sensibili alla lingua', () => {
    // QA n240 (Corno della Ruggine, Poltergeist Pernicioso): il testo semplice dei tiri salvezza dice «base» e la CD, come la vista ricca
    // (parseDescriptionBlocks); prima le perdeva tutte e due. Le attese qui sotto sono cambiate con il requisito, non per avere verde.
    it('EN: save, damage e localize invariati', () => {
        expect(stripHtml('<p>@Check[reflex|dc:20|basic]</p>')).toBe('basic Reflex save DC 20');
        // Senza etichetta il tiro e' mostrato (mai sostituito da una parola generica che ne perde i dadi)
        expect(stripHtml('@Damage[2d6]')).toBe('2d6');
        expect(stripHtml('@Damage[2d6]{2d6 fire damage}')).toBe('2d6 fire damage');
        expect(stripHtml('@Localize[PF2E.NPC.Abilities.Glossary.Ferocity]')).toBe('[Special]');
    });

    it('IT: tiro salvezza, danni e [Speciale]', () => {
        // (da solo è un inizio di testo: maiuscola, come nella vista ricca)
        expect(stripHtml('@Check[reflex|dc:20]', true)).toBe('Tiro salvezza su Riflessi CD 20');
        expect(stripHtml('@Check[will]', true)).toBe('Tiro salvezza su Volontà');
        expect(stripHtml('@Check[fortitude] salvezza', true)).toBe('Tiro salvezza su Tempra');
        expect(stripHtml('@Damage[2d6]', true)).toBe('2d6');
        expect(stripHtml('@Damage[2d6]{2d6 fuoco}', true)).toBe('2d6 fuoco');
        expect(stripHtml('@Localize[PF2E.NPC.Abilities.Glossary.Ferocity]', true)).toBe('[Speciale]');
    });

    it('IT: check non-salvezza non riceve "salvezza" e usa il nome italiano della abilita', () => {
        // Prima: 'Athletics' (nome inglese e CD persa); ora il nome come lo chiama la UI + CD, come nel percorso del parser
        expect(stripHtml('@Check[athletics|dc:20]', true)).toBe('Atletica CD 20');
        expect(stripHtml('@Check[perception|dc:20] check', true)).toBe('Percezione CD 20 check');
        expect(stripHtml('@Check[flat|dc:5]', true)).toBe('Prova semplice CD 5');
    });

    it('EN: check non-salvezza (abilita, Percezione, flat, lore) non diventa "<X> save"', () => {
        expect(stripHtml('attempt a @Check[perception|dc:20] check', false)).toBe('attempt a Perception DC 20 check');
        expect(stripHtml('@Check[flat|dc:5]', false)).toBe('Flat DC 5');
        expect(stripHtml('@Check[athletics] check', false)).toBe('Athletics check');
        expect(stripHtml('@Check[warfare-lore|dc:15]', false)).toBe('Warfare Lore DC 15');
    });
});

describe('stripHtml: parole duplicate attorno a @Check / @Damage / @Template', () => {
    it('IT: il "tiro salvezza" scritto nel testo non viene ripetuto', () => {
        expect(stripHtml('un tiro salvezza @Check[fortitude|against:exemplar] contro', true)).toBe('un tiro salvezza su Tempra contro');
        expect(stripHtml('un tiro salvezza su @Check[type:will|basic] contro', true)).toBe('un tiro salvezza base su Volontà contro');
        expect(stripHtml('un tiro salvezza su Riflessi @Check[reflex] contro', true)).toBe('un tiro salvezza su Riflessi contro');
        expect(stripHtml('un tiro @Check[reflex|dc:19] o', true)).toBe('un tiro salvezza su Riflessi CD 19 o');
        expect(stripHtml('un tiro salvezza @Check[will|basic] base su Volontà. Con', true)).toBe('un tiro salvezza base su Volontà. Con');
        // l'abilita' scritta DOPO l'annotazione
        expect(stripHtml('un tiro salvezza @Check[reflex|against:kineticist] su Riflessi contro', true)).toBe('un tiro salvezza su Riflessi contro');
        expect(stripHtml('un tiro salvezza su @Check[fortitude] Tempra.', true)).toBe('un tiro salvezza su Tempra.');
    });

    it('EN: "save" e "damage" gia\' nel testo non si ripetono', () => {
        expect(stripHtml('a @Check[fortitude] save', false)).toBe('a Fortitude save');
        expect(stripHtml('takes @Damage[2d6[fire]] damage', false)).toBe('takes 2d6 fire damage');
        expect(stripHtml('subisce @Damage[2d6[fire]] danni', true)).toBe('subisce 2d6 danni da fuoco');
    });

    it('IT: "base" scritto accanto al tiro salvezza non viene ripetuto (M1)', () => {
        expect(stripHtml('con un tiro salvezza base @Check[reflex|basic], e', true)).toBe('con un tiro salvezza base su Riflessi, e');
        // («tiro salvezza base su Riflessi»: l'ordine del glossario, decisione utente 2026-12-04)
        expect(stripHtml('un tiro salvezza su Riflessi base @Check[reflex|dc:25|basic].', true)).toBe('un tiro salvezza base su Riflessi CD 25.');
        expect(stripHtml('(tiro salvezza base @Check[fortitude|dc:25|basic]).', true)).toBe('(tiro salvezza base su Tempra CD 25).');
        expect(stripHtml('un tiro salvezza su Riflessi base @Check[reflex|dc:25|basic] contro', true)).toBe('un tiro salvezza base su Riflessi CD 25 contro');
    });

    it('QA n240: traduzione senza spazio prima dell\'annotazione o con uno spazio prima della punteggiatura', () => {
        // Poltergeist Pernicioso: «(tiro salvezza@Check[...] )» si leggeva «(tiro salvezzasu Tempra )»
        expect(stripHtml('(tiro salvezza@Check[fortitude|name:Deathly Assault|traits:void|basic] ).', true)).toBe('(tiro salvezza base su Tempra).');
        expect(stripHtml('un tiro salvezza @Check[will|name:Frighten] , diventando', true)).toBe('un tiro salvezza su Volontà, diventando');
        // Corno della Ruggine, blocco del Tetano: la CD dopo l'etichetta «Tiro salvezza»
        expect(stripHtml('<p><strong>Tiro salvezza</strong> @Check[fortitude|dc:19|showDC:all|traits:disease]</p>', true)).toBe('Tiro salvezza su Tempra CD 19');
        expect(stripHtml('(tiro salvezza base @Check[reflex|dc:19|basic|showDC:all|options:area-effect]).', true)).toBe('(tiro salvezza base su Riflessi CD 19).');
        expect(stripHtml('must succeed at a @Check[fortitude|dc:20] save or', false)).toBe('must succeed at a Fortitude save DC 20 or');
    });

    it('@Check consecutivi separati da spazio: elenco con virgole, mai parole attaccate (M1)', () => {
        const html = '<p>@Check[fortitude|against:class-spell] @Check[reflex|against:class-spell] @Check[will|against:class-spell]</p>';
        expect(stripHtml(html, true)).toBe('Tiro salvezza su Tempra, tiro salvezza su Riflessi, tiro salvezza su Volontà');
        expect(stripHtml(html, false)).toBe('Fortitude save, Reflex save, Will save');
    });

    it('CD presa dall\'attore (@self.level, @self.dc, @item.badge) non lascia formule grezze (M2)', () => {
        expect(stripHtml('tenta una prova di @Check[crafting|dc:@self.level|adjustment:2]. La CD', true)).toBe('tenta una prova di Artigianato. La CD');
        expect(stripHtml('Attempt a @Check[crafting|dc:@self.level] check. The DC', false)).toBe('Attempt a Crafting check. The DC');
        expect(stripHtml('prova @Check[flat|dc:resolve(5+@item.badge.value)] con', true)).not.toMatch(/@|resolve/);
        // l'abilita' ripetuta dopo l'annotazione ("prova di @Check[...] di Intrattenere") non e' detta due volte
        expect(stripHtml('una prova di @Check[performance|dc:@self.level|adjustment:2] di Intrattenere per', true)).toBe('una prova di Intrattenere per');
    });

    it('i tag a blocco diventano uno spazio, mai nulla (M5)', () => {
        expect(stripHtml('<p>la maledizione.</p><hr /><p><strong>Attivare</strong> x</p>', true)).toBe('la maledizione. Attivare x');
        expect(stripHtml('<ul><li>uno</li><li>due</li></ul><p>tre</p>', false)).toBe('uno due tre');
        expect(stripHtml('riga<br />nuova<br/>fine', false)).toBe('riga nuova fine');
    });

    it('@Template con forma "type:" non lascia "type:" grezzo', () => {
        expect(stripHtml('@Template[type:burst|distance:120]')).toBe('120-foot burst');
        expect(stripHtml('@Template[type:burst|distance:120]', true)).toBe('esplosione di 36 m');
    });
});
