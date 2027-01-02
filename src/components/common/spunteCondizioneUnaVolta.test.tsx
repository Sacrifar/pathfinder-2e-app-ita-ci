/**
 * Fuori lista del QA finale: «Specializzazione critica (bersaglio Impreparato) […] (solo se: Impreparato)».
 * La riga aggiunge da sé la condizione («solo se: …») e il segno del colpo critico: l'etichetta scritta a mano non li ripete.
 * Qui si legge il testo visibile della riga resa (senza attributi), in italiano e in inglese, per tutte le spunte con quello schema.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { ancestries } from '../../data';
import { getWeapons } from '../../data/pf2e-loader';
import { LanguageProvider } from '../../hooks/useLanguage';
import { IKON, getExemplarRollModifiers, getExemplarStrikeEffects } from '../../utils/exemplarImmanence';
import { sparkTranscend } from '../../utils/exemplarSpark';
import { setActiveLanguage } from '../../utils/defaultLanguage';
import { getRogueCriticalSpecializationModifiers } from '../../utils/rogueSneakAttack';
import { getRogueManualStrikeModifiers } from '../../utils/rogueManualTicks';
import { getSwashbucklerStrikeModifiers } from '../../utils/swashbucklerStrike';
import type { OptionalRollModifier } from '../../utils/situationalEffects';
import { applyArmedToFormula, clearArmedModifiers, setArmedModifier } from '../../utils/optionalRollStore';
import { OptionalModifierTicks } from './OptionalModifierTicks';

let stored = 'it';
// La lingua attiva è stato di modulo (con `isolate: false` può restare quella di un altro file) e vince su localStorage
beforeEach(() => { stored = 'it'; setActiveLanguage(null); vi.stubGlobal('localStorage', { getItem: () => stored, setItem: () => undefined }); });
afterEach(() => { setActiveLanguage(null); vi.unstubAllGlobals(); });

const testo = (mod: OptionalRollModifier, lang: 'it' | 'en') => {
    stored = lang;
    return renderToStaticMarkup(<LanguageProvider><OptionalModifierTicks mods={[mod]} /></LanguageProvider>)
        .replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'");
};
const volte = (s: string, parola: RegExp) => s.match(parola)?.length ?? 0;

const arma = (nome: string) => getWeapons().find(w => w.name === nome)!;
const esemplare = (ikon: string, extra: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(), level: 7, classId: getClassIdByName('Exemplar')!,
    ancestryId: ancestries.find(a => a.name === 'Human')?.id ?? '',
    exemplarIkons: { selectedIkons: [ikon, IKON.scar, IKON.sandals], activeIkon: ikon }, ...extra,
});
const spuntaEsemplare = (c: Character, nomeArma: string, id: string) =>
    getExemplarStrikeEffects(c, { ...arma(nomeArma), instanceId: 'arma', damageDice: 2 }).optional.find(m => m.id.includes(id))!;

describe('spunte sul tiro: la condizione e il «solo critico» compaiono una volta sola', () => {
    it('specializzazione critica del Ladro', () => {
        const ladro: Character = { ...createEmptyCharacter(), level: 12, classId: getClassIdByName('Rogue')!, classSpecializationId: 'racket_thief' };
        const [mod] = getRogueCriticalSpecializationModifiers(ladro, arma('Rapier'));
        const it_ = testo(mod, 'it');
        expect(it_).toContain('Specializzazione critica');
        expect(volte(it_, /impreparato/gi)).toBe(1);
        expect(volte(it_, /solo sul colpo critico/gi)).toBe(1);
        const en_ = testo(mod, 'en');
        expect(volte(en_, /off-guard/gi)).toBe(1);
        expect(volte(en_, /only on a critical hit/gi)).toBe(1);
    });

    it('Aggressore Terrificante: bersaglio Spaventato (qui la ripetizione era nel testo dell\'effetto)', () => {
        const ladro: Character = {
            ...createEmptyCharacter(), level: 12, classId: getClassIdByName('Rogue')!,
            feats: [{ featId: 'dread-striker', level: 4, source: 'class', slotType: 'class' }],
        };
        const mod = getRogueManualStrikeModifiers(ladro).find(m => m.id === 'rogue:dread-striker')!;
        expect(volte(testo(mod, 'it'), /spaventato/gi)).toBe(1);
        expect(testo(mod, 'it')).toContain('Impreparato contro i tuoi attacchi');
        expect(volte(testo(mod, 'en'), /frightened/gi)).toBe(1);
    });

    it('Fodero d\'Ombra: bersaglio Impreparato', () => {
        const mod = spuntaEsemplare(esemplare(IKON.sheath), 'Dagger', ':offguard');
        expect(volte(testo(mod, 'it'), /impreparato/gi)).toBe(1);
        expect(volte(testo(mod, 'en'), /off-guard/gi)).toBe(1);
    });

    it('Margine del Tumulo: bersaglio sotto la metà dei PF', () => {
        const mod = spuntaEsemplare(esemplare(IKON.barrow), 'Longsword', ':half');
        expect(volte(testo(mod, 'it'), /metà/gi)).toBe(1);
        expect(volte(testo(mod, 'en'), /half/gi)).toBe(1);
    });

    it('Arco Infallibile: colpo critico', () => {
        const mod = spuntaEsemplare(esemplare(IKON.bow), 'Longbow', ':crit');
        expect(volte(testo(mod, 'it'), /critico/gi)).toBe(1);
        expect(volte(testo(mod, 'en'), /critical/gi)).toBe(1);
        expect(testo(mod, 'it')).toContain('2d4 invece di 2');
    });

    it('Inquieto come la Marea: colpo critico', () => {
        const c = esemplare(IKON.scar, { exemplarEpithets: { dominion: 'restless-as-the-tide' } });
        const mod = spuntaEsemplare(c, 'Longsword', 'restless');
        expect(volte(testo(mod, 'it'), /critico/gi)).toBe(1);
        expect(volte(testo(mod, 'en'), /critical/gi)).toBe(1);
        expect(testo(mod, 'it')).toContain('da spargimento');
    });

    it('Liberarsi: il nome non ricompare dentro la condizione', () => {
        const c: Character = { ...esemplare(IKON.bands), exemplarIkons: { selectedIkons: [IKON.gaze, IKON.bands, IKON.blade], activeIkon: IKON.bands } };
        const [mod] = getExemplarRollModifiers(sparkTranscend(c));
        expect(volte(testo(mod, 'it'), /liberarsi/gi)).toBe(1);
        expect(testo(mod, 'it')).toContain('Sfuggire');
        expect(volte(testo(mod, 'en'), /break free/gi)).toBe(1);
    });

    it('nel registro dei tiri italiano le spunte toccate si leggono in italiano', () => {
        const ladro: Character = { ...createEmptyCharacter(), level: 12, classId: getClassIdByName('Rogue')!, classSpecializationId: 'racket_thief' };
        const spadaccino: Character = {
            ...createEmptyCharacter(), level: 8, classId: getClassIdByName('Swashbuckler')!,
            feats: [{ featId: 'flamboyant-cruelty', level: 8, source: 'class', slotType: 'class' }],
        };
        const registro = (mod: OptionalRollModifier) => {
            clearArmedModifiers();
            setArmedModifier(mod, true);
            const { labelSuffix } = applyArmedToFormula('damage', '1d8', [], undefined, true);
            clearArmedModifiers();
            return labelSuffix;
        };
        stored = 'it';
        const spec = registro(getRogueCriticalSpecializationModifiers(ladro, arma('Rapier'))[0]);
        expect(spec).toContain('Specializzazione critica');
        expect(spec).not.toMatch(/Critical|Specialization/);
        const crudelta = registro(getSwashbucklerStrikeModifiers(spadaccino, arma('Rapier')).find(m => m.id.includes('cruelty'))!);
        expect(crudelta).toContain('Crudeltà Sgargiante');
        expect(crudelta).not.toMatch(/conditions|Cruelty/);
    });

    it('Crudeltà Sgargiante: il numero di condizioni del bersaglio', () => {
        const spadaccino: Character = {
            ...createEmptyCharacter(), level: 8, classId: getClassIdByName('Swashbuckler')!,
            feats: [{ featId: 'flamboyant-cruelty', level: 8, source: 'class', slotType: 'class' }],
        };
        const mods = getSwashbucklerStrikeModifiers(spadaccino, arma('Rapier')).filter(m => m.id.includes('cruelty'));
        expect(mods.map(m => m.bonus)).toEqual([2, 3, 4, 5, 6]);
        for (const mod of mods) {
            expect(volte(testo(mod, 'it'), /condizioni/gi)).toBe(1);
            expect(volte(testo(mod, 'en'), /conditions/gi)).toBe(1);
        }
    });
});
