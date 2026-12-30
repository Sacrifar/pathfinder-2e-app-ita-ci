import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getClassFeatureByName } from '../data/classFeatures';
import { getEffectByName } from '../data/effectLibrary';
import { createActiveEffect } from './effectInstances';
import { getFeats, getGear, getHeritages } from '../data/pf2e-loader';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { collectSituationalEffects } from './situationalEffects';
import { foundrySlug, getActiveRules } from './activeRules';
import { deriveAuraSelfRules, auraEffectLevel, AURA_SELF_COVERED_ELSEWHERE } from './auraSelfEffects';
import { getAuraEffect } from '../data/auraEffects';
import { evaluateFormulaWithCharacter } from './formulaEvaluator';

// Regole Foundry `Aura`: gli effetti con `includesSelf` (di default vero se `affects` non e' «enemies») valgono anche per chi emana l'aura.
// Qui si prova la lettura generale (auraSelfEffects.ts): talento (Aura of Life), retaggio, oggetto, privilegio (giunzioni del cineticista,
// in kineticistAuraJunctionSelf.test.ts) e il caso opposto, l'aura contro i nemici.
const champion = classes.find(c => c.name === 'Champion')!;
const featEntry = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' } as CharacterFeat;
};
const build = (extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: champion.id, level: 14, ...extra } as Character);
const toggle = (c: Character, atom: string, on = true) => recalculateCharacter(setSituationToggle(c, atom, on));
const resistance = (c: Character, type: string) => c.resistances.find(r => r.type === type)?.value;
const groupFor = (c: Character, atom: string) => collectSituationalEffects(c).groups.find(g => g.toggle === atom);

describe('aura del Campione: Aura of Life sulla propria scheda', () => {
    const base = build({ feats: [featEntry('Aura of Life', 14)] });

    // Lotto 3D-fix: l'aura del Campione è continua (si può sospendere), quindi parte accesa (decisione dell'utente)
    it('aura accesa di partenza: resistenza al vuoto 5; sospesa: nessuna; ripresa: di nuovo 5', () => {
        expect(resistance(base, 'void')).toBe(5);
        const off = toggle(base, 'self:effect:champions-aura', false);
        expect(resistance(off, 'void')).toBeUndefined();
        expect(resistance(toggle(off, 'self:effect:champions-aura'), 'void')).toBe(5);
    });

    it('il pannello situazionale offre una sola spunta «Aura del campione» con l\'effetto di Aura of Life', () => {
        const group = groupFor(base, 'self:effect:champions-aura');
        expect(group).toBeDefined();
        expect(group!.effects.some(e => e.source.name === 'Aura of Life' && e.kind === 'resistance' && e.value === 5)).toBe(true);
        // niente spunta per la condizione «privo di sensi» (l'aura si spegne da sola: atomo scartato) ne' righe doppie
        expect(collectSituationalEffects(base).groups.map(g => g.toggle).filter(t => t === 'self:effect:champions-aura')).toHaveLength(1);
        expect(JSON.stringify(collectSituationalEffects(base))).not.toContain('self:condition:unconscious');
    });

    it('senza il talento l\'aura accesa non da nulla e non c\'e\' la spunta', () => {
        const none = build();
        expect(groupFor(none, 'self:effect:champions-aura')).toBeUndefined();
        expect(resistance(toggle(none, 'self:effect:champions-aura'), 'void')).toBeUndefined();
    });

    it('un talento al di sopra del livello non da nulla (invariante del builder)', () => {
        const low = build({ level: 10, feats: [featEntry('Aura of Life', 14)] });
        expect(getActiveRules(low).some(r => r.fromAura)).toBe(false);
    });

    it('l\'effetto acceso a mano dalla libreria non si somma a quello letto dall\'aura', () => {
        const def = getEffectByName('Aura of Life')!;
        const manual = build({ feats: [featEntry('Aura of Life', 14)], activeEffects: [createActiveEffect(def, 'e1')] });
        // vale quello della libreria (resistenza 5, una volta sola); l'aura non aggiunge ne' la spunta ne' righe
        expect(resistance(manual, 'void')).toBe(5);
        expect(getActiveRules(manual).some(r => r.fromAura)).toBe(false);
        expect(groupFor(manual, 'self:effect:champions-aura')).toBeUndefined();
    });
});

describe('retaggio: Hopeful Athamaru', () => {
    it('«concede a ogni alleato»: per Player Core non sei alleato di te stesso, quindi 0 regole su di se\'', () => {
        const athamaru = ancestries.find(a => a.name === 'Athamaru')!;
        const heritage = getHeritages().find(h => h.name === 'Hopeful Athamaru')!;
        const aura = (heritage.rules as Array<Record<string, unknown>>).find(r => r.key === 'Aura')!;
        const out = deriveAuraSelfRules(aura, { slug: 'hopeful-athamaru', kind: 'heritage' });
        expect(out.rules).toEqual([]);
        expect(out.skipped[0].reason).toContain('not to yourself');
        const c = build({ level: 1, classId: champion.id, ancestryId: athamaru.id, heritageId: heritage.id });
        expect(groupFor(c, 'self:effect:hopeful-athamaru')).toBeUndefined();
        expect(getActiveRules(c).some(r => r.fromAura)).toBe(false);
    });
});

