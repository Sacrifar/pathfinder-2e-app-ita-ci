import { describe, it, expect } from 'vitest';
import { FORMER_TRAIT_IT, formatTraitLabel, localizeTrait, TRAIT_IT } from './traitLabel';
import { it as itDict } from '../i18n/it';
import { getArmor, getGear, getShields, getWeapons } from '../data/pf2e-loader';

/** Tratti d'arma dei dati senza voce italiana, tenuti così di proposito: nomi di ascendenze, che nell'app restano nomi propri (`translations.ts`: «Kholo» → «Kholo», «Tripkee» → «Tripkee»). */
const UNTRANSLATED_WEAPON_TRAITS: Record<string, string> = {
    tripkee: 'nome di ascendenza (nome proprio, come «Kholo» e «Azarketi» altrove)', azarketi: 'nome di ascendenza (nome proprio)', conrasu: 'nome di ascendenza (nome proprio)',
    vanara: 'nome di ascendenza (nome proprio)', kholo: 'nome di ascendenza (nome proprio)', ghoran: 'nome di ascendenza (nome proprio)', vishkanya: 'nome di ascendenza (nome proprio)',
    geniekin: 'famiglia di ascendenze (nome proprio)',
};

describe('tratti d\'arma dei dati: lista chiusa (fix QA L)', () => {
    const dataSlugs = [...new Set(getWeapons().flatMap(w => w.traits ?? []).map(slug => slug.replace(/-(?:d\d+|\d+|[pbs])$/, '')))];
    const hasEntry = (slug: string) => !!TRAIT_IT[slug] || !!itDict[`traits.${slug}`];

    it('ogni tratto d\'arma dei dati ha una voce italiana (TRAIT_IT o traits.* di it.ts) o una voce motivata in UNTRANSLATED_WEAPON_TRAITS', () => {
        const missing = dataSlugs.filter(slug => !hasEntry(slug) && !(slug in UNTRANSLATED_WEAPON_TRAITS)).sort();
        expect(missing, `tratti d'arma senza nome italiano (aggiungili a TRAIT_IT o, con il motivo, a UNTRANSLATED_WEAPON_TRAITS):\n${missing.join(', ')}`).toEqual([]);
    });

    it('le voci di UNTRANSLATED_WEAPON_TRAITS servono ancora (nei dati e ancora senza voce)', () => {
        for (const [slug, motivo] of Object.entries(UNTRANSLATED_WEAPON_TRAITS)) {
            expect(motivo.length, slug).toBeGreaterThan(10);
            expect(dataSlugs.includes(slug), `${slug}: non più nei dati`).toBe(true);
            expect(hasEntry(slug), `${slug}: ora ha una voce, togli la voce dalla lista`).toBe(false);
        }
    });

    it('i dieci tratti di QA L hanno il nome italiano', () => {
        const labels = ['fatal-aim', 'ranged-trip', 'relic', 'inhaled', 'cobbled', 'recovery', 'double-barrel', 'clockwork', 'injection', 'resonant'].map(s => localizeTrait(s, 'it'));
        expect(labels).toEqual(['Mira fatale', 'Sbilanciare a distanza', 'Reliquia', 'Inalato', 'Raffazzonata', 'Ripresa', 'Doppia canna', 'A orologeria', 'Iniezione', 'Risonante']);
        expect(localizeTrait('fatal-aim-d12', 'it')).toBe('Mira fatale d12');
        // gli altri nove della seconda tornata
        expect(['shadow', 'extradimensional', 'tech', 'vehicular', 'climbing', 'training', 'infused', 'versatile-spirit', 'versatile-vitality'].map(s => localizeTrait(s, 'it')))
            .toEqual(['Ombra', 'Extradimensionale', 'Tecnologico', 'Veicolare', 'Da scalata', 'Addestramento', 'Infuso', 'Versatile spirituale', 'Versatile vitale']);
    });
});

/**
 * Tratti di oggetti, armature e scudi dei dati lasciati senza nome italiano di proposito (lotto L3: gli altri 47 sono tradotti, docs/report/lotto-l3-testi.md).
 * Lista chiusa: un tratto nuovo senza voce fa fallire il test; quando se ne traduce uno si toglie da qui.
 */
const UNTRANSLATED_ITEM_TRAITS = new Set([
    'saggorak', // nome di materiale/luogo, resta invariato (decisione del coordinatore, lotto L3)
]);

