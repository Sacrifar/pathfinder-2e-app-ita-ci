// Prove sintetiche dei controlli di layout di `qa:lingua-layout`: per ognuno una pagina minima col difetto (il controllo DEVE dirlo, e
// nominare la riga o il pulsante colpevole) e la stessa pagina senza (il controllo DEVE tacere). Girano all'inizio di ogni giro, sul
// Chromium del giro (anche con `--solo`, meno di un secondo): un controllo che non vede più il suo difetto ferma il comando invece
// di dare verde.
import { controllaLayout } from './lingua-layout-controlli.mjs';

const BASE = '*{margin:0;padding:0;box-sizing:border-box}body{font:16px/20px Arial;width:360px;background:#fff;color:#000}';
const riga = (n) => `<div class="riga" style="height:44px">Voce ${n}</div>`;
const righe = (n) => Array.from({ length: n }, (_, i) => riga(i + 1)).join('');
/** Lista che scorre in 320 px con un dettaglio incollato in fondo, come nei selettori a 375. */
const selettore = (dettaglio, n = 20) => `<div class="contenuto" style="height:320px;overflow-y:auto">${righe(n)}<div class="dettaglio" style="position:sticky;bottom:0;height:${dettaglio}px;background:#ddd">Dettaglio</div></div>`;

const scegli = (n, html) => html.replace(`class="riga" style="height:44px">Voce ${n}<`, `class="riga selected" style="height:44px">Voce ${n}<`);

