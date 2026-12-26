# Revisione #533: nomi italiani delle creature, lotto 3 (claude/nomi-creature-3)

Commit `12a84fd0c`, letto nel worktree `creature-t13-t15-4a2961`, fermo su quel commit e pulito. File: `src/data/i18n/creature-names/lotto-3.json` e `docs/report/nomi-creature-3.md`.

La revisione è in sola lettura. Ho usato:
- `confronta-nomi-lotto.cjs . 3`;
- `r535/info.cjs <wt> 3`, che prende tratti, rarità, pack, blurb Foundry e testi IT di ognuno dei 468 nomi;
- grep di glossario, testi delle creature e `equipment.it.json`.

## Esito: 0 alte, 4 medie, 4 basse

Seguo le due decisioni già prese dal coordinatore:
- Enforcer = esecutore;
- i tipi comuni si traducono anche se i testi li lasciano in inglese.

## Controlli
- **Forma:** Iniziali Maiuscole, articoli e preposizioni minuscoli, ruolo prima della stirpe (Parlaverde Grippli, Geomante Kovintus, Ingegnere Morlock, Sfondaporte Graylok).
- **Famiglie, coerenti con le tabelle e con il glossario:**
  - Golem di X;
  - Dracolisco X;
  - X a Orologeria;
  - Drake d'Ombra X;
  - Ghoul X;
  - Eidolon X;
  - Cavaliere Tombale Kellid;
  - Esecutore/Esecutrice delle bande (glossario 189, 203);
  - Scagnozzo dei Bloody Barber (glossario 185);
  - Sgherro delle Daughters of Cocytus (glossario 188).
- **Carte Harrow:** The Dance = «La Danza» e The Fool = «Il Matto» coincidono con `equipment.it.json` (righe 5178 e 5187).
- **Genere:** sono giusti Dura Determinata, Oloranvis Elvanna Disillusa, Danika l'Audace, Regina Telandia, Difensora/Guardiana delle Acque Naiade e Hesla, la Brace Spezzata. Lakkai (femmina) ha un epiteto neutro. Resta un errore: vedi M1.
- **Originale:** ho guardato tutti i 201 nomi con tratti e blurb.
  - Circa 170 sono PNG «unique» con nome di persona.
  - Gli altri sono tipi senza una resa italiana in uso (Deculi, Dramofir, Gbahali, Grootslang…) o prestiti (Djinni, Efreeti, Doppelganger, Demilich, Dynamo, Kallas Devil).
  - Restano da tradurre solo i casi di M3 e B1.
- **Discordanze dello script:** le 7 discordanze (Dog, Forager, Guide, The Dance, The Fool, Puddles Ghoul, Wereant Disciple) sono falsi positivi o testi da cambiare, come dice il delegato.
  - Unica cosa da fare: il testo che dice «un discepolo wereant» va cambiato in «discepolo formica mannara» (glossario l40-l42).

## Rilievi

### M1: Risen Runelord of Envy è donna
- **Dove:** `lotto-3.json:213`, `"Signore delle Rune dell'Invidia Risorto"`.
- **Perché:** il blurb Foundry (`revenge-of-the-runelords-bestiary`) dice «Variant female risen runelord». Nella #535 e nella #531 c'era lo stesso errore (Jurah, Kaliphesta, Xirie). Il report del delegato (riga 54) dice «nessun titolo cambiato per il genere».
- **Correzione:** `"Signora delle Rune dell'Invidia Risorta"`.

### M2: Shobhad Enforcer = «Sicario Shobhad»
- **Dove:** `lotto-3.json:225`.
- **Perché:** la decisione del coordinatore e il glossario (riga 189: «Enforcer = sempre **esecutore**») dicono «esecutore».
- **Correzione:** `"Shobhad Enforcer": "Esecutore Shobhad"`. Il testo che dice «sicario» va cambiato a parte.

### M3: Hound Echo in originale, ma i testi lo traducono già
- **Dove:**
  - `lotto-3.json:283` (`original.names`) e `:35`, «Cacophonous Hound Echo» = «Hound Echo Cacofonico»;
  - per la regola Weak/Elite anche «Weak Hound Echo» e «Weak Cacophonous Hound Echo».
- **Perché:**
  - Il report del delegato (riga 29) lo sposta in originale «perché nei testi resta in inglese», ma due testi su tre lo traducono già: `l72.it.json:117` «l'eco di segugio» e `lotto-2.it.json:4255` «l'eco del segugio». Solo `lotto-2.it.json:4458` dice «l'hound echo».
  - È un tipo di creatura (rare, aberration/time, PFS), con varianti. Per la decisione sui tipi comuni va tradotto.
  - La famiglia ha già Hound of Tindalos = Segugio di Tindalos (glossario 159).
- **Correzione:**
  - `"Hound Echo": "Eco di Segugio"` in `names`, da togliere da `original.names`;
  - `"Cacophonous Hound Echo": "Eco di Segugio Cacofonica"`. «Eco» qui è femminile, come «l'eco … sinistra»;
  - nel testo `lotto-2.it.json:4458`, «l'hound echo» → «l'eco di segugio». Nel testo `:4255`, «l'eco del segugio» → «l'eco di segugio», per uniformare.

