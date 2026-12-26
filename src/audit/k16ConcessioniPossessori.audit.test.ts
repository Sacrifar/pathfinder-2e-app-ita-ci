/**
 * K16, concessioni su TUTTI i possessori. L'audit per occorrenza (k16Occorrenze) prova ogni privilegio su un solo personaggio, il primo che lo
 * raggiunge: lo stesso privilegio in un'altra classe (Parare con lo Scudo di Guerriero e Custode, oltre al Campione) restava fuori. Qui ogni
 * strada di classe, al 20° livello, deve avere ogni talento e ogni azione che un privilegio raggiunto concede senza condizioni.
 * La copia del talento che il PG-tipo ha preso per conto suo viene tolta prima del ricalcolo: la sua presenza non dimostrerebbe niente.
 * Si provano i privilegi che la strada generica raggiunge (getReachedClassFeatures): quelli di una scelta che solo codice dedicato legge
 * (dottrine del Chierico, vie del Pistolero) hanno un possessore solo e li prova k16Occorrenze.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { loadClassFeatures } from '../data/classFeatures';
import { getFeats } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import type { Character } from '../types/character';
import { foundrySlug, getReachedClassFeatures } from '../utils/activeRules';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { expectation } from './k16OccorrenzeAtteso';
import type { AuditedRule } from './k16OccorrenzeLib';
import { classRoutes } from './k16OccorrenzeSources';

/** «Classe|Privilegio#indice della regola» che manca, con il motivo. Il confronto e' esatto: una voce in piu' o in meno e' rossa */
const KNOWN_MISSING: Record<string, string> = {
    'Ranger|Vindicator#7': 'eccezione: Deadly Simplicity dipende dall\'arma preferita della divinita\'',
    'Witch|Familiar (Witch)#1': 'eccezione: il talento Pet e\' il modo Foundry di dare il famiglio (scheda Compagni)',
    'Wizard|Wizard Spellcasting#0': 'eccezione: «Cast a Spell» e\' l\'attivita\' generica degli incantatori (pannello Incantesimi)',
};

const FIXED_GRANT = /^Compendium\.pf2e\.(feats-srd|actionspf2e)\.Item\.([^{}]+)$/;

beforeAll(async () => { await loadContentTranslations(); });

describe('K16: le concessioni fisse dei privilegi, su ogni possessore', () => {
    it('ogni strada di classe ha i talenti e le azioni che i suoi privilegi concedono', () => {
        const features = new Map([...loadClassFeatures().values()].map(f => [f.id, f]));
        const featByName = new Map(getFeats().map(f => [foundrySlug(f.name), f]));
        const grantsOf = (id: string) => ((features.get(id)?.rules ?? []) as unknown as AuditedRule[])
            .map((rule, index) => ({ rule, index, match: typeof rule.uuid === 'string' ? FIXED_GRANT.exec(rule.uuid) : null }))
            .filter(g => g.rule.key === 'GrantItem' && g.rule.predicate === undefined && g.match);
        const missing = new Set<string>();
        const checked = new Set<string>();
        const routes = classRoutes();
        // Dove una classe ha scelte da provare, il PG-tipo «con le sue scelte» si salta: le ha scritte senza la funzione dell'app, quindi gli
        // mancano le concessioni che solo la scelta mette (il talento Inventore di Peerless Inventor)
        const withOptions = new Set(routes.filter(r => r.option.id).map(r => r.className));
        for (const route of routes.filter(r => r.option.id || !withOptions.has(r.className))) {
            const reached = getReachedClassFeatures(route.probe()).filter(f => grantsOf(f.id).length > 0);
            if (reached.length === 0) continue;
            const base = route.build(20);
            const granted = new Set(reached.flatMap(f => grantsOf(f.id))
                .map(g => featByName.get(foundrySlug(g.match![2])))
                .flatMap(feat => (feat ? [feat.id, feat.rawId ?? feat.id] : [])));
            const character: Character = recalculateCharacter({ ...base, feats: (base.feats ?? []).filter(f => !!f.grantedBy || !granted.has(f.featId)) });
            for (const feature of getReachedClassFeatures(character)) {
                for (const { rule, index } of grantsOf(feature.id)) {
                    const found = expectation(rule, character);
                    if (!found) continue;
                    checked.add(`${route.className}|${feature.name}#${index}`);
                    if (!found.present) missing.add(`${route.className}|${feature.name}#${index}`);
                }
            }
        }
        console.info(`[K16 possessori] concessioni provate: ${checked.size}; mancanti: ${missing.size}`);
        // Soglia: se le strade di classe non raggiungessero piu' i privilegi, un elenco vuoto non vorrebbe dire niente
        expect(checked.size).toBeGreaterThan(50);
        expect([...missing].sort()).toEqual(Object.keys(KNOWN_MISSING).sort());
    });
});
