/**
 * Lotto J1: i nomi scritti a mano degli effetti stanno in UNA mappa (effectNamesIt.ts) letta sia dalla libreria Effetti
 * (`effectNameIt`) sia dai rimandi «Effetto: <nome>» dei testi (`parseUUIDAnnotation`): lo stesso effetto ha lo stesso nome ovunque.
 */
import { describe, expect, it } from 'vitest';
import { EFFECT_NAME_IT_OVERRIDES } from './effectNamesIt';
import { effectNameIt } from './effectLibrary';
import { parseUUIDAnnotation } from '../utils/pf2eAnnotationParser';

/** Voci che prendono VOLUTAMENTE il nome italiano di un'altra entità (la fonte dell'effetto o un'azione/tratto con lo stesso nome). */
const OMONIMIA_VOLUTA = new Set<string>([
    'Hand Chords', // Zampogna a Mantice = oggetto Bellows Pipes (l'effetto è l'attivazione)
    'Overconfident Facade', // Piuma della Baldanza Infondata = oggetto Feather of Unfounded Bravado
    'Rally the Troops', // Vittoria Radiante = oggetto Radiant Victory
    'Ride Them Down!', // Lancia del Comandante di Cavalleria = oggetto Cavalry Commander's Lance
    'Phenom Verve', // Slancio del Prodigio = talento Phenom's Verve (grafia senza apostrofo)
    'Show Off', // Mostrarsi = talento Show-Off (grafia senza trattino)
    'Dedication of the Five', // Dedizione ai Cinque = talento Dedication to the Five
]);

const rimando =(nome: string): string => parseUUIDAnnotation(`Compendium.pf2e.equipment-effects.Item.Effect: ${nome}`, 'it');

describe('mappa unica dei nomi degli effetti', () => {
    it('ogni voce della mappa esce uguale nella libreria e nei rimandi', () => {
        const diversi: string[] = [];
        for (const [en, it] of Object.entries(EFFECT_NAME_IT_OVERRIDES)) {
            if (effectNameIt({ name: en, category: 'item' }) !== it) diversi.push(`libreria ${en}`);
            if (rimando(en) !== it) diversi.push(`rimando ${en}`);
        }
        expect(diversi).toEqual([]);
    });

    it('nessun nome della mappa coincide con il nome italiano di un talento/incantesimo/oggetto/azione DIVERSO dalla sua fonte', async () => {
        const { contentTranslationFiles, loadContentTranslations } = await import('./i18n');
        await loadContentTranslations();
        const pulisci = (s: string): string => s.replace(/\s*\(.*\)$/, '').replace(/^The /, '').replace(/[’']/g, '').toLowerCase();
        const perNomeIt = new Map<string, Set<string>>();
        for (const cat of ['feat', 'spell', 'equipment', 'action', 'background'] as const) {
            for (const [en, it] of Object.entries(contentTranslationFiles[cat].names)) {
                if (typeof it !== 'string' || /^[A-Za-z0-9]{16}$/.test(en)) continue;
                const k = it.toLowerCase();
                (perNomeIt.get(k) ?? perNomeIt.set(k, new Set()).get(k)!).add(pulisci(en));
            }
        }
        const omonimi: string[] = [];
        for (const [en, it] of Object.entries(EFFECT_NAME_IT_OVERRIDES)) {
            if (OMONIMIA_VOLUTA.has(en)) continue;
            const fonti = perNomeIt.get(it.toLowerCase());
            if (fonti && ![...fonti].some(f => f === pulisci(en) || pulisci(en).startsWith(f) || f.startsWith(pulisci(en)))) omonimi.push(`${en} → ${it} (= ${[...fonti].join(', ')})`);
        }
        expect(omonimi).toEqual([]);
    });

    it('«Thunder Dance» e «Song of Soothing» non prendono i nomi dei talenti Dance of Thunder e Soothing Song', () => {
        expect(EFFECT_NAME_IT_OVERRIDES['Thunder Dance']).toBe('Danza Tonante');
        expect(EFFECT_NAME_IT_OVERRIDES['Song of Soothing']).toBe('Canzone Lenitiva');
    });

    it('i nomi che prima restavano inglesi nei rimandi ora escono tradotti', () => {
        expect(rimando('Ride Them Down!')).toBe('Lancia del Comandante di Cavalleria');
        expect(rimando('Rainbow Vinegar Weakness')).toBe('Aceto Arcobaleno (Debolezza)');
        expect(rimando('Sepulchral Drain')).toBe('Drenaggio Sepolcrale');
        expect(rimando('Phenom Verve')).toBe('Slancio del Prodigio');
    });
});
