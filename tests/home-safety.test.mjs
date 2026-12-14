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

test("allows external skill mounts but rejects pool-account and OAuth credential links", async (t) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "agy-home-"));
  t.after(() => fs.rm(root, { recursive: true, force: true }));

  const poolRoot = path.join(root, "pool");
  const homeDir = path.join(poolRoot, "company", "account");
  const skillsDir = path.join(homeDir, ".gemini", "antigravity-cli", "skills");
  const otherAccountDir = path.join(poolRoot, "company", "other-account");
  const externalSkillsDir = path.join(root, "paperclip-skills", "complain");
  await fs.mkdir(skillsDir, { recursive: true });
  await fs.mkdir(otherAccountDir, { recursive: true });
  await fs.mkdir(externalSkillsDir, { recursive: true });

  const skillLink = path.join(skillsDir, "complain");
  await fs.symlink(externalSkillsDir, skillLink);
  await assert.doesNotReject(assertHomeSymlinksStayWithin(homeDir));

  await fs.unlink(skillLink);
  const otherAccountLink = path.join(skillsDir, "other-account");
  await fs.symlink(otherAccountDir, otherAccountLink);
  await assert.rejects(
    assertHomeSymlinksStayWithin(homeDir),
    /Refusing symlink outside isolated OAuth HOME/,
  );

  await fs.unlink(otherAccountLink);
  const oauthCredentials = path.join(homeDir, ".gemini", "oauth_creds.json");
  const oauthSource = path.join(externalSkillsDir, "oauth-source.json");
  await fs.writeFile(oauthSource, "{}");
  await fs.symlink(oauthSource, oauthCredentials);
  await assert.rejects(
    assertHomeSymlinksStayWithin(homeDir),
    /Refusing symlink to OAuth credentials/,
  );
});
