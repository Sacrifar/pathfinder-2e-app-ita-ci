import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { ancestries, classes } from '../../data';
import { getArmor, getFeats, getShields, getWeapons } from '../../data/pf2e-loader';
import { classe, talento } from '../../pages/personaggioTestUtils';
import { getClassFeatureByName } from '../../data/classFeatures';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { WeaponsPanel } from './WeaponsPanel';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));
vi.mock('../common/OptionalModifierTicks', () => ({ OptionalModifierTicks: () => null, default: () => null }));

const render = (character: Character, lang: 'it' | 'en') => {
    vi.stubGlobal('localStorage', { getItem: () => lang, setItem: () => undefined, removeItem: () => undefined });
    return renderToStaticMarkup(
        <LanguageProvider><DiceRollerProvider>
            <WeaponsPanel character={character} onCharacterUpdate={() => undefined} />
        </DiceRollerProvider></LanguageProvider>,
    );
};

/** Nano con Clan Pistol impugnata + uno scudo: due Colpi diversi nel riquadro. */
const twoStrikes = (): Character => {
    const base = recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 3, ancestryId: ancestries.find(a => a.name === 'Dwarf')!.id,
        feats: [{ featId: getFeats().find(f => f.name === 'Clan Pistol')!.id, level: 1, source: 'ancestry', slotType: 'ancestry' }],
    } as Character);
    const withPistol = { ...base, equipment: base.equipment.map(e => (e.name === 'Clan Pistol' ? { ...e, wielded: { hands: 1 as const } } : e)) };
    return recalculateCharacter({ ...withPistol, equippedShield: getShields()[0].id });
};

afterEach(() => { vi.unstubAllGlobals(); });

it('la fusione spiega anche la mancanza di un’arma adatta o di un’armatura', () => {
    for (const [dedication, stance, reason] of [
        ['Bullet Dancer Dedication', 'bullet-dancer-stance', 'weapons.stanceFirearm'],
        ['Stalwart Defender Dedication', 'tenacious-stance', 'weapons.stanceArmored'],
    ]) {
        const pg = { ...createEmptyCharacter(), level: 16, classId: classe('Monk'),
            feats: [talento('Tiger Stance', 1), talento(dedication, 4), { ...talento('Fuse Stance', 16),
                choiceMap: { stance1: stance, stance2: 'tiger-stance', fusedName: 'Alba' } }] };
        expect(render(pg, 'it')).toContain(itDict[reason]);
        expect(render(pg, 'en')).toContain(en[reason]);
    }
});

it('barra delle posizioni: motivo accanto alla singola e alla fusione, segno visibile e uscita sempre possibile', () => {
    const pg = { ...createEmptyCharacter(), level: 16, classId: classe('Monk'),
        equippedArmor: getArmor().find(a => a.name === 'Leather Armor')!.id,
        feats: [talento('Tiger Stance', 1), talento('Dragon Stance', 4), { ...talento('Fuse Stance', 16),
            choiceMap: { stance1: 'tiger-stance', stance2: 'dragon-stance', fusedName: 'Alba' } }] };
    for (const language of ['it', 'en'] as const) {
        const reason = language === 'it' ? 'Devi essere senza armatura.' : 'You must be unarmored.';
        const html = render(pg, language);
        expect(html.split(reason)).toHaveLength(4);
        expect(html).toMatch(/aria-pressed="false" disabled=""[^>]*>Alba/);
        const active = render({ ...pg, activeToggles: ['stance:tiger-stance'] }, language);
        expect(active).toMatch(/aria-pressed="true"[^>]*><[^>]*aria-hidden="true"/);
        expect(active.split(reason)).toHaveLength(3);
    }
});

