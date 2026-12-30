import { describe, expect, it } from 'vitest';
import { loadCreature } from './creatureIndex';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { foundryCreatureToGMMonster } from '../utils/foundryCreatureToGMMonster';
import {
    GLOSSARY_ENTRIES, GLOSSARY_EXCLUDED, athleticsBonusFromSkills, escapeDcFromSkills, explainAttackEffect, findGlossaryEntry, getGlossaryEntry, parseAttackEffects,
    outcomeConditions, outcomeNoteKey, maneuverOutcome, strikeDistanceFeet,
} from './monsterAbilityGlossary';

const packFiles = import.meta.glob('./pf2e/bestiary-ability-glossary-srd/*.json', { eager: true, import: 'default' }) as Record<string, { name: string }>;
const packSlugs = Object.keys(packFiles).map(path => /([^/]+)\.json$/.exec(path)![1]);

it('ogni effetto di Colpo ha la stessa spiegazione anche scritto in italiano', () => {
    for (const entry of GLOSSARY_ENTRIES) {
        if (!entry.strike) continue;
        const name = entry.strike.nameIt;
        expect.soft(parseAttackEffects('1d8 tagliente più ' + name).map(e => e.entry.textKey)).toEqual([entry.textKey]);
        expect.soft(explainAttackEffect(name)).toBe(entry.textKey);
    }
    expect(parseAttackEffects('1d6 più Spingere o Tirare 3 m').map(e => e.entry.slug)).toEqual(['push', 'pull']);
    expect(strikeDistanceFeet(parseAttackEffects('1d6 più Spingere Migliorato 1,5 m')[0].token)).toBe(5);
    expect(parseAttackEffects('1d6 più Afferrare plus grab')).toHaveLength(1);
});

describe('copertura del pack bestiary-ability-glossary-srd', () => {
    it('il pack è stato letto', () => {
        expect(packSlugs.length).toBeGreaterThan(40);
    });

    it('ogni slug del pack ha una voce oppure è nella lista degli esclusi dichiarata', () => {
        const missing = packSlugs.filter(slug => !getGlossaryEntry(slug) && !(slug in GLOSSARY_EXCLUDED));
        expect(missing).toEqual([]);
    });

    it('nessuna voce è sia presente sia esclusa, e nessuna voce o esclusione è fuori dal pack', () => {
        for (const slug of Object.keys(GLOSSARY_EXCLUDED)) {
            expect(getGlossaryEntry(slug)).toBeUndefined();
            expect(packSlugs).toContain(slug);
        }
        for (const item of GLOSSARY_ENTRIES) expect(packSlugs).toContain(item.slug);
    });

    it('il nome di ogni voce coincide con il nome del file nel pack', () => {
        const nameBySlug = new Map(Object.entries(packFiles).map(([path, json]) => [/([^/]+)\.json$/.exec(path)![1], json.name]));
        for (const item of GLOSSARY_ENTRIES) expect(item.name, item.slug).toBe(nameBySlug.get(item.slug));
    });

    it('ogni voce ha il testo in inglese e in italiano, senza piedi nel testo italiano', () => {
        for (const item of GLOSSARY_ENTRIES) {
            const english = (en as Record<string, string>)[item.textKey];
            const italian = (itDict as Record<string, string>)[item.textKey];
            expect(english, `${item.slug} en`).toBeTruthy();
            expect(italian, `${item.slug} it`).toBeTruthy();
            expect(italian, `${item.slug} it ft`).not.toMatch(/\b(ft|feet|foot)\b/i);
            expect(italian, `${item.slug} it accerchiamento`).not.toMatch(/accerchiamento/i);
        }
    });

    it('le chiavi di contorno (costo, prova, CD per Sfuggire) esistono in entrambe le lingue', () => {
        const keys = ['gm.glossary.show', 'gm.glossary.cost.one', 'gm.glossary.cost.free', 'gm.glossary.check.none', 'gm.glossary.check.athletics-fortitude',
            'gm.glossary.check.athletics-reflex', 'gm.glossary.noMap', 'gm.glossary.escapeDc', 'gm.glossary.escapeDcMissing'];
        for (const key of keys) {
            expect((en as Record<string, string>)[key], key).toBeTruthy();
            expect((itDict as Record<string, string>)[key], key).toBeTruthy();
        }
    });
});

