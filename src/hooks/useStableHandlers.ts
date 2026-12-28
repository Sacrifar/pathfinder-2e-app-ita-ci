import { useState } from 'react';

/**
 * Returns an object whose functions never change identity but always call the matching
 * function currently in `ref.current`. Lets memoized children receive callbacks that the
 * parent redefines on every render: the parent assigns `ref.current` while rendering
 * (it may do so after an early return, where hooks can no longer be called).
 */
export function useStableHandlers<T extends object>(ref: { current: T | null }): T {
    const [stable] = useState(() => {
        const cache = new Map<PropertyKey, (...args: unknown[]) => unknown>();
        return new Proxy({} as T, {
            get(_target, key) {
                let fn = cache.get(key);
                if (!fn) {
                    fn = (...args: unknown[]) => (ref.current as Record<PropertyKey, (...a: unknown[]) => unknown>)[key](...args);
                    cache.set(key, fn);
                }
                return fn;
            },
        });
    });
    return stable;
}