describe('la stessa aura da due fonti', () => {
    it('Overwatch Dedication + Wide Overwatch: una sola regola (stessa aura overwatch-field, stesso effetto)', () => {
        const c = build({ level: 12, feats: [featEntry('Overwatch Dedication', 2), featEntry('Wide Overwatch', 8)] });
        const rules = getActiveRules(c).filter(r => r.fromAura === 'Overwatch Field');
        expect(rules).toHaveLength(1);
        const group = groupFor(c, 'self:effect:overwatch-field');
        expect(group?.effects).toHaveLength(1);
    });

    it('Victor\'s Wreath e Mirrored Aegis (Esemplare) sono coperti da exemplarImmanence: nessuna regola da aura', () => {
        for (const name of ["Victor's Wreath", 'Mirrored Aegis']) {
            const aura = (getClassFeatureByName(name)!.rules as Array<Record<string, unknown>>).find(r => r.key === 'Aura')!;
            expect(deriveAuraSelfRules(aura, { slug: foundrySlug(name), kind: 'classFeature' }).rules).toEqual([]);
        }
    });
});

describe('aura contro i nemici e casi esclusi', () => {
    it('un\'aura `affects: enemies` (Fire Gate) non da nulla al personaggio', () => {
        const fire = getClassFeatureByName('Fire Gate')!;
        const aura = (fire.rules as Array<Record<string, unknown>>).find(r => r.key === 'Aura')!;
        const out = deriveAuraSelfRules(aura, { slug: 'fire-gate', kind: 'classFeature' });
        expect(out.rules).toEqual([]);
        expect(out.skipped.map(s => s.reason)).toEqual(['affects enemies']);
    });

    it('un effetto con `includesSelf: false` esplicito (Aura of Faith) non da nulla', () => {
        const faith = getFeats().find(f => f.name === 'Aura of Faith')!;
        const aura = (faith.rules as Array<Record<string, unknown>>).find(r => r.key === 'Aura')!;
        const out = deriveAuraSelfRules(aura, { slug: 'aura-of-faith', kind: 'feat' });
        expect(out.rules).toEqual([]);
        expect(out.skipped[0].reason).toBe('includesSelf false');
    });

    it('un effetto con regole che la scheda non applica (Wood Gate: PF temporanei) resta fuori per intero', () => {
        const wood = getClassFeatureByName('Wood Gate')!;
        const aura = (wood.rules as Array<Record<string, unknown>>).find(r => r.key === 'Aura')!;
        const out = deriveAuraSelfRules(aura, { slug: 'wood-gate', kind: 'classFeature' });
        expect(out.rules).toEqual([]);
        expect(out.skipped[0].reason).toContain('TempHP');
    });

    it('gli effetti gia\' coperti da codice a mano non si ripetono (Enlightened Presence)', () => {
        expect(AURA_SELF_COVERED_ELSEWHERE.has('Effect: Enlightened Presence')).toBe(true);
        const feat = getFeats().find(f => f.name === 'Enlightened Presence')!;
        const aura = (feat.rules as Array<Record<string, unknown>>).find(r => r.key === 'Aura')!;
        expect(deriveAuraSelfRules(aura, { slug: 'enlightened-presence', kind: 'feat' }).rules).toEqual([]);
    });

    it('gli stendardi del Comandante (varianti per predicato) non sono modellati e restano fuori', () => {
        const gear = getFeats().find(f => f.name === 'Glorious Banner')!;
        const aura = (gear.rules as Array<Record<string, unknown>>).find(r => r.key === 'Aura')!;
        expect(deriveAuraSelfRules(aura, { slug: 'glorious-banner', kind: 'feat' }).rules).toEqual([]);
    });
});

