/**
 * SF2 QA1, lotto E: testi italiani rimasti in inglese (B12-B19, D04). Un controllo per punto.
 */
import { describe, expect, it, beforeAll } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { ancestries } from '../data';
import { getFeats, getHeritages, getActions } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { loadContentTranslations } from '../data/i18n';
import { getContentNameIt, getContentDescriptionIt } from '../data/translations';
import { parseFeatChoices } from './featChoiceParsing';
import { recalculateCharacter } from './characterRecalculator';
import { getRuleGrantedStrikes } from './grantedUnarmedStrikes';
import { getArchetypeFeatLevel } from './werecreatureArchetype';
import { localizeSourceName } from './sourceNameLabel';
import { localizeTrait } from './traitLabel';
import { getTactics } from '../data/tactics';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';

beforeAll(async () => { await loadContentTranslations(); });

describe('B12: tattiche del Comandante, nomi italiani dai dati delle azioni', () => {
    it('ogni tattica ha un nome italiano (nessun nome inglese rimasto)', () => {
        const senza = getTactics().filter(t => !getContentNameIt('action', t.name)).map(t => t.name);
        expect(senza).toEqual([]);
    });
    it('«Shadows in the Moonlight» e «Wait For It...»', () => {
        expect(getContentNameIt('action', 'Shadows in the Moonlight')).toBe('Ombre al Chiaro di Luna');
        expect(getContentNameIt('action', 'Wait For It...')).toBe('Aspetta...');
        expect(getActions().find(a => a.name === 'Wait For It...')?.nameIt).toBe('Aspetta...');
    });
});

describe('B13/B16/B17/B18: stringhe e dizionari', () => {
    it('B13: le Esoteriche del Taumaturgo usano l\'ordine italiano', () => {
        expect(getContentNameIt('feat', 'Talisman Esoterica')).toBe('Esoterica del Talismano');
        expect(getContentNameIt('feat', 'Scroll Esoterica')).toBe('Esoterica della Pergamena');
    });
    it('B16: opzioni Fallimento / Fallimento critico, condizione «miss», nome con qualificatore tra parentesi', () => {
        for (const k of ['failure', 'critical-failure']) {
            expect(itDict[`situational.pickOption.${k}`]).toBeTruthy();
            expect(enDict[`situational.pickOption.${k}`]).toBeTruthy();
        }
        expect(itDict['situational.situation.miss']).toBe('Colpo mancato');
        expect(localizeSourceName('Devise a Stratagem (Int)', 'it')).toBe('Escogitare uno Stratagemma (Int)');
        expect(localizeSourceName('Strategic Strike', 'it')).toBe('Colpo Strategico');
    });
    it('B15: i talenti dell\'archetipo Spadaccino hanno un nome italiano (il modale li passa da fn)', () => {
        for (const n of ['Swashbuckler Dedication', 'Evasiveness', "Swashbuckler's Riposte", "Swashbuckler's Speed"]) {
            expect(getContentNameIt('feat', n), n).toBeTruthy();
        }
    });
    it('B17: Radici Profonde, badge in italiano (chiave dei dizionari, non testo fisso)', () => {
        expect(itDict['psychic.deepRootsEffect']).toBe("1d6 mentale / rango dell'incantesimo");
        expect(enDict['psychic.deepRootsEffect']).toBe('1d6 mental / spell rank');
    });
    it('B18: tutti i tratti attached-to-* dei dati hanno un nome italiano e le chiavi traits.* in EN e IT', () => {
        const slugs = ['shield', 'a-thrown-weapon', 'crossbow-or-firearm', 'crossbow-or-firearm-firing-mechanism', 'crossbow-or-firearm-scope', 'firearm', 'firearm-scope', 'melee-weapon', 'ships-bow'];
        for (const s of slugs) {
            const slug = `attached-to-${s}`;
            expect(localizeTrait(slug, 'it', undefined, true), slug).toMatch(/^Attaccato /);
            expect(itDict[`traits.${slug}`], `it ${slug}`).toBeTruthy();
            expect(enDict[`traits.${slug}`], `en ${slug}`).toBeTruthy();
        }
        expect(localizeTrait('attached-to-shield', 'it', undefined, true)).toBe('Attaccato allo Scudo');
    });
});

