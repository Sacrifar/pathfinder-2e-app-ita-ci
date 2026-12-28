// Percorso 6: Mannaro. Tipo scelto dal suo slot, forma accesa dalla spunta del pannello situazionale e dalla finestra
// (stato unico), ricaricamento, Dedizione tolta e ripresa. Attese: docs/report/qa-e1-9.md punti 6-7 (superano il «menù della
// forma» di E1-8, tolto da #333), qa-e1-8.md punti 7-8 e fix-qa-e1-8-mutaforma.md; Velocità dello squalo dal manuale (Howl of
// the Wild, «Werecreature Types»): in forma animale niente terra (0) e Nuoto 35 piedi; ibrido 15 e 25. Bug: B739.
import { voce } from '../testi-app.mjs';
import { T } from './motore.mjs';

const DEDIZIONE = 'AfreuohzCrdqJdRt';
/** La carta del tipo nel piano, sotto quella della Dedizione: per identificativo, il testo cambia con i nomi della lingua. */
const CARTA_TIPO = '[data-choice-id$="-werecreatureDedication"]';
const FORME = { animale: { terra: 0, nuoto: 35, titolo: /\(Animale\)/i }, ibrida: { terra: 15, nuoto: 25, titolo: /\(Ibrid/i } };

export default {
  nome: 'mutaforma',
  titolo: 'Mannaro: tipo, forma dalla spunta e dalla finestra, ricaricamento, Dedizione tolta e ripresa',
  vps: ['desktop'], // il piano a lato e le sue carte sono la strada desktop provata dal QA
  async esegui(t) {
    const { page } = t;
    // il guerriero «pulito»: nessun bonus alla Velocità (il QA usava uno gnomo per lo stesso motivo), così i numeri della forma si leggono
    const g = t.fixture('QU-guerriero-L3.json');
    const pg0 = { ...g, id: 'k14-mutaforma', variantRules: { ...g.variantRules, freeArchetype: true }, feats: [...(g.feats || []), { featId: DEDIZIONE, level: 2, source: 'bonus', slotType: 'archetype' }] };

    const stato = async () => {
      const p = await t.pg();
      return { tipo: p.werecreatureArchetype?.selectedType || null, terra: p.speed?.land, nuoto: p.speed?.swim ?? 0 };
    };
    const spunta = (nome) => page.locator('label.situational-toggle').filter({ hasText: new RegExp(`^\\s*Forma ${nome}`, 'i') });
    const accesa = async (nome) => (await spunta(nome).count()) > 0 && spunta(nome).first().locator('input').isChecked();
    const spunte = async () => ({ animale: await accesa('animale'), ibrida: await accesa('ibrida') });
    const fauci = async () => { await t.tab('Armi', 'offense'); return /Fauci/.test(await t.testo('.weapons-panel')); };
    const clicSpunta = async (nome) => { await spunta(nome).first().click(T); await t.aspetta(900); };
    const finestra = async () => {
      await t.clic('[role="button"][title="Meccaniche di classe"]');
      await t.clic('.modal-overlay button.btn-primary', /Mannaro/);
      await t.clic('.modal-overlay button.werecreature-archetype-tab', /Trasformazione/);
    };
    const chiudi = async () => { await t.clic('.modal-overlay button.modal-close'); };
    const linguettaForma = async () => (await page.locator('.modal-overlay button.werecreature-archetype-tab').filter({ hasText: /Trasformazione/ }).innerText()).replace(/\s+/g, ' ').trim();
    const scegliDallaFinestra = async (forma) => {
      await finestra();
      await page.locator('.modal-overlay .modal-content button, .modal-overlay .modal-content [role=button], .modal-overlay .modal-content [class*=form-option], .modal-overlay .modal-content [class*=form-card]')
        .filter({ hasText: new RegExp(`^\\s*(Forma )?${forma}`, 'i') }).first().click(T);
      await t.aspetta(900);
    };
    /** La finestra, la spunta, le Velocità e le «Fauci» dicono la stessa forma (stato unico di #333). */
    const attesaForma = async (nome) => {
      const f = FORME[nome];
      const s = await stato();
      t.uguale(`Velocità in forma ${nome}: terra ${f.terra}, nuoto ${f.nuoto} piedi`, { terra: s.terra, nuoto: s.nuoto }, { terra: f.terra, nuoto: f.nuoto });
      t.uguale('è accesa solo la spunta della forma', await spunte(), { animale: nome === 'animale', ibrida: nome === 'ibrida' });
      t.vero('compaiono le «Fauci»', await fauci(), 'nessun Colpo «Fauci»');
      await finestra();
      const titolo = await linguettaForma();
      await chiudi();
      t.vero(`la finestra segna la forma ${nome}`, f.titolo.test(titolo), titolo);
    };
    const attesaUmanoide = async (base, quando) => {
      const s = await stato();
      t.uguale(`${quando}: Velocità di base`, { terra: s.terra, nuoto: s.nuoto }, base);
      t.attesa(`${quando}: nessuna spunta di forma resta accesa`, [...(await spunte().then((x) => Object.keys(x).filter((k) => x[k])))]);
      t.vero(`${quando}: niente «Fauci»`, !(await fauci()), 'le Fauci sono rimaste');
    };

    await t.apri(pg0);
    let base;

    await t.passo('Dedizione senza tipo', async () => {
      const s = await stato();
      base = { terra: s.terra, nuoto: s.nuoto };
      t.uguale('nessun tipo scelto', s.tipo, null);
      t.attesa('nel pannello non c\'è nessuna spunta di forma', await page.locator('label.situational-toggle').filter({ hasText: /Forma (animale|ibrida)/i }).allInnerTexts());
      t.vero('niente «Fauci» senza tipo', !(await fauci()), 'ci sono le Fauci');
    });

    const scegliTipo = async () => {
      await page.locator(CARTA_TIPO).first().click(T);
      await t.aspetta(600);
      await t.clic('.modal-overlay button.browser-item', /Squalo Mannaro/);
      await t.clic('.modal-overlay button.modal-btn-primary');
      await t.aspetta(900);
    };

    await t.passo('scelta del tipo dallo slot', async () => {
      await scegliTipo();
      const s = await stato();
      t.uguale('il tipo salvato è lo squalo', s.tipo, 'wereshark');
      t.uguale('il tipo da solo non cambia le Velocità', { terra: s.terra, nuoto: s.nuoto }, base);
      t.vero('il tipo da solo non fa comparire le «Fauci»', !(await fauci()), 'ci sono le Fauci');
      t.uguale('nel pannello compaiono le due spunte, spente', await spunte(), { animale: false, ibrida: false });
      t.uguale('ci sono tutte e due le spunte', await page.locator('label.situational-toggle').filter({ hasText: /Forma (animale|ibrida)/i }).count(), 2);
    });

    await t.passo('forma animale dalla spunta del pannello (B739)', async () => {
      await clicSpunta('animale');
      await attesaForma('animale');
    });

    await t.passo('dopo un ricaricamento', async () => {
      await page.reload();
      await page.waitForFunction(() => document.body.innerText.trim().length > 40 && !/Caricamento/.test(document.body.innerText), null, { timeout: 60000 });
      await t.aspetta(1500);
      await attesaForma('animale');
    });

    await t.passo('spunta ibrida, poi spenta', async () => {
      await clicSpunta('ibrida');
      await attesaForma('ibrida');
      await clicSpunta('ibrida');
      await attesaUmanoide(base, 'spunta spenta');
    });

    await t.passo('forma dalla finestra', async () => {
      await scegliDallaFinestra('Ibrid');
      await chiudi();
      await attesaForma('ibrida');
      await scegliDallaFinestra('Umanoide');
      await chiudi();
      await attesaUmanoide(base, 'finestra «Umanoide»');
    });

    await t.passo('Dedizione tolta con la forma accesa e ripresa', async () => {
      await clicSpunta('animale');
      await page.locator(`.choice-card:not(${CARTA_TIPO})`).filter({ hasText: /Dedizione del Mannaro/i }).first().click(T);
      await t.aspetta(900);
      // la Dedizione qui è un «Talento aggiunto» (source bonus), fuori dai posti: «Svuota» è spento (B599), si toglie con «Rimuovi»
      await t.clic('.modal-overlay .modal-footer button', voce('actions.remove', { intero: true }));
      await t.aspetta(900);
      const tolta = await t.pg();
      t.vero('la Dedizione non è più fra i talenti', !tolta.feats.some((f) => f.featId === DEDIZIONE || f.featId === 'werecreature-dedication'), 'è ancora fra i talenti');
      await attesaUmanoide(base, 'Dedizione tolta');
      t.uguale('Dedizione tolta: nessun tipo', (await stato()).tipo, null);
      t.uguale('Dedizione tolta: nessuna spunta di forma nel pannello', await page.locator('label.situational-toggle').filter({ hasText: /Forma (animale|ibrida)/i }).count(), 0);
      await t.apri({ ...(await t.pg()), feats: [...(await t.pg()).feats, { featId: DEDIZIONE, level: 2, source: 'bonus', slotType: 'archetype' }] });
      await attesaUmanoide(base, 'Dedizione ripresa');
      t.uguale('Dedizione ripresa: il tipo è di nuovo da scegliere', (await stato()).tipo, null);
    });

    await t.passo('Dedizione in un posto vero, tolta con «Svuota» e la forma accesa', async () => {
      // source class: occupa il posto di Archetipo gratuito, quindi «Svuota» è acceso (con source bonus, sopra, è spento)
      await t.apri({ ...pg0, feats: [...(g.feats || []), { featId: DEDIZIONE, level: 2, source: 'class', slotType: 'archetype' }] });
      await scegliTipo();
      await clicSpunta('animale');
      await attesaForma('animale');
      await page.locator(`.choice-card:not(${CARTA_TIPO})`).filter({ hasText: /Dedizione del Mannaro/i }).first().click(T);
      await t.aspetta(900);
      t.dialogoPrevisto(voce('feats.clearConfirmOne', { inizio: true }));
      await t.clic('.modal-overlay .modal-footer button', voce('feats.clear', { intero: true }));
      await t.aspetta(900);
      t.vero('«Svuota» toglie la Dedizione', !(await t.pg()).feats.some((f) => f.featId === DEDIZIONE || f.featId === 'werecreature-dedication'), 'è ancora fra i talenti');
      await attesaUmanoide(base, 'dopo «Svuota»');
      t.uguale('dopo «Svuota»: nessun tipo', (await stato()).tipo, null);
      t.uguale('dopo «Svuota»: nessuna spunta di forma nel pannello', await page.locator('label.situational-toggle').filter({ hasText: /Forma (animale|ibrida)/i }).count(), 0);
    });
  },
};

// ---- Tutti i tipi, il Beastkin e i comandi della forma (G8 del confronto audit-bug, righe A18, A22, C10) ----
// A parte, con il suo nome (l'elenco noto conta le attese per percorso@larghezza). Invarianti: con una forma accesa le due
// spunte restano visibili (fix di B739: al lupo «Forma animale» spariva, perché le sue regole dicono «ibrida o animale»); una
// sola scelta, un solo comando (B739: il menù della forma fra le «Opzioni dei talenti» ripeteva le spunte). Per il Beastkin le
// scelte ibride sono DUE: la description della Dedizione (Howl of the Wild, «Special»): «These forms are otherwise separate».
const NOVE = ['werebat', 'werebear', 'wereboar', 'werecrocodile', 'weremoose', 'wererat', 'wereshark', 'weretiger', 'werewolf'];
// Circa 8 s a tipo: in modo normale (i percorsi nuovi stanno sotto i 3 minuti) il lupo, che ha solo regole «ibrida o animale»
// (il caso di A22), e squalo e ratto, che hanno anche regole solo animali. Con AUDIT_FULL=1 tutti e nove. Le attese sono le
// stesse nei due modi (una per invariante).
const TIPI = process.env.AUDIT_FULL === '1' ? NOVE : ['wererat', 'wereshark', 'werewolf'];
const BEASTKIN = 'GAn2cdhBE9Bqa85s';

export const tipiMutaforma = {
  nome: 'mutaforma-tipi',
  titolo: 'Mannaro: i tipi (tutti e nove con AUDIT_FULL=1), il Beastkin e un solo comando per ogni scelta di forma',
  vps: ['desktop'],
  perModo: true, // i casi dipendono da quanti tipi si aprono: nell'elenco noto `n` è {normale, completa}
  async esegui(t) {
    const { page } = t;
    const g = t.fixture('QU-guerriero-L3.json');
    const con = (tipo, extra = {}) => ({
      ...g, ...extra, id: `k14-mutaforma-${tipo}`, variantRules: { ...g.variantRules, freeArchetype: true },
      feats: [...(g.feats || []), { featId: DEDIZIONE, level: 2, source: 'bonus', slotType: 'archetype' }],
      werecreatureArchetype: { selectedType: tipo, currentForm: 'humanoid', forcedTransformation: false, feats: {} },
    });
    const spunta = (nome) => page.locator('label.situational-toggle').filter({ hasText: new RegExp(`^\\s*Forma ${nome}`, 'i') }).filter({ has: page.locator('input[type=checkbox]') });
    /** Tutto ciò che nel pannello situazionale sceglie una forma: spunte (e quali sono accese) e tendine con quelle voci. */
    const pannello = () => page.evaluate(() => {
      const radice = [...document.querySelectorAll('.situational-panel')].find((e) => e.checkVisibility());
      if (!radice) return null;
      const testo = (e) => (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim();
      return {
        spunte: [...radice.querySelectorAll('label.situational-toggle')].filter((l) => l.querySelector('input[type=checkbox]')).map((l) => ({ nome: testo(l), accesa: l.querySelector('input').checked })),
        tendine: [...radice.querySelectorAll('select')].map((s) => [...s.options].map(testo)),
      };
    });
    const FORMA = { animale: /animal/i, ibrida: /ibrid|hybrid/i };
    const spunteDi = (p, forma) => p.spunte.filter((s) => /^Forma /i.test(s.nome) && FORMA[forma].test(s.nome));
    const comandi = (p, forma) => spunteDi(p, forma).length + p.tendine.filter((voci) => voci.some((v) => FORMA[forma].test(v))).length;
    const guarda = async () => { const p = await pannello(); if (!p) throw new Error('il pannello degli effetti situazionali non c\'è'); return p; };
    const apriTipo = async (tipo, extra) => {
      await t.apri(con(tipo, extra));
      await spunta('(animale|ibrida)').first().waitFor(T);
      const salvato = await t.pg();
      if (salvato.werecreatureArchetype?.selectedType !== tipo) throw new Error(`premessa persa: il tipo ${tipo} non è sopravvissuto all'apertura`);
    };

    await t.passo('i tipi del Mutaforma: spunte visibili con ogni forma e un solo comando per scelta', async () => {
      const male = { spente: [], animale: [], ibrida: [], unaSola: [], comando: [] };
      for (const tipo of TIPI) {
        await apriTipo(tipo);
        const guardaStato = async (quando, accesa) => {
          const p = await guarda();
          const manca = ['animale', 'ibrida'].filter((f) => spunteDi(p, f).length === 0);
          if (manca.length) male[accesa || 'spente'].push(`${tipo}: ${quando} manca la spunta ${manca.join(' e ')}`);
          const accese = ['animale', 'ibrida'].filter((f) => spunteDi(p, f).some((s) => s.accesa));
          if (accese.join() !== (accesa || '')) male.unaSola.push(`${tipo}: ${quando} accese «${accese.join(', ') || 'nessuna'}»`);
          for (const f of ['animale', 'ibrida']) if (comandi(p, f) > 1) male.comando.push(`${tipo}: ${quando} ${comandi(p, f)} comandi per la forma ${f}`);
        };
        await guardaStato('senza forma', '');
        for (const [forma, nome] of [['animale', 'animale'], ['ibrida', 'ibrida']]) {
          if (!(await spunta(nome).count())) { male[forma].push(`${tipo}: la spunta ${forma} non c'è da accendere`); continue; }
          await spunta(nome).first().click(T);
          await t.aspetta(800);
          await guardaStato(`con la forma ${forma}`, forma);
          if (await spunta(nome).count()) { await spunta(nome).first().click(T); await t.aspetta(800); } // spenta prima della prossima
        }
      }
      // un'attesa per invariante, con un caso per ogni tipo e stato che la viola
      t.attesa('senza forma ci sono tutte e due le spunte', male.spente);
      t.attesa('con la forma animale accesa le due spunte restano visibili', male.animale);
      t.attesa('con la forma ibrida accesa le due spunte restano visibili', male.ibrida);
      t.attesa('è accesa solo la forma scelta', male.unaSola);
      t.attesa('una sola scelta, un solo comando: nessuna forma si sceglie da due posti nel pannello', male.comando);
    });

    const fauci = async () => { await t.tab('Armi', 'offense'); return page.locator('.weapons-panel .weapon-name').filter({ hasText: /^\s*Fauci\s*$/ }).count(); };

    await t.passo('Beastkin con la Dedizione: due forme ibride separate (C10)', async () => {
      await apriTipo('werewolf', { heritageId: BEASTKIN });
      if ((await t.pg()).heritageId !== BEASTKIN) throw new Error('premessa persa: il retaggio non è Beastkin');
      const p = await guarda();
      t.vero('le due forme ibride (naturale del Beastkin e mostruosa del Mutaforma) hanno due comandi distinti', comandi(p, 'ibrida') === 2,
        `comandi per la forma ibrida: ${comandi(p, 'ibrida')} (${spunteDi(p, 'ibrida').map((s) => s.nome).join(' | ')})`);
      t.uguale('la forma animale ha un comando solo', comandi(p, 'animale'), 1);
      await spunta('ibrida').first().click(T);
      await t.aspetta(800);
      t.vero('con una forma ibrida accesa la spunta «Forma animale» resta visibile', spunteDi(await guarda(), 'animale').length > 0, 'la spunta è sparita');
      // Premessa: l'app riconosce il retaggio. Il lupo mannaro dà un attacco «Fauci»; il Beastkin aggiunge il suo (la description
      // le permette nella forma ibrida del Mutaforma). Con una sola, i rilievi sul Beastkin non direbbero niente.
      const quante = await fauci();
      if (quante !== 2) throw new Error(`premessa persa: con la forma ibrida mi aspetto le «Fauci» del lupo e del Beastkin, ne vedo ${quante}`);
    });

    await t.passo('Beastkin senza Dedizione: la sua forma ibrida si può scegliere', async () => {
      await t.apri({ ...g, id: 'k14-mutaforma-beastkin-solo', heritageId: BEASTKIN });
      await t.aspetta(1500);
      if ((await t.pg()).heritageId !== BEASTKIN) throw new Error('premessa persa: il retaggio non è Beastkin');
      const p = await guarda();
      const n = comandi(p, 'ibrida');
      const attacchi = await fauci();
      // Le «Fauci» del retaggio chiedono la forma ibrida (Change Shape): o ci sono già, o c'è un comando per entrarci
      t.vero('il Beastkin può avere le «Fauci» della sua forma ibrida: le ha già o ha un comando per sceglierla', n > 0 || attacchi > 0, `comandi per la forma ibrida: ${n}; «Fauci» fra le armi: ${attacchi}`);
    });
  },
};
