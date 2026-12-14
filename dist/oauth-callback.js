export function normalizeOAuthCallbackInput(callbackInput, expectedState) {
    const input = callbackInput.trim();
    if (!input)
        throw new Error("Paste the Google OAuth callback URL or authorization code.");
    let code = input;
    let returnedState = null;
    const throwForOAuthError = (params) => {
        if (!params.has("error"))
            return;
        const error = params.get("error");
        const description = params.get("error_description");
        throw new Error(`Google OAuth failed: ${error}${description ? `: ${description}` : ""}`);
    };
    if (/^https?:\/\//i.test(input)) {
        let callback;
        try {
            callback = new URL(input);
        }
        catch {
            throw new Error("The callback URL is invalid.");
        }
        throwForOAuthError(callback.searchParams);
        code = callback.searchParams.get("code") ?? "";
        returnedState = callback.searchParams.get("state");
    }
    else if (/(?:^|[?&])(?:code|error)=/.test(input)) {
        const query = input.includes("?") ? input.slice(input.indexOf("?") + 1) : input;
        const params = new URLSearchParams(query);
        throwForOAuthError(params);
        code = params.get("code") ?? "";
        returnedState = params.get("state");
    }
    if (!code)
        throw new Error("The callback URL does not contain an authorization code.");
    if (returnedState !== null && returnedState !== expectedState) {
        throw new Error("OAuth state did not match. Restart Google sign-in for this account.");
    }
    return code;
}
export function describeOAuthTokenError(status, responseBody) {
    let details = responseBody;
    try {
        const parsed = JSON.parse(responseBody);
        if (parsed && typeof parsed === "object") {
            const body = parsed;
            if (typeof body.error_description === "string" && body.error_description) {
                details =
                    typeof body.error === "string" && body.error
                        ? `${body.error}: ${body.error_description}`
                        : body.error_description;
            }
            else if (typeof body.error === "string" && body.error) {
                details = body.error;
            }
        }
    }
    catch {
        // Keep Google's original response body when it is not JSON.
    }
    return `Google OAuth token exchange failed (${status}): ${details}`;
}
