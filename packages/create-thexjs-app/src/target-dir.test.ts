import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  createTargetDir,
  mergeTree,
  removePartialScaffold,
  runWithScaffoldRollback,
} from "./templates";

describe("createTargetDir", () => {
  let fixtureRoot: string;

  beforeAll(() => {
    fixtureRoot = mkdtempSync(join(tmpdir(), "x-target-dir-"));
  });

  afterAll(() => {
    rmSync(fixtureRoot, { recursive: true, force: true });
  });

  test("creates a missing target directory", () => {
    const targetDir = join(fixtureRoot, "fresh-app");
    createTargetDir(targetDir);
    expect(existsSync(targetDir)).toBe(true);
  });

  test("accepts a pre-existing empty target directory", () => {
    const targetDir = join(fixtureRoot, "empty-app");
    mkdirSync(targetDir);
    expect(() => createTargetDir(targetDir)).not.toThrow();
  });

  test("rejects a target directory another run filled after the initial check", () => {
    // Simulates a concurrent invocation creating the project between the
    // empty-dir check and the create step.
    const targetDir = join(fixtureRoot, "raced-app");
    mkdirSync(targetDir);
    writeFileSync(join(targetDir, "package.json"), "{}");

    expect(() => createTargetDir(targetDir)).toThrow(
      'Directory "raced-app" already exists and is not empty.',
    );
    expect(readFileSync(join(targetDir, "package.json"), "utf8")).toBe("{}");
  });
});

// Root ignores directory permissions, so the read-only simulation cannot fail there.
const asRoot = typeof process.getuid === "function" && process.getuid() === 0;

describe("runWithScaffoldRollback", () => {
  let fixtureRoot: string;
  let addonDir: string;

  beforeAll(() => {
    fixtureRoot = mkdtempSync(join(tmpdir(), "x-partial-scaffold-"));
    addonDir = join(fixtureRoot, "addon");
    mkdirSync(join(addonDir, "src"), { recursive: true });
    writeFileSync(join(addonDir, "src", "index.ts"), "export {};");
  });

  afterAll(() => {
    rmSync(fixtureRoot, { recursive: true, force: true });
  });

  test.skipIf(asRoot)(
    "rolls back a target directory left half-written by a failed copy",
    async () => {
      const targetDir = join(fixtureRoot, "failed-app");
      createTargetDir(targetDir);
      // A read-only subpath makes the addon copy fail after an earlier file was written.
      mkdirSync(join(targetDir, "src"));
      chmodSync(join(targetDir, "src"), 0o555);

      try {
        await expect(
          runWithScaffoldRollback(targetDir, "failed-app", false, (setStep) => {
            setStep("copy the base template");
            writeFileSync(join(targetDir, "package.json"), "{}");
            setStep("copy the addon");
            mergeTree(addonDir, targetDir);
          }),
        ).rejects.toThrow(
          /Could not copy the addon: .*Removed the partial "failed-app" so you can retry\./,
        );
        expect(existsSync(targetDir)).toBe(false);

        // A retry is no longer blocked by the "not empty" check.
        expect(() => createTargetDir(targetDir)).not.toThrow();
      } finally {
        if (existsSync(join(targetDir, "src"))) chmodSync(join(targetDir, "src"), 0o755);
      }
    },
  );

  test("keeps a directory that existed before the run and only empties it on failure", async () => {
    const targetDir = join(fixtureRoot, "preexisting-app");
    mkdirSync(targetDir);

    await expect(
      runWithScaffoldRollback(targetDir, "preexisting-app", true, (setStep) => {
        setStep("copy the addon");
        mergeTree(addonDir, targetDir);
        setStep("write package.json and x.config.ts");
        throw new Error("disk full");
      }),
    ).rejects.toThrow(
      'Could not write package.json and x.config.ts: disk full. Removed the partial "preexisting-app" so you can retry.',
    );

    expect(existsSync(targetDir)).toBe(true);
    expect(readdirSync(targetDir)).toEqual([]);
  });

  test("does nothing when the target directory is already gone", () => {
    expect(() => removePartialScaffold(join(fixtureRoot, "missing-app"), false)).not.toThrow();
  });
});
