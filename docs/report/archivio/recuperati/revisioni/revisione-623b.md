# Revisione #623, delta dei fix M1/B1 (seconda classe: magia)

Diff `a193f3840` → `origin/claude/seconda-classe-magia` (`3a4a52cbf`, comprende la head `1200b8454` più il test del cambio di classe). Solo lettura, nessun test lanciato (le guardie aspettano il PC).

## Esito

**0 alte, 0 medie, 0 basse.** M1 e B1 della revisione precedente (`revisione-seconda-classe-1.md`) sono chiusi.

## M1: la mente dello Psichico

- `getPsychicClassKeyAbility` (`characterChoices.ts:123`) restituisce la caratteristica della mente solo se `classId` è lo Psichico. La proiezione della seconda classe porta la seconda classe come `classId`, quindi la stessa guardia vale per i due blocchi:
  - Psichico + Druido: il blocco principale segue la mente, la proiezione del Druido no (resta Saggezza);
  - Mago + Psichico: il blocco del Mago resta su Intelligenza, la proiezione dello Psichico segue la mente.
- Lettori coperti: `applyPsychicMindKeyAbility` (blocco degli incantesimi), `resolveClassKeyAbility` e `calculateClassDC` (CD di classe). `psychicKeyBoost.ts` aveva già la sua guardia (`isPsychic`). Restano non guardati solo i lettori della mente in sé (`psychicActions`, `CharacterChoiceModal`), che non decidono caratteristiche: corretto.
- Effetto collaterale positivo: una mente rimasta salvata dopo aver cambiato la prima classe da Psichico ad altro non sposta più la CD di classe.
- Test: le due coppie di M1, in tutti e due i versi, compresa la CD di classe del Mago e il punto fisso del ricalcolo.

## B1: il rituale del Negromante

- I rituali aggiunti dalla seconda classe si tracciano in `secondarySpellcasting.classRituals`, come `classFocusSpells`.
  - **Passo 1:** vengono tolti dalla lista comune.
  - **Passo 4:** vengono riaggiunti solo se valgono ancora.
- Sulla proiezione il flag `necromancerData.undeadCreatorRitual` è azzerato, così il passo del Negromante aggiunge sempre il rituale invece di credere di averlo già messo. Il personaggio vero non viene toccato: dalla proiezione torna solo `spellcasting`.
- La seconda classe può solo aggiungere rituali: quelli del giocatore e della prima classe restano. Se il giocatore aveva già aggiunto Create Undead a mano, il rituale non viene tracciato e quindi non viene tolto. Va bene così.
- `KEY_OWNER.classRituals = 'class'`; `migrateCharacter` filtra e toglie le liste vuote dei due campi di tracciamento. Il test del ricaricamento conferma che il blocco salvato si ricarica identico.
- Test: livello giù e su, Doppia Classe spenta, cambio della seconda classe (Druido, Monaco), punto fisso e ricaricamento.

## Altro nel delta

- Il blocco della seconda classe esce sempre con `knownSpells`, `signatureSpells` e `heightenedSpells`. Il test diretto su ogni classe incantatrice (senza passare prima da `migrateCharacter`) è quello giusto: quello vecchio era cieco.

## Nota per la #628

Con lo Psichico come seconda classe, la mente si può scegliere solo dove l'interfaccia la mostra al solo Psichico prima classe. I test di M1 la impostano a mano. Il difetto è descritto in `revisione-628.md` (media).

## Da ricontrollare nel browser

- Fixture Mago + Psichico (o DC1 con la seconda classe cambiata in Psichico), mente con Carisma impostata. Atteso: la linguetta «Mago» resta su Intelligenza con la sua CD, e la CD di classe nella Panoramica è quella di Intelligenza.
