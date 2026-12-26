/**
 * Audit dei danni dei Colpi delle forme di battaglia (scheda «Forma»): per ogni forma e ogni variante, al rango base e a ogni rango superiore che
 * l'incantesimo scrive, i dadi, il tipo di danno, il bonus fisso, i danni aggiuntivi («plus 1d6 spirit», persistenti, solo sul critico), la precisione
 * contro certi bersagli e «versatile» dei Colpi RISOLTI devono essere quelli del TESTO. Il testo è quello dell'incantesimo quando nomina la variante
 * (versione di oggi), altrimenti la descrizione dell'effetto (varianti legacy: piscodaemon, barbazu…). L'app legge invece le regole Foundry
 * dell'effetto, che a volte perdono un pezzo.
 */
import { describe, expect, it } from 'vitest';
import { findSpellFiles, slugify, spellText, variantChunk } from '../audit/compagniFormeTesto';
import { getBattleForms, type BattleFormDef } from '../data/battleForms';
import { createEmptyCharacter, type Character } from '../types/character';
import { computeBattleFormView, type BattleFormViewStrike } from './battleFormView';

/** Il nome del Colpo nel testo quando l'effetto lo chiama in un altro modo */
const NAME_ALIAS: Record<string, string> = { 'flaming-sword': 'longsword', claws: 'claw', vines: 'vine' };

/** Forme dove i Colpi valgono per tutte le scelte: il testo non li ripete variante per variante */
const SHARED_STRIKES = new Set(['Dragon Form']);

/** Forme dove ogni scelta dà un solo Colpo, col nome della scelta */
const ONE_STRIKE_PER_CHOICE = new Set(['Spirit Guide Form']);

/** Il bonus di danno base sta nel testo di un'altra forma («This spell has the effects of dinosaur form») */
const BONUS_FROM: Record<string, string> = { 'Elephant Form': 'Dinosaur Form' };

/** Lista nota: forme che il confronto col testo non può leggere, col motivo. Ognuna ha un test proprio qui sotto. */
const FUORI_CONFRONTO: Record<string, string> = {
    'A Little Bird Told Me...': 'nessun Colpo',
    'Devouring Dark Form': 'il testo non scrive i Colpi: li prende da Animal, Elemental e Monstrosity Form',
    'Pest Form': 'nessun Colpo',
    'Rampaging Form': 'la descrizione scrive i dadi di partenza («2d8»); il talento dà Animal Form di 5°, che li raddoppia',
    'Sacred Form': 'il testo non ha la riga «Melee … Damage»',
};

/** Lista nota: differenze ai ranghi superiori dove il testo non dice quali dadi crescono; l'app tiene la scelta di Foundry */
const DIFFERENZE_NOTE: Record<string, string> = {
    'Dinosaur Form [Triceratops] 5° horn: app 4d8 piercing + critical persistent 1d6 bleed, testo 4d8 piercing + critical persistent 2d6 bleed':
        '«double the damage dice» senza «including persistent damage», che le altre forme scrivono',
    'Dinosaur Form [Triceratops] 7° horn: app 4d8 piercing + critical persistent 1d6 bleed, testo 4d8 piercing + critical persistent 2d6 bleed':
        '«double the damage dice» senza «including persistent damage», che le altre forme scrivono',
    'Monstrosity Form [Phoenix] 9° beak: app 3d4 fire + 3d6 piercing + persistent 2d4 fire, testo 2d4 fire + 3d6 piercing + persistent 2d4 fire':
        '«increase damage by one damage die»: Foundry aggiunge il dado sia al perforante sia al fuoco',
};

