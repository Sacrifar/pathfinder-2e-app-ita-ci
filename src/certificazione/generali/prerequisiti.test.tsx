// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import * as descrizioni from '../../components/common/RichDescription';
import { FeatBrowser } from '../../components/desktop/FeatBrowser';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter } from '../../types';
import { getFeats, type LoadedFeat } from '../../data/pf2e-loader';
import { checkPrerequisites, type PrereqResult } from '../../utils/prereqValidator';
import { checkSlotFeatPrerequisites } from '../../utils/featOffers';
import { localizeUnmetPrerequisites } from '../../utils/spellText';
import { grezzi } from '../dati/grezzi';
import { verifica } from './noti';

afterEach(() => { vi.restoreAllMocks(); });

// Coppie trascritte da system.prerequisites.value dei file omonimi e
// dal glossario. Le clausole narrative, come l'affiliazione, restano avvisi.
// Ogni riga arriva al browser anche se il validatore non segnala più nulla.
type Campione = [string, [string, string][]];
const campioni: Campione[] = [
    ["deflecting-cloud", [["Dragon Disciple Dedication", "Dedizione del Discepolo del Drago"], ["dragon wings sorcerer bloodline spell", "incantesimo della linea di sangue da stregone Ali di Drago"]]],
    ["magic-warrior-dedication", [["ability to cast focus spells", "capacità di lanciare incantesimi di focalizzazione"]]],
    ["bardic-lore", [["enigma muse", "musa Enigmatica"]]],
    ["one-inch-punch", [["expert strikes", "Colpi Esperti"]]],
    ["masters-counterspell", [["Spellmaster Dedication", "Dedizione del Maestro di Incantesimi"], ["master in spell attack rolls and spell DCs", "maestro nei tiri per colpire con incantesimo e nelle CD degli incantesimi"]]],
    ["magical-knowledge", [["Thaumaturge Dedication", "Dedizione del Taumaturgo"], ["trained in at least one of Arcana, Nature, Occultism, or Religion and expert in at least one other", "addestrato in almeno una tra Arcano, Natura, Occultismo o Religione ed esperto in almeno un'altra"]]],
    ["champion-dedication", [["Strength +2", "Forza +2"], ["Charisma +2", "Carisma +2"]]],
    ["fighter-dedication", [["Strength +2", "Forza +2"], ["Dexterity +2", "Destrezza +2"]]],
    ["exemplar-dedication", [["Strength +2 or Dexterity +2", "Forza +2 o Destrezza +2"]]],
    ["battle-medicine", [["trained in Medicine", "addestrato in Medicina"]]],
    ["armored-stealth", [["expert in Stealth", "esperto in Furtività"]]],
    ["incredible-scout", [["master in Perception", "maestro in Percezione"]]],
    ["scare-to-death", [["legendary in Intimidation", "leggendario in Intimidazione"]]],
    ["pain-tolerance", [["expert in Fortitude saves", "esperto nei tiri salvezza su Tempra"]]],
    ["assurance", [["trained in at least one skill", "addestrato in almeno un'abilità"]]],
    ["scrollmaster-dedication", [["expert in any Lore skill", "esperto in una qualsiasi abilità di Sapienza"]]],
    ["acclimated-mount", [["Faithful Steed", "Destriero Fedele"], ["trained in Survival", "addestrato in Sopravvivenza"]]],
    ["eagle-knight-dedication", [["trained in Diplomacy and Society", "addestrato in Diplomazia e Società"]]],
    ["draconic-acolyte-dedication", [["trained in Arcana, Nature, Occultism, or Religion", "addestrato in Arcano, Natura, Occultismo o Religione"]]],
    ["stalwart-defender-dedication", [["trained in light armor", "addestrato nelle armature leggere"]]],
    ["duelist-dedication", [["trained in light armor and simple weapons", "addestrato nelle armature leggere e nelle armi semplici"]]],
    ["eldritch-archer-dedication", [["expert in at least one weapon from the bow or crossbow weapon group", "esperto in almeno un'arma del gruppo archi o balestre"]]],
    ["basic-devotion", [["Champion Dedication", "Dedizione del Campione"]]],
    ["bastion-dedication", [["Shield Block", "Parare con lo Scudo"]]],
    ["tut-tut", [["Dandy Dedication or Duelist Dedication", "Dedizione del Damerino o Dedizione del Duellante"]]],
    ["sly-striker", [["sneak attack", "Attacco Furtivo"]]],
    ["bouncy-goblin", [["unbreakable goblin heritage", "lignaggio Goblin Indistruttibile"]]],
    ["arcane-eye", [["low-light vision", "visione crepuscolare"]]],
    ["linguist-dedication", [["You speak at least three languages.", "parli almeno tre lingue"]]],
    ["fire-lung", [["flame order", "Ordine della Fiamma"]]],
    ["mercy", [["lay on hands", "Imposizione delle Mani"]]],
    ["adapted-cantrip", [["spellcasting class feature", "privilegio di classe da incantatore"]]],
    ["wildspell-dedication", [["ability to cast spells from spell slots", "capacità di lanciare incantesimi con slot incantesimo"]]],
    ["cathartic-mage-dedication", [["Charisma +2 or ability to cast spells from spell slots", "Carisma +2 o capacità di lanciare incantesimi con slot incantesimo"]]],
    ["red-mantis-assassin-dedication", [["trained in sawtooth sabres", "addestrato in sciabola dentata"], ["deity is Achaekek", "La tua divinità è Achaekek."]]],
    ["master-cleric-spellcasting", [["Expert Cleric Spellcasting", "Esperto di Incantesimi da Chierico"], ["legendary in Religion", "leggendario in Religione"]]],
    ["adept-storyteller", [["Uzunjati Storytelling", "Narrazione Uzunjati"], ["master in a Recall Knowledge skill", "maestro in un'abilità con l'azione Ricordare Conoscenze"]]],
    ["celestial-magic", [["Angelkin, Lawbringer, Musetouched, or another lineage feat associated with celestials", "Angelico, Tesmoforo, Prescelto dalle Muse o un altro talento di retaggio associato ai celestiali"]]],
];

