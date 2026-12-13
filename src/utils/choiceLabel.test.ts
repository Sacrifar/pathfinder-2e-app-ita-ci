/**
 * Fix QA 2: etichette delle scelte degli oggetti, dei predicati/bersagli del pannello situazionale e di Devout Magic
 * tradotte in italiano; in inglese restano quelle di prima.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import { getContentNameIt } from '../data/translations';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { choiceLabelIt, itemChoiceFlagLabel, localizeChoiceValue } from './choiceLabel';
import { getItemRuleChoices } from './itemRuleChoices';
import { formatRollAtom } from './rollAtomLabel';
import { formatSelector } from './selectorLabel';
import { resolveAtomEntityName } from '../hooks/useRollAtomFormatter';
import { getFeatPlanChoices } from './featPlanChoices';
import { parseDamageAnnotation } from './pf2eAnnotationParser';
import type { PlanChoiceLabels } from './planChoiceTypes';

const dict = (language: 'en' | 'it') => (k: string) => ((language === 'it' ? italian : en) as Record<string, string>)[k] ?? k;
const tIt = dict('it');
const tEn = dict('en');
const atomIt = (atom: string) => formatRollAtom(atom, { t: tIt, language: 'it', entityName: (kind, slug) => resolveAtomEntityName(kind, slug, 'it', tIt) });
const atomEn = (atom: string) => formatRollAtom(atom, { t: tEn, language: 'en', entityName: (kind, slug) => resolveAtomEntityName(kind, slug, 'en', tEn) });

describe('voci del select delle modalità degli oggetti', () => {
    it('italiano: stagioni, sensi della Visiera, teste della Chimera', () => {
        expect(['spring', 'summer', 'fall', 'winter'].map(v => localizeChoiceValue(v, 'it', tIt))).toEqual(['Primavera', 'Estate', 'Autunno', 'Inverno']);
        expect(['pierce-the-night', 'reveal-the-unseen', 'see-through-death'].map(v => localizeChoiceValue(v, 'it', tIt)))
            .toEqual(['Penetrare la notte', "Rivelare l'invisibile", 'Vedere oltre la morte']);
        expect(localizeChoiceValue('dragon-head', 'it', tIt)).toBe('Testa di drago');
    });
    it('Chimera Flail: teste e predicati in italiano', () => {
        expect(['dragon', 'lion', 'goat'].map(v => localizeChoiceValue(v, 'it', tIt))).toEqual(['Drago', 'Leone', 'Capra']);
        expect(atomIt('chimera-flail:head:goat')).toBe('Capra');
        expect(atomIt('nosoi-charm-greater:diplomacy')).toBe('Diplomazia');
    });
    it('Chimera Flail: condizioni delle capacità senza inglese (nomi dal testo tradotto dell\'oggetto)', () => {
        expect(atomIt('not:chimera-flail:bursting-breath-used')).toBe('non: Soffio Esplosivo usato');
        // Un solo nome per atomo (fix QA giro I-2): quello della riga del pannello situazionale
        expect(atomIt('chimera-flail:pouncing-whirl')).toBe('Turbine Balzante');
        expect(atomIt('not:chimera-flail:pouncing-whirl-used')).toBe('non: Turbine Balzante usato');
        expect(atomIt('chimera-flail:stride-half')).toBe('Mezza Falcata');
        expect(atomIt('chimera-flail:charging-horns')).toBe('Corna all\'Assalto');
        expect(atomIt('not:chimera-flail:charging-horns-used')).toBe('non: Corna all\'Assalto usate');
        expect(atomIt('chimera-flail:bursting-breath-used')).not.toMatch(/Bursting|Pouncing|Charging|Stride|Used/);
    });
    it('Chimera Flail: i due select del modale Opzioni arma hanno etichette diverse', () => {
        const flail = getWeapons().find(w => w.name === 'Chimera Flail')!;
        const flags = getItemRuleChoices(flail.rules).map(c => c.flag);
        expect(flags).toEqual(['dragonHeadDamage', 'chimeraFlail:head']);
        const itLabels = flags.map(f => itemChoiceFlagLabel(f, tIt));
        expect(itLabels).toEqual(['Tipo di danno della testa di drago', 'Testa']);
        expect(itLabels).not.toContain('Scelta');
        expect(flags.map(f => itemChoiceFlagLabel(f, tEn))).toEqual(['Dragon head damage type', 'Head']);
        // un flag senza etichetta propria resta "Scelta"
        expect(itemChoiceFlagLabel('unknownFlag', tIt)).toBe('Scelta');
    });
    it('azione con qualificatore (Esecutore Virtuoso): "Azione: Esibirsi: Recitazione"', () => {
        expect(atomIt('action:perform:acting')).toBe('Azione: Esibirsi: Recitazione');
        expect(atomIt('action:perform:acting')).not.toMatch(/Perform|acting/);
        // in inglese la specialità sta tra parentesi (lotto 2G): «Perform: Acting» è il predicato grezzo che l'audit EN segnala
        expect(atomEn('action:perform:acting')).toBe('Action: Perform (Acting)');
        // le nove specialità: stesse rese delle opzioni dello slot (Archi e Fiati come in feats.it.json)
        expect(['acting', 'comedy', 'dance', 'keyboards', 'oratory', 'percussion', 'singing', 'strings', 'winds'].map(s => atomIt(`action:perform:${s}`).replace('Azione: Esibirsi: ', '')))
            .toEqual(['Recitazione', 'Commedia', 'Danza', 'Tastiere', 'Oratoria', 'Percussioni', 'Canto', 'Archi', 'Fiati']);
        // un'azione senza qualificatore resta com'era
        expect(atomIt('action:make-an-impression')).toBe('Azione: Fare Buona Impressione');
    });
    it('Ballerino Virtuoso: esibizioni "opera" e "act"', () => {
        expect(atomIt('action:perform:opera')).toBe('Azione: Esibirsi: Opera');
        expect(atomIt('action:perform:act')).toBe('Azione: Esibirsi: Recitazione');
        expect(atomEn('action:perform:opera')).toBe('Action: Perform (Opera)');
    });
    it('"action:trait:<tratto>" è un tratto dell\'azione, non un\'azione "Trait"', () => {
        expect(atomIt('action:trait:downtime')).toBe("Tratto dell'azione: Intermezzo");
        expect(atomIt('action:trait:bravado')).toBe("Tratto dell'azione: Spavalderia");
        expect(atomIt('action:trait:downtime')).not.toMatch(/Trait\b/);
        expect(atomEn('action:trait:downtime')).toMatch(/^Action trait: /);
    });
    it('i tipi di danno, le abilità e i tratti usano i nomi già esistenti', () => {
        expect(localizeChoiceValue('fire', 'it', tIt)).toBe('Fuoco');
        expect(localizeChoiceValue('stealth', 'it', tIt)).toBe('Furtività');
        expect(choiceLabelIt('arcane')).toBeTruthy();
    });
    it('inglese: invariato (frase con l\'iniziale maiuscola)', () => {
        expect(localizeChoiceValue('spring', 'en', tEn)).toBe('Spring');
        expect(localizeChoiceValue('pierce-the-night', 'en', tEn)).toBe('Pierce the night');
        expect(localizeChoiceValue('dragon-head', 'en', tEn)).toBe('Dragon head');
        expect(localizeChoiceValue('fire', 'en', tEn)).toBe(tEn('damage.fire'));
    });
    it('valore sconosciuto: ripiego sull\'inglese anche in italiano', () => {
        expect(localizeChoiceValue('some-new-mode', 'it', tIt)).toBe('Some new mode');
    });
});

describe('pannello situazionale: predicati e bersagli', () => {
    it('predicati delle modalità in italiano, senza "Spring" / "Dragon Head" grezzi', () => {
        expect(atomIt('shawl-of-seasons:change-of-seasons:spring')).toBe('Primavera');
        expect(atomIt('chimeras-claw:dragon-head')).toBe('Testa di drago');
        expect(atomIt('pharasmin-visor:see-through-death')).toBe('Vedere oltre la morte');
        expect(atomIt('shawl-of-seasons:current-season')).toBe('Stagione corrente (Scialle delle Stagioni)');
    });
    it('opzione di talento con etichetta già nota (Webbing)', () => {
        expect(atomIt('web-weaver:webbing')).toBe('Ragnatele');
    });
    it('in inglese i predicati restano quelli prettificati', () => {
        expect(atomEn('chimeras-claw:dragon-head')).toBe('Dragon Head');
        expect(atomEn('shawl-of-seasons:change-of-seasons:spring')).toBe('Spring');
        expect(atomEn('shawl-of-seasons:current-season')).toBe('Current Season');
    });
    it('il prefisso "Azione" non si somma a "solo se"', () => {
        expect(atomIt('action:make-an-impression')).toBe('Azione: Fare Buona Impressione');
        expect(tIt('situational.atom.action')).not.toMatch(/^Solo/);
        expect(tEn('situational.atom.action')).not.toMatch(/^Only/);
    });
    it('bersaglio "Initiative Perception" tradotto', () => {
        const ctxIt = { t: tIt, skillName: () => undefined };
        expect(formatSelector('initiative-perception', ctxIt)).toBe('Iniziativa (Percezione)');
        expect(formatSelector('initiative-perception', { t: tEn })).toBe('Initiative (Perception)');
    });
});

describe('descrizioni: tipo di danno dell\'@Damage', () => {
    it('Visiera Pharasmina: "12d6 spirituale" in italiano, "spirit" in inglese', () => {
        expect(parseDamageAnnotation('12d6[spirit]', 'it')).toBe('12d6 spirituale');
        expect(parseDamageAnnotation('12d6[spirit]', 'en')).toBe('12d6 spirit');
    });
});

describe('Devout Magic: nome localizzato dell\'incantesimo', () => {
    const labels = (language: 'en' | 'it'): PlanChoiceLabels => ({
        language,
        t: dict(language),
        getName: entity => language === 'it' ? (getContentNameIt('spell', entity.name) ?? entity.nameIt ?? entity.name) : entity.name,
    });
    beforeAll(async () => { await loadContentTranslations(); });

    it('il modale/la riga offrono "Imposizione delle Mani" in IT e "Lay on Hands" in EN', () => {
        const feat = getFeats().find(f => f.name === 'Devout Magic')!;
        const character = {
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 8,
            feats: [{ featId: feat.rawId || feat.id, level: 4, source: 'class' as const }],
        };
        const optionLabels = (language: 'en' | 'it') => getFeatPlanChoices(character, labels(language)).flatMap(slot => slot.options.map(o => o.label));
        expect(optionLabels('en')).toEqual(expect.arrayContaining(['Lay on Hands', 'Shields of the Spirit']));
        expect(optionLabels('it')).toContain('Imposizione delle Mani');
        expect(optionLabels('it')).not.toContain('Lay on Hands');
        expect(optionLabels('it')).not.toContain('Shields of the Spirit');
    });
});
