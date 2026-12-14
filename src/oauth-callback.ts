export function normalizeOAuthCallbackInput(
  callbackInput: string,
  expectedState: string,
): string {
  const input = callbackInput.trim();
  if (!input) throw new Error("Paste the Google OAuth callback URL or authorization code.");

  let code = input;
  let returnedState: string | null = null;
  const throwForOAuthError = (params: URLSearchParams) => {
    if (!params.has("error")) return;
    const error = params.get("error");
    const description = params.get("error_description");
    throw new Error(
      `Google OAuth failed: ${error}${description ? `: ${description}` : ""}`,
    );
  };
  if (/^https?:\/\//i.test(input)) {
    let callback: URL;
    try {
      callback = new URL(input);
    } catch {
      throw new Error("The callback URL is invalid.");
    }
    throwForOAuthError(callback.searchParams);
    code = callback.searchParams.get("code") ?? "";
    returnedState = callback.searchParams.get("state");
  } else if (/(?:^|[?&])(?:code|error)=/.test(input)) {
    const query = input.includes("?") ? input.slice(input.indexOf("?") + 1) : input;
    const params = new URLSearchParams(query);
    throwForOAuthError(params);
    code = params.get("code") ?? "";
    returnedState = params.get("state");
  }
  if (!code) throw new Error("The callback URL does not contain an authorization code.");
  if (returnedState !== null && returnedState !== expectedState) {
    throw new Error("OAuth state did not match. Restart Google sign-in for this account.");
  }
  return code;
}

export function describeOAuthTokenError(status: number, responseBody: string): string {
  let details = responseBody;
  try {
    const parsed: unknown = JSON.parse(responseBody);
    if (parsed && typeof parsed === "object") {
      const body = parsed as { error?: unknown; error_description?: unknown };
      if (typeof body.error_description === "string" && body.error_description) {
        details =
          typeof body.error === "string" && body.error
            ? `${body.error}: ${body.error_description}`
            : body.error_description;
      } else if (typeof body.error === "string" && body.error) {
        details = body.error;
      }
    }
  } catch {
    // Keep Google's original response body when it is not JSON.
  }
  return `Google OAuth token exchange failed (${status}): ${details}`;
}
