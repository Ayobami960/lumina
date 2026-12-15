let open = false;
const listeners = new Set<() => void>();

export function accountMenuOpen() {
    return open;
}


export function setAccountMenuOpen(next: boolean) {
    if (open === next) return;
    open = next;
    for (const listener of listeners) listener();
}

export function subscribeAccountMenu(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}