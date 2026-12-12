// QA n260 basso 6: i titoli delle finestre cambiavano aspetto secondo quali finestre erano state aperte
// prima, perché `.section-title` e le classi sorelle avevano regole globali in 20 CSS caricati col modale.
// Il CSS dei modali non si calcola in jsdom: si controllano i selettori di tutti i file di src/styles.
import { readFileSync, readdirSync } from 'node:fs';
import { posix, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const STYLES = resolve(__dirname, '../../styles');

/** Classi del riquadro del compagno (ClassCompanionPanel, in Druido, Ranger, Campione e Comandante). */
const PANEL = ['companion-tab', 'companion-stats', 'no-companion', 'companion-attacks', 'companion-abilities', 'attack-item', 'ability-badge'];

/** Classi usate con lo stesso nome da più finestre. */
const SHARED = new RegExp(`\\.(section-title|subsection-title|class-description|class-info|filter-group|${PANEL.join('|')})(?![\\w-])`);

/** La sola regola di base globale ammessa (docs/CSS-MAPPA.md). */
const BASE: Record<string, string[]> = { 'components.css': ['.section-title'] };

/** Contenitori ammessi oltre a quello del modale che dà il nome al file. */
const OTHER_ROOTS: Record<string, string[]> = {
    'desktop.css': ['dragonet-breath-card'],
    'exemplar-modal.css': ['ikons-filters'],
    'mobile-character-sheet.css': ['mobile-sheet-content'],
};

/** `x-modal.css` → classe del contenitore di XModal (RangerModal non ha un `-content`). */
const modalRoot = (file: string): string | null => {
    if (!file.endsWith('-modal.css')) return null;
    const name = file.slice(0, -'.css'.length);
    return name === 'ranger-modal' ? name : `${name}-content`;
};

/** Divide un elenco di selettori sulle virgole fuori dalle parentesi. */
const splitSelectors = (list: string): string[] => {
    const parts: string[] = [];
    let depth = 0;
    let current = '';
    for (const c of list) {
        if (c === '(') depth++;
        if (c === ')') depth--;
        if (c === ',' && depth === 0) {
            parts.push(current);
            current = '';
        } else current += c;
    }
    return [...parts, current].map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
};

/** Selettori (anche dentro le media query) che nominano una classe condivisa, file per file. */
const found = readdirSync(STYLES).filter(f => f.endsWith('.css')).flatMap(file => {
    const css = readFileSync(resolve(STYLES, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    return [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)]
        .flatMap(m => splitSelectors(m[1]))
        .filter(selector => SHARED.test(selector))
        .map(selector => ({ file, selector }));
});

const rootsOf = (file: string): string[] => [modalRoot(file), ...(OTHER_ROOTS[file] ?? [])].filter((r): r is string => !!r);

/** Il selettore comincia dal contenitore, scritto `.radice ` o `:where(.radice) ` (stessa specificità di prima). */
const startsInside = (selector: string, root: string): boolean =>
    selector.startsWith(`.${root} `) || selector.startsWith(`:where(.${root}) `);

describe('classi condivise tra le finestre (.section-title e sorelle)', () => {
    it('ogni regola è limitata al contenitore del suo modale', () => {
        const unscoped = found
            .filter(({ file, selector }) => !BASE[file]?.includes(selector))
            .filter(({ file, selector }) => !rootsOf(file).some(root => startsInside(selector, root)))
            .map(({ file, selector }) => `${file}: ${selector}`);
        expect(unscoped).toEqual([]);
    });

    // Ogni finestra e ogni carta che disegna un titolo deve avere una regola propria: senza, prende
    // l'h2/h3/h4 globale (o, prima di questo test, lo stile di un'altra finestra).
    it('chi usa .section-title o .subsection-title ha una regola nel proprio contenitore', () => {
        const styled = (file: string, root: string, name: string): boolean =>
            found.some(r => r.file === file && startsInside(r.selector, root) && r.selector.endsWith(`.${name}`));
        const sources = readdirSync(__dirname).filter(f => f.endsWith('.tsx') && !f.includes('.test.'))
            .map(f => [f, readFileSync(resolve(__dirname, f), 'utf8')] as const);
        // il compagno di classe vive dentro la finestra che lo monta
        const companion = sources.find(([f]) => f === 'ClassCompanionPanel.tsx')![1];
        const missing = sources.flatMap(([component, source]) => {
            const css = source.match(/styles\/([\w-]+-modal\.css)'/)?.[1];
            if (!css) return [];
            const drawn = source.includes('<ClassCompanionPanel') ? source + companion : source;
            return ['section-title', 'subsection-title']
                .filter(name => new RegExp(`className="${name}"`).test(drawn) && !styled(css, modalRoot(css)!, name))
                .map(name => `${component}: .${name}`);
        });
        expect(missing).toEqual([]);
        expect(styled('desktop.css', 'dragonet-breath-card', 'subsection-title')).toBe(true);
    });

    it('il contenitore di ogni modale esiste davvero nel componente che importa il CSS', () => {
        const sources = readdirSync(__dirname).filter(f => f.endsWith('.tsx') && !f.includes('.test.'))
            .map(f => readFileSync(resolve(__dirname, f), 'utf8'));
        const files = [...new Set(found.map(r => r.file))].filter(f => modalRoot(f));
        expect(files.length).toBeGreaterThan(15);
        const broken = files.filter(file => {
            const root = modalRoot(file)!;
            return !sources.some(s => s.includes(`styles/${file}'`)
                && new RegExp(`className=["\`][^"\`]*(?<![\\w-])${root}(?![\\w-])`).test(s));
        });
        expect(broken).toEqual([]);
    });

    // Senza regole proprie il riquadro del compagno c'era o no secondo le finestre aperte prima.
    const owners = readdirSync(__dirname).filter(f => f.endsWith('Modal.tsx'))
        .map(f => readFileSync(resolve(__dirname, f), 'utf8'))
        .filter(source => source.includes('<ClassCompanionPanel'))
        .map(source => source.match(/styles\/([\w-]+-modal\.css)'/)![1]);

    it.each(owners)('%s: il riquadro del compagno ha regole proprie', file => {
        const css = readFileSync(resolve(STYLES, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const selectors = [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap(m => splitSelectors(m[1]));
        const missing = ['companion-stats', 'no-companion', 'companion-attacks', 'companion-abilities', 'attack-item', 'ability-badge', 'companion-stats .stats-grid']
            .filter(cls => !selectors.some(s => s.endsWith(`.${cls}`) && startsInside(s, modalRoot(file)!)));
        expect(missing).toEqual([]);
    });

    it('il pannello del compagno è montato in quattro finestre', () => {
        expect(owners.sort()).toEqual(['champion-modal.css', 'commander-modal.css', 'druid-modal.css', 'ranger-modal.css']);
    });

    // `.stat-*` le disegnano molte finestre, ognuna con regole sue: quelle di Druido e Ranger
    // vestono solo il compagno e non devono uscire dalla finestra.
    it.each(['druid-modal.css', 'ranger-modal.css'])('%s: le regole .stat-* restano nella finestra', file => {
        const css = readFileSync(resolve(STYLES, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const unscoped = [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)]
            .flatMap(m => splitSelectors(m[1]))
            .filter(s => /\.(stats?-grid|stat-item|stat-label|stat-value)(?![\w-])/.test(s) && !startsInside(s, modalRoot(file)!));
        expect(unscoped).toEqual([]);
    });

    // Un CSS caricato alla prima apertura della finestra non può vestire nulla fuori da essa: altrimenti
    // l'aspetto cambia secondo le finestre aperte prima.
    // Caricati con la scheda (barrel desktop/index.ts): valgono sempre uguali, qualunque finestra si apra
    const withSheet = ['custom-item', 'custom-pack', 'dragon-disciple', 'ghost', 'gunslinger-archetype', 'plan-choice',
        'psychic-archetype', 'swashbuckler-archetype', 'thaumaturge-archetype', 'werecreature-archetype'].map(n => `${n}-modal.css`);

    /** Per ogni CSS di finestra aperta a richiesta, i selettori che non partono dal contenitore. */
    const outsideContainer = new Map(readdirSync(STYLES)
        .filter(f => f.endsWith('-modal.css') && !withSheet.includes(f))
        .map(file => {
            const css = readFileSync(resolve(STYLES, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
                .replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
            const root = modalRoot(file)!;
            const fromRoot = new RegExp(`^(\\.${root}|:where\\(\\.${root}\\))(?![\\w-])`);
            const selectors = [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)]
                .flatMap(m => splitSelectors(m[1]))
                .filter(s => !fromRoot.test(s));
            return [file, selectors] as const;
        }));

    // Quanti selettori fuori contenitore c'erano il giorno della guardia: il tetto si può solo abbassare.
    // Una regola nuova parte dal contenitore: `:where(.x-modal-content) .classe`.
    const CEILING: Record<string, number> = Object.fromEntries(Object.entries({
        alchemist: 138, animist: 83, barbarian: 70, 'beast-lord': 22, champion: 56, cleric: 33, commander: 47,
        'crafting-formula': 22, druid: 52, exemplar: 76, fighter: 32, guardian: 40, gunslinger: 19, inventor: 48,
        investigator: 57, kineticist: 7, 'language-picker': 24, magus: 83, monk: 81, necromancer: 13, oracle: 66,
        psychic: 59, ranger: 32, rest: 23, rogue: 46, runesmith: 23, sorcerer: 47, summoner: 46, swashbuckler: 31,
        thaumaturge: 89, witch: 115, wizard: 56,
    }).map(([name, n]) => [`${name}-modal.css`, n]));

    it('nei CSS delle finestre i selettori fuori contenitore non aumentano', () => {
        const counts = Object.fromEntries([...outsideContainer].map(([file, s]) => [file, s.length]).filter(([, n]) => n));
        expect(counts, 'di più: parti dal contenitore; di meno: abbassa il tetto').toEqual(CEILING);
    });

    /** Un selettore fuori contenitore ammesso anche se può colpire fuori dalla finestra: scrivere il motivo. */
    const ALLOWED_OUTSIDE: Record<string, string> = {};

    const SRC = resolve(__dirname, '../..');
    const walk = (dir: string): string[] => readdirSync(resolve(SRC, dir), { withFileTypes: true }).flatMap(e => {
        const path = dir ? `${dir}/${e.name}` : e.name;
        if (e.isDirectory()) return ['pf2e', 'generated', 'audit', 'i18n', 'custom-items'].includes(e.name) ? [] : walk(path);
        return /\.tsx?$/.test(path) && !path.includes('.test.') ? [path] : [];
    });
    const sources = new Map(walk('').map(f => [f, readFileSync(resolve(SRC, f), 'utf8')]));
    /** Le classi scritte nei className (e `class="…"` nell'HTML composto a stringa) di ogni sorgente. */
    const drawn = new Map([...sources].map(([f, source]) => {
        const classes = new Set<string>();
        for (const m of source.matchAll(/[cC]lass(?:Name|name)?=/g)) {
            const start = m.index! + m[0].length;
            let end = start;
            if (source[start] === '"') end = source.indexOf('"', start + 1);
            else for (let depth = 0; end < source.length; end++) {
                if (source[end] === '{') depth++;
                if (source[end] === '}' && --depth === 0) break;
            }
            const chunk = source.slice(start, end + 1);
            const literals = [
                // anche quelli dentro `${x ? 'has' : 'missing'}`
                ...[...chunk.matchAll(/"([^"]*)"|'([^']*)'/g)].map(s => s[1] ?? s[2]),
                // e le parti fisse dei template
                ...[...chunk.replace(/\$\{[^{}]*\}/g, ' ').matchAll(/`([^`]*)`/g)].map(s => s[1]),
            ];
            for (const c of literals.flatMap(s => s.split(/\s+/))) classes.add(c);
        }
        return [f, classes];
    }));
    /** Il selettore non colpisce fuori se almeno una delle classi che richiede lì non è mai disegnata. */
    const canHit = (selector: string, outside: Set<string>): boolean => {
        // `:has(.x)` chiede che .x ci sia; `:not`/`:is` non restringono con certezza
        const needed = [...selector.replace(/:(?:not|is|where)\([^()]*\)|\[[^\]]*\]/g, ' ').matchAll(/\.([A-Za-z][\w-]*)/g)];
        // senza classi (elemento nudo) colpisce ovunque
        return needed.every(m => outside.has(m[1]));
    };

    it('nessun selettore fuori contenitore può colpire elementi disegnati fuori dalla sua finestra', () => {
        const target = (from: string, spec: string): string | undefined => {
            const path = posix.join(posix.dirname(from), spec);
            return [`${path}.tsx`, `${path}.ts`, `${path}/index.tsx`, `${path}/index.ts`].find(c => sources.has(c));
        };
        const isBarrel = (f: string) => /\/(index|lazyComponents)\.ts$/.test(f);
        /** Nomi esportati da un barrel → file. */
        const barrel = (f: string): Map<string, string | undefined> => new Map([
            ...[...sources.get(f)!.matchAll(/export\s*\{([^}]*)\}\s*from\s*'(\.[^']+)'/g)]
                .flatMap(m => m[1].split(',').map(n => [n.trim().split(/\s+as\s+/).pop()!, target(f, m[2])] as const)),
            ...[...sources.get(f)!.matchAll(/export const (\w+) = lazy\(\(\) => import\('(\.[^']+)'\)/g)]
                .map(m => [m[1], target(f, m[2])] as const),
        ]);
        const imports = new Map([...sources].map(([f, source]) => [f,
            [...source.matchAll(/import\s+(?!type\b)([^;'"]*?)\s+from\s+'(\.[^']+)'|import\(\s*'(\.[^']+)'\s*\)/g)].flatMap(m => {
                const t = target(f, m[2] ?? m[3]);
                if (!t) return [];
                if (!isBarrel(t)) return [t];
                const names = barrel(t);
                return (m[1] ?? '').replace(/[{}]/g, '').split(',')
                    .map(n => names.get(n.trim().split(/\s+as\s+/)[0])).filter((x): x is string => !!x);
            })]));
        const importers = new Map<string, string[]>();
        for (const [f, list] of imports) {
            if (isBarrel(f)) continue;
            for (const d of list) importers.set(d, [...(importers.get(d) ?? []), f]);
        }
        /** La finestra è chi importa il CSS più ciò che solo lei importa: DetailModal e simili sono di tutti. */
        const drawnOutside = (file: string): Set<string> => {
            const own = new Set([...sources].filter(([, s]) => s.includes(`styles/${file}'`)).map(([f]) => f));
            expect(own.size, `chi importa ${file}`).toBeGreaterThan(0);
            for (let size = 0; size !== own.size;) {
                size = own.size;
                for (const f of [...own]) {
                    for (const d of imports.get(f)!) if (importers.get(d)!.every(i => own.has(i))) own.add(d);
                }
            }
            return new Set([...drawn].filter(([f]) => !own.has(f)).flatMap(([, classes]) => [...classes]));
        };
        const hits = [...outsideContainer].filter(([, selectors]) => selectors.length).flatMap(([file, selectors]) => {
            const outside = drawnOutside(file);
            return selectors.filter(selector => canHit(selector, outside)).map(selector => `${file}: ${selector}`);
        });
        expect(hits.filter(h => !ALLOWED_OUTSIDE[h])).toEqual([]);
        // un'eccezione che non serve più va tolta
        expect(Object.keys(ALLOWED_OUTSIDE).filter(h => !hits.includes(h))).toEqual([]);
    });

    // custom-pack-modal.css arriva con l'editor degli effetti anche dove il pacchetto non è aperto (pannello GM):
    // ogni suo selettore deve chiedere una classe che disegnano solo gli editor personalizzati.
    it('custom-pack-modal.css non può colpire nulla fuori dagli editor personalizzati', () => {
        const editors = /^components\/desktop\/(Custom(?!Slots)\w+|BuffBrowser)\.tsx$/;
        const outside = new Set([...drawn].filter(([f]) => !editors.test(f)).flatMap(([, classes]) => [...classes]));
        const css = readFileSync(resolve(STYLES, 'custom-pack-modal.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
            .replace(/@media[^{]*\{/g, '');
        const selectors = [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap(m => splitSelectors(m[1]));
        expect(selectors.length).toBeGreaterThan(50);
        expect(selectors.filter(selector => canHit(selector, outside))).toEqual([]);
    });

    // Un `.btn-secondary` globale in un CSS di finestra veste i bottoni secondari di tutta la scheda
    // (bianco su #3498db, 3,15:1, nel piede degli altri dettagli).
    it('nessun CSS ridefinisce .btn-secondary per tutta l\'app', () => {
        const bare = /^(button)?\.btn-secondary(::?[\w-]+(\([^()]*\))?)*$/;
        const global = readdirSync(STYLES).filter(f => f.endsWith('.css') && f !== 'components.css').flatMap(file => {
            const css = readFileSync(resolve(STYLES, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
            // i CSS caricati con la scheda e quelli d'archetipo: valgono solo dentro il proprio contenitore
            const archetype = withSheet.includes(file) || file.endsWith('-archetype-modal.css');
            return [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)]
                .flatMap(m => splitSelectors(m[1]))
                .filter(s => /\.btn-secondary(?![\w-])/.test(s))
                .filter(s => bare.test(s) || (archetype && !startsInside(s, modalRoot(file)!)))
                .map(s => `${file}: ${s}`);
        });
        expect(global).toEqual([]);
    });

    // La maggior parte dei bottoni secondari non ha `.btn`: senza questa regola restano senza imbottitura.
    it('components.css dà la forma ai bottoni secondari senza .btn', () => {
        const css = readFileSync(resolve(STYLES, 'components.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const body = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
            .find(m => splitSelectors(m[1]).includes('.btn-secondary:where(:not(.btn))'))?.[2];
        expect(body).toMatch(/(^|;)\s*padding\s*:\s*8px 16px/);
        expect(body).toMatch(/(^|;)\s*border-radius\s*:\s*4px/);
    });

    // Colori fissi sotto 4,5:1 sul fondo scuro di queste finestre (Comandante, titolo: 1,6:1).
    // I sottotitoli dentro i riquadri chiari di Comandante e Animista restano col loro colore scuro.
    it.each([
        ['commander-modal.css', ':where(.commander-modal-content) .section-title', 'var(--desktop-text)'],
        ['commander-modal.css', ':where(.commander-modal-content) .class-description', 'var(--desktop-text-secondary)'],
        ['commander-modal.css', ':where(.commander-modal-content) .banner-management .subsection-title', 'var(--desktop-text)'],
        ['commander-modal.css', ':where(.commander-modal-content) .companion-stats .subsection-title', 'var(--desktop-text)'],
        ['commander-modal.css', '.banner-description', 'var(--desktop-text-secondary)'],
        ['animist-modal.css', ':where(.animist-modal-content) .section-title', 'var(--desktop-text)'],
        // `>`: dentro .practice-management ci sono riquadri bianchi con i loro sottotitoli
        ['animist-modal.css', ':where(.animist-modal-content) .practice-management > .subsection-title', 'var(--desktop-text)'],
        ['animist-modal.css', ':where(.animist-modal-content) .feats-list > .subsection-title', 'var(--desktop-text)'],
        ['animist-modal.css', ':where(.animist-modal-content) .practice-management > .practice-description', 'var(--desktop-text-secondary)'],
        ['werecreature-archetype-modal.css', ':where(.werecreature-archetype-modal-content) .subsection-title', 'var(--desktop-text)'],
        ['psychic-archetype-modal.css', ':where(.psychic-archetype-modal-content) .section-title', 'var(--desktop-text)'],
        ['psychic-archetype-modal.css', ':where(.psychic-archetype-modal-content) .subsection-title', 'var(--desktop-text)'],
        ['swashbuckler-archetype-modal.css', ':where(.swashbuckler-archetype-modal-content) .section-title', 'var(--desktop-text)'],
        ['swashbuckler-archetype-modal.css', ':where(.swashbuckler-archetype-modal-content) .subsection-title', 'var(--desktop-text)'],
        ['gunslinger-archetype-modal.css', ':where(.gunslinger-archetype-modal-content) .section-title', 'var(--desktop-text)'],
        ['inventor-modal.css', ':where(.inventor-modal-content) .section-title', 'var(--desktop-text)'],
        ['summoner-modal.css', ':where(.summoner-modal-content) .subsection-title', 'var(--desktop-text)'],
        ['thaumaturge-archetype-modal.css', ':where(.thaumaturge-archetype-modal-content) .subsection-title', 'var(--desktop-text)'],
    ])('%s: %s è leggibile sul fondo scuro', (file, selector, color) => {
        const css = readFileSync(resolve(STYLES, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const colors = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
            .filter(m => splitSelectors(m[1]).includes(selector))
            .flatMap(m => [...m[2].matchAll(/(?:^|;)\s*color\s*:\s*([^;]+)/g)].map(c => c[1].trim()));
        expect(colors.at(-1)).toBe(color);
    });

    // Riquadri colorati con testo bianco: il fondo deve reggere 4,5:1 su ogni estremo della sfumatura.
    // Qi del Monaco: sopra ci sono due veli bianchi al 10% (≈19%) e la descrizione ha opacity 0,9.
    it.each([
        ['magus-modal.css', '.spellstrike-overview', 0, 1],
        ['magus-modal.css', '.spellstrike-section', 0, 1],
        ['monk-modal.css', '.ki-section', 0.19, 0.9],
        // QA n262: le sfumature chiare arrivavano a 4,2:1 (Animista) e 3,7:1 (posizione del Monaco, etichette al 90%)
        ['animist-modal.css', '.animist-tab.active', 0, 1],
        ['animist-modal.css', '.apparitions-counter', 0, 1],
        ['animist-modal.css', '.practice-selected-badge', 0, 1],
        ['animist-modal.css', '.toggle-btn.active', 0, 1],
        ['monk-modal.css', ':where(.monk-modal-content) .stance-info', 0, 0.9],
        // linguette attive e forma scelta delle finestre d'archetipo (2,5-3,6:1)
        ['gunslinger-archetype-modal.css', '.gunslinger-archetype-tab.active', 0, 1],
        ['psychic-archetype-modal.css', '.psychic-archetype-tab.active', 0, 1],
        ['swashbuckler-archetype-modal.css', '.swashbuckler-archetype-tab.active', 0, 1],
        ['thaumaturge-archetype-modal.css', '.thaumaturge-archetype-tab.active', 0, 1],
        ['werecreature-archetype-modal.css', '.werecreature-archetype-tab.active', 0, 1],
        ['werecreature-archetype-modal.css', '.form-btn.active', 0, 1],
        // Esemplare (3,7:1) e Guardiano (4,49:1, e al passaggio ancora meno)
        ['exemplar-modal.css', '.exemplar-tab', 0, 1],
        ['exemplar-modal.css', '.exemplar-tab:hover', 0, 1],
        ['exemplar-modal.css', '.exemplar-tab.active', 0, 1],
        ['exemplar-modal.css', '.ikon-active-badge', 0, 1],
        ['exemplar-modal.css', '.ikons-counter', 0, 1],
        ['exemplar-modal.css', '.ikon-selectable.active', 0, 1],
        ['guardian-modal.css', '.guardian-tab.active', 0, 1],
        ['guardian-modal.css', ':where(.guardian-modal-content) .btn-secondary', 0, 1],
        ['guardian-modal.css', ':where(.guardian-modal-content) .btn-secondary:hover', 0, 1],
    ])('%s: il bianco si legge su %s', (file, selector, veil, opacity) => {
        const css = readFileSync(resolve(STYLES, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const body = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find(m => splitSelectors(m[1]).includes(selector))![2];
        const stops = [...body.match(/background:([^;]+)/)![1].matchAll(/#([0-9a-f]{6})/gi)]
            .map(m => [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)));
        expect(stops.length).toBeGreaterThan(0);
        const towardsWhite = (rgb: number[], alpha: number) => rgb.map(c => c + (255 - c) * alpha);
        const luminance = (rgb: number[]) => rgb
            .map(c => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4))
            .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
        for (const stop of stops) {
            const bg = towardsWhite(stop, veil);
            const ratio = (luminance(towardsWhite(bg, opacity)) + 0.05) / (luminance(bg) + 0.05);
            expect(ratio, `${selector} ${stop.join(',')}`).toBeGreaterThanOrEqual(4.5);
        }
    });

    // Le regole «di riparo» dal vecchio globale azzurro non servono più: un colore solo per i secondari
    it.each([...owners, 'fighter-modal.css', 'magus-modal.css'])('%s: i secondari tengono il colore della base', file => {
        const css = readFileSync(resolve(STYLES, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const own = [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)]
            .flatMap(m => splitSelectors(m[1]))
            .filter(s => s.startsWith(`.${modalRoot(file)} `) && /\.btn-secondary(?![\w-])/.test(s));
        expect(own).toEqual([]);
    });

    // Riquadro del compagno. File, selettore del testo, selettore che dà il fondo.
    // L'etichetta del Druido deve battere `.stat-item .stat-label` di desktop.css, che la fa grigia (3,3:1).
    it.each([
        ['druid-modal.css', '.druid-modal-content .stat-item .stat-label', ':where(.druid-modal-content) .stat-item'],
        ['druid-modal.css', ':where(.druid-modal-content) .stat-value', ':where(.druid-modal-content) .stat-item'],
        ['druid-modal.css', ':where(.druid-modal-content) .ability-badge', ':where(.druid-modal-content) .ability-badge'],
        // QA n261: menu e tendine bianco su bianco, contatori, linguette, etichette e distintivi
        ...[
            ['commander-modal.css', ':where(.commander-modal-content) .filter-group select', ':where(.commander-modal-content) .filter-group select option'],
            ['animist-modal.css', '.familiar-selection select', ':where(.animist-modal-content) .familiar-selection select option'],
        ].flatMap(([file, select, option]) => [[file, select, select], [file, option, option]]),
        ['tactics-panel.css', '.tactics-panel .no-tactics', 'var(--desktop-card)'],
        ['commander-modal.css', '.commander-tab .badge', '.commander-tab .badge'],
        // fondo del dettaglio: il più chiaro dei fondi scuri del tema
        ['magus-modal.css', '.magus-tab', 'var(--desktop-card)'],
        ['magus-modal.css', '.magus-tab:hover', 'var(--desktop-card)'],
        ['magus-modal.css', '.magus-tab.active', 'var(--desktop-card)'],
        // l'estremo chiaro della sfumatura di .study-info
        ['magus-modal.css', '.magus-modal-content .study-stat .stat-label', '#9c27b0'],
        // QA n262: contatori delle linguette, «Selezionato», «Attiva», tratti delle armi
        ['animist-modal.css', '.animist-tab .badge', '.animist-tab .badge'],
        ['magus-modal.css', ':where(.magus-modal-content) .study-active-badge', ':where(.magus-modal-content) .study-active-badge'],
        ['monk-modal.css', ':where(.monk-modal-content) .stance-active-badge', ':where(.monk-modal-content) .stance-active-badge'],
        ['monk-modal.css', ':where(.monk-modal-content) .weapon-card .trait-badge', ':where(.monk-modal-content) .weapon-card'],
        // QA n262, resto delle finestre di Animista e Monaco
        ['animist-modal.css', '.no-apparitions', '#ffffff'],
        ['animist-modal.css', '.no-lore', '#ffffff'],
        ['animist-modal.css', '.apparition-primary-badge', '#ff9500'],
        ['animist-modal.css', '.set-primary-btn', '#ff9500'],
        ['animist-modal.css', '.vessel-name', '#ffd4f8'],
        ['animist-modal.css', '.familiar-status', '#d4ffd4'],
        // riquadri chiari: il testo senza colore proprio (icone, «Abilità di Conoscenza:», scelta nel piano)
        ...['.apparition-card', '.apparition-item', '.vessel-spell-card', '.eternal-guide-section']
            .map(box => ['animist-modal.css', `:where(.animist-modal-content) ${box}`, '#e8e4ff']),
        // il secondario di tutta l'app («Annulla» nel piede dei dettagli) e quello dello Spadaccino archetipo
        ...['', ':hover'].map(state => ['components.css', '.btn-secondary', `.btn-secondary${state}`]),
        ...['', ':hover:not(:disabled)'].map(state => ['swashbuckler-archetype-modal.css',
            ':where(.swashbuckler-archetype-modal-content) .btn-secondary',
            `:where(.swashbuckler-archetype-modal-content) .btn-secondary${state}`]),
        // Discepolo del Drago: riquadri chiari col bianco ereditato (1,1:1) e righe dei talenti coi colori degli altri archetipi
        ...[':where(.dragon-disciple-modal) .feat-item', ':where(.dragon-disciple-modal) .feat-item.has-feat'].flatMap(row => ['.dragon-disciple-modal .feat-name', '.dragon-disciple-modal .feat-status']
            .map(text => ['dragon-disciple-modal.css', text, row])),
        ['dragon-disciple-modal.css', '.dragon-info', '.dragon-info'],
        ['monk-modal.css', '.monk-tab', 'var(--desktop-card)'],
        ['monk-modal.css', '.monk-tab:hover', 'var(--desktop-card)'],
        ['monk-modal.css', '.monk-tab .badge', '.monk-tab .badge'],
        ['monk-modal.css', '.stance-stat .stat-label', '#6a4394'],
        // l'estremo scuro della carta attiva
        ['monk-modal.css', '.stance-card-description', '#bbdefb'],
        ['monk-modal.css', '.monk-stance-action', '#bbdefb'],
        ['monk-modal.css', ':where(.monk-modal-content) .empty-state-hint', '#f5f5f5'],
        // linguette attive di Druido, Psionico e Inventore (2,5-3,6:1 a tutte le larghezze)
        ...['druid', 'psychic', 'inventor'].map(name => [`${name}-modal.css`, `.${name}-tab.active`, `.${name}-tab.active`]),
        // layout 768: distintivi oro del Chierico, linguetta attiva del Barbaro, tattiche vuote del Comandante
        ['cleric-modal.css', '.cleric-tab .badge', '.cleric-tab .badge'],
        ['cleric-modal.css', ':where(.cleric-modal-content) .domain-badge', ':where(.cleric-modal-content) .domain-badge'],
        ['barbarian-modal.css', '.barbarian-tab.active', 'var(--desktop-card)'],
        ['commander-modal.css', ':where(.commander-modal-content) .no-tactics', '#f9f9f9'],
        // `.feat-level` globale degli archetipi: vince l'ultimo caricato (rosso del Mannaro) in tutte le finestre
        ...['gunslinger', 'psychic', 'swashbuckler', 'thaumaturge', 'werecreature'].map(name => {
            const badge = `.${name}-archetype-modal-content .feat-level`;
            return [`${name}-archetype-modal.css`, badge, badge];
        }),
    ])('%s: %s si legge almeno 4,5:1 su %s', (file, text, surface) => {
        const css = readFileSync(resolve(STYLES, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const last = (selector: string, property: string): string | undefined => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
            .filter(m => splitSelectors(m[1]).includes(selector))
            .flatMap(m => [...m[2].matchAll(new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`, 'g'))].map(c => c[1].trim()))
            .at(-1);
        const tokens = readFileSync(resolve(STYLES, 'design-tokens.css'), 'utf8');
        // un token può rimandare a un altro (--bg-tertiary → --color-neutral-800)
        const resolved = (color: string | undefined): string | undefined => {
            const name = color?.match(/^var\((--[\w-]+)\)$/)?.[1];
            return name ? resolved(tokens.match(new RegExp(`${name}:\\s*(#[0-9a-f]+|var\\(--[\\w-]+\\))`, 'i'))![1]) : color;
        };
        const luminance = (raw: string | undefined) => {
            const color = resolved(raw);
            const hex = color === 'white' || color === '#fff' ? 'ffffff' : color?.match(/^#([0-9a-f]{6})$/i)?.[1];
            expect(hex, `colore di ${text} / ${surface}: ${color}`).toBeDefined();
            return [0, 2, 4].map(i => parseInt(hex!.slice(i, i + 2), 16) / 255)
                .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
                .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
        };
        // `.btn-secondary:hover` cambia solo il fondo: il testo è quello della regola di base
        const background = /^(var\(|#)/.test(surface) ? surface : last(surface, 'background');
        const [fg, bg] = [luminance(last(text, 'color')), luminance(background)];
        expect((Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)).toBeGreaterThanOrEqual(4.5);
    });

    // L'`opacity: .7` portava sotto 4,5:1 anche i grigi scelti dalle singole finestre (Magus: 2,9:1).
    it('nessun CSS sbiadisce il suggerimento degli stati vuoti', () => {
        const faded = readdirSync(STYLES).filter(f => f.endsWith('.css')).flatMap(file => {
            const css = readFileSync(resolve(STYLES, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
            return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
                .filter(m => Number(/(?:^|;)\s*opacity\s*:\s*([\d.]+)/.exec(m[2])?.[1] ?? 1) < 1)
                .flatMap(m => splitSelectors(m[1]))
                .filter(s => /\.empty-state-hint$/.test(s))
                .map(s => `${file}: ${s}`);
        });
        expect(faded).toEqual([]);
    });

    // Tattiche e tasto Furia stanno sulla scheda: prima si vestivano solo dopo aver aperto la finestra di classe.
    it.each([
        ['TacticsPanel.tsx', 'tactics-panel.css', ['.tactics-panel .tactics-grid', '.tactics-panel .tactic-card',
            '.tactics-panel .tactic-header', '.tactics-panel .tactic-name', '.tactics-panel .tactic-description', '.tactics-panel .no-tactics']],
        ['RageToggle.tsx', 'rage-toggle.css', ['.rage-toggle', '.rage-toggle .rage-start-btn']],
    ])('%s ha un CSS proprio', (component, file, selectors) => {
        expect(readFileSync(resolve(__dirname, component), 'utf8')).toContain(`import '../../styles/${file}';`);
        const css = readFileSync(resolve(STYLES, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const written = [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap(m => splitSelectors(m[1]));
        expect(selectors.filter(s => !written.includes(s))).toEqual([]);
    });

    // Sulle carte bianche delle tattiche l'icona delle azioni e il tasto Prepara erano bianchi.
    it.each(['.tactics-panel .tactic-name', '.tactics-panel .tactic-description', '.tactics-panel .tactic-actions',
        '.tactics-panel .prepare-toggle'])('tactics-panel.css: %s si legge sulla carta', selector => {
        const css = readFileSync(resolve(STYLES, 'tactics-panel.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const color = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
            .filter(m => splitSelectors(m[1]).includes(selector))
            .flatMap(m => [...m[2].matchAll(/(?:^|;)\s*color\s*:\s*#([0-9a-f]{6})/gi)].map(c => c[1]))
            .at(-1);
        expect(color).toBeDefined();
        const luminance = [0, 2, 4].map(i => parseInt(color!.slice(i, i + 2), 16) / 255)
            .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
            .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
        expect(1.05 / (luminance + 0.05)).toBeGreaterThanOrEqual(4.5);
    });

    // QA n262: due regole `.practice-card` si sommavano e il `display: flex` del riquadro della Panoramica
    // metteva in fila nome, descrizione e invocazioni nella linguetta Pratica (a 375 sovrapposti).
    it('animist-modal.css: le carte della Pratica hanno una sola regola di base, non in fila', () => {
        const css = readFileSync(resolve(STYLES, 'animist-modal.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
            .map(m => ({ selectors: splitSelectors(m[1]), body: m[2] }));
        const base = (name: string) => rules.filter(r => r.selectors
            .some(s => s === `.${name}` || s === `:where(.animist-modal-content) .${name}`));
        for (const name of ['practice-card', 'practice-icon', 'practice-name']) {
            expect(base(name), name).toHaveLength(1);
        }
        expect(base('practice-card')[0].body).not.toMatch(/display\s*:/);
        const overview = rules.find(r => r.selectors.includes(':where(.animist-modal-content) .practice-overview .practice-card'));
        expect(overview?.body).toMatch(/display\s*:\s*flex/);
    });

    // Il distintivo del livello sta sulle posizioni non disponibili, sbiadite: il contrasto vale
    // sia coi colori scritti sia dopo l'opacità della carta sul fondo scuro della finestra.
    it('monk-modal.css: il distintivo del livello si legge anche sulla carta sbiadita', () => {
        const css = readFileSync(resolve(STYLES, 'monk-modal.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const body = (selector: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
            .filter(m => splitSelectors(m[1]).includes(selector)).map(m => m[2]).join(';');
        const badge = body(':where(.monk-modal-content) .stance-level-badge');
        const rgb = (hex: string) => [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16));
        const background = rgb(badge.match(/background\s*:\s*#([0-9a-f]{6})/i)![1]);
        expect(badge).toMatch(/(?:^|;)\s*color\s*:\s*white/);
        const opacity = Number(body(':where(.monk-modal-content) .stance-card.unavailable').match(/opacity\s*:\s*([\d.]+)/)![1]);
        const modal = rgb(readFileSync(resolve(STYLES, 'design-tokens.css'), 'utf8').match(/--desktop-bg-secondary:\s*#([0-9a-f]{6})/i)![1]);
        const luminance = (color: number[]) => color.map(c => c / 255)
            .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
            .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
        for (const alpha of [1, opacity]) {
            const over = (color: number[]) => color.map((c, i) => c * alpha + modal[i] * (1 - alpha));
            const ratio = (luminance(over([255, 255, 255])) + 0.05) / (luminance(over(background)) + 0.05);
            expect(ratio, `opacità ${alpha}`).toBeGreaterThanOrEqual(4.5);
        }
    });

    // QA n262 (T1): sul telefono la scheda dà ai bottoni un fondo scuro; con il solo colore scuro il tasto Prepara era
    // scuro su scuro (1,6:1). La regola che dà il colore deve dare anche il fondo (0,2,0 batte `:where(...) button`).
    it('tactics-panel.css: il tasto Prepara prende colore e fondo dalla stessa regola', () => {
        const css = readFileSync(resolve(STYLES, 'tactics-panel.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
        const value = (selector: string, property: string) => rules
            .filter(m => splitSelectors(m[1]).includes(selector))
            .flatMap(m => [...m[2].matchAll(new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`, 'g'))].map(c => c[1].trim()))
            .at(-1);
        const background = value('.tactics-panel .prepare-toggle', 'background');
        expect(background, 'senza fondo proprio vince quello scuro del telefono').toBeDefined();
        const surface = background === 'transparent' ? value('.tactics-panel .tactic-card', 'background') : background;
        const luminance = (color: string | undefined) => {
            const hex = color === '#fff' ? 'ffffff' : color?.match(/^#([0-9a-f]{6})$/i)?.[1];
            expect(hex, `colore non leggibile dal test: ${color}`).toBeDefined();
            return [0, 2, 4].map(i => parseInt(hex!.slice(i, i + 2), 16) / 255)
                .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
                .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
        };
        const [fg, bg] = [luminance(value('.tactics-panel .prepare-toggle', 'color')), luminance(surface)];
        expect((Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)).toBeGreaterThanOrEqual(4.5);
    });

    // QA n262: il menu degli slot di Flessibilità era largo quanto la voce più lunga e a 1440 compariva la barra orizzontale.
    it('fighter-modal.css: il menu della Flessibilità sta nella sua carta', () => {
        const css = readFileSync(resolve(STYLES, 'fighter-modal.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const body = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
            .filter(m => splitSelectors(m[1]).includes(':where(.fighter-modal-content) .temp-feat-select'))
            .map(m => m[2]).join(';');
        expect(body).toMatch(/(^|;)\s*width\s*:\s*100%/);
    });

    it('le icone delle capacità del Qi non restano scure sul riquadro scuro', () => {
        const css = readFileSync(resolve(STYLES, 'monk-modal.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const darkened = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
            .filter(m => splitSelectors(m[1]).includes('.ki-ability-icon') && /(^|;)\s*color\s*:/.test(m[2]));
        expect(darkened).toEqual([]);
    });
});
