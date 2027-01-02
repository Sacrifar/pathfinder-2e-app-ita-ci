/**
 * Che cosa una stirpe, un retaggio, un background o un talento di stirpe mette in moto: i «meccanismi», letti dai soli JSON grezzi. Serve
 * a misurare ciò che i PG del piano non toccano mai e a scegliere, con lo stesso conto, i pochi PG che ne toccano di più.
 */
import { tuttiIGrezzi, type Grezzo } from '../oracolo/datiGrezzi';
import { slug } from '../oracolo/abilita';
import { confronta } from './seme';

export type Categoria = 'stirpe' | 'retaggio' | 'background' | 'talento di stirpe';
type Regola = Record<string, unknown>;

/** Quante voci di ogni categoria ha un personaggio di 20°: un talento di stirpe al 1°, 5°, 9°, 13° e 17°. */
export const VOCI_PER_PG: Record<Categoria, number> = { stirpe: 1, retaggio: 1, background: 1, 'talento di stirpe': 5 };

const BERSAGLI: Array<[RegExp, string]> = [
    [/^hp/, 'PF'], [/speed/, 'Velocità'], [/^ac$/, 'CA'], [/initiative/, 'iniziativa'], [/perception/, 'Percezione'],
    [/saving-throw|fortitude|reflex|^will/, 'tiri salvezza'], [/damage/, 'danno'], [/attack|strike/, 'attacco'],
    [/spell|class/, 'magia e CD'], [/healing/, 'cure'], [/bulk|encumb/, 'Ingombro'], [/languages/, 'lingue'], [/skills?\b|-lore|-check/, 'abilità'],
    [/^(acrobatics|arcana|athletics|crafting|deception|diplomacy|intimidation|medicine|nature|occultism|performance|religion|society|stealth|survival|thievery)$/, 'abilità'],
    [/proficienc/, 'competenze'], [/focus|resources/, 'risorse'], [/senses/, 'sensi'], [/size|reach/, 'taglia e portata'],
    [/dying|wounded|doomed|recovery/, 'Morente e Ferito'], [/^flags/, 'marcatori'], [/details|traits/, 'tratti e identità'],
];
const bersaglio = (x: unknown) => { const s = String(x).toLowerCase(); return BERSAGLI.find(([re]) => re.test(s))?.[1] ?? 'altro'; };
const elenco = (x: unknown): unknown[] => ([] as unknown[]).concat(x ?? []);

/** Il meccanismo di una regola: la chiave e ciò su cui agisce. `se`: vale solo a una condizione, quindi serve una spunta o un tiro. */
export function meccanismiDellaRegola(r: Regola): string[] {
    const chiave = String(r.key);
    const se = elenco(r.predicate).length ? ' se' : '';
    switch (chiave) {
        case 'FlatModifier': case 'AdjustModifier': case 'AdjustDegreeOfSuccess': case 'DamageDice': case 'RollTwice': case 'SubstituteRoll': case 'Note': {
            const su = [...new Set(elenco(r.selector ?? r.selectors).map(bersaglio))];
            return (su.length ? su : ['altro']).map(b => `${chiave} su ${b}${se}`);
        }
        case 'GrantItem': {
            const uuid = String(r.uuid ?? '');
            return [`GrantItem ${uuid.includes('{') ? 'a scelta' : /pf2e\.([\w-]+)\./.exec(uuid)?.[1] ?? 'altro'}`];
        }
        case 'ActiveEffectLike': return [`${chiave} su ${bersaglio(String(r.path ?? '').replace(/^system\./, ''))}`];
        case 'ItemAlteration': return [`${chiave} di ${String(r.itemType ?? 'oggetto')}: ${String(r.property)}`];
        case 'BaseSpeed': return [`${chiave} ${String(r.selector)}`];
        case 'ChoiceSet': {
            const c = r.choices as { itemType?: string; config?: string; ownedItems?: unknown } | unknown[] | string | undefined;
            return [`${chiave} ${Array.isArray(c) ? 'da elenco' : typeof c === 'object' && c ? c.itemType ?? c.config ?? (c.ownedItems ? 'fra i propri oggetti' : 'altro') : 'altro'}`];
        }
        case 'Resistance': case 'Weakness': return [`${chiave}${elenco(r.type).some(t => String(t).includes('{')) ? ' a scelta' : ''}`];
        case 'RollOption': return [r.toggleable ? 'RollOption con spunta' : 'RollOption'];
        default: return [chiave];
    }
}