describe('predicato dell\'aura', () => {
    it('Aura Junction (Water): resistenza al fuoco = meta del livello, con aura cinetica + giunzione dell\'acqua', () => {
        const water = getClassFeatureByName('Water Gate')!;
        const aura = (water.rules as Array<Record<string, unknown>>).find(r => r.key === 'Aura')!;
        const out = deriveAuraSelfRules(aura, { slug: 'water-gate', kind: 'classFeature' });
        expect(out.rules).toHaveLength(1);
        expect(out.rules[0].rule).toMatchObject({ key: 'Resistance', type: 'fire', value: 'floor(@actor.level/2)', predicate: ['self:effect:kinetic-aura', 'junction:water:aura'] });
        expect(out.toggle).toBeUndefined();
    });

    it('un\'aura senza atomo attivabile riceve la spunta propria `self:effect:<slug dell\'aura>`: mai sempre accesa', () => {
        const feat = getFeats().find(f => f.name === 'Aura of Confidence')!;
        const aura = (feat.rules as Array<Record<string, unknown>>).find(r => r.key === 'Aura')!;
        const out = deriveAuraSelfRules(aura, { slug: 'aura-of-confidence', kind: 'feat' });
        expect(out.toggle).toBe('self:effect:aura-of-confidence');
        expect(out.rules[0].rule.predicate).toEqual(['self:effect:aura-of-confidence', 'item:trait:mental']);
    });
});

describe('etichette delle spunte d\'aura', () => {
    it('ogni spunta aggiunta ha un\'etichetta in inglese e in italiano (o e\' lo slug di un talento, tradotto dal pannello)', () => {
        const sources: Array<{ name: string; slug: string; kind: string; rules?: unknown }> = [
            ...getFeats().map(f => ({ name: f.name, slug: foundrySlug(f.name), kind: 'feat', rules: f.rules })),
            ...getHeritages().map(h => ({ name: h.name, slug: foundrySlug(h.name), kind: 'heritage', rules: h.rules })),
            ...getGear().map(g => ({ name: g.name, slug: foundrySlug(g.name), kind: 'item', rules: g.rules })),
            ...['Mirrored Aegis', "Victor's Wreath"].map(n => ({ name: n, slug: foundrySlug(n), kind: 'classFeature', rules: getClassFeatureByName(n)?.rules })),
        ];
        const featSlugs = new Set(getFeats().map(f => foundrySlug(f.name)));
        const missing: string[] = [];
        for (const s of sources) {
            for (const aura of ((s.rules ?? []) as Array<Record<string, unknown>>).filter(r => r?.key === 'Aura')) {
                const toggle = deriveAuraSelfRules(aura, s).toggle;
                if (!toggle) continue;
                const key = `situational.situation.${toggle}`;
                const slug = toggle.split(':').pop()!;
                if (!(key in en && key in itDict) && !featSlugs.has(slug)) missing.push(`${s.name}: ${toggle}`);
            }
        }
        expect([...new Set(missing)]).toEqual([]);
    });
});

