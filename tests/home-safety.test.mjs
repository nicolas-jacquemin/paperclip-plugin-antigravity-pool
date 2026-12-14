import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { assertHomeSymlinksStayWithin } from "../src/home-safety.ts";

test("allows runtime logs and symlinks pointing within an account HOME", async (t) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "agy-home-"));
  t.after(() => fs.rm(root, { recursive: true, force: true }));

  const homeDir = path.join(root, "company", "account");
  const cliDir = path.join(homeDir, ".gemini", "antigravity-cli");
  await fs.mkdir(cliDir, { recursive: true });
  await fs.writeFile(path.join(cliDir, "cli.log"), "agy runtime log");
  await fs.symlink("cli.log", path.join(cliDir, "cli-log-link"));

  await assert.doesNotReject(assertHomeSymlinksStayWithin(homeDir));
});

test("rejects symlinks pointing to another account HOME", async (t) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "agy-home-"));
  t.after(() => fs.rm(root, { recursive: true, force: true }));

  const homeDir = path.join(root, "company", "account");
  const otherHomeDir = path.join(root, "company", "other-account");
  const cliDir = path.join(homeDir, ".gemini", "antigravity-cli");
  await fs.mkdir(cliDir, { recursive: true });
  await fs.mkdir(otherHomeDir, { recursive: true });
  await fs.writeFile(path.join(otherHomeDir, "credentials"), "other account");
  await fs.symlink(
    path.join(otherHomeDir, "credentials"),
    path.join(cliDir, "external-link"),
  );

  await assert.rejects(
    assertHomeSymlinksStayWithin(homeDir),
    /Refusing symlink outside isolated OAuth HOME/,
  );
});
