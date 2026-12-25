import { describe, expect, it } from "vitest";
import {
  CATALOG_SKILLS,
  CLASS_BRANCHES,
  resolveDatabaseRouteEntry,
} from "@/database";

describe("Task 7 — Encyclopedia routes & class build resolution", () => {
  it("resolves every skill in CATALOG_SKILLS under /database/skills/[slug]", () => {
    for (const skill of CATALOG_SKILLS) {
      const entry = resolveDatabaseRouteEntry("skills", skill.slug);
      expect(entry, `Missing route entry for skill ${skill.slug}`).not.toBeNull();
      expect(entry?.category).toBe("skills");
      expect(entry?.slug).toBe(skill.slug);
    }
  });

  it("resolves Holy Beast yamata-no-orochi and returns null for invalid categories or slugs (Review Focus #4)", () => {
    const orochi = resolveDatabaseRouteEntry("monsters", "yamata-no-orochi");
    expect(orochi).not.toBeNull();
    expect(orochi?.nameVi).toContain("Orochi");

    expect(resolveDatabaseRouteEntry("invalid-cat", "foo")).toBeNull();
    expect(resolveDatabaseRouteEntry("skills", "missing-slug")).toBeNull();
    expect(resolveDatabaseRouteEntry("monsters", "")).toBeNull();
  });

  it("resolves CLASS_BRANCHES combo skillSlugs to valid skills routes", () => {
    let checked = 0;
    for (const branch of CLASS_BRANCHES) {
      for (const combo of branch.skillCombos) {
        for (const slot of [...combo.activeSkills, ...combo.passiveCharms]) {
          if (slot.skillSlug) {
            const resolved = resolveDatabaseRouteEntry("skills", slot.skillSlug);
            expect(
              resolved,
              `Combo ${combo.id} slot ${slot.nameVi} (${slot.skillSlug}) failed to resolve`
            ).not.toBeNull();
            checked++;
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(20);
  });
});
