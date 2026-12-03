import { z } from "zod";
/** Instance-personal presentation preference. Never changes company capabilities. */
export interface WorkspacePreference {
    userId: string;
    coordinatorWorkspaceEnabled: boolean;
    /** IANA time zone reported by the person's browser, or null when unknown. */
    timeZone: string | null;
    updatedAt: string | null;
}
export declare const WORKSPACE_PREFERENCE_TIME_ZONE_MAX_LENGTH = 64;
/** True when the runtime recognizes the value as an IANA time zone name. */
export declare function isValidIanaTimeZone(value: string): boolean;
export declare const updateWorkspacePreferenceSchema: z.ZodObject<{
    coordinatorWorkspaceEnabled: z.ZodOptional<z.ZodBoolean>;
    timeZone: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type UpdateWorkspacePreference = z.infer<typeof updateWorkspacePreferenceSchema>;
//# sourceMappingURL=workspace-preferences.d.ts.map