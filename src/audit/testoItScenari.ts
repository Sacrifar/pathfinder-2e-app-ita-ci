/**
 * Scenari dell'audit testo-it: che cosa si monta, con quali schede di prova e quali proprietà.
 */
import { createElement, useState } from 'react';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import App from '../App';
import { createEmptyCharacter, migrateCharacter, type Character } from '../types/character';
import { _resetCharacterStorageForTests, upsertCharacter } from '../utils/characterStorage';
import { safeSetItem } from '../utils/safeStorage';
import { rememberTab } from '../utils/mobileSheetTab';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { ancestries, classes } from '../data';
import { getFeats, type LoadedFeat } from '../data/pf2e-loader';
import { CLASS_SPECIALIZATIONS_BY_NAME } from '../data/classSpecializations';
import { CONTENT_CATEGORIES } from '../components/browse/browseData';
import { ClassModalHost, getAvailableClassModals } from '../components/desktop/ClassModalHost';
import type { Scenario } from './testoItHarness';

const FIXTURE_DIR = path.resolve(__dirname, '../../scripts/qa/fixtures');

export function leggiFixture(file: string): Character {
    const json = JSON.parse(readFileSync(path.join(FIXTURE_DIR, file), 'utf8')) as Character | Character[];
    // le fixture di stampa sono un elenco di un personaggio, nel formato di localStorage
    return migrateCharacter(Array.isArray(json) ? json[0] : json);
}

export const fixtureCon = (prefisso: string): string => {
    const file = readdirSync(FIXTURE_DIR).sort().find(f => f.startsWith(prefisso) && f.endsWith('.json'));
    if (!file) throw new Error(`fixture assente: ${prefisso}`);
    return file;
};

/** I nomi scritti nel pacchetto personalizzato delle fixture QA (ogni chiave del file è a sua volta un JSON). */
export function nomiDelPacchetto(): string[] {
    const nomi: string[] = [];
    const visita = (valore: unknown) => {
        if (Array.isArray(valore)) { valore.forEach(visita); return; }
        if (!valore || typeof valore !== 'object') return;
        const nome = (valore as { name?: unknown }).name;
        if (typeof nome === 'string') nomi.push(nome);
        Object.values(valore).forEach(visita);
    };
    const file = JSON.parse(readFileSync(path.join(FIXTURE_DIR, 'C-pack-custom-localstorage.json'), 'utf8')) as Record<string, unknown>;
    for (const valore of Object.values(file)) visita(typeof valore === 'string' ? JSON.parse(valore) : valore);
    return nomi;
}

/** Testi scritti dall'utente nella scheda di prova: a schermo restano come sono scritti, quindi non si giudicano. */
export function testiUtente(...schede: Character[]): string[] {
    const liberi = schede.flatMap(c => [c.name, ...(c.pets ?? []).map(p => p.name),
        // le voci create dall'utente (id «custom…») portano il nome che ha scritto
        ...(c.equipment ?? []).filter(e => String(e.id).startsWith('custom')).map(e => e.name)]);
    return [...new Set(liberi.filter((s): s is string => typeof s === 'string' && s.trim().length > 2))].sort((a, b) => b.length - a.length);
}

const app = (nome: string, percorso: string, schede: () => Character[], extra: Partial<Scenario> = {}): Scenario => ({
    nome,
    percorso,
    ignora: testiUtente(...schede()),
    prepara: () => { _resetCharacterStorageForTests(); for (const c of schede()) upsertCharacter(c); },
    nodo: () => createElement(App),
    appIntera: true,
    ...extra,
});

/** Una scheda di prova per classe (le più ricche tra le fixture QA), più dedizioni multiple, mutaforma e stampa. */
export const FIXTURE_SCHEDA = [
    'Q01-', 'Q21b-', 'Q13-', 'Q12-', 'Q10o-', 'Q11-', 'Q14-', 'Q15-', 'Q16-', 'Q17a-', 'Q17c-', 'Q19a-', 'Q19b-', 'Q20-', 'Q21a-', 'Q21c-', 'Q21d-',
    'Q22p-', 'Q04-', 'Q05-', 'Q06-', 'Q07-', 'Q18-', 'Q24-', 'Q42-', 'D-evocatore', 'D-strega', 'QLV-06-', 'QLV-01-', 'G-necromante', 'QFA-24-', 'Q22o-', 'utente-taren',
    'Q34-', 'C-ranger-compagno', 'B-mago-custom',
];
export const FIXTURE_TELEFONO = ['Q01-', 'Q13-', 'Q10o-', 'Q16-', 'D-evocatore', 'Q24-'];
export const FIXTURE_STAMPA = ['stampa-molte-righe', 'stampa-incantesimi', 'stampa-biografia', 'Q10o-', 'Q23a-', 'D-evocatore', 'D-strega', 'Q24-', 'Q01-'];

export function scenarioScheda(prefisso: string, vista: 'desktop' | 'classica' | 'nuova' = 'desktop'): Scenario {
    const file = fixtureCon(prefisso);
    const id = leggiFixture(file).id;
    // I percorsi registrati «telefono …» seguono le linguette della classica. La nuova parte senza preferenza.
    const nome = vista === 'desktop' ? 'scheda' : vista === 'classica' ? 'telefono' : 'telefono nuova';
    const scenario = app(`${nome} ${file.replace(/\.json$/, '')}`, `/sheet/${id}`, () => [leggiFixture(file)], { telefono: vista !== 'desktop' });
    if (vista !== 'classica') return scenario;
    return { ...scenario, prepara: () => {
        safeSetItem('pf2e-mobile-ui', 'attuale');
        scenario.prepara?.();
    } };
}