describe('«Dedicazione» non resta nelle stringhe (il glossario dice «Dedizione»)', () => {
    it('nessun file sorgente italiano (non test, non dati pf2e) contiene «Dedicazione»', async () => {
        const { readFileSync, readdirSync, statSync } = await import('node:fs');
        const { join } = await import('node:path');
        const found: string[] = [];
        const walk = (dir: string) => {
            for (const name of readdirSync(dir)) {
                const p = join(dir, name);
                if (statSync(p).isDirectory()) { if (name !== 'pf2e' && name !== 'module' && name !== 'scripts' && name !== 'util') walk(p); continue; }
                if (!/\.(ts|tsx|json)$/.test(name) || /\.test\./.test(name)) continue;
                if (/dedicazion/i.test(readFileSync(p, 'utf8'))) found.push(p);
            }
        };
        walk('src');
        expect(found).toEqual([]);
    });
});

describe('P4: «deed», «Change Shape», «Svolazzo» (tratto) nei testi italiani', () => {
    it('i testi italiani usano impresa, Cambiare Forma e Sfoggio', async () => {
        const { readFileSync } = await import('node:fs');
        const gun = readFileSync('src/components/desktop/GunslingerArchetypeModal.tsx', 'utf8');
        expect(gun).not.toContain('il deed iniziale');
        expect(gun).toContain("l'impresa iniziale");
        expect(gun).not.toContain("'Deed:' :");
        expect(gun).toContain("'Impresa:'");
        // nessun «Deed/Deedi» nei rami italiani dei due modali del Pistolero
        const gunModal = readFileSync('src/components/desktop/GunslingerModal.tsx', 'utf8');
        for (const [nome, src] of [['GunslingerArchetypeModal', gun], ['GunslingerModal', gunModal]] as const) {
            expect(src, nome).not.toMatch(/'it'\s*\?\s*'[^']*Deed/);
            expect(src, nome).not.toMatch(/'it'\s*\?\s*`[^`]*Deed/);
            expect(src, nome).not.toMatch(/^\s*\? '[^']*\b[Dd]eed/m);
        }
        // «Level» non resta fuori dai rami inglesi: niente «Level N» a vista nel JSX né nelle stringhe italiane
        for (const [nome, src] of [['GunslingerArchetypeModal', gun], ['GunslingerModal', gunModal]] as const) {
            expect(src, nome).not.toMatch(/\bLevel \{/); // «Level {x}» scritto direttamente nel JSX
            expect(src, nome).not.toMatch(/'it'\s*\?\s*'[^']*\bLevel\b/);
            expect(src, nome).not.toMatch(/^\s*\? '[^']*\bLevel\b/m);
        }
        expect(gun).toContain('(Livello 6)');
        expect(gunModal).toContain("'Impresa iniziale'");
        expect(gunModal).toContain("'Impresa avanzata'");
        expect(gunModal).toContain("'Impresa maggiore'");
        // nessun doppio due punti nei campi «Forma Animale:» del modale Werecreature
        expect(readFileSync('src/components/desktop/WerecreatureArchetypeModal.tsx', 'utf8')).not.toMatch(/'it' \? '[^']*:' :[^}]*\}:/);
        const were = readFileSync('src/components/desktop/WerecreatureArchetypeModal.tsx', 'utf8');
        expect(were).not.toMatch(/(per usare|usare|Usando|Ottieni) Change Shape/);
        expect(were).toContain('usare Cambiare Forma');
        expect(were).not.toContain('3 azioni invece che 3 azioni');
        expect(were).not.toContain('il talento Toughness,');
        expect(were).not.toContain('tipo werecreature');
        // rami italiani: «Werecreature» (anche maiuscolo) resta solo nei rami inglesi e nei nomi dei talenti inglesi
        const itBranches = [
            ...[...were.matchAll(/'it'\s*\?\s*'((?:[^'\\]|\\.)*)'/g)].map(m => m[1]), // `language === 'it' ? '…' : '…'`
            ...were.split('\n').filter(l => /^\s*\? '/.test(l)), // ramo italiano su una riga a sé
        ].join('\n');
        expect(itBranches).not.toMatch(/Werecreature|werecreature|Change Shape/);
        expect(were).toContain('Archetipo Creatura Mutaforma');
        // niente livelli scritti a mano nelle schede dei talenti
        expect(were).not.toMatch(/feat-level">\{t\('character\.level'\)\} \d+</);
        const ticks = readFileSync('src/utils/strikeOutcomeTicks.ts', 'utf8');
        expect(ticks).toContain('Uno Sfoggio:');
        expect(ticks).not.toContain('Uno Svolazzo');
    });
    it('Werecreature: i livelli delle schede vengono dai dati (Ibridazione Rapida 14, Ali della Luna 12, Crescita Terribile 10, Bestia Immortale 12)', () => {
        expect(getArchetypeFeatLevel('Rapid Hybridization')).toBe(14);
        expect(getArchetypeFeatLevel('Wings of the Moon')).toBe(12);
        expect(getArchetypeFeatLevel('Dire Growth')).toBe(10);
        expect(getArchetypeFeatLevel('Undying Beast')).toBe(12);
    });
});

