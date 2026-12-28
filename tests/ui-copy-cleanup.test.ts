import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();

function collectTsFiles(dirRel: string): string[] {
  const startDir = path.join(ROOT, dirRel);
  if (!fs.existsSync(startDir)) return [];

  const results: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
        results.push(fullPath);
      }
    }
  };
  walk(startDir);
  return results;
}

describe("Task 5 — UI copy cleanup & AssistantDashboard homepage", () => {
  const uiFiles = [
    ...collectTsFiles("src/app"),
    ...collectTsFiles("src/frontend/components"),
  ];

  it("finds UI files to scan", () => {
    expect(uiFiles.length).toBeGreaterThan(0);
  });

  it("has zero occurrences of \\bSEA\\b across src/app and src/frontend/components", () => {
    const offenders: string[] = [];
    for (const filePath of uiFiles) {
      const content = fs.readFileSync(filePath, "utf8");
      if (/\bSEA\b/.test(content)) {
        offenders.push(path.relative(ROOT, filePath));
      }
    }
    expect(offenders, `Files still containing SEA: ${offenders.join(", ")}`).toEqual([]);
  });

  it("has zero occurrences of 'Mẫu nhanh' or 'Model gemini' across src/app and src/frontend/components", () => {
    const offenders: string[] = [];
    for (const filePath of uiFiles) {
      const content = fs.readFileSync(filePath, "utf8");
      if (/Mẫu nhanh/i.test(content) || /Model gemini/i.test(content)) {
        offenders.push(path.relative(ROOT, filePath));
      }
    }
    expect(
      offenders,
      `Files still containing Mẫu nhanh / Model gemini: ${offenders.join(", ")}`
    ).toEqual([]);
  });

  it("renders AssistantDashboard in src/app/page.tsx", () => {
    const home = fs.readFileSync(path.join(ROOT, "src/app/page.tsx"), "utf8");
    expect(home).toContain("AssistantDashboard");
  });
});