describe('tratti degli oggetti dei dati: lista chiusa (QA L-2)', () => {
    // Chiedi al formattatore la chiave che cerca davvero: il Klar ha due parametri di danno.
    const baseSlug = (slug: string) => {
        let key = slug;
        formatTraitLabel(slug, base => { key = base; return undefined; }, 'it');
        return key;
    };
    const itemSlugs = [...new Set(([...getGear(), ...getArmor(), ...getShields()] as Array<{ traits?: string[] }>)
        .flatMap(i => i.traits ?? []).map(baseSlug))];
    const hasEntry = (slug: string) => !!TRAIT_IT[slug] || !!itDict[`traits.${slug}`];

    it('ogni tratto di oggetto ha una voce italiana o sta nella lista dei DA TRADURRE', () => {
        const missing = itemSlugs.filter(slug => !hasEntry(slug) && !UNTRANSLATED_ITEM_TRAITS.has(slug)).sort();
        expect(missing, `tratti di oggetti senza nome italiano (aggiungili a TRAIT_IT o a UNTRANSLATED_ITEM_TRAITS):\n${missing.join(', ')}`).toEqual([]);
    });

    it('la lista dei DA TRADURRE non ha voci morte (tratto sparito dai dati o ormai tradotto)', () => {
        const dead = [...UNTRANSLATED_ITEM_TRAITS].filter(slug => !itemSlugs.includes(slug) || hasEntry(slug));
        expect(dead, `voci da togliere da UNTRANSLATED_ITEM_TRAITS: ${dead.join(', ')}`).toEqual([]);
    });

    it('Mutageno: il tratto del Mutageno Applereed è italiano', () => {
        expect(localizeTrait('mutagen', 'it')).toBe('Mutageno');
        expect(localizeTrait('ingested', 'it')).toBe('Ingerito');
    });
});

describe('tratto concussive (un solo nome: «Concussivo», non «Contundente» che è il tipo di danno)', () => {
    it('la carta di un\'arma da fuoco con il tratto lo mostra «Concussivo» in italiano e mai «Contundente»', () => {
        const firearm = getWeapons().find(w => w.group === 'firearm' && (w.traits ?? []).includes('concussive'));
        expect(firearm, 'esiste un\'arma da fuoco concussive nei dati').toBeTruthy();
        const labels = (firearm!.traits ?? []).map(slug => localizeTrait(slug, 'it'));
        expect(labels).toContain('Concussiva');
        expect(labels).not.toContain('Contundente');
        expect(localizeTrait('concussive', 'it')).toBe('Concussiva');
        expect(['tethered', 'hampering', 'tearing'].map(slug => localizeTrait(slug, 'it'))).toEqual(['Vincolata', 'Ostacolante', 'Lacerante']);
        expect(localizeTrait('kickback', 'it')).toBe('Contraccolpo');
        // nessun tratto della stessa arma resta inglese (slug uguale all'etichetta, tranne i prestiti voluti)
        const english = (firearm!.traits ?? []).filter(slug => localizeTrait(slug, 'it').toLowerCase() === slug);
        expect(english).toEqual([]);
    });
});

describe('nomi dei tratti dopo il lotto 3b', () => {
    const slugsByName = () => {
        const byName = new Map<string, Set<string>>();
        const add = (slug: string, name: string) => byName.set(name.toLowerCase(), (byName.get(name.toLowerCase()) ?? new Set()).add(slug));
        for (const [slug, name] of Object.entries(TRAIT_IT)) add(slug, name);
        for (const [key, name] of Object.entries(itDict)) if (key.startsWith('traits.')) add(key.slice('traits.'.length), name);
        return byName;
    };

    it('due tratti diversi non hanno lo stesso nome italiano', () => {
        const shared = [...slugsByName()].filter(([, slugs]) => slugs.size > 1).map(([name, slugs]) => `${name}: ${[...slugs].sort().join(', ')}`);
        // «evocation» è la scuola di magia di prima del Remaster (resta su pochi talenti vecchi), «invocation» il tratto del Fabbro delle Rune
        expect(shared).toEqual(['invocazione: evocation, invocation']);
    });

    it('un nome vecchio porta a un tratto che esiste e non è il nome di oggi di un altro', () => {
        const byName = slugsByName();
        for (const [old, slug] of Object.entries(FORMER_TRAIT_IT)) {
            expect(TRAIT_IT[slug], old).toBeTruthy();
            expect(old, old).toBe(old.toLowerCase());
            expect([...(byName.get(old) ?? [])], old).toEqual([]);
        }
    });

    it('recupero e ripresa, focalizzato e focalizzante sono tratti distinti', () => {
        expect(['backswing', 'recovery', 'focus', 'focused'].map(slug => localizeTrait(slug, 'it'))).toEqual(['Recupero', 'Ripresa', 'Focalizzato', 'Focalizzante']);
    });
});

