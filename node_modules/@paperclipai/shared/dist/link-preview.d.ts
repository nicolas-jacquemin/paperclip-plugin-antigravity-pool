/** Host-owned link metadata. Providers do not supply markup or fetch URLs. */
export interface LinkPreviewTarget {
    provider: string;
    kind: string;
    canonicalUrl: string;
    label: string;
}
export type LinkPreviewState = "unknown" | "open" | "draft" | "merged" | "closed" | "conflicts";
export interface LinkPreview {
    target: LinkPreviewTarget;
    title: string;
    state: LinkPreviewState;
    author: string | null;
    updatedAt: string | null;
}
export interface LinkPreviewResult {
    preview: LinkPreview | null;
    /** Remaining cache lifetime; zero means stale. This does not schedule a refresh. */
    maxAgeMs: number;
}
export declare const LINK_PREVIEW_BATCH_LIMIT = 50;
export interface LinkPreviewBatchResult {
    results: Record<string, LinkPreviewResult>;
}
/** Recognition only. Never contacts a remote service or changes navigation. */
export declare function recognizeLinkPreview(href: string | null | undefined): LinkPreviewTarget | null;
//# sourceMappingURL=link-preview.d.ts.map