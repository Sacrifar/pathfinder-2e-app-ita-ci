import { isRemovalFailure } from './gmSession';

export function sessionErrorKey(error: unknown) {
    const code = (error as { code?: string } | null)?.code;
    if (code === 'unavailable' || code === 'deadline-exceeded' || (error instanceof Error && error.message === 'timeout')) {
        return 'mobileSheet.session.error';
    }
    return error instanceof Error && error.message === 'missing' ? 'gm.deleteSessionMissing' : 'gm.sessionError';
}

/** A deleted table revokes its listeners' read access. Keep unrelated errors visible even if the user has since left. */
export async function reportSessionListenerFailure(code: string, error: unknown, label: string, showError?: () => void) {
    const denied = (error as { code?: string } | null)?.code === 'permission-denied';
    const removed = (denied || showError) && await isRemovalFailure(code, error);
    if (!removed || !denied) console.error(label, error);
    if (!removed) showError?.();
}
