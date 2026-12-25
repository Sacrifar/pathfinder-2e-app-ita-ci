/**
 * QA giro I-3 (3d): nelle descrizioni italiane del loader (Sfoglia) il rimando a un oggetto-effetto («@UUID[...Item.Effect: Blood-Drinker Blade]») usciva col nome
 * inglese («Effect: Blood-Drinker Blade»): `cleanUuidReferences` (loader) non traduceva i prefissi che il parser ricco traduce («Effetto: …»).
 * Stessa lezione dei persistenti (docs/lezioni/test-tipi-lint.md): una regola di resa va in tutti i percorsi.
 */
import { describe, expect, it } from 'vitest';
import * as L from '../data/pf2e-loader';
import { parsePF2EAnnotations, parseUUIDAnnotation, resolveJournalPageLinks } from './pf2eAnnotationParser';

type Voce = { name: string; descriptionIt?: string };
const RESIDUO = /(?:^|[\s>(])(?:Spell Effect|Effect|Stance):\s*[A-Z]/g;

describe('percorsi lunghi dei rimandi (parseUUIDAnnotation)', () => {
    it('il nome è ciò che segue «.Item.»: cartelle nel percorso, backslash e punti nel nome', () => {
        expect(parseUUIDAnnotation('Compendium.pf2e.equipment-effects.Item.Effect: Blood-Drinker Blade', 'it')).toBe('Lama Succhiasangue');
        expect(parseUUIDAnnotation('Compendium.pf2e.equipment-effects.Cartella.Item.Effect: Blood-Drinker Blade', 'it')).toBe('Lama Succhiasangue');
        expect(parseUUIDAnnotation('Compendium.pf2e.equipment-effects.Item.Effect: Blood\\-Drinker Blade', 'it')).toBe('Lama Succhiasangue');
        expect(parseUUIDAnnotation('Compendium.pf2e.equipment-effects.Item.Effect: Blood-Drinker Blade', 'en')).toBe('Effect: Blood-Drinker Blade');
    });
});

describe('nome del rimando nella descrizione del loader (Sfoglia)', () => {
    it('«A Little Bird Told Me...» (il nome finisce con «...»): il nome non sparisce, in IT è tradotto', () => {
        const html = '<p>Vedi @UUID[Compendium.pf2e.feats-srd.Item.A Little Bird Told Me...] e basta.</p>';
        // `stripHtml` è il percorso del loader (le descrizioni di Sfoglia: `cleanUuidReferences`); `cleanDescriptionForDisplay` quello del parser ricco
        expect(L.stripHtml(html, true)).toContain("Me l'ha Detto un Uccellino...");
        expect(L.stripHtml(html, false)).toContain('A Little Bird Told Me...');
        expect(L.cleanDescriptionForDisplay(html, 'it')).toContain("Me l'ha Detto un Uccellino...");
    });
});

describe('rimandi ai diari (JournalEntryPage) senza etichetta: mai un id nel testo', () => {
    const J = 'Compendium.pf2e.journals.JournalEntry.vx5FGEG34AxI2dow.JournalEntryPage';
    const html = `Vedi @UUID[${J}.Jkl5KOZih7MoMqAJ#quick-alchemy-benefits] per i dettagli, e @UUID[${J}.lVDaKaD2XM8hLd9v] fine. Con etichetta: @UUID[${J}.O9P1YgtiCgHlPNp5]{Pirate}.`;
    const attesa = 'Vedi quick alchemy benefits per i dettagli, e fine. Con etichetta: Pirate.';
    it('parser ricco, IT e EN: l\'ancora leggibile, senza ancora il rimando sparisce (niente spazi doppi), l\'etichetta vince', () => {
        expect(parsePF2EAnnotations(html, 'it')).toBe(attesa);
        expect(parsePF2EAnnotations(html, 'en')).toBe(attesa);
    });
    it('loader (stripHtml, Sfoglia), IT e EN: lo stesso', () => {
        expect(L.stripHtml(html, true)).toBe(attesa);
        expect(L.stripHtml(html, false)).toBe(attesa);
    });
});

describe('effetto con il qualificatore «(Move)»: il tratto Move è «Movimento»', () => {
    it('«Effect: Ghosts in the Storm (Move)»: nome tradotto e qualificatore in italiano, mai «Move» a schermo', () => {
        const uuid = 'Compendium.pf2e.feat-effects.Item.Effect: Ghosts in the Storm (Move)';
        const it = parseUUIDAnnotation(uuid, 'it');
        expect(it).toMatch(/^(?!Effetto).+ \(Movimento\)$/);
        expect(it).not.toMatch(/Move|Ghosts/);
        expect(parseUUIDAnnotation(uuid, 'en')).toBe('Effect: Ghosts in the Storm (Move)');
    });
});

describe('effetto di un oggetto con gradi: il nome base si traduce dall\'oggetto («Effect: Sulfur Bomb», QA I-4 2c)', () => {
    const E = 'Compendium.pf2e.equipment-effects.Item.Effect:';
    it('parser: «Effetto: Bomba di Zolfo» (senza il grado), con qualificatore e altri oggetti con gradi', () => {
        expect(parseUUIDAnnotation(`${E} Sulfur Bomb`, 'it')).toBe('Bomba di Zolfo');
        expect(parseUUIDAnnotation(`${E} Antidote`, 'it')).toBe('Antidoto');
        expect(parseUUIDAnnotation(`${E} Sulfur Bomb`, 'en')).toBe(`Effect: Sulfur Bomb`);
    });
    it('suffissi « - Armor / Weapon / Melee Weapon / Ranged Weapon»: oggetto tradotto per ripiego + Armatura / Arma / Arma da Mischia / Arma a Distanza', () => {
        expect(parseUUIDAnnotation(`${E} Clay Sphere - Armor`, 'it')).toBe("Sfera d'Argilla - Armatura");
        expect(parseUUIDAnnotation(`${E} Clay Sphere - Weapon`, 'it')).toBe("Sfera d'Argilla - Arma");
        expect(parseUUIDAnnotation(`${E} Beastmaster's Sigil - Melee Weapon`, 'it')).toBe('Sigillo del Signore delle Bestie - Arma da Mischia');
        expect(parseUUIDAnnotation(`${E} Beastmaster's Sigil - Ranged Weapon`, 'it')).toBe('Sigillo del Signore delle Bestie - Arma a Distanza');
        // oggetto senza traduzione: resta tutto com'era (niente testo misto)
        expect(parseUUIDAnnotation(`${E} Zzz Inesistente - Armor`, 'it')).toBe('Zzz Inesistente - Armor');
        expect(parseUUIDAnnotation(`${E} Clay Sphere - Armor`, 'en')).toBe('Effect: Clay Sphere - Armor');
    });
    it('Bomba di Zolfo (Inferiore), nel loader e nel parser ricco: «Effetto: Bomba di Zolfo»', () => {
        const d = [...L.getWeapons(), ...L.getGear()].find(x => x.name === 'Sulfur Bomb (Lesser)')?.descriptionIt ?? '';
        // il collegamento in coda è da solo: sparisce
        expect(d).toMatch(/per 1 minuto\.$/);
        expect(d).not.toContain('Sulfur Bomb');
    });
});

describe('rimandi ai diari: paragrafi vuoti, parola ripetuta, Munitions Machinist', () => {
    const J = 'Compendium.pf2e.journals.JournalEntry.vx5FGEG34AxI2dow.JournalEntryPage';
    it('un rimando senza ancora solo nel suo paragrafo non lascia un <p> vuoto (parser e loader)', () => {
        const html = `<p>Prima</p><p>@UUID[${J}.lVDaKaD2XM8hLd9v]</p><p>Dopo</p>`;
        expect(resolveJournalPageLinks(html)).toBe('<p>Prima</p><p>Dopo</p>');
        expect(L.stripHtml(html, true)).not.toMatch(/\n\s*\n\s*\n/);
        expect(parsePF2EAnnotations(html, 'it')).not.toContain('<p></p>');
    });
    it('l\'ancora resa non ripete la parola che segue («quick alchemy benefits» + «benefits»)', () => {
        expect(resolveJournalPageLinks(`Ottieni @UUID[${J}.Jkl5KOZih7MoMqAJ#quick-alchemy-benefits] benefits, creando`)).toBe('Ottieni quick alchemy benefits, creando');
        expect(L.stripHtml(`Ottieni @UUID[${J}.Jkl5KOZih7MoMqAJ#quick-alchemy-benefits] benefits, creando`, false)).toBe('Ottieni quick alchemy benefits, creando');
    });
    it('Munitions Machinist: «Quick Alchemy» / «Alchimia Rapida» al posto dell\'ancora', () => {
        const f = L.getFeats().find(x => x.name === 'Munitions Machinist')!;
        expect(f.description).toContain('Quick Alchemy benefits');
        expect(f.description).not.toMatch(/alchemy benefits benefits/i);
        expect(f.descriptionIt).toContain('Ottieni i benefici di Alchimia Rapida');
        expect(f.descriptionIt).not.toContain('quick alchemy benefits');
    });
});

describe('rimandi agli oggetti-effetto nelle descrizioni italiane del loader', () => {
    it('Lama Succhiasangue (base e Superiore): «Effetto: Lama Succhiasangue»', () => {
        const gear = [...L.getWeapons(), ...L.getGear()] as Voce[];
        for (const n of ['Blood-Drinker Blade', 'Blood-Drinker Blade (Greater)']) {
            const d = gear.find(x => x.name === n)?.descriptionIt ?? '';
            expect(d, n).not.toBe('');
            expect(d, n).not.toContain('Effetto: Lama');
            expect(d, n).not.toContain('Effect: Blood-Drinker');
        }
    });
    it('nessuna descrizione di nessuna categoria ha un prefisso «Effect:»/«Spell Effect:»/«Stance:» inglese', () => {
        const categorie: Record<string, Voce[]> = {
            talenti: L.getFeats(), incantesimi: L.getSpells(), oggetti: L.getGear(), armi: L.getWeapons(), armature: L.getArmor(), scudi: L.getShields(),
            azioni: L.getActions(), condizioni: L.getConditions(), stirpi: L.getAncestries(), eredita: L.getHeritages(), classi: L.getClasses(), background: L.getBackgrounds(),
        };
        const residui = Object.entries(categorie).flatMap(([k, list]) => list.flatMap(x => (x.descriptionIt ?? '').match(RESIDUO)?.map(m => `${k}:${x.name}:${m.trim()}`) ?? []));
        expect(residui.slice(0, 5)).toEqual([]);
    });
    it('armi e oggetti: nessuna intestazione inglese («Activate», «Frequency», «Trigger», «Requirements») nelle descrizioni italiane', () => {
        const voci = [...L.getWeapons(), ...L.getGear(), ...L.getArmor(), ...L.getShields()] as Voce[];
        const RE = /(?:^|\s)(?:Activate|Frequency|Trigger|Requirements|Effect|Prerequisites)(?:\s|:|—)/g;
        const residui = voci.flatMap(x => (x.descriptionIt ?? '').match(RE)?.map(m => `${x.name}:${m.trim()}`) ?? []);
        expect(residui.slice(0, 5)).toEqual([]);
    });
});
