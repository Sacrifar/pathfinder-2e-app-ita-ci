import { describe, expect, it } from 'vitest';
import { ancestries, backgrounds, classes } from '../data';
import { getClassFeatureByName } from '../data/classFeatures';
import { getClassFeatureDescriptionIt } from '../data/classFeatureDescriptionsIt';
import { buildLevelSections } from '../components/desktop/levelSections';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { filterSharedClassParagraphs, hasClassExceptionParagraphs, hasPerClassParagraphs } from './sharedFeatureClassFilter';

const en = (name: string) => getClassFeatureByName(name)!.description;
const itText = (name: string) => getClassFeatureDescriptionIt(name)!;
const headings = (html: string) => [...html.matchAll(/<strong>([^<]+)<\/strong>/g)].map(m => m[1]);

describe('formato 1: paragrafi `<p><strong>Classe, Classe</strong> testo</p>` separati da a capo (EN)', () => {
    it('Weapon Expertise: un Mago vede solo "Witch, Wizard"', () => {
        const text = filterSharedClassParagraphs(en('Weapon Expertise'), ['Wizard']);
        expect(headings(text)).toEqual(['Witch, Wizard']);
        expect(text).toContain('Through sheer experience');
        expect(text).not.toContain('Swashbuckler');
    });

    it('Weapon Expertise: un Druido vede la riga "Druid, Kineticist" (lista di classi che include la sua)', () => {
        expect(headings(filterSharedClassParagraphs(en('Weapon Expertise'), ['Druid']))).toEqual(['Druid, Kineticist']);
        expect(headings(filterSharedClassParagraphs(en('Weapon Expertise'), ['Kineticist']))).toEqual(['Druid, Kineticist']);
    });

    it('Expert Spellcaster / Master / Legendary: solo la classe del personaggio', () => {
        for (const name of ['Expert Spellcaster', 'Master Spellcaster', 'Legendary Spellcaster']) {
            const text = filterSharedClassParagraphs(en(name), ['Sorcerer']);
            expect(headings(text), name).toEqual(['Sorcerer']);
        }
    });

    it('Magical Fortitude, Fortitude Expertise, Perception Mastery, Weapon Mastery, Iron Will', () => {
        expect(headings(filterSharedClassParagraphs(en('Magical Fortitude'), ['Witch']))).toEqual(['Witch']);
        expect(headings(filterSharedClassParagraphs(en('Fortitude Expertise'), ['Commander']))).toEqual(['Bard, Commander, Investigator, Swashbuckler']);
        expect(headings(filterSharedClassParagraphs(en('Perception Mastery'), ['Ranger']))).toEqual(['Ranger']);
        expect(headings(filterSharedClassParagraphs(en('Weapon Mastery'), ['Guardian']))).toEqual(['Guardian']);
        expect(headings(filterSharedClassParagraphs(en('Iron Will'), ['Alchemist']))).toEqual(['Alchemist']);
    });
});

describe('formato 2: gruppi separati da <hr /> (EN e IT)', () => {
    it('Armor Mastery EN: un Guerriero non vede Barbarian e Champion', () => {
        const text = filterSharedClassParagraphs(en('Armor Mastery'), ['Fighter']);
        expect(headings(text)).toEqual(['Fighter']);
        expect(text).not.toContain('<hr');
    });

    it('Armor Mastery IT: "Campione, Comandante" per un Comandante', () => {
        const text = filterSharedClassParagraphs(itText('Armor Mastery'), ['Commander']);
        expect(headings(text)).toEqual(['Campione, Comandante']);
        expect(text).not.toContain('Barbaro');
    });

    it('Simple Weapon Expertise: due classi, un solo gruppo', () => {
        expect(headings(filterSharedClassParagraphs(en('Simple Weapon Expertise'), ['Summoner']))).toEqual(['Summoner']);
    });
});

