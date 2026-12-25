import { describe, expect, it } from 'vitest';
import {
    getFeats, getSpells, getActions, getWeapons, getArmor, getShields, getGear, getAncestries, getHeritages, getBackgrounds, getClasses, getConditions,
} from './pf2e-loader';
import { getDeities } from './deities';
import { getEffectLibrary, effectNameIt } from './effectLibrary';
import { getClassFeatureFiles } from './classFeatureFiles';
import { getClassFeatureNameIt } from './classFeatureNamesIt';
import { loadContentTranslations, type ContentCategory } from './i18n';
import { ancestryTranslations, classTranslations, getContentNameIt, heritageTranslations } from './translations';
import { traitNameIt } from '../utils/traitLabel';
import { it as itDict } from '../i18n/it';

/**
 * Lotto N2: lista chiusa dei nomi che restano uguali all'inglese nell'interfaccia italiana, per categoria (misura del censimento #278, aggiornata dopo N2).
 * Restano solo nomi propri, nomi identici in italiano e pochi casi dubbi elencati sotto. Il tetto può solo scendere: un nome nuovo senza resa fa fallire il test
 * (si traduce, oppure si alza il tetto con il motivo). L'elenco dei nomi propri (categoria per categoria) è nel report docs/report/lotto-n2-nomi.md.
 */
const same = (en: string, itName: string | undefined) => !itName || !itName.trim() || itName.trim().toLowerCase() === en.trim().toLowerCase();
const unique = (names: string[]) => [...new Set(names)];

/**
 * Nome italiano di ogni voce: lookup VIVO nelle traduzioni (le stesse che il caricatore applica con `applyItalian`), non il `nameIt` "cotto"
 * nella cache del caricatore. Con isolate:false un altro file può aver costruito la cache dei caricatori (per esempio dei background) prima
 * che le traduzioni fossero caricate: il `nameIt` restava vuoto per tutti (463 background «in inglese») e il test dipendeva dall'ordine dei file.
 * Le traduzioni si caricano qui (idempotente, come in testSetup.ts) e il `nameIt` della cache resta solo come ripiego.
 */
await loadContentTranslations();
const loaded = (list: Array<{ name: string; nameIt?: string }>, category: ContentCategory) =>
    unique(list.filter(x => same(x.name, getContentNameIt(category, x.name) ?? x.nameIt)).map(x => x.name));

function classFeatureNamesInEnglish(): string[] {
    const names = new Set<string>();
    for (const file of Object.values(getClassFeatureFiles<{ name?: string }>('nomiInglesi'))) {
        const name = file.default?.name;
        if (name && same(name, getClassFeatureNameIt(name) ?? getContentNameIt('feat', name))) names.add(name);
    }
    return [...names];
}

function traitsInEnglish(): string[] {
    const traits = new Set<string>();
    const add = (list: Array<{ traits?: string[] }>) => { for (const x of list) for (const t of x.traits ?? []) traits.add(String(t).toLowerCase()); };
    add(getFeats()); add(getSpells() as never); add(getActions()); add(getWeapons() as never); add(getArmor() as never); add(getGear() as never);
    const table = itDict as Record<string, string>;
    return [...traits].filter(t => {
        const base = t.replace(/-d\d+$/, '').replace(/-[pbs]$/, '').replace(/-\d+.*$/, '').replace(/^additive\d$/, 'additive');
        return same(t, traitNameIt(base) ?? table[`traits.${base}`] ?? table[`traits.${t}`]);
    });
}

/**
 * Tetti (nomi distinti ancora uguali all'inglese o senza resa) misurati dopo il lotto N2. Dal 2026-12-22 i retaggi sono 15:
 * i manuali italiani lasciano in inglese Changeling e Nephilim (docs/report/nomi-lotto3.md).
 */
const CEILING: Record<string, number> = {
    talenti: 18, incantesimi: 10, azioni: 3, armi: 70, armature: 4, scudi: 1, equipaggiamento: 16, background: 2, 'privilegi di classe': 7, divinita: 394, tratti: 59,
    ascendenze: 30, retaggi: 15, classi: 2, condizioni: 0, 'effetti libreria': 0,
};

