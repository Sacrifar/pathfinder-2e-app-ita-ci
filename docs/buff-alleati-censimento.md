# Censimento dei buff agli alleati (fase 7)

Primo passo della fase 7 di [OBIETTIVI.md](OBIETTIVI.md): l'elenco completo delle fonti che concedono effetti agli alleati, dai dati Foundry pf2e 8.6.1. Fatto il 2026-11-15 in tre parti, ognuna con criteri, script e scartati motivati nel proprio file:

| Parte | File | Fonti con effetto ad alleati | Persistenti | Note |
|---|---|---|---|---|
| C1 talenti e privilegi | [buff-alleati/C1-talenti-privilegi.md](buff-alleati/C1-talenti-privilegi.md) | 496 (+62 dubbie), 84 legacy | 321 sì / 175 no | 1353 candidati letti su 7912 file; per fonte: classe 192, archetipo 175, ascendenza 65, privilegi 39, abilità 13, altro 12 |
| C2 incantesimi e impulsi | [buff-alleati/C2-incantesimi-impulsi.md](buff-alleati/C2-incantesimi-impulsi.md) | 333 incantesimi (+65 borderline), 55 legacy; 34 impulsi | 247 sì / 86 no; impulsi 26 sì / 7 no / 1 ? | 15 composizioni, 15 auree, 103 focus, 28 trucchetti; 174 con effetto Foundry collegato |
| C3 oggetti, effetti Foundry, altre fonti | [buff-alleati/C3-oggetti-effetti.md](buff-alleati/C3-oggetti-effetti.md) | oggetti 79 sì + 51 forse (130 famiglie); pacchetti di effetti 244 sì + 302 forse su 2096; altre fonti 12 | n.d. (gli effetti Foundry hanno durata propria) | §4: collegamento regola Aura → effetto ricevuto; ascendenze, background, divinità: nessun effetto ad alleati |

Fatti comuni emersi:
- Nell'app non esiste oggi alcun meccanismo di effetti ricevuti da altri giocatori; `src/data/effect-library.json` (117 effetti, solo su sé) copre una parte delle voci (38 righe di C3, 27 incantesimi di C2).
- «Già gestito dall'app?» nei tre file è un'euristica (lo slug/_id compare nel codice), non la prova che l'effetto sia applicato.
- Per la resa in blu contano le voci «persistente = sì»; gli istantanei (cure, Passo concesso, reazioni che annullano) restano fuori o solo come promemoria da decidere.
- Molte regole Foundry usano `@item.origin.*` (livello e scelte di chi concede): servono i dati del giocatore che concede, non di chi riceve.
- Le auree con `affects: all` raggiungono anche i nemici.
- Le colonne «effetto» e «persistente?» sono assistite da subagenti sulle descrizioni intere: rileggere il testo prima di implementare ogni effetto.

Passo successivo: analisi dell'architettura (sessione remota, pannello effetti, come capire che una fonte è attiva) in [buff-alleati/architettura.md](buff-alleati/architettura.md), poi lotti di implementazione.
