import { AsyncLocalStorage } from "node:async_hooks";
// One bounded receipt per invocation; children never select their host parent.
export function createInvocationTracer(enabled, record) {
    const active = new AsyncLocalStorage();
    async function withSpan(name, work, attributes) {
        if (!enabled())
            return work();
        const parent = active.getStore();
        // Detached work cannot outlive or inherit a completed invocation receipt.
        if (parent?.closed)
            return work();
        const budget = parent?.budget ?? { remaining: 256 };
        if (budget.remaining-- <= 0)
            return work();
        const clock = parent?.clock ?? { epoch: Date.now(), origin: performance.now() };
        const startTimeMs = clock.epoch + performance.now() - clock.origin;
        const span = { name, startTimeMs, attributes, children: [] };
        const scope = { span, budget, closed: false, clock };
        parent?.span.children?.push(span);
        try {
            return await active.run(scope, work);
        }
        catch (error) {
            span.status = { code: 2 };
            throw error;
        }
        finally {
            scope.closed = true;
            span.endTimeMs = clock.epoch + performance.now() - clock.origin;
            if (!parent) {
                try {
                    record(span);
                }
                catch { }
            }
        }
    }
    function appendSpan(scope, span) {
        if (!scope)
            return false;
        if (!enabled() || scope.closed || scope.budget.remaining-- <= 0)
            return true;
        scope.span.children?.push(span);
        return true;
    }
    return {
        withSpan,
        clock: () => {
            const clock = active.getStore()?.clock ?? { epoch: Date.now(), origin: performance.now() };
            return () => clock.epoch + performance.now() - clock.origin;
        },
        now: () => { const clock = active.getStore()?.clock; return clock ? clock.epoch + performance.now() - clock.origin : Date.now(); },
        isRecording: enabled,
        recordSpan: (span) => appendSpan(active.getStore(), span),
        captureRecorder: () => {
            const scope = active.getStore();
            return (span) => appendSpan(scope, span);
        },
    };
}
//# sourceMappingURL=invocation-tracer.js.map