/**
 * Audit «privilegio di classe usato come talento»: un `_id` (o uno slug) di un PRIVILEGIO di classe (src/data/pf2e/class-features) scritto in un
 * confronto, in un helper o in una costante pensati per i talenti (`character.feats`). Un privilegio non finisce mai in `feats` (il loader dei talenti
 * non lo conosce, nessun punto dell'app lo scrive): il ramo non scatta mai. Caso reale: in initiativeSkill.ts `hasInitiativeFeat(c, 'surprise-attack',
 * 'w6rMqmGzhUahdnA7')` e `…('warfare-expertise', 'WXATTZWhe3QpyrYR')` (gli _id del privilegio del Ladro e di quello del Comandante).
 *
 * Usa gli stessi riconoscimenti di featSlugUnknown (confronti con featId, argomenti degli helper, elenchi, `featId:`) e di featSlugConstants
 * (costanti di talenti), con `isKnown` sempre falso per avere TUTTI i letterali nei contesti da talento; poi tiene quelli che sono un privilegio
 * e NON sono anche un talento del loader (Surprise Attack esiste come privilegio del Ladro e come talento dell'Assassino: lo slug e' ambiguo e non
 * si giudica; il suo `_id` di privilegio si'). Un `_id` di privilegio e' un caso in ogni caso; uno slug solo se non e' anche uno slug di talento.
 *
 * Regole: un caso non in KNOWN fa fallire il test; una riga KNOWN che non serve piu' fa fallire il test. Stessa chiave di featSlugUnknown
 * (`file::ambito::letterale`): un caso voluto che featSlugUnknown ha gia' in KNOWN_UNKNOWN_SLUG_GAPS va dichiarato anche qui (e' lo stesso caso,
 * visto da un'altra parte: questo audit lo classifica come «privilegio» e dice quale).
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getFeatById } from '../data/pf2e-loader';
import { scanUnknownFeatSlugs } from './featSlugUnknownLib';
import { scanConstantFeatValues, classFeatureUses, type ClassFeatureUse } from './featSlugConstantsLib';
import { KNOWN_CLASS_FEATURE_AS_FEAT } from './featSlugClassFeature.known';
import { SRC, readSources, loadClassFeatureRefs, classFeatureSlug } from './featSlugSources';

describe('audit privilegi di classe usati come talenti (src/utils, src/data, src/components, src/pages, src/hooks, src/services)', () => {
    const { byId, bySlug } = loadClassFeatureRefs();
    const isFeat = (literal: string) => !!getFeatById(literal);
    const cases: ClassFeatureUse[] = [];
    for (const { rel, source } of readSources()) {
        const literals = [
            ...scanUnknownFeatSlugs(rel, source, () => false).map(f => ({ scope: f.scope, literal: f.literal, via: f.via as string[], lines: f.lines })),
            ...scanConstantFeatValues(rel, source, () => false).map(f => ({ scope: f.scope, literal: f.literal, via: f.via as string[], lines: [f.line] })),
        ];
        cases.push(...classFeatureUses(rel, literals, byId, bySlug, isFeat));
    }
    cases.sort((a, b) => a.key.localeCompare(b.key));

    it('lettura ricorsiva come il loader dell\'app (class-features/**/*.json): anche i privilegi delle sottocartelle (magus, mythic-callings…)', () => {
        const top = fs.readdirSync(path.join(SRC, 'data', 'pf2e', 'class-features')).filter(n => n.endsWith('.json') && !n.startsWith('_')).length;
        expect(byId.size).toBeGreaterThan(top); // prima: solo i file al livello piu' alto (732)
        expect(byId.get('KVj5ofUwu3VJSrVw')).toMatchObject({ name: 'Spellstrike', classes: expect.arrayContaining(['magus']) }); // magus/spellstrike.json
        expect(bySlug.get('spellstrike')?.id).toBe('KVj5ofUwu3VJSrVw');
    });

    it('lo slug si genera dal nome come il loader (minuscolo, spazi → trattini, parentesi tolte) e tiene l\'apostrofo', () => {
        expect(classFeatureSlug("Thief's Calling")).toBe('thief\'s-calling');
        expect(classFeatureSlug('Animal Empathy (Ranger)')).toBe('animal-empathy-ranger');
        expect(bySlug.get('thief\'s-calling')?.name).toBe('Thief\'s Calling'); // mythic-callings/thiefs-calling.json: il nome del file non ha l'apostrofo
        expect(bySlug.has('thiefs-calling')).toBe(false);
    });

    it('un _id di un privilegio in una sottocartella e uno slug con apostrofo, in un contesto da talento, sono segnalati', () => {
        const run = (src: string) => classFeatureUses('fake.ts', [
            ...scanUnknownFeatSlugs('fake.ts', src, () => false).map(f => ({ scope: f.scope, literal: f.literal, via: f.via as string[], lines: f.lines })),
        ], byId, bySlug, isFeat);
        const spell = run("export function hasX(c) { return hasFeat(c, 'KVj5ofUwu3VJSrVw'); }");
        expect(spell.map(x => [x.literal, x.match, x.feature])).toEqual([['KVj5ofUwu3VJSrVw', 'id', 'Spellstrike']]);
        const thief = run('export function hasY(c) { return hasFeat(c, "thief\'s-calling"); }');
        expect(thief.map(x => [x.literal, x.match])).toEqual([['thief\'s-calling', 'slug']]);
    });

    it('i dati dei privilegi si leggono (_id unici) e Surprise Attack e\' sia privilegio sia talento', () => {
        expect(byId.size).toBeGreaterThan(800);
        expect(byId.get('w6rMqmGzhUahdnA7')?.name).toBe('Surprise Attack');
        expect(byId.get('WXATTZWhe3QpyrYR')?.classes).toEqual(['commander']);
        expect(isFeat('surprise-attack')).toBe(true);
        expect(isFeat('w6rMqmGzhUahdnA7')).toBe(false);
    });

    it('scrive il grezzo in audit-out/featSlugClassFeature.json', () => {
        const dir = process.env.AUDIT_OUT ?? 'audit-out';
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'featSlugClassFeature.json'), JSON.stringify({ total: cases.length, cases }, null, 2));
        expect(Array.isArray(cases)).toBe(true);
    });

    it('nessun caso nuovo fuori da KNOWN', () => {
        const fresh = cases.filter(c => !(c.key in KNOWN_CLASS_FEATURE_AS_FEAT));
        expect(
            fresh.map(c => `${c.key} (${c.match}, privilegio «${c.feature}» di ${c.classes.join('/') || '?'}, ${c.via.join('+')}, righe ${c.lines.join(',')})`),
            'Il letterale e\' un PRIVILEGIO di classe, non un talento: non finisce mai in character.feats e il ramo non scatta mai. Toglilo (il privilegio si legge dalla classe e dal livello), oppure aggiungi il caso a KNOWN con il motivo.',
        ).toEqual([]);
    });

    it('nessuna riga KNOWN superata', () => {
        const live = new Set(cases.map(c => c.key));
        expect(Object.keys(KNOWN_CLASS_FEATURE_AS_FEAT).filter(k => !live.has(k)), 'Righe KNOWN senza piu\' un caso: toglile').toEqual([]);
    });

    it('ogni riga KNOWN ha un motivo', () => {
        expect(Object.entries(KNOWN_CLASS_FEATURE_AS_FEAT).filter(([, why]) => !why.trim()).map(([k]) => k)).toEqual([]);
    });
});