const STRIKE_CLAUSE = /^(?:Melee|Ranged) (?:\d |one-action )?(?:a |an )?([a-z][a-z’' -]*?)(?: \+\d+)? ?(\([^)]*\))?,? Damage (.*)$/;

interface TextStrike { name: string; main: string; damage: string[]; modifier?: number; versatile?: string; reach?: number; agile: boolean }

/** `2d8 piercing`, `persistent 1d6 bleed`, `critical persistent 1d6 bleed`, `persistent 1 bleed` */
function damageParts(clause: string): { parts: string[]; modifier?: number } {
    const text = clause.replace(/(\d+(?:d\d+)?)\[(\w+)\]/g, '$1 $2');
    const parts: string[] = [];
    let modifier: number | undefined;
    for (const m of text.matchAll(/(?:^|plus |and |\+ )(\d+d\d+|\d+(?= (?:persistent )?(?:bleed|spirit)))(?:\+(\d+))? (persistent )?([a-z]+)( damage)?( on a critical hit)?/g)) {
        if (m[2] !== undefined) modifier = Number(m[2]);
        const persistent = m[3] || m[4] === 'bleed';
        parts.push(`${m[6] ? 'critical ' : ''}${persistent ? 'persistent ' : ''}${m[1]} ${m[4]}`);
    }
    return { parts, ...(modifier !== undefined ? { modifier } : {}) };
}

function textStrikes(chunk: string): TextStrike[] {
    // Spirit Guide Form scrive «Claws (agile…) 1 , Damage …» senza «Melee»
    const normalized = chunk.replace(/\b(Claws|Jaws) (\([^)]*\)) \S+ ?, Damage/g, (_, name: string, traits: string) => `Melee ${name.toLowerCase()} ${traits}, Damage`);
    return normalized.split(/(?=\b(?:Melee|Ranged) )/).flatMap(segment => {
        const m = STRIKE_CLAUSE.exec(segment.trim());
        if (!m) return [];
        const name = m[1].trim().replace(/\s+/g, '-');
        const { parts, modifier } = damageParts(m[3].split(/;|\. |\.$/)[0]);
        if (parts.length === 0) return [];
        const versatile = /versatile (\w)/i.exec(m[2] ?? '')?.[1].toLowerCase();
        const reach = /reach (\d+) f/i.exec(m[2] ?? '')?.[1];
        return [{
            name: NAME_ALIAS[name] ?? name, main: parts[0], damage: [...parts].sort(), agile: /\bagile\b/i.test(m[2] ?? ''),
            ...(modifier !== undefined ? { modifier } : {}), ...(versatile ? { versatile } : {}), ...(reach ? { reach: Number(reach) } : {}),
        }];
    });
}

interface Step { rank: number; bonus?: number; double: boolean; extraDie: boolean }

/** I ranghi superiori scritti nell'incantesimo che cambiano i danni dei Colpi */
function heightenedSteps(text: string): Step[] {
    const pieces = text.split(/Heightened \((\d+)\w*\)/);
    const steps: Step[] = [];
    for (let i = 1; i < pieces.length; i += 2) {
        const block = pieces[i + 1];
        const bonus = /damage bonus (?:of )?\+(\d+)/.exec(block)?.[1];
        const double = /double (?:the )?(?:number of )?damage dice/.test(block);
        const extraDie = /increase damage by one damage die/.test(block);
        if (bonus || double || extraDie) steps.push({ rank: Number(pieces[i]), ...(bonus ? { bonus: Number(bonus) } : {}), double, extraDie });
    }
    return steps;
}

/** «double damage dice» vale per tutti i dadi; «one damage die» è un dado del danno principale */
function heightened(part: string, main: string, step: Step): string {
    return part.replace(/(\d+)d(\d+)/, (_, count: string, die: string) => `${Number(count) * (step.double ? 2 : 1) + (step.extraDie && part === main ? 1 : 0)}d${die}`);
}

function appDamage(strike: BattleFormViewStrike): string[] {
    const base = strike.damage.dice ? [`${strike.damage.dice}${strike.damage.die} ${strike.damage.damageType}`] : [];
    // Il contraccolpo del Ceustodaemon è senza tipo e ha il suo test
    const extras = strike.extras.filter(e => e.kind !== 'conditional' && e.kind !== 'recoil').map(e => {
        const prefix = e.kind === 'critical' ? `critical ${e.category === 'persistent' ? 'persistent ' : ''}` : e.kind === 'persistent' ? 'persistent ' : '';
        return `${prefix}${e.formula} ${e.damageType}`;
    });
    return [...base, ...extras].sort();
}

/** La portata scritta nei tratti del Colpo: `reach-15`; «reach» da solo vale 10 piedi */
function appReach(traits: string[]): number | undefined {
    const trait = traits.find(t => t === 'reach' || t.startsWith('reach-'));
    return trait === undefined ? undefined : Number(trait.split('-')[1] ?? 10);
}

/** «all melee Strikes deal an additional 2d6 precision damage to animals»: i bersagli come atomi dell'app */
function textPrecision(chunk: string): { dice: string; targets: string[] } | undefined {
    const m = /all (?:melee )?Strikes deal (?:an additional )?(\d+d\d+)(?: additional)? precision damage to ([^.;]+)/i.exec(chunk);
    if (!m) return undefined;
    const words = m[2].toLowerCase().replace(/\bcreatures\b/g, '').split(/,|\bor\b/).map(w => w.trim()).filter(Boolean);
    return { dice: m[1], targets: words.map(w => (w === 'animals' ? 'target:trait:animal' : `target:condition:${w}`)).sort() };
}

interface Subject { def: BattleFormDef; variant?: string; option?: string; choices: Record<string, string> }

function subjects(): Subject[] {
    return getBattleForms().flatMap<Subject>(def => {
        const first = def.choices[0];
        if (!first) return [{ def, variant: def.variant, choices: {} }];
        return first.options.map(option => ({
            def,
            variant: def.variant ?? option.key.replace(/(^|[-_ ])\w/g, c => c.toUpperCase()),
            option: option.key,
            choices: { ...Object.fromEntries(def.choices.map(c => [c.flag, c.options[0].key])), [first.flag]: option.key },
        }));
    });
}

const wizard = { ...createEmptyCharacter(), level: 19, hitPoints: { current: 60, max: 60, temporary: 0 } } as Character;

function strikesAt({ def, choices }: Subject, rank: number): BattleFormViewStrike[] {
    return computeBattleFormView(wizard, { formId: def.id, rank, choices, source: 'spell' })?.strikes ?? [];
}

function compare() {
    const files = findSpellFiles();
    const all = subjects();
    const differences = new Set<string>();
    const withoutText = new Set<string>();
    const higherRanks = new Set<string>();
    let checked = 0;
    for (const subject of all.filter(s => !(s.def.family in FUORI_CONFRONTO))) {
        const { def, variant, option } = subject;
        const where = `${def.family}${variant ? ` [${variant}]` : ''}`;
        const file = files.get(slugify(def.family));
        // Nel testo il nome della variante ha gli spazi («Sea Serpent»), nella chiave della scelta i trattini
        const spaced = (name: string) => name.replace(/-/g, ' ').replace(/ \w/g, c => c.toUpperCase());
        const variants = [...new Set(all.filter(s => s.def.family === def.family && s.variant).map(s => spaced(s.variant!)))];
        const base = (text: string) => text.split(/Heightened \(\d/)[0];
        const whole = SHARED_STRIKES.has(def.family) || ONE_STRIKE_PER_CHOICE.has(def.family);
        const chunkOf = (text: string) => (variant && !whole ? variantChunk(text, spaced(variant), variants) : base(text));
        const spell = file ? spellText(file) : undefined;
        const fromSpell = spell ? chunkOf(spell) : undefined;
        // La descrizione di un effetto di una sola variante è tutta sua; quella di un effetto con la scelta va tagliata sulla variante
        // (l'ultima della lista può non avere il titolo «Speed»: «Otyugh +2 circumstance bonus…», allora è il resto del testo)
        const last = variant ? base(def.description).lastIndexOf(`${spaced(variant)} `) : -1;
        const fromEffect = def.variant ? base(def.description) : chunkOf(def.description) ?? (last >= 0 ? base(def.description).slice(last) : undefined);
        const useSpell = !!fromSpell && textStrikes(fromSpell).length > 0;
        const chunk = useSpell ? fromSpell! : fromEffect ?? '';
        const wanted = textStrikes(chunk).filter(t => !ONE_STRIKE_PER_CHOICE.has(def.family) || t.name === option);
        if (wanted.length === 0) { withoutText.add(where); continue; }
        // Il bonus base viene dallo stesso testo dei Colpi; chi «usa i danni elencati» ha solo il «+N» scritto sul Colpo
        const bonusText = BONUS_FROM[def.family] ? spellText(files.get(slugify(BONUS_FROM[def.family]))!) : base(useSpell ? spell! : def.description);
        const formBonus = /damage bonus is \+(\d+)/.exec(bonusText)?.[1];
        const precision = textPrecision(chunk);
        const steps: Array<Step | undefined> = [undefined, ...heightenedSteps(spell ?? '').filter(step => step.rank > def.rank)];
        for (const step of steps) {
            const at = step ? `${where} ${step.rank}°` : where;
            if (step) higherRanks.add(`${def.family} ${step.rank}`);
            const strikes = strikesAt(subject, step?.rank ?? def.rank);
            // Cosmic Form chiama «fist» il pugno di ogni corpo celeste (`moon-fist`, `sun-fist` nei dati)
            const names = strikes.map(s => s.slug.replace(/\s+/g, '-').replace(/^(?:moon|sun)-fist$/, 'fist'));
            for (const text of wanted) {
                const strike = strikes[names.indexOf(text.name)];
                if (!strike) { differences.add(`${at}: il Colpo «${text.name}» manca (${names.join(', ')})`); continue; }
                checked += 1;
                const damage = step ? text.damage.map(part => heightened(part, text.main, step)).sort() : text.damage;
                // «plus 2d6 damage» senza tipo (Dragon Form: il tipo lo decide il drago scelto): vale qualunque tipo
                const untyped = damage.filter(d => d.endsWith(' damage')).map(d => d.replace(/ damage$/, ''));
                const got = appDamage(strike).map(d => (untyped.includes(d.replace(/ \w+$/, '')) && !damage.includes(d) ? `${d.replace(/ \w+$/, '')} damage` : d)).sort();
                if (JSON.stringify(got) !== JSON.stringify(damage)) differences.add(`${at} ${text.name}: app ${got.join(' + ')}, testo ${damage.join(' + ')}`);
                const bonus = step?.bonus ?? text.modifier ?? Number(formBonus ?? 0);
                if ((strike.damage.modifier ?? 0) !== bonus) differences.add(`${at} ${text.name}: bonus app ${strike.damage.modifier}, testo ${bonus}`);
                if (text.versatile && !strike.traits.includes(`versatile-${text.versatile}`)) differences.add(`${at} ${text.name}: manca versatile-${text.versatile} (${strike.traits.join(', ')})`);
                // Portata e agile al rango base: quelli scritti accanto al Colpo (ai ranghi superiori la taglia li cambia)
                if (!step && appReach(strike.traits) !== text.reach) differences.add(`${at} ${text.name}: portata app ${appReach(strike.traits) ?? 'normale'}, testo ${text.reach ?? 'normale'}`);
                if (!step && strike.traits.includes('agile') !== text.agile) differences.add(`${at} ${text.name}: agile app ${strike.traits.includes('agile')}, testo ${text.agile}`);
                if (precision && !strike.range) {
                    const die = strike.extras.find(e => e.kind === 'conditional' && e.category === 'precision');
                    const targets = die ? [...die.target].sort() : [];
                    if (die?.formula !== precision.dice || JSON.stringify(targets) !== JSON.stringify(precision.targets)) {
                        differences.add(`${at} ${text.name}: precisione app ${die ? `${die.formula} (${targets.join(', ')})` : 'assente'}, testo ${precision.dice} (${precision.targets.join(', ')})`);
                    }
                }
            }
            // I Colpi senza dadi (ragnatela, proboscide) non hanno danni da confrontare
            names.forEach((name, i) => {
                if (strikes[i].damage.dice && !wanted.some(t => t.name === name)) differences.add(`${at}: il Colpo «${name}» non è nel testo`);
            });
        }
    }
    return { differences: [...differences].sort(), withoutText: [...withoutText].sort(), higherRanks: higherRanks.size, checked };
}

/** La variante di una famiglia, comunque sia scritta («water-elemental», «Water»); senza variante, la famiglia */
function subjectOf(family: string, variant?: string): Subject {
    const plain = (name = '') => name.toLowerCase().replace(/[- ]/g, '');
    const found = subjects().find(s => s.def.family === family && (!variant || plain(s.variant) === plain(variant)));
    if (!found) throw new Error(`forma non trovata: ${family} ${variant ?? ''}`);
    return found;
}

const summary = (strikes: BattleFormViewStrike[]) => strikes.map(s => `${s.slug}: ${appDamage(s).join(' + ')}, bonus ${s.damage.modifier ?? 0}`).sort();

describe('danni dei Colpi delle forme di battaglia contro il testo', () => {
    const result = compare();

    it('dadi, tipi, bonus, danni aggiuntivi, precisione e versatile sono quelli del testo, anche ai ranghi superiori', () => {
        expect(result.differences).toEqual(Object.keys(DIFFERENZE_NOTE).sort());
    });

    it('il confronto legge tutte le forme fuori dalla lista nota e tutti i ranghi superiori scritti', () => {
        expect(result.withoutText).toEqual([]);
        expect(result.higherRanks).toBe(21);
        expect(result.checked).toBeGreaterThanOrEqual(300);
        const families = new Set(getBattleForms().map(def => def.family));
        expect(Object.keys(FUORI_CONFRONTO).filter(family => !families.has(family))).toEqual([]);
    });

    // Abrikandilu e Vloriak dividono la stessa regola dell'artiglio: la correzione del Vloriak non deve toccare l'altro
    it('Demon Form: l\'artiglio del Vloriak è perforante e non agile, quello dell\'Abrikandilu resta tagliente e agile', () => {
        const claw = (variant: string) => strikesAt(subjectOf('Demon Form', variant), 6).find(s => s.slug === 'claw')!;
        expect(claw('vloriak').damage).toMatchObject({ damageType: 'piercing', totalFormula: '2d6+12+1d6' });
        expect(claw('vloriak').traits).not.toContain('agile');
        expect(claw('abrikandilu').damage).toMatchObject({ damageType: 'slashing', totalFormula: '2d6+12' });
        expect(claw('abrikandilu').traits).toContain('agile');
    });

    // «The damage dice … are 3d6 bludgeoning damage plus 1d6 spirit damage»
    it('Sacred Form: l\'armamento fa 3d6 contundenti più 1d6 spirituali, al rango base e all\'8°', () => {
        for (const [rank, formula] of [[6, '3d6+8+1d6'], [8, '3d6+15+1d6']] as const) {
            const [armament] = strikesAt(subjectOf('Sacred Form'), rank);
            expect(armament.damage).toMatchObject({ damageType: 'bludgeoning', totalFormula: formula });
            expect(armament.extras.map(e => `${e.formula} ${e.damageType}`)).toEqual(['1d6 spirit']);
        }
    });

    // «you can instead gain the effects of both the canine form of 5th-rank Animal Form and 7th-rank Fiery Body»
    it('Rampaging Form: le fauci sono quelle del canide di Animal Form al 5°, più 1d4 di fuoco o di freddo', () => {
        const [canine] = strikesAt(subjectOf('Animal Form', 'Canine'), 5);
        const forms = getBattleForms().filter(def => def.family === 'Rampaging Form');
        expect(forms).toHaveLength(2);
        for (const def of forms) {
            const [jaws] = strikesAt({ def, choices: {} }, def.rank);
            expect([jaws.damage.dice, jaws.damage.die, jaws.damage.damageType, jaws.damage.modifier]).toEqual([canine.damage.dice, canine.damage.die, canine.damage.damageType, canine.damage.modifier]);
            expect(jaws.extras.map(e => `${e.formula} ${e.damageType}`)).toEqual([def.variant ? '1d4 cold' : '1d4 fire']);
        }
    });

    it('Devouring Dark Form: tentacolo da 1d8, poi i Colpi della forma da cui prende, al suo stesso rango', () => {
        expect(summary(strikesAt(subjectOf('Devouring Dark Form', 'tentacle'), 1))).toEqual(['tentacle: 1d8 bludgeoning, bonus 0']);
        const borrowed = [
            ['shark', 'Animal Form', 'Shark', [2, 3, 4, 5, 8]],
            ['water-elemental', 'Elemental Form', 'water', [5, 6, 7, 9]],
            ['cave-worm', 'Monstrosity Form', 'cave-worm', [8, 9]],
            ['sea-serpent', 'Monstrosity Form', 'sea-serpent', [8, 9]],
        ] as const;
        for (const [own, family, variant, ranks] of borrowed) {
            for (const rank of ranks) {
                expect(summary(strikesAt(subjectOf('Devouring Dark Form', own), rank)), `${own} ${rank}°`).toEqual(summary(strikesAt(subjectOf(family, variant), rank)));
            }
        }
    });

    // «Heightened (6th) … the reach of your attacks increases by 5 feet»: chi non ne ha una scritta passa a 10 piedi, chi ha 10 a 15
    it('Aberrant Form al 6°: la portata è quella del 5° più 5 piedi, per ogni Colpo di ogni variante', () => {
        for (const variant of ['chuul', 'gogiteth', 'gug', 'ofalth', 'otyugh']) {
            const subject = subjectOf('Aberrant Form', variant);
            const higher = strikesAt(subject, 6);
            expect(higher.length, variant).toBeGreaterThan(0);
            for (const strike of strikesAt(subject, 5)) {
                expect(appReach(higher.find(s => s.slug === strike.slug)!.traits), `${variant} ${strike.slug}`).toBe((appReach(strike.traits) ?? 5) + 5);
            }
        }
    });

    // «any successful jaws or claw Strike deals an additional 1d6 damage, and you take the same amount of damage»
    it('Ceustodaemon: il d6 col contraccolpo è un tiro a sé su fauci e artiglio, fuori dal tiro dei danni', () => {
        const daemon = getBattleForms().find(def => def.name === 'Daemon Form (Ceustodaemon)')!;
        const strikes = strikesAt({ def: daemon, choices: {} }, 6);
        expect(strikes.map(s => s.slug).sort()).toEqual(['claw', 'jaws']);
        for (const strike of strikes) {
            expect(strike.extras.filter(e => e.kind === 'recoil'), strike.slug).toEqual([expect.objectContaining({ formula: '1d6', dice: 1 })]);
            expect(strike.extras.find(e => e.kind === 'recoil')!.damageType).toBeUndefined();
        }
        expect(strikes.find(s => s.slug === 'claw')!.damage.totalFormula).toBe('2d6+1d6');
        // Nessun'altra forma ha il contraccolpo
        const others = subjects().filter(s => s.def.name !== daemon.name).flatMap(s => strikesAt(s, s.def.rank)).filter(s => s.extras.some(e => e.kind === 'recoil'));
        expect(others).toEqual([]);
    });

    it('A Little Bird Told Me e Pest Form non danno Colpi', () => {
        for (const family of ['A Little Bird Told Me...', 'Pest Form']) {
            const subject = subjectOf(family);
            expect(strikesAt(subject, subject.def.rank)).toEqual([]);
        }
    });
});