describe('D04: Sprite\'s Spark del retaggio Firefly', () => {
    const build = (heritage: string, choices?: string[]) => {
        const a = ancestries.find(x => x.name === 'Sprite')!;
        const h = getHeritages().find(x => x.name === heritage)!;
        const f = getFeats().find(x => x.name === "Sprite's Spark")!;
        const feat = { featId: f.rawId || f.id, level: 1, source: 'ancestry', slotType: 'ancestry', ...(choices ? { choices } : {}) } as CharacterFeat;
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 5, ancestryId: a.id, heritageId: h.id, feats: [feat] } as unknown as Character);
        return getRuleGrantedStrikes(c).find(w => w.id.includes('sprites-spark'))!;
    };
    it('senza nessuna scelta fatta il tipo viene dal retaggio (mai «senza tipo»)', () => {
        expect(build('Firefly Sprite').damageType).toBe('fire');
        expect(build('Draxie Sprite').damageType).toBe('mental');
        expect(build('Melixie Sprite').damageType).toBe('poison');
    });
    it('una scelta salvata che non vale più per il retaggio attuale (Draxie, poi Firefly) non si legge: vale il predefinito del retaggio', () => {
        const draxie = JSON.stringify({ damageType: 'mental', strikeLabel: 'Draxie' });
        expect(build('Firefly Sprite', [draxie]).damageType).toBe('fire');
        expect(build('Draxie Sprite', [draxie]).damageType).toBe('mental');
    });
    it('Leungli: tipo contundente (Tian Xia Character Guide: «surging splash (bludgeoning)»), come la ChoiceSet di Foundry', () => {
        expect(build('Leungli').damageType).toBe('bludgeoning');
    });
    it('i 4 retaggi del Tian Xia hanno il tratto della scintilla (Dijiang spirit, Gandharva sonic, Kanchil mental, Leungli water); gli altri nessun tratto in più', () => {
        const attesi: Record<string, string> = { Dijiang: 'spirit', Gandharva: 'sonic', Kanchil: 'mental', Leungli: 'water' };
        for (const [heritage, trait] of Object.entries(attesi)) {
            const traits = build(heritage).traits;
            expect(traits, heritage).toContain(trait);
            expect(traits, heritage).toContain('unarmed');
        }
        expect(build('Leungli').traits).not.toContain('bludgeoning');
        // gli altri retaggi (Ancestry Guide, Feybound): nessun tratto di tipo, i tipi fisici non hanno un tratto; `magical` viene da
        // Magical Strikes dello Sprite («All your Strikes are magical», lotto 1H)
        for (const h of ['Draxie Sprite', 'Firefly Sprite', 'Murxie Sprite', 'Kaztili Sprite', 'Kirakor Sprite', 'Melixie Sprite', 'Nyktera Sprite', 'Pixie Sprite', 'Veredram Sprite']) {
            expect([...build(h).traits].sort(), h).toEqual(['magical', 'unarmed']);
        }
    });
    it('descrizione italiana di Sprite\'s Spark: Leungli «spruzzo impetuoso (contundente)», come il manuale', () => {
        const f = getFeats().find(x => x.name === "Sprite's Spark")!;
        const d = getContentDescriptionIt('feat', f.rawId, f.name) ?? '';
        expect(d).toContain('spruzzo impetuoso (contundente)');
        expect(d).not.toContain('spruzzo impetuoso (mentale)');
    });
    it('Foxfire «cold» salvato su Earthly Wilds Kitsune (due opzioni valide) non si legge: stesso Colpo di quando non c\'è nessuna scelta', () => {
        const kitsune = (pick?: string) => {
            const a = ancestries.find(x => x.name === 'Kitsune')!;
            const h = getHeritages().find(x => x.name === 'Earthly Wilds Kitsune')!;
            const f = getFeats().find(x => x.name === 'Foxfire')!;
            const feat = { featId: f.rawId || f.id, level: 1, source: 'ancestry', slotType: 'ancestry', ...(pick ? { choices: [pick] } : {}) } as CharacterFeat;
            const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 5, ancestryId: a.id, heritageId: h.id, feats: [feat] } as unknown as Character);
            return { c, s: getRuleGrantedStrikes(c).find(w => w.id.includes('foxfire')) };
        };
        const stale = kitsune('cold');
        const none = kitsune();
        expect(stale.s?.damageType).toBe(none.s?.damageType);
        expect(stale.s?.damageType).not.toBe('cold');
        expect(stale.c.feats[0].choices).toEqual(['cold']); // la scelta resta salvata
        expect(kitsune('fire').s?.damageType).toBe('fire'); // una scelta valida si legge ancora
    });
    // Decisione del 2026-12-13: con un retaggio fuori elenco («most sprite heritages not presented in this book also use luminous spark»)
    // la scintilla luminosa è la predefinita e gli altri tipi sono una scelta del giocatore, quindi il valore salvato si legge
    it('Sprite con scelta Draxie salvata e retaggio fuori elenco: vale la scelta, senza scelta la scintilla luminosa', () => {
        const run = (choices?: string[]) => {
            const a = ancestries.find(x => x.name === 'Sprite')!;
            const f = getFeats().find(x => x.name === "Sprite's Spark")!;
            const feat = { featId: f.rawId || f.id, level: 1, source: 'ancestry', slotType: 'ancestry', ...(choices ? { choices } : {}) } as CharacterFeat;
            const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 5, ancestryId: a.id, heritageId: '', feats: [feat] } as unknown as Character);
            return getRuleGrantedStrikes(c).find(w => w.id.includes('sprites-spark'));
        };
        const stale = run([JSON.stringify({ damageType: 'mental', strikeLabel: 'Draxie' })]);
        expect(stale?.damageType).toBe('mental');
        expect(run()?.damageType).toBe('fire');
    });
    it('Foxfire (Kitsune) con valore piatto: Frozen Wind Kitsune dà sempre freddo, anche con «fuoco» salvato; gli altri scelgono tra elettricità e fuoco', () => {
        const kitsune = (heritage: string, pick?: string) => {
            const a = ancestries.find(x => x.name === 'Kitsune')!;
            const h = getHeritages().find(x => x.name === heritage)!;
            const f = getFeats().find(x => x.name === 'Foxfire')!;
            const feat = { featId: f.rawId || f.id, level: 1, source: 'ancestry', slotType: 'ancestry', ...(pick ? { choices: [pick] } : {}) } as CharacterFeat;
            const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 5, ancestryId: a.id, heritageId: h.id, feats: [feat] } as unknown as Character);
            return getRuleGrantedStrikes(c).find(w => w.id.includes('foxfire'))!;
        };
        expect(kitsune('Frozen Wind Kitsune').damageType).toBe('cold');
        expect(kitsune('Frozen Wind Kitsune', 'fire').damageType).toBe('cold');
        expect(kitsune('Earthly Wilds Kitsune', 'electricity').damageType).toBe('electricity');
    });
    it('Colpo concesso: 1d4 fuoco, nome con l\'apostrofo e in italiano', () => {
        const a = ancestries.find(x => x.name === 'Sprite')!;
        const h = getHeritages().find(x => x.name === 'Firefly Sprite')!;
        const f = getFeats().find(x => x.name === "Sprite's Spark")!;
        const choices = parseFeatChoices(f);
        const pick = choices[0]?.options?.find(o => /firefly/i.test(o.label) || /firefly/i.test(String(o.value)))?.value ?? JSON.stringify({ damageType: 'fire', strikeLabel: 'Firefly' });
        const feat = { featId: f.rawId || f.id, level: 1, source: 'ancestry', slotType: 'ancestry', choices: [pick] } as CharacterFeat;
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 5, ancestryId: a.id, heritageId: h.id, feats: [feat] } as unknown as Character);
        const s = getRuleGrantedStrikes(c).find(w => w.id.includes('sprites-spark'));
        expect(s).toBeTruthy();
        expect(s!.damageType).toBe('fire');
        expect(s!.name).toContain("Sprite's Spark");
        expect(s!.nameIt).toContain('Scintilla dello Spiritello');
    });
});