// SF2-L11 punto 1: `@item.level` di un effetto d'aura. In Foundry il livello dell'effetto trasmesso e' `aura.level` (se la regola `Aura`
// lo dichiara; actor/base.ts: `source.system.level.value = aura.level ?? source.system.level.value`), altrimenti il livello proprio
// dell'effetto; per una sorgente di tipo effetto, `aura.level` e' il livello di quell'effetto (aura.ts, afterPrepareData).
// Le tre Porte del Cineticista dichiarano `level: "@actor.level"`: li' la sostituzione `@item.level` -> `@actor.level` e' giusta.
describe('livello dell\'effetto d\'aura (@item.level)', () => {
    const kineticist = classes.find(c => c.name === 'Kineticist')!;
    const human = ancestries.find(a => a.name === 'Human')!;
    const water = (level: number) => recalculateCharacter({
        ...createEmptyCharacter(), classId: kineticist.id, ancestryId: human.id, level, classSpecializationId: getClassFeatureByName('Water Gate')!.id,
        kineticistJunctions: { 5: { choice: 'expand_the_portal', junctionIds: ['water_gate_aura_junction'] } },
    } as Partial<Character> as Character);
    const fire = (c: Character) => c.resistances.find(r => r.type === 'fire')?.value;
    const auraOf = (name: string) => (getClassFeatureByName(name)!.rules as Array<Record<string, unknown>>).find(r => r.key === 'Aura')!;

    it('Water Gate (aura cinetica accesa): resistenza al fuoco = meta del livello del personaggio: 2 al 5, 6 al 13', () => {
        expect(fire(toggle(water(5), 'self:effect:kinetic-aura'))).toBe(2);
        expect(fire(toggle(water(13), 'self:effect:kinetic-aura'))).toBe(6);
    });

    it('le Porte del Cineticista dichiarano level "@actor.level": formule di Fire / Water / Wood Gate al 5 e al 13', () => {
        // Water Gate: la regola esce da deriveAuraSelfRules (sostituzione di produzione). Fire Gate (aura contro i nemici, formula con
        // l'origine) e Wood Gate (PF temporanei, regola non applicata) non producono regole proprie: la sostituzione che fa
        // deriveAuraSelfRules si ottiene con la stessa auraEffectLevel (esportata), non scritta a mano nel test.
        const at = (gate: string, level: number) => {
            const aura = auraOf(gate);
            expect(aura.level).toBe('@actor.level');
            const effect = getAuraEffect((aura.effects as Array<{ uuid: string }>)[0].uuid)!;
            const rule = effect.rules.find(r => typeof r.value === 'string' && r.value.includes('@item.level'))!;
            const levelText = auraEffectLevel(aura, { kind: 'classFeature' }, effect.level)!;
            const character = recalculateCharacter({ ...createEmptyCharacter(), classId: kineticist.id, ancestryId: human.id, level } as Character);
            if (gate === 'Water Gate') {
                const derived = deriveAuraSelfRules(aura, { slug: 'water-gate', kind: 'classFeature' }).rules[0].rule;
                return evaluateFormulaWithCharacter(String(derived.value), character);
            }
            return evaluateFormulaWithCharacter(String(rule.value).replace(/@item\.level\b/g, levelText), character);
        };
        expect([at('Fire Gate', 5), at('Fire Gate', 13)]).toEqual([2, 6]);   // max(1, floor(L/2))
        expect([at('Water Gate', 5), at('Water Gate', 13)]).toEqual([2, 6]); // floor(L/2)
        expect([at('Wood Gate', 5), at('Wood Gate', 13)]).toEqual([1, 2]);   // ternary(gte(L,15), 3, ternary(gte(L,10), 2, 1))
        // e queste due non arrivano alla scheda, per motivi diversi (lo dichiara deriveAuraSelfRules)
        const reason = (gate: string) => deriveAuraSelfRules(auraOf(gate), { slug: 'x', kind: 'classFeature' }).skipped[0].reason;
        expect(reason('Fire Gate')).toBe('affects enemies');
        expect(reason('Wood Gate')).toContain('TempHP');
    });

    // Regola sintetica: l'effetto di Water Gate con livelli d'aura diversi (la scheda non deve forzare sempre il livello del PG)
    const waterEffect = (level?: unknown) => ({ key: 'Aura', slug: 'test-aura', ...(level === undefined ? {} : { level }), effects: [{ uuid: 'Compendium.pf2e.feat-effects.Item.Effect: Aura Junction (Water)', affects: 'allies' }] });
    const value = (aura: Record<string, unknown>, source: { slug: string; kind: string; level?: number }) => deriveAuraSelfRules(aura, source).rules[0]?.rule.value;

    it('aura con `level` numerico: vale quel numero, non il livello del personaggio', () => {
        expect(value(waterEffect(8), { slug: 'x', kind: 'feat' })).toBe('floor(8/2)');
    });
    it('aura senza `level` da talento/privilegio: vale il livello proprio dell\'effetto (non quello del personaggio)', () => {
        expect(value(waterEffect(), { slug: 'x', kind: 'feat' })).toBe('floor(1/2)');
    });
    it('aura senza `level` emanata da un effetto: vale il livello di quell\'effetto', () => {
        expect(value(waterEffect(), { slug: 'x', kind: 'effect', level: 6 })).toBe('floor(6/2)');
    });
    it('`level: "@actor.level"` resta il livello del personaggio', () => {
        expect(value(waterEffect('@actor.level'), { slug: 'x', kind: 'classFeature' })).toBe('floor(@actor.level/2)');
    });

    // Rilievo di revisione: un `level` testuale non risolvibile scarta solo gli effetti che leggono @item.level; un numero scritto come testo vale come numero
    const lifeEffect = (level: unknown) => ({ key: 'Aura', slug: 'test-life', level, effects: [{ uuid: 'Compendium.pf2e.feat-effects.Item.Effect: Aura of Life', affects: 'allies' }] });
    const resistanceValue = (aura: Record<string, unknown>) => deriveAuraSelfRules(aura, { slug: 'x', kind: 'feat' }).rules.find(r => r.rule.key === 'Resistance')?.rule.value;

    it('`level: "1"` (numero scritto come testo) + effetto con Resistance fissa 5: l\'effetto c\'e\'', () => {
        expect(resistanceValue(lifeEffect('1'))).toBe(5);
    });
    it('`level: "1"` + effetto floor(@item.level/2): vale 0 (livello 1)', () => {
        expect(value(waterEffect('1'), { slug: 'x', kind: 'feat' })).toBe('floor(1/2)');
        expect(evaluateFormulaWithCharacter(String(value(waterEffect('1'), { slug: 'x', kind: 'feat' })), createEmptyCharacter() as Character)).toBe(0);
    });
    it('`level: "@foo"` (formula non risolvibile) + effetto fisso: l\'effetto c\'e\' comunque', () => {
        expect(resistanceValue(lifeEffect('@foo'))).toBe(5);
    });
    it('`level: "@foo"` + effetto che legge @item.level: scartato, con il motivo', () => {
        const out = deriveAuraSelfRules(waterEffect('@foo'), { slug: 'x', kind: 'feat' });
        expect(out.rules).toEqual([]);
        expect(out.skipped[0].reason).toContain('level formula');
    });
});