describe('formato 3: gruppo di classe con più paragrafi e sottotitoli non di classe (Spell Repertoire)', () => {
    it.each([['Bard', 'occult'], ['Oracle', 'divine'], ['Psychic', 'conscious mind'], ['Sorcerer', 'bloodline'], ['Summoner', 'eidolon']])('EN: %s legge la regola del repertorio', (name, source) => {
        const text = filterSharedClassParagraphs(en('Spell Repertoire'), [name]);
        expect(text).not.toContain('@Localize');
        expect(text).toContain(source);
        expect(text).toContain('retrain');
    });

    it('EN: un Oracolo tiene tutto il suo gruppo (incluso "Swapping Spells") e nient\'altro', () => {
        const text = filterSharedClassParagraphs(en('Spell Repertoire'), ['Oracle']);
        expect(headings(text)).toEqual(['Oracle', 'Swapping Spells in Your Repertoire']);
    });

    it('IT: un Convocatore tiene il suo gruppo con il sottotitolo tradotto', () => {
        const text = filterSharedClassParagraphs(itText('Spell Repertoire'), ['Summoner']);
        expect(headings(text)).toEqual(['Convocatore', 'Sostituire gli Incantesimi nel Tuo Repertorio']);
        expect(text).toContain('legame');
    });
});

describe('formato 4: IT con liste di classi', () => {
    it('Weapon Expertise IT: Mago -> "Fattucchiere, Mago"', () => {
        const text = filterSharedClassParagraphs(itText('Weapon Expertise'), ['Wizard']);
        expect(headings(text)).toEqual(['Fattucchiere, Mago']);
    });

    it('Expert Spellcaster IT: Bardo; Perception Mastery IT: Tiratore dentro "Bardo, Tiratore, Canaglia"', () => {
        expect(headings(filterSharedClassParagraphs(itText('Expert Spellcaster'), ['Bard']))).toEqual(['Bardo']);
        expect(headings(filterSharedClassParagraphs(itText('Perception Mastery'), ['Gunslinger']))).toEqual(['Bardo, Tiratore, Canaglia']);
    });

    it('Magical Fortitude IT: Fattucchiere', () => {
        expect(headings(filterSharedClassParagraphs(itText('Magical Fortitude'), ['Witch']))).toEqual(['Fattucchiere']);
    });
});

describe('intro comune, personaggio multiclasse, fallback', () => {
    const intro = '<p>Testo comune a tutti.</p>';
    const body = '<p><strong>Fighter</strong> A.</p><hr /><p><strong>Rogue</strong> B.</p><hr /><p><strong>Wizard, Witch</strong> C.</p>';

    it("l'intro comune prima del primo titolo di classe resta", () => {
        const text = filterSharedClassParagraphs(intro + body, ['Rogue']);
        expect(text).toBe('<p>Testo comune a tutti.</p>\n<p><strong>Rogue</strong></p><p>B.</p>');
    });

    it('un personaggio con due classi (doppia classe) vede entrambi i gruppi, nell\'ordine del testo', () => {
        const text = filterSharedClassParagraphs(intro + body, ['Wizard', 'Fighter']);
        expect(headings(text)).toEqual(['Fighter', 'Wizard, Witch']);
        expect(text).toContain('Testo comune');
    });

    it('classe non presente tra i titoli: testo completo, ma con etichette su riga propria e gruppi separati da <hr />', () => {
        const text = filterSharedClassParagraphs(body, ['Monk']);
        expect(headings(text)).toEqual(['Fighter', 'Rogue', 'Wizard, Witch']);
        expect(text).toContain('<p><strong>Wizard, Witch</strong></p><p>C.</p>');
        expect(text.split('<hr />')).toHaveLength(3);
        const full = filterSharedClassParagraphs(en('Weapon Expertise'), ['Fighter']);
        expect(headings(full)).toEqual(headings(en('Weapon Expertise')));
        expect(full).not.toMatch(/<\/strong> [A-Za-z]/); // nessuna etichetta attaccata al testo
        expect(full.split('<hr />').length).toBe(headings(en('Weapon Expertise')).length);
    });

    it("l'etichetta di classe non resta mai inline, nemmeno nel gruppo filtrato", () => {
        expect(filterSharedClassParagraphs(en('Weapon Expertise'), ['Wizard'])).toMatch(/^<p><strong>Witch, Wizard<\/strong><\/p><p>Through sheer/);
        expect(filterSharedClassParagraphs(itText('Armor Mastery'), ['Fighter'])).toMatch(/^<p><strong>Guerriero<\/strong><\/p><p>La tua abilit/);
    });

    it('nessuna classe nota o classe indefinita: tutti i gruppi restano', () => {
        for (const names of [[], [undefined]]) expect(headings(filterSharedClassParagraphs(en('Weapon Expertise'), names))).toEqual(headings(en('Weapon Expertise')));
    });

    it('struttura diversa (un solo titolo di classe, titoli non di classe, testo senza titoli): invariato', () => {
        const single = '<p><strong>Fighter</strong> solo uno.</p>';
        expect(filterSharedClassParagraphs(single, ['Fighter'])).toBe(single);
        expect(hasPerClassParagraphs(single)).toBe(false);
        const notClasses = '<p><strong>Usage</strong> a</p><p><strong>Immanence</strong> b</p>';
        expect(filterSharedClassParagraphs(notClasses, ['Fighter'])).toBe(notClasses);
        const plain = '<p>Weapon Specialization: deal more damage.</p>';
        expect(filterSharedClassParagraphs(plain, ['Fighter'])).toBe(plain);
        expect(filterSharedClassParagraphs('', ['Fighter'])).toBe('');
    });

    it('un titolo con una parola non di classe non e\' un titolo di classe ("Druid Elementalist Adjustments")', () => {
        const html = '<p><strong>Druid Elementalist Adjustments:</strong> a</p><p><strong>Elemental Sorcerer Adjustments:</strong> b</p>';
        expect(filterSharedClassParagraphs(html, ['Druid'])).toBe(html);
    });
});