describe('findGlossaryEntry', () => {
    it('riconosce i nomi delle azioni, anche con numeri, parentesi, maiuscole e nomi pre-Remaster', () => {
        expect(findGlossaryEntry('Grab')?.slug).toBe('grab');
        expect(findGlossaryEntry('Improved Grab')?.slug).toBe('improved-grab');
        expect(findGlossaryEntry('Regeneration 20 (deactivated by acid or fire)')?.slug).toBe('regeneration');
        expect(findGlossaryEntry('Low Light Vision')?.slug).toBe('low-light-vision');
        expect(findGlossaryEntry('Negative Healing')?.slug).toBe('void-healing');
        expect(findGlossaryEntry('swallow whole')?.slug).toBe('swallow-whole');
    });

    it('un nome che non è del glossario non produce niente', () => {
        expect(findGlossaryEntry('Breath Weapon')).toBeUndefined();
        expect(findGlossaryEntry('')).toBeUndefined();
        expect(findGlossaryEntry('Grabbing Tongue')).toBeUndefined();
    });
});

describe('explainAttackEffect', () => {
    it('restituisce la chiave del testo per gli effetti del glossario', () => {
        expect(explainAttackEffect('improved-grab')).toBe('gm.glossary.improved-grab');
        expect(explainAttackEffect('grab')).toBe('gm.glossary.grab');
        expect(explainAttackEffect('Knockdown')).toBe('gm.glossary.knockdown');
        expect(explainAttackEffect('improved knockdown')).toBe('gm.glossary.improved-knockdown');
        expect(explainAttackEffect('Push 10 feet')).toBe('gm.glossary.push');
        expect(explainAttackEffect('pull')).toBe('gm.glossary.pull');
    });

    it('gli effetti sconosciuti danno undefined, senza errori né testo vuoto', () => {
        expect(explainAttackEffect('ghoul fever')).toBeUndefined();
        expect(explainAttackEffect('')).toBeUndefined();
        expect(explainAttackEffect('improved pull')).toBeUndefined();
        expect(explainAttackEffect('grabby tentacles')).toBeUndefined();
    });
});

describe('parseAttackEffects', () => {
    it('B467: «Push or Pull 5 feet» è riconosciuto come entrambe le opzioni, con la stessa distanza', () => {
        const effects = parseAttackEffects('1d8 bludgeoning plus Push or Pull 5 feet');
        expect(effects.map(effect => effect.entry.slug)).toEqual(['push', 'pull']);
        expect(effects.map(effect => strikeDistanceFeet(effect.token))).toEqual([5, 5]);
        expect(parseAttackEffects('1d8 plus pull or push 10 feet').map(effect => effect.entry.slug)).toEqual(['pull', 'push']);
    });

    it('legge gli effetti dopo il danno', () => {
        expect(parseAttackEffects('1d10+4 piercing plus grab').map(effect => effect.entry.slug)).toEqual(['grab']);
        expect(parseAttackEffects('2d8+9 bludgeoning plus improved grab, improved knockdown').map(effect => effect.entry.slug)).toEqual(['improved-grab', 'improved-knockdown']);
        expect(parseAttackEffects('1d8 slashing plus 1d6 fire plus Push 10 feet').map(effect => effect.token)).toEqual(['Push 10 feet']);
    });

    it('niente effetti: danno semplice, effetti propri della creatura, stringa vuota', () => {
        expect(parseAttackEffects('1d6+2 slashing')).toEqual([]);
        expect(parseAttackEffects('2d6 piercing plus ghoul fever')).toEqual([]);
        expect(parseAttackEffects('')).toEqual([]);
    });

    it('un effetto ripetuto compare una volta sola', () => {
        expect(parseAttackEffects('1d6 piercing plus grab, grab')).toHaveLength(1);
    });
});

describe('voci con effetto sul Colpo', () => {
    it('Grab e Improved Grab (Remaster): azione (gratuita se Improved), Atletica contro Tempra, CD per Sfuggire', () => {
        expect(getGlossaryEntry('grab')?.strike).toMatchObject({ improved: false, check: 'athletics-fortitude', escape: true, nameIt: 'Afferrare' });
        expect(getGlossaryEntry('improved-grab')?.strike).toMatchObject({ improved: true, check: 'athletics-fortitude', escape: true, nameIt: 'Afferrare Migliorato' });
        expect(getGlossaryEntry('improved-knockdown')?.strike?.nameIt).toBe('Sgambettare Migliorato');
        expect(getGlossaryEntry('improved-push')?.strike?.nameIt).toBe('Spingere Migliorato');
    });

    it('Knockdown, Push e Pull: prova di Atletica contro Riflessi o Tempra, senza CD per Sfuggire', () => {
        expect(getGlossaryEntry('knockdown')?.strike).toMatchObject({ check: 'athletics-reflex', escape: false, nameIt: 'Sgambettare' });
        expect(getGlossaryEntry('push')?.strike).toMatchObject({ check: 'athletics-fortitude', nameIt: 'Spingere' });
        expect(getGlossaryEntry('pull')?.strike).toMatchObject({ check: 'athletics-fortitude', nameIt: 'Tirare' });
        expect(getGlossaryEntry('improved-push')?.strike).toMatchObject({ improved: true, base: 'push' });
    });
});

