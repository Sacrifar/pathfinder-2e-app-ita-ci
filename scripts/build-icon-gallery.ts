/** Run from the repository with npx vite-node scripts/build-icon-gallery.ts. */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { iconNames, iconCatalog, iconGroups } from '../src/icons/names';
import type { IconName } from '../src/icons/names';
import { iconAliases, resolveIconAlias } from '../src/icons/aliases';
import { emojiContexts, resolveEmojiIcon } from '../src/icons/emojiMap';
import { getIconMarkup } from '../src/icons/registry';

const root = fileURLToPath(new URL('../', import.meta.url));
const outputPath = join(root, 'icon-preview/index.html');

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]!);
}

/** AST literals and JSX text exclude comments, tests and the icon catalogue itself. */
function inventorySources(directory: string, inventory: Map<string, Set<string>>): void {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!['pf2e', 'module', 'scripts', 'util', 'icons'].includes(entry.name)) {
        inventorySources(path, inventory);
      }
      continue;
    }
    if (!/\.tsx?$/.test(entry.name) || /\.test\./.test(entry.name) || entry.name === 'Icon.tsx') continue;
    const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true);
    const visit = (node: ts.Node): void => {
      if (ts.isStringLiteralLike(node) || ts.isJsxText(node) || ts.isTemplateHead(node) ||
          ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
        const matches = node.text.matchAll(/(?:\p{Regional_Indicator}{2}|[\p{Extended_Pictographic}\u2190-\u21ff\u2300-\u23ff\u2500-\u25ff\u2700-\u27ff\u2022\u2026\u00d7\u2212\u221e\u2264\u2265\u2139])(?:[\ufe0e\ufe0f\u200d\p{Extended_Pictographic}\p{Emoji_Modifier}]*)/gu);
        for (const match of matches) {
          const symbol = match[0];
          const paths = inventory.get(symbol) ?? new Set<string>();
          paths.add(path);
          inventory.set(symbol, paths);
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
}

const inventory = new Map<string, Set<string>>();
inventorySources(join(root, 'src'), inventory);
for (const [symbol, paths] of inventory) {
  const normalized = symbol.replace(/[\uFE0E\uFE0F]/g, '');
  if (!resolveEmojiIcon(symbol) && !emojiContexts[normalized]) {
    throw new Error('Simbolo senza mappatura ' + symbol + ' in ' + [...paths].join(', '));
  }
}

const currentImages: Partial<Record<IconName, string>> = {
  'action-one': 'action_single.png', 'action-two': 'action_double.png',
  'action-three': 'action_triple.png', 'action-free': 'action_free.png', reaction: 'action_reaction.png',
  armor: 'armor_small.png', shield: 'icon_shield.png', 'shield-hardness': 'icon_shield_hardness.png',
  'shield-hp': 'icon_shield_health.png', 'planner-ancestry': 'icon_ancestry.png',
  'planner-background': 'icon_background.png', 'planner-class': 'icon_class.png',
  'planner-ability': 'icon_skill.png', 'planner-general': 'icon_general.png',
  configuration: 'icon_cog.png', 'configuration-complete': 'icon_cog_tick.png',
  'dice-d4': 'icon_d4.png', 'dice-d6': 'icon_d6.png', 'dice-d8': 'icon_d8.png',
  'dice-d10': 'icon_d10.png', 'dice-d12': 'icon_d12.png', 'dexterity-cap': 'icon_dex_cap.png',
};

function currentReference(name: IconName): string {
  const symbols = iconCatalog[name].symbols;
  const imageName = currentImages[name];
  const image = imageName
    ? '<img alt="Simbolo attuale" width="24" height="24" src="data:image/png;base64,' +
      readFileSync(join(root, 'src/data/Azioni', imageName)).toString('base64') + '">'
    : '';
  return image + (symbols.length ? '<span class="current-symbol">' + symbols.map(escapeHtml).join(' ') + '</span>' :
    image ? '' : '<span class="muted">—</span>');
}

function svg(name: IconName, size: number): string {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="' + size + '" height="' + size +
    '" fill="currentColor" aria-hidden="true" focusable="false">' + getIconMarkup(name, size <= 16) + '</svg>';
}

function control(name: IconName, label: string, className = ''): string {
  return '<span class="control ' + className + '">' + svg(name, 18) + '<span>' + label + '</span></span>';
}

const contexts = '<div class="contexts">' +
  '<section class="context-card"><h3>Modale di classe</h3><div class="controls tabs">' +
  control('statistics', 'Panoramica', 'selected') + control('rage', 'Furia') + control('paw', 'Istinto') + control('scroll', 'Talenti') + '</div></section>' +
  '<section class="context-card"><h3>Inventario</h3><div class="controls">' + control('plus', 'Aggiungi', 'orange') +
  control('gift', 'Dona', 'blue') + control('coins', 'Vendi') + control('trash', 'Elimina', 'red') + '</div></section>' +
  '<section class="context-card"><h3>Azione e costo</h3><div class="action-row">' + svg('sword', 24) +
  '<span>Colpire</span><span class="action-cost">' + svg('action-one', 24) + 'Una azione</span>' +
  '<span class="status green">' + svg('check', 16) + 'Pronta</span></div></section>' +
  '<section class="context-card"><h3>Avviso</h3><div class="notice">' + svg('warning', 24) +
  '<span>Seleziona almeno una apparizione.</span></div></section></div>';

const index = Object.entries(iconGroups).map(([group, label]) => {
  const count = iconNames.filter(name => iconCatalog[name].group === group).length;
  return '<a href="#' + group + '">' + escapeHtml(label) + '<span>' + count + '</span></a>';
}).join('');

const sections = Object.entries(iconGroups).map(([group, label]) => {
  const names = iconNames.filter(name => iconCatalog[name].group === group);
  const rows = names.map(name => {
    const alias = resolveIconAlias(name);
    const metadata = iconCatalog[name];
    return '<tr data-concept="' + name + '"><th scope="row">' + escapeHtml(metadata.label) + '<code>' + name + '</code>' +
      (alias ? '<small class="alias">Geometria condivisa con ' + alias + '</small>' : '') + '</th>' +
      '<td class="current">' + currentReference(name) + '</td>' +
      [16, 24, 48].map(size => '<td class="sample">' + svg(name, size) + '</td>').join('') +
      ['gray', 'orange', 'red'].map(color => '<td class="sample ' + color + '">' + svg(name, 24) + '</td>').join('') + '</tr>';
  }).join('\n');
  return '<section id="' + group + '" class="catalog-group"><h2>' + escapeHtml(label) + '</h2><a class="back" href="#indice">Torna all’indice</a>' +
    '<div class="table-scroll" role="region" aria-label="' + escapeHtml(label) + '" tabindex="0"><table>' +
    '<thead><tr><th scope="col">Concetto</th><th scope="col">Attuale</th>' +
    '<th scope="col">16px<br>Bianco</th><th scope="col">24px<br>Bianco</th><th scope="col">48px<br>Bianco</th>' +
    '<th scope="col">24px<br>Grigio</th><th scope="col">24px<br>Arancione</th><th scope="col">24px<br>Rosso</th></tr></thead>' +
    '<tbody>' + rows + '</tbody></table></div></section>';
}).join('\n');

const html = '<!doctype html>\n<html lang="it"><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="dark">' +
  '<title>Catalogo icone · Pathfinder 2e</title><style>' +
  '*{box-sizing:border-box}html{background:#0d0d0d;color:#fff;font:15px/1.5 system-ui,sans-serif;scroll-padding-top:24px}' +
  'body{margin:0;padding:32px clamp(16px,4vw,64px) 64px;max-width:1600px;margin-inline:auto}' +
  'h1{font:600 clamp(28px,4vw,42px)/1.2 Georgia,serif;margin:0 0 16px}h2{font-size:23px;margin:0}h3{font-size:15px;margin:0 0 16px;color:#aaa}' +
  'p{color:#aaa;max-width:95ch}header{border-bottom:1px solid #333;padding-bottom:16px}a{color:#4a9eff;text-decoration:none}a:hover{text-decoration:underline}' +
  'nav{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px;margin:20px 0 40px}nav a{display:flex;justify-content:space-between;gap:16px;padding:10px 14px;background:#1a1a1a;border:1px solid #333}nav span{color:#aaa}' +
  '.contexts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,480px),1fr));gap:16px;margin:24px 0 32px}' +
  '.context-card{background:#1a1a1a;border:1px solid #333;border-radius:6px;padding:20px}.controls{display:flex;flex-wrap:wrap;gap:8px}' +
  '.control{display:inline-flex;align-items:center;gap:8px;padding:8px 12px;border:1px solid #444;border-radius:4px;background:#2d2d2d}' +
  '.tabs .selected{background:#c42b2b;border-color:#c42b2b}.orange{color:#ff8c00}.red{color:#c42b2b}.blue{color:#4a9eff}.green{color:#4caf50}.gray,.muted{color:#aaa}' +
  'svg{display:inline-block;flex-shrink:0;vertical-align:-.125em}.action-row{display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:#2d2d2d;padding:12px;border:1px solid #444;border-radius:4px}' +
  '.action-cost,.status{display:inline-flex;align-items:center;gap:8px}.action-cost{margin-left:auto}.status{font-size:13px}.notice{display:flex;align-items:center;gap:12px;padding:12px;border:1px solid #c42b2b;border-left-width:4px;background:#2d2d2d}.notice svg{color:#ff8c00}' +
  '.catalog-group{margin-top:36px}.back{display:inline-block;font-size:13px;margin:6px 0 14px}.table-scroll{overflow-x:auto;border:1px solid #333}table{width:100%;min-width:920px;border-collapse:collapse;table-layout:fixed}' +
  'thead th{color:#aaa;font-weight:500;background:#2d2d2d;font-size:12px;padding:12px 8px;text-align:center}thead th:first-child{width:32%;text-align:left;padding-left:16px}thead th:nth-child(2){width:14%}' +
  'tbody th,tbody td{padding:14px 10px;border-top:1px solid #333;background:#1a1a1a}tbody tr:nth-child(even)>*{background:#151515}tbody th{padding-left:16px;text-align:left;font-weight:500}' +
  'code{display:block;color:#aaa;font:12px/1.6 ui-monospace,monospace;overflow-wrap:anywhere;margin-top:3px}.alias{display:block;color:#aaa;font-size:11px;font-weight:400;margin-top:4px}' +
  '.sample{text-align:center}.sample svg{display:block;margin:auto}.current{text-align:center}.current img{display:block;object-fit:contain;margin:0 auto 4px}.current-symbol{display:block;font-size:21px;overflow-wrap:anywhere}' +
  'footer{border-top:1px solid #333;margin-top:36px;padding-top:16px;color:#aaa;font-size:13px}' +
  '@media print{body{padding:0}.contexts{display:block}.context-card{margin-bottom:12px}nav{display:none}.table-scroll{overflow:visible}table{min-width:0}tr{break-inside:avoid}thead{display:table-header-group}.back{display:none}}' +
  '</style></head><body><header><h1>Catalogo icone Pathfinder 2e</h1><p>' + iconNames.length + ' concetti, ' +
  Object.keys(iconAliases).length + ' alias semantici. Le cinque azioni PF2e sono piene. Le altre icone usano contorni uniformi da 1,8 unità e seguono il colore del testo.</p></header>' +
  '<main><h2 id="contesto">In contesto</h2>' + contexts + '<h2 id="indice">Indice</h2><nav aria-label="Gruppi del catalogo">' + index + '</nav>' + sections +
  '</main><footer>Inventario ricostruito dai letterali TypeScript e dal testo JSX dei sorgenti, con esclusione di test, commenti e dati PF2e. ' +
  inventory.size + ' emoji e simboli individuati. Le colonne Attuale mostrano le emoji e i PNG già presenti nei sorgenti. ' +
  Object.keys(emojiContexts).length + ' simboli condividono più significati e richiedono un contesto semantico nella mappa di migrazione. ' +
  'Le geometrie sono condivise con il componente React. Anteprima statica con risorse incorporate.</footer></body></html>';

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, html, 'utf8');
console.log('Galleria generata in ' + outputPath + ' (' + iconNames.length + ' concetti, ' + inventory.size + ' simboli inventariati).');
