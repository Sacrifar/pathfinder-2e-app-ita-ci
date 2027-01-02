/** Un errore non completa il PG né interrompe gli altri. Il chiamante verifica l'elenco anche in una parte da un solo PG. */
export async function perPersonaggio<T>(gruppo: readonly T[], nome: (caso: T) => string, prova: (caso: T) => void | Promise<void>) {
    const errori: string[] = [];
    for (const caso of gruppo) {
        try {
            await prova(caso);
        } catch (errore) {
            errori.push(nome(caso) + ' · ' + (errore instanceof Error ? errore.stack ?? errore.message : String(errore)));
        }
    }
    return errori;
}
