import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from './i18n';
import { ALLY_BUFF_CATALOG, getAllyBuffEntry } from './allyBuffCatalog';
import { ALLY_EXTRA_RULE_KEYS, EFFECT_RULE_KEYS } from '../utils/effectInstances';
import { getEffectById, effectNameIt } from './effectLibrary';
import { getContentNameIt } from './translations';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { getFeats } from './pf2e-loader';
import { isValidAllyRules, resolveAllyBuff } from '../utils/allyOffers';

describe('catalogo dei buff agli alleati', () => {
    // le traduzioni italiane di massa si caricano a richiesta: effectNameIt le legge
    beforeAll(async () => { await loadContentTranslations(); });

    it('ha 81 voci (5 tattiche del Comandante, 2 di Giuramento del Difensore e Aura di Fede del C2, 1 di Demon\'s Knot del C2,6 del lotto L1, 6 del L7a, 8 del L7b, 3 del L7c, 10 degli impulsi del Lotto 3, 4 di Condividi Cacciatore, 3 aure del lotto C1, 10 del C1b, 3 stendardi del C1c, 2 aure del C1d, 2 stendardi del Comandante, 6 di danno sul critico, 3 del Riposo, 7 bonus di scudo) con chiavi uniche e prefisso uguale alla categoria', () => {
        expect(ALLY_BUFF_CATALOG).toHaveLength(81);
        const keys = ALLY_BUFF_CATALOG.map(e => e.key);
        expect(new Set(keys).size).toBe(keys.length);
        for (const e of ALLY_BUFF_CATALOG) expect(e.key.startsWith(`${e.category}:`)).toBe(true);
    });

    it('ogni voce ha nome EN e IT, portata in EN e IT, e un riferimento risolvibile', () => {
        for (const e of ALLY_BUFF_CATALOG) {
            expect(e.name.trim(), e.key).not.toBe('');
            expect(e.nameIt.trim(), e.key).not.toBe('');
            expect(e.range.trim(), e.key).not.toBe('');
            expect(e.rangeIt.trim(), e.key).not.toBe('');
            const resolved = resolveAllyBuff(e);
            expect(resolved, e.key).toBeDefined();
            if (e.noteKeys?.length) {
                // effetto solo-promemoria: nessuna regola inerte, e ogni riga della carta esiste in inglese e in italiano
                for (const k of e.noteKeys) { expect(k in en, `${e.key} ${k} en`).toBe(true); expect(k in itDict, `${e.key} ${k} it`).toBe(true); }
                // le voci con regole (Giuramento del Difensore: nota sul danno piu' alto) seguono i controlli delle regole qui sotto
                if (e.source.type === 'rules' && e.source.rules.length === 0) { expect(resolved!.rules, e.key).toEqual([]); continue; }
            }
            // nessuna regola su un selettore che nessun consumatore legge (la CD di Percezione non e' mostrata: `perception-dc` e' solo promemoria)
            if (e.source.type === 'rules') expect(JSON.stringify(e.source.rules), e.key).not.toContain('perception-dc');
            // almeno una regola che la scheda sa applicare (la libreria puo' portarne anche di ignorate)
            expect(resolved!.rules.some(r => EFFECT_RULE_KEYS.has(String(r.key)) || (e.extraRuleKeys === true && ALLY_EXTRA_RULE_KEYS.has(String(r.key)))), e.key).toBe(true);
            if (e.source.type === 'rules') expect(isValidAllyRules(e.source.rules, e.extraRuleKeys === true), e.key).toBe(true);
        }
    });

    it('nome EN/IT delle voci di libreria coincide con quello della libreria effetti', () => {
        for (const e of ALLY_BUFF_CATALOG) {
            if (e.source.type !== 'library') continue;
            const def = getEffectById(e.source.effectId)!;
            expect(def.name, e.key).toBe(e.name);
            expect(effectNameIt(def), e.key).toBe(e.nameIt);
        }
    });

    it('le distanze italiane sono in metri, mai in piedi', () => {
        for (const e of ALLY_BUFF_CATALOG) expect(e.rangeIt, e.key).not.toMatch(/\b(ft|feet|piedi)\b/i);
    });

    it("la portata delle aure del Campione cita Espandere l'Aura col nome italiano delle traduzioni", () => {
        const nameIt = getContentNameIt('feat', 'Expand Aura');
        expect(nameIt).toBe("Espandere l'Aura");
        for (const key of ['aura:champion:aura-of-life', 'aura:champion:aura-of-righteousness']) {
            const e = getAllyBuffEntry(key)!;
            expect(e.rangeIt).toContain(`9 m con ${nameIt}`);
            expect(e.range).toContain('30 feet with Expand Aura');
        }
    });

    it('lo stendardo del Cavaliere non e\' un\'aura dal possesso', () => {
        const e = getAllyBuffEntry('ability:cavalier:cavaliers-banner')!;
        expect(e.category).toBe('ability');
        expect(e.grantedBy).toBeUndefined();
    });

    it('slug e _id di ogni aura puntano allo stesso talento', () => {
        const feats = getFeats();
        for (const e of ALLY_BUFF_CATALOG) {
            // le aure di classe del lotto L7c (giunzioni del Cineticista) non vengono da un talento: grantedByJunction
            expect(e.category === 'aura', e.key).toBe(!!e.grantedBy || !!e.grantedByJunction || !!e.grantedByItem || !!e.grantedByClass || !!e.grantedByHeritage || !!e.grantedByFeature || !!e.grantedByParagon);
            expect([e.grantedBy, e.grantedByJunction, e.grantedByItem, e.grantedByClass, e.grantedByHeritage, e.grantedByFeature, e.grantedByParagon].filter(Boolean).length, e.key).toBeLessThanOrEqual(1);
            if (!e.grantedBy) continue;
            const feat = feats.find(f => f.rawId === e.grantedBy!.featRawId);
            expect(feat, e.key).toBeDefined();
            expect(feat!.id, e.key).toBe(e.grantedBy.featSlug);
        }
    });

    it('getAllyBuffEntry trova per chiave e ignora le sconosciute', () => {
        expect(getAllyBuffEntry('composition:courageous-anthem')?.nameIt).toBe('Inno Coraggioso');
        expect(getAllyBuffEntry('spell:non-esiste')).toBeUndefined();
    });
});
