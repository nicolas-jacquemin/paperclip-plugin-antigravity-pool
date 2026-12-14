import fs from "node:fs/promises";
import path from "node:path";
const OAUTH_CREDENTIAL_FILE_NAMES = new Set([
    "antigravity-oauth-token",
    "application_default_credentials.json",
    "access_tokens.db",
    "client_secret.json",
    "credentials.json",
    "credentials.db",
    "google_accounts.json",
    "oauth_creds.json",
    "oauth2.keys.json",
    "refresh_token.json",
    "token.json",
]);
const EXTERNAL_SKILL_ROOTS = ["/app/data/instances", "/paperclip"];
function isWithin(parent, candidate) {
    const relative = path.relative(parent, candidate);
    return relative === "" || (!relative.startsWith(`..${path.sep}`) && relative !== ".." && !path.isAbsolute(relative));
}
export async function assertHomeSymlinksStayWithin(homeDir) {
    const homeInfo = await fs.lstat(homeDir);
    if (!homeInfo.isDirectory() || homeInfo.isSymbolicLink()) {
        throw new Error(`Refusing non-directory or symbolic-link OAuth HOME: ${homeDir}`);
    }
    const resolvedHomeDir = await fs.realpath(homeDir);
    const poolRoot = path.resolve(resolvedHomeDir, "..", "..");
    const skillsDir = path.join(resolvedHomeDir, ".gemini", "antigravity-cli", "skills");
    async function inspectDirectory(directory) {
        const resolvedDirectory = await fs.realpath(directory);
        if (resolvedDirectory !== resolvedHomeDir &&
            !resolvedDirectory.startsWith(`${resolvedHomeDir}${path.sep}`)) {
            throw new Error(`Refusing directory outside isolated OAuth HOME: ${directory}`);
        }
        await fs.chmod(resolvedDirectory, 0o700);
        for (const entry of await fs.readdir(resolvedDirectory, { withFileTypes: true })) {
            const entryPath = path.join(resolvedDirectory, entry.name);
            const info = await fs.lstat(entryPath);
            if (info.isSymbolicLink()) {
                const realTarget = await fs.realpath(entryPath);
                const isOAuthCredential = OAUTH_CREDENTIAL_FILE_NAMES.has(path.basename(entryPath).toLowerCase()) ||
                    OAUTH_CREDENTIAL_FILE_NAMES.has(path.basename(realTarget).toLowerCase());
                if (isOAuthCredential) {
                    throw new Error(`Refusing symlink to OAuth credentials: ${entryPath}`);
                }
                const outsideHome = !isWithin(resolvedHomeDir, realTarget);
                const pointsToAnotherPoolAccount = outsideHome && isWithin(poolRoot, realTarget);
                if (pointsToAnotherPoolAccount) {
                    throw new Error(`Refusing symlink outside isolated OAuth HOME: ${entryPath}`);
                }
                if (outsideHome &&
                    !isWithin(skillsDir, entryPath) &&
                    !EXTERNAL_SKILL_ROOTS.some((root) => isWithin(root, realTarget))) {
                    throw new Error(`Refusing symlink outside isolated OAuth HOME: ${entryPath}`);
                }
            }
            else if (info.isDirectory()) {
                await inspectDirectory(entryPath);
            }
        }
    }
    await inspectDirectory(resolvedHomeDir);
}
