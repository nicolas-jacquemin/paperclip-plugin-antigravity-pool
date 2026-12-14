import fs from "node:fs/promises";
import path from "node:path";
export async function assertHomeSymlinksStayWithin(homeDir) {
    const homeInfo = await fs.lstat(homeDir);
    if (!homeInfo.isDirectory() || homeInfo.isSymbolicLink()) {
        throw new Error(`Refusing non-directory or symbolic-link OAuth HOME: ${homeDir}`);
    }
    const resolvedHomeDir = await fs.realpath(homeDir);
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
                if (!realTarget.startsWith(`${resolvedHomeDir}${path.sep}`)) {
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
