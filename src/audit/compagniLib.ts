/**
 * Pezzi comuni dell'audit «compagni» (compagni.audit.test.ts): raccolta dei difetti con chiave stabile (per causa, non per livello), PG padroni
 * realistici (PG-tipo di utils/__reference__: classe, caratteristiche, armatura vera) ai livelli chiave, confronto di due schede e resa dei componenti.
 */
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { vi } from 'vitest';
import { DiceRollerProvider } from '../hooks/useDiceRoller';
import { LanguageProvider } from '../hooks/useLanguage';
import type { Character, CharacterFeat } from '../types/character';
import { buildReference } from '../utils/__reference__/buildReference';
import type { ReferenceSpec } from '../utils/__reference__/referenceSpec';
import championSpec from '../utils/__reference__/specs/champion';
import druidSpec from '../utils/__reference__/specs/druid';
import fighterSpec from '../utils/__reference__/specs/fighter';
import rangerSpec from '../utils/__reference__/specs/ranger';
import summonerSpec from '../utils/__reference__/specs/summoner';
import wizardSpec from '../utils/__reference__/specs/wizard';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { setActiveLanguage } from '../utils/defaultLanguage';

/** Livelli chiave del PG */
export const LEVELS = [1, 4, 7, 10, 14, 20] as const;

export interface Finding { key: string; count: number; detail: string }

/** Una chiave per CAUSA: i casi che la mostrano si contano (il cricchetto confronta anche il conteggio) e se ne tengono i primi come esempio */
export class Findings {
    private readonly map = new Map<string, { count: number; samples: string[] }>();

    add(key: string, detail: string): void {
        this.accumulate(key, 1, [detail]);
    }

    private accumulate(key: string, count: number, samples: string[]): void {
        const entry = this.map.get(key) ?? { count: 0, samples: [] };
        entry.count += count;
        entry.samples.push(...samples.slice(0, Math.max(0, 6 - entry.samples.length)));
        this.map.set(key, entry);
    }

    /** Aggiunge i rilievi di `other` (tutti, o quelli che `keep` accetta) SENZA perdere i conteggi */
    merge(other: Findings, keep: (key: string) => boolean = () => true): this {
        for (const [key, v] of other.map) if (keep(key)) this.accumulate(key, v.count, v.samples);
        return this;
    }

    list(): Finding[] {
        return [...this.map.entries()]
            .map(([key, v]) => ({ key, count: v.count, detail: `${v.count} casi; es. ${v.samples.join(' | ')}` }))
            .sort((a, b) => a.key.localeCompare(b.key));
    }
}

const SPECS = {
    champion: championSpec, druid: druidSpec, fighter: fighterSpec, ranger: rangerSpec, summoner: summonerSpec, wizard: wizardSpec,
} satisfies Record<string, ReferenceSpec>;

export type MasterId = keyof typeof SPECS;
export const MASTER_IDS = Object.keys(SPECS) as MasterId[];

const cache = new Map<string, string>();

/** PG-tipo ricalcolato (copia nuova a ogni chiamata: chi lo riceve puo' modificarlo) */
export function master(id: MasterId, level: number, extra: Partial<Character> = {}): Character {
    const key = `${id}:${level}`;
    let json = cache.get(key);
    if (!json) {
        json = JSON.stringify(buildReference(SPECS[id], level));
        cache.set(key, json);
    }
    const base = JSON.parse(json) as Character;
    return Object.keys(extra).length > 0 ? recalculateCharacter({ ...base, ...extra }) : base;
}

/** Voci di talento nella forma che salva la scheda; il PG va ricalcolato da chi le aggiunge (usa `withFeats`) */
export function featEntry(featId: string, level: number, extra: Partial<CharacterFeat> = {}): CharacterFeat {
    return { featId, level, source: 'class', slotType: 'class', ...extra } as CharacterFeat;
}

export function withFeats(character: Character, feats: Array<[string, number]>): Character {
    return recalculateCharacter({ ...character, feats: [...(character.feats ?? []), ...feats.map(([id, level]) => featEntry(id, level))] });
}

/** Percorsi (con valore prima e dopo) in cui due oggetti JSON differiscono */
export function diffPaths(a: unknown, b: unknown, prefix = '', out: Array<{ path: string; before: unknown; after: unknown }> = []) {
    if (a === b) return out;
    if (a && b && typeof a === 'object' && typeof b === 'object') {
        const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
        for (const key of keys) {
            diffPaths((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key], prefix ? `${prefix}.${key}` : key, out);
        }
        return out;
    }
    out.push({ path: prefix, before: a, after: b });
    return out;
}

export type UiLanguage = 'en' | 'it';

/** Il componente come lo vede il giocatore (markup statico) nella lingua chiesta; lo stub di localStorage si toglie subito */
export function renderUi(node: ReactElement, language: UiLanguage): string {
    vi.stubGlobal('localStorage', { getItem: () => language, setItem: () => undefined, removeItem: () => undefined });
    try {
        return renderToStaticMarkup(createElement(LanguageProvider, null, createElement(DiceRollerProvider, null, node)));
    } finally {
        vi.unstubAllGlobals();
        // Il LanguageProvider registra la lingua in uno stato di modulo e nei render statici non la toglie: con isolate:false sporcherebbe gli audit dopo
        // (src/audit/setup.ts non la azzera come fa testSetup.ts)
        setActiveLanguage(null);
    }
}

/** Testo visibile del markup, con uno spazio tra i nodi */
export function visibleText(markup: string): string {
    return markup.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
}