### M4: altri tipi comuni spostati in originale solo per seguire i testi
Per la decisione del coordinatore questi tornano in `names`, e i testi si cambiano a parte:
- **Demontangle** (`:279`, common, «Variant globster», Gatewalkers). Proposta: «**Groviglio Demoniaco**». Testi `l06.it.json:142-143`: «un demontangle» → «un groviglio demoniaco».
- **Gray Death** (`:282`, rare, spirito non morto, Night of the Gray Death). Proposta: «**Morte Grigia**». Testi `x04.it.json:17,21`: «la gray death» → «la morte grigia».
- **Gritblight** (`:425`, rare, elementale della terra, Wardens of Wildwood). Il delegato l'aveva lasciato in originale come caso dubbio e proponeva «Piaga di Graniglia». È un tipo, quindi va tradotto.
  - Attenzione: il testo `l50.it.json:113` usa già «Piaga di Ayrzul» per la malattia, quindi «Piaga di Graniglia» ripeterebbe «Piaga».
  - Proposta: «**Avvizzitore di Graniglia**», oppure la proposta del delegato. È da decidere tra i «Nomi DA DIRE».
  - Testi `l50.it.json:133-134`: «un gritblight» → la resa scelta.
- **Stone Ghost** (`:287`): **non è un tipo.** È «unique», un umanoide oread di Strength of Thousands, cioè il soprannome di un PNG. Va bene lasciarlo in originale, come Froglegs.
- Gli altri 13 nomi passati all'originale sono PNG o titoli soli, quindi sono giusti: Chaos Gulgamodh e Facade sono unici; Dead Faine; The First Faithful e The Gardener sono titoli soli di Kingmaker; Rain In Cloudy Day; Spectral Devil (unique).

### B1: Mistress Dusklight resta in inglese, ma il titolo si traduce
- **Dove:** `lotto-3.json:284`.
- **Perché:** per la regola 4 dei lotti i titoli dei PNG si traducono (Capitano, Comandante, Principe). Nei background un testo dice già «Menagerie Celeste della Signora Dusklight» (`backgrounds.it.json:635`), mentre altri due dicono ancora «Mistress Dusklight».
- **Correzione:** `"Mistress Dusklight": "Signora Dusklight"` in `names`, e poi uniformare i due background.

### B2: luoghi Zuntisha e Nwanyi
- **Glossario:** nessuno dei due nomi c'è. La regola della riga 11 dice di tradurre i luoghi, di lasciare uguali quelli con la stessa forma italiana (Geb, Sarkoris) e di rendere l'aggettivo all'italiana (Sarkoris → «sarkoriano»).
- **Testi delle creature:** nessuno dei due nomi è reso (`l43.it.json` dice solo «la guardia» e «il difensore»).
- **Cosa fa la tabella:** «Guardia **Zuntishan**» (`:270`) tiene l'aggettivo inglese, mentre «Difensore **Nwanyiano**» (`:177`) lo rende all'italiana. Sono due forme diverse per lo stesso caso.
- **Correzione consigliata:** il complemento con il nome del luogo, che non inventa aggettivi:
  - «**Guardia di Zuntisha**» (Zuntisha è una città di Geb, Blood Lords);
  - «**Difensore di Nwanyi**»;
  - in alternativa «Guardia Zuntishana» e «Difensore Nwanyiano», purché uguali.
- **Oaksteward:** è un'organizzazione (il blurb di Delphon dice «dwarven Oaksteward enforcer»). Resta in originale, come Aspis e Onyx Alliance, quindi «Esecutore degli Oaksteward» va bene. Il testo `lotto-1.it.json:4415` dice già «l'Oaksteward».

### B3: Elven reso in due modi
- **Dove:** `lotto-3.json:79`, «Elven Fence» = «Ricettatore **Elfo**».
- **Perché:** gli altri «Elven» sono aggettivi: Cacciatore Elfico (lotto 4), Portatore di Torcia Elfico (lotto 6), Segugio Elfico (glossario 204). E Dwarven è «Nanico».
- **Correzione:** «Ricettatore Elfico».

### B4: report del delegato
- **Riga 54:** «Nessun titolo è cambiato per il genere» (vedi M1).
- **Righe 29-30 e 88:** dicono che Hound Echo, Gray Death, Demontangle e Stone Ghost restano in originale «come nei testi». Per Hound Echo non è vero (M3).
- **Riga 41:** l'alternativa per Shobhad va tolta (M2).
- **Riga 220:** dice che i luoghi non sono controllati. Ora la verifica c'è (B2).

## Comandi eseguiti
- `node confronta-nomi-lotto.cjs <wt> 3`: 7 discordanze, tutte spiegate.
- `node r535/info.cjs <wt> 3` e grep di glossario, `equipment.it.json` e testi IT: leggono soltanto.

## Non verificato
- Nessun test eseguito: la PR tocca solo JSON di nomi. Il delegato riporta i 4 test del lotto e `test:guardie` verdi.
- Il genere dei PNG senza blurb né titolo di genere.
- Le rese nuove proposte qui (Eco di Segugio, Groviglio Demoniaco, Morte Grigia, la resa di Gritblight): non sono nel glossario e vanno approvate come «Nomi DA DIRE».
- Nessuna prova nel browser.
