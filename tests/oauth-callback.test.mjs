import assert from "node:assert/strict";
import test from "node:test";
import {
  describeOAuthTokenError,
  normalizeOAuthCallbackInput,
} from "../src/oauth-callback.ts";

test("normalizes a pasted Google authorization code", () => {
  assert.equal(normalizeOAuthCallbackInput("  4/0Aabcdef  ", "expected-state"), "4/0Aabcdef");
});

test("extracts the code and validates state from a localhost callback URL", () => {
  const callbackUrl =
    "http://localhost:51124/oauth2callback?state=expected-state&code=4%2F0Aabcdef";
  assert.equal(
    normalizeOAuthCallbackInput(callbackUrl, "expected-state"),
    "4/0Aabcdef",
  );
});

test("reports a mismatched callback state", () => {
  assert.throws(
    () =>
      normalizeOAuthCallbackInput(
        "http://localhost:51124/oauth2callback?state=other-state&code=4%2F0Aabcdef",
        "expected-state",
      ),
    /OAuth state did not match/,
  );
});

test("surfaces Google's callback error description", () => {
  assert.throws(
    () =>
      normalizeOAuthCallbackInput(
        "http://localhost:51124/oauth2callback?error=access_denied&error_description=User%20denied",
        "expected-state",
      ),
    /Google OAuth failed: access_denied: User denied/,
  );
});

test("surfaces Google's OAuth error details", () => {
  assert.equal(
    describeOAuthTokenError(
      400,
      '{"error":"invalid_grant","error_description":"Bad Request"}',
    ),
    "Google OAuth token exchange failed (400): invalid_grant: Bad Request",
  );
});
