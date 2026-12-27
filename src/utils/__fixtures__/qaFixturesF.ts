/**
 * Fixture QA, secondo giro (docs/report/sf2-qa-fixture-2.md): le righe della lista QA che nel primo giro erano «da costruire dalla UI».
 * I nomi che non si trovavano erano nomi italiani o privilegi di classe: Marine Marauder (Corsaro Sottomarino), Wrestler (Schianto Aereo, Spezzaschiena,
 * Presa di Sottomissione), Toppling Dance, Deadly Aim (Mira Mortale), Rune Ward (Protezione Runica), Esoteric Polymath (Poligrafo Esoterico); Combat Flexibility,
 * Eldritch Trickster, Laughing Shadow, Heavy Construction non sono talenti ma privilegi di classe / rackets / studi (`classSpecializationId`).
 */
import { expect } from 'vitest';
import type { Character } from '../../types/character';
import type { QaFeatSpec, QaSpec } from './qaFixtureBuilder';
import { qaFeatIs, qaSpellId } from './qaFixtureBuilder';
import { getEquippedStrikeItems } from '../strikeData';
import { getWeapons, getFeatById } from '../../data/pf2e-loader';
import { getDeities } from '../../data/deities';
import { recalculateCharacter } from '../characterRecalculator';
import { setSituationToggle } from '../situationalToggles';
import { getEffectiveFeats } from '../featSlotUsage';
import { buildLevelSections, isChoicePending } from '../../components/desktop/levelSections';
import { makePrintTranslator } from '../printSheet';
import { getAvailableBarSpellshapes } from '../spellshapeBar';
import { getSwashbucklerStrikeModifiers } from '../swashbucklerStrike';
import { hasPerfectFinisher } from '../swashbucklerSimpleFeats';
import { getAllyOffers } from '../allyOffers';
import { hasDeepLore, meetsDeepLorePrerequisites } from '../deepLore';
import { getMagicalTricksterSpellModifiers } from '../rogueSneakAttack';
import { characterHasAnySpells } from '../spellcastingInitializer';
import { hasGraveFocus } from '../necromancerSimpleFeats';
import { getSpellModificationsFor } from '../spellModifications';
import { getClassFeatureByName } from '../../data/classFeatures';
import { getDruidOrderSpell } from '../druidOrderSystem';
import { getSelectedBlessings } from '../championBlessingSystem';
import { WARRIOR_OF_LEGEND_GRANT } from '../fighterWarriorOfLegend';
import { getEligibleFlexibilityFeats } from '../fighterCombatFlexibility';
import { ensureEldritchTricksterDedication } from '../rogueEldritchTrickster';
import { getCharacterActions } from '../characterActions';
import { getSpitAmbientMagic } from '../ostilliSpit';

/** Talento nello slot d'archetipo (con Archetipo Gratuito acceso: un slot in piu' ai livelli pari) */
const fa = (feat: string, level?: number, extra: Partial<QaFeatSpec> = {}): QaFeatSpec => ({ feat, slot: 'archetype', ...(level !== undefined ? { level } : {}), ...extra });
/** Il figlio concesso c'e' una volta sola, come `source: 'bonus'`, con `grantedBy` = il genitore (slug o _id) */
const expectGrant = (c: Character, child: string, parent: string) => {
    const kids = c.feats.filter(f => qaFeatIs(f, child) && f.source === 'bonus');
    expect(kids, `${child} concesso da ${parent}`).toHaveLength(1);
    expect(qaFeatIs({ featId: kids[0].grantedBy ?? '' }, parent)).toBe(true);
};
const names = (c: Character) => new Set(getEffectiveFeats(c).map(f => getFeatById(f.featId)?.name ?? f.featId));
const strikeNames = (c: Character) => (getEquippedStrikeItems(c, getWeapons()) as unknown as Array<{ weaponData: { name: string } }>).map(s => s.weaponData.name);
/** Libro dell'incantatore (Mago) come lo scrive l'app per gli incantesimi imparati (rango 1-9: i trucchetti NON stanno nel libro ma in `spellcasting.knownSpells`) */
const wizardBook = (names: Array<[string, number]>) => ({
    wizardSpellbook: { spells: names.map(([n, rank]) => ({ spellId: qaSpellId(n), rank, source: 'learned' as const })) },
});
/** Trucchetto conosciuto (la tab Incantesimi lo elenca da `spellcasting.knownSpells`, gruppo rango 0), aggiunto a quelli gia' concessi dalla classe */
const withKnownCantrip = (c: Character, name: string): Partial<Character> =>
    ({ spellcasting: { ...c.spellcasting!, knownSpells: [...new Set([...(c.spellcasting?.knownSpells ?? []), qaSpellId(name)])] } });
/** Ogni incantesimo di rango e' nel libro e preparato (dentro gli slot del rango); ogni trucchetto e' tra i conosciuti */
const expectPreparedAndBook = (c: Character, spellNames: string[], cantrips: string[] = []) => {
    const prepared = Object.values(c.spellcasting?.preparedSlots ?? {}).flat().map(p => (p as { spellId: string }).spellId);
    const book = (c.wizardSpellbook?.spells ?? []).map(s => s.spellId);
    for (const n of spellNames) {
        expect(prepared, `${n} preparato`).toContain(qaSpellId(n));
        expect(book, `${n} nel libro`).toContain(qaSpellId(n));
    }
    for (const n of cantrips) expect(c.spellcasting?.knownSpells ?? [], `${n} trucchetto conosciuto`).toContain(qaSpellId(n));
};
/** La spunta «se manchi» del Finalizzatore (Sicuro o Preciso) sulla rapiera con Panache acceso: la funzione che usa la finestra dei dadi (swashbucklerStrike.ts) */
const failureTick = (c: Character) => {
    const rapier = getWeapons().find(w => w.name === 'Rapier')!;
    const withPanache = setSituationToggle(c, 'self:effect:panache', true);
    return getSwashbucklerStrikeModifiers(withPanache, rapier).find(m => m.halfOnMiss || m.fullOnMiss);
};
const strikes = (c: Character) => getEquippedStrikeItems(c, getWeapons()) as unknown as Array<{ weaponData: { name: string; materials?: string[] } }>;

