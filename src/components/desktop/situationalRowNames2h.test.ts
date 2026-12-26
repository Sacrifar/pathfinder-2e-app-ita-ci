import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from '../../data/i18n';
import { getLoreNameIt } from '../../data/translations';
import { getBackgrounds, getFeats } from '../../data/pf2e-loader';
import { ancestries, classes } from '../../data';
import { it as italian } from '../../i18n/it';
import { en as english } from '../../i18n/en';
import { createEmptyCharacter, type Character } from '../../types';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { formatSelector } from '../../utils/selectorLabel';
import { situationalTypeText } from '../../utils/situationalTypeText';
import { listOptionalRollModifiers } from '../../utils/situationalEffects';
import { situationalRowName } from './situationalRowName';

/** Lotto 2H (T06): i nomi di riga del pannello situazionale e dei modificatori, come li legge il giocatore in italiano */
beforeAll(async () => { await loadContentTranslations(); }, 60000);

const t = (dictionary: unknown) => (key: string) => (dictionary as Record<string, string>)[key] || key;
const tIt = t(italian);
const tEn = t(english);

describe('nomi di riga approvati (proposte-nomi-fix 2a)', () => {
    it.each([
        ['blast-resistance-adjustment', 'Resistenza alle Esplosioni'],
        ['lieutenants-sash', 'Sciarpa del Luogotenente'],
        ['self:effect:champions-extra-damage', 'Danni Extra del Campione'],
        ['change-shape:humanoid', 'Forma umanoide'],
        ['change-shape:yaoguai', 'Forma yaoguai'],
        ['self:condition:doomed:2', 'Condannato 2'],
        ['self:condition:wounded:2', 'Ferito 2'],
        ['self:effect:touch-of-the-moon:3', 'Tocco della Luna 3'],
        ['self:effect:bestial-mutagen-greater', 'Mutageno Bestiale (Superiore)'],
        ['self:flanking', 'Stai fiancheggiando'],
        ['same-action', 'Azione ripetuta (Il Nefando)'],
        ['target:forebear', 'Il bersaglio è della tua stirpe (Implorare gli Antenati)'],
        ['vernais-ire', 'Ira di Vernai'],
        ['scapular-resist-all', 'Resistenza a tutti i danni'],
    ])('%s → «%s»', (atom, name) => {
        expect(situationalRowName(atom, 'it', tIt)).toBe(name);
        expect(situationalRowName(atom, 'en', tEn)).not.toBe(name);
    });

    it('in inglese una riga col solo numero dice di che cosa è il numero', () => {
        expect(situationalRowName('self:condition:doomed:2', 'en', tEn)).toBe('Doomed 2');
        expect(situationalRowName('self:effect:touch-of-the-moon:4', 'en', tEn)).toBe('Touch of the Moon 4');
    });

    it.each([
        ['self:effect:channeled-protection', 'Protezione Incanalata attiva (+1)'],
        ['self:effect:cardinal-guardians', 'Guardiani Cardinali attivi'],
        ['self:effect:esoteric-warden', 'Guardiano Esoterico attivo'],
        ['self:effect:jesters-gambol', 'Posizione Capriola del Giullare'],
        ['self:effect:raise-a-tome', 'Libro sollevato (Alzare un Tomo; tomo Durezza 3, PF 12, SR 6)'],
        ['self:effect:wind-seeker-form', 'Cercavento, Forma Volante con modificatore di Acrobazia'],
    ])('testo scritto a mano %s → «%s»', (atom, name) => {
        expect(situationalRowName(atom, 'it', tIt)).toBe(name);
    });
});