describe('WeaponsPanel: etichette accessibili e sigle (SF2 UX-L6 S19, S22)', () => {
    it('S19: due pulsanti d20 di armi diverse hanno etichette diverse, col nome dell\'arma', () => {
        const html = render(twoStrikes(), 'it');
        const labels = [...html.matchAll(/class="attack-btn main-attack"[^>]*aria-label="([^"]*)"/g)].map(m => m[1]);
        expect(labels.length).toBeGreaterThanOrEqual(2);
        expect(new Set(labels).size).toBe(labels.length);
        // formato «Tira attacco: <nome arma> +N»: il nome (anche tradotto) sta prima del bonus
        expect(labels.every(l => /: .+ \+\d+$/.test(l))).toBe(true);
        const names = [...html.matchAll(/class="weapon-name"[^>]*>([^<]+)</g)].map(m => m[1]);
        for (const n of names) expect(labels.some(l => l.includes(n))).toBe(true);
        expect(labels.every(l => l.includes(itDict['weapons.rollAttack']))).toBe(true);
    });

    it('S19: con bonus d\'attacco negativo l\'etichetta usa il segno (−N), mai «+-N»', () => {
        // Mago con For/Des 6 e un'arma da guerra impugnata (non addestrato): bonus negativo garantito, indipendente dai dati
        const longsword = getWeapons().find(w => w.name === 'Longsword')!;
        expect(longsword.category).toBe('martial');
        const base = twoStrikes();
        const negative = recalculateCharacter({
            ...base, classId: classes.find(c => c.name === 'Wizard')!.id, level: 1,
            abilityBaseScores: { str: 6, dex: 6 },
            equipment: [{ id: longsword.id, name: longsword.name, bulk: 1, wielded: { hands: 1 as const } }],
            equippedShield: undefined,
        } as Character);
        const html = render(negative, 'it');
        const labels = [...html.matchAll(/class="attack-btn main-attack"[^>]*aria-label="([^"]*)"/g)].map(m => m[1]);
        // nell'HTML l'apostrofo di «Spada d'Arme» è scritto &#x27;
        const swordLabel = labels.find(l => l.replace(/&#x27;/g, "'").includes(longsword.nameIt || longsword.name));
        expect(swordLabel).toMatch(/ -\d+$/);
        expect(labels.some(l => l.includes('+-'))).toBe(false);
    });

    it('S19: l\'etichetta d20 include la lega (es. «(ferro freddo + argento)») per distinguere armi uguali', () => {
        // Inventore L15 con Manifold Alloy: l'arma innovazione ha innovationMaterials ['cold-iron', 'silver'] (letto in strikeData.ts)
        const longsword = getWeapons().find(w => w.name === 'Longsword')!;
        const inventor = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Inventor')!.id, level: 15,
            classSpecializationId: getClassFeatureByName('Weapon Innovation')!.id,
            inventorModifications: [{ name: 'Manifold Alloy', level: 7 }],
            equipment: [{ id: longsword.id, name: longsword.name, bulk: 1, innovation: 'weapon' as const, wielded: { hands: 1 as const } }],
        } as Character);
        const labelsOf = (lang: 'it' | 'en') =>
            [...render(inventor, lang).matchAll(/class="attack-btn main-attack"[^>]*aria-label="([^"]*)"/g)].map(m => m[1]);
        expect(labelsOf('it').some(l => l.includes('(ferro freddo + argento)'))).toBe(true);
        expect(labelsOf('en').some(l => l.includes('(cold iron + silver)'))).toBe(true);
    });

    it('rango Non addestrato: il contenitore dei badge ha title e aria-label col rango per esteso', () => {
        const wizard = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Wizard')!.id, level: 1,
        } as Character);
        const html = render(wizard, 'it');
        const untrained = [...html.matchAll(/<div class="proficiency-badges"([^>]*)>/g)].map(m => m[1]).filter(a => a.includes('aria-label'));
        // Mago: addestrato in semplici e a mani nude; da guerra e avanzate non addestrate
        expect(untrained).toHaveLength(2);
        for (const attrs of untrained) {
            expect(attrs).toContain(`title="${itDict['proficiency.untrained']}"`);
            expect(attrs).toContain(`aria-label="${itDict['proficiency.untrained']}"`);
        }
        // I rangi addestrati non hanno etichette sul contenitore (i badge attivi hanno già il loro title)
        const all = [...html.matchAll(/<div class="proficiency-badges"([^>]*)>/g)];
        expect(all).toHaveLength(4);
    });

    it('S22: in italiano i badge competenza armi usano le lettere di prof.short.* (A/E/M/L) con il rango per esteso nel title', () => {
        const html = render(twoStrikes(), 'it');
        const badges = [...html.matchAll(/<span class="prof-badge[^"]*"[^>]*title="([^"]*)"[^>]*>([^<]*)<\/span>/g)].map(m => [m[2], m[1]]);
        expect(badges.length).toBe(16);
        expect(badges.slice(0, 4)).toEqual([
            [itDict['prof.short.trained'], itDict['proficiency.trained']],
            [itDict['prof.short.expert'], itDict['proficiency.expert']],
            [itDict['prof.short.master'], itDict['proficiency.master']],
            [itDict['prof.short.legendary'], itDict['proficiency.legendary']],
        ]);
        expect(itDict['prof.short.trained']).toBe('A');
        expect(html).not.toMatch(/prof-badge[^>]*>T</);
    });

    it('S22: in inglese le lettere restano T/E/M/L', () => {
        const html = render(twoStrikes(), 'en');
        const letters = [...html.matchAll(/<span class="prof-badge[^"]*"[^>]*>([^<]*)<\/span>/g)].map(m => m[1]).slice(0, 4);
        expect(letters).toEqual([en['prof.short.trained'], en['prof.short.expert'], en['prof.short.master'], en['prof.short.legendary']]);
        expect(letters).toEqual(['T', 'E', 'M', 'L']);
    });
});
