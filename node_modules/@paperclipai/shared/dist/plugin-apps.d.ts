import type { AppDefinition, AppReviewedTools } from "./types/app-definition.js";
import type { ToolRiskLevel } from "./constants.js";
/** Longest namespaced slug the connect API accepts (`galleryKey`). */
export declare const PLUGIN_APP_SLUG_MAX_LENGTH = 300;
export declare function pluginAppSlug(pluginKey: string, appSlug: string): string;
export declare function parsePluginAppSlug(slug: unknown): {
    pluginKey: string;
    appSlug: string;
} | null;
export declare function isPluginAppSlug(slug: unknown): boolean;
/** The catalog entry the host serves for one app a plugin declares. */
export declare function pluginAppDefinition(pluginKey: string, app: AppDefinition): AppDefinition;
/** The connector slug a saved connection or application row was created from. */
export declare function connectionSourceSlug(row: {
    config?: Record<string, unknown> | null;
    transportConfig?: Record<string, unknown> | null;
    metadata?: Record<string, unknown> | null;
}): string | null;
/**
 * Risk for one tool under a connector's reviewed tool list. Provider hints
 * that mark a tool destructive or writable win over the list, so a provider
 * can raise a tool's risk but never lower it below the review.
 */
export declare function reviewedToolRisk(review: AppReviewedTools, tool: {
    name: string;
    annotations?: Record<string, unknown>;
}): ToolRiskLevel;
//# sourceMappingURL=plugin-apps.d.ts.map