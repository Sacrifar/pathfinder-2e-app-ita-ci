# Fix QA n257: testi, Psichico, Spadaccino, rune, Fucile Ragno

## Esito
Fatti i 7 punti del brief. Branch `claude/fix-qa-n257-testi` (base c37ae8b16).

## File e comportamento
- Menti coscienti: nomi di incantesimo maiuscoli (`classSpecializationDescriptionsIt.ts`, `classFeatureDescriptionsIt/psychic.ts`). Restano minuscoli gli usi comuni («lo scudo si abbassa», «mani telecinetiche»). «Mente Conscia» → «Mente Cosciente» (due modali, `it.ts`, `translations.ts`).
- Fucile Ragno: nel dettaglio dell'arma dello zaino (`GearPanel`, funzione `withWeaponDice`) il veleno persistente usa i dadi effettivi con le rune del personaggio (1d4+2 con Colpo Potente, +3 Superiore, +4 Maggiore). Senza l'oggetto (Sfoglia, scelta di una nuova arma) il parser scrive «1d4 + 1 per dado di danno dell'arma». Drake Rifle e Hydrocannon hanno già l'etichetta a parole: invariati.
  Per il QA: aggiungere un Fucile Ragno allo zaino, aprirne il dettaglio (1d4+2), mettere Colpo Potente Superiore (1d4+3); in Sfoglia la frase generica. `test:guardie` non è stato rilanciato dopo questa parte (indicazione del coordinatore).
  Foundry: `@Damage[(1d4+@item.system.damage.dice)[persistent,poison]]`.
- Rune dell'armatura: «Ingombro», «un bonus di oggetto di +N» (tutte le righe del file, non solo quelle citate).
- «penalità di oggetto di –N» in `equipment.it.json` e `it.ts` (`weapons.improvisedHint`).
- Spadaccino: «Intrattenere», «Furto» (anche altri tre talenti in `feats.it.json`), «privilegio di classe Panache», «Sfrecci con eleganza tra i combattenti».
- Nomi composti, solo italiano (decisione del coordinatore): nome base, «+N», poi rune e materiale in un'unica parentesi; i gradi perdono la loro parentesi. L'inglese è invariato. Funzione unica `italianItemName` in `weaponName.ts`.

  | tipo | prima | dopo |
  |---|---|---|
  | arma | +2 Colpo Potente Infuocata Gelida (Superiore) Spada Corta | Spada Corta +2 (Colpo Potente, Infuocata, Gelida Superiore) |
  | armatura | +2 Resiliente Corazza | Corazza +2 (Resiliente) |
  | scudo | Animata Scudo d'Acciaio | Scudo d'Acciaio (Animata) |

  - Chi compone: scheda (`DefensePanel`, `WeaponsPanel`), inventario e vendita (`inventoryData`, `GearSellSection`), Colpi (`strikeData`), stampa (`printSheet`, `printInventory`), finestra delle opzioni dell'arma: tutti passano dalle tre funzioni dei nomi. Per condivisione e GM non ho trovato chiamate a queste funzioni.
  - Nome salvato: `WeaponsPanel` salva il nome composto nella lingua dell'interfaccia, `DefensePanel` in inglese. Con grep sui confronti di `.name` non ho trovato codice che riconosca l'oggetto dal nome composto (`inventorWeapon.ts` confronta il valore salvato intero, con ripiego sul nome base).
  - Test cambiati (tutti perché attendevano il vecchio ordine italiano): `DefensePanelStoredName`, `InventorModal.oldWeaponName`, `ItemActivationsSection`, `OptionsModalsIt`, `runeBaseNamesIt`, `runeGradeNamesIt`, `customMaterials`, `mythicRunes`, `oldSavedItemName`, `weaponName`, `shieldName`, `qaFixturesO3S3`.
  - Dopo il cambio: 166 file di test pertinenti verdi, `tsc -b` pulito.
- Traboccare dell'Essenza: tolta la frase «All'8° livello…», resta la parentesi generata.

### Rilievi della revisione #593 (5 basse, corretti)
- B1: il grado del materiale è «di grado alto» / «di grado basso».
- B2: le copie uguali si numerano «· 2» (tendine di Campione ed Esemplare; Inventore «· 1», «· 2»), in entrambe le lingue.
- B3: frase generica tra parentesi, «(1d4 + 1 per dado di danno dell'arma) danni persistenti da veleno»; stessa cosa in inglese.
- B4: «il tuo Proiettile Telecinetico può volare».
- B5: «penalità di oggetto di -N» nelle righe segnalate e in quella con «–1».
- 12 file di test pertinenti verdi; test:guardie rilanciato dopo questi fix: tutto verde in 528 s (copre anche la parte del Fucile Ragno).

## Comandi eseguiti
- `vitest` su 32 file pertinenti (maxForks=2): 3182 verdi, 30 saltati.
- `npx tsc -b`: pulito.
- test:guardie: tutto verde in 570 s, dopo l'unione di `origin/lavoro/migliorie-6` (ddece5be0).

## Checklist
1. Test rosso prima: no, vedi sotto. 2. Due lingue: sì. 3. Inglese in UI italiana: n.a. 4. Slug/_id: n.a. 5. Livello: n.a. 6. Pannello situazionale: n.a. 7. Dati non salvati: sì, il nome è ricomposto, la formula sta solo nella descrizione. 8. Desktop/mobile: sì, stessi testi; da guardare. 9. Doppia applicazione: n.a. 10. Report = codice: sì. 11. Regola dal manuale: no, usata la formula Foundry confermata dal QA. 12. Advisor: sì. 13. Estensioni: sì, elencate. 14. Test dell'area: sì. 15. Lettori: `description` e `rawDescription` delle armi. 16. Collisioni: n.a.

## Test visti rossi prima del fix
Nessuno eseguito rosso: i test sono stati scritti insieme o dopo la correzione. Per `psychicMindSpellCase.test.ts` ho solo contato con grep le forme minuscole presenti sulla base.

## Da ricontrollare nel browser
- Scheda Psichico → privilegio e finestra «Mente Cosciente»: nomi di incantesimo maiuscoli nelle sei menti (1440 e 375).
- Sfoglia → oggetti → Fucile Ragno, IT ed EN: la frase generica «1 per dado di danno dell'arma» / «1 per weapon damage die»; nello zaino i numeri (vedi sopra).
- Fixture O3S3 (`qaFixturesO3S3.ts`), scheda e stampa in italiano: «Scudo d'Acciaio (Animata)».

## Non verificato
Browser: le schermate a 1440 e 375 di scheda e inventario **non sono state fatte** (le farà il QA n258, decisione del coordinatore). Da guardare con la fixture `O3S3-guerriero-rune-armatura-scudo-L8` in italiano: «Spada Corta +2 (Colpo Potente, Infuocata, Gelida Superiore)» nei Colpi, «Corazza +2 (Resiliente)» e «Scudo d'Acciaio (Animata)» in Difese, inventario e stampa; a 375 i nomi lunghi non devono uscire dal riquadro. Il collegamento in `GearPanel` non ha un test sul pannello disegnato: sono provati la funzione e il testo finale.