/** `tipo` atteso; `dice` = quello che il messaggio deve contenere (il colpevole); `opz` = opzioni di controllaLayout. */
export const PROVE = [
  { nome: 'taglio nomina il pulsante che esce', tipo: 'taglio', dice: 'button.compra «Compra subito»',
    rosso: '<div class="carta" style="width:200px;overflow:hidden;white-space:nowrap"><span>Nome</span> <span class="gruppo"><button class="compra" style="width:220px">Compra subito</button></span></div>',
    verde: '<div class="carta" style="width:200px;overflow:hidden;white-space:nowrap"><span>Nome</span> <span class="gruppo"><button class="compra" style="width:120px">Compra subito</button></span></div>' },
  { nome: 'taglio di una barra <progress>: il suo valore è un numero, non una scritta', tipo: 'taglio', dice: 'progress.vita',
    rosso: '<div class="carta" style="width:200px;overflow:hidden;white-space:nowrap"><span>Punti Ferita</span> <progress class="vita" value="5" max="9" style="width:220px"></progress></div>',
    verde: '<div class="carta" style="width:200px;overflow:hidden;white-space:nowrap"><span>Punti Ferita</span> <progress class="vita" value="5" max="9" style="width:90px"></progress></div>' },
  { nome: 'taglio-verticale nomina la riga tagliata', tipo: 'taglio-verticale', dice: 'p.terza «Terza riga»',
    rosso: '<div class="carta" style="height:50px;overflow:hidden"><p>Prima riga</p><p>Seconda riga</p><p class="terza">Terza riga</p></div>',
    verde: '<div class="carta" style="height:60px;overflow:hidden"><p>Prima riga</p><p>Seconda riga</p><p class="terza">Terza riga</p></div>' },
  { nome: 'scorrimento-orizzontale nomina il pulsante, non il contenitore', tipo: 'scorrimento-orizzontale', dice: 'button.largo «Pulsante largo»',
    rosso: '<div class="fuori" style="width:calc(100vw + 300px)"><button class="largo" style="width:calc(100vw + 300px)">Pulsante largo</button></div>',
    verde: '<div class="fuori" style="width:300px"><button class="largo" style="width:300px">Pulsante largo</button></div>' },
  { nome: 'fuori-schermo: il pulsante esce a destra', tipo: 'fuori-schermo', dice: 'button.compra «Compra»',
    rosso: '<div style="position:relative;height:50px"><button class="compra" style="position:absolute;left:calc(100vw - 40px);width:100px">Compra</button></div>',
    verde: '<div style="position:relative;height:50px"><button class="compra" style="position:absolute;left:calc(100vw - 100px);width:100px">Compra</button></div>' },
  { nome: 'bersaglio-piccolo senza parole nomina la sua riga', tipo: 'bersaglio-piccolo', dice: 'nella riga «Riga di prova ×»', opz: { touch: true },
    rosso: '<div class="riga"><span>Riga di prova</span> <button style="width:20px;height:20px">×</button></div>',
    verde: '<div class="riga"><span>Riga di prova</span> <button style="width:44px;height:44px">×</button></div>' },
  { nome: 'bersaglio-piccolo di una casella: la sua etichetta, non «on»', tipo: 'bersaglio-piccolo', dice: ' «» 200x36px nella riga «Nascondi Legacy»', opz: { touch: true },
    rosso: '<label style="display:block;width:200px;height:36px"><input type="checkbox"> Nascondi Legacy</label>',
    verde: '<label style="display:block;width:200px;height:44px"><input type="checkbox"> Nascondi Legacy</label>' },
  { nome: 'testo-sovrapposto: due scritte una sull\'altra', tipo: 'testo-sovrapposto', dice: 'sopra «Classe Armatura»',
    rosso: '<div style="height:20px"><span class="a">Classe Armatura</span></div><div class="b" style="margin-top:-18px">Punti Ferita</div>',
    verde: '<div style="height:20px"><span class="a">Classe Armatura</span></div><div class="b">Punti Ferita</div>' },
  { nome: 'testo-sovrapposto: la scritta che esce dal suo riquadro, anche su un blocco pieno', tipo: 'testo-sovrapposto', dice: 'sopra «CD incantesimo»',
    rosso: '<div style="height:4px">CD incantesimo</div><div style="background:#eee">CD 14</div>',
    verde: '<div style="height:20px">CD incantesimo</div><div style="background:#eee">CD 14</div>' },
  { nome: 'testo-sovrapposto: un riquadro pieno sopra la lista non conta', tipo: 'testo-sovrapposto', dice: 'sopra «Voce',
    rosso: selettore(140).replace('background:#ddd', 'background:none'),
    verde: selettore(140) },
  { nome: 'testo-sovrapposto: due scritte della lista coperte tutte e due dal piè incollato', tipo: 'testo-sovrapposto', dice: 'sopra «Grado»',
    rosso: selettore(140).replace(riga(6), '<div style="height:4px">Grado</div><div style="background:#eee">Zero</div>'),
    verde: selettore(140).replace(riga(6), '<div style="height:20px">Grado</div><div style="background:#eee">Zero</div>') },
  { nome: 'testo-sovrapposto: sotto la piega di un pannello che scorre, col piè incollato', tipo: 'testo-sovrapposto', dice: 'sopra «Grado»',
    rosso: `<div style="height:320px;overflow:hidden">${selettore(140).replace(riga(14), '<div style="height:4px">Grado</div><div style="background:#eee">Zero</div>')}</div>`,
    verde: `<div style="height:320px;overflow:hidden">${selettore(140).replace(riga(14), '<div style="height:20px">Grado</div><div style="background:#eee">Zero</div>')}</div>` },
  { nome: 'testo-sovrapposto: sotto la piega, una scritta assoluta conta solo se non ha uno sfondo che copre', tipo: 'testo-sovrapposto', dice: 'sopra «Voce 14»',
    rosso: selettore(140).replace(riga(14), riga(14).replace('Voce 14', 'Voce 14<span style="position:relative"><b style="position:absolute;left:-40px">Nuovo</b></span>')),
    verde: selettore(140).replace(riga(14), riga(14).replace('Voce 14', 'Voce 14<span style="position:relative"><b style="position:absolute;left:-40px;background:#fff">Nuovo</b></span>')) },
  { nome: 'testo-sovrapposto: una sfumatura quasi trasparente non copre', tipo: 'testo-sovrapposto', dice: 'sopra «Classe Armatura»',
    rosso: '<div>Classe Armatura</div><div style="position:absolute;top:0;background:linear-gradient(rgba(0,0,0,.1),rgba(0,0,0,.2))">Punti Ferita</div>',
    verde: '<div>Classe Armatura</div><div style="position:absolute;top:0;background:linear-gradient(to right,#fff 80%,transparent)">Punti Ferita</div>' },
  { nome: 'testo-sovrapposto: due righe della stessa scritta sì, una scritta troncata con «…» no', tipo: 'testo-sovrapposto', dice: 'sopra «Un nome molto lungo',
    rosso: '<div style="width:120px;line-height:5px">Un nome molto lungo che va a capo</div>',
    verde: '<div style="width:120px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">Un nome molto lungo che va a capo</div>' },
  { nome: 'testo-piccolo: 10 px', tipo: 'testo-piccolo', dice: '10px',
    rosso: '<span class="etichetta" style="font-size:10px">Magico</span>',
    verde: '<span class="etichetta" style="font-size:10.88px">Magico</span>' },
  { nome: 'righe-lista: meno di tre righe intere', tipo: 'righe-lista', dice: 'righe intere visibili 2 su 20, ne servono 3; questa è coperta da div.dettaglio', opz: { lista: '.riga' },
    rosso: selettore(230),
    verde: selettore(180) },
  { nome: 'righe-lista: una lista corta deve vedersi tutta', tipo: 'righe-lista', dice: 'righe intere visibili 1 su 2, ne servono 2', opz: { lista: '.riga' },
    rosso: '<div style="height:80px;overflow:hidden">' + righe(2) + '</div>',
    verde: '<div style="height:88px;overflow:hidden">' + righe(2) + '</div>' },
  { nome: 'righe-lista: lista vuota', tipo: 'righe-lista', dice: 'nessuna riga nella lista', opz: { lista: '.riga' },
    rosso: '<div>Nessun risultato</div>',
    verde: righe(1) },
  { nome: 'voce-scelta: tre righe intere, ma quella scelta è sotto il dettaglio', tipo: 'voce-scelta', dice: '«Voce 5» la voce scelta non si vede intera: è coperta o fuori dalla lista da div.dettaglio', opz: { lista: '.riga', scelta: '.selected' },
    rosso: scegli(5, selettore(180)),
    verde: scegli(2, selettore(180)) },
  { nome: 'voce-scelta: nessuna riga scelta', tipo: 'voce-scelta', dice: 'nessuna riga risulta scelta', opz: { lista: '.riga', scelta: '.selected' },
    rosso: selettore(180),
    verde: scegli(1, selettore(180)) },
];

/** Lancia le prove su `page` (che viene sovrascritta). Ritorna le righe di ciò che non torna: vuoto = tutto a posto. */
export async function provaControlli(page) {
  const guasti = [];
  for (const { nome, tipo, dice, opz, rosso, verde } of PROVE) {
    const voci = async (html) => {
      await page.setContent(`<!doctype html><meta name="viewport" content="width=device-width"><style>${BASE}</style>${html}`);
      return (await controllaLayout(page, opz)).filter((v) => v.tipo === tipo).map((v) => `${v.sel} «${v.testo}» ${v.dettaglio}`);
    };
    const col = await voci(rosso), senza = await voci(verde);
    if (!col.some((v) => v.includes(dice))) guasti.push(`${nome}: col difetto non dice «${dice}» (${col.join(' ; ') || 'nessuna voce'})`);
    if (senza.length) guasti.push(`${nome}: senza difetto segnala ${senza.join(' ; ')}`);
  }
  return guasti;
}
