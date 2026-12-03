import { z } from "zod";
/**
 * Loose JSON Schema object check shared by plugin manifests and tool catalog
 * validators. Accepts any object with a `type`, `$ref`, or composition keyword
 * (`oneOf`/`anyOf`/`allOf`), and the empty object. Kept in its own module so
 * those validators can import each other without a load-order cycle.
 *
 * @see PLUGIN_SPEC.md §10.1 — Manifest shape
 */
export declare const jsonSchemaSchema: z.ZodRecord<z.ZodString, z.ZodUnknown>;
//# sourceMappingURL=json-schema.d.ts.map