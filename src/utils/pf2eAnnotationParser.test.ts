import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanDescriptionForDisplay, getBackgrounds, getFeatById, getSpells, stripHtml } from '../data/pf2e-loader';
import { cleanAndParseDescription, parseDamageAnnotation, parsePF2EAnnotations } from './pf2eAnnotationParser';
import { parseDescriptionBlocks } from './richDescription';
import { loadContentTranslations } from '../data/i18n';
import { loadSummonTexts } from './summonTexts';
import { creatureNameIt, hasCreatureBaseNameIt } from './creatureNames';

describe('rimandi nel testo italiano', () => {
    it('ogni Actor senza etichetta ha il nome della creatura nel testo semplice e in quello ricco', async () => {
        await loadContentTranslations();
        await loadSummonTexts();
        const refs = getSpells().flatMap(s => [...(s.rawDescriptionIt ?? '').matchAll(/@UUID\[([^\]]+\.Actor\.([^\]]+))\](?!\{)/g)]);
        expect(refs.length).toBeGreaterThanOrEqual(27);
        for (const [link, , name] of refs) {
            expect(hasCreatureBaseNameIt(name), name).toBe(true);
            expect(cleanDescriptionForDisplay(link, 'it')).toBe(creatureNameIt(name));
            expect(stripHtml(link, true)).toBe(creatureNameIt(name));
            expect(cleanDescriptionForDisplay(link, 'en')).toBe(name);
            expect(stripHtml(link)).toBe(name);
            expect(cleanDescriptionForDisplay(link + '{Altro}', 'it')).toBe('Altro');
            expect(stripHtml(link + '{Altro}', true)).toBe('Altro');
        }
        expect(getSpells().find(s => s.name === 'Gift of Dusk')?.descriptionIt).toContain("un'Ombra Superiore");
    }, 120_000);

    it('Student of Archery cita Colpo d’Inverno', async () => {
        await loadContentTranslations();
        expect(getBackgrounds().find(b => b.name === 'Student of Archery')?.descriptionIt).toContain("Colpo d'Inverno");
    }, 120_000);

    it('Trasporto Telecinetico usa fulcro', async () => {
        await loadContentTranslations();
        expect(getSpells().find(s => s.name === 'Telekinetic Haul')?.descriptionIt).toContain('fulcro telecinetico');
    }, 120_000);
});

describe('«Freddo ovunque» (utente 2026-11-20): @Damage del tipo cold', () => {
    it('reso in italiano dice «freddo» (mai «gelido»), in inglese «cold»', () => {
        const it = parsePF2EAnnotations('Infliggi @Damage[3d8[cold]] danni.', 'it');
        expect(it).toMatch(/3d8 danni da freddo/);
        expect(it).not.toMatch(/gelid|gelo/i);
        expect(parsePF2EAnnotations('You deal @Damage[3d8[cold]] damage.', 'en')).toMatch(/3d8 cold/);
    });
});

describe('Foundry inline commands in descriptions', () => {
    it.each(['en', 'it'] as const)('cleans Natural Medicine action links consistently with UUIDs in %s', language => {
        const description = getFeatById('natural-medicine')!.rawDescription!;
        const result = cleanDescriptionForDisplay(description, language);
        const action = language === 'it' ? 'Curare Ferite' : 'Treat Wounds';
        expect(result).not.toMatch(/\[\[|\]\]|@UUID/);
        expect(result.split(action)).toHaveLength(language === 'en' ? 4 : 3);
    });

    it('preserves explicit labels and removes action parameters', () => {
        expect(cleanDescriptionForDisplay('[[/act perform skill=acrobatics variant=dance]]{Acrobatics} check')).toBe('Acrobatics check');
        expect(cleanDescriptionForDisplay('[[/act treat-poison skill=occultism]]')).toBe('Treat Poison');
    });

    it.each(['en', 'it'] as const)('renders inline saving throws like @Check in %s', language => {
        expect(cleanDescriptionForDisplay('[[/check reflex dc=20 basic=true]]', language))
            .toBe(cleanDescriptionForDisplay('@Check[reflex|dc:20|basic]', language));
        expect(cleanDescriptionForDisplay('[[/check type=will dc=25]]{Custom label}', language)).toBe('Custom label');
    });

    it('renders skill checks without calling them saving throws', () => {
        expect(cleanDescriptionForDisplay('[[/check skill=athletics dc=15]]')).toBe('Athletics check DC 15');
    });

    // QA n242 FL3: «make-an-impression» → «Make An Impression» non trovava «Make an Impression» e restava in inglese
    it('azioni con parole brevi nel nome, in italiano (Versatile Performance)', () => {
        expect(cleanDescriptionForDisplay('per [[/act make-an-impression statistic=performance]] e', 'it')).toBe('per Impressionare e');
        expect(cleanDescriptionForDisplay('[[/act create-a-diversion]]', 'it')).not.toMatch(/Create/);
        const feat = getFeatById('versatile-performance')!;
        const textIt = cleanDescriptionForDisplay(feat.rawDescriptionIt ?? feat.descriptionIt ?? '', 'it');
        expect(textIt).toContain('Impressionare');
        expect(textIt).not.toMatch(/Make An Impression|Impersonate|Demoralize/);
    });

    // Revisione #518 B2: in inglese «Make an Impression» e «Cast a Spell» nella vista, ma la chiave delle creature non cambia
    it('azioni con parole brevi nel nome, in inglese: solo nella vista', () => {
        expect(cleanDescriptionForDisplay('to [[/act make-an-impression statistic=performance]] or', 'en')).toBe('to Make an Impression or');
        expect(cleanDescriptionForDisplay('[[/act cast-a-spell]]', 'en')).toBe('Cast a Spell');
        expect(cleanDescriptionForDisplay('[[/act grab-an-edge]]{Grab}', 'en')).toBe('Grab');
        expect(JSON.stringify(parseDescriptionBlocks('<p>You [[/act create-a-diversion]] now.</p>', 'en'))).toContain('You Create a Diversion now.');
        // La scorciatoia del link che nomina già l'azione resta: nessuna etichetta rimasta appesa
        expect(cleanDescriptionForDisplay('@UUID[Compendium.pf2e.actionspf2e.Item.Make an Impression] [[/act make-an-impression]]', 'en')).toBe('Make an Impression');
        // Un link a un'altra voce non blocca l'etichetta
        expect(cleanDescriptionForDisplay('@UUID[Compendium.pf2e.feats-srd.Item.Charming Liar] [[/act make-an-impression]]', 'en')).toBe('Charming Liar Make an Impression');
        // Il talento vero, nella vista inglese
        const feat = getFeatById('versatile-performance')!;
        const textEn = cleanDescriptionForDisplay(feat.rawDescription ?? feat.description ?? '', 'en');
        expect(textEn).toContain('Make an Impression');
        expect(textEn).not.toContain('Make An Impression');
        // cleanAndParseDescription (e quindi cleanCreatureText, chiave dei testi italiani delle creature) resta com'era
        expect(cleanAndParseDescription('[[/act make-an-impression]]', 'en')).toBe('Make An Impression');
    });

    // QA n242 FL7: Cat's Eye Elixir in inglese diceva «reduce the flat check … to Flat DC 5»
    it('flat check già nominato nella frase: solo la CD, in testo semplice e nella vista ricca', () => {
        const src = 'you reduce the flat check to target @UUID[Compendium.pf2e.conditionitems.Item.Hidden] creatures to @Check[flat|showDC:all|dc:5], and you';
        expect(cleanDescriptionForDisplay(src, 'en')).toBe('you reduce the flat check to target Hidden creatures to DC 5, and you');
        const rich = JSON.stringify(parseDescriptionBlocks(`<p>${src}</p>`, 'en'));
        expect(rich).toContain('creatures to DC 5,');
        expect(cleanDescriptionForDisplay('Attempt a @Check[flat|dc:5].', 'en')).toBe('Attempt a Flat DC 5.');
        // il percorso delle chiavi dei testi delle creature (cleanAndParseDescription) resta com'era
        expect(cleanAndParseDescription(src, 'en')).toContain('creatures to Flat DC 5,');
        // il testo intero dell'elisir
        const elixir = JSON.parse(readFileSync(resolve(__dirname, '../data/pf2e/equipment/cats-eye-elixir.json'), 'utf8')) as { system: { description: { value: string } } };
        expect(cleanDescriptionForDisplay(elixir.system.description.value, 'en')).toContain('to DC 5,');
    });
});