describe('formato 5: testo comune + paragrafi di eccezione di una sola classe (Reflex Expertise, Medium Armor Expertise)', () => {
    it('EN: un Mago vede solo il testo comune; un Guardiano anche il suo paragrafo', () => {
        const wizard = filterSharedClassParagraphs(en('Reflex Expertise'), ['Wizard']);
        expect(wizard).toContain("You've developed a knack for dodging danger");
        expect(headings(wizard)).toEqual([]);
        expect(wizard).not.toContain('Guardian');
        const guardian = filterSharedClassParagraphs(en('Reflex Expertise'), ['Guardian']);
        expect(guardian).toContain("You've developed a knack");
        expect(headings(guardian)).toEqual(['Guardian']);
        expect(guardian).toContain('<p><strong>Guardian</strong></p><p>Even in the heaviest of armors');
    });

    it('IT: Ranger/Taumaturgo senza paragrafo "Inventore"; Inventore con il suo', () => {
        for (const cls of ['Ranger', 'Thaumaturge']) {
            const text = filterSharedClassParagraphs(itText('Medium Armor Expertise'), [cls]);
            expect(text, cls).toContain('Hai imparato a difenderti meglio');
            expect(text, cls).not.toContain('Inventore');
        }
        const inventor = filterSharedClassParagraphs(itText('Medium Armor Expertise'), ['Inventor']);
        expect(headings(inventor)).toEqual(['Inventore']);
        expect(inventor).toContain('Hai imparato a difenderti meglio');
        expect(headings(filterSharedClassParagraphs(itText('Reflex Expertise'), ['Guardian']))).toEqual(['Guardiano']);
        expect(headings(filterSharedClassParagraphs(itText('Reflex Expertise'), ['Bard']))).toEqual([]);
    });

    it('senza classe nota il testo resta intero; hasClassExceptionParagraphs distingue i due formati', () => {
        expect(filterSharedClassParagraphs(en('Reflex Expertise'), [])).toBe(en('Reflex Expertise'));
        expect(hasClassExceptionParagraphs(en('Reflex Expertise'))).toBe(true);
        expect(hasClassExceptionParagraphs(en('Weapon Expertise'))).toBe(false);
        expect(hasPerClassParagraphs(en('Reflex Expertise'))).toBe(false);
    });

    it('le card del Mago e dell\'Inventore (livello 7) mostrano il paragrafo giusto, in EN e IT', () => {
        const human = ancestries.find(a => a.name === 'Human')!.id;
        const cardOf = (cls: string, language: 'en' | 'it', name: string) => {
            const ch = recalculateCharacter({ ...createEmptyCharacter(), level: 13, ancestryId: human, classId: classes.find(c => c.name === cls)!.id });
            return buildLevelSections({
                character: ch, t: (key: string) => key, language, getName: (entity: { name: string }) => entity.name, choiceSummary: () => '',
                ancestryName: '', className: '', secondaryClassName: null, backgroundName: '', heritageName: '', selectedAncestry: ancestries.find(a => a.id === ch.ancestryId),
                selectedBackground: backgrounds.find(b => b.id === ch.backgroundId), selectedClass: classes.find(c => c.id === ch.classId), onOpenSelection: () => { }, openChoiceModal: () => { },
            } as never).flatMap(s => s.choices).find(c => c.id.startsWith(`classFeature-${name}-`))?.description;
        };
        const wizardReflex = cardOf('Wizard', 'it', 'Reflex Expertise')!;
        expect(wizardReflex).toContain('Hai sviluppato un talento');
        expect(wizardReflex).not.toContain('Guardiano');
        const inventorMedium = cardOf('Inventor', 'en', 'Medium Armor Expertise');
        if (inventorMedium) expect(headings(inventorMedium)).toEqual(['Inventor']);
        const rangerMedium = cardOf('Ranger', 'en', 'Medium Armor Expertise');
        if (rangerMedium) expect(rangerMedium).not.toContain('Inventor');
    });
});

