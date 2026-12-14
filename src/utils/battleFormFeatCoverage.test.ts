/**
 * Guardia (lotto 2 delle forme da talento): ogni talento che cita una famiglia del catalogo delle forme (`@UUID[...spells-srd.Item.<famiglia>]`
 * nella description, oppure il talento ha il nome di una famiglia) deve:
 * - aprire la linguetta «Forma» con quella famiglia, col solo talento (data/featBattleForms.ts o forma propria nel catalogo), oppure
 * - stare nei registri degli innati (data/innateSpellSources*.ts: l'incantesimo si lancia e la linguetta segue la fonte «incantesimo»), oppure
 * - stare in ESCLUSI con il motivo.
 * Un escluso che risulta coperto fa fallire il test: la voce va tolta (la lista resta chiusa e vera).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getBattleForms } from '../data/battleForms';
import { getFeats, type LoadedFeat } from '../data/pf2e-loader';
import { getInnateSpellSources } from '../data/innateSpellSources';
import { getClassIdByName } from '../data/classMetadata';
import { getBattleFormFamilyOptions, hasBattleFormTab } from './battleFormTab';

const REPERTORIO = 'aggiunge l\'incantesimo al repertorio: la linguetta lo offre come «incantesimo» quando è nel repertorio';

/** Talenti che citano una forma senza darne gli effetti alla linguetta, col motivo (chiave = nome inglese) */
const ESCLUSI: Record<string, string> = {
    'Walk the Wilds': REPERTORIO,
    'Wind Seeker': REPERTORIO,
    'Monstrous Inclinations': REPERTORIO,
    'Faceless Trickster': REPERTORIO,
    'Dragon Arcana': 'aggiunge gli incantesimi del lignaggio draconico alla lista: vanno comunque imparati',
    'Magic Warrior Dedication': 'la maschera cita Animal Form solo per l\'aspetto; la forma arriva con Magic Warrior Transformation (incantesimo)',
    'Elemental Apotheosis': 'dà solo le Velocità e la scurovisione della forma, nessuna forma di battaglia',
    'Form Retention': 'cambia solo il rango dello slot in cui si prepara l\'incantesimo',
    'Reactive Transformation': 'reazione che lancia Forma Selvaggia: la linguetta offre le forme dalla fonte «Forma Selvaggia»',
};

const UUID_SPELL = /@UUID\[Compendium\.pf2e\.spells-srd\.Item\.([^\]]+)\]/g;

function citedFamilies(feat: LoadedFeat, families: Set<string>): string[] {
    const out = new Set<string>();
    if (families.has(feat.name)) out.add(feat.name);
    for (const m of (feat.rawDescription ?? feat.description ?? '').matchAll(UUID_SPELL)) if (families.has(m[1])) out.add(m[1]);
    return [...out];
}

/** Il talento da solo, al 20° (le soglie di livello dei talenti, come Bat Form al 14°, sono già passate) */
function withOnly(feat: LoadedFeat): Character {
    return { ...createEmptyCharacter(), level: 20, feats: [{ featId: feat.id, level: Math.max(1, feat.level ?? 1), source: 'ancestry' }] } as Character;
}

/**
 * Un talento del Druido che allarga Forma Selvaggia (Insect Shape, Dragon Shape...): un Druido al 20° con Untamed Form e il talento.
 * La linguetta del Druido si apre con l'incantesimo di focalizzazione dell'ordine (battleFormTab.test.ts): qui conta che la famiglia
 * sia offerta dalla fonte «Forma Selvaggia».
 */
function druidWith(feat: LoadedFeat): Character {
    return {
        ...createEmptyCharacter(), level: 20, classId: getClassIdByName('Druid'),
        feats: [{ featId: 'untamed-form', level: 1, source: 'class' }, { featId: feat.id, level: Math.max(1, feat.level ?? 1), source: 'class' }],
    } as Character;
}

function offers(c: Character, cited: string[], sources: string[]): boolean {
    if (!sources.includes('untamed-form') && !hasBattleFormTab(c)) return false;
    const options = getBattleFormFamilyOptions(c);
    if (options.fallbackAll) return false;
    return options.families.some(f => cited.includes(f.family) && f.sources.some(s => sources.includes(s)));
}

function coverage(feat: LoadedFeat, cited: string[]): 'tab' | 'untamed-form' | 'innate' | 'missing' {
    const innate = getInnateSpellSources();
    if (innate[feat.rawId ?? ''] || innate[feat.id]) return 'innate';
    if (offers(withOnly(feat), cited, ['feat'])) return 'tab';
    if (feat.traits.includes('druid') && offers(druidWith(feat), cited, ['untamed-form'])) return 'untamed-form';
    return 'missing';
}

describe('guardia: talenti che citano una forma del catalogo', () => {
    const families = new Set(getBattleForms().map(d => d.family));
    const citing = getFeats().map(feat => ({ feat, cited: citedFamilies(feat, families) })).filter(x => x.cited.length > 0);

    it('trova i talenti da controllare (la scansione non è vuota)', () => {
        expect(citing.length).toBeGreaterThan(20);
    });

    it('ogni talento è coperto (linguetta o innati) oppure escluso col motivo', () => {
        const missing = citing.filter(x => !ESCLUSI[x.feat.name] && coverage(x.feat, x.cited) === 'missing')
            .map(x => `${x.feat.name} [${x.feat.id}] → ${x.cited.join(', ')}`);
        expect(missing).toEqual([]);
    });

    it('nessun escluso è in realtà coperto, e ogni escluso esiste e cita una forma', () => {
        const byName = new Map(citing.map(x => [x.feat.name, x]));
        const stale = Object.keys(ESCLUSI).filter(name => {
            const x = byName.get(name);
            return !x || coverage(x.feat, x.cited) !== 'missing';
        });
        expect(stale).toEqual([]);
    });
});