describe('escapeDcFromSkills', () => {
    it('10 + Atletica', () => {
        expect(escapeDcFromSkills('Acrobatics +8, Athletics +14')).toBe(24);
        expect(escapeDcFromSkills('Athletics +0')).toBe(10);
        expect(escapeDcFromSkills('Atletica +11')).toBe(21);
        expect(escapeDcFromSkills('Athletics -1')).toBe(9);
    });

    it('athleticsBonusFromSkills dà il modificatore stampato', () => {
        expect(athleticsBonusFromSkills('Acrobatics +8, Athletics +14')).toBe(14);
        expect(athleticsBonusFromSkills('Athletics -1')).toBe(-1);
        expect(athleticsBonusFromSkills('Stealth +7')).toBeNull();
    });

    it('senza Atletica: null (anche con Atletica solo dentro una parentesi o nel nome di un\'altra abilità)', () => {
        expect(escapeDcFromSkills('Stealth +7')).toBeNull();
        expect(escapeDcFromSkills('')).toBeNull();
        expect(escapeDcFromSkills('Stealth +7 (Athletics +20 in water)')).toBeNull();
    });
});

describe('campione di 10 creature', () => {
    const sample = ['adamantine-dragon-adult-spellcaster', 'adamantine-dragon-ancient-spellcaster', 'aapoph-serpentfolk', 'aapoph-granitescale', 'ankylosaurus',
        'azuretzi', 'barghest', 'crawling-hand', 'desert-drake', 'forest-troll'];
    // Nome di azione che il pack del glossario conosce (stessa normalizzazione dei nomi del pack)
    const packNames = new Set(Object.entries(packFiles)
        .filter(([path]) => !(/([^/]+)\.json$/.exec(path)![1] in GLOSSARY_EXCLUDED))
        .map(([, json]) => json.name.toLowerCase().replace(/[^a-z0-9]+/g, '')));

    it('ogni azione col nome di una voce del pack è risolta, e ogni effetto del Colpo del glossario ha il suo testo', async () => {
        const resolved = new Set<string>();
        for (const id of sample) {
            const creature = await loadCreature(id);
            expect(creature, id).not.toBeNull();
            const monster = foundryCreatureToGMMonster(creature!, { id: `db:${id}` });
            for (const action of monster.actions) {
                const normal = action.name.toLowerCase().replace(/[^a-z0-9]+/g, '');
                const found = findGlossaryEntry(action.name);
                // Gli esclusi dichiarati restano senza spiegazione, tutti gli altri nomi del pack no
                if (packNames.has(normal)) expect(found, `${id}: ${action.name}`).toBeDefined();
                if (found) resolved.add(found.slug);
            }
            for (const attack of monster.attacks) {
                for (const effect of parseAttackEffects(attack.damage)) {
                    expect((en as Record<string, string>)[effect.entry.textKey], `${id}: ${effect.token}`).toBeTruthy();
                    resolved.add(effect.entry.slug);
                }
            }
        }
        // Il campione copre le famiglie principali: presa, Sgambettare, Spingere, Divorare, Calpestare, Stritolare, Sensi/aure
        for (const slug of ['grab', 'improved-grab', 'knockdown', 'push', 'swallow-whole', 'trample', 'constrict', 'frightful-presence', 'change-shape', 'void-healing', 'reactive-strike', 'rend']) {
            expect(resolved.has(slug), `nel campione manca ${slug}`).toBe(true);
        }
    }, 60000);
});

// Player Core pp. 235-236: Grapple (Afferrare), Trip (Sgambettare), Shove (Spingere), Reposition (Riposizionare)
describe('outcomeConditions (esito della manovra del mostro dopo il Colpo)', () => {
    it('Grab: successo Afferrato, critico Trattenuto, fallimento nessuna condizione', () => {
        expect(outcomeConditions('grab', 'success')).toEqual(['grabbed']);
        expect(outcomeConditions('grab', 'criticalSuccess')).toEqual(['restrained']);
        expect(outcomeConditions('grab', 'failure')).toEqual([]);
        expect(outcomeConditions('grab', 'criticalFailure')).toEqual([]);
    });
    it('Knockdown: Prono con successo e con successo critico', () => {
        expect(outcomeConditions('knockdown', 'success')).toEqual(['prone']);
        expect(outcomeConditions('knockdown', 'criticalSuccess')).toEqual(['prone']);
        expect(outcomeConditions('knockdown', 'failure')).toEqual([]);
    });
    it('Push e Pull: spostano, nessuna condizione', () => {
        for (const degree of ['criticalSuccess', 'success', 'failure', 'criticalFailure'] as const) {
            expect(outcomeConditions('push', degree)).toEqual([]);
            expect(outcomeConditions('pull', degree)).toEqual([]);
        }
    });
    it('note a parole per gli esiti senza condizione (spostamento, danno del critico, effetti sul mostro)', () => {
        expect(outcomeNoteKey('knockdown', 'criticalSuccess')).toBe('gm.maneuver.note.knockdown.criticalSuccess');
        expect(outcomeNoteKey('grab', 'criticalFailure')).toBe('gm.maneuver.note.grab.criticalFailure');
        expect(outcomeNoteKey('push', 'success')).toBe('gm.maneuver.note.push.success');
        expect(outcomeNoteKey('pull', 'failure')).toBeNull();
        expect(outcomeNoteKey('grab', 'success')).toBeNull();
    });
});

