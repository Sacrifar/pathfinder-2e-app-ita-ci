/**
 * Audit «background ed eredità» (docs/report/audit-background-eredita.md), after seven rounds of QA on this area found one bug at a time.
 * For every background and heritage it runs, a sheet is built the way the UI does it (backgroundHeritageLib.ts) with no pick, every
 * option of every box (nested ones too; the boxes of what it grants: a sample), the switches of the panel and, where a rule needs it,
 * level 1, free hands, a Wizard, an Elf, the weapon it names or the effect it raises. Five checks (backgroundHeritageChecks.ts):
 * (1) removing any rule changes something a player can see, (2) every ChoiceSet has its box and its options arrive, (3) grants arrive
 * once, at level 1, in either order, and the Lore the text names can be had, (4) Italian names, boxes, Lore, sources and
 * descriptions, (5) nothing that waits for a pick acts before it.
 * Findings are listed in backgroundHeritage.known.ts: a ratchet in both directions, on the keys and on the cases of each key.
 * Raw data in audit-out/backgroundHeritage.json and backgroundHeritage-2.json.
 *
 * Two files, run in parallel, each with half of the sources: backgroundHeritage.audit.test.ts and backgroundHeritageParte2.audit.test.ts.
 * Two modes, one known list:
 * - normal (npm run audit:effects): the deterministic sample of backgroundHeritageSample.ts, plus the name and description of every
 *   source; the ratchet judges only the rows the sample can see;
 * - full, by hand: AUDIT_FULL=1, every background and heritage. Run BOTH files (the name filter `backgroundHeritage` takes both):
 *   AUDIT_FULL=1 npx vitest run --config vitest.audit.config.ts backgroundHeritage
 *   Run it when the data or the code that applies them change.
 * BH_SOLO_SCHEDA=1 (with any mode) adds `soloScheda` to the raw JSON: the rules whose only observing surface is the sheet, with
 * the fields they change. Same findings, more time. Run it after changing what the photo of the sheet compares (VISIBLE_FIELDS,
 * visibleSheet) or its surfaces, and read the list.
 * While working on it: BH_ONLY=<name fragments, `|` between them> or BH_EVERY=<n> run a part, all in the first file (the ratchet
 * judges only that part).
 */
import fs from 'node:fs';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { OriginSource } from './backgroundHeritageLib';
import type { Finding, SeenOnlyBySheet } from './backgroundHeritageChecks';
import { EXCEPTIONS, KNOWN_BUGS, KNOWN_CASES } from './backgroundHeritage.known';

const listedKeys = () => [...KNOWN_BUGS, ...EXCEPTIONS].flatMap(entry => entry.keys);
/** How many cases a listed key has: the number in KNOWN_CASES, one for every key that is not there */
const knownCases = (key: string) => KNOWN_CASES[key] ?? 1;

/**
 * Both directions, keys and cases (`found`: cases for each key): what is found and not listed, what is listed and no longer found,
 * what has another number of cases, and a key listed twice (one cause per finding)
 */
function ratchet(found: ReadonlyMap<string, number>) {
    const listed = listedKeys();
    const known = new Set(listed);
    return {
        unexpected: [...found.keys()].filter(key => !known.has(key)),
        fixed: [...known].filter(key => !found.has(key)),
        changed: [...found].filter(([key, cases]) => known.has(key) && cases !== knownCases(key)).map(([key, cases]) => `${key}: ${cases} casi, noti ${knownCases(key)}`),
        listedTwice: listed.filter((key, i) => listed.indexOf(key) !== i),
    };
}

/** The source a key speaks of and, for an order pair, the heritage of the pair */
function sourcesOfKey(key: string): string[] {
    const [kind, slug, , detail, other] = key.split(':');
    return detail === 'ordine-diverso-con' ? [`${kind}:${slug}`, `heritage:${other}`] : [`${kind}:${slug}`];
}

/**
 * The app loads the Italian content BEFORE the game-data caches are built (gameDataLoader.ts); here the data are set up first, so the
 * modules are reloaded after the translations: without this every background and heritage would read as English.
 */
