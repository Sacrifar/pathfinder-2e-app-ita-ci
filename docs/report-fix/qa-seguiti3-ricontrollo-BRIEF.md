# Brief: ricontrollo QA dei fix F1/F2 (seguiti 3, 2026-11-13)

QA, solo report: nessun fix, nessuna modifica a `src/`. Kit e metodo: `docs/QA-PLAYBOOK.md` (leggilo prima), più `docs/LEZIONI-AGENTI.md`. Per fixture e modo di seminare i PG riusa `docs/report-fix/qa-seguiti3.md` (il giro precedente: stessi PG, stessi passi; non rifare la ricerca). Cosa è cambiato: `docs/report-fix/seguiti3-e.md`, `seguiti3-f1.md`, `seguiti3-f2.md`.

- **Coordinatore** (unico destinatario di report e domande): la sessione che ti ha avviata ("parent"). A budget finito: salva il report parziale e manda subito un messaggio.
- **Stato**: worktree condiviso, branch `fix/seguiti-3` (punta `1a217a01`, l'oggetto del test). Nessuna sessione in scrittura. Niente git che scrive.
- **Ambiente**: dev server sulla porta **5217** (se occupata, la prima libera sopra; chiudilo alla fine e verifica che la porta sia libera), un solo Chromium, lingua **italiano**. Desktop **1440×900 impostato esplicitamente**; 375×812 solo dove indicato.
- **Personaggi**: seminati in `localStorage` da JSON/fixture modificate via script.
- **Lista chiusa**: niente esplorazione libera; anomalie di passaggio in "Fuori lista", una riga.
- **Budget**: non indagare le cause; per ogni percorso al massimo due tentativi di preparazione, poi "NON PROVATO" con il motivo e avanti.
- **Report**: `docs/report-fix/qa-seguiti3-ricontrollo.md`, scritto percorso per percorso appena concluso (esito OK/KO/NON PROVATO, passi, atteso/osservato, screenshot, file sospetto, gravità), più errori di console.
- **Lista dei passi**: `update_plan` passo per passo (piano completo al primo messaggio, avanzamento a ogni passo concluso).

## Percorsi
- **K1 Riserva focus alla ricarica.** Guerriero 4° con Bright Lion Dedication + Blessing of the Sun Gods (Fuoco): spendi il punto, scendi a 3°, ricarica `/sheet/<id>`, risali a 4° → atteso 0/1. Stesso percorso con Riposo (o Refocus) a 3° prima di risalire → 1/1.
- **K2 Champion senza divinità.** Champion seminato senza divinità, riserva 0/1 → ricarica la pagina → resta 0/1 (prima tornava 1/1). Scendere e risalire di livello non cambia la riserva.
- **K3 Oricalco per livello.** Guerriero con Shieldmarshal Dedication + Counterclockwork Focus: pannello situazionale → "Scelte giornaliere": al 16° il select ha solo Nessuno/Adamantio/Ferro freddo; al 18° anche Oricalco.
- **K4 Oricalco scendendo di livello.** Al 18° scegli Oricalco, scendi al 16°: nessun effetto dell'oricalco sui colpi (card dell'arma, tiro, pannello) e il select non lo mostra più.
- **K5 Tipo di danno nel titolo del tiro (desktop).** Flagello della Chimera, testa Drago → tiro Danno: titolo con "(perforante)"; testa Capra → "(contundente)"; critico → "(perforante) (Critico)". Spada lunga: "Tiro del danno: Spada lunga (tagliente)".
- **K6 Tooltip dei bottoni in italiano.** Passa il mouse sui bottoni di danno di un'arma (card arma e pannello attacchi): il `title=` riporta il tipo di danno in italiano (es. "perforante", non "piercing").
- **K7 Titolo a 375×812.** Ripeti il tiro Danno di K5 (testa Drago, critico) su mobile: il titolo non va a capo male né esce dallo schermo.
- **K8 Riserva a vista (fix E).** Su un PG con focus da talento: togli il talento e rimettilo → la riserva mostrata nella scheda è 1/1; scendi sotto il livello del talento e risali → resta come prima.