describe('formatTraitLabel', () => {
    it('formats plain and parametrized traits', () => {
        expect(formatTraitLabel('agile')).toBe('Agile');
        expect(formatTraitLabel('deadly-d10')).toBe('Deadly d10');
        expect(formatTraitLabel('versatile-p')).toBe('Versatile P');
        expect(formatTraitLabel('two-hand-d8')).toBe('Two-Hand d8');
        expect(formatTraitLabel('thrown-20')).toBe('Thrown 20');
    });
    it('uses translation for base', () => {
        expect(formatTraitLabel('deadly-d10', b => (b === 'deadly' ? 'Micidiale' : undefined))).toBe('Micidiale d10');
    });
});

describe('localizeTrait', () => {
    // C2 (2I, T28): in English the label, never the slug; `capitalizeEn = false` stays for who wants the slug
    it('writes the English label, and the raw slug only on request', () => {
        expect(localizeTrait('concentrate', 'en')).toBe('Concentrate');
        expect(localizeTrait('deadly-d10', 'en')).toBe('Deadly d10');
        expect(localizeTrait('deadly-d10', 'en', undefined, false)).toBe('deadly-d10');
    });
    it('translates Italian slugs and keeps parameters', () => {
        expect(localizeTrait('manipulate', 'it')).toBe('Maneggiare');
        expect(localizeTrait('downtime', 'it')).toBe('Pausa');
        expect(localizeTrait('deadly-d10', 'it')).toBe('Micidiale d10');
        expect(localizeTrait('unknown-trait', 'it')).toBe('Unknown-Trait');
    });
    it('lets t() keys override the dictionary', () => {
        expect(localizeTrait('fire', 'it', k => (k === 'traits.fire' ? 'Fuoco!' : k))).toBe('Fuoco!');
    });
    // Attacchi a distanza dei compagni (Ranged Combatant, Throw Rock): il numero è in piedi, in italiano in metri (decisione utente 2026-11-15)
    it('range increment of a companion\'s ranged attack: words and the distance unit of the language', () => {
        expect(localizeTrait('range-increment-30', 'it')).toBe('Incremento di gittata 9 m');
        expect(localizeTrait('range-increment-30', 'en')).toBe('Range Increment 30 ft');
        expect(localizeTrait('range-increment-30', 'en', undefined, false)).toBe('range-increment-30');
    });
});

describe('Swashbuckler trait names', () => {
    it('Bravado is Spavalderia and Finisher is Finalizzatore', () => {
        expect(localizeTrait('bravado', 'it')).toBe('Spavalderia');
        expect(localizeTrait('finisher', 'it')).toBe('Finalizzatore');
    });
});

describe('subtle trait', () => {
    it('is «Inavvertibile» in Italian (official wiki name, lotto 3b) and «Subtle» in English', () => {
        expect(localizeTrait('subtle', 'it')).toBe('Inavvertibile');
        expect(localizeTrait('subtle', 'en')).toBe('Subtle');
    });
});

describe('traits of the 8.7.0 ancestries', () => {
    it('translates faun, nymph, gremlin, fadrim and lineage in Italian and writes the English label', () => {
        expect(localizeTrait('faun', 'it')).toBe('Fauno');
        expect(localizeTrait('nymph', 'it')).toBe('Ninfa');
        expect(localizeTrait('gremlin', 'it')).toBe('Gremlin');
        expect(localizeTrait('fadrim', 'it')).toBe('Fadrim');
        expect(localizeTrait('lineage', 'it')).toBe('Retaggio');
        expect(localizeTrait('uncommon', 'it')).toBe('Non comune');
        expect(localizeTrait('faun', 'en')).toBe('Faun');
    });
});
