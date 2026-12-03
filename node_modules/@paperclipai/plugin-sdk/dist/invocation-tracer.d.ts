import type { PluginSpanRecord } from "./protocol.js";
export declare function createInvocationTracer(enabled: () => boolean, record: (span: PluginSpanRecord) => void): {
    withSpan: <T>(name: string, work: () => T | Promise<T>, attributes?: Record<string, string | number | boolean>) => Promise<T>;
    clock: () => () => number;
    now: () => number;
    isRecording: () => boolean;
    recordSpan: (span: PluginSpanRecord) => boolean;
    captureRecorder: () => (span: PluginSpanRecord) => boolean;
};
//# sourceMappingURL=invocation-tracer.d.ts.map