describe('display labels {label} after annotations (the label wins, no leftover braces)', () => {
    const cases: Array<[string, string]> = [
        ['takes @Damage[(@actor.flags.system.sneakAttackDamage.number)[bleed]]{persistent bleed} damage', 'takes persistent bleed damage'],
        ['recover @Damage[(@actor.level)[healing]]{additional Hit Points} equal to your level', 'recover additional Hit Points equal to your level'],
        ['deals 3d4 and @Damage[(5[splash])[piercing]]{5 piercing splash damage} as', 'deals 3d4 and 5 piercing splash damage as'],
        ['inflicting @Damage[2d8[spirit],2d8[vitality]|options:area-damage]{2d8 spirit damage and 2d8 vitality damage} to all', 'inflicting 2d8 spirit damage and 2d8 vitality damage to all'],
        ['Make a @Check[perception]{Perception check} against', 'Make a Perception check against'],
        ['reduced to @Check[flat|dc:4]{4} instead', 'reduced to 4 instead'],
        ['a @Localize[PF2E.NPC.Abilities.Glossary.Ferocity]{Ferocity} bonus', 'a Ferocity bonus'],
    ];

    it.each(cases)('cleanDescriptionForDisplay: %s', (source, expected) => {
        expect(cleanDescriptionForDisplay(source, 'en')).toBe(expected);
        expect(cleanDescriptionForDisplay(source, 'it')).toBe(expected);
    });

    it.each(cases)('stripHtml (loader plain text): %s', (source, expected) => {
        expect(stripHtml(source)).toBe(expected);
    });

    it('does not leave braces when the label is blank', () => {
        expect(cleanDescriptionForDisplay('@Damage[1d6[fire]]{ } damage', 'en')).not.toMatch(/[{}]/);
    });
});

describe('degree of success blocks on separate lines', () => {
    it('splits Italian blocks (4 lines)', () => {
        const html = '<p>La creatura tenta un tiro salvezza.</p><hr /><p><strong>Successo Critico</strong> La creatura non è influenzata.</p>'
            + '<p><strong>Successo</strong> La creatura non può muoversi.</p>'
            + '<p><strong>Fallimento</strong> La creatura viene Prono.</p>'
            + '<p><strong>Fallimento Critico</strong> La creatura viene spinta.</p>';
        expect(cleanDescriptionForDisplay(html, 'it')).toBe(
            'La creatura tenta un tiro salvezza.\n'
            + 'Successo Critico: La creatura non è influenzata.\n'
            + 'Successo: La creatura non può muoversi.\n'
            + 'Fallimento: La creatura viene Prono.\n'
            + 'Fallimento Critico: La creatura viene spinta.');
    });

    it('splits English blocks', () => {
        const html = '<p><strong>Critical Success</strong> No effect.</p><p><strong>Success</strong> The target is slowed 1.</p>'
            + '<p><strong>Failure</strong> The target is slowed 2.</p><p><strong>Critical Failure</strong> The target is paralyzed.</p>';
        expect(cleanDescriptionForDisplay(html, 'en')).toBe(
            'Critical Success: No effect.\nSuccess: The target is slowed 1.\nFailure: The target is slowed 2.\nCritical Failure: The target is paralyzed.');
    });

    it.each(['Successo Critico', 'Successo', 'Fallimento', 'Fallimento Critico', 'Critical Success', 'Success', 'Failure', 'Critical Failure'])(
        'adds only missing punctuation to %s headings', label => {
            expect(cleanDescriptionForDisplay(`${label} Effect.`)).toBe(`${label}: Effect.`);
            for (const punctuation of [':', '.']) {
                const text = `Intro. ${label}${punctuation} Effect.`;
                const expected = `Intro.\n${label}${punctuation} Effect.`;
                expect(cleanDescriptionForDisplay(text)).toBe(expected);
                expect(cleanDescriptionForDisplay(expected)).toBe(expected);
            }
        });

    it('leaves punctuated references in prose unchanged', () => {
        expect(cleanDescriptionForDisplay('On a Success: The target moves. Con un Successo Critico: Nulla accade.'))
            .toBe('On a Success: The target moves. Con un Successo Critico: Nulla accade.');
    });

    it('does not split running prose', () => {
        expect(cleanDescriptionForDisplay('<p>In caso di successo, il bersaglio è Prono. Con un Successo Critico, nulla.</p>', 'it'))
            .toBe('In caso di successo, il bersaglio è Prono. Con un Successo Critico, nulla.');
        expect(cleanDescriptionForDisplay('<p>On a Success The target moves, on a success you win.</p>', 'en'))
            .toBe('On a Success The target moves, on a success you win.');
    });
});

describe('rank/level-dependent @Damage formulas (QA-N2 N2-1, Acid Splash)', () => {
    const acid = 'the target also takes @Damage[(ceil(@item.level/2))[persistent,acid]] damage.';
    it('never shows the raw formula', () => {
        const en = parsePF2EAnnotations(acid, 'en');
        const it = parsePF2EAnnotations(acid, 'it');
        expect(en).toBe("the target also takes half the spell's rank (rounded up) persistent acid damage.");
        expect(it).toBe("the target also takes metà del grado dell'incantesimo (arrotondato per eccesso) danni persistenti da acido.");
        for (const text of [en, it]) expect(text).not.toMatch(/@item|ceil\(|\(\(/);
    });
    it('handles bare and multiplied rank/level formulas', () => {
        expect(parsePF2EAnnotations('@Damage[@item.level[fire]]', 'en')).toBe("the spell's rank fire");
        expect(parsePF2EAnnotations('@Damage[5*@item.level[void]]', 'en')).toBe("5 × the spell's rank void");
        expect(parsePF2EAnnotations('@Damage[floor(@actor.level/2)[fire]]', 'en')).toBe('half your level (rounded down) fire');
        expect(parsePF2EAnnotations('@Damage[2d6[fire]]', 'en')).toBe('2d6 fire');
    });
});

describe('inline roll commands [[/r]] [[/gmr]] [[/br]] (QA-N1, Deep Lore)', () => {
    it('shows the label when present', () => {
        expect(cleanDescriptionForDisplay('lasts [[/r 1d4 #rounds]]{1d4 rounds}.')).toBe('lasts 1d4 rounds.');
        expect(cleanDescriptionForDisplay('dura [[/gmr 1d4 #rounds]]{1d4 round}.', 'it')).toBe('dura 1d4 round.');
        expect(cleanDescriptionForDisplay('[[/br 2d4 #hours]]{2d4 ore}', 'it')).toBe('2d4 ore');
    });

    it('shows the formula (plus time unit) without a label', () => {
        expect(cleanDescriptionForDisplay('for [[/r 1d4]] rounds')).toBe('for 1d4 rounds');
        expect(cleanDescriptionForDisplay('for [[/gmr 1d4 #rounds]]')).toBe('for 1d4 rounds');
        expect(cleanDescriptionForDisplay('per [[/gmr 1d4 #rounds]]', 'it')).toBe('per 1d4 round');
        expect(cleanDescriptionForDisplay('per [[/r 2d4 #hours]]', 'it')).toBe('per 2d4 ore');
        expect(cleanDescriptionForDisplay('[[/r {1d20+6}#Counteract Check]]')).toBe('1d20+6');
        expect(cleanDescriptionForDisplay('[[/r 1D4+1 #Days]]')).toBe('1D4+1 days');
    });

    it('leaves no inline command markup in stripHtml either', () => {
        expect(stripHtml('<p>[[/r 1d4 #rounds]]{1d4 round} e [[/act seek]]</p>')).toBe('1d4 round e Seek');
    });

    it.each(['en', 'it'] as const)('no "[[/" is left in any spell description (%s)', language => {
        const leftovers: string[] = [];
        for (const spell of getSpells()) {
            const raw = language === 'it' ? spell.rawDescriptionIt : spell.rawDescription;
            if (!raw) continue;
            const cleaned = cleanDescriptionForDisplay(raw, language);
            if (/\[\[|\]\]/.test(cleaned)) leftovers.push(spell.name);
        }
        expect(leftovers).toEqual([]);
    });
});

describe('@Template / @Check explicit "type:" forms and duplicated save words', () => {
    it.each([
        ['en', '@Template[type:burst|distance:120]', '120-foot burst'],
        ['it', '@Template[type:burst|distance:120]', 'esplosione di 36 m'],
        ['en', '@Template[burst|distance:10]', '10-foot burst'],
        ['it', '@Template[type:cone|distance:30]', 'cono di 9 m'],
        ['it', '@Template[cube|distance:5]', 'cubo di 1,5 m'],
        // width:/direction: are options, never the shape
        ['en', '@Template[line|distance:60|width:10]', '60-foot line'],
    ] as const)('%s: %s -> %s', (language, input, expected) => {
        expect(cleanDescriptionForDisplay(input, language)).toBe(expected);
        expect(stripHtml(input, language === 'it')).toBe(expected);
    });

    // B539: «in un linea» (Scatto Fulmineo): la forma è femminile in IT, l'articolo davanti al segnaposto va accordato
    it.each([
        ['it', 'Ti proietti in avanti in un @Template[line|distance:30]. Puoi', 'Ti proietti in avanti in una linea di 9 m. Puoi'],
        ['it', 'in un @Template[burst|distance:20] centrato', "in un'esplosione di 6 m centrato"],
        ['it', 'Un @Template[emanation|distance:10] intorno a te', "Un'emanazione di 3 m intorno a te"],
        ['it', 'un @Template[type:burst|distance:5]', "un'esplosione di 1,5 m"],
        // forme maschili e testo già accordato non cambiano
        ['it', 'un @Template[cone|distance:30]', 'un cono di 9 m'],
        ['it', "un'@Template[burst|distance:10]", "un'esplosione di 3 m"],
        ['it', 'una @Template[line|distance:30]', 'una linea di 9 m'],
        ['en', 'a @Template[line|distance:30]', 'a 30-foot line'],
    ] as const)('articolo davanti al segnaposto (%s): %s', (language, input, expected) => {
        expect(cleanDescriptionForDisplay(input, language)).toBe(expected);
        expect(stripHtml(input, language === 'it')).toBe(expected);
    });

    // B588: l'articolo si accorda anche col nome reso (forma tradotta, oppure prima parola dell'etichetta {…})
    it.each([
        ['it', 'un @Template[cone|distance:15]', 'un cono di 4,5 m'],
        ['it', 'un @Template[burst|distance:10]', "un'esplosione di 3 m"],
        ["it", "un' @Template[cone|distance:15]", 'un cono di 4,5 m'],
        ['it', 'una @Template[emanation|distance:10]', "un'emanazione di 3 m"],
        ['it', 'un @Template[line|distance:30]', 'una linea di 9 m'],
        ['it', "in un'@Template[line|distance:30]", 'in una linea di 9 m'],
        // con etichetta: conta la prima parola dell'etichetta, non la forma
        ['it', 'in un @Template[burst|distance:10]{esplosione di 3 m} centrata', "in un'esplosione di 3 m centrata"],
        ['it', 'entro un @Template[emanation|distance:30]{emanazione di 9 m di raggio}', "entro un'emanazione di 9 m di raggio"],
        ["it", "in un'@Template[cone|distance:120]{cono di 36 m}", 'in un cono di 36 m'],
        ['it', "in un'@Template[emanation|distance:20]{raggio di 6 m}", 'in un raggio di 6 m'],
        ['it', 'in un @Template[cylinder|distance:15]{linea di 4,5 m}', 'in una linea di 4,5 m'],
        ['it', 'Un @Template[burst|distance:10]{esplosione di 3 m}', "Un'esplosione di 3 m"],
        // etichetta con nome fuori elenco o numerica: invariato
        ['it', 'in un @Template[burst|distance:10]{sfera di 3 m}', 'in un sfera di 3 m'],
        ['it', 'in un @Template[burst|distance:10]{4,5 m}', 'in un 4,5 m'],
        // l'inglese non cambia mai
        ['en', 'a @Template[burst|distance:10]{10-foot burst}', 'a 10-foot burst'],
        ['en', 'an @Template[cone|distance:15]', 'an 15-foot cone'],
    ] as const)('articolo davanti a @Template con etichetta o forma (%s): %s', (language, input, expected) => {
        expect(cleanDescriptionForDisplay(input, language)).toBe(expected);
        expect(stripHtml(input, language === 'it')).toBe(expected);
    });

    it('@Check[type:will|...] is a Will save, never a raw "type:will"', () => {
        expect(cleanDescriptionForDisplay('@Check[type:will|against:class-spell|basic]', 'en')).toBe('basic will save');
        expect(cleanDescriptionForDisplay('@Check[type:will|against:class-spell|basic]', 'it')).toBe('Tiro salvezza base su Volontà');
        // QA n240: il testo semplice (Sfoglia, anteprime) dice la CD come la vista ricca, con la maiuscola a inizio testo
        expect(stripHtml('@Check[type:will|dc:20]', true)).toBe('Tiro salvezza su Volontà CD 20');
    });

    it.each([
        // decisione utente 2026-12-04: «tiro salvezza (base) su X», maiuscola solo a inizio frase
        // (QA n240: il testo semplice coincide con la vista ricca, maiuscola a inizio testo compresa)
        ['tiro salvezza @Check[fortitude|against:exemplar] contro la CD', 'Tiro salvezza su Tempra contro la CD', 'Tiro salvezza su Tempra contro la CD'],
        ['tiro salvezza su Riflessi @Check[reflex|dc:20] contro', null, 'Tiro salvezza su Riflessi CD 20 contro'],
        ['un tiro @Check[reflex|dc:19] o la', null, 'un tiro salvezza su Riflessi CD 19 o la'],
        ['tiro salvezza @Check[will|basic] base su Volontà. Con', null, 'Tiro salvezza base su Volontà. Con'],
        ['tiro salvezza @Check[reflex|against:kineticist] su Riflessi contro', null, 'Tiro salvezza su Riflessi contro'],
        ['tiro salvezza su @Check[fortitude] Tempra.', null, 'Tiro salvezza su Tempra.'],
        ['Il bersaglio fallisce. Tiro salvezza su Tempra @Check[fortitude|dc:19] o', null, 'Il bersaglio fallisce. Tiro salvezza su Tempra CD 19 o'],
    ])('IT: no repeated save words around "%s"', (input, plain, parsed) => {
        const full = cleanDescriptionForDisplay(input, 'it');
        expect(full).toBe(parsed);
        expect(full).not.toMatch(/(\p{L}+)\s+\1(?!\p{L})/iu);
        const plainText = stripHtml(input, true);
        expect(plainText).not.toMatch(/(\p{L}+)\s+\1(?!\p{L})/iu);
        expect(plainText.match(/tiro salvezza/gi)?.length ?? 0).toBeLessThanOrEqual(1);
        if (plain) expect(plainText).toBe(plain);
    });

    it.each([
        ['con un tiro salvezza base @Check[reflex|basic], e', 'con un tiro salvezza base su Riflessi, e'],
        ['con un tiro salvezza base @Check[fortitude|against:barbarian|basic] contro la CD', 'con un tiro salvezza base su Tempra contro la CD'],
        ['subisce danni (tiro salvezza base @Check[fortitude|dc:25|basic]).', 'subisce danni (tiro salvezza base su Tempra CD 25).'],
        ['con un tiro salvezza su Riflessi base @Check[reflex|dc:25|basic].', 'con un tiro salvezza base su Riflessi CD 25.'],
    ])('IT (M1): il "base" scritto prima dell\'annotazione non e\' ripetuto: "%s"', (input, expected) => {
        const out = cleanDescriptionForDisplay(input, 'it');
        expect(out).toBe(expected);
        expect(out).not.toMatch(/base\s+(?:tiro salvezza|salvezza)|(?:tiro salvezza|salvezza)\s+base\s+(?:tiro salvezza|salvezza)/i);
    });

    it('@Check consecutivi separati da spazio diventano un elenco con virgole (M1)', () => {
        const html = '<p>@Check[fortitude|against:class-spell] @Check[reflex|against:class-spell] @Check[will|against:class-spell]</p>';
        expect(cleanDescriptionForDisplay(html, 'it')).toBe('Tiro salvezza su Tempra, tiro salvezza su Riflessi, tiro salvezza su Volontà');
        expect(cleanDescriptionForDisplay(html, 'en')).toBe('fortitude save, reflex save, will save');
        expect(cleanDescriptionForDisplay('(@Check[perception|dc:15] @Check[perception|dc:10])', 'en')).toBe('(Perception DC 15, Perception DC 10)');
    });

    it.each([
        ['tenta una prova di @Check[crafting|dc:@self.level] contro una CD', 'it', 'tenta una prova di Artigianato contro una CD'],
        ['Attempt a @Check[crafting|dc:@self.level] check', 'en', 'Attempt a Crafting check'],
        ['prova di Diplomazia @Check[diplomacy|dc:@self.level]. La CD', 'it', 'prova di Diplomazia. La CD'],
        ['una prova di @Check[performance|dc:@self.level|adjustment:2] di Esibizione per', 'it', 'una prova di Esibizione per'],
        ['a @Check[fortitude|dc:@self.level] saving throw against', 'en', 'a fortitude save against'],
    ])('M2: la CD @self.* non resta come formula grezza: "%s"', (input, language, expected) => {
        const out = cleanDescriptionForDisplay(input, language as 'en' | 'it');
        expect(out).toBe(expected);
        expect(out).not.toMatch(/@self|@actor|@item/);
    });

    it('M2: una CD formula diversa da @self/@item.badge e\' descritta a parole', () => {
        expect(cleanDescriptionForDisplay('@Check[athletics|dc:10+@actor.level]', 'en')).toBe('Athletics DC 10 + your level');
        expect(cleanDescriptionForDisplay('@Check[athletics|dc:10+@actor.level]', 'it')).not.toMatch(/@actor/);
    });

    it('EN: "a basic @Check[reflex|basic] save" does not say basic twice', () => {
        const out = cleanDescriptionForDisplay('a basic @Check[reflex|dc:20|basic] save', 'en');
        expect(out).toBe('a basic reflex save DC 20');
    });

    describe('@Check non-salvezza: mai "save" / "Tiro Salvezza"', () => {
        it.each([
            ['attempt a @Check[perception|dc:20] check', 'en', 'attempt a Perception DC 20 check'],
            ['attempt a @Check[perception|dc:20] check', 'it', 'attempt a Percezione CD 20 check'],
            ['@Check[athletics|dc:25]', 'it', 'Atletica CD 25'],
            ['@Check[athletics|dc:25]', 'en', 'Athletics DC 25'],
            ['@Check[flat|dc:5|showDC:all]', 'en', 'Flat DC 5'],
            ['@Check[flat|dc:5]', 'it', 'Prova semplice CD 5'],
            ['@Check[type:thievery|dc:20]', 'en', 'Thievery DC 20'],
            ['@Check[warfare-lore|against:perception] check', 'en', 'Warfare Lore check'],
            ['@Check[warfare-lore|dc:15]', 'it', 'Sapienza (Guerra) CD 15'],
            ['@Check[deception|defense:will] check', 'en', 'Deception check'],
            ['@Check[stealth|dc:20|basic]', 'en', 'Stealth DC 20'],
        ] as const)('%s (%s)', (input, language, expected) => {
            const out = cleanDescriptionForDisplay(input, language);
            expect(out).toBe(expected);
            expect(out).not.toMatch(/\bsave\b|salvezza/i);
        });

        it('stessa forma nel testo semplice (loader)', () => {
            expect(stripHtml('@Check[perception|dc:20] check', false)).toBe('Perception DC 20 check');
            expect(stripHtml('a @Check[perception] check against', false)).toBe('a Perception check against');
        });

        it('le salvezze restano salvezze (Tempra, Riflessi, Volontà invariati)', () => {
            expect(cleanDescriptionForDisplay('@Check[fortitude|dc:20|basic]', 'it')).toBe('Tiro salvezza base su Tempra CD 20');
        });

        it('dopo un\'etichetta «Tiro salvezza» (afflizioni) le parole non si ripetono', () => {
            const out = cleanDescriptionForDisplay('<p><strong>Tiro salvezza</strong> @Check[fortitude|dc:19]; <strong>Insorgenza</strong> 1 minuto</p>', 'it');
            expect(out).toContain('Tiro salvezza su Tempra CD 19;');
            expect(out).not.toMatch(/salvezza\s+tiro salvezza/i);
        });

        it('a inizio paragrafo o voce d\'elenco del percorso HTML la maiuscola resta (revisione #479, B2)', () => {
            const html = parsePF2EAnnotations('<p>Effetto: Bobina</p><p>@Check[reflex|dc:17|basic] contro</p><ul><li>Primo punto</li><li>@Check[will|dc:20] o</li></ul>', 'it');
            expect(html).toContain('<p>Tiro salvezza base su Riflessi CD 17 contro');
            expect(html).toContain('<li>Tiro salvezza su Volontà CD 20 o');
            expect(parsePF2EAnnotations('<p>Il bersaglio, con un @Check[will|dc:20]</p>', 'it')).toContain('con un tiro salvezza su Volontà CD 20');
            expect(cleanDescriptionForDisplay('@Check[reflex|dc:20]', 'en')).toBe('reflex save DC 20');
        });

        it.each([
            // il testo italiano nomina gia' l'abilita' / "prova" subito prima dell'annotazione: niente doppioni
            ['una prova di Inganno @Check[deception|defense:perception] contro la CD', 'una prova di Inganno contro la CD'],
            ['una prova di Atletica @Check[athletics|dc:10] riuscita', 'una prova di Atletica CD 10 riuscita'],
            // flat check = «prova semplice» (QA n240 FL13: prima era «tiro puro»); anche il vecchio «un tiro puro» diventa femminile
            ['deve superare una prova @Check[flat|dc:5] prima', 'deve superare una prova semplice CD 5 prima'],
            ['tenta una prova semplice @Check[flat|dc:5]. Con', 'tenta una prova semplice CD 5. Con'],
            ['tenta un tiro puro @Check[flat|dc:5]. Con', 'tenta una prova semplice CD 5. Con'],
            ['tenta una prova piatta @Check[flat|dc:5]. Con', 'tenta una prova semplice CD 5. Con'],
            ['Fallisci la @Check[flat|dc:11] quando', 'Fallisci la prova semplice CD 11 quando'],
            ['Fallisci il @Check[flat|dc:11] quando', 'Fallisci la prova semplice CD 11 quando'],
        ])('IT: nessuna parola ripetuta attorno a "%s"', (input, expected) => {
            expect(cleanDescriptionForDisplay(input, 'it')).toBe(expected);
            expect(stripHtml(input, true)).not.toMatch(/(?<!\p{L})(\p{L}{4,})\s+\1(?!\p{L})/iu);
        });
    });

    describe('parole ripetute da un comando o da @Damage e dal testo che li segue', () => {
        it.each([
            ['for [[/r 1d4 #rounds]] rounds.', 'en', 'for 1d4 rounds.'],
            ['per [[/r 1d4 #rounds]] round.', 'it', 'per 1d4 round.'],
            ['receiving @Damage[(3d4+3)[healing]] healing and', 'en', 'receiving 3d4+3 healing and'], // R2: il modificatore fisso resta (prima si perdeva il «+3»)
            ['take @Damage[5d6[poison]|traits:poison] poison damage and', 'en', 'take 5d6 poison damage and'],
            ['take @Damage[(@actor.level)[spirit]]{spirit damage damage equal to your level} with', 'en', 'take spirit damage equal to your level with'],
            ['to @UUID[Compendium.pf2e.actionspf2e.Item.Shove] [[/act shove statistic=deception]], @UUID[Compendium.pf2e.actionspf2e.Item.Trip] ([[/act trip statistic=deception]]) the foe', 'en', 'to Shove, Trip the foe'],
        ] as const)('%s (%s)', (input, language, expected) => {
            const out = cleanDescriptionForDisplay(input, language);
            expect(out).toBe(expected);
            expect(out).not.toMatch(/(?<!\p{L})(\p{L}{4,})\s+\1(?!\p{L})/iu);
        });

        it('testo semplice: elenco di @Damage senza etichetta mostra i tiri, non "damage damage damage"', () => {
            const list = stripHtml('<p>@Damage[4d6[acid]]</p><p>@Damage[4d6[cold]]</p><p>@Damage[4d6[fire]]</p>', false);
            expect(list).toContain('4d6 acid');
            expect(list).toContain('4d6 cold');
            expect(list).not.toMatch(/damage\s+damage/);
            expect(stripHtml('instead receiving @Damage[(3d4+3)[healing]] healing and', false)).not.toMatch(/damage healing/);
            expect(stripHtml('take @Damage[2d6[sonic]]{2d6 sonic damage} damage, plus', false)).toBe('take 2d6 sonic damage, plus');
        });
    });
});

describe('@UUID effect labels with qualifiers, "Aura:" prefix and punctuation (rich descriptions R1)', () => {
    const uuid = (name: string) => `@UUID[Compendium.pf2e.spell-effects.Item.${name}]`;

    it('translates the effect name even when it carries a trailing "(...)" qualifier, keeping the qualifier', () => {
        // "Aid" is a spell with an Italian name: the qualified form must resolve through the same lookup
        const plain = parsePF2EAnnotations(uuid('Spell Effect: Aid'), 'it');
        const qualified = parsePF2EAnnotations(uuid('Spell Effect: Aid (Bonus)'), 'it');
        expect(plain).not.toMatch(/Effetto|Aid/);
        expect(qualified).toBe(`${plain} (Bonus)`);
    });

    // Fix QA giro H (E): la parola tra parentesi che è un grado di successo si traduce con le parole dei gradi dell'app (situational.degree.*), per ogni effetto di ogni azione
    it.each([['Success', 'Successo'], ['Critical Success', 'Successo critico'], ['Failure', 'Fallimento'], ['Critical Failure', 'Fallimento critico']])('«Effect: Disarm (%s)» in italiano: l\'esito è «%s»', (en, it_) => {
        const out = parsePF2EAnnotations(uuid(`Effect: Disarm (${en})`), 'it');
        expect(out).not.toMatch(/^Effetto/);
        expect(out).toContain(`(${it_})`);
        expect(out).not.toContain(`(${en})`);
        // in inglese resta com'è
        expect(parsePF2EAnnotations(uuid(`Effect: Disarm (${en})`), 'en')).toContain(`(${en})`);
    });

    it('handles the "Aura:" prefix and leaves unknown names as written', () => {
        expect(parsePF2EAnnotations(uuid('Aura: Zzz Unknown Thing'), 'it')).toBe('Zzz Unknown Thing');
        expect(parsePF2EAnnotations(uuid('Effect: Zzz Unknown Thing (Ally)'), 'it')).toBe('Zzz Unknown Thing (Ally)');
    });

    it('removes the space a dropped inline tag leaves before punctuation, without touching normal spacing', () => {
        expect(cleanDescriptionForDisplay('<p>consente <em>Heal</em>, <strong>Armament</strong>: boon <a>x</a>. Fine (<em>see</em> this).</p>', 'en'))
            .toBe('consente Heal, Armament: boon x. Fine (see this).');
        expect(cleanDescriptionForDisplay('<p>Wait... what ? A, B and C.</p>', 'en')).toBe('Wait... what ? A, B and C.');
    });
});

describe('danni persistenti in italiano (QA giro I, riga 7)', () => {
    const ita = (s: string) => parsePF2EAnnotations(s, 'it');
    it('«@Damage[1d6[persistent,fire]] danni» diventa «1d6 danni persistenti da fuoco» (forma del glossario), senza «persistente, fuoco danni»', () => {
        expect(ita('subisce @Damage[1d6[persistent,fire]] danni.')).toBe('subisce 1d6 danni persistenti da fuoco.');
        expect(ita('subisce @Damage[2d6[persistent,bleed]] danni, poi')).toBe('subisce 2d6 danni persistenti da sanguinamento, poi');
    });
    it('il testo già tradotto per esteso non si duplica: «danni persistenti da veleno», «danni da veleno», «danni da fuoco aggiuntivi», «danni persistenti mentali»', () => {
        expect(ita('subisce @Damage[1d6[persistent,poison]] danni persistenti da veleno ed è')).toBe('subisce 1d6 danni persistenti da veleno ed è');
        expect(ita('subisce @Damage[1d6[persistent,poison]] danni da veleno (o')).toBe('subisce 1d6 danni da veleno (o');
        expect(ita('subisce @Damage[1d6[persistent,fire]] danni da fuoco aggiuntivi.')).toBe('subisce 1d6 danni da fuoco aggiuntivi.');
        expect(ita('subisce @Damage[2d6[persistent,mental]] danni persistenti mentali.')).toBe('subisce 2d6 danni persistenti mentali.');
    });
    it('«danni persistenti» senza il tipo dopo: il tipo si aggiunge', () => {
        expect(ita('subisce @Damage[1[persistent,void]] danni persistenti per 1 minuto')).toBe('subisce 1 danno persistente da vuoto per 1 minuto');
    });
    it('senza «danni» dopo l\'annotazione la forma è la stessa (seconda revisione)', () => {
        expect(ita('subisce anche @Damage[1d6[acid,persistent]].')).toBe('subisce anche 1d6 danni persistenti da acido.');
        expect(ita('più @Damage[1d6[persistent]].')).toBe('più 1d6 danni persistenti.');
        expect(ita('più @Damage[1d6[persistent]] del tipo scelto')).toBe('più 1d6 danni persistenti del tipo scelto');
    });
    it('QA L-2 residuo 4: danni non persistenti, il tipo non si ripete e l\'ordine è «N danni da <tipo>»', () => {
        expect(ita('infligge @Damage[1d8[bludgeoning]] danni; sono')).toBe('infligge 1d8 danni contundenti; sono');
        expect(ita('subisce @Damage[1d8[bludgeoning]] danni (o @Damage[2d8[bludgeoning]] danni con')).toBe('subisce 1d8 danni contundenti (o 2d8 danni contundenti con');
        // aggettivo plurale per i sei tipi che nei testi non hanno mai «da»; «da <tipo>» per gli altri
        expect(ita('@Damage[1d6[piercing]] danni, @Damage[1d6[slashing]] danni, @Damage[1d6[spirit]] danni, @Damage[1d6[sonic]] danni, @Damage[1d6[acid]] danni, @Damage[1d6[electricity]] danni'))
            .toBe('1d6 danni perforanti, 1d6 danni taglienti, 1d6 danni spirituali, 1d6 danni sonori, 1d6 danni da acido, 1d6 danni da elettricità');
        expect(ita('subisce @Damage[1[bludgeoning]] danni.')).toBe('subisce 1 danno contundente.');
        // più istanze di danno in un'annotazione: ognuna al suo posto (prima restava solo l'ultima: «5[fire],5 mentale danni»)
        expect(ita('subisce @Damage[5[fire],5[mental]] danni.')).toBe('subisce 5 danni da fuoco e 5 danni mentali.');
        expect(ita('subisce @Damage[2d6[void],(1d6)[poison]] danni (1 round)')).toBe('subisce 2d6 danni da vuoto e 1d6 danni da veleno (1 round)');
        expect(parsePF2EAnnotations('takes @Damage[5[fire],5[mental]] damage', 'en')).toBe('takes 5 fire + 5 mental damage');
        // istanza persistente + testo dopo che dice già il tipo: «persistenti» non sparisce
        expect(ita('subisce @Damage[5d6[acid],2d6[persistent,acid]|options:area-damage] danni da acido con un tiro')).toBe('subisce 5d6 danni da acido e 2d6 danni persistenti da acido con un tiro');
        // la ricerca dei tipi nel testo dopo si ferma alla fine della frase
        expect(ita('subisce @Damage[2d6[fire],1d6[cold]] danni da fuoco; se il bersaglio ha debolezza al freddo, altro')).not.toMatch(/^subisce 2d6 \+ 1d6 danni/);
        expect(ita('subisce @Damage[2d6[bludgeoning],1d6[fire]] danni contundenti e da fuoco.')).toBe('subisce 2d6 + 1d6 danni contundenti e da fuoco.');
        // con un'istanza persistente la resa resta quella del parser
        expect(ita('subisce @Damage[4d6[acid],2d6[persistent,acid]] danni')).not.toMatch(/\[/);
        // il testo dopo dice un altro tipo: il tipo dell'annotazione non sparisce
        expect(ita('subisce @Damage[2d6[cold]] danni da fuoco')).toBe('subisce 2d6 freddo danni da fuoco');
        expect(ita('subisce @Damage[6d6[fire]] danni da fuoco.')).toBe('subisce 6d6 danni da fuoco.');
        expect(ita('subisce @Damage[6d6[fire]] danni da fuoco aggiuntivi.')).toBe('subisce 6d6 danni da fuoco aggiuntivi.');
        expect(ita('subisce @Damage[2d6[mental]] danni mentali.')).toBe('subisce 2d6 danni mentali.');
        expect(ita('subisce @Damage[1[fire]] danni.')).toBe('subisce 1 danno da fuoco.');
        expect(ita('subisce @Damage[1d8[untyped]] danni.')).toBe('subisce 1d8 danni senza tipo.');
        expect(ita('subisce @Damage[5d6[slashing]] danni da una fonte d\'argento')).toBe('subisce 5d6 danni taglienti da una fonte d\'argento');
        expect(ita('subisce @Damage[2d6[fire]] danni dal calore')).toBe('subisce 2d6 danni da fuoco dal calore');
        // senza «danni» dopo, o con un tipo non dei danni: invariato
        expect(ita('infligge @Damage[1d6[fire]] più')).toBe('infligge 1d6 fuoco più');
    });
    it('tipi in ordine inverso o senza tipo', () => {
        expect(ita('subisce @Damage[1d6[acid,persistent]] danni.')).toBe('subisce 1d6 danni persistenti da acido.');
        expect(ita('subisce @Damage[1d6[fire,persistent]] danni persistenti da fuoco.')).toBe('subisce 1d6 danni persistenti da fuoco.');
        expect(ita('subisce @Damage[1d6[persistent]] danni.')).toBe('subisce 1d6 danni persistenti.');
    });
    it('in inglese si scrive «persistent fire»', () => {
        expect(parsePF2EAnnotations('takes @Damage[1d6[persistent,fire]] damage.', 'en')).toBe('takes 1d6 persistent fire damage.');
    });
});

describe('lotto R2: formule con modificatore fisso, ternary a soglie di livello, persistenti ripetuti', () => {
    const en = (s: string) => parsePF2EAnnotations(s, 'en');
    const ita = (s: string) => parsePF2EAnnotations(s, 'it');
    it('il modificatore fisso delle formule tra parentesi resta (Jaws and Claws, Spit Venom)', () => {
        expect(en('deals @Damage[(2d6+4)[piercing]] damage')).toBe('deals 2d6+4 piercing damage');
        expect(en('deals @Damage[(3d6+6)[slashing]] damage')).toBe('deals 3d6+6 slashing damage');
        expect(en('deals @Damage[(2d10-2)[poison]] damage')).toBe('deals 2d10-2 poison damage');
        expect(en('heals @Damage[(2d8+5)[healing]] Hit Points')).toContain('2d8+5');
        expect(en('@Damage[( 1d6 + 1d4 + 3 )[fire]]')).toContain('1d6+1d4+3');
        expect(ita('subisce @Damage[(2d6+4)[piercing]] danni')).toBe('subisce 2d6+4 danni perforanti');
    });
    it('senza modificatore o con variabili resta com\'era', () => {
        expect(en('@Damage[(2d6)[fire]]')).toBe('2d6 fire');
        expect(en('@Damage[(floor((@actor.level -4)/3)+2)d12[electricity]]')).toBe('2d12 electricity');
        expect(en('@Damage[(2d6+@actor.level)[fire]]')).not.toContain('+@');
    });
    it('ternary a soglie di @actor.level: il valore base, il testo dopo dice quando cresce (Acrid Barrage)', () => {
        expect(en('@Damage[ternary(gte(@actor.level, 18), 7, ternary(gte(@actor.level, 15), 6, 5))d6[acid]] damage')).toBe('5d6 acid damage');
        expect(en('@Damage[(ternary(gte(@actor.level,20),7,6))[piercing]]')).toBe('6 piercing');
        expect(en('@Damage[(ternary(gte(@actor.level, 20), 5, 4)d10+9)[bludgeoning]]')).toBe('4d10+9 bludgeoning');
        expect(ita('subisce @Damage[ternary(gte(@actor.level, 18), 7, ternary(gte(@actor.level, 15), 6, 5))d6[acid],2d6[persistent,acid]|options:area-damage] danni')).toBe('subisce 5d6 danni da acido e 2d6 danni persistenti da acido');
    });
    it('con il livello del personaggio il ternary si valuta (la scheda lo passa): 18 → 7d6, 15 → 6d6, 14 → 5d6; senza livello il valore base', () => {
        const formula = '@Damage[ternary(gte(@actor.level, 18), 7, ternary(gte(@actor.level, 15), 6, 5))d6[acid]]';
        const at = (level?: number) => parseDamageAnnotation(formula.slice('@Damage['.length, -1), 'en', level);
        expect(at(18)).toBe('7d6 acid');
        expect(at(20)).toBe('7d6 acid');
        expect(at(15)).toBe('6d6 acid');
        expect(at(14)).toBe('5d6 acid');
        expect(at(1)).toBe('5d6 acid');
        expect(at()).toBe('5d6 acid');
        expect(parseDamageAnnotation('(ternary(gte(@actor.level, 20), 5, 4)d10+9)[bludgeoning]', 'en', 20)).toBe('5d10+9 bludgeoning');
        expect(parseDamageAnnotation('(ternary(gte(@actor.level,20),7,6))[piercing]', 'en', 12)).toBe('6 piercing');
    });
    it('i ternary di grado o di abilita\' restano a parole', () => {
        expect(en('@Damage[(ternary(gte(@item.rank,9),3,2))d8[void]]')).toMatch(/rank|9/);
        expect(en('@Damage[(ternary(gte(@item.rank,9),3,2))d8[void]]')).not.toBe('2d8 void');
    });
    it('più istanze con «danni persistenti da <tipo>» dopo: il tipo non si ripete', () => {
        expect(ita('subisce @Damage[5d6[acid],2d6[persistent,acid]] danni persistenti da acido con un tiro')).toBe('subisce 5d6 danni da acido e 2d6 danni persistenti da acido con un tiro');
        expect(ita('subisce @Damage[5d6[acid],2d6[persistent,acid]] danni persistenti da acido.')).not.toMatch(/da acido da acido/);
        expect(ita('subisce @Damage[1d6[fire],1d4[persistent,fire]] danni persistenti da fuoco.')).toBe('subisce 1d6 danni da fuoco e 1d4 danni persistenti da fuoco.');
    });
});