// Per questi avvisi sulla scheda vuota si controlla la frase localizzata
// senza pretendere dal browser una riga di blocco.
const avvisi: Campione[] = [
    ["draconic-arrogance", [["dragon instinct", "Istinto del Drago"]]],
    ["defy-the-darkness", [["darkvision", "scurovisione"]]],
    ["mythic-refocus", [["You have a focus pool.", "hai una riserva di focalizzazione"]]],
];

const ignoto = /unknown prerequisite|\brequisito mancante\b|\bmissing requirement\b|prerequisito sconosciuto|undefined|\{list\}/i;
function motivi(r: PrereqResult) {
    if (ignoto.test([...r.reasons, ...r.unmet ?? [], ...r.warnings ?? []].join(' '))) return ['motivo sconosciuto'];
    if (r.met) return [];
    if (!r.unmet?.length || r.unmet.some(s => !s.trim())) return ['blocco muto'];
    return r.unmet.flatMap(p => {
        const it = localizeUnmetPrerequisites([p], 'it');
        const en = localizeUnmetPrerequisites([p], 'en');
        if (!it.trim() || en !== p || ignoto.test(it + en)) return ['motivo non valido ' + p];
        if ((it === en && /\s/.test(it)) || /\b(trained|expert|master|legendary) (in|with)|\b(you have|your |the ability to|class feature|dedication\b)/i.test(it))
            return ['inglese ' + it];
        return [];
    });
}

function messaggio(riga: string, dettaglio: string, lingua: string) {
    const testo = riga.replace(/^(Manca|Missing):\s*/, '').trim();
    if (!riga.startsWith(lingua === 'it' ? 'Manca:' : 'Missing:') || !testo || ignoto.test(riga + dettaglio)) return 'riga ' + riga;
    if (!dettaglio.includes(lingua === 'it' ? 'Prerequisiti mancanti:' : 'Missing prerequisites:') || !dettaglio.includes(testo))
        return 'dettaglio ' + dettaglio;
}