describe('scheda: le card dei privilegi di classe usano solo il paragrafo della propria classe', () => {
    const human = ancestries.find(a => a.name === 'Human')!.id;
    const build = (ch: Character, language: 'en' | 'it') => buildLevelSections({
        character: ch, t: (key: string) => key, language, getName: (entity: { name: string }) => entity.name, choiceSummary: () => '',
        ancestryName: '', className: '', secondaryClassName: null, backgroundName: '', heritageName: '',
        selectedAncestry: ancestries.find(a => a.id === ch.ancestryId), selectedBackground: backgrounds.find(b => b.id === ch.backgroundId),
        selectedClass: classes.find(c => c.id === ch.classId), onSelectedClassChange: undefined,
        onOpenSelection: () => { }, openChoiceModal: () => { },
    } as unknown as Parameters<typeof buildLevelSections>[0]);
    const card = (ch: Character, language: 'en' | 'it', name: string) => build(ch, language).flatMap(s => s.choices).find(c => c.id.startsWith(`classFeature-${name}-`))?.description;
    const wizard = (): Character => recalculateCharacter({ ...createEmptyCharacter(), level: 7, ancestryId: human, classId: classes.find(c => c.name === 'Wizard')!.id });

    it('Mago EN: Weapon Expertise e Expert Spellcaster ristretti al Mago', () => {
        expect(headings(card(wizard(), 'en', 'Weapon Expertise')!)).toEqual(['Witch, Wizard']);
        expect(headings(card(wizard(), 'en', 'Expert Spellcaster')!)).toEqual(['Wizard']);
    });

    it('Mago IT: stessi privilegi in italiano', () => {
        expect(headings(card(wizard(), 'it', 'Weapon Expertise')!)).toEqual(['Fattucchiere, Mago']);
        expect(headings(card(wizard(), 'it', 'Expert Spellcaster')!)).toEqual(['Mago']);
    });

    it('doppia classe Mago + Bardo: entrambi i paragrafi di Expert Spellcaster', () => {
        const ch = recalculateCharacter({ ...wizard(), secondaryClassId: classes.find(c => c.name === 'Bard')!.id, variantRules: { ...createEmptyCharacter().variantRules, dualClass: true } });
        expect(headings(card(ch, 'en', 'Expert Spellcaster')!)).toEqual(['Bard', 'Wizard']);
    });

    it('Investigatore, Campione, Ranger, Spadaccino L13: Weapon Mastery mostra il solo testo corretto in EN e IT (MEDIUM-3 QA v8)', () => {
        for (const cls of ['Investigator', 'Champion', 'Ranger', 'Swashbuckler']) {
            const ch = recalculateCharacter({ ...createEmptyCharacter(), level: 13, ancestryId: human, classId: classes.find(c => c.name === cls)!.id });
            const enText = card(ch, 'en', 'Weapon Mastery')!;
            const itTextCard = card(ch, 'it', 'Weapon Mastery')!;
            expect(enText, cls).toContain('You fully understand your weapons');
            expect(headings(enText), cls).toEqual([]);
            expect(headings(itTextCard), cls).toHaveLength(1);
            expect(itTextCard, cls).toContain('maestro');
            expect(itTextCard, cls).not.toContain('Barbaro');
        }
    });

    it('scansione: nessuna classe x livello 20 x lingua mostra più di un gruppo di classe in un privilegio (nessun fallback)', () => {
        const offenders: string[] = [];
        for (const language of ['en', 'it'] as const) {
            for (const c of classes) {
                const ch = recalculateCharacter({ ...createEmptyCharacter(), level: 20, ancestryId: human, classId: c.id });
                for (const section of build(ch, language)) {
                    for (const choice of section.choices) {
                        if (choice.type !== 'classFeature' || !choice.description) continue;
                        if (hasPerClassParagraphs(choice.description) && headings(choice.description).length > 0 && /<hr/.test(choice.description)) offenders.push(`${language} ${c.name} ${choice.id}`);
                    }
                }
            }
        }
        expect(offenders).toEqual([]);
    });

    it('un privilegio senza struttura per classe resta intero', () => {
        const ch = recalculateCharacter({ ...createEmptyCharacter(), level: 7, ancestryId: human, classId: classes.find(c => c.name === 'Fighter')!.id });
        const text = card(ch, 'en', 'Weapon Specialization');
        expect(text).toBe(getClassFeatureByName('Weapon Specialization')!.description);
    });
});

