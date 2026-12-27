import fs from 'fs';
import path from 'path';
import { describe, it, expect } from 'vitest';
import whitelistFile from './nomi-duplicati-whitelist.json';
import { findDuplicateNames, loadNamesByCategory, type DuplicateGroup } from '../../i18n/glossarioLib';
import {
    backgroundTranslations,
    druidFeatTranslations,
    featTranslations,
    investigatorFeatTranslations,
    rangerFeatTranslations,
    spellTranslations,
    thaumaturgeFeatTranslations,
    thaumaturgeImplementTranslations,
} from '../translations';

/**
 * K1b-2: nomi italiani uguali per voci inglesi diverse nella stessa categoria
 * (file `<categoria>.it.json`, sezione `names`: nome inglese -> nome italiano).
 * Il caso storico è B007: Longsword e Greatsword entrambe «Spadone».
 * Le eccezioni stanno in nomi-duplicati-whitelist.json (documentazione: docs/GLOSSARIO-IT.md).
 */
interface DuplicateEntry extends DuplicateGroup {
    stato: string;
    motivo: string;
    bug?: string;
}
const WHITELIST = (whitelistFile.entries as Array<{ categoria: string; it: string; en: string[]; stato: string; motivo: string; bug?: string }>).map(
    (e): DuplicateEntry => ({ category: e.categoria, it: e.it, en: [...e.en].sort(), stato: e.stato, motivo: e.motivo, bug: e.bug }),
);
const groupId = (g: DuplicateGroup) => `${g.category} | ${g.it} <- ${g.en.join(' / ')}`;

/**
 * Nomi italiani effettivi: nel gioco (`getContentNameIt`) le mappe scritte a mano di `translations.ts`
 * hanno la precedenza sui file bulk `*.it.json`, quindi un doppione tra le due fonti (es. «Protezione
 * Duratura» per Security in feats.it.json e per Lasting Protection in `featTranslations`) è visibile
 * solo unendole. Le categorie senza mappa a mano restano quelle del bulk.
 */
function loadEffectiveNamesByCategory(): Record<string, Record<string, string>> {
    const names = loadNamesByCategory();
    const merge = (category: string, maps: Array<Record<string, { nameIt: string }>>) => {
        const target = { ...(names[category] ?? {}) };
        for (const map of maps) {
            for (const [en, entry] of Object.entries(map)) if (entry.nameIt) target[en] = entry.nameIt;
        }
        names[category] = target;
    };
    // Stesso ordine di findFeatTranslation: featTranslations per primo vince sulle mappe di classe.
    const featMaps = [investigatorFeatTranslations, thaumaturgeImplementTranslations, thaumaturgeFeatTranslations, rangerFeatTranslations, druidFeatTranslations, featTranslations];
    merge('feats', featMaps);
    merge('spells', [spellTranslations]);
    merge('backgrounds', [backgroundTranslations]);
    return names;
}

describe('nomi duplicati (funzione)', () => {
    it('due nomi inglesi con la stessa resa italiana formano un gruppo', () => {
        const groups = findDuplicateNames({
            equipment: { Longsword: 'Spadone', Greatsword: 'Spadone', Dagger: 'Pugnale' },
            feats: { Assurance: 'Sicurezza' },
        });
        expect(groups).toEqual([{ category: 'equipment', it: 'Spadone', en: ['Greatsword', 'Longsword'] }]);
    });

    it('la stessa resa in categorie diverse non è un duplicato', () => {
        const groups = findDuplicateNames({ equipment: { Shield: 'Scudo' }, spells: { Shield: 'Scudo' }, feats: { Shielded: 'Scudo' } });
        expect(groups).toEqual([]);
    });

    it('le rese vuote non contano e gli spazi ai bordi sì', () => {
        expect(findDuplicateNames({ feats: { A: '', B: '' } })).toEqual([]);
        expect(findDuplicateNames({ feats: { A: 'Colpo ', B: 'Colpo' } }).length).toBe(1);
    });
});

describe('nomi duplicati nei file attuali', () => {
    const found = findDuplicateNames(loadEffectiveNamesByCategory());
    const foundIds = new Set(found.map(groupId));
    const allowedIds = new Set(WHITELIST.map(groupId));

    it('ogni gruppo duplicato è in whitelist (nuovi duplicati = test rosso)', () => {
        expect(found.filter((g) => !allowedIds.has(groupId(g))).map(groupId)).toEqual([]);
    });

    it('la whitelist non contiene gruppi ormai risolti (da togliere)', () => {
        expect(WHITELIST.filter((e) => !foundIds.has(groupId(e))).map(groupId)).toEqual([]);
    });

    it('il caso B007 è risolto: Longsword «Spada d\'Arme», Greatsword «Spadone»', () => {
        const equipment = loadNamesByCategory().equipment;
        expect(equipment.Longsword).toBe('Spada d\'Arme');
        expect(equipment.Greatsword).toBe('Spadone');
        expect(WHITELIST.some((e) => e.it === 'Spadone')).toBe(false);
    });

    it('le 24 rinomine approvate (2026-11-13) hanno il nuovo nome e l\'altra voce del gruppo tiene il vecchio', () => {
        const names = loadNamesByCategory();
        const renamed: Array<[string, string, string, string, string]> = [
            // categoria, voce rinominata, nuovo nome, voce che resta, nome che resta
            ['equipment', 'Longsword', 'Spada d\'Arme', 'Greatsword', 'Spadone'],
            ['equipment', 'Warning Snare', "Trappola d'Avvertimento", 'Alarm Snare', "Trappola d'Allarme"],
            ['equipment', 'Scourge', 'Gatto a Nove Code', 'Flail', 'Mazzafrusto'],
            ['equipment', 'Blink Blade', 'Lama del Balzo', 'Flashblade', 'Lama Lampo'],
            ['equipment', 'Demolishing', 'Demolitrice', 'Wrecker', 'Demolitore'],
            ['equipment', 'Lance', 'Lancia da Cavaliere', 'Spear', 'Lancia'],
            // Decisione utente 2026-11-14: Security «Sicurezza», Assurance «Garanzia» (Lasting Protection resta «Protezione Duratura»).
            ['feats', 'Security', 'Sicurezza', 'Assurance', 'Garanzia'],
            ['feats', 'Battering Wings', 'Battere le Ali', 'Beating Wings', 'Ali Battenti'],
            ['feats', 'Targeting Strike', 'Colpo di Puntamento', 'Called Shot', 'Colpo Mirato'],
            ['feats', 'Careful Explorer', 'Esploratore Accorto', 'Cautious Delver', 'Esploratore Cauto'],
            ['feats', 'Slay', 'Trucidare', 'Cast Down', 'Scagliare a Terra'],
            ['feats', 'Daunting Spell', 'Incantesimo Scoraggiante', 'Intimidating Spell', 'Incantesimo Intimidatorio'],
            ['feats', 'Staggering Blow', 'Colpo Barcollante', 'Dazing Blow', 'Botta Frastornante'],
            ['feats', 'Redirecting Shot', 'Colpo Reindirizzante', 'Deflecting Shot', 'Colpo Deviante'],
            ['feats', 'Loyal Warhorse', 'Destriero da Guerra Leale', 'Faithful Steed', 'Destriero Fedele'],
            ['feats', 'Ward Mind', 'Mente Custodita', 'Guarded Mind', 'Mente Protetta'],
            ['feats', 'Haphazard Repair', 'Riparazione Approssimativa', 'Improvised Repair', 'Riparazione Improvvisata'],
            ['feats', 'Miniaturize', 'Miniaturizzare', 'Shrink Down', 'Rimpicciolire'],
            ['feats', 'Quick Spring', 'Slancio Rapido', 'Swift Leap', 'Balzo Rapido'],
            ['feats', 'Thrash', 'Scossone', 'Swipe', 'Fendente Poderoso'],
            ['feats', 'Terrifying Mien', 'Portamento Terrificante', 'Terrifying Countenance', 'Aspetto Terrificante'],
            ['spells', 'Soothe', 'Lenire', 'Calm', 'Calmare'],
            ['spells', 'Gale Blast', 'Turbine di Vento', 'Gust of Wind', 'Folata di Vento'],
            ['spells', 'Gentle Landing', 'Atterraggio Morbido', 'Soft Landing', 'Atterraggio Soffice'],
        ];
        expect(renamed).toHaveLength(24);
        for (const [cat, en, itNew, enKept, itKept] of renamed) {
            expect(names[cat][en], `${cat} ${en}`).toBe(itNew);
            expect(names[cat][enKept], `${cat} ${enKept}`).toBe(itKept);
        }
    });

    it('B357: le rinomine approvate dall\'utente (2026-11-14) hanno il nome nuovo e l\'altra voce del gruppo tiene il vecchio', () => {
        const names = loadEffectiveNamesByCategory();
        const renamed: Array<[string, string, string, string, string]> = [
            // categoria, voce rinominata, nuovo nome, voce che resta, nome che resta
            ['feats', 'Ride On', 'Galoppata Instancabile', 'Ride', 'Cavalcare'],
            ['feats', 'Felling Shot', 'Abbattere con un Colpo', 'Felling Strike', 'Atterrare con un Colpo'],
            ['feats', 'Bond Companion', 'Legame col Compagno', 'Bonded Companion', 'Compagno Legato'],
            // Catfolk si chiama «Felinide» nell'app (ancestryTranslations).
            ['feats', 'Catfolk Dance', 'Danza dei Felinidi', 'Feline Dance', 'Danza Felina'],
            ['feats', 'Become as Shadow', 'Divenire come Ombra', 'Become Shadow', 'Diventare Ombra'],
            ['feats', 'Dragon Shape', 'Forma di Drago', 'Form of the Dragon', 'Forma del Drago'],
            ['feats', 'Shape of the Dragon', 'Sembianze del Drago', 'Form of the Dragon', 'Forma del Drago'],
            ['feats', 'Cleansing Spell', 'Incantesimo Mondante', 'Purifying Spell', 'Incantesimo Purificante'],
            ['feats', 'Friendly Fling', 'Lancio Amichevole', 'Friendly Toss', 'Lancio tra Amici'],
            ['feats', 'Fiendish Magic', 'Magia Nefanda', 'Infernal Magic', 'Magia Infernale'],
            ['feats', 'Swift Swimmer', 'Nuotatore Rapido', 'Fast Swimmer', 'Nuotatore Veloce'],
            ['feats', 'Sure Feet', 'Piede Saldo', 'Sure-Footed', 'Passo Sicuro'],
            ['feats', 'Scar-Thick Skin', 'Cicatrici Spesse', 'Scarred Hide', 'Pelle Sfregiata'],
            ['feats', 'Animal Fleetness', 'Velocità Animale', 'Animal Swiftness', 'Rapidità Animale'],
            ['feats', 'Quick Recovery', 'Ripresa Veloce', 'Fast Recovery', 'Ripresa Rapida'],
            ['feats', 'Desperate Revival', 'Risveglio Disperato', 'Desperate Resuscitation', 'Rianimazione Disperata'],
            ['feats', 'Running Recharge', 'Riattivazione in Corsa', 'Running Reload', 'Ricarica in Movimento'],
            ['feats', 'Mesmerizing Gaze', 'Sguardo Ammaliante', 'Hypnotic Gaze', 'Sguardo Ipnotico'],
            ['feats', 'Fading', 'Dissolvenza', 'Fade Away', 'Svanire'],
            ['feats', 'One with the Land', 'Uno con il Territorio', 'One with Earth', 'Uno con la Terra'],
            ['feats', 'Voice of Elements', 'Voce Elementale', 'Voice of the Elements', 'Voce degli Elementi'],
            ['backgrounds', 'Deckhand', 'Mozzo', 'Sailor', 'Marinaio'],
            ['feats', 'Fleet', 'Agile', 'Swift', 'Rapido'],
            // Debilitating Shot non ha un'altra voce: la chiave morta «Debilitating Strike» è stata tolta (test sotto).
            ['feats', 'Debilitating Shot', 'Tiro Debilitante', 'Debilitating Shot', 'Tiro Debilitante'],
            // I tre casi verificati sul testo: talenti diversi (stirpi diverse / effetto diverso).
            ['feats', 'Fumesoul', 'Anima di Fumi', 'Smokesoul', 'Anima di Fumo'],
            ['feats', 'Hybrid Shape', 'Sembianze Ibride', 'Hybrid Form', 'Forma Ibrida'],
            ['feats', 'Skillful Climber', 'Scalatore Esperto', 'Skilled Climber', 'Scalatore Abile'],
        ];
        for (const [cat, en, itNew, enKept, itKept] of renamed) {
            expect(names[cat][en], `${cat} ${en}`).toBe(itNew);
            expect(names[cat][enKept], `${cat} ${enKept}`).toBe(itKept);
        }
        // I nomi nuovi non coincidono con nessun altro nome della stessa categoria.
        for (const [cat, en, itNew] of renamed) {
            const others = Object.entries(names[cat]).filter(([k, v]) => v === itNew && k !== en).map(([k]) => k);
            expect(others, `${cat} ${itNew}`).toEqual([]);
        }
    });

    it('B357: le chiavi morte Debilitating Strike e Blood And Spirit non sono più in translations.ts; Blood and Spirit tiene «Sangue e Spirito»', () => {
        expect(featTranslations['Debilitating Strike']).toBeUndefined();
        expect(featTranslations['Blood And Spirit']).toBeUndefined();
        const feats = loadEffectiveNamesByCategory().feats;
        expect(feats['Blood and Spirit']).toBe('Sangue e Spirito');
        // L'azione del Ladro «Debilitating Strike» resta tradotta nel suo file (actions.it.json).
        expect(loadNamesByCategory().actions?.['Debilitating Strike']).toBe('Colpo Debilitante');
    });

    it('B357: nessun gruppo «bug-candidato» rimasto; Wild Magic «Magia Selvaggia», Wildborn Magic «Magia Selvatica»', () => {
        expect(WHITELIST.filter((e) => e.stato === 'bug-candidato')).toEqual([]);
        expect(featTranslations['Wildborn Magic'].nameIt).toBe('Magia Selvatica');
        expect(loadNamesByCategory().feats['Wild Magic']).toBe('Magia Selvaggia');
    });

    it('nessun gruppo «voluto»: Bane «Anatema» e Flail «Mazzafrusto» hanno due nomi (lotto 5, utente 2026-12-23)', () => {
        expect(WHITELIST.filter((e) => e.stato === 'voluto').map(groupId)).toEqual([]);
        const { Bane, Flail } = loadNamesByCategory().equipment;
        expect([Bane, Flail]).toEqual(['Anatema', 'Mazzafrusto']);
    });

    it('Security «Sicurezza», Assurance «Garanzia» e Lasting Protection «Protezione Duratura» sono tre nomi distinti (decisione utente 2026-11-14)', () => {
        const feats = loadEffectiveNamesByCategory().feats;
        expect(feats.Security).toBe('Sicurezza');
        expect(feats.Assurance).toBe('Garanzia');
        expect(feats['Lasting Protection']).toBe('Protezione Duratura');
        expect(feats['Greater Security']).toBe('Sicurezza Superiore');
    });

    it('nessuna descrizione italiana etichetta il link ad Assurance con «Sicurezza»', () => {
        const stale: string[] = [];
        for (const file of fs.readdirSync(__dirname).filter((f) => f.endsWith('.it.json'))) {
            const text = fs.readFileSync(path.join(__dirname, file), 'utf8');
            if (/Item\.Assurance\]\{Sicurezza/.test(text)) stale.push(file);
        }
        expect(stale).toEqual([]);
    });

    it('nessuna descrizione italiana nomina «Assurance» in testo semplice (il talento è «Garanzia»)', () => {
        const stale: string[] = [];
        for (const file of fs.readdirSync(__dirname).filter((f) => f.endsWith('.it.json'))) {
            const data = JSON.parse(fs.readFileSync(path.join(__dirname, file), 'utf8')) as Record<string, unknown>;
            for (const [section, value] of Object.entries(data)) {
                if (section === 'names' || typeof value !== 'object' || value === null) continue;
                for (const [key, text] of Object.entries(value as Record<string, unknown>)) {
                    if (typeof text !== 'string') continue;
                    // I riferimenti @UUID[...Item.Assurance] (con o senza {etichetta}) sono ammessi: la stringa inglese è il bersaglio del link.
                    const plain = text.replace(/@UUID\[[^\]]*\](\{[^}]*\})?/g, '');
                    if (/\bAssurance\b/.test(plain)) stale.push(`${file}:${section}:${key}`);
                }
            }
        }
        expect(stale).toEqual([]);
    });

    it('il controllo vede i nomi curati di translations.ts: un doppione tra bulk e curati è un gruppo', () => {
        const names = loadEffectiveNamesByCategory();
        // Con il vecchio valore di Security (feats.it.json) il gruppo con Lasting Protection (translations.ts) comparirebbe.
        const groups = findDuplicateNames({ feats: { ...names.feats, Security: names.feats['Lasting Protection'] } });
        expect(groups.map(groupId)).toContain('feats | Protezione Duratura <- Lasting Protection / Security');
    });

    it('ogni voce ha uno stato ammesso e un motivo', () => {
        for (const e of WHITELIST) {
            expect(['bug-aperto', 'bug-candidato', 'coppia-legacy-remaster', 'variante-grafia', 'voluto'], groupId(e)).toContain(e.stato);
            expect(e.motivo.length, groupId(e)).toBeGreaterThan(10);
        }
    });

    it('nessun gruppo duplicato in whitelist due volte', () => {
        expect(allowedIds.size).toBe(WHITELIST.length);
    });
});