export function meccanismiDi(categoria: Categoria, g: Grezzo): string[] {
    const s = g.system;
    const out = ((s.rules ?? []) as Regola[]).flatMap(meccanismiDellaRegola);
    const boosts = Object.values((s.boosts ?? {}) as Record<string, { value: string[] }>).map(b => b.value.length).filter(Boolean);
    const dati = Object.values((s.items ?? {}) as Record<string, { uuid?: string; name?: string }>);
    if (categoria === 'stirpe') {
        out.push(`PF ${s.hp}`, `Velocità ${s.speed}`, `taglia ${s.size}`, `vista ${s.vision}`, `portata ${s.reach}`,
            Object.values((s.flaws ?? {}) as Record<string, { value: string[] }>).some(f => f.value.length) ? 'con difetto' : 'senza difetto',
            boosts.some(n => n === 1) ? 'aumenti fissi' : 'aumenti liberi');
        for (const i of dati) out.push(`dà ${/pf2e\.([\w-]+)\./.exec(i.uuid ?? '')?.[1] ?? 'altro'}`);
    }
    if (categoria === 'background') {
        const abilita = s.trainedSkills as { value?: string[]; lore?: string[] } | undefined;
        out.push(`abilità ${abilita?.value?.length ?? 0}`, `Sapienze ${abilita?.lore?.length ?? 0}`, `aumenti ${boosts.join('+') || 'nessuno'}`,
            `talenti dati ${dati.length}`);
    }
    // Ciò che le regole di Foundry non scrivono e che la scheda deve prendere dal testo o dall'intestazione della voce
    const testo = (s.description?.value ?? '').replace(/<[^>]+>/g, ' ');
    if (/\binnate\b/i.test(testo) && /spells?-srd|\bspells?\b|\bcantrips?\b/i.test(testo)) out.push('incantesimo innato');
    if (/\b(?:gain|have|get) (?:an? |the service of an? )(?:\w+ )?familiar\b/i.test(testo)) out.push('famiglio');
    if (/\banimal companion\b/i.test(testo)) out.push('compagno animale');
    const azione = (s.actionType as { value?: string } | undefined)?.value;
    if (azione && azione !== 'passive') out.push('azione ' + azione);
    if (s.frequency) out.push('con frequenza');
    return [...new Set(out)].map(m => `${categoria}: ${m}`).sort(confronta);
}

export interface Voce { categoria: Categoria; nome: string; slug: string; livello: number; peso: number; meccanismi: string[]; g: Grezzo }

const PLAYER_CORE = /^Pathfinder Player Core/;
/** Quanto spesso si vede al tavolo, in proporzione: la rarità e il manuale. I due Player Core sono ciò che ogni tavolo ha. */
export function peso(g: Grezzo): number {
    const rarita = (g.system.traits as { rarity?: string } | undefined)?.rarity ?? 'common';
    const manuale = (g.system.publication as { title?: string } | undefined)?.title ?? '';
    return ({ common: 1, uncommon: 0.3, rare: 0.1 }[rarita] ?? 0.02) * (PLAYER_CORE.test(manuale) ? 1 : 0.3);
}

let catalogo: Voce[] | undefined;
export function voci(): readonly Voce[] {
    const leggi = (categoria: Categoria, dati: Grezzo[]) => dati.map((g): Voce => ({
        categoria, nome: g.name, slug: slug(g.name), livello: g.system.level?.value ?? 1, peso: peso(g), meccanismi: meccanismiDi(categoria, g), g,
    }));
    return catalogo ??= [
        ...leggi('stirpe', tuttiIGrezzi('ancestries')), ...leggi('retaggio', tuttiIGrezzi('heritages')),
        ...leggi('background', tuttiIGrezzi('backgrounds')),
        ...leggi('talento di stirpe', tuttiIGrezzi('feats').filter(f => f.system.category === 'ancestry')),
    ];
}

/**
 * Meccanismo → probabilità che un personaggio qualunque lo abbia: la quota pesata delle voci che lo portano, per quante voci di quella
 * categoria ha un personaggio.
 */
export function probabilita(tutte: readonly Voce[] = voci()): Map<string, number> {
    const totale = new Map<Categoria, number>(), porta = new Map<string, number>();
    const somma = <K>(m: Map<K, number>, k: K, n: number) => m.set(k, (m.get(k) ?? 0) + n);
    for (const v of tutte) {
        somma(totale, v.categoria, v.peso);
        for (const m of v.meccanismi) somma(porta, m, v.peso);
    }
    return new Map([...porta].map(([m, n]) => {
        const categoria = m.slice(0, m.indexOf(': ')) as Categoria;
        return [m, 1 - (1 - n / totale.get(categoria)!) ** VOCI_PER_PG[categoria]] as const;
    }));
}