export const QA_SPECS_F: QaSpec[] = [
    // ------------------------------------------------------------------ 08-05: Water Gate + giunzione d'aura
    {
        file: 'Q24-cinetista-acqua-aura-L13', no: 70, name: 'Cinetista Acqua QA L13', cls: 'Kineticist', level: 13, classKey: 'con', boosts: ['con', 'dex', 'str', 'wis'], specialization: 'Water Gate',
        note: 'PG-08 / 08-05: Cinetista Water Gate (portale singolo) con la giunzione d\'aura scelta al livello 5; accendere «Aura cinetica» nel pannello situazionale: resistenza al fuoco 2 a L5, 6 a L13',
        patch: { kineticistGateMode: 'single', kineticistJunctions: { 5: { choice: 'expand_the_portal', junctionIds: ['water_gate_aura_junction'] } } } as Partial<Character>,
        check: c => {
            const fireResistance = (x: Character) => recalculateCharacter(setSituationToggle(x, 'self:effect:kinetic-aura', true)).resistances.find(r => r.type === 'fire')?.value;
            // «You gain fire resistance equal to half the kineticist's level» (Water Gate, Aura Junction); l'aura spenta non da' nulla
            expect(c.resistances.find(r => r.type === 'fire')).toBeUndefined();
            expect(fireResistance(c)).toBe(6);
            expect(fireResistance(recalculateCharacter({ ...c, level: 5 } as Character))).toBe(2);
        },
    },
    // ------------------------------------------------------------------ 03-03: Monaco 10+ con la dinamo
    {
        file: 'Q25-monaco-dinamo-L10', no: 71, name: 'Monaco Dinamo QA L10', cls: 'Monk', level: 10, classKey: 'dex', boosts: ['dex', 'str', 'con', 'wis'], freeArchetype: true,
        note: 'PG-03 / 03-03: Monaco L10 con Dedizione Dinamo Sterling (manuale, leva di potenza): il Colpo della dinamo ha argento e ferro freddo, senza doppioni',
        feats: [{ feat: 'Sterling Dynamo Dedication', choices: ['feature:dynamo:manual-power'] }],
        effective: ['Sterling Dynamo Dedication'],
        check: c => {
            const mats = strikes(c).find(s => s.weaponData.name === 'Sterling Dynamo')?.weaponData.materials ?? [];
            expect(mats).toContain('silver');
            expect(mats).toContain('cold-iron');
            expect(mats.filter(m => m === 'silver')).toHaveLength(1);
        },
    },
    // ------------------------------------------------------------------ 06-03 / 06-04: Lottatore
    {
        file: 'Q26-guerriero-lottatore-L12', no: 72, name: 'Lottatore QA L12', cls: 'Fighter', level: 12, freeArchetype: true,
        note: 'PG-06 / 06-03, 06-04: Dedizione del Lottatore (Wrestler) con Submission Hold (Presa di Sottomissione), Spinebreaker (Spezzaschiena) e Aerial Piledriver (Schianto Aereo)',
        feats: [fa('Wrestler Dedication'), fa('Submission Hold'), fa('Spinebreaker', 10), fa('Aerial Piledriver', 12)],
        effective: ['Wrestler Dedication', 'Submission Hold', 'Spinebreaker', 'Aerial Piledriver'],
        check: c => { expect(c.level).toBe(12); expectGrant(c, 'Titan Wrestler', 'Wrestler Dedication'); },
    },
    // ------------------------------------------------------------------ 01-14: Corsaro Sottomarino
    {
        file: 'Q27-guerriero-corsaro-sottomarino-L5', no: 73, name: 'Corsaro QA L5', cls: 'Fighter', level: 5, freeArchetype: true,
        note: 'PG-01 / 01-14: Dedizione del Corsaro Sottomarino (Undersea Privateer, NON Marine Marauder = Predone Marino; livello >= 2) con Spada lunga e Lancia (esperto) e Falcata (arma avanzata: solo addestrato, la spunta deve mancare)',
        feats: [fa('Undersea Privateer Dedication')],
        items: [{ name: 'Longsword', kind: 'weapon', hands: 1 }, { name: 'Spear', kind: 'weapon' }, { name: 'Falcata', kind: 'weapon' }],
        effective: ['Undersea Privateer Dedication'],
        check: c => {
            expect(c.weaponProficiencies.find(p => p.category === 'martial')?.proficiency).toBe('expert');
            expect(c.weaponProficiencies.find(p => p.category === 'advanced')?.proficiency).toBe('trained');
            expectGrant(c, 'Underwater Marauder', 'Undersea Privateer Dedication');
            expect(c.feats.some(f => qaFeatIs(f, 'Marine Marauder Dedication'))).toBe(false);
        },
    },
    // ------------------------------------------------------------------ 01-15 / 01-16: spunte sul tiro per colpire e sul danno
    {
        file: 'Q28-guerriero-spunte-bersaglio-L18', no: 74, name: 'Bersaglio QA L18', cls: 'Fighter', level: 18, freeArchetype: true,
        note: 'PG-01 / 01-15, 01-16: Opportune Opening (Apertura Opportuna), Staggering Fire (Fuoco Stordente), Slay (Trucidare), Execution (Esecuzione, Gray Gardener 14: richiede Vigilante Dedication e Harsh Judgement; la spunta compare solo con l\'effetto «Harsh Judgement» acceso), Dueling Parry; spada lunga, arco corto e stocco. «Siamo Uno» (We Are One) e «Capriola» (Tumble Behind) sono nella Q50',
        feats: [
            { feat: 'Dueling Parry' }, fa('Blackjacket Dedication', 2), fa('Archer Dedication', 4), fa('Staggering Fire', 6),
            fa('Avenger Dedication', 8), fa('Opportune Opening', 10), fa('Slay', 12), fa('Vigilante Dedication', 14), fa('Harsh Judgement', 16), fa('Execution', 18),
        ],
        items: [{ name: 'Longsword', kind: 'weapon', hands: 1 }, { name: 'Shortbow', kind: 'weapon' }, { name: 'Rapier', kind: 'weapon' }],
        effective: ['Dueling Parry', 'Opportune Opening', 'Staggering Fire', 'Slay', 'Vigilante Dedication', 'Harsh Judgement', 'Execution'],
        check: c => { expect(c.level).toBe(18); expect(strikes(c).some(s => s.weaponData.name === 'Longsword')).toBe(true); },
    },
    // ------------------------------------------------------------------ 06-01: Rissoso
    {
        file: 'Q29-ladro-rissoso-L5', no: 75, name: 'Rissoso QA L5', cls: 'Rogue', level: 5, classKey: 'dex', boosts: ['dex', 'str', 'con', 'int'], specialization: 'Ruffian',
        note: 'PG-06 / 06-01: Ladro Rissoso (Ruffian) L5 con Katana e Lancia: Furtivo a una mano, non a due',
        items: [{ name: 'Katana', kind: 'weapon', hands: 1 }, { name: 'Spear', kind: 'weapon' }],
        check: c => { expect(c.classSpecializationId).toBe('racket_ruffian'); expect(c.classKeyAbility).toBe('dex'); },
    },
    // ------------------------------------------------------------------ 06-06 / 10-13 / 10-19 / SS-02 / SS-06: Mago con archetipi
    {
        file: 'Q30-mago-archetipi-incantesimi-L10', no: 76, name: 'Mago Archetipi QA L10', cls: 'Wizard', level: 10, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'], freeArchetype: true,
        note: 'PG-10 / 06-06, 10-19, SS-02, SS-06: Mano Agile (Spell Trickster Dedication + Agile Hand), plasmaggi Elemental Defense, Widen Spell, Ostentatious Arrival + Explosive Arrival',
        feats: [{ feat: 'Elemental Defense' }, fa('Spell Trickster Dedication'), fa('Agile Hand'), fa('Ostentatious Arrival', 6), fa('Explosive Arrival', 8), fa('Widen Spell', 10)],
        // incantesimi PREPARATI e libro (Q30 non ne aveva): Animate Rope (rango 1) e Fireball (rango 3) preparati e nel libro; il trucchetto di Mano Agile (Telekinetic Hand) e' tra i conosciuti
        spells: { prepared: { 1: ['Animate Rope'], 3: ['Fireball'] } },
        patch: c => ({ ...withKnownCantrip(c, 'Telekinetic Hand'), ...wizardBook([['Animate Rope', 1], ['Fireball', 3]]) }),
        effective: ['Elemental Defense', 'Spell Trickster Dedication', 'Agile Hand', 'Ostentatious Arrival', 'Explosive Arrival', 'Widen Spell'],
        check: c => {
            expect(c.spellcasting?.spellcastingType).toBe('prepared');
            expectPreparedAndBook(c, ['Animate Rope', 'Fireball'], ['Telekinetic Hand']);
            // Mano Agile e' una modifica di Telekinetic Hand: la riga dell'incantesimo preparato ha il selettore
            expect(getSpellModificationsFor(c, 'telekinetic-hand').map(m => m.feat)).toContain('agile-hand');
        },
    },
    {
        file: 'Q31-mago-poligrafo-esoterico-L4', no: 77, name: 'Mago Poligrafo QA L4', cls: 'Wizard', level: 4, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'], freeArchetype: true,
        note: 'PG-10 / 10-13: Esoteric Polymath (Poligrafo Esoterico) preso da un Mago con la Dedizione del Bardo',
        feats: [fa('Bard Dedication', 2), fa('Esoteric Polymath', 4)],
        effective: ['Bard Dedication', 'Esoteric Polymath'],
        check: c => { expect(c.level).toBe(4); },
    },
    // ------------------------------------------------------------------ 06-07: Eldritch Trickster (racket)
    {
        file: 'QFA-06-ladro-eldritch-trickster-L10', no: 78, name: 'Ladro ET QA L10', cls: 'Rogue', level: 10, classKey: 'dex', boosts: ['dex', 'str', 'con', 'int'], specialization: 'Eldritch Trickster', freeArchetype: false,
        note: 'FA / 06-07. Il Truffatore Mistico concede Dedizione del Mago al 1°. Attivando Archetipo Gratuito, Lancio di Incantesimi Base del Mago al 4° dà uno slot di grado 1, 2 e 3. La Dedizione manuale al 10° passa da inattiva a doppione da sostituire.',
        // la concessione del racket la scrive l'app con ensureEldritchTricksterDedication (voce `source: 'bonus'`, `grantedBy: 'eldritch-trickster'`)
        feats: [fa('Basic Wizard Spellcasting', 4), fa('Wizard Dedication', 10)],
        inactive: ['Basic Wizard Spellcasting'],
        patch: c => { const withGrant = ensureEldritchTricksterDedication({ ...c, eldritchTricksterArchetype: 'wizard' } as Character); return { eldritchTricksterArchetype: 'wizard', feats: withGrant.feats }; },
        check: c => {
            expect(c.classSpecializationId).toBe('racket_eldritch_trickster');
            const manual = c.feats.find(f => qaFeatIs(f, 'Wizard Dedication') && f.slotType === 'archetype' && !f.grantedBy)!;
            expect(manual).toBeDefined();
            // la Dedizione del Mago concessa dal racket e' una voce `grantedBy` (mai nello slot archetipo manuale): attiva anche con Archetipo Gratuito spento
            const granted = c.feats.find(f => qaFeatIs(f, 'Wizard Dedication') && !!f.grantedBy);
            expect(granted).toBeDefined();
            expect(getEffectiveFeats(c)).toContain(granted);
            expect(getEffectiveFeats(c)).not.toContain(manual); // inattiva (Archetipo Gratuito spento)
            expect(c.spellcasting?.spellSlots).toEqual({});
            const enabled = recalculateCharacter({ ...c, variantRules: { ...c.variantRules, freeArchetype: true } });
            expect(names(enabled)).toContain('Basic Wizard Spellcasting');
            expect([1, 2, 3].map(rank => enabled.spellcasting?.spellSlots[rank]?.max)).toEqual([1, 1, 1]);
            expect(getEffectiveFeats(enabled).filter(f => qaFeatIs(f, 'Wizard Dedication'))).toEqual([granted]);
            const duplicates = buildLevelSections({
                character: enabled, language: 'it', t: makePrintTranslator('it'), getName: e => e.name, choiceSummary: () => '',
                ancestryName: '', className: 'Canaglia', secondaryClassName: null, backgroundName: '', heritageName: '',
                selectedAncestry: undefined, selectedBackground: undefined, selectedClass: undefined,
                onOpenSelection: () => {}, openChoiceModal: () => {},
            }).flatMap(s => s.choices).filter(r => r.invalidDuplicate);
            expect(duplicates).toHaveLength(1);
            expect(enabled.feats[duplicates[0].featEntryIndex!]).toEqual(manual);
            expect(isChoicePending(duplicates[0])).toBe(true);
        },
    },
    // ------------------------------------------------------------------ 07-01 / 07-02 / 07-03 / FA-20 / 07-05: Campione e archetipi
    {
        file: 'QFA-07-guerriero-campione-spento-L10', no: 79, name: 'Guerriero Campione FA spento L10', cls: 'Fighter', level: 10, freeArchetype: false,
        note: 'FA-20 / 07-01: Champion Dedication, Champion Resiliency, Divine Grace, Sun Blade nello slot archetipo con Archetipo Gratuito spento: ChampionModal non mostra auree/benedizioni',
        feats: [fa('Champion Dedication', 2), fa('Champion Resiliency', 4), fa('Divine Grace', 6), fa('Sun Blade', 8)],
        inactive: ['Champion Dedication', 'Champion Resiliency', 'Divine Grace', 'Sun Blade'],
        check: c => { expect(c.variantRules.freeArchetype).toBe(false); },
    },
    {
        file: 'Q32-guerriero-cavaliere-aquila-L8', no: 80, name: 'Cavaliere Aquila QA L8', cls: 'Fighter', level: 8, freeArchetype: true,
        note: 'PG-07 / 07-02: Eagle Knight Dedication + Commitment to Justice (Impegno per la Giustizia): spunta sulla riga dell\'arma con valore 3 x dadi',
        feats: [fa('Eagle Knight Dedication', 2), fa('Commitment to Justice', 6)],
        items: [{ name: 'Longsword', kind: 'weapon', hands: 1 }],
        effective: ['Eagle Knight Dedication', 'Commitment to Justice'],
        check: c => { expect(strikes(c).some(s => s.weaponData.name === 'Longsword')).toBe(true); expect(names({ ...c, level: 5 } as Character).has('Commitment to Justice')).toBe(false); expectGrant(c, 'Additional Lore', 'Eagle Knight Dedication'); },
    },
    {
        file: 'Q33-guerriero-hellbreaker-L10', no: 81, name: 'Hellbreaker QA L10', cls: 'Fighter', level: 10, freeArchetype: true,
        note: 'PG-07 / 07-03: Hellbreaker Dedication + Battle Scars (Cicatrici di Battaglia, livello 10): resistenze contundente e tagliente a meta\' livello con la spunta accesa',
        feats: [fa('Hellbreaker Dedication', 2), fa('Battle Scars', 10)],
        effective: ['Hellbreaker Dedication', 'Battle Scars'],
        check: c => { expect(names({ ...c, level: 9 } as Character).has('Battle Scars')).toBe(false); /* sotto il livello 10 la voce resta salvata ma non agisce */ expect(c.feats.some(f => qaFeatIs(f, 'Battle Scars'))).toBe(true); },
    },
    {
        file: 'QID-07-campione-L8', no: 82, name: 'Campione _id QA L8', cls: 'Champion', level: 8, classKey: 'str', boosts: ['str', 'dex', 'con', 'cha'],
        feats: [{ feat: 'Divine Grace', idForm: 'raw' }, { feat: 'Sun Blade', idForm: 'raw' }, { feat: 'Second Blessing', idForm: 'raw', choices: ['blessed-shield'] }],
        patch: c => ({ championData: { ...(c.championData ?? {}), blessingSelections: ['blessed-armament'] } as Character['championData'] }),
        note: 'ID / 07-05: Divine Grace, Sun Blade e Second Blessing (benedizione dello Scudo scelta, `choices: [\'blessed-shield\']`) salvati con l\'_id; benedizione dell\'Arma in `championData.blessingSelections` (Benedizione del Devoto)',
        effective: ['Divine Grace', 'Sun Blade', 'Second Blessing'],
        check: c => {
            for (const n of ['Divine Grace', 'Sun Blade']) expect(c.feats.some(f => qaFeatIs(f, n))).toBe(true);
            expect(getSelectedBlessings(c).sort()).toEqual(['blessed-armament', 'blessed-shield']);
        },
    },
    // ------------------------------------------------------------------ 13-02 / 13-03: Guarire Animale
    {
        file: 'Q34-druido-ordine-animale-L5', no: 83, name: 'Druido Animale QA L5', cls: 'Druid', level: 5, classKey: 'wis', boosts: ['wis', 'dex', 'con', 'str'], specialization: 'Animal Order',
        note: 'PG-13 / 13-02, 13-03: Druido ordine Animale L5: Guarire Animale (3d8; 1 az. / 2 az. con +24 a 2 azioni) tra i focus',
        check: c => {
            expect(c.classSpecializationId).toBe('order_animal');
            expect((c.spellcasting?.focusPool?.max ?? 0)).toBeGreaterThanOrEqual(1);
            // Guarire Animale e' l'incantesimo d'ordine (focus) dell'ordine Animale
            expect(getDruidOrderSpell(c)?.spellName).toBe('Heal Animal');
            // salvato tra i focus per id (`Zmh4ynfnCtwKeAYl`) e Animal Companion concesso dalla specializzazione
            expect(c.spellcasting?.focusSpells).toContain('Zmh4ynfnCtwKeAYl');
            expect(c.feats.some(f => qaFeatIs(f, 'Animal Companion') && f.grantedBy === 'specialization:order_animal')).toBe(true);
        },
    },
    // ------------------------------------------------------------------ 17-04: Arciere Eldritch con progressione automatica
    {
        file: 'Q35-guerriero-arciere-eldritch-L12', no: 84, name: 'Arciere Eldritch QA L12', cls: 'Fighter', level: 12, freeArchetype: true,
        note: 'PG-17 / 17-04: Eldritch Archer Dedication + Enchanting Shot con la progressione automatica (ABP) al 12°: la spunta dice 3d6',
        feats: [fa('Eldritch Archer Dedication', 6), fa('Enchanting Shot', 8)],
        items: [{ name: 'Shortbow', kind: 'weapon', hands: 2 }, { name: 'Longsword', kind: 'weapon', runes: { potencyRune: 2, strikingRune: 'greaterStriking' } }], // al massimo 2 mani impugnate: l'arco; la spada lunga resta in Pronto
        patch: c => ({ variantRules: { ...c.variantRules, automaticBonusProgression: true } }),
        effective: ['Eldritch Archer Dedication', 'Enchanting Shot'],
        check: c => { expect(c.variantRules.automaticBonusProgression).toBe(true); },
    },
    // ------------------------------------------------------------------ 18-04: Vindicator
    {
        file: 'Q36-ranger-vindicator-L4', no: 85, name: 'Ranger Vindicator QA L4', cls: 'Ranger', level: 4, classKey: 'dex', boosts: ['dex', 'str', 'con', 'wis'], specialization: 'Vindicator',
        note: 'PG-18 / 18-04: Ranger con l\'edge Vindicator (livello >= 2) e divinita\' impostata: la spunta «Dedica del Vindicator +2» sul tiro di Religione',
        patch: () => ({ deityId: getDeities().find(d => d.name === 'Sarenrae')?.id }),
        check: c => { expect(c.classSpecializationId).toBe('edge_vindication'); expect(c.deityId).toBeTruthy(); },
    },
    // ------------------------------------------------------------------ 18-05: Beastmaster
    {
        file: 'Q37-guerriero-beastmaster-L6', no: 86, name: 'Beastmaster QA L6', cls: 'Fighter', level: 6, freeArchetype: true,
        note: 'PG-18 / 18-05: Beastmaster Dedication + Beastmaster\'s Trance (livello 6): incantesimo di focalizzazione «Beastmaster Trance» e riserva focus 1 (non 2)',
        feats: [fa('Beastmaster Dedication', 2), fa("Beastmaster's Trance", 6)],
        effective: ['Beastmaster Dedication', "Beastmaster's Trance"],
        check: c => { expect(c.spellcasting?.focusPool?.max).toBe(1); },
    },
    // ------------------------------------------------------------------ 18-06: iniziativa con la Dedizione del Ladro
    {
        file: 'Q38-guerriero-dedizione-ladro-L2', no: 87, name: 'Guerriero Ladro QA L2', cls: 'Fighter', level: 2, freeArchetype: true,
        note: 'PG-18 / 18-06: Guerriero L2 con Rogue Dedication nello slot archetipo, Archetipo Gratuito ACCESO: l\'iniziativa offre Inganno (la variante spenta e\' QFA-08)',
        feats: [fa('Rogue Dedication', 2)],
        effective: ['Rogue Dedication'],
        check: c => { expect(c.variantRules.freeArchetype).toBe(true); },
    },
    {
        file: 'QFA-08-guerriero-dedizione-ladro-L2', no: 88, name: 'Guerriero Ladro FA spento L2', cls: 'Fighter', level: 2, freeArchetype: false,
        note: 'FA / 18-06: come Q38 con Archetipo Gratuito SPENTO: l\'iniziativa non offre Inganno',
        feats: [fa('Rogue Dedication', 2)],
        inactive: ['Rogue Dedication'],
        check: c => { expect(c.variantRules.freeArchetype).toBe(false); },
    },
    // ------------------------------------------------------------------ 18-08: talenti con spunte sul bersaglio
    {
        file: 'Q39-orco-dragon-grip-L9', no: 89, name: 'Orco QA L9', cls: 'Fighter', level: 9, ancestry: 'Orc',
        note: 'PG-18 / 18-08: Orco con Beast Trainer e Dragon Grip: nessun bonus fisso, spunta con la dicitura del bersaglio',
        feats: [{ feat: 'Beast Trainer', slot: 'ancestry' }, { feat: 'Dragon Grip', slot: 'ancestry' }],
        effective: ['Beast Trainer', 'Dragon Grip'],
        check: c => { expect(c.level).toBe(9); },
    },
    // ------------------------------------------------------------------ 19-03 / 19-04 / 19-08: Spadaccino d'archetipo
    {
        file: 'Q40-guerriero-spadaccino-evasiveness-L12', no: 90, name: 'Guerriero Spadaccino QA L12', cls: 'Fighter', level: 12, freeArchetype: true,
        note: 'PG-19 / 19-03, 19-04, 19-08: Swashbuckler Dedication + Swashbuckler\'s Speed (L8) + Evasiveness (L12): Riflessi maestro, velocita\' con panache, modale Archetipo Spadaccino',
        feats: [fa('Swashbuckler Dedication', 2), fa("Swashbuckler's Speed", 8), fa('Evasiveness', 12)],
        effective: ['Swashbuckler Dedication', "Swashbuckler's Speed", 'Evasiveness'],
        check: c => { expect(c.saves.reflex).toBe('master'); /* Evasiveness (L12): Riflessi maestro */ expect(recalculateCharacter({ ...c, level: 10 } as Character).saves.reflex).not.toBe('master'); },
    },
    {
        file: 'Q60-guerriero-spadaccino-estro-L12', no: 190, name: 'Guerriero Estro QA L12', cls: 'Fighter', level: 12, freeArchetype: true,
        note: 'QA n260: tutti i talenti dell\'archetipo Spadaccino, con Basic Flair (After You) e Advanced Flair (Dastardly Dash); Reactive Strike (talento di classe condiviso con lo Spadaccino) non deve comparire nella finestra d\'archetipo',
        feats: [
            fa('Swashbuckler Dedication', 2),
            { ...fa('Basic Flair', 4), choices: ['after-you'], choiceMap: { basicFlair: 'after-you' } },
            { ...fa('Advanced Flair', 6), choices: ['dastardly-dash'], choiceMap: { advancedFlair: 'dastardly-dash' } },
            fa("Swashbuckler's Speed", 8), fa('Finishing Precision', 10), fa('Evasiveness', 12),
            { feat: "Swashbuckler's Riposte", level: 8 }, { feat: 'Reactive Strike', level: 6 },
        ],
        effective: ['Basic Flair', 'Advanced Flair', 'After You', 'Dastardly Dash', "Swashbuckler's Riposte"],
        check: c => { expect(c.feats.filter(f => f.grantedBy === 'basic-flair' || f.grantedBy === 'advanced-flair').map(f => f.featId)).toEqual(['after-you', 'dastardly-dash']); },
    },
    // ------------------------------------------------------------------ 22-15: Halfling
    {
        file: 'Q41-halfling-danza-ribaltante-L13', no: 91, name: 'Halfling QA L13', cls: 'Fighter', level: 13, ancestry: 'Halfling', heritage: 'Gutsy Halfling',
        note: 'PG-22 / 22-15: Halfling L13 con Toppling Dance (Danza Ribaltante): la spunta dona il tratto Sbilanciare',
        feats: [{ feat: 'Step Lively', slot: 'ancestry' }, { feat: 'Dance Underfoot', slot: 'ancestry' }, { feat: 'Toppling Dance', slot: 'ancestry' }],
        items: [{ name: 'Longsword', kind: 'weapon', hands: 1 }, { name: 'Shortbow', kind: 'weapon' }],
        effective: ['Step Lively', 'Dance Underfoot', 'Toppling Dance'],
        check: c => { expect(c.level).toBe(13); },
    },
    // ------------------------------------------------------------------ 21-11 / 17-02: Runista
    {
        file: 'Q42-runista-rune-ward-L7', no: 92, name: 'Runista QA L7', cls: 'Runesmith', level: 7, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'],
        note: 'PG-21 / 21-11, PG-17 / 17-02: Runista L7 con Rune Ward (Protezione Runica: reazione +1 CA e TS) e Glyph Familiar',
        feats: [{ feat: 'Rune Ward' }, { feat: 'Glyph Familiar' }],
        effective: ['Rune Ward', 'Glyph Familiar'],
        check: c => { expect(c.level).toBe(7); },
    },
    // ------------------------------------------------------------------ D-06 / D-07
    {
        file: 'Q43-guerriero-celestiale-asceso-L12', no: 93, name: 'Celestiale QA L12', cls: 'Fighter', level: 12,
        note: 'D / D-06, D-07: Ascended Celestial Dedication (Volonta\': tira due volte) e Keen Follower (Seguire l\'Esperto)',
        feats: [{ feat: 'Ascended Celestial Dedication', level: 12 }, { feat: 'Keen Follower', slot: 'general' }],
        effective: ['Ascended Celestial Dedication', 'Keen Follower'],
        check: c => { expect(c.level).toBe(12); },
    },
    // ------------------------------------------------------------------ famiglia FA
    {
        file: 'QFA-09-guerriero-archetipi-multipli-L9', no: 94, name: 'Guerriero FA spento L9', cls: 'Fighter', level: 9, freeArchetype: false,
        note: 'FA-02, 05, 07: Ranger Dedication + Far Shot (Tiro Lontano, talento di tiro) nello slot archetipo; Wizard Dedication nello slot archetipo e Basic Wizard Spellcasting nello slot di classe (Dedizione mancante a FA spento, l\'avviso sparisce a FA acceso); Combat Flexibility e\' un privilegio del Guerriero al 9° (non un talento)',
        feats: [fa('Wizard Dedication', 2), fa('Ranger Dedication', 4), fa('Far Shot', 6), { feat: 'Basic Wizard Spellcasting', level: 4 }],
        items: [{ name: 'Shortbow', kind: 'weapon', hands: 2 }],
        inactive: ['Wizard Dedication', 'Ranger Dedication', 'Far Shot'],
        check: c => {
            expect(c.variantRules.freeArchetype).toBe(false);
            expect(getClassFeatureByName('Combat Flexibility')).toBeDefined();
            // a FA spento il talento di classe c'e' ma la sua Dedizione (slot archetipo) e' barrata: l'avviso «Dedizione mancante» compare
            expect(names(c).has('Wizard Dedication')).toBe(false);
            expect(c.feats.some(f => qaFeatIs(f, 'Basic Wizard Spellcasting'))).toBe(true);
            expect(names(c).has('Basic Wizard Spellcasting')).toBe(false);
            expect(names({ ...c, variantRules: { ...c.variantRules, freeArchetype: true } }).has('Basic Wizard Spellcasting')).toBe(true);
        },
    },
    {
        file: 'QFA-24-guerriero-dedizioni-modali-L12', no: 121, name: 'Guerriero FA spento L12 C', cls: 'Fighter', level: 12, freeArchetype: false,
        note: 'FA-10, FA-11: Dedizioni di Psichico, Pistolero, Spadaccino, Taumaturgo, Werecreature e Ghost nello slot archetipo con Archetipo Gratuito spento: le modali dell\'archetipo risultano «non posseduto» e non compaiono nel menu; accendendo la variante compaiono',
        feats: [fa('Psychic Dedication', 2), fa('Gunslinger Dedication', 4), fa('Swashbuckler Dedication', 6), fa('Thaumaturge Dedication', 8), fa('Werecreature Dedication', 10), fa('Ghost Dedication', 12)],
        inactive: ['Psychic Dedication', 'Gunslinger Dedication', 'Swashbuckler Dedication', 'Thaumaturge Dedication', 'Werecreature Dedication', 'Ghost Dedication'],
        check: c => { expect(c.variantRules.freeArchetype).toBe(false); },
    },
    {
        file: 'QFA-10-goblin-bardo-effetti-L5', no: 95, name: 'Goblin Bardo FA spento L5', cls: 'Fighter', level: 5, ancestry: 'Goblin', freeArchetype: false,
        note: 'FA-08: Bard Dedication + Well-Versed (Esperto di Spettacoli) nello slot archetipo con Archetipo Gratuito spento: nessuna spunta, nessun bonus; Twitchy resta di stirpe',
        feats: [{ feat: 'Twitchy', slot: 'ancestry' }, fa('Bard Dedication', 2), fa('Well-Versed', 4)],
        effective: ['Twitchy'],
        inactive: ['Bard Dedication', 'Well-Versed'],
        check: c => { expect(c.variantRules.freeArchetype).toBe(false); },
    },
    {
        file: 'QFA-11-guerriero-lottatore-concesso-L4', no: 96, name: 'Guerriero FA spento L4', cls: 'Fighter', level: 4, freeArchetype: false,
        note: 'FA-12: Wrestler Dedication nello slot archetipo con Archetipo Gratuito spento e il figlio concesso Titan Wrestler (`source: bonus`, `grantedBy`, come nei test archetypeFeatInactive): resta inattivo insieme al genitore',
        feats: [fa('Wrestler Dedication', 2)], // Titan Wrestler lo aggiunge il costruttore (applyGrantedFeats), come la selezione nell'app
        inactive: ['Wrestler Dedication', 'Titan Wrestler'],
        check: c => { expectGrant(c, 'Titan Wrestler', 'Wrestler Dedication'); expect(c.feats.find(f => qaFeatIs(f, 'Titan Wrestler'))?.slotType).toBe('archetype'); },
    },
    {
        file: 'QFA-12-druido-spenti-L12', no: 97, name: 'Druido FA spento L12', cls: 'Druid', level: 12, classKey: 'wis', boosts: ['wis', 'dex', 'con', 'str'], freeArchetype: false, specialization: 'Wave Order',
        note: 'FA-15: Leshy Familiar e Order Explorer nello slot archetipo con Archetipo Gratuito spento (ordine Onda: l\'ordine Foglia concederebbe gia\' il famiglio leshy): niente famiglio leshy ne\' ordine extra',
        feats: [fa('Leshy Familiar', 2), fa('Order Explorer', 4), fa('Fire Lung', 6), fa('Mature Animal Companion (Druid)', 8), fa('Mammoth Lord Dedication', 10), fa('Animal Trainer Dedication', 12)],
        inactive: ['Leshy Familiar', 'Order Explorer', 'Fire Lung', 'Mature Animal Companion (Druid)', 'Mammoth Lord Dedication', 'Animal Trainer Dedication'],
        check: c => { expect(c.variantRules.freeArchetype).toBe(false); },
    },
    {
        file: 'QFA-13-mago-spenti-L14', no: 98, name: 'Mago FA spento L14', cls: 'Wizard', level: 14, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'], freeArchetype: false,
        note: 'FA-16, FA-19: Sorcerer Dedication, Champion Dedication (incantesimo devozionale), Advanced School Spell, Spellbook Prodigy e Bonded Focus (livello 14) nello slot archetipo con Archetipo Gratuito spento',
        feats: [fa('Sorcerer Dedication', 2), fa('Spellbook Prodigy', 4), fa('Champion Dedication', 6), fa('Advanced School Spell', 8), fa('Bonded Focus', 14)],
        inactive: ['Sorcerer Dedication', 'Spellbook Prodigy', 'Champion Dedication', 'Advanced School Spell', 'Bonded Focus'],
        check: c => { expect(c.variantRules.freeArchetype).toBe(false); },
    },
    {
        file: 'QFA-14-bardo-spenti-L10', no: 99, name: 'Bardo FA spento L10', cls: 'Bard', level: 10, classKey: 'cha', boosts: ['cha', 'dex', 'con', 'wis'], specialization: 'Maestro', freeArchetype: false,
        note: 'FA-18 (musa Maestro: la musa Enigma concede gia\' Bardic Lore): Additional Lore, Bardic Lore ed Eclectic Skill nello slot archetipo con Archetipo Gratuito spento',
        feats: [fa('Additional Lore', 2), fa('Bardic Lore', 4), fa('Eclectic Skill', 8)],
        inactive: ['Additional Lore', 'Bardic Lore', 'Eclectic Skill'],
        check: c => { expect(c.variantRules.freeArchetype).toBe(false); },
    },
    {
        // LV-04 (Magical Trickster): la scheda ha la tab Incantesimi perche' l'Eldritch Trickster ha la Dedizione del Mago concessa; il talento (livello 4) e' preso su un Ladro L3
        file: 'QLV-18-ladro-magical-trickster-L3', no: 220, name: 'Ladro Magical Trickster LV L3', cls: 'Rogue', level: 3, classKey: 'dex', boosts: ['dex', 'str', 'con', 'int'], specialization: 'Eldritch Trickster', freeArchetype: false,
        note: 'LV-04: Eldritch Trickster L3 (Dedizione del Mago concessa, tab Incantesimi presente) con Magical Trickster preso a L4: a L3 nessun tick «Attacco Furtivo (incantesimo)», a L4 compare',
        feats: [{ feat: 'Magical Trickster', level: 4 }],
        patch: c => { const withGrant = ensureEldritchTricksterDedication({ ...c, eldritchTricksterArchetype: 'wizard' } as Character); return { eldritchTricksterArchetype: 'wizard', feats: withGrant.feats }; },
        inactive: ['Magical Trickster'],
        check: c => {
            expect(c.level).toBe(3);
            expect(characterHasAnySpells(c), 'la tab Incantesimi c\'e\'').toBe(true);
            expect(getMagicalTricksterSpellModifiers(c), 'a L3 nessun tick').toHaveLength(0);
            expect(getMagicalTricksterSpellModifiers({ ...c, level: 4 } as Character), 'a L4 il tick compare').toHaveLength(1);
        },
    },
    {
        // FA-24 (Negromante): Grave Focus (livello 12, concede focus per i grave spell) nello slot archetipo con Archetipo Gratuito spento
        file: 'QFA-28-negromante-spenti-L12', no: 222, name: 'Negromante FA spento L12', cls: 'Necromancer', level: 12, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'], freeArchetype: false,
        note: 'FA-24: Negromante L12 con Grave Focus nello slot archetipo e Archetipo Gratuito spento: il talento non e\' attivo (con FA acceso si)',
        feats: [fa('Grave Focus', 12)],
        inactive: ['Grave Focus'],
        check: c => {
            expect(c.variantRules.freeArchetype).toBe(false);
            expect(hasGraveFocus(c)).toBe(false);
            expect(hasGraveFocus({ ...c, variantRules: { ...c.variantRules, freeArchetype: true } } as Character)).toBe(true);
        },
    },
    {
        // FA-17: Deep Lore (Bardo muse Enigma, livello 18) nello slot archetipo con Archetipo Gratuito spento: non aggiunge un incantesimo al repertorio per rango
        file: 'QFA-27-bardo-deep-lore-spento-L18', no: 219, name: 'Bardo Deep Lore FA spento L18', cls: 'Bard', level: 18, classKey: 'cha', boosts: ['cha', 'dex', 'con', 'wis'], specialization: 'Enigma', freeArchetype: false,
        // Deep Lore richiede la musa Enigma e Occultismo LEGGENDARIO: addestrato per classe, esperto al 3°, maestro al 7°, leggendario al 15°
        skillIncreases: { 3: 'Occultism', 7: 'Occultism', 15: 'Occultism' },
        note: 'FA-17: Bardo Enigma L18 (Occultismo leggendario) con Deep Lore nello slot archetipo e Archetipo Gratuito spento: il repertorio non guadagna l\'incantesimo in piu\' per grado (con Archetipo Gratuito acceso si)',
        feats: [fa('Deep Lore', 18)],
        inactive: ['Deep Lore'],
        check: c => {
            expect(c.variantRules.freeArchetype).toBe(false); expect(c.level).toBe(18);
            // la funzione che alimenta il repertorio (deepLore.ts): spento non lo considera, acceso si
            expect(c.skills.find(s => s.name.toLowerCase() === 'occultism')?.proficiency, 'Occultismo leggendario (requisito del talento)').toBe('legendary');
            expect(meetsDeepLorePrerequisites(c), 'musa Enigma + Occultismo leggendario soddisfano il requisito (B725)').toBe(true);
            expect(hasDeepLore(c)).toBe(false);
            expect(hasDeepLore({ ...c, variantRules: { ...c.variantRules, freeArchetype: true } } as Character)).toBe(true);
        },
    },
    {
        file: 'QFA-15-chierico-spenti-L18', no: 100, name: 'Chierico FA spento L18', cls: 'Cleric', level: 18, classKey: 'wis', specialization: 'doctrine_cloistered', freeArchetype: false,
        note: 'FA-19: Magic Hands, Multilingual e Miraculous Possibility (livello 18) nello slot archetipo con Archetipo Gratuito spento: Cura ferite e slot preparati non li considerano; nessuna lingua extra',
        feats: [fa('Magic Hands', 6), fa('Multilingual', 2), fa('Miraculous Possibility', 18)],
        inactive: ['Magic Hands', 'Multilingual', 'Miraculous Possibility'],
        check: c => { expect(c.variantRules.freeArchetype).toBe(false); },
    },
    {
        file: 'QFA-16-stregone-spenti-L8', no: 101, name: 'Stregone FA spento L8', cls: 'Sorcerer', level: 8, classKey: 'cha', boosts: ['cha', 'dex', 'con', 'wis'], specialization: 'Aesir', freeArchetype: false,
        note: 'FA-23: Crossblooded Evolution e Arcane Evolution nello slot archetipo con Archetipo Gratuito spento: nessun lignaggio secondario',
        feats: [fa('Crossblooded Evolution', 8, { choiceMap: { bloodline: 'undead' } }), fa('Arcane Evolution', 4)],
        inactive: ['Crossblooded Evolution', 'Arcane Evolution'],
        check: c => { expect(c.variantRules.freeArchetype).toBe(false); },
    },
    {
        file: 'QFA-17-strega-oracolo-spenti-L16', no: 102, name: 'Oracolo FA spento L16', cls: 'Oracle', level: 16, classKey: 'cha', boosts: ['cha', 'dex', 'con', 'wis'], freeArchetype: false,
        note: 'FA-23: Forestall Curse e Revelation\'s Focus (entrambi di livello 14, quindi due slot archetipo diversi: 14 e 16; la scheda e\' L16, prima L14) nello slot archetipo con Archetipo Gratuito spento (la Strega con Cackle/Basic Lesson e\' QFA-18)',
        feats: [fa('Forestall Curse', 14), fa("Revelation's Focus", 16)],
        inactive: ["Revelation's Focus", 'Forestall Curse'],
        check: c => { expect(c.variantRules.freeArchetype).toBe(false); },
    },
    {
        file: 'QFA-18-strega-spenti-L4', no: 103, name: 'Strega FA spento L4', cls: 'Witch', level: 4, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'], specialization: 'spinner-of-threads', freeArchetype: false,
        note: 'FA-23: Cackle e Basic Lesson nello slot archetipo con Archetipo Gratuito spento: niente Cackle ne\' hex della lezione tra i focus',
        feats: [fa('Cackle', 2), fa('Basic Lesson', 4)],
        inactive: ['Cackle', 'Basic Lesson'],
        check: c => { expect(c.variantRules.freeArchetype).toBe(false); },
    },
    {
        file: 'QFA-19-evocatore-runista-psichico-spenti-L12', no: 104, name: 'Evocatore FA spento L12', cls: 'Summoner', level: 12, classKey: 'cha', boosts: ['cha', 'dex', 'con', 'wis'], freeArchetype: false,
        note: 'FA-24: Link Focus e Dual Studies (Evocatore) nello slot archetipo con Archetipo Gratuito spento: nessun focus pool ne\' abilita\' dell\'eidolon',
        feats: [fa('Dual Studies', 2), fa('Link Focus', 12)],
        inactive: ['Dual Studies', 'Link Focus'],
        check: c => { expect(c.variantRules.freeArchetype).toBe(false); },
    },
    {
        file: 'QFA-20-runista-spenti-L4', no: 105, name: 'Runista FA spento L4', cls: 'Runesmith', level: 4, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'], freeArchetype: false,
        note: 'FA-24: Rune Ward e Glyph Familiar (Runista) nello slot archetipo con Archetipo Gratuito spento: il pannello situazionale non offre il toggle di Rune Ward',
        feats: [fa('Rune Ward', 2), fa('Glyph Familiar', 4)],
        inactive: ['Rune Ward', 'Glyph Familiar'],
        check: c => { expect(c.variantRules.freeArchetype).toBe(false); },
    },
    {
        file: 'QFA-21-psichico-spenti-L6', no: 106, name: 'Psichico FA spento L6', cls: 'Psychic', level: 6, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'], freeArchetype: false,
        note: 'FA-24: Parallel Breakthrough nello slot archetipo con Archetipo Gratuito spento',
        patch: { psychicSubconsciousMind: 'gathered-lore' },
        feats: [fa('Parallel Breakthrough', 6)],
        inactive: ['Parallel Breakthrough'],
        check: c => { expect(c.variantRules.freeArchetype).toBe(false); },
    },
    {
        file: 'QFA-22-comandante-spenti-L5', no: 107, name: 'Comandante FA spento L5', cls: 'Commander', level: 5, classKey: 'int', boosts: ['int', 'cha', 'con', 'wis'], freeArchetype: false,
        note: 'FA-09, FA-25: Deceptive Tactics (Comandante) nello slot archetipo con Archetipo Gratuito spento: il modale non lo elenca; con un secondo esemplare nello slot di classe a L4, Lengthy Diversion compare a L4',
        feats: [fa('Deceptive Tactics', 2), { feat: 'Deceptive Tactics', level: 4 }],
        effective: ['Deceptive Tactics'],
        check: c => {
            expect(c.variantRules.freeArchetype).toBe(false);
            // l'esemplare nello slot archetipo e' barrato, quello nello slot di classe a L4 vale
            const copies = c.feats.filter(f => qaFeatIs(f, 'Deceptive Tactics'));
            expect(copies).toHaveLength(2);
            expect(getEffectiveFeats(c).filter(f => qaFeatIs(f, 'Deceptive Tactics'))).toHaveLength(1);
        },
    },
    {
        file: 'QFA-23-guerriero-monaco-beastmaster-erborista-L12', no: 108, name: 'Guerriero FA spento L12 B', cls: 'Fighter', level: 12, freeArchetype: false,
        note: 'FA-26, FA-27, 05-07: Monk Dedication + Crane Stance, Beastmaster Dedication, Herbalist Dedication, Rat Form (livello 9) e Known Weaknesses nello slot archetipo con Archetipo Gratuito spento: nessuna posizione, nessuna tab Compagni/Crafting/Forma',
        feats: [fa('Monk Dedication', 2), fa('Crane Stance', 4), fa('Beastmaster Dedication', 6), fa('Herbalist Dedication', 8), fa('Rat Form', 10), fa('Known Weaknesses', 12)],
        inactive: ['Monk Dedication', 'Crane Stance', 'Beastmaster Dedication', 'Herbalist Dedication', 'Rat Form', 'Known Weaknesses'],
        check: c => { expect(c.variantRules.freeArchetype).toBe(false); },
    },
    // ------------------------------------------------------------------ famiglia LV
    {
        file: 'QLV-07-guardiano-L19', no: 109, name: 'Guardiano LV L19', cls: 'Guardian', level: 19, freeArchetype: false,
        note: 'LV-05: Unyielding Force preso a L20 su un Guardiano L19: resistenza dell\'armatura senza il bonus',
        feats: [{ feat: 'Unyielding Force', level: 20 }],
        items: [{ name: 'Full Plate', kind: 'armor', equip: true }],
        inactive: ['Unyielding Force'],
        check: c => { expect(c.level).toBe(19); },
    },
    {
        file: 'QLV-08-ranger-L7', no: 110, name: 'Ranger LV L7', cls: 'Ranger', level: 7, classKey: 'dex', boosts: ['dex', 'str', 'con', 'wis'],
        note: 'LV-05: Double Prey (livello 12 nei dati) preso a L12 su un Ranger L7: massimo prede 1; salendo a L12 diventano 2',
        feats: [{ feat: 'Double Prey', level: 12 }],
        inactive: ['Double Prey'],
        check: c => { expect(c.level).toBe(7); },
    },
    {
        file: 'QLV-09-bardo-L15', no: 111, name: 'Bardo LV L15', cls: 'Bard', level: 15, classKey: 'cha', boosts: ['cha', 'dex', 'con', 'wis'], specialization: 'muse_enigma',
        note: 'LV-05: Studious Capacity preso a L16 su un Bardo L15: nessuna risorsa giornaliera',
        feats: [{ feat: 'Studious Capacity', level: 16 }],
        inactive: ['Studious Capacity'],
        check: c => { expect(c.level).toBe(15); },
    },
    {
        file: 'QLV-10-spadaccino-L1', no: 112, name: 'Spadaccino LV L1', cls: 'Swashbuckler', level: 1, classKey: 'dex', boosts: ['dex', 'cha', 'con', 'wis'],
        note: 'LV-07: Elegant Buckler preso a L2 su uno Spadaccino L1: con il buckler alzato niente +1 alla CA; a L2 +1',
        feats: [{ feat: 'Elegant Buckler', level: 2 }],
        items: [{ name: 'Buckler', kind: 'shield', equip: true }, { name: 'Rapier', kind: 'weapon', hands: 1 }],
        inactive: ['Elegant Buckler'],
        check: c => { expect(c.level).toBe(1); },
    },
    {
        file: 'QLV-11-guerriero-L8', no: 113, name: 'Guerriero LV L8', cls: 'Fighter', level: 8,
        note: 'LV-07: Agile Grace preso a L10 su un Guerriero L8: la MAP di un\'arma agile resta -4/-8; a L10 -3/-6',
        feats: [{ feat: 'Agile Grace', level: 10 }],
        items: [{ name: 'Rapier', kind: 'weapon', hands: 1 }],
        inactive: ['Agile Grace'],
        check: c => { expect(c.level).toBe(8); },
    },
    {
        file: 'QLV-12-guerriero-della-leggenda-L3', no: 114, name: 'Guerriero della Leggenda QA L3', cls: 'Fighter', level: 3, freeArchetype: true,
        note: 'LV-08: privilegio Warrior of Legend (`fighterWarriorOfLegend: slashing`, concede Diehard e la Dedizione) con Diehard preso a mano a L3: a L3 una voce sola e limite di morte 5; scendendo a L2 il limite mostra subito 5 (concessione); senza il privilegio a L2 torna 4',
        feats: [{ feat: 'Diehard', slot: 'general', level: 3 }],
        patch: { fighterWarriorOfLegend: 'slashing' } as Partial<Character>,
        effective: ['Diehard'],
        check: c => {
            const grants = (x: Character) => x.feats.filter(f => f.grantedBy === WARRIOR_OF_LEGEND_GRANT);
            expect(grants(c)).toHaveLength(0);
            expect(c.generalStats?.dyingMax).toBe(5);
            const l2 = recalculateCharacter({ ...c, level: 2 } as Character);
            expect(grants(l2)).toHaveLength(1);
            expect(l2.generalStats?.dyingMax).toBe(5);
            const noFeature = recalculateCharacter({ ...c, level: 2, fighterWarriorOfLegend: undefined } as Character);
            expect(noFeature.generalStats?.dyingMax).toBe(4);
        },
    },
    // ------------------------------------------------------------------ 18-09: Mira Mortale
    {
        file: 'Q44-ranger-mira-mortale-L8', no: 116, name: 'Ranger Mira Mortale QA L8', cls: 'Ranger', level: 8, classKey: 'dex', boosts: ['dex', 'str', 'con', 'wis'],
        note: 'PG-18 / 18-09: Ranger L8 con Deadly Aim (Mira Mortale, livello 8) e arco corto: il danno mostrato dell\'arma non cambia; sulla card dell\'arco c\'è la spunta «Mira Mortale» (−2 al tiro per colpire e +4/+6/+8 al danno, spesa dopo il Colpo), mai su armi in mischia o Pugno; nessun interruttore nel pannello situazionale',
        feats: [{ feat: 'Deadly Aim' }],
        // RK-15: «mai su armi in mischia»: la spada lunga e' nello zaino (due mani sono dell'arco); per vederne la card basta impugnarla dalla scheda (variante Q44b: gia' impugnata)
        items: [{ name: 'Shortbow', kind: 'weapon', hands: 2 }, { name: 'Longsword', kind: 'weapon' }],
        effective: ['Deadly Aim'],
        check: c => {
            expect(c.level).toBe(8);
            expect(c.equipment.find(i => i.name === 'Longsword'), 'la spada c\'e').toBeDefined();
            expect(strikeNames(c)).toEqual(expect.arrayContaining(['Shortbow']));
        },
    },
    {
        file: 'Q44b-ranger-mira-mortale-spada-L8', no: 217, name: 'Ranger Mira Mortale Spada QA L8', cls: 'Ranger', level: 8, classKey: 'dex', boosts: ['dex', 'str', 'con', 'wis'],
        note: 'PG-18 / 18-09, RK-15 (variante di Q44): la Spada lunga e\' IMPUGNATA (una mano) e l\'arco corto e\' nello zaino: la card della spada non ha la spunta «Mira Mortale» (armi in mischia no), l\'arco la ha se impugnato',
        feats: [{ feat: 'Deadly Aim' }],
        items: [{ name: 'Shortbow', kind: 'weapon' }, { name: 'Longsword', kind: 'weapon', hands: 1 }],
        effective: ['Deadly Aim'],
        check: c => { expect(strikeNames(c)).toEqual(expect.arrayContaining(['Longsword'])); expect(strikeNames(c)).not.toContain('Shortbow'); },
    },
    // ------------------------------------------------------------------ 18-08: Trap Finder e Undead Slayer
    {
        file: 'Q45-ladro-trap-finder-undead-slayer-L4', no: 117, name: 'Ladro Trap Finder QA L4', cls: 'Rogue', level: 4, classKey: 'dex', boosts: ['dex', 'str', 'con', 'int'], freeArchetype: true,
        note: 'PG-18 / 18-08: Ladro con Trap Finder (livello 1) e Undead Slayer Dedication (livello 2, slot archetipo): nessun bonus fisso, spunte con la dicitura del bersaglio',
        feats: [{ feat: 'Trap Finder' }, fa('Undead Slayer Dedication', 2)],
        effective: ['Trap Finder', 'Undead Slayer Dedication'],
        check: c => { expect(c.level).toBe(4); },
    },
    // ------------------------------------------------------------------ 15-03: Incredible Familiar
    {
        file: 'Q46-strega-incredible-familiar-L8', no: 118, name: 'Strega Incredible Familiar QA L8', cls: 'Witch', level: 8, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'], specialization: 'spinner-of-threads',
        note: 'PG-15 / 15-03: Strega L8 con Incredible Familiar (talento condiviso, livello 8): l\'Animista (QID-08) non lo vede; nessun cambiamento nel modale Animista',
        feats: [{ feat: 'Incredible Familiar' }],
        effective: ['Incredible Familiar'],
        check: c => { expect(c.level).toBe(8); },
    },
    // ------------------------------------------------------------------ 14-03: Patron's Breadth
    {
        file: 'Q47-guerriero-strega-patrons-breadth-L8', no: 119, name: 'Guerriero Strega QA L8', cls: 'Fighter', level: 8, freeArchetype: true,
        note: 'PG-14 / 14-03: Witch Dedication + Basic Witch Spellcasting + Patron\'s Breadth (livello 8): lo slot di grado 1 della Dedizione passa da 1 a 2',
        feats: [fa('Witch Dedication', 2), fa('Basic Witch Spellcasting', 4), fa("Patron's Breadth", 8)],
        effective: ['Witch Dedication', 'Basic Witch Spellcasting', "Patron's Breadth"],
        check: c => { expect(names({ ...c, level: 7 } as Character).has("Patron's Breadth")).toBe(false); expect(c.feats.filter(f => qaFeatIs(f, "Patron's Breadth"))).toHaveLength(1); },
    },
    // ------------------------------------------------------------------ 17-02 / 17-03: Runista con Ankylostar
    {
        file: 'Q48-runista-ankylostar-L7', no: 120, name: 'Runista Ankylostar QA L7', cls: 'Runesmith', level: 7, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'],
        note: 'PG-17 / 17-02, 17-03: Runista L7 con Ankylostar (potenza +1, greater striking) e Spada lunga con le stesse rune: modale opzioni dell\'Ankylostar `3d6`, nota sotto la runa Poderosa; il Mutageno Bestiale dell\'Alchimista resta dalla UI',
        items: [
            { name: 'Ankylostar', kind: 'weapon', runes: { potencyRune: 1, strikingRune: 'greaterStriking' } },
            { name: 'Longsword', kind: 'weapon', hands: 1, runes: { potencyRune: 1, strikingRune: 'greaterStriking' } },
        ],
        check: c => { expect(c.equipment.some(e => e.name === 'Ankylostar')).toBe(true); },
    },
    // ------------------------------------------------------------------ U-18: due Assurance
    {
        file: 'Q49-guerriero-due-assurance-L4', no: 122, name: 'Guerriero Assurance QA L4', cls: 'Fighter', level: 4, skillIncreases: { 3: 'Stealth' },
        note: 'U-18: Guerriero L4 con due Assurance (Atletica a L2, Furtivita\' a L4; Furtivita\' addestrata con l\'aumento di L3): aprire la seconda e cambiare livello/PG dall\'altra parte, il dettaglio non salta sulla prima',
        feats: [{ feat: 'Assurance', slot: 'skill', level: 2, choices: ['Athletics'] }, { feat: 'Assurance', slot: 'skill', level: 4, choices: ['Stealth'] }],
        effective: ['Assurance'],
        check: c => {
            const picks = c.feats.filter(f => qaFeatIs(f, 'Assurance')).map(f => f.choices?.[0]);
            expect(picks).toEqual(['Athletics', 'Stealth']);
        },
    },
    // ------------------------------------------------------------------ 01-15: Capriola alle Spalle, Apertura Opportuna, Siamo Uno
    {
        file: 'Q50-ladro-capriola-siamo-uno-L14', no: 123, name: 'Ladro Spunte Impreparato QA L14', cls: 'Rogue', level: 14, classKey: 'dex', boosts: ['dex', 'str', 'con', 'int'], freeArchetype: true,
        note: 'PG-01 / 01-15: Ladro L14 con Tumble Behind (Rogue) (Capriola alle Spalle, liv. 1), Opportune Opening (Apertura Opportuna, Blackjacket 10) e We Are One (Siamo Uno, Beast Lord 14): tre spunte «Impreparato» alternative sul tiro per colpire',
        feats: [{ feat: 'Tumble Behind (Rogue)' }, fa('Blackjacket Dedication', 2), fa('Opportune Opening', 10), fa('Beast Lord Dedication', 12), fa('We Are One', 14)],
        items: [{ name: 'Rapier', kind: 'weapon', hands: 1 }, { name: 'Shortbow', kind: 'weapon' }],
        effective: ['Tumble Behind (Rogue)', 'Opportune Opening', 'We Are One'],
        check: c => { expect(strikes(c).length).toBeGreaterThanOrEqual(2); },
    },
    // ------------------------------------------------------------------ LV-10: competenze di grado dai talenti d'archetipo
    {
        file: 'Q51-mago-gradi-talenti-archetipo-L20', no: 124, name: 'Mago Gradi QA L20', cls: 'Wizard', level: 20, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'], freeArchetype: true,
        note: 'PG-01 / LV-10: Mago L20 con Diverse Weapon Expert (Fighter), Juggernaut\'s Fortitude (Barbarian), Ironclad Fortitude (Guardian), Eagle Eye (Gunslinger) e Resolute (Thaumaturge), tutti di livello 12 nello slot archetipo: Tempra/Volonta\'/Percezione «maestro», arma avanzata addestrata, nessuna CD fittizia',
        feats: [
            fa('Fighter Dedication', 2), fa('Barbarian Dedication', 4), fa('Guardian Dedication', 6), fa('Gunslinger Dedication', 8), fa('Thaumaturge Dedication', 10),
            fa('Resolute', 12), fa('Diverse Weapon Expert', 14), fa("Juggernaut's Fortitude", 16), fa('Ironclad Fortitude', 18), fa('Eagle Eye', 20),
        ],
        effective: ['Diverse Weapon Expert', "Juggernaut's Fortitude", 'Ironclad Fortitude', 'Eagle Eye', 'Resolute'],
        check: c => {
            // Resolute e' al 12°: il Mago ha «Prodigious Will» (Volonta' maestra) solo dal 17°, quindi il confronto con/senza e' a L16
            const at = (level: number, name?: string) => recalculateCharacter({ ...c, level, feats: name ? c.feats.filter(f => !qaFeatIs(f, name)) : c.feats } as Character);
            const master = (p: unknown) => ['master', 'legendary'].includes(p as string);
            expect(master(at(16).saves.will)).toBe(true);
            expect(master(at(16, 'Resolute').saves.will)).toBe(false);
            expect(master(c.saves.fortitude)).toBe(true);
            expect(master(at(20, "Juggernaut's Fortitude").saves.fortitude) && master(at(20, 'Ironclad Fortitude').saves.fortitude)).toBe(true); // ognuno dei due basta da solo
            expect(master(recalculateCharacter({ ...c, feats: c.feats.filter(f => !qaFeatIs(f, "Juggernaut's Fortitude") && !qaFeatIs(f, 'Ironclad Fortitude')) } as Character).saves.fortitude)).toBe(false);
            expect(master(c.perception)).toBe(true);
            expect(master(at(20, 'Eagle Eye').perception)).toBe(false);
            expect(c.weaponProficiencies.find(p => p.category === 'advanced')?.proficiency).toBe('trained');
            expect(at(20, 'Diverse Weapon Expert').weaponProficiencies.find(p => p.category === 'advanced')?.proficiency ?? 'untrained').toBe('untrained');
            expect((c.classDCs ?? []).some(d => /advanced/i.test(JSON.stringify(d)))).toBe(false); // nessuna CD di classe fittizia
        },
    },
    {
        file: 'Q52-mago-guerra-master-spotter-L14', no: 125, name: 'Mago Guerra QA L14', cls: 'Wizard', level: 14, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'], freeArchetype: true,
        note: 'PG-01 / LV-10: Mago L14 con War Mage Dedication + Bespell Strikes + Arcana of Iron e Ranger Dedication + Master Spotter (Ranger, livello 12; «Master Spotter» da solo e\' quello di Overwatch): Percezione maestro; Arcana of Iron: arma avanzata addestrata fino a L10 ed esperta da L11 (Weapon Expertise del Mago). Dedizioni NON regolari (War Mage e Ranger Dedication senza due talenti dell\'archetipo prima della successiva; l\'app non lo impone): scelta di prova',
        feats: [fa('Ranger Dedication', 2), fa('War Mage Dedication', 4), fa('Bespell Strikes', 6), fa('Arcana of Iron', 8), fa('Master Spotter (Ranger)', 12)],
        effective: ['War Mage Dedication', 'Bespell Strikes', 'Arcana of Iron', 'Master Spotter (Ranger)'],
        check: c => {
            const without = (name: string) => recalculateCharacter({ ...c, feats: c.feats.filter(f => !qaFeatIs(f, name)) } as Character);
            expect(['master', 'legendary']).toContain(c.perception);
            expect(['master', 'legendary']).not.toContain(without('Master Spotter (Ranger)').perception);
            // Arcana of Iron: «trained in advanced weapons»; «If you gain the Weapon Expertise class feature» (anche il Mago, all'11°: Player Core, Mago,
            // «Weapon Expertise 11th») martial e advanced salgono a esperto. Quindi a L14 «expert», sotto l'11° «trained», senza il talento «untrained».
            const advanced = (x: Character) => x.weaponProficiencies.find(p => p.category === 'advanced')?.proficiency;
            expect(advanced(c)).toBe('expert');
            expect(advanced(recalculateCharacter({ ...c, level: 10 } as Character))).toBe('trained');
            expect(without('Arcana of Iron').weaponProficiencies.find(p => p.category === 'advanced')?.proficiency ?? 'untrained').toBe('untrained');
        },
    },
    // ------------------------------------------------------------------ FA-04 / FA-05
    {
        file: 'QFA-25-guerriero-della-leggenda-concesso-L3', no: 126, name: 'Guerriero Leggenda FA spento L3', cls: 'Fighter', level: 3, freeArchetype: false,
        note: 'FA-04: privilegio Warrior of Legend con Diehard a mano solo nello slot archetipo e Archetipo Gratuito spento: la concessione class-feature:warrior-of-legend:diehard compare (il Diehard a mano e\' inattivo); accendendo la variante la concessione sparisce e resta quello a mano',
        feats: [fa('Diehard', 2)],
        patch: { fighterWarriorOfLegend: 'slashing' } as Partial<Character>,
        check: c => {
            const grants = (x: Character) => x.feats.filter(f => f.grantedBy === WARRIOR_OF_LEGEND_GRANT);
            expect(c.variantRules.freeArchetype).toBe(false);
            expect(grants(c)).toHaveLength(1);
            const on = recalculateCharacter({ ...c, variantRules: { ...c.variantRules, freeArchetype: true } } as Character);
            expect(grants(on)).toHaveLength(0);
            expect(on.feats.some(f => qaFeatIs(f, 'Diehard') && !f.grantedBy)).toBe(true);
        },
    },
    {
        file: 'QFA-26-guerriero-combat-flexibility-L9', no: 127, name: 'Guerriero Flessibilita FA spento L9', cls: 'Fighter', level: 9, freeArchetype: false,
        note: 'FA-05: Guerriero L9 con Combat Flexibility (privilegio) e Sudden Charge (talento di classe del Guerriero) solo nello slot archetipo, inattivo con Archetipo Gratuito spento: va offerto tra i talenti scegliibili',
        feats: [fa('Sudden Charge', 2)],
        inactive: ['Sudden Charge'],
        check: c => { expect(getEligibleFlexibilityFeats(c, 0).some(f => f.name === 'Sudden Charge')).toBe(true); },
    },
    // ------------------------------------------------------------------ 15-02: Animista con molti talenti salvati per _id
    {
        file: 'QID-08-animista-L10', no: 115, name: 'Animista _id QA L10', cls: 'Animist', level: 10, classKey: 'wis', boosts: ['wis', 'dex', 'con', 'str'],
        feats: [
            { feat: 'Apparition Sense', idForm: 'raw' }, { feat: 'Embodiment of the Balance', idForm: 'raw' }, { feat: "Apparition's Enhancement", idForm: 'raw' },
            { feat: 'Apparition Stabilization', idForm: 'raw' }, { feat: "Apparition's Reflection", idForm: 'raw' }, { feat: "Apparition's Quickening", idForm: 'raw' },
        ],
        note: 'ID / 15-02: molti talenti dell\'Animista salvati con l\'_id: il numero del tab «Talenti» e\' il numero reale posseduto',
        effective: ["Apparition's Enhancement", 'Apparition Stabilization', 'Apparition Sense', 'Embodiment of the Balance', "Apparition's Reflection", "Apparition's Quickening"],
        check: c => { expect(c.feats.filter(f => qaFeatIs(f, "Apparition's Enhancement"))).toHaveLength(1); },
    },
    // ------------------------------------------------------------------ N-03 / N-04 / N-06 / N-07 / N-08: fixture nuove del secondo giro (lotto K)
    {
        file: 'Q11b-stregone-innato-L20', no: 129, name: 'Stregone Innato QA L20', cls: 'Sorcerer', level: 20, classKey: 'cha', boosts: ['cha', 'dex', 'con', 'wis'], specialization: 'Aesir',
        ancestry: 'Elf', heritage: 'Seer Elf',
        note: 'N-03 / SS-03: Stregone L20 (Aesir) con incantesimo innato da lignaggio (Elfo Veggente: Individuazione del Magico), i plasmaggi Widen Spell e Quickened Casting (senza un plasmaggio la barra non compare) accanto al repertorio: lancio innato con la barra plasmaggi',
        feats: [{ feat: 'Widen Spell' }, { feat: 'Quickened Casting' }],
        effective: ['Widen Spell', 'Quickened Casting'],
        check: c => {
            expect(c.spellcasting?.spellcastingType).toBe('spontaneous'); expect(c.heritageId).toBeTruthy();
            expect((c.spellcasting?.innateSpells ?? []).some(s => s.sourceType !== 'item'), 'incantesimo innato da lignaggio').toBe(true);
            expect(getAvailableBarSpellshapes(c).length, 'la barra dei plasmaggi ha almeno una voce').toBeGreaterThan(0);
        },
    },
    {
        file: 'Q14b-strega-segreto-spirituale-L20', no: 135, name: 'Strega Segreto QA L20', cls: 'Witch', level: 20, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'], specialization: 'spinner-of-threads', freeArchetype: true,
        note: 'N-04 / SS-20 / D02: Strega L20 (patrono Tessitore di Fili: tradizione occulta) con Seneschal Witch Dedication (slug `seneschal-witch-dedication`) + Spiritual Secret (livello 6) e Vampiric Feast (occulto, di grado 3 nei dati, preparato intensificato a grado 4; «Vampiric Touch» non esiste) preparato (barra plasmaggi / pulsante «Segreto Spirituale»)',
        feats: [fa('Seneschal Witch Dedication', 2), fa('Spiritual Secret', 6)],
        spells: { prepared: { 4: ['Vampiric Feast'] } },
        effective: ['Seneschal Witch Dedication', 'Spiritual Secret'],
        check: c => { expect(c.spellcasting?.spellcastingType).toBe('prepared'); expect(c.spellcasting?.preparedSlots?.[4]?.length).toBeGreaterThan(0); expect(getAvailableBarSpellshapes(c).map(s => s.id), 'Spiritual Secret nella barra').toContain('spiritual-secret'); },
    },
    {
        file: 'Q30b-mago-archetipi-furto-L10', no: 136, name: 'Mago Furto QA L10', cls: 'Wizard', level: 10, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'], freeArchetype: true, skillIncreases: { 3: 'Thievery' },
        note: 'N-06 / 10-19: come Q30 (Spell Trickster + Agile Hand) ma con Furto ADDESTRATO nel piano (il − / + livello azzera quello aggiunto a mano), per il tiro di Furto con Mano Agile',
        feats: [fa('Spell Trickster Dedication'), fa('Agile Hand')],
        spells: { prepared: { 1: ['Animate Rope'], 3: ['Fireball'] } },
        patch: c => ({ ...withKnownCantrip(c, 'Telekinetic Hand'), ...wizardBook([['Animate Rope', 1], ['Fireball', 3]]) }),
        effective: ['Spell Trickster Dedication', 'Agile Hand'],
        check: c => {
            expect(c.skillIncreases[3]).toBe('Thievery');
            expectPreparedAndBook(c, ['Animate Rope', 'Fireball'], ['Telekinetic Hand']);
            expect(getSpellModificationsFor(c, 'telekinetic-hand').map(m => m.feat)).toContain('agile-hand');
        },
    },
    {
        file: 'Q19c-spadaccino-finalizzatori-L16', no: 137, name: 'Spadaccino Finalizzatori QA L16', cls: 'Swashbuckler', level: 16, classKey: 'dex', boosts: ['dex', 'cha', 'con', 'wis'],
        note: 'N-08 / 19-09…19-21: Spadaccino L16 con Twirling Throw, Retreating Finisher, Precise Finisher, Bleeding Finisher, Revitalizing Finisher (Confident Finisher ed Eternal Confidence NON sono talenti: arrivano col livello)',
        // Flying Blade e' il prerequisito di Twirling Throw (e permette il Finalizzatore col Colpo a distanza di un'arma da lancio)
        feats: [{ feat: 'Flying Blade' }, { feat: 'Retreating Finisher' }, { feat: 'Twirling Throw' }, { feat: 'Precise Finisher' }, { feat: 'Bleeding Finisher' }, { feat: 'Revitalizing Finisher' }],
        items: [{ name: 'Rapier', kind: 'weapon', hands: 1 }, { name: 'Dart', kind: 'weapon', quantity: 10 }],
        effective: ['Flying Blade', 'Retreating Finisher', 'Twirling Throw', 'Precise Finisher', 'Bleeding Finisher', 'Revitalizing Finisher'],
        check: c => {
            expect(c.level).toBe(16);
            // Con Precise Finisher la spunta «se manchi» e' quella del Finalizzatore PRECISO (danno pieno): il Sicuro (meta') e' nella variante Q19e
            const tick = failureTick(c);
            expect(tick?.sourceIt, 'Q19c: spunta «se manchi» del Preciso').toBe('Finalizzatore Preciso');
            expect(tick?.fullOnMiss).toBe(true);
        },
    },
    {
        // Come Q19c ma SENZA Precise Finisher: la spunta «se manchi» del Finalizzatore Sicuro (meta' del danno di Colpo Preciso) + Ritirata e Rivitalizzante (azioni a parte)
        file: 'Q19e-spadaccino-sicuro-L16', no: 216, name: 'Spadaccino Sicuro QA L16', cls: 'Swashbuckler', level: 16, classKey: 'dex', boosts: ['dex', 'cha', 'con', 'wis'],
        note: 'RK-18, RK-19, RK-20, RK-21, RK-23, 19-13, 19-20: come Q19c ma senza Precise Finisher, quindi il Finalizzatore SICURO (meta\' del danno di Colpo Preciso su un fallimento: a L16 ½ 5d6) con Flying Blade, Twirling Throw, Retreating, Bleeding e Revitalizing Finisher; rapiera impugnata e dardi',
        feats: [{ feat: 'Flying Blade' }, { feat: 'Retreating Finisher' }, { feat: 'Twirling Throw' }, { feat: 'Bleeding Finisher' }, { feat: 'Revitalizing Finisher' }],
        items: [{ name: 'Rapier', kind: 'weapon', hands: 1 }, { name: 'Dart', kind: 'weapon', quantity: 10 }],
        effective: ['Flying Blade', 'Retreating Finisher', 'Twirling Throw', 'Bleeding Finisher', 'Revitalizing Finisher'],
        check: c => {
            expect(c.level).toBe(16);
            const tick = failureTick(c);
            expect(tick?.sourceIt, 'Q19e: spunta «se manchi» del Sicuro').toBe('Finalizzatore Sicuro');
            expect(tick?.halfOnMiss).toBe(true);
            expect(tick?.fullOnMiss).toBeUndefined();
        },
    },
    {
        file: 'Q19d-investigatore-stratagemmi-L9', no: 138, name: 'Investigatore Stratagemmi QA L9', cls: 'Investigator', level: 9, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'],
        note: 'N-08 / 19-09…19-21: Investigatore L9 con Certain Stratagem e Shared Stratagem (talenti di livello 2)',
        feats: [{ feat: 'Certain Stratagem' }, { feat: 'Shared Stratagem' }],
        items: [{ name: 'Rapier', kind: 'weapon', hands: 1 }],
        effective: ['Certain Stratagem', 'Shared Stratagem'],
        check: c => { expect(c.level).toBe(9); },
    },
    // N-05: oggetti che concedono incantesimi (SS-11, SS-22, 13-10). Gli oggetti personalizzati (`kind: 'custom'`) sono creati come li crea l'app (createCustomEquippedItem)
    {
        file: 'Q10o-mago-oggetti-incantesimi-L10', no: 143, name: 'Mago Oggetti QA L10', cls: 'Wizard', level: 10, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'], freeArchetype: true,
        note: 'N-05 / SS-11, SS-22: Mago L10 con Elementalist Dedication + Burning Spell e tre oggetti che concedono incantesimi: Hunter\'s Brooch (ufficiale, Vitality Lash a volonta\'), «Bacchetta QA Palla di Fuoco» (Fireball grado 3, una volta al giorno) e «Amuleto QA Cura» (Heal grado 3)',
        // SS-11: Spell Trickster Dedication + Scattered Fire (L8, modifica di Fireball) negli slot di CLASSE, cosi' le righe di Fireball (preparata e da oggetto) hanno il selettore «Normale / Modifica».
        // Le due Dedizioni non rispettano la regola «due talenti prima della successiva» (l'app non la impone); Burning Spell e' di livello 6
        feats: [fa('Elementalist Dedication', 2), fa('Burning Spell', 6), { feat: 'Spell Trickster Dedication', level: 4 }, { feat: 'Scattered Fire', level: 8 }],
        spells: { prepared: { 3: ['Fireball'] } },
        patch: () => wizardBook([['Fireball', 3]]),
        items: [
            { name: "Hunter's Brooch", kind: 'gear', equip: true },
            { name: 'Bacchetta QA Palla di Fuoco', kind: 'custom', grants: [{ spell: 'Fireball', rank: 3, frequency: 'once-per-day', tradition: 'arcane' }] },
            { name: 'Amuleto QA Cura', kind: 'custom', grants: [{ spell: 'Heal', rank: 3, frequency: 'once-per-day', tradition: 'divine' }] },
        ],
        effective: ['Elementalist Dedication', 'Burning Spell', 'Spell Trickster Dedication', 'Scattered Fire'],
        check: c => {
            expectPreparedAndBook(c, ['Fireball']);
            // il selettore delle righe di Fireball: la funzione che lo alimenta (spellModifications.ts)
            expect(getSpellModificationsFor(c, 'fireball').map(m => m.feat)).toContain('scattered-fire');
            expect(c.equipment.filter(i => i.custom?.grantedSpells?.length)).toHaveLength(2);
            expect(c.spellcasting?.innateSpells?.some(s => s.source === 'Bacchetta QA Palla di Fuoco')).toBe(true);
            // oggetto ufficiale investito: il suo incantesimo (Vitality Lash) e' tra quelli concessi da oggetti
            expect(c.spellcasting?.itemGrantedSpells?.length, 'itemGrantedSpells da Hunter\'s Brooch').toBeGreaterThan(0);
        },
    },
    {
        file: 'Q13c-chierico-oggetti-harm-heal-L12', no: 144, name: 'Chierico Oggetti QA L12', cls: 'Cleric', level: 12, classKey: 'wis', specialization: 'doctrine_cloistered',
        note: 'N-05 / 13-10: Chierico L12 di Sarenrae (santificazione sacra) con Divine Castigation e due oggetti personalizzati che concedono Harm e Heal (righe «concessi da oggetti» della Castigazione Divina)',
        feats: [{ feat: 'Divine Castigation' }],
        patch: () => ({ deityId: getDeities().find(d => d.name === 'Sarenrae')?.id, sanctification: 'holy' as const }),
        effective: ['Divine Castigation'],
        items: [
            { name: 'Amuleto QA Harm', kind: 'custom', grants: [{ spell: 'Harm', rank: 3, frequency: 'once-per-day', tradition: 'divine' }] },
            { name: 'Amuleto QA Heal', kind: 'custom', grants: [{ spell: 'Heal', rank: 3, frequency: 'once-per-day', tradition: 'divine' }] },
        ],
        check: c => {
            expect(c.spellcasting?.innateSpells?.filter(s => s.sourceType === 'item')).toHaveLength(2);
            // il selettore di Divine Castigation per Harm e Heal (serve il talento E una santificazione sacra/empia)
            expect(getSpellModificationsFor(c, 'harm').map(m => m.feat)).toContain('divine-castigation'); // la chiave e' lo slug dell'incantesimo
            expect(getSpellModificationsFor(c, 'heal').map(m => m.feat)).toContain('divine-castigation');
        },
    },
    // N-07 (oggetti): CC-09, CC-10, CC-13
    {
        file: 'Q10q-lavasoul-bleeding-canines-L5', no: 145, name: 'Lavasoul Canines QA L5', cls: 'Fighter', level: 5, ancestry: 'Human', patch: () => ({ heritageId: 'Svk2CHwvurK1QQhD' }), // Naari e' un retaggio versatile (non e' nell'elenco di Umano): `_id` dai dati
        note: 'N-07 / CC-09: Guerriero L5 con lignaggio Naari (Lavasoul ha il tratto naari), il talento Lavasoul e l\'impianto Bleeding Canines: i loro danni propri nella finestra dadi',
        feats: [{ feat: 'Lavasoul', slot: 'ancestry', level: 1 }],
        items: [{ name: 'Bleeding Canines', kind: 'gear', equip: true }],
        effective: ['Lavasoul'],
        check: c => {
            expect(c.equipment.some(i => i.name === 'Bleeding Canines')).toBe(true);
            expect(strikeNames(c).some(n => /magma/i.test(n)), `Colpo Lavasoul (Magmaspike) tra ${strikeNames(c).join(', ')}`).toBe(true);
            expect(strikeNames(c).some(n => /jaws/i.test(n)), `Colpo Bleeding Canines (Jaws) tra ${strikeNames(c).join(', ')}`).toBe(true);
        },
    },
    {
        file: 'Q10r-mago-unholy-plate-lions-shield-L10', no: 146, name: 'Mago Colpi Oggetti QA L10', cls: 'Wizard', level: 10, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'],
        note: 'N-07 / CC-10: Mago L10 con Unholy Plate e Lion\'s Shield equipaggiati: i Colpi (corna / testa del leone) usano la competenza marziale (Mago senza addestramento)',
        items: [{ name: 'Unholy Plate', kind: 'armor', equip: true }, { name: "Lion's Shield", kind: 'shield', equip: true }],
        check: c => {
            expect(c.equippedArmor).toBeTruthy(); expect(c.equippedShield).toBeTruthy();
            expect(c.equipment.find(i => i.name === 'Unholy Plate')?.invested, 'Unholy Plate investita (senza, le sue regole sono scartate)').toBe(true);
            expect(strikeNames(c).some(n => /horn/i.test(n)), `Colpo Corna tra ${strikeNames(c).join(', ')}`).toBe(true);
            expect(strikeNames(c).some(n => /lion/i.test(n)), `Colpo del Lion's Shield tra ${strikeNames(c).join(', ')}`).toBe(true);
        },
    },
    {
        file: 'Q10s-mago-blink-charge-L20', no: 147, name: 'Mago Blink Charge QA L20', cls: 'Wizard', level: 20, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'],
        note: 'N-07 / CC-13: Mago L20 con Blink Charge (Carica di Balzo, grado 5) nel libro e preparato a grado 5',
        spells: { prepared: { 5: ['Blink Charge'] } },
        patch: () => ({ wizardSpellbook: { spells: [{ spellId: qaSpellId('Blink Charge'), rank: 5, source: 'learned' as const }] } }),
        check: c => { expect(c.spellcasting?.preparedSlots?.[5]?.length).toBeGreaterThan(0); },
    },
    // N-07: colpi concessi dalle stirpi (CC-01, CC-02, CC-13)
    {
        file: 'Q10k-kitsune-foxfire-L5', no: 139, name: 'Kitsune Foxfire QA L5', cls: 'Fighter', level: 5, ancestry: 'Kitsune',
        note: 'N-07 / CC-01: Kitsune con Foxfire (Fuoco Fatuo): Colpo concesso (tipo di danno scelto: fuoco; senza scelta il Colpo non c\'è)',
        feats: [{ feat: 'Foxfire', slot: 'ancestry', level: 1, choices: ['fire'] }], effective: ['Foxfire'],
        check: c => { expect(c.feats.map(f => f.featId)).toContain('foxfire'); expect(strikeNames(c).some(n => /fox/i.test(n)), `Colpo Foxfire tra ${strikeNames(c).join(', ')}`).toBe(true); },
    },
    {
        file: 'Q10l-leshy-seedpod-L5', no: 140, name: 'Leshy Seedpod QA L5', cls: 'Fighter', level: 5, ancestry: 'Leshy',
        note: 'N-07 / CC-01: Leshy con Seedpod (Baccello di Semi): Colpo concesso',
        feats: [{ feat: 'Seedpod', slot: 'ancestry', level: 1 }], effective: ['Seedpod'],
        check: c => { expect(c.feats.map(f => f.featId)).toContain('seedpod'); expect(strikeNames(c).some(n => /seed/i.test(n)), `Colpo Seedpod tra ${strikeNames(c).join(', ')}`).toBe(true); },
    },
    {
        file: 'Q10m-automa-energy-beam-L5', no: 141, name: 'Automa Energy Beam QA L5', cls: 'Fighter', level: 5, ancestry: 'Automaton',
        note: 'N-07 / CC-09: Automa con Energy Beam: Colpo concesso',
        feats: [{ feat: 'Energy Beam', slot: 'ancestry', level: 1 }], effective: ['Energy Beam'],
        check: c => { expect(c.feats.map(f => f.featId)).toContain('energy-beam'); expect(strikeNames(c).some(n => /beam/i.test(n)), `Colpo Energy Beam tra ${strikeNames(c).join(', ')}`).toBe(true); },
    },
    {
        file: 'Q10n-folletto-firefly-scintilla-L5', no: 142, name: 'Folletto Firefly QA L5', cls: 'Fighter', level: 5, ancestry: 'Sprite', heritage: 'Firefly Sprite',
        note: 'N-07 / CC-02: Folletto lignaggio Firefly con Sprite\'s Spark (D04: danno «senza tipo» e nome dei Colpi)',
        feats: [{ feat: "Sprite's Spark", slot: 'ancestry', level: 1 }], effective: ["Sprite's Spark"],
        check: c => { expect(c.heritageId).toBeTruthy(); expect(strikeNames(c).some(n => /spark/i.test(n)), `Colpo Sprite's Spark tra ${strikeNames(c).join(', ')}`).toBe(true); },
    },
    // QA n264: la fixture `H-necromante-L5` era di livello 16 e senza talenti, a dispetto del nome. Necromante di 5° completo (metodo letale Burattinaio
    // e fascinazione Ossa, entrambi in `classSpecializationId` come li salva la UI), usata da lingua.mjs, layout-schermate.mjs e dalle ricette del QA
    {
        file: 'H-necromante-L5', no: 961, name: 'Necro QA', cls: 'Necromancer', level: 5, heritage: 'Wintertouched Human', classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'],
        note: 'Necromante di 5° completo: titolo ed etichette del modale di classe, Incantesimo Vampirico (PF temporanei), schiavi e incantesimi sepolcrali',
        feats: [
            { feat: 'Cooperative Nature', slot: 'ancestry', level: 1 }, { feat: 'Sense Allies', slot: 'ancestry', level: 5 },
            { feat: 'Widespread Fascination', level: 1 }, { feat: 'Bone Speaker', level: 2 }, { feat: 'Vampiric Spell', level: 4 },
            { feat: 'Toughness', slot: 'general', level: 3 },
            { feat: 'Intimidating Glare', slot: 'skill', level: 2 }, { feat: 'Quick Identification', slot: 'skill', level: 4 },
        ],
        items: [{ name: 'Staff', kind: 'weapon', hands: 1 }, { name: 'Leather Armor', kind: 'armor', equip: true }],
        spells: {
            known: ['Daze', 'Shield', 'Telekinetic Hand', 'Guidance', 'Detect Magic'],
            prepared: { 1: ['Fear', 'Grim Tendrils'], 2: ['Dispel Magic', 'Resist Energy'], 3: ['Haste'] },
        },
        skillIncreases: { 3: 'Occultism', 5: 'Arcana' },
        patch: () => ({
            classSpecializationId: ['vt0idZAV9EDD1UN1', '4Y2Bt7bvuOeptAqS'],
            // 2 + Int (+4 al 1°): sei abilità oltre a Occultismo
            manualSkillTraining: ['Arcana', 'Society', 'Medicine', 'Intimidation', 'Stealth', 'Nature'],
        }),
        effective: ['Cooperative Nature', 'Sense Allies', 'Widespread Fascination', 'Bone Speaker', 'Vampiric Spell', 'Toughness', 'Intimidating Glare', 'Quick Identification'],
        check: c => {
            expect(c.level).toBe(5);
            expect(Object.entries(c.spellcasting?.spellSlots ?? {}).map(([rank, slot]) => [rank, (slot as { max: number }).max])).toEqual([['1', 2], ['2', 2], ['3', 1]]);
            expect(c.spellcasting?.focusPool?.max, 'Bomba Necrotica + Lancia d\'Osso').toBe(2);
            // Int +4 al 5°, competenza 5 + 2: CD di classe 10 + 4 + 7
            expect(Math.floor((c.abilityScores.int - 10) / 2)).toBe(4);
        },
    },
    // 08-09: Widespread Fascination e' un talento di classe del Necromante: nello slot d'archetipo vale solo con Archetipo Gratuito acceso
    {
        file: 'Q08b-necromante-widespread-fascination-L4', no: 148, name: 'Necromante Fascinazione QA L4', cls: 'Necromancer', level: 4, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'], freeArchetype: true,
        note: '08-09: Necromante L4 con Widespread Fascination nello slot d\'archetipo e Archetipo Gratuito ACCESO (spento il talento non conta: provare con − / + variante)',
        feats: [fa('Widespread Fascination', 2)],
        effective: ['Widespread Fascination'],
        check: c => { expect(c.variantRules.freeArchetype).toBe(true); expect(c.feats.find(f => qaFeatIs(f, 'Widespread Fascination'))?.slotType).toBe('archetype'); },
    },
    {
        // QA con login m6c: senza la santificazione (divinita' che la ammette + scelta «sacra») l'Aura di Fede non compare tra le offerte: la fixture G-campione-aura non la ha
        file: 'Q07b-campione-aura-di-fede-L14', no: 224, name: 'Campione Aura di Fede QA L14', cls: 'Champion', level: 14, classKey: 'str', boosts: ['str', 'dex', 'con', 'cha'], specialization: 'Justice',
        note: 'QA login m6c, riga 6: Campione L14 di Sarenrae con santificazione sacra e Aura di Fede (talento di livello 12): «Le mie offerte» elenca «Aura di Fede (tratto: sacro)»; chi la accetta ottiene il tratto sacro sui Colpi',
        feats: [{ feat: 'Aura of Faith' }],
        patch: () => ({ deityId: getDeities().find(d => d.name === 'Sarenrae')?.id, sanctification: 'holy' as const }),
        effective: ['Aura of Faith'],
        check: c => {
            expect(c.sanctification).toBe('holy');
            expect(getAllyOffers(c).some(o => o.key === 'aura:champion:aura-of-faith' && o.choices?.trait === 'holy'), 'offerta Aura di Fede con tratto sacro').toBe(true);
        },
    },
    {
        // QA con login m6c, riga 4: Perfect Finisher e' un talento di livello 14 (Q19c arriva a 16 ma non lo ha); l'opzione «Finalizzatore Perfetto» compare con Panache attivo
        file: 'Q19f-spadaccino-finalizzatore-perfetto-L16', no: 225, name: 'Spadaccino Perfetto QA L16', cls: 'Swashbuckler', level: 16, classKey: 'dex', boosts: ['dex', 'cha', 'con', 'wis'],
        note: 'QA login m6c, riga 4: come Q19c ma con Perfect Finisher: la Spada da Lato ha l\'opzione «Finalizzatore Perfetto» (attacco tirato due volte, vale il migliore)',
        feats: [{ feat: 'Perfect Finisher' }],
        items: [{ name: 'Rapier', kind: 'weapon', hands: 1 }],
        effective: ['Perfect Finisher'],
        check: c => {
            expect(c.level).toBe(16);
            expect(hasPerfectFinisher(c)).toBe(true);
            // con Panache acceso la Spada da Lato ha l'opzione «Finalizzatore Perfetto» (tira due volte, vale il migliore)
            const rapier = getWeapons().find(w => w.name === 'Rapier')!;
            const perfect = getSwashbucklerStrikeModifiers(setSituationToggle(c, 'self:effect:panache', true), rapier).find(m => m.id === 'swashbuckler:perfect-finisher');
            expect(perfect?.sourceIt, 'opzione Finalizzatore Perfetto').toBe('Finalizzatore Perfetto');
            expect(perfect?.rollTwice).toBe('higher');
        },
    },
    {
        // QA ondata 3, DIF-2 (fix-qa-ondata3): «Sputare la Magia Ambientale» non aveva tasto di tiro perche' i dadi dipendono dal livello; ora sono quelli del livello della scheda
        file: 'Q20b-surki-ostilli-L6', no: 226, name: 'Surki Ostilli QA L6', cls: 'Fighter', level: 6, ancestry: 'Surki', freeArchetype: true,
        note: 'QA ondata 3, DIF-2: Guerriero Surki L6 con Ostilli Host Dedication (L2) e Versatile Mutation (L4): Azioni → «Sputare la Magia Ambientale» ha sotto la riga la carta con 2d6 perforanti (1d6 al 4°, +1d6 al 6° e ogni 4 livelli), TS Riflessi base, CD e tre tiri; la scelta del tipo sta in «Scelte giornaliere» (Contundente, Perforante, Tagliente)',
        feats: [fa('Ostilli Host Dedication', 2), fa('Versatile Mutation', 4)],
        effective: ['Ostilli Host Dedication', 'Versatile Mutation'],
        check: c => {
            const spit = getCharacterActions(c, 'it').find(a => a.name === 'Spit Ambient Magic');
            expect(spit?.rawDescription, 'dardo dell\'Ostilli a livello 6').toContain('@Damage[2d6[piercing]]');
            expect(getSpitAmbientMagic(c), 'carta del dardo').toMatchObject({ damage: { dice: '2d6', type: 'piercing' }, dc: 22 });
            expect(getCharacterActions(c, 'it').some(a => a.name === 'Repel Ambient Magic')).toBe(true);
        },
    },
];
