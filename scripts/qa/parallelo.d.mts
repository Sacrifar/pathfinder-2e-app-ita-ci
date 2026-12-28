export function inParallelo<E, R>(
    elementi: readonly E[],
    quanti: number,
    esegui: (elemento: E, log: (riga: string) => void, indice: number) => Promise<R>,
    scrivi?: (riga: string) => void,
): Promise<R[]>;
export function leggiParalleli(testo: string | undefined, predefinito: number, massimo: number): number | null;
