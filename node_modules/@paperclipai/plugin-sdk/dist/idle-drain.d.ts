export type PluginIdleHold = {
    ownerId: string;
    expiresAt: number;
};
export type PluginIdleWork = "none" | "present" | "unknown";
/** Worker admission stays closed for the exact bounded hold. A caller timeout
 * never releases a token: only the actual operation's settlement does. */
export declare function createPluginIdleDrain(): {
    begin: () => () => void;
    prepare: (requested: PluginIdleHold, inspect?: (signal: AbortSignal) => Promise<PluginIdleWork>) => Promise<PluginIdleWork>;
    release: (ownerId: string) => void;
    close: () => void;
};
//# sourceMappingURL=idle-drain.d.ts.map