import { CLASSI_ATTESE, COMPETENZE, type Atteso, type ClasseAttesa as Classe, type TabellaClasse } from '../atteso.schema';
import { inventario } from './inventario';
import type { Personaggio } from './piano';
import { pianoCompleto } from './vari';
import classi from '../classi.json';

/** Unico ordine per contratti, strati, browser e partizioni della CI. */
export function pianiDelBanco() {
    return CLASSI_ATTESE.map(classe => {
        const inv = inventario(classi[classe].nome);
        const piano = pianoCompleto(inv);
        if (piano.personaggi.length !== classi[classe].pg) throw new Error(classe + ': aggiornare la consistenza del piano in classi.json');
        return { classe, inv, piano };
    });
}

export function personaggiDelBanco() {
    return pianiDelBanco().flatMap(({ classe, inv, piano }) => piano.personaggi.map(pg => ({ classe, inv, pg })));
}

type Sottoclasse = TabellaClasse['subclasses'][number];
type Soglie<T> = Record<string, T>;
/** Il valore a soglie: dal livello scritto in poi */
const alLivello = <T>(soglie: Soglie<T> | undefined, livello: number): T | undefined =>
    Object.entries(soglie ?? {}).filter(([l]) => Number(l) <= livello).sort(([a], [b]) => Number(b) - Number(a))[0]?.[1];

/**
 * La tabella come vale per quel personaggio. Le classi nuove scrivono dottrine e archetipi di classe come differenze a soglie dalla riga
 * comune: qui si applicano, così gli strati leggono la stessa forma del pilota (gradi, slot e privilegi riga per riga, e la sottoclasse
 * in `subclasses`, anche per il Guerriero che non ne ha). Le tabelle del pilota passano intatte.
 */
export function tabellaDelPG(atteso: Atteso, classe: Classe, pg: Personaggio): TabellaClasse {
    const t = atteso.classi[classe];
    if (!pg.assi) return t;
    const sub = t.subclasses.find(s => s.name === pg.sottoclasse);
    const archetipo = t.classArchetypes.find(a => a.name === pg.sottoclasse);
    if (!sub && !archetipo && pg.sottoclasse !== t.class.name) throw new Error(`${pg.id}: ${pg.sottoclasse} assente dalla tabella attesa`);
    // Un archetipo usa «choices» per decisioni diverse dalla divinità. Portiamo solo le proprietà che i due schemi condividono.
    const v: Sottoclasse = sub ?? {
        ...t.class, remaster: archetipo?.remaster ?? true, classFeats: [], name: pg.sottoclasse,
        slug: archetipo?.slug ?? t.class.slug, id: archetipo?.id ?? t.class.id, source: archetipo?.source ?? t.class.source,
        grants: archetipo?.grants ?? [], suppresses: archetipo?.suppresses, rankOverlay: archetipo?.rankOverlay,
        trainedSkills: archetipo?.trainedSkills, effects: archetipo?.effects, forcedFeats: archetipo?.forcedFeats,
        archetypeFeats: archetipo?.archetypeFeats, additionalClassFeats: archetipo?.additionalClassFeats,
    };
    const levels = t.levels.map(riga => {
        const l = riga.level;
        const ranks = { ...riga.state.ranks };
        for (const k of COMPETENZE) ranks[k] = alLivello(v.rankOverlay?.[k], l) ?? ranks[k];
        const state = { ...riga.state, ranks };
        state.saveUpgrades = alLivello(v.saveUpgradesOverlay, l) ?? state.saveUpgrades;
        if (v.slotsOverlay) state.slots = alLivello(v.slotsOverlay, l) ?? state.slots;
        if (v.divineFontOverlay) state.divineFont = alLivello(v.divineFontOverlay, l) ?? state.divineFont;
        // I passi delle dottrine ordinarie riempiono le righe generiche. Il Credo le sostituisce.
        const features = [...riga.gains.features,
            ...(v.suppresses ? v.features ?? [] : []).filter(f => f.level === l).map(({ name, slug, id }) => ({ name, slug, id }))];
        return { ...riga, gains: { ...riga.gains, features }, state };
    });
    return { ...t, levels, subclasses: [v] };
}