describe('dataset: tutti i privilegi condivisi con paragrafi per classe', () => {
    const SHARED = ['Armor Mastery', 'Expert Spellcaster', 'Fortitude Expertise', 'Iron Will', 'Legendary Spellcaster', 'Magical Fortitude',
        'Master Spellcaster', 'Perception Mastery', 'Simple Weapon Expertise', 'Spell Repertoire', 'Weapon Expertise', 'Weapon Mastery'];
    const headingClasses = (html: string) => headings(html).filter(h => !/\s(in|Your|Spells)\s/.test(h));

    it('i 12 privilegi noti sono riconosciuti in EN e, se tradotti, anche in IT', () => {
        for (const name of SHARED) {
            expect(hasPerClassParagraphs(en(name)), `EN ${name}`).toBe(true);
            const it = getClassFeatureDescriptionIt(name);
            if (it) expect(hasPerClassParagraphs(it), `IT ${name}`).toBe(true);
        }
    });

    it('per ogni classe elencata il risultato non e\' vuoto, e piu\' corto del testo completo, in EN e IT', () => {
        for (const name of SHARED) {
            const classesListed = headingClasses(en(name));
            for (const text of [en(name), getClassFeatureDescriptionIt(name)]) {
                if (!text) continue;
                for (const cls of classes.map(c => c.name)) {
                    const out = filterSharedClassParagraphs(text, [cls]);
                    if (headings(out).length === headings(text).length) continue; // classe non elencata: fallback (testo completo)
                    expect(out.length, `${name}/${cls}`).toBeLessThan(text.length);
                    expect(out.length, `${name}/${cls}`).toBeGreaterThan(50);
                }
            }
            expect(classesListed.length).toBeGreaterThanOrEqual(2);
        }
    });

    it('i privilegi senza paragrafi per classe non sono toccati (Vigilant Senses, Weapon Specialization, Evasion...)', () => {
        for (const name of ['Weapon Specialization', 'Greater Weapon Specialization', 'Vigilant Senses', 'Evasion', 'Juggernaut', 'Lightning Reflexes', 'Great Fortitude']) {
            const feature = getClassFeatureByName(name);
            if (!feature) continue;
            expect(filterSharedClassParagraphs(feature.description, ['Fighter', 'Rogue']), name).toBe(feature.description);
        }
    });
});
