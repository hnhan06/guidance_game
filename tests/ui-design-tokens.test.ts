import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { MAIN_NAV_ITEMS } from "@/frontend/components/layout/nav-items";

const ROOT = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), "utf8");

const LEGACY_HEX = [
  "131a2a",
  "25314d",
  "2b364d",
  "0b0f19",
  "0e1422",
  "0f1523",
  "192238",
  "161f33",
  "172035",
  "1f2940",
];

const LEGACY_COMPONENTS = [
  "src/frontend/components/classes/ClassTierBuildExplorer.tsx",
  "src/frontend/components/layout/GlobalSearchModal.tsx",
  "src/frontend/components/tools/AccountThresholdsPanel.tsx",
  "src/frontend/components/tools/DailyChecklistPanel.tsx",
  "src/frontend/components/tools/SpdAndTreasurePanel.tsx",
];

describe("Task 6 — Royal Cobalt & Gold design system", () => {
  const css = read("src/app/globals.css");

  it("defines the Cobalt & Gold light/dark tokens and rarity boxes", () => {
    expect(css).toMatch(/--bg-page:\s*#f2f7ff/i);
    expect(css).toMatch(/--bg-page:\s*#050b18/i);
    expect(css).toMatch(/--accent-primary:\s*#1e4fa8/i);
    expect(css).toMatch(/--accent-primary:\s*#6aa8ff/i);
    expect(css).toMatch(/--accent-gold:\s*#c9a24a/i);
    expect(css).toMatch(/--accent-gold:\s*#d9b665/i);
    expect(css).toContain(".sxs-rarity-box");
    for (const rarity of ["N", "R", "SR", "SSR", "UR", "MR", "LR"]) {
      expect(css).toContain(`.sxs-rarity-box[data-rarity="${rarity}"]`);
    }
    expect(css).toContain(".sxs-glass");
    expect(css).toContain(".sxs-bento");
  });

  it("contains zero !important rules and no legacy dark-hex overrides", () => {
    expect(css).not.toContain("!important");
    for (const hex of LEGACY_HEX) {
      expect(css.toLowerCase()).not.toContain(hex);
    }
  });

  it("removed hardcoded legacy dark hex classes from tool and explorer components", () => {
    for (const file of LEGACY_COMPONENTS) {
      const src = read(file).toLowerCase();
      for (const hex of LEGACY_HEX) {
        expect(src, `${file} still uses #${hex}`).not.toContain(`#${hex}`);
      }
    }
  });

  it("deleted the orphaned PowerAuditPanel component", () => {
    expect(fs.existsSync(path.join(ROOT, "src/frontend/components/tools/PowerAuditPanel.tsx"))).toBe(
      false
    );
  });

  it("loads Baloo 2, Be Vietnam Pro and JetBrains Mono with the Vietnamese subset", () => {
    const layout = read("src/app/layout.tsx");
    expect(layout).toContain("Baloo_2");
    expect(layout).toContain("Be_Vietnam_Pro");
    expect(layout).toContain("JetBrains_Mono");
    expect(layout).toContain('"vietnamese"');
  });

  it("exposes 5 main navigation items with hover-reveal labels and Cá nhân CTA last", () => {
    expect(MAIN_NAV_ITEMS.map((i) => i.href)).toEqual([
      "/",
      "/classes",
      "/database",
      "/qa",
      "/agent",
    ]);
    expect(MAIN_NAV_ITEMS.map((i) => i.label)).toEqual([
      "Tổng quan",
      "Hệ phái",
      "Bách khoa Wiki",
      "Hỏi Đáp AI",
      "Cá nhân",
    ]);
    expect(MAIN_NAV_ITEMS.filter((i) => i.cta).map((i) => i.href)).toEqual(["/agent"]);

    const shell = read("src/frontend/components/layout/AppShell.tsx");
    expect(shell).toContain("max-w-0");
    expect(shell).toContain("whitespace-nowrap");
    expect(shell).toContain("sxs-glass");
  });

  it("ships RPG badge components and a Bento homepage wired to the live VN server status", () => {
    const badges = read("src/frontend/components/ui/Badges.tsx");
    expect(badges).toContain("export function GameRarityBadge");
    expect(badges).toContain("export function RpgItemFrame");
    expect(badges).toContain("export function VerificationBadge");
    // existing exports stay intact
    for (const name of ["RarityBadge", "ElementBadge", "TierBadge", "SeverityBadge", "VerdictBadge"]) {
      expect(badges).toContain(`export function ${name}`);
    }

    const home = read("src/app/page.tsx");
    expect(home).toContain("getVnServerStatus");
    expect(home).toContain("sxs-bento");
    expect(home).toContain("Cá Nhân");
  });

  it("removes QUICK_PRESETS and clutter from AgentWorkspace and wires 7-slot/single OCR modes", () => {
    const workspace = read("src/frontend/components/agent/AgentWorkspace.tsx");
    expect(workspace).not.toContain("QUICK_PRESETS");
    expect(workspace).not.toContain("Mẫu nhanh");
    expect(workspace).not.toContain("Mở rộng Bảng Đầy Đủ");
    expect(workspace).not.toContain("SEA");
    expect(workspace).toContain('mode="7-slot"');

    const uploader = read("src/frontend/components/agent/ScreenshotStatUploader.tsx");
    expect(uploader).toContain("OCR_SLOTS");
    expect(uploader).toContain('"7-slot"');
    expect(uploader).toContain('"single"');
    expect(uploader).toContain("Quét ảnh");
    expect(uploader).not.toContain("Quét sâu bằng AI");

    const opponent = read("src/frontend/components/agent/OpponentComparePanel.tsx");
    expect(opponent).toContain('mode="single"');
  });
});