async function loadLikeTheApp() {
    vi.resetModules();
    const i18n = await import('../data/i18n');
    await i18n.loadContentTranslations();
    await import('../gameDataTestSetup');
    return {
        data: await import('../data'),
        loader: await import('../data/pf2e-loader'),
        slug: await import('../utils/foundrySlug'),
        plan: await import('../utils/featurePlanChoices'),
        lib: await import('./backgroundHeritageLib'),
        checks: await import('./backgroundHeritageChecks'),
        sample: await import('./backgroundHeritageSample'),
        grantLabels: await import('../utils/grantedItemsLabels'),
    };
}

/** Every source (by hand): `AUDIT_FULL=1`. Without it the deterministic sample of backgroundHeritageSample.ts */
const FULL = process.env.AUDIT_FULL === '1';
/** `BH_SOLO_SCHEDA=1`: also list in the raw JSON the rules only the sheet sees (slower: every other surface is tried first) */
const LIST_ONLY_SHEET = process.env.BH_SOLO_SCHEDA === '1';
/** For work on the audit only: a name fragment, or a sample of one source every N */
const ONLY = process.env.BH_ONLY?.toLowerCase();
const EVERY = Number(process.env.BH_EVERY) || 1;

export function defineBackgroundHeritageAudit(part: 0 | 1): void {
    const out = `${process.env.AUDIT_OUT ?? 'audit-out'}/backgroundHeritage${part ? '-2' : ''}.json`;
    const picked = !!ONLY || EVERY > 1;

    describe(`audit background ed eredità, parte ${part + 1} di 2`, () => {
        let app: Awaited<ReturnType<typeof loadLikeTheApp>>;
        beforeAll(async () => { app = await loadLikeTheApp(); }, 180000);
        // the other audit files of the same worker start from clean modules too
        afterAll(() => { vi.resetModules(); });

        // once, in the first file: the data are loaded right and the photos of the sheets prove something
        if (part === 0) {
            it('i dati sono tradotti come nell’app', () => {
                expect(app.data.backgrounds.find(b => b.name === 'Acolyte')?.nameIt).toBe('Accolito');
                expect(app.data.backgrounds.find(b => b.name === 'Academic Scion')?.nameIt).not.toBe('Academic Scion');
            });

            // Without this the ablation would prove nothing: a photo that changes by itself makes every rule look observable. Every
            // kind of sheet the audit builds is tried: the Wizard's spellbook once carried the time and hid all the defects of its states
            it('lo stesso stato rifatto dà la stessa fotografia, e una regola inerte risulta senza effetto', () => {
                const { SECTIONS, Baseline, baseSheet, selectOrigin, pickFirsts, planLabels, heritageSources, backgroundSources, observedAt, diffPaths } = app.lib;
                const human = app.data.ancestries.find(a => a.name === 'Human')!.id;
                const elf = app.data.ancestries.find(a => a.name === 'Elf')!.id;
                const sheets = [[human, 20, 'base'], [human, 1, 'base'], [human, 20, 'mago'], [human, 1, 'mago'], [human, 20, 'mani-libere'], [elf, 20, 'base']] as const;
                const heritage = heritageSources(() => human).find(s => s.name === 'Versatile Human')!;
                const background = backgroundSources(human).find(s => s.name === 'Acolyte')!;
                // the boxes of the Fighter base sheet, as the audit has them: on a Wizard the school is then picked too, with its spellbook
                const baseIds = new Set(app.plan.getFeaturePlanChoices(baseSheet(human, 20), planLabels('it')).map(p => p.id));
                for (const [ancestry, level, variant] of sheets) {
                    for (const source of level === 20 && variant === 'base' && ancestry === human ? [heritage, background] : [background]) {
                        const label = `${source.name} ${level} ${variant} ${ancestry === elf ? 'elfo' : 'umano'}`;
                        const run = () => pickFirsts(selectOrigin(baseSheet(ancestry, level, [], variant), source), baseIds);
                        const [a, b] = [run(), run()];
                        for (const section of SECTIONS) expect(section.read(b), `${label}/${section.name}`).toBe(section.read(a));
                        // the whole stored character too: it is what the paths of the findings are read from
                        expect(diffPaths(a, b), label).toEqual([]);
                        // no condition: a rule with an unknown condition would show up as a switch of the panel, which is an observable effect
                        source.rules.push({ key: 'RegolaCheNessunoLegge' });
                        try {
                            const inert = source.rules.length - 1;
                            expect(observedAt(source, inert, [new Baseline({ label: 'senza-scelte', run })]), label).toBeUndefined();
                        } finally { source.rules.pop(); }
                    }
                }
            }, 300000);

            // The shape of a real rule (a weapon rank, as the heritages that train weapons have) on a weapon GROUP no weapon of the sheet
            // belongs to: the recalculation writes it in a register, no screen and no Strike shows it
            it('una regola che cambia solo un campo interno risulta senza effetto', () => {
                const { Baseline, baseSheet, selectOrigin, heritageSources, observedWithStrikes, unreachable, diffPaths, stableJson, visibleSheet, withoutRule } = app.lib;
                const human = app.data.ancestries.find(a => a.name === 'Human')!.id;
                const heritage = heritageSources(() => human).find(s => s.name === 'Versatile Human')!;
                const run = () => selectOrigin(baseSheet(human, 20), heritage);
                heritage.rules.push({ key: 'ActiveEffectLike', mode: 'upgrade', path: 'system.proficiencies.attacks.firearm.rank', value: 3 });
                try {
                    const index = heritage.rules.length - 1;
                    const withRule = run();
                    const without = withoutRule(heritage.rules, index, run);
                    // it does change the stored character (the photo of the whole of it called this rule observable)…
                    expect(diffPaths(withRule, without)).toEqual(['weaponProficiencies[]']);
                    expect(stableJson(withRule)).not.toBe(stableJson(without));
                    // …but nothing a player reads, the Strikes included
                    expect(visibleSheet(withRule)).toBe(visibleSheet(without));
                    const hidden = new Set<string>();
                    expect(observedWithStrikes(heritage, index, [new Baseline({ label: 'senza-scelte', run })], unreachable('ActiveEffectLike'), hidden)).toBeUndefined();
                    expect([...hidden]).toEqual(['weaponProficiencies[]']);
                } finally { heritage.rules.pop(); }
                // and a visible field still counts: one language more on the sheet is seen by the same photo
                const sheet = run();
                expect(visibleSheet({ ...sheet, languages: [...(sheet.languages ?? []), 'Elven'] })).not.toBe(visibleSheet(sheet));
            }, 120000);

            // A «rule» whose only work is to change the key of the grant of an item while the label «Granted by …» stays the same: a feat
            // can be named by its slug or by its Foundry id. No rule of the data can do only this, so the scenario writes the key (one
            // or the other, as the rule is there or not); the ablation and every surface are the real ones
            it('una regola che cambia solo grantedBy di una voce risulta senza effetto', () => {
                const { Baseline, baseSheet, selectOrigin, heritageSources, observedAt, diffPaths, visibleSheet, withoutRule } = app.lib;
                const heritage = heritageSources(() => app.data.ancestries.find(a => a.name === 'Lizardfolk')!.id).find(s => s.name === 'Bakuwa Lizardfolk')!;
                const fake = { key: 'RegolaCheCambiaSoloLaChiave' };
                const feat = app.loader.getFeatById('toughness')!;
                const other = app.loader.getFeatById('fleet')!;
                const granted = () => selectOrigin(baseSheet(heritage.ancestryId, 20), heritage);
                const keyed = (sheet: ReturnType<typeof granted>, grantedBy: string | undefined) => ({ ...sheet, equipment: sheet.equipment.map(e => (e.grantedBy ? { ...e, grantedBy } : e)) });
                const run = () => keyed(granted(), `feat:${heritage.rules.includes(fake) ? feat.rawId : feat.id}`);
                expect(granted().equipment.filter(e => e.grantedBy).length, 'l’eredità deve concedere un oggetto').toBeGreaterThan(0);
                heritage.rules.push(fake);
                try {
                    const index = heritage.rules.length - 1;
                    const withRule = run();
                    const without = withoutRule(heritage.rules, index, run);
                    // the key really differs, the label is the same and defined, and nothing else of the sheet differs
                    const entry = (sheet: typeof withRule) => sheet.equipment.find(e => e.grantedBy)!;
                    expect(entry(withRule).grantedBy).not.toBe(entry(without).grantedBy);
                    expect(app.grantLabels.grantedSourceName(entry(withRule), 'en')).toBe(app.grantLabels.grantedSourceName(entry(without), 'en'));
                    expect(app.grantLabels.grantedSourceName(entry(without), 'en')).toBe(feat.name);
                    expect(diffPaths(withRule, without)).toEqual(['equipment[].grantedBy']);
                    expect(visibleSheet(withRule)).toBe(visibleSheet(without));
                    expect(observedAt(heritage, index, [new Baseline({ label: 'senza-scelte', run })])).toBeUndefined();
                } finally { heritage.rules.pop(); }
                // what the screen shows of the same entry counts: another source in the label, or the entry no longer granted
                const sheet = run();
                expect(visibleSheet(keyed(sheet, `feat:${other.id}`))).not.toBe(visibleSheet(sheet));
                expect(visibleSheet(keyed(sheet, undefined))).not.toBe(visibleSheet(sheet));
                // the other bookkeeping of an entry is not seen either
                expect(visibleSheet({ ...sheet, equipment: sheet.equipment.map(e => ({ ...e, releasedFromSlot: 'armor' as const, baseRunesApplied: true })) })).toBe(visibleSheet(sheet));
                // the same for the spells: a register of what was added is not seen, a use spent on an innate row is
                const caster = { ...sheet, spellcasting: { tradition: 'arcane' as const, spellcastingType: 'prepared' as const, keyAbility: 'int' as const, proficiency: 'trained' as const, spellSlots: {}, knownSpells: ['a'], innateSpells: [{ spellId: 'a', uses: 1, maxUses: 1, source: 'x', sourceType: 'heritage' as const }] } };
                const casting = (change: object) => visibleSheet({ ...caster, spellcasting: { ...caster.spellcasting, ...change } });
                expect(casting({ grantedSpells: ['a'], builtForClassId: 'y', dormantSlotsUsed: { 3: 1 } })).toBe(visibleSheet(caster));
                expect(casting({ innateSpells: [{ ...caster.spellcasting.innateSpells[0], uses: 0 }] })).not.toBe(visibleSheet(caster));
            }, 120000);

            it('la descrizione si giudica come si legge: un rimando col nome italiano non è inglese, uno senza sì', () => {
                const link = (name: string) => `<p>Ottieni il talento @UUID[Compendium.pf2e.feats-srd.Item.${name}].</p>`;
                expect(app.checks.englishInShownText(link('Student of the Canon'))).toEqual([]);
                expect(app.checks.englishInShownText(link('Warden of the Nowhere'))).toEqual(['the']);
                expect(app.checks.englishInShownText('<p>You gain the feat.</p>')).toEqual(['you', 'gain', 'the']);
            });

            it('il cricchetto segnala un difetto nuovo, uno corretto e un caso in più', () => {
                const all = new Map(listedKeys().map(key => [key, knownCases(key)]));
                expect(ratchet(all)).toEqual({ unexpected: [], fixed: [], changed: [], listedTwice: [] });
                expect(ratchet(new Map([...all, ['background:nuovo:concesso:volte-0:talento', 1]])).unexpected).toEqual(['background:nuovo:concesso:volte-0:talento']);
                const [first] = all.keys();
                expect(ratchet(new Map([...all].slice(1))).fixed).toEqual([first]);
                expect(ratchet(new Map([...all, [first, knownCases(first) + 1]])).changed).toEqual([`${first}: ${knownCases(first) + 1} casi, noti ${knownCases(first)}`]);
                expect(ratchet(new Map([...all, [first, knownCases(first) - 1]])).changed).toHaveLength(1);
                // two findings with the same key and different cases are two; the same case twice is one
                const f = { key: 'a', check: 'regola' as const, source: 's', detail: 'd' };
                expect(app.checks.byKey([{ ...f, caseId: '1' }, { ...f, caseId: '2' }, { ...f, caseId: '2' }])[0].cases).toBe(2);
                // a number in KNOWN_CASES without its row, or one that says what the default already says, is a leftover
                const listed = new Set(listedKeys());
                expect(Object.entries(KNOWN_CASES).filter(([key, cases]) => !listed.has(key) || !Number.isInteger(cases) || cases < 2)).toEqual([]);
            });
        }

        // BH_ONLY / BH_EVERY: the whole picked set runs in the first file
        it.skipIf(picked && part === 1)('raccoglie i difetti', () => {
            const { ancestries } = app.data;
            const { getHeritageById } = app.loader;
            const { foundrySlug } = app.slug;
            const { getFeaturePlanChoices } = app.plan;
            const { backgroundSources, baseSheet, heritageSources, planLabels, selectOrigin } = app.lib;
            const { buildContext, checkChoices, checkGrants, checkItalian, checkNoPick, checkOrder, checkRules, expectedGrants } = app.checks;
            const human = ancestries.find(a => a.name === 'Human')!.id;
            const ancestryBySlug = (slug: string | null) => ancestries.find(a => foundrySlug(a.name) === slug)?.id ?? human;
            const all: OriginSource[] = [...heritageSources(ancestryBySlug), ...backgroundSources(human)];
            const sample = FULL || picked ? undefined : app.sample.normalSample(all, [...KNOWN_BUGS, ...EXCEPTIONS].map(entry => entry.keys));
            /** What both files run together; `sources` is the half of this file */
            const wanted = ONLY?.split('|');
            const whole = sample?.sources ?? all.filter((s, i) => (!wanted || wanted.some(part => s.name.toLowerCase().includes(part))) && i % EVERY === 0);
            const sources = picked ? whole : whole.filter((_s, i) => i % 2 === part);
            const idOf = (source: OriginSource) => `${source.kind}:${source.slug}`;
            const slowest: Array<[string, number]> = [];
            const baseIdsOf = new Map<string, Set<string>>();
            const baseIds = (ancestryId: string) => {
                let ids = baseIdsOf.get(ancestryId);
                if (!ids) baseIdsOf.set(ancestryId, ids = new Set(getFeaturePlanChoices(baseSheet(ancestryId, 20), planLabels('it')).map(p => p.id)));
                return ids;
            };

            const findings: Finding[] = [];
            const errors: string[] = [];
            const times: Record<string, number> = {};
            const counts = { sources: sources.length, heritages: 0, backgrounds: 0, rules: 0, states: 0, orderPairs: 0 };
            const grants = new Map<string, Set<string>>();
            /** On request only: the rules no surface but the stored sheet sees, with the fields they change */
            const onlySheet: SeenOnlyBySheet[] | undefined = LIST_ONLY_SHEET ? [] : undefined;
            for (const source of sources) {
                counts[source.kind === 'heritage' ? 'heritages' : 'backgrounds']++;
                counts.rules += source.rules.length;
                const sourceStart = Date.now();
                try {
                    const ctx = buildContext(source, baseIds(source.ancestryId));
                    counts.states += ctx.plain.length + ctx.extra.length;
                    for (const [name, check] of Object.entries({ concesso: checkGrants, italiano: checkItalian, scelta: checkChoices, 'senza-scelta': checkNoPick, regola: (c: typeof ctx) => checkRules(c, onlySheet) })) {
                        const start = Date.now();
                        findings.push(...check(ctx));
                        times[name] = (times[name] ?? 0) + Date.now() - start;
                    }
                    grants.set(`${source.kind}:${source.id}`, new Set(expectedGrants(ctx.plain[0].sheet(), source).map(f => f.id)));
                } catch (error) {
                    errors.push(`${idOf(source)}: ${String(error).slice(0, 200)}`);
                }
                slowest.push([idOf(source), Date.now() - sourceStart]);
            }
            // name and description of every other source too: they need no sheet (once, in the first file)
            if (sample && part === 0) {
                const done = new Set(sources.map(idOf));
                for (const source of all) if (!done.has(idOf(source))) findings.push(...app.checks.checkItalianData(source));
            }
            slowest.sort((a, b) => b[1] - a[1]);
            // order pairs: the file of the background judges them, with every heritage of the whole run (grants of the other half: the
            // sheet with no pick is enough to know them)
            const grantsOf = (source: OriginSource) => {
                let ids = grants.get(`${source.kind}:${source.id}`);
                if (!ids) {
                    ids = new Set(expectedGrants(selectOrigin(baseSheet(source.ancestryId, 20), source), source).map(f => f.id));
                    grants.set(`${source.kind}:${source.id}`, ids);
                }
                return ids;
            };
            const granting = (list: OriginSource[], kind: string) => list.filter(s => s.kind === kind && grantsOf(s).size > 0);
            const heritages = granting(whole, 'heritage');
            for (const background of granting(sources, 'background')) {
                for (const heritage of heritages) {
                    if (![...grantsOf(background)].some(id => grantsOf(heritage).has(id)) || !getHeritageById(heritage.id)) continue;
                    counts.orderPairs++;
                    findings.push(...checkOrder(background, heritage, baseIds(heritage.ancestryId)));
                }
            }
            const grouped = app.checks.byKey(findings);
            const cases = grouped.reduce((n, f) => n + f.cases, 0);
            const mode = FULL ? 'completo' : picked ? 'parziale' : 'normale';
            fs.writeFileSync(out, JSON.stringify({ mode, part: part + 1, counts, sample: sample?.counts, times, slowest: (sample ? slowest : slowest.slice(0, 40)).map(([key, ms]) => [key, ms, sample?.why.get(key)]), errors, findings: grouped, soloScheda: onlySheet }, null, 1));
            // the summary of the run, one line per file
            process.stdout.write(`${JSON.stringify({ mode, part: part + 1, counts, sample: sample?.counts, times, errors: errors.slice(0, 20), keys: grouped.length, cases })}\n`);
            expect(errors).toEqual([]);

            // the whole population, in both modes: a change of the data that empties a list, or takes a listed source away, must not
            // pass silently (each file judges only its own rows)
            if (!picked) {
                expect(all.filter(s => s.kind === 'heritage').length).toBeGreaterThan(300);
                expect(all.filter(s => s.kind === 'background').length).toBeGreaterThan(500);
                expect(all.reduce((n, s) => n + s.rules.length, 0)).toBeGreaterThan(850);
                if (FULL) expect(counts.orderPairs).toBeGreaterThan(60);
                const existing = new Set(all.map(idOf));
                expect(listedKeys().filter(key => sourcesOfKey(key).some(id => !existing.has(id))), 'righe note di voci che non ci sono più').toEqual([]);
            }
            // a file judges only the keys it can see: of the sources it ran (a pair: the background here, the heritage anywhere in the
            // run) and, for the first file in the normal mode, the name and description findings of every source
            const ran = new Set(sources.map(idOf));
            const inAnyHalf = new Set(whole.map(idOf));
            const inRun = (key: string) => {
                if (sample && part === 0 && app.checks.IS_DATA_FINDING.test(key)) return true;
                const [first, second] = sourcesOfKey(key);
                return ran.has(first) && (!second || inAnyHalf.has(second));
            };
            // the cases of a key come from its own source (or pair): a run that sees the key sees all of them
            const found = new Map(grouped.map(f => [f.key, f.cases]));
            const { unexpected, fixed: gone, changed, listedTwice } = ratchet(found);
            const fixed = gone.filter(inRun);
            const caseDetail = grouped.filter(f => changed.some(line => line.startsWith(`${f.key}: `))).map(f => `${f.key}: ${f.caseIds.join(' | ')}`);
            expect.soft(unexpected, `difetti NUOVI (correggili, o aggiungili a backgroundHeritage.known.ts con gravità o motivo):\n${unexpected.join('\n')}`).toEqual([]);
            expect.soft(fixed, `non più trovati (corretti: togli la riga da backgroundHeritage.known.ts):\n${fixed.join('\n')}`).toEqual([]);
            expect.soft(changed, `casi cambiati: di più = difetto nuovo sotto una chiave nota; di meno = corretto in parte, aggiorna KNOWN_CASES:\n${changed.join('\n')}\n${caseDetail.join('\n')}`).toEqual([]);
            expect(listedTwice).toEqual([]);
        }, 3600000);
    });
}