describe('nomi ancora in inglese: lista chiusa per categoria (lotto N2)', () => {
    const counts: Record<string, string[]> = {
        talenti: loaded(getFeats(), 'feat'),
        incantesimi: loaded(getSpells(), 'spell'),
        azioni: loaded(getActions(), 'action'),
        armi: loaded(getWeapons(), 'equipment'),
        armature: loaded(getArmor(), 'equipment'),
        scudi: loaded(getShields(), 'equipment'),
        equipaggiamento: loaded(getGear(), 'equipment'),
        background: loaded(getBackgrounds(), 'background'),
        'privilegi di classe': classFeatureNamesInEnglish(),
        divinita: unique((getDeities() as Array<{ name: string; nameIt?: string }>).filter(d => same(d.name, d.nameIt)).map(d => d.name)),
        tratti: traitsInEnglish(),
        ascendenze: unique((getAncestries() as Array<{ name: string }>).filter(a => same(a.name, (ancestryTranslations as Record<string, { nameIt: string }>)[a.name]?.nameIt)).map(a => a.name)),
        retaggi: unique((getHeritages() as Array<{ name: string }>).filter(h => same(h.name, (heritageTranslations as Record<string, { nameIt: string }>)[h.name]?.nameIt)).map(h => h.name)),
        classi: unique((getClasses() as Array<{ name: string }>).filter(c => same(c.name, (classTranslations as Record<string, { nameIt: string }>)[c.name]?.nameIt)).map(c => c.name)),
        condizioni: loaded(getConditions() as never, 'condition'),
        'effetti libreria': unique(getEffectLibrary().filter(e => same(e.name, effectNameIt(e))).map(e => e.name)),
    };
    it.each(Object.keys(CEILING))('%s: i nomi in inglese non crescono', category => {
        expect(counts[category].length, `${category}: ${counts[category].slice(0, 12).join('; ')}`).toBeLessThanOrEqual(CEILING[category]);
    });

    it('categorie piccole: l\'elenco chiuso dei nomi che restano (solo nomi propri o identici in italiano)', () => {
        expect([...counts.azioni].sort()).toEqual(['Adopt Persona', 'Alley-Oop', 'Jumping Jenny']);
        expect([...counts.armature].sort()).toEqual(['Gi', 'Niyaháat', 'O-Yoroi', 'Sankeit']);
        expect(counts.scudi).toEqual(['Klar']);
        expect([...counts.background].sort()).toEqual(['Curandero', 'Detective']);
        expect([...counts.classi].sort()).toEqual(['Magus', 'Ranger']);
        // privilegi: nomi propri o identici in italiano (Baba Yaga, Cobyslarni, Uzunjati, Eidolon, Medium, Panache, Regalia); Enigma, Maestro e Magnum Opus hanno il nome dei manuali italiani dal 2026-12-22
        expect([...counts['privilegi di classe']].sort()).toEqual([
            'Baba Yaga', 'Cobyslarni', 'Eidolon', 'Medium', 'Panache', 'Regalia', 'Uzunjati',
        ]);
    });

    it('i nomi di N1 del gruppo (b) restano come sono (Alley-Oop, Set…); i rami del Mago; The Cunning, The Godclaw e Magnum Opus sono tradotti', () => {
        // «Magnum Opus» = «Capolavoro» (manuali italiani, 2026-12-22)
        expect(counts['privilegi di classe']).not.toContain('Magnum Opus');
        // i rami del Mago e i cinque senza resa sono tradotti (decisione dell'utente 2026-11-25)
        for (const name of ['Cascade Bearers', 'Emerald Boughs', 'Rain-Scribes', 'Tempest-Sun Mages', 'Alertness', 'Patron Theme']) expect(counts['privilegi di classe'], name).not.toContain(name);
        // «The Cunning» = «L'Astuto» (decisione del coordinatore): non è più in inglese
        expect(counts['privilegi di classe']).not.toContain('The Cunning');
        for (const name of ['Set', 'Sun Wukong', 'Teki Stronggut', 'Lady Razor']) expect(counts.divinita, name).toContain(name);
        // «The Godclaw» = «L'Artiglio Divino» (decisione dell'utente)
        expect(counts.divinita).not.toContain('The Godclaw');
        // e i nomi tradotti da N2 non sono più nella lista
        for (const name of ['Curse of Creeping Ashes', 'Animal Instinct', 'Hex Spells', 'Evasion']) expect(counts['privilegi di classe'], name).not.toContain(name);
        for (const name of ['Black Butterfly', 'The Green Mother', 'Nyarlathotep (The Crawling Chaos)']) expect(counts.divinita, name).not.toContain(name);
        // nephilim e changeling non sono qui: i manuali italiani li lasciano in inglese (utente 2026-12-22)
        for (const name of ['thrall', 'hex', 'oath']) expect(counts.tratti, name).not.toContain(name);
    });
});