export function scenarioStampa(prefisso: string): Scenario {
    const file = fixtureCon(prefisso);
    const id = leggiFixture(file).id;
    return app(`stampa ${file.replace(/\.json$/, '')}`, `/sheet/${id}/print`, () => [leggiFixture(file)]);
}

export function scenariPagine(): Scenario[] {
    const tre = () => ['Q01-', 'Q13-', 'D-evocatore'].map(p => leggiFixture(fixtureCon(p)));
    const stregone = () => leggiFixture(fixtureCon('Q22-'));
    const percorsi = ['/', '/characters', '/sheet', '/gm/session', '/join', '/gm/monsters', '/pagina-che-non-esiste',
        ...['ancestries', 'classes', 'backgrounds', ...CONTENT_CATEGORIES].map(c => `/browse/${c}`)];
    return [
        ...percorsi.map(p => app(`pagina ${p}`, p, tre)),
        app('pagina / (telefono)', '/', tre, { telefono: true }),
        app('pagina /characters senza personaggi', '/characters', () => []),
        app('pagina /characters (telefono)', '/characters', tre, { telefono: true }),
        // The click budget groups all dock buttons together. Read each page even with zero clicks.
        ...['offense', 'actions', 'spells', 'defense', 'more', 'build', 'skills', 'initiative', 'gear', 'feats', 'about', 'pets', 'form'].map(page => {
            const hero = page === 'pets' || page === 'form' ? () => leggiFixture(fixtureCon('O3S1-druido-forma-')) : stregone;
            const id = hero().id;
            const base = app(`pagina scheda (telefono, nuova, ${page})`, `/sheet/${id}`, () => [hero()], { telefono: true });
            return { ...base,
                prepara: () => {
                    base.prepara?.();
                    if (page !== 'offense') rememberTab(id, page, 'pf2e-phone-sheet-pages');
                },
                dopo: () => {
                    if (!document.querySelector(`.phone-sheet > .mobile-tab-${page}`)) throw new Error(`Pagina telefono assente: ${page}`);
                },
                ...(page !== 'offense' && { limitiPropri: { perGruppo: 0, profondita: 1, maxClick: 0 } }),
            };
        }),
    ];
}

// ---------------------------------------------------------------------------------------------
// Modali di classe e d'archetipo, montati dal loro ospite con schede costruite dai dati
// ---------------------------------------------------------------------------------------------

function Ospite({ iniziale }: { iniziale: Character }) {
    const [character, setCharacter] = useState(iniziale);
    return createElement(ClassModalHost, { character, isOpen: true, onClose: () => undefined, onCharacterUpdate: setCharacter });
}

const umano = () => ancestries.find(a => a.name === 'Human')!.id;
const voce = (f: LoadedFeat) => ({ featId: f.rawId || f.id, level: Math.max(1, f.level), source: 'class' as const, slotType: 'class' as const });

function scheda(extra: Partial<Character>): Character {
    return recalculateCharacter({ ...createEmptyCharacter(), id: 'pg-audit', name: 'Prova dell’audit', level: 20, ancestryId: umano(), ...extra } as Character);
}

const ospite = (nome: string, build: () => Character): Scenario => {
    let memo: Character | null = null;
    const personaggio = () => (memo ??= build());
    return { nome, ignora: ['Prova dell’audit'], nodo: () => createElement(Ospite, { iniziale: personaggio() }) };
};

/** Ogni classe con tutti i suoi talenti di classe: così si aprono anche le sezioni legate a un talento. */
export function scenariClassi(): { completi: Scenario[]; specializzazioni: Scenario[] } {
    const completi: Scenario[] = [];
    const specializzazioni: Scenario[] = [];
    for (const cls of [...classes].sort((a, b) => a.name.localeCompare(b.name))) {
        const tratto = cls.name.toLowerCase();
        const talenti = () => getFeats().filter(f => f.category === 'class' && (f.traits ?? []).map(String).includes(tratto)).map(voce);
        const opzioni = (CLASS_SPECIALIZATIONS_BY_NAME[cls.name] ?? []).flatMap(t => t.options.map(o => o.id));
        completi.push(ospite(`modale di classe ${cls.name}`, () => scheda({ classId: cls.id, feats: talenti(), ...(opzioni[0] ? { classSpecializationId: opzioni[0] } : {}) })));
        for (const id of opzioni.slice(1)) {
            specializzazioni.push(ospite(`modale di classe ${cls.name} ${id}`, () => scheda({ classId: cls.id, classSpecializationId: id })));
        }
    }
    return { completi, specializzazioni };
}

export const DEDIZIONI = ['Gunslinger Dedication', 'Psychic Dedication', 'Swashbuckler Dedication', 'Thaumaturge Dedication', 'Werecreature Dedication',
    'Dragon Disciple Dedication', 'Beast Lord Dedication', 'Ghost Dedication'];

export function scenariArchetipi(): Scenario[] {
    return DEDIZIONI.map(dedizione => ospite(`modale d'archetipo ${dedizione}`, () => {
        const feats = getFeats();
        const testa = feats.find(f => f.name === dedizione)!;
        const seguito = feats.filter(f => JSON.stringify(f.prerequisites ?? '').includes(dedizione));
        // senza una classe l'ospite apre subito il modale dell'archetipo
        return scheda({ classId: '', feats: [testa, ...seguito].map(voce) });
    }));
}

/** Quante voci di meccaniche ha ogni scheda d'archetipo: se l'ospite non ne offre, lo scenario non prova nulla. */
export const vociArchetipo = (dedizione: string): number => {
    const testa = getFeats().find(f => f.name === dedizione);
    return testa ? getAvailableClassModals(scheda({ classId: '', feats: [voce(testa)] })).length : 0;
};
