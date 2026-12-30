/**
 * QA giro L: nel pannello Azioni la voce «Double Spellstrike» restava inglese (mancava in actions.it.json).
 * Ogni azione con «Spellstrike» nel nome ha ora un nome italiano «Colpo Magico».
 * (Le righe del tab Armi sono provate in `utils/magusStudyStrikes.test.ts`.)
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getActions } from './pf2e-loader';
import { classFeatureNamesIt } from './classFeatureNamesIt';
import { getAllHybridStudies } from '../utils/magusHybridStudy';
import { iconCatalog } from '../icons/names';
import { actionNameTranslations } from './translations';

/** Lo stesso nome che mostra ActionsPanel in italiano. */
const italianActionName = (a: { name: string; nameIt?: string }): string => actionNameTranslations[a.name] || a.nameIt || a.name;

describe('Magus: nomi italiani delle azioni (QA giro L)', () => {
    it('ogni azione con «Spellstrike» nel nome ha un nome italiano «Colpo Magico»', () => {
        const actions = getActions().filter(a => /Spellstrike/.test(a.name));
        expect(actions.length).toBeGreaterThan(0);
        for (const action of actions) {
            expect(italianActionName(action), action.name).toMatch(/Colpo Magico/);
        }
        expect(italianActionName(actions.find(a => a.name === 'Double Spellstrike')!)).toBe('Doppio Colpo Magico');
    });

    /**
     * QA insieme F-17: «Firmamento Aloof» e «Ombra Ridens» erano mezzi in inglese / in latino. Rese proposte (da approvare):
     * Aloof Firmament = Firmamento Distaccato, Laughing Shadow = Ombra Ridente (come già scrive feats.it.json: «ombra ridente»).
     */
    it('QA insieme F-17: gli Studi del Magus hanno un nome tutto italiano, uguale in ogni fonte', () => {
        const attesi: Record<string, string> = {
            'Aloof Firmament': 'Firmamento Distaccato',
            'Inexorable Iron': 'Ferro Inesorabile',
            'Laughing Shadow': 'Ombra Ridente',
            'Resurgent Maelstrom': 'Maelstrom Resurgente',
            'Sparkling Targe': 'Rinforziatore Scintillante',
            'Starlit Span': 'Campitura Stellata',
            'Twisting Tree': 'Albero Tortuoso',
        };
        for (const [en, it] of Object.entries(attesi)) expect(classFeatureNamesIt[en], en).toBe(it);
        // anche le etichette delle icone (src/icons/names.ts) usano i nomi approvati
        const icone: Record<string, string> = {
            'aloof-firmament': 'Firmamento Distaccato', 'laughing-shadow': 'Ombra Ridente', 'inexorable-iron': 'Ferro Inesorabile',
            'resurgent-maelstrom': 'Maelstrom Resurgente', 'sparkling-targe': 'Rinforziatore Scintillante', 'starlit-span': 'Campitura Stellata',
            'twisting-tree': 'Albero Tortuoso', 'unfurling-brocade': 'Vestito Srotolante', 'twofold-tine': 'Doppia Punta', 'hybrid-study': 'Studio Ibrido',
            'volatile-spark': 'Scintilla Volatile',
        };
        for (const [slug, label] of Object.entries(icone)) expect((iconCatalog as Record<string, { label: string }>)[slug].label, slug).toBe(label);
        const studi = getAllHybridStudies();
        expect(studi.length).toBeGreaterThanOrEqual(7);
        for (const studio of studi) {
            if (attesi[studio.name]) expect(studio.nameIt, studio.name).toBe(attesi[studio.name]);
        }
    });

    it('QA insieme F-17: «Aloof» e «Ridens» non restano in nessun testo italiano o nome di modulo', () => {
        const trovati: string[] = [];
        const scan = (dir: string): void => {
            for (const entry of readdirSync(join(process.cwd(), dir), { withFileTypes: true })) {
                const path = `${dir}/${entry.name}`;
                if (entry.isDirectory()) { if (entry.name !== 'pf2e' && entry.name !== 'generated') scan(path); continue; }
                if (!/\.(ts|tsx|json)$/.test(entry.name) || /\.test\.tsx?$/.test(entry.name) || path.includes('/audit/')) continue;
                // Solo alias di ricerca: gli studi vengono mostrati sempre con il nome attuale.
                if (path === 'src/data/formerCatalogNames.ts') continue;
                const text = readFileSync(join(process.cwd(), path), 'utf8');
                // le chiavi inglesi («'Aloof Firmament': …», «Item.Aloof Firmament]») e le descrizioni inglesi restano; conta il testo italiano
                const italiano = text.replace(/Item\.(?:Aloof Firmament|Laughing Shadow)\]/g, '').replace(/['"]Aloof Firmament['"]\s*[:,]/g, '').replace(/name:\s*'Aloof Firmament'/g, '');
                if (/Firmamento Aloof|Ombra Ridens|\bRidens\b/.test(italiano)) trovati.push(path);
            }
        };
        scan('src/data');
        scan('src/utils');
        scan('src/components');
        scan('src/i18n');
        expect(trovati).toEqual([]);
    });
});
