import { z } from "zod";
export const WORKSPACE_PREFERENCE_TIME_ZONE_MAX_LENGTH = 64;
/** True when the runtime recognizes the value as an IANA time zone name. */
export function isValidIanaTimeZone(value) {
    if (!value || value.length > WORKSPACE_PREFERENCE_TIME_ZONE_MAX_LENGTH)
        return false;
    try {
        new Intl.DateTimeFormat("en-US", { timeZone: value });
        return true;
    }
    catch {
        return false;
    }
}
export const updateWorkspacePreferenceSchema = z.object({
    coordinatorWorkspaceEnabled: z.boolean().optional(),
    timeZone: z.string().trim().min(1).max(WORKSPACE_PREFERENCE_TIME_ZONE_MAX_LENGTH)
        .refine(isValidIanaTimeZone, { message: "Use an IANA time zone such as America/Chicago" })
        .optional(),
}).strict().refine(value => value.coordinatorWorkspaceEnabled !== undefined || value.timeZone !== undefined, { message: "Provide coordinatorWorkspaceEnabled or timeZone" });
//# sourceMappingURL=workspace-preferences.js.map