it('spiega ogni blocco del catalogo, in riga e nel dettaglio, nelle due lingue', () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const vuoto = { ...createEmptyCharacter(), level: 20 };
    const forme = new Set<string>();
    const errori = new Set<string>();
    // Come prerequisites.audit, isola la singola frase. Un altro requisito
    // mancante non deve nascondere la perdita di questa spiegazione.
    const fonti = new Map(grezzi('feats').map(v => [v.file, v]));
    for (const voce of grezzi('feats')) {
        const requisiti = voce.system.prerequisites as { value?: { value: string }[] } | undefined;
        for (const { value } of requisiti?.value ?? []) forme.add(value);
    }
    const esempi = new Map<string, { f: LoadedFeat; mancanti: string[]; frasi?: Campione[1] }>();
    const livelli = new Map<number, LoadedFeat>();
    const chiave = (f: LoadedFeat) => f.id + '/' + (f.rawId ?? '');
    const elenco = [...getFeats()].sort((a, b) => chiave(a) < chiave(b) ? -1 : chiave(a) > chiave(b) ? 1 : 0);
    for (const f of elenco) {
        for (const p of f.prerequisites) forme.add(p);
        const r = checkSlotFeatPrerequisites(f, vuoto, vuoto);
        for (const e of motivi(r)) errori.add(f.id + ' ' + e);
        if (!r.met && r.unmet?.length) esempi.set(JSON.stringify(r.unmet), { f, mancanti: r.unmet });
        if (f.level > 1 && !f.prerequisites.length) livelli.set(f.level, f);
    }
    for (const p of forme) {
        const r = checkPrerequisites({ level: 1, prerequisites: [p] }, vuoto);
        for (const e of motivi(r)) errori.add(p + ' ' + e);
    }
    for (const [slug, frasi] of avvisi) {
        const fonte = fonti.get(slug)!.system.prerequisites as { value: { value: string }[] };
        for (const [en, it] of frasi) {
            expect(fonte.value.map(r => r.value), slug).toContain(en);
            const letto = localizeUnmetPrerequisites([en], 'it');
            if (letto !== it) errori.add(slug + ' atteso ' + it + ' → ' + letto);
        }
    }
    const scartiCampioni: string[] = [];
    const casi = campioni.map(([slug, frasi]) => {
        const voce = fonti.get(slug)!;
        const fonte = (voce.system.prerequisites as { value: { value: string }[] }).value.map(r => r.value);
        const f = elenco.find(x => x.rawId === voce._id)!;
        const r = checkSlotFeatPrerequisites(f, vuoto, vuoto);
        const mancanti = frasi.map(([en]) => en);
        // Restano fuori soltanto le affiliazioni narrative nei due JSON delle dedizioni.
        expect(fonte.filter(p => !p.startsWith('member of the ')), slug).toEqual(mancanti);
        if (r.met || JSON.stringify(r.unmet) !== JSON.stringify(mancanti))
            scartiCampioni.push(slug + ' attesi ' + mancanti.join(' / ') + ' ottenuti ' + r.unmet?.join(' / '));
        return { f, mancanti, frasi };
    });
    // Il corpo descrittivo del talento è estraneo ai due messaggi del browser.
    vi.spyOn(descrizioni, 'RichDescription').mockReturnValue(<></>);
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    for (const lingua of ['en', 'it']) {
        vi.stubGlobal('localStorage', { getItem: (k: string) => k === 'pf2e-language' ? lingua : null, setItem: () => undefined });
        const nodo = document.createElement('div');
        const root = createRoot(nodo);
        try {
            for (const caso of [...casi, ...esempi.values()]) {
                const { f, mancanti } = caso;
                act(() => root.render(<LanguageProvider><FeatBrowser character={vuoto} characterLevel={20}
                    allowedFeatIds={[f.id]} preSelectedFeatId={f.rawId || f.id}
                    onClose={() => undefined} onSelect={() => undefined} /></LanguageProvider>));
                const riga = nodo.querySelector('.item-prereq-missing')?.textContent ?? '';
                const dettaglio = nodo.querySelector('.detail-prereqs-unmet')?.textContent ?? '';
                const e = messaggio(riga, dettaglio, lingua);
                if (e) errori.add(f.id + ' ' + lingua + ' ' + e);
                if (caso.frasi) {
                    const attese = caso.frasi.map(v => v[lingua === 'en' ? 0 : 1]);
                    const atteso = attese.join('; ');
                    if (riga !== (lingua === 'it' ? 'Manca: ' : 'Missing: ') + atteso ||
                        dettaglio.trim() !== (lingua === 'it' ? 'Prerequisiti mancanti: ' : 'Missing prerequisites: ') + atteso)
                        scartiCampioni.push(f.id + ' ' + lingua + ' atteso ' + atteso + ' → ' + riga + ' | ' + dettaglio);
                    continue;
                }
                for (const p of mancanti) {
                    const singolo = lingua === 'en' ? p : localizeUnmetPrerequisites([p], lingua);
                    if (!riga.includes(singolo)) errori.add(f.id + ' ' + lingua + ' omesso ' + p);
                }
            }
            // Il solo livello blocca su una riga distinta, senza unmet.
            expect(livelli.size).toBeGreaterThan(10);
            const basso = { ...vuoto, level: 1 };
            for (const [livello, f] of livelli) {
                act(() => root.render(<LanguageProvider><FeatBrowser character={basso} characterLevel={1}
                    allowedFeatIds={[f.id]} preSelectedFeatId={f.rawId || f.id}
                    onClose={() => undefined} onSelect={() => undefined} /></LanguageProvider>));
                const testo = (lingua === 'it' ? 'Richiede Livello ' : 'Requires Level ') + livello;
                for (const dove of ['.item-level-warning', '.detail-prereqs-unmet']) {
                    if (!Array.from(nodo.querySelectorAll(dove)).some(n => n.textContent?.trim() === testo))
                        errori.add(f.id + ' ' + dove + ' ' + testo);
                }
            }
        } finally {
            act(() => root.unmount());
        }
    }
    console.info('Prerequisiti', forme.size, 'combinazioni bloccate', esempi.size);
    expect(motivi({ met: false, reasons: [] })).toContain('blocco muto');
    expect(motivi({ met: false, reasons: ['Unknown prerequisite'] })).toContain('motivo sconosciuto');
    const omesso = messaggio('Manca: Atletica', '', 'it');
    expect(() => verifica('prerequisiti', omesso ? [omesso] : [])).toThrow('dettaglio');
    verifica('prerequisiti', scartiCampioni);
    verifica('prerequisiti', [...errori]);
    expect(forme.size).toBeGreaterThanOrEqual(1939);
    expect(esempi.size).toBeGreaterThanOrEqual(1652);
}, 100_000);
