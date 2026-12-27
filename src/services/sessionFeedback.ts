import { isRemovalFailure } from './gmSession';

export function sessionErrorKey(error: unknown) {
    return error instanceof Error && error.message === 'missing' ? 'gm.deleteSessionMissing' : 'gm.sessionError';
}

/** A deleted table revokes its listeners' read access. Keep unrelated errors visible even if the user has since left. */
export async function reportSessionListenerFailure(code: string, error: unknown, label: string, showError?: () => void) {
    const removed = await isRemovalFailure(code, error);
    if (!removed || (error as { code?: string } | null)?.code !== 'permission-denied') console.error(label, error);
    if (!removed) showError?.();
}