describe('selettori, tipi e conoscenze (2b)', () => {
    const skillName = () => undefined;
    it.each([
        ['ranged-attack', 'Tiri per colpire: A distanza'],
        ['melee-attack', 'Tiri per colpire: In mischia'],
        ['impulse-attack', 'Tiri per colpire: Impulso'],
        ['healing', 'Guarigione'],
        ['inline-healing', 'Guarigione'],
        ['alchemical-bomb-damage', 'Danni: Bomba Alchemica'],
        ['alchemical-bomb-base-damage', 'Danni: Bomba Alchemica'],
        ['alchemical-bomb-base-type-damage', 'Danni: Bomba Alchemica'],
        ['aldori-dueling-sword-base-damage', 'Danni: Spada da Duello Aldori'],
        ['destructive-vengeance-inline-damage', 'Danni: Vendetta Distruttiva'],
        ['ignition-inline-damage', 'Danni: Combustione'],
        ['kobold-breath-inline-damage', 'Danni: Soffio del Kobold'],
        ['tiger-claw-damage', 'Danni: Artiglio della Tigre'],
        ['spectral-dagger-damage', 'Danni: Pugnale Spettrale'],
        ['crane-wing-attack', 'Tiri per colpire: Ala della Gru'],
        ['foxfire-damage', 'Danni: Fuoco Volpino'],
    ])('selettore %s → «%s»', (selector, name) => {
        expect(formatSelector(selector, { t: tIt, skillName })).toBe(name);
        expect(formatSelector(selector, { t: tEn, skillName })).not.toMatch(/Base|Inline|Type/);
    });

    it.each([
        ['immobilized', 'Immobilizzato'],
        ['unconscious', 'Privo di Sensi'],
        ['Crystal hazards', 'Pericoli di cristallo'],
        ['Animals / beasts / fey / fungi / plants', 'animali, bestie, fatati, funghi, piante'],
        ['Haunts / spirits', 'infestazioni e spiriti'],
        ['Damage types the prey resists or is immune to', 'Tipi di danno a cui la preda resiste o è immune'],
    ])('tipo %s → «%s»', (type, name) => {
        expect(situationalTypeText(type, tIt, 'it').toLowerCase()).toBe(name.toLowerCase());
    });

    it.each([
        ['Esoteric Lore', 'Sapienza Esoterica'],
        ['Fortune Telling Lore', 'Sapienza (Predizione del Futuro)'],
        ['Harrow Lore', 'Sapienza (Harrow)'],
    ])('%s → «%s»', (lore, name) => {
        expect(getLoreNameIt(lore)).toBe(name);
    });
});

describe('voci di tendina (nomi approvati il 2026-11-30)', () => {
    it.each([
        ['gravitational-morass', 'Pantano Gravitazionale', 'Gravitational Morass'],
        ['in', 'Dentro la capriola', 'In'],
        ['life', 'Vita', 'Life'],
        ['death', 'Morte', 'Death'],
    ])('%s → «%s»', (value, nameIt, nameEn) => {
        const key = `situational.pickOption.${value}`;
        expect(tIt(key)).toBe(nameIt);
        expect(tEn(key)).toBe(nameEn);
    });
});

describe('righe e spunte di schede vere', () => {
    // «You then can make a melee Strike against the target... adding the deadly d8»: one Strike, never every melee Strike
    it('Death from Above: il tratto è di quel solo Colpo', () => {
        expect(tIt('situational.kind.damage-alteration-strike-traits-death-from-above')).toBe('Il Colpo in mischia dopo il balzo ottiene il tratto Micidiale d8');
    });

    const sheet = (extra: Partial<Character>) => recalculateCharacter({
        ...createEmptyCharacter(), level: 20,
        ancestryId: ancestries.find(a => a.name === 'Human')!.id, classId: classes.find(c => c.name === 'Fighter')!.id, ...extra,
    } as Character);

    it('Forma di Gas Palustre: la debolezza è al fuoco, non a «type»', () => {
        const feat = getFeats().find(f => f.name === 'Swamp Gas Form')!;
        // The row reads the type of the rule the loader serves (the effect of Vapor Form is not in the library: no sheet-level path here)
        const rule = (feat.rules as Array<{ key: string; type?: string }>).find(r => r.key === 'Weakness');
        expect(situationalTypeText(String(rule?.type), tIt, 'it')).toBe('Fuoco');
    });

    it('BE-23: la spunta di The Returned porta il nome italiano della fonte', () => {
        const background = getBackgrounds().find(b => b.name === 'The Returned')!;
        const modifiers = listOptionalRollModifiers(sheet({ backgroundId: background.id }), { forStrike: true }) as Array<{ source: string; sourceIt?: string }>;
        const own = modifiers.filter(m => m.source === 'The Returned');
        expect(own.length).toBeGreaterThan(0);
        for (const modifier of own) expect(modifier.sourceIt).toBeTruthy();
    });
});
