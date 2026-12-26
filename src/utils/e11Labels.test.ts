import { describe, it, expect, beforeAll } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { localizePrerequisite } from './spellText';
import { localizeArchetypeName } from './archetypeDedication';
import { archetypeCastingLabel } from './archetypeSpellFlags';
import { getFeats } from '../data';
import { getContentNameIt } from '../data/translations';
import { findGrantedAction } from './featGrantedActions';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';

const itRec = itDict as Record<string, string>;
const enRec = enDict as Record<string, string>;
// Le traduzioni si leggono a ogni chiamata (getContentNameIt) e non dal campo `nameIt` di getFeats(): con isolate:false la
// cache di getFeats() puo' essere gia' stata costruita da un altro test dello stesso worker senza le traduzioni IT.
const getNameIt = (f: { name: string }) => getContentNameIt('feat', f.name) ?? f.name;
const featIt = (name: string) => getContentNameIt('feat', name);

describe('E11: prerequisiti localizzati', () => {
    it('piu\' abilita\' ("trained in Diplomacy and Society")', () => {
        expect(localizePrerequisite('trained in Diplomacy and Society', 'it')).toBe('addestrato in Diplomazia e Società');
        expect(localizePrerequisite('trained in Diplomacy and Society', 'en')).toBe('trained in Diplomacy and Society');
    });
    it('alternativa con "or"', () => {
        expect(localizePrerequisite('expert in Arcana or Occultism', 'it')).toBe('esperto in Arcano o Occultismo');
    });
    it('"member of the Red Mantis assassins"', () => {
        expect(localizePrerequisite('member of the Red Mantis assassins', 'it')).toBe('Membro degli assassini della Mantide Rossa');
        expect(localizePrerequisite('Member of the Red Mantis assassins.', 'it')).toBe('Membro degli assassini della Mantide Rossa');
        expect(localizePrerequisite('member of the Red Mantis assassins', 'en')).toBe('member of the Red Mantis assassins');
    });
});

describe('E13b-H: "member of ..." con clausole', () => {
    it('Ulfen Guard + abilita\' addestrate', () => {
        expect(localizePrerequisite('member of the Ulfen Guard, trained in Athletics and Intimidation', 'it'))
            .toBe('Membro della Guardia Ulfen, addestrato in Atletica e Intimidazione');
        expect(localizePrerequisite('member of the Ulfen Guard, trained in Athletics and Intimidation', 'en'))
            .toBe('member of the Ulfen Guard, trained in Athletics and Intimidation');
    });
    it('organizzazioni con nome IT gia\' fissato', () => {
        expect(localizePrerequisite('member of the Zephyr Guard', 'it')).toBe('Membro della Guardia dello Zefiro');
        expect(localizePrerequisite('member of the Pathfinder Society', 'it')).toBe('Membro della Società dei Pathfinder');
        expect(localizePrerequisite('member of the Knights of Lastwall', 'it')).toBe('Membro dei Cavalieri di Lastwall');
    });
    it('altre organizzazioni con nome coerente con le Dedizioni', () => {
        const cases: [string, string][] = [
            ['member of the Lion Blades', 'Membro delle Lame del Leone'],
            ['member of the Bellflower Network', 'Membro della Rete Campanula'],
            ['member of the Bright Lions', 'Membro dei Leoni Splendenti'],
            ['Member of the Grey Gardeners', 'Membro dei Giardinieri Grigi'],
            ['member of the Pure Legion', 'Membro della Legione Pura'],
            ['member of the Wylderhearts', 'Membro dei Cuori Selvaggi'],
            ['member of a House of Perfection', 'Membro di una Casa della Perfezione'],
            ['second mark member of the Firebrands', 'Membro dei Tizzoni (secondo marchio)'],
            ['member of the Magaambya of attendant rank', 'Membro del Magaambya di grado assistente'],
            ['member of the Magaambya of conversant rank', 'Membro del Magaambya di grado conversante'],
            ['member of the Knights of Lastwall of knight rank', 'Membro dei Cavalieri di Lastwall di grado cavaliere'],
            ['member of the Pathfinder Society affiliated with the School of Scrolls', 'Membro della Società dei Pathfinder affiliato alla Scuola delle Pergamene'],
            ['trained by a Hellknight Order', 'addestrato da un Ordine dei Cavalieri Infernali'],
            ['Order of the Gate', 'Ordine del Cancello'],
            ['Order of the Godclaw', "Ordine dell'Artiglio Divino"],
            ['Order of the Torrent', 'Ordine del Torrente'],
        ];
        for (const [en, it] of cases) expect(localizePrerequisite(en, 'it')).toBe(it);
    });
    it('organizzazioni sconosciute restano invariate; in EN nessuna traduzione', () => {
        expect(localizePrerequisite('member of the Unknown Order', 'it')).toBe('member of the Unknown Order');
        expect(localizePrerequisite('member of the Bright Lions', 'en')).toBe('member of the Bright Lions');
    });
});

describe('E11: chiavi singolare/plurale della regola dei due talenti', () => {
    const keys = [
        'feats.dedicationConstraintDescription',
        'feats.dedicationConstraintDescriptionOne',
        'feats.dedicationIrregularItem',
        'feats.dedicationIrregularItemOne',
    ];
    it.each(keys)('%s presente in it e en con segnaposto', key => {
        for (const dict of [itRec, enRec]) {
            expect(dict[key]).toBeTruthy();
            expect(dict[key]).toContain('{count}');
            expect(dict[key]).toContain('{archetype}');
        }
    });
    it('la forma singolare e\' diversa dal plurale', () => {
        expect(itRec['feats.dedicationIrregularItemOne']).toContain('talento.');
        expect(itRec['feats.dedicationIrregularItem']).toContain('talenti.');
        expect(enRec['feats.dedicationIrregularItemOne']).toContain('feat.');
        expect(enRec['feats.dedicationIrregularItem']).toContain('feats.');
        expect(itRec['feats.dedicationConstraintDescriptionOne']).toContain('{count} talento ');
        expect(itRec['feats.dedicationConstraintDescription']).toContain('{count} talenti ');
    });
    it('chip tipo dei talenti concessi: solo feat e spell, in entrambe le lingue', () => {
        for (const k of ['feats.grantedType.feat', 'feats.grantedType.spell']) {
            expect(itRec[k]).toBeTruthy();
            expect(enRec[k]).toBeTruthy();
        }
        expect(itRec['feats.grantedType.item']).toBeUndefined();
    });
});

describe('E11: nome IT dell\'archetipo', () => {
    beforeAll(async () => { await loadContentTranslations(); });
    it('Hellknight -> "Cavaliere Infernale" coerente tra Dedizione e descrizioni', () => {
        expect(featIt('Hellknight Dedication')).toBe('Dedizione del Cavaliere Infernale');
        expect(localizeArchetypeName('hellknight', getNameIt, 'it')).toBe('Cavaliere Infernale');
        expect(localizeArchetypeName('hellknight', getNameIt, 'en')).toBe('Hellknight');
        const withOldName = getFeats().filter(f => /Cavalier[ei] dell'Inferno/.test(getContentNameIt('feat', f.name) ?? ''));
        expect(withOldName.map(f => f.name)).toEqual([]);
    });
    it('Bloodrager -> "Furiasangue" e etichetta tab Incantesimi "Archetipo Furiasangue"', () => {
        expect(localizeArchetypeName('bloodrager', getNameIt, 'it')).toBe('Furiasangue');
        const localizeClass = (n: string) => localizeArchetypeName(n.toLowerCase(), getNameIt, 'it');
        expect(archetypeCastingLabel('Bloodrager Archetype', 'it', 'Archetipo', localizeClass)).toBe('Archetipo Furiasangue');
        expect(archetypeCastingLabel('Bloodrager Archetype', 'en', 'Archetype', n => n)).toBe('Bloodrager Archetype');
    });
});

describe('E11: talenti concessi', () => {
    it('findGrantedAction ritorna undefined per un id sconosciuto (nessun "ITEM" di ripiego)', () => {
        expect(findGrantedAction('id-che-non-esiste')).toBeUndefined();
    });
});
