# Revisione PR #762: stendardo del Comandante con la Dedizione e da seconda classe

- **Punta:** 5ad0e649b, ramo `claude/fix-stendardo-dedizione`.
- **Diff:** dalla base comune 240a5ba81, tre commit.
- **Report del delegato:** `docs/report/fix-stendardo-dedizione.md`.

## Esito
**Approvabile.** 0 bloccanti, 0 alte, 0 medie, 0 basse, 2 cosmetiche (C1, C2).

## 1. Regola: Battlecry! e dati
- **Commander Dedication** (description Foundry, `system.description`): «You gain a commander's banner that grants you a 30-foot aura for the purposes of using your tactics, but the banner does not grant the commander's banner bonus to Will saves and DCs against fear effects.»
- **Commander's Banner** (privilegio della classe): «it provides an aura that gives you and all allies in a 30-foot emanation a +1 status bonus to Will saves and DCs against fear effects. You can pause or resume this effect…»
- Il manuale `PF 2e - Battlecry!.txt` contiene la Dedizione. I dati Foundry danno alla Dedizione una `RollOption` `commanders-banner` attivabile e un'`Aura` di 30 ft, ma nessun bonus.

Quindi con la sola Dedizione lo stendardo serve solo come raggio delle tattiche. Le tattiche della Dedizione non esistono ancora nell'app (B751, aperta), quindi oggi l'interruttore non cambia niente. Togliere la riga rispetta la regola del pannello (utente 2026-11-13); lo stendardo resta acceso di partenza (regola delle aure, 2026-12-01).

Il test lo prova bene: spento contro acceso, confronta per intero offerte, gruppi del pannello e scheda (senza `activeToggles`), e li trova uguali. È una prova a due lati, non solo «la riga non c'è».

**Attenzione per dopo:** quando B751 porterà le tattiche della Dedizione, l'interruttore tornerà a contare (il raggio delle tattiche), e la riga dovrà tornare. Lo dice già il report e la voce di `KNOWN_MISSING` (`situationalToggleCoverage.audit.test.ts`), che descrive il motivo dell'eccezione.

## 2. `allyOffers.ts`: da seconda classe, senza doppioni
- **Prima:** `character.classId !== getClassIdByName(entry.grantedByClass)` guardava solo la prima classe. **Ora:** `hasClassFeatureOf(character, entry.grantedByClass)`, la stessa funzione usata per il Campione da seconda classe nella #761. Vale solo con la variante Classe Doppia accesa: il test con la variante spenta non trova offerte.
- **Doppioni:** ogni voce del catalogo passa una volta sola dal ciclo, e il ramo `grantedByClass` fa al massimo una `push`. Classe e seconda classe insieme, o classe più Dedizione, danno quindi una sola offerta per voce. Il test `commanderDualClass` conta esattamente 1 offerta `aura:commander:commanders-banner` sia per il Comandante puro sia da seconda classe.
- **Con la sola Dedizione non c'è nessuna offerta:** `hasClassFeatureOf` non considera le Dedizioni. È giusto, perché la Dedizione non dà il bonus contro la paura (test «spento contro acceso»).
- **Interruttore:** il `requiresToggle: 'commanders-banner'` delle due voci del catalogo (`allyBuffCatalog.ts:588, 607`) resta. Spento, niente offerta (test).
- Le altre voci `grantedByClass` del catalogo ricevono la stessa estensione alla seconda classe. È il comportamento giusto per la Classe Doppia («you have all the class features of both classes»).

## 3. BUG-REGISTRO
- **Nessuno scontro di ID.** Ho letto il registro di tutti i rami delle PR aperte (#761, #759, #644, #638, #601, #599) e quello di `lavoro/migliorie-6`: nessuno ha righe oltre B748. Le righe B749-B751 sono solo in questa PR. Il rischio resta per chi apre la prossima PR: chi viene unito dopo deve rinumerare, se un'altra PR aggiunge righe nel frattempo.
- **Conteggi:** ricontati con uno script su tutte le righe alla punta. Coincidono tutti con la testa del registro:
  - 751 righe, ID unici, 10 colonne;
  - fonte 307/285/65/50/44;
  - le 21 aree (talenti 105, buff 35);
  - audit 70/24/657;
  - le 16 classi (ui-flusso 79, interazione-sistemi 59, testo-non-regole 27);
  - 11 aperte.
- **Le tre righe:**
  - B749: revisione, talenti, ui-flusso. Il difetto è nato dentro questa stessa PR (8359ce31e) ed è stato tolto in 5ad0e649b; la riga lo dice («mai arrivata al ramo di lavoro»). Registrarlo va bene: è emerso in revisione.
  - B750: area `buff`, audit `fuori`, classe `interazione-sistemi`. Corretto.
  - B751: aperta, fonte audit, `visto` (`docs/audit/archetype-commander.md`).

### C1 (cosmetica): classe di B751
`testo-non-regole` vuol dire «c'è un testo al posto della regola». Qui invece manca la funzione: tattiche e folio della Dedizione non ci sono per niente. Sarebbe più vicina `altro`. Se si cambia, vanno corretti anche i conteggi (testo-non-regole 26, altro 22).

### C2 (cosmetica): spazio perso in `situationalToggleCoverage.audit.test.ts`
La riga di `'compliant-gold|compliant-gold-extra-reach':'eccezione…'` ha perso lo spazio dopo i due punti, quindi non c'entra con questa PR. È lo stesso errore di `replace_all` con lo spazio finale già scritto nelle lezioni. Probabilmente eslint (`key-spacing`) non lo blocca, ma è da rimettere.

## Da ricontrollare nel browser
Le ricette del report, a 1440 e 375, IT ed EN:
- Guerriero con la sola Dedizione: nessuna riga dello stendardo;
- Comandante come seconda classe in sessione: un altro giocatore riceve l'offerta dello stendardo.

## Non verificato
- Niente suite e niente browser. Ho letto il diff, la description della Dedizione e del privilegio nei dati, il catalogo e i registri di tutti i rami aperti.
- Il .txt di Battlecry! contiene la Dedizione, ma non l'ho letto riga per riga: la description di Foundry è esplicita e il report cita AoN.
