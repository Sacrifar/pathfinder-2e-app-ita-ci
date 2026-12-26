/**
 * Lotto 1 di sf2-spellshape: la barra «Plasmaggio» generica (i 41 plasmaggi dell'audit toggle che nessuna barra di classe copriva, più Ostentatious Arrival: 42).
 * Un plasmaggio si ARMA prima del Lancia, uno alla volta per personaggio anche tra barre (Mago, Druido, generica), e si CONSUMA al Lancia
 * restando come chip (con ✕) fino a quando lo si chiude o il lancio successivo lo toglie (senza plasmaggio armato) o lo sostituisce (con un altro).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter, type Character } from '../types/character';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import {
    armWizardSpellshape, applyWizardSpellshapeOnCast, getAvailableWizardSpellshapes, WIZARD_SPELLSHAPE_FEAT_IDS,
    buildArrivalReminder, getArrivalDiceSpec, EXPLOSIVE_ARRIVAL_DAMAGE_TYPES,
} from './wizardSpellshape';
import { it as itDict } from '../i18n/it';
import { createCustomEquippedItem, emptyCustomItemForm, getCustomItemInnateSpells } from './customItems';
import { DRUID_SPELLSHAPES, armDruidSpellshape, getAvailableDruidSpellshapes } from './druidGaps';
import {
    SPELLSHAPE_BAR_SLUGS, applySpellshapesOnCast, armBarSpellshape, clearCastSpellshape, consumeArmedSpellshape,
    getArmedBarSpellshape, getAvailableBarSpellshapes, getCastSpellshape, consumeArmedOnManifest, getArrivalDamageType, setArrivalDamageType,
    ARRIVAL_DAMAGE_TYPES, resetSpellshapeUsesOnRest, clearArrivalOnUnmanifest,
} from './spellshapeBar';
import { listFeatDailyPicks } from './featDailyPicks';

const featEntry = (slug: string, level?: number) => {
    const f = getFeats().find(x => x.id === slug)!;
    return { featId: f.rawId || f.id, level: level ?? (Number(f.level) || 1), source: 'class' as const, slotType: 'class' as const };
};
const slugEntry = (slug: string, level = 1) => ({ featId: slug, level, source: 'class' as const, slotType: 'class' as const });
const build = (cls: string, level: number, over: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, ...over } as Character);
const sorcerer = (slugs: string[], level = 12): Character => build('Sorcerer', level, { feats: slugs.map(s => featEntry(s, 2)) });
const ids = (c: Character) => getAvailableBarSpellshapes(c).map(s => s.id);

describe('i dati: i 46 plasmaggi della barra', () => {
    it('sono 46 (41 + Ostentatious Arrival + i 4 del lotto H3: Consecrate Spell, Knowledge of Shapes, Melodious Spell, Mystery Conduit), tutti talenti reali con la RollOption «spellshape» a placement spellcasting', () => {
        expect(SPELLSHAPE_BAR_SLUGS).toHaveLength(46);
        expect(new Set(SPELLSHAPE_BAR_SLUGS).size).toBe(46);
        for (const slug of SPELLSHAPE_BAR_SLUGS) {
            const f = getFeats().find(x => x.id === slug);
            expect(f, `${slug}: talento nei dati`).toBeTruthy();
            const option = (f!.rules ?? []).find((r: { key?: string; option?: string }) => r?.key === 'RollOption' && r.option === 'spellshape');
            expect(option?.placement, `${slug}: placement`).toBe('spellcasting');
        }
    });
    it('nessuna sovrapposizione con le barre del Mago e del Druido (e Widen Spell, condiviso da entrambi, sta solo nella generica)', () => {
        const wizard = new Set(Object.values(WIZARD_SPELLSHAPE_FEAT_IDS).flat());
        const druid = new Set(DRUID_SPELLSHAPES.flatMap(s => s.featIds));
        for (const slug of SPELLSHAPE_BAR_SLUGS) {
            const f = getFeats().find(x => x.id === slug)!;
            for (const id of [slug, f.rawId ?? slug]) { expect(wizard.has(id), `${slug} nel Mago`).toBe(false); expect(druid.has(id), `${slug} nel Druido`).toBe(false); }
        }
        const widen = featEntry('widen-spell', 1);
        const wiz = build('Wizard', 5, { feats: [widen] });
        const dru = build('Druid', 5, { feats: [widen] });
        expect(ids(wiz)).toEqual(['widen-spell']);
        expect(ids(dru)).toEqual(['widen-spell']);
        expect(getAvailableWizardSpellshapes(wiz)).toEqual([]);
        expect(getAvailableDruidSpellshapes(dru)).toEqual([]);
    });
    it('nessuna sovrapposizione con le altre classi: TUTTE le righe «|spellshape» «gestito altrove» dell\'audit che non puntano a spellshapeBar.ts (Chierico, Bardo, Oracolo, Stregone, Strega, Psichico, Mago, Druido, Negromante...) non sono tra le 42', () => {
        const text = readFileSync('src/utils/situationalToggleCoverage.audit.test.ts', 'utf8');
        const rows = text.split('\n')
            .filter(l => /\|spellshape'/.test(l) && /gestito altrove/.test(l) && !/spellshapeBar\.ts/.test(l))
            .map(l => /'([^'|]*(?:\\'[^'|]*)*)\|spellshape'/.exec(l)?.[1].replace(/\\'/g, "'") ?? '');
        expect(rows.length, 'ci sono righe di altre classi nell\'audit').toBeGreaterThan(30);
        expect(rows).not.toContain(''); // ogni riga letta ha il suo slug
        for (const slug of rows) expect(SPELLSHAPE_BAR_SLUGS, `${slug} è di un'altra classe`).not.toContain(slug);
    });
    it('le 41 righe dell\'audit toggle dicono dove sono gestite (src/utils/spellshapeBar.ts)', () => {
        const text = readFileSync('src/utils/situationalToggleCoverage.audit.test.ts', 'utf8');
        // Ostentatious Arrival (Evocatore, D03 di sf2-qa1-h) ha la sua riga dall'unione del select del tipo di danno: prima la copriva la scelta «giornaliera» di featDailyPicks
        // Consecrate Spell (lotto H3): la sua scelta spirituale / vitale è una scelta del talento che il pannello offre già (featDailyPicks): non è tra i mancanti, non ha riga
        for (const slug of SPELLSHAPE_BAR_SLUGS.filter(s => s !== 'consecrate-spell')) {
            const line = text.split('\n').find(l => l.includes(`'${slug.replace(/'/g, "\\'")}|spellshape'`));
            expect(line, `${slug}: riga dell'audit`).toBeTruthy();
            expect(line, `${slug}: gestito dalla barra`).toMatch(/gestito altrove \(src\/utils\/spellshapeBar\.ts/);
        }
    });
});

describe('Ostentatious Arrival e Spiritual Secret nella barra (D02, D03 di sf2-qa1-h)', () => {
    it('Ostentatious Arrival (Evocatore) ha il suo pulsante: prima non aveva nessuna interfaccia', () => {
        const summoner = build('Summoner', 6, { feats: [featEntry('ostentatious-arrival', 6)] });
        expect(ids(summoner)).toEqual(['ostentatious-arrival']);
        expect(getArmedBarSpellshape(armBarSpellshape(summoner, 'ostentatious-arrival'))?.id).toBe('ostentatious-arrival');
    });
    describe('consumo di Ostentatious Arrival: solo Manifestare l\'Eidolon (3 azioni) o un incantesimo summon / incarnate a 3 azioni', () => {
        const armed = (level = 6) => armBarSpellshape(build('Summoner', level, { feats: [featEntry('ostentatious-arrival', 6)] }), 'ostentatious-arrival');
        it('un altro incantesimo noto (Electric Arc, Fireball) è «la prossima azione»: il beneficio è perso, disarmato senza chip e senza il tipo scelto', () => {
            for (const name of ['Electric Arc', 'Fireball']) {
                const after = applySpellshapesOnCast(setArrivalDamageType(armed(), 'acid'), { name }, 1);
                expect(after.armedSpellshape, name).toBeUndefined();
                expect(after.armedSpellshapeDamage, name).toBeUndefined();
                expect(after.castSpellshape, name).toBeUndefined();
                expect(after.castSpellshapeSpell, name).toBeUndefined();
            }
        });
        it('un summon a 3 azioni lo consuma e lascia il chip legato all\'incantesimo', () => {
            const after = applySpellshapesOnCast(armed(), { name: 'Summon Animal' }, 1);
            expect(after.armedSpellshape).toBeUndefined();
            expect(after.castSpellshape).toBe('ostentatious-arrival');
            expect(after.castSpellshapeSpell).toBe('summon-animal@class');
        });
        it('un Lancia senza incantesimo noto (oggetto, slot ristretto) non lo consuma', () => {
            expect(consumeArmedSpellshape(armed()).armedSpellshape).toBe('ostentatious-arrival');
        });
        it('Manifestare l\'Eidolon lo consuma col chip (senza incantesimo), anche dal 19° (Instant Manifestation è facoltativa: mai lasciarlo armato)', () => {
            for (const level of [6, 19]) {
                const after = consumeArmedOnManifest(armed(level));
                expect(after.armedSpellshape, `L${level}`).toBeUndefined();
                expect(after.castSpellshape, `L${level}`).toBe('ostentatious-arrival');
                expect(after.castSpellshapeSpell, `L${level}`).toBeUndefined();
            }
        });
        it('armare un altro plasmaggio della barra generica toglie il tipo scelto', () => {
            const water = setArrivalDamageType(armed(), 'bludgeoning');
            expect(armBarSpellshape({ ...water, feats: [...water.feats, featEntry('widen-spell', 2)] }, 'widen-spell').armedSpellshapeDamage).toBeUndefined();
        });
        it('senza Ostentatious Arrival armato Manifestare non cambia nulla (stesso oggetto); con un altro plasmaggio armato neppure', () => {
            const plain = build('Summoner', 6, { feats: [featEntry('ostentatious-arrival', 6), featEntry('widen-spell', 2)] });
            expect(consumeArmedOnManifest(plain)).toBe(plain);
            const widen = armBarSpellshape(plain, 'widen-spell');
            expect(consumeArmedOnManifest(widen)).toBe(widen);
        });
    });
    describe('tipo di danno dell\'esplosione: scelta del momento, mentre è armato', () => {
        const armed = () => armBarSpellshape(build('Summoner', 6, { feats: [featEntry('ostentatious-arrival', 6)] }), 'ostentatious-arrival');
        it('senza scelta vale fuoco; si sceglie solo tra i tipi della descrizione; si perde al consumo e al disarmo', () => {
            expect(getArrivalDamageType(armed())).toBe('fire');
            const water = setArrivalDamageType(armed(), 'bludgeoning');
            expect(getArrivalDamageType(water)).toBe('bludgeoning');
            const base = armed();
            expect(setArrivalDamageType(base, 'force'), 'force non è tra i tipi della descrizione').toBe(base);
            expect(consumeArmedOnManifest(water).armedSpellshapeDamage).toBeUndefined();
            expect(applySpellshapesOnCast(water, { name: 'Summon Animal' }, 1).armedSpellshapeDamage).toBeUndefined();
            expect(armBarSpellshape(water, undefined).armedSpellshapeDamage).toBeUndefined();
            expect(setArrivalDamageType(build('Summoner', 6), 'acid').armedSpellshapeDamage, 'non armato: nessun effetto').toBeUndefined();
        });
        it('non è più una scelta giornaliera: nessuna voce tra le scelte dei talenti', () => {
            const c = build('Summoner', 6, { feats: [featEntry('ostentatious-arrival', 6)] });
            expect(listFeatDailyPicks(c).filter(p => p.featName === 'Ostentatious Arrival')).toEqual([]);
        });
    });
    it('Spiritual Secret in uno slot archetipo: a FA spento è inattivo (nessuna barra), a FA acceso o in slot di classe compare', () => {
        const entry = { ...featEntry('spiritual-secret', 6), slotType: 'archetype' as const };
        const ded = featEntry('seneschal-witch-dedication', 2);
        expect(ids(build('Witch', 10, { feats: [entry, ded] }))).toEqual([]);
        expect(ids(build('Witch', 10, { feats: [entry, ded], variantRules: { freeArchetype: true } } as Partial<Character>))).toEqual(['spiritual-secret']);
        expect(ids(build('Witch', 10, { feats: [featEntry('spiritual-secret', 6), ded] }))).toEqual(['spiritual-secret']);
    });
});

describe('quali plasmaggi compaiono (invariante del builder)', () => {
    it('solo i talenti che il personaggio ha: nessun talento, nessuna barra', () => {
        expect(ids(sorcerer([]))).toEqual([]);
        expect(ids(sorcerer(['quickened-casting']))).toEqual(['quickened-casting']);
    });
    it('un talento preso sopra il livello del personaggio non compare, resta nell\'elenco dei talenti e torna salendo', () => {
        const entry = featEntry('quickened-casting', 10);
        const low = build('Sorcerer', 6, { feats: [entry] });
        expect(ids(low)).toEqual([]);
        expect(low.feats).toHaveLength(1);
        expect(ids({ ...low, level: 10 })).toEqual(['quickened-casting']);
    });
    it('il talento si riconosce sia per _id Foundry sia per slug', () => {
        const f = getFeats().find(x => x.id === 'quickened-casting')!;
        expect(f.rawId).toBeTruthy();
        expect(ids(build('Sorcerer', 12, { feats: [{ featId: f.rawId!, level: 10, source: 'class' }] }))).toEqual(['quickened-casting']);
        expect(ids(build('Sorcerer', 12, { feats: [slugEntry('quickened-casting', 10)] }))).toEqual(['quickened-casting']);
    });
    it('nome e descrizione nelle due lingue vengono dal talento (italiano completo, non una riga di rimando)', () => {
        const [s] = getAvailableBarSpellshapes(sorcerer(['quickened-casting']));
        expect(s.nameIt).toBe('Lancio Accelerato');
        expect(s.name).toBe('Quickened Casting');
        expect(s.descriptionIt.length).toBeGreaterThan(300);
        expect(s.description.length).toBeGreaterThan(300);
    });
    it('Free Archetype spento: un talento d\'archetipo preso a mano nello slot d\'archetipo non compare; con Free Archetype acceso sì', () => {
        const burning = { ...featEntry('burning-spell', 6), slotType: 'archetype' as const, source: 'class' as const };
        const ded = featEntry('elementalist-dedication', 2);
        const off = build('Sorcerer', 8, { feats: [burning, ded], variantRules: { freeArchetype: false } as Character['variantRules'] });
        expect(ids(off)).toEqual([]);
        expect(off.feats).toEqual([burning, ded]);
        expect(ids({ ...off, variantRules: { freeArchetype: true } as Character['variantRules'] })).toEqual(['burning-spell']);
    });
    it('Mago con Experimental Spellshaping: il plasmaggio del giorno conta se è tra i 42 e nel limite di livello', () => {
        const widen = getFeats().find(x => x.id === 'widen-spell')!;
        const wiz = build('Wizard', 8, { wizardArcaneThesis: 'experimental-spellshaping', wizardDailySpellshape: { selectedFeatId: widen.rawId || widen.id } });
        expect(ids(wiz)).toEqual(['widen-spell']);
        expect(ids({ ...wiz, wizardArcaneThesis: undefined })).toEqual([]);
    });
});

describe('arma e disarma', () => {
    const c = () => sorcerer(['quickened-casting', 'widen-spell']);
    it('armare un plasmaggio disponibile lo arma; lo stesso di nuovo lo disarma', () => {
        const armed = armBarSpellshape(c(), 'quickened-casting');
        expect(armed.armedSpellshape).toBe('quickened-casting');
        expect(getArmedBarSpellshape(armed)?.id).toBe('quickened-casting');
        const off = armBarSpellshape(armed, 'quickened-casting');
        expect(off.armedSpellshape).toBeUndefined();
        expect(armBarSpellshape(armed, undefined).armedSpellshape).toBeUndefined();
    });
    it('uno alla volta: armarne un altro sostituisce il primo', () => {
        const next = armBarSpellshape(armBarSpellshape(c(), 'quickened-casting'), 'widen-spell');
        expect(next.armedSpellshape).toBe('widen-spell');
    });
    it('un plasmaggio non posseduto non si arma (stesso oggetto)', () => {
        const base = c();
        expect(armBarSpellshape(base, 'burning-spell')).toBe(base);
    });
    it('un plasmaggio armato di cui il personaggio non ha più il talento è nascosto', () => {
        const armed = armBarSpellshape(c(), 'quickened-casting');
        const without = { ...armed, feats: [] };
        expect(getArmedBarSpellshape(without)).toBeUndefined();
        expect(ids(without)).toEqual([]);
    });
});

describe('uno alla volta tra le barre (Mago, Druido, generica)', () => {
    it('armare nella generica disarma il Mago', () => {
        const wiz = build('Wizard', 8, { feats: [featEntry('widen-spell', 1), featEntry('elemental-defense', 2)] });
        const armedWizard = armWizardSpellshape(wiz, 'elemental-defense');
        expect(armedWizard.wizardArmedSpellshape).toBe('elemental-defense');
        const generic = armBarSpellshape(armedWizard, 'widen-spell');
        expect(generic.armedSpellshape).toBe('widen-spell');
        expect(generic.wizardArmedSpellshape).toBeUndefined();
    });
    it('armare nella generica disarma il Druido e toglie i bonus opzionali di Current Spell', () => {
        const dru = build('Druid', 8, { feats: [featEntry('widen-spell', 1), featEntry('current-spell', 4)] });
        const armedDruid = armDruidSpellshape(dru, 'current-spell');
        expect(armedDruid.druidArmedSpellshape).toBe('current-spell');
        expect((armedDruid.buffs ?? []).some(b => b.source === 'druid:spellshape')).toBe(true);
        const generic = armBarSpellshape(armedDruid, 'widen-spell');
        expect(generic.armedSpellshape).toBe('widen-spell');
        expect(generic.druidArmedSpellshape).toBeUndefined();
        expect((generic.buffs ?? []).some(b => b.source === 'druid:spellshape')).toBe(false);
    });
    it('armare nel Mago o nel Druido disarma la generica', () => {
        const wiz = build('Wizard', 8, { feats: [featEntry('widen-spell', 1), featEntry('elemental-defense', 2)] });
        const generic = armBarSpellshape(wiz, 'widen-spell');
        expect(armWizardSpellshape(generic, 'elemental-defense').armedSpellshape).toBeUndefined();
        expect(armWizardSpellshape(generic, 'elemental-defense').wizardArmedSpellshape).toBe('elemental-defense');
        const dru = build('Druid', 8, { feats: [featEntry('widen-spell', 1), featEntry('current-spell', 4)] });
        const genericDruid = armBarSpellshape(dru, 'widen-spell');
        const armedDruid = armDruidSpellshape(genericDruid, 'current-spell');
        expect(armedDruid.armedSpellshape).toBeUndefined();
        expect(armedDruid.druidArmedSpellshape).toBe('current-spell');
    });
    it('disarmare il Mago (kind undefined) non tocca la generica', () => {
        const wiz = build('Wizard', 8, { feats: [featEntry('widen-spell', 1)] });
        const generic = armBarSpellshape(wiz, 'widen-spell');
        expect(armWizardSpellshape(generic, undefined).armedSpellshape).toBe('widen-spell');
    });
});

describe('consumo al Lancia e chip', () => {
    const armed = () => armBarSpellshape(sorcerer(['quickened-casting', 'widen-spell']), 'quickened-casting');
    it('senza nulla di armato restituisce lo stesso oggetto (il trucchetto aggiorna solo se cambia qualcosa)', () => {
        const base = sorcerer(['quickened-casting']);
        expect(consumeArmedSpellshape(base)).toBe(base);
    });
    it('armato: si consuma e resta come chip', () => {
        const after = consumeArmedSpellshape(armed());
        expect(after.armedSpellshape).toBeUndefined();
        expect(after.castSpellshape).toBe('quickened-casting');
        expect(getCastSpellshape(after)?.id).toBe('quickened-casting');
    });
    it('il chip è «l\'ultimo lancio»: un lancio senza plasmaggio armato lo toglie, uno che ne consuma un altro lo sostituisce, il ✕ lo chiude', () => {
        const after = consumeArmedSpellshape(armed());
        expect(after.castSpellshape).toBe('quickened-casting');
        const noShape = consumeArmedSpellshape(after); // un lancio senza plasmaggio armato: il chip diventerebbe falso
        expect(noShape.castSpellshape).toBeUndefined();
        expect(noShape.armedSpellshape).toBeUndefined();
        const second = consumeArmedSpellshape(armBarSpellshape(after, 'widen-spell'));
        expect(second.castSpellshape).toBe('widen-spell');
        expect(clearCastSpellshape(after).castSpellshape).toBeUndefined();
        const none = sorcerer([]);
        expect(clearCastSpellshape(none)).toBe(none); // niente chip: stesso oggetto
    });
    it('un plasmaggio armato che non c\'è più si scarta senza creare il chip (e toglie il chip precedente)', () => {
        const orphan = { ...armed(), feats: [], castSpellshape: 'widen-spell' };
        const after = consumeArmedSpellshape(orphan);
        expect(after.armedSpellshape).toBeUndefined();
        expect(after.castSpellshape).toBeUndefined();
    });
    it('applySpellshapesOnCast senza nulla di armato toglie il chip del lancio precedente e lascia lo stesso oggetto se non c\'è chip', () => {
        const base = sorcerer(['quickened-casting']);
        expect(applySpellshapesOnCast(base, undefined, 1)).toBe(base);
        expect(applySpellshapesOnCast({ ...base, castSpellshape: 'quickened-casting' }, undefined, 1).castSpellshape).toBeUndefined();
    });
    it('applySpellshapesOnCast: il plasmaggio del Mago fa ancora il suo effetto e quello generico si consuma', () => {
        const wiz = build('Wizard', 8, { feats: [featEntry('elemental-defense', 2), featEntry('widen-spell', 1)] });
        const spell = { traits: ['fire'], area: null, duration: '', damage: '2d6 fire', save: null };
        const viaWizard = applySpellshapesOnCast(armWizardSpellshape(wiz, 'elemental-defense'), spell, 3);
        expect(viaWizard.wizardArmedSpellshape).toBeUndefined();
        expect((viaWizard.resistances ?? []).some(r => r.type === 'fire' && r.value === 6)).toBe(true);
        expect(viaWizard.castSpellshape).toBeUndefined();
        expect(applyWizardSpellshapeOnCast(armWizardSpellshape(wiz, 'elemental-defense'), spell, 3).resistances).toEqual(viaWizard.resistances);
        const viaGeneric = applySpellshapesOnCast(armBarSpellshape(wiz, 'widen-spell'), spell, 3);
        expect(viaGeneric.armedSpellshape).toBeUndefined();
        expect(viaGeneric.castSpellshape).toBe('widen-spell');
        expect(applySpellshapesOnCast(wiz, spell, 3)).toBe(wiz);
    });
});

describe('Arrivo Ostentato: il tipo scelto arriva al promemoria e al chip (sf2-qa1 P2)', () => {
    const armed = (level = 6, type?: string) => {
        const a = armBarSpellshape(build('Summoner', level, { feats: [featEntry('ostentatious-arrival', 6)] }), 'ostentatious-arrival');
        return type ? setArrivalDamageType(a, type) : a;
    };
    it('la clausola di Manifestare è ancorata a «for Manifesting»: con la description intera falsata (prima frase con «, or» compresa, dadi diversi nelle due parti) la regex non legge la parte del summon', () => {
        const feat = getFeats().find(f => f.id === 'ostentatious-arrival')!;
        const original = feat.description;
        try {
            feat.description = 'If the next action you take is to Manifest your Eidolon as a three-action activity, or to Cast a 3-action summon, the creature appears in an explosion. All creatures take 9d6 fire damage per spell rank for a summon or incarnate spell, or 2d8 damage per 4 levels for Manifesting your Eidolon.';
            expect(getArrivalDiceSpec('ostentatious-arrival', 'manifest')).toEqual({ count: 2, faces: 8, perLevels: 4 });
            expect(getArrivalDiceSpec('ostentatious-arrival', 'summon')).toEqual({ count: 9, faces: 6 });
            feat.description = 'All creatures take 9d6 damage per 3 levels for something.';
            expect(getArrivalDiceSpec('ostentatious-arrival', 'manifest'), 'senza «for Manifesting» non si legge nulla').toBeUndefined();
        } finally {
            feat.description = original;
        }
    });
    it('i dadi si leggono dalla description del talento (nessun valore scritto a mano): se il testo cambia il test diventa rosso', () => {
        expect(getArrivalDiceSpec('ostentatious-arrival', 'summon')).toEqual({ count: 1, faces: 4 });
        expect(getArrivalDiceSpec('ostentatious-arrival', 'manifest')).toEqual({ count: 1, faces: 4, perLevels: 2 });
        expect(getArrivalDiceSpec('explosive-arrival', 'summon')).toEqual({ count: 1, faces: 4 });
        expect(getArrivalDiceSpec('explosive-arrival', 'manifest'), 'Arrivo Esplosivo non vale per Manifestare').toBeUndefined();
    });
    it('un summon a rango 3 con il tipo «acid»: promemoria con 3d4 e tipo, chip col tipo, tipo armato sparito', () => {
        const after = applySpellshapesOnCast(armed(6, 'acid'), { name: 'Summon Animal' }, 3);
        expect(after.armedSpellshapeDamage).toBeUndefined();
        expect(after.castSpellshape).toBe('ostentatious-arrival');
        expect(after.arrivalReminder).toMatchObject({ kind: 'ostentatious-arrival', damageType: 'acid' });
        expect(after.arrivalReminder?.en).toContain('3d4 acid damage');
        expect(after.arrivalReminder?.en).toContain('except you');
        expect(after.arrivalReminder?.it).toContain('3d4 acido');
        expect(after.arrivalReminder?.it).toContain('tranne te');
    });
    it('senza scelta vale fuoco; il rango passato (non quello base) decide i dadi, anche dai punti di lancio diretti', () => {
        const base = consumeArmedSpellshape(armed(), { name: 'Summon Animal' }, 'item', 4);
        expect(base.arrivalReminder?.en).toContain('4d4 fire damage');
        const own = consumeArmedSpellshape(armed(), { name: 'Summon Animal' }, 'innate');
        expect(own.arrivalReminder?.en, 'senza rango passato: il rango dell\'incantesimo').toContain('1d4 fire damage');
    });
    it('un incantesimo incarnate a 3 azioni (se i dati ne hanno uno) lo consuma e dà il promemoria', () => {
        const spells = getSpells().filter(s => s.traits.map(t => t.toLowerCase()).includes('incarnate') && String(s.castTime).trim() === '3');
        expect(spells.length).toBeGreaterThan(0);
        const after = consumeArmedSpellshape(armed(), { name: spells[0].name }, 'class', Math.max(1, spells[0].rank));
        expect(after.arrivalReminder?.kind).toBe('ostentatious-arrival');
    });
    it('Manifestare l\'Eidolon: un dado ogni 2 livelli (3d4 al 6°, 9d4 al 19°), il tipo scelto, «manifestata»', () => {
        const at6 = consumeArmedOnManifest(armed(6, 'sonic'));
        expect(at6.arrivalReminder).toMatchObject({ kind: 'ostentatious-arrival', damageType: 'sonic' });
        expect(at6.arrivalReminder?.en).toContain('3d4 sonic damage');
        expect(at6.arrivalReminder?.it).toContain('3d4 sonoro');
        expect(at6.arrivalReminder?.it).toContain('manifestata');
        expect(at6.armedSpellshapeDamage).toBeUndefined();
        expect(consumeArmedOnManifest(armed(19)).arrivalReminder?.en).toContain('9d4 fire damage');
    });
    describe('il promemoria nasce e muore col chip', () => {
        const withReminder = () => applySpellshapesOnCast(armed(6, 'acid'), { name: 'Summon Animal' }, 1);
        it('✕ del chip', () => {
            const c = clearCastSpellshape(withReminder());
            expect(c.castSpellshape).toBeUndefined();
            expect(c.arrivalReminder).toBeUndefined();
        });
        it('un Lancia senza plasmaggio armato', () => {
            const c = applySpellshapesOnCast(withReminder(), { name: 'Electric Arc' }, 0);
            expect(c.castSpellshape).toBeUndefined();
            expect(c.arrivalReminder).toBeUndefined();
        });
        it('un altro plasmaggio consumato lo sostituisce', () => {
            const widen = { ...withReminder(), feats: [...withReminder().feats, featEntry('widen-spell', 2)] };
            const c = applySpellshapesOnCast(armBarSpellshape(widen, 'widen-spell'), { name: 'Fireball' }, 3);
            expect(c.castSpellshape).toBe('widen-spell');
            expect(c.arrivalReminder).toBeUndefined();
        });
        it('beneficio perso (un altro incantesimo noto come prossima azione): né chip né promemoria', () => {
            const c = applySpellshapesOnCast(armBarSpellshape({ ...withReminder() }, 'ostentatious-arrival'), { name: 'Electric Arc' }, 0);
            expect(c.castSpellshape).toBeUndefined();
            expect(c.arrivalReminder).toBeUndefined();
        });
        it('dopo Manifestare il promemoria non si riattacca al lancio successivo (summon o no): chip e promemoria vanno via, non ricompaiono', () => {
            const manifested = consumeArmedOnManifest(armed(6, 'acid'));
            expect(manifested.arrivalReminder?.kind).toBe('ostentatious-arrival');
            for (const name of ['Electric Arc', 'Summon Animal']) {
                const next = applySpellshapesOnCast(manifested, { name }, 1);
                expect(next.arrivalReminder, name).toBeUndefined();
                expect(next.castSpellshape, name).toBeUndefined();
            }
        });
        it('togliere la spunta «manifested» ritira il promemoria di Manifestare, non quello di un summon; senza nulla da ritirare è lo stesso oggetto', () => {
            expect(clearArrivalOnUnmanifest(consumeArmedOnManifest(armed(6, 'acid'))).arrivalReminder).toBeUndefined();
            expect(clearArrivalOnUnmanifest(consumeArmedOnManifest(armed(6, 'acid'))).castSpellshape).toBeUndefined();
            const viaSummon = withReminder();
            expect(clearArrivalOnUnmanifest(viaSummon)).toBe(viaSummon);
            const plain = build('Summoner', 6);
            expect(clearArrivalOnUnmanifest(plain)).toBe(plain);
        });
        it('dal 19° il testo dice la condizione (Manifestazione Istantanea è facoltativa); prima no', () => {
            const at19 = consumeArmedOnManifest(armed(19)).arrivalReminder!;
            expect(at19.it).toContain('Solo con Manifestare a 3 azioni');
            expect(at19.en).toContain('3-action');
            expect(consumeArmedOnManifest(armed(18)).arrivalReminder!.it).not.toContain('Solo con Manifestare');
        });
        it('la nota del 19° solo con il privilegio Instant Manifestation (Evocatore): un Mago d\'archetipo al 19° non la ha', () => {
            const wiz19 = armBarSpellshape(build('Wizard', 19, { feats: [featEntry('ostentatious-arrival', 6)] }), 'ostentatious-arrival');
            expect(getArmedBarSpellshape(wiz19)?.id).toBe('ostentatious-arrival');
            const r = consumeArmedOnManifest(wiz19).arrivalReminder!;
            expect(r.it).not.toContain('Solo con Manifestare');
            expect(r.en).not.toContain('3-action');
        });
        it('Arrivo Ostentato non sovrascrive il promemoria del Mago: due campi, restano entrambi (e il ✕ / il riposo toccano solo il proprio)', () => {
            const wizardReminder = { kind: 'explosive-arrival', en: 'EX', it: 'ES' };
            const both = consumeArmedOnManifest({ ...armed(), wizardSpellshapeReminder: wizardReminder } as Character);
            expect(both.arrivalReminder?.kind).toBe('ostentatious-arrival');
            expect(both.wizardSpellshapeReminder).toEqual(wizardReminder);
            expect(clearCastSpellshape(both).wizardSpellshapeReminder).toEqual(wizardReminder);
            expect(resetSpellshapeUsesOnRest(both).arrivalReminder).toBeUndefined();
            expect(resetSpellshapeUsesOnRest(both).wizardSpellshapeReminder).toEqual(wizardReminder);
            const viaSummon = applySpellshapesOnCast({ ...armed(), wizardSpellshapeReminder: wizardReminder } as Character, { name: 'Summon Animal' }, 3);
            expect(viaSummon.arrivalReminder?.en).toContain('3d4');
            expect(viaSummon.wizardSpellshapeReminder).toEqual(wizardReminder);
        });
        it('il lancio da un oggetto personalizzato passa il rango di concessione: Summon Animal a rango 3 → 3d4 (via getCustomItemInnateSpells)', () => {
            const spellId = getSpells().find(s => s.name === 'Summon Animal')!.id;
            const withItem = { ...armed(), equipment: [{ ...createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'Anello', grantedSpells: [{ spellId, rank: 3, frequency: 'at-will' }] }), worn: true }] } as Character;
            const grant = getCustomItemInnateSpells(withItem).find(s => s.spellId === spellId)!;
            expect(grant.heightenedRank).toBe(3);
            const after = consumeArmedSpellshape(withItem, { name: 'Summon Animal' }, 'item', grant.heightenedRank);
            expect(after.arrivalReminder?.en).toContain('3d4 fire damage');
        });
        it('riposo lungo', () => {
            const c = resetSpellshapeUsesOnRest(withReminder());
            expect(c.castSpellshape).toBeUndefined();
            expect(c.arrivalReminder).toBeUndefined();
        });
        it('il promemoria del Mago (altro kind) non lo tocca nessuna di queste vie', () => {
            const wiz = { ...build('Summoner', 6), castSpellshape: 'widen-spell', wizardSpellshapeReminder: { kind: 'dizzying-spell', en: 'a', it: 'b' } } as Character;
            expect(clearCastSpellshape(wiz).wizardSpellshapeReminder?.kind).toBe('dizzying-spell');
            expect(resetSpellshapeUsesOnRest(wiz).wizardSpellshapeReminder?.kind).toBe('dizzying-spell');
        });
    });
    it('la parola del tipo nel promemoria è quella del select (damage.<tipo> in minuscolo), per le due liste di tipi', () => {
        for (const type of ARRIVAL_DAMAGE_TYPES) {
            const word = itDict[`damage.${type}`].toLowerCase();
            expect(buildArrivalReminder('ostentatious-arrival', 'summon', type, 2).it, type).toContain(`2d4 ${word}.`);
        }
        for (const type of EXPLOSIVE_ARRIVAL_DAMAGE_TYPES) {
            const word = itDict[`damage.${type}`].toLowerCase();
            expect(buildArrivalReminder('explosive-arrival', 'summon', type, 2).it, type).toContain(`2d4 ${word}.`);
        }
        expect(buildArrivalReminder('explosive-arrival', 'summon', 'electricity', 2).it).toContain('2d4 elettricità.');
    });
});

describe('il personaggio salvato', () => {
    it('migrateCharacter tollera i campi mancanti e conserva quelli presenti', () => {
        const base = createEmptyCharacter();
        expect(migrateCharacter(base).armedSpellshape).toBeUndefined();
        expect(migrateCharacter(base).castSpellshape).toBeUndefined();
        const kept = migrateCharacter({ ...base, armedSpellshape: 'widen-spell', castSpellshape: 'quickened-casting' });
        expect(kept.armedSpellshape).toBe('widen-spell');
        expect(kept.castSpellshape).toBe('quickened-casting');
    });
});