describe('maneuverOutcome', () => {
    it('totale 22 contro CD 18 = successo, Afferrato; 30 contro 18 = successo critico, Trattenuto', () => {
        expect(maneuverOutcome({ effect: 'grab', total: 22, natural: 12, dc: 18 })).toMatchObject({ degree: 'success', conditions: ['grabbed'] });
        expect(maneuverOutcome({ effect: 'grab', total: 30, natural: 16, dc: 18 })).toMatchObject({ degree: 'criticalSuccess', conditions: ['restrained'] });
    });
    it('20 e 1 naturali spostano il grado di uno', () => {
        expect(maneuverOutcome({ effect: 'grab', total: 22, natural: 20, dc: 18 })?.degree).toBe('criticalSuccess');
        expect(maneuverOutcome({ effect: 'grab', total: 22, natural: 1, dc: 18 })?.degree).toBe('failure');
    });
    it('senza CD valida nessun esito', () => {
        expect(maneuverOutcome({ effect: 'grab', total: 22, natural: 12, dc: null })).toBeNull();
        expect(maneuverOutcome({ effect: 'grab', total: 22, natural: 12, dc: NaN })).toBeNull();
    });
});

describe('Riposizionare: fallimento critico e distanza scritta sul Colpo (Player Core p. 235, Monster Core p. 359)', () => {
    it('Pull: il fallimento critico ha la sua frase (il bersaglio sposta il mostro)', () => {
        expect(outcomeNoteKey('pull', 'criticalFailure')).toBe('gm.maneuver.note.pull.criticalFailure');
        expect(outcomeNoteKey('pull', 'failure')).toBeNull();
        expect(en['gm.maneuver.note.pull.criticalFailure' as keyof typeof en]).toBeTruthy();
        expect(itDict['gm.maneuver.note.pull.criticalFailure' as keyof typeof itDict]).toBeTruthy();
    });
    it('strikeDistanceFeet: «push 10 feet» = 10, «Pull 5 ft» = 5; senza numero o per altri effetti null', () => {
        expect(strikeDistanceFeet('push 10 feet')).toBe(10);
        expect(strikeDistanceFeet('Improved Push 20 feet')).toBe(20);
        expect(strikeDistanceFeet('Pull 5 ft')).toBe(5);
        expect(strikeDistanceFeet('push')).toBeNull();
        expect(strikeDistanceFeet('grab')).toBeNull();
    });
    it('con la distanza del Colpo il successo usa la variante .successDistance, il critico e il resto no', () => {
        expect(outcomeNoteKey('push', 'success', 10)).toBe('gm.maneuver.note.push.successDistance');
        expect(outcomeNoteKey('pull', 'success', 10)).toBe('gm.maneuver.note.pull.successDistance');
        expect(outcomeNoteKey('push', 'success', null)).toBe('gm.maneuver.note.push.success');
        expect(outcomeNoteKey('push', 'criticalSuccess', 10)).toBe('gm.maneuver.note.push.criticalSuccess');
        expect(maneuverOutcome({ effect: 'push', total: 22, natural: 12, dc: 18, distanceFeet: 10 })).toMatchObject({ noteKey: 'gm.maneuver.note.push.successDistance', distanceFeet: 10 });
        for (const key of ['push', 'pull']) {
            expect(en[`gm.maneuver.note.${key}.successDistance` as keyof typeof en]).toContain('{distance}');
            expect(itDict[`gm.maneuver.note.${key}.successDistance` as keyof typeof itDict]).toContain('{distance}');
        }
    });
});

describe('distanza dal danno del Colpo', () => {
    it('«2d10+12 bludgeoning plus Push 10 feet» e «plus Improved Push 20 feet»: il token porta la distanza', () => {
        expect(strikeDistanceFeet(parseAttackEffects('2d10+12 bludgeoning plus Push 10 feet')[0].token)).toBe(10);
        expect(strikeDistanceFeet(parseAttackEffects('1d8 piercing plus Improved Grab, Improved Push 20 feet')[1].token)).toBe(20);
        expect(strikeDistanceFeet(parseAttackEffects('1d8 plus Grab')[0].token)).toBeNull();
    });
});
