import { describe, expect, it } from "vitest";
import {
  decodeProfileShareParam,
  encodeProfileShareParam,
} from "@/extensions/share-codec";
import type { PowerAuditInput } from "@/database/types";

const BASE_PROFILE: PowerAuditInput = {
  level: 55,
  combatPower: 195_000,
  serverDay: 7,
  classBranch: "sorcerer",
  budget: "light",
  currentMap: "Rặng Núi Tro Tàn V",
  totalClassLevel: 44,
  t2ClassLevel: 14,
  atkFlat: 15_400,
  defFlat: 8_200,
  hpFlat: 140_000,
  playerSpd: 7200,
  bossSpd: 5200,
  critRatePct: 24,
  critDmgPct: 110,
  blockRatePct: 10,
  accuracyPct: 22,
  elementalMasteryFlat: 850,
  elementalMasteryPct: 112,
  stellatie: 120,
  skillTickets: 35,
  dawnium: 2400,
  fateFruits: 160,
  petCrystals: 45,
  aurodrasilEnergy: 1400,
  spareGearShards: 18,
  relicRollPct: 45,
};

describe("Task 8 — Profile Share URL Codec (Review Focus #3)", () => {
  it("round-trips PowerAuditInput including equippedLoadout and targetBossId", () => {
    const rich: PowerAuditInput = {
      ...BASE_PROFILE,
      level: 100,
      combatPower: 2_350_000,
      budget: "whale",
      targetBossId: "orochi-heroic-3",
      equippedLoadout: {
        techniques: ["sam-set-than", "thuat-rong-nuoc", "lua-thien-thach", "con-gio-hoan-hy"],
        arcana: ["thi-trien-tuc-thi", "bi-thuat-sam-set", "hao-quang-bat-on", "ma-luc-tuon-trao"],
        mainFantomonId: "nyxarchon",
      },
    };

    const encoded = encodeProfileShareParam(rich);
    expect(encoded.length).toBeGreaterThan(20);
    expect(encoded).not.toMatch(/[+/=]/); // URL-safe Base64

    const decoded = decodeProfileShareParam(encoded, BASE_PROFILE);
    expect(decoded.level).toBe(100);
    expect(decoded.combatPower).toBe(2_350_000);
    expect(decoded.budget).toBe("whale");
    expect(decoded.atkFlat).toBe(15_400);
    expect(decoded.critRatePct).toBe(24);
    expect(decoded.accuracyPct).toBe(22);
    expect(decoded.elementalMasteryFlat).toBe(850);
    expect(decoded.targetBossId).toBe("orochi-heroic-3");
    expect(decoded.equippedLoadout?.mainFantomonId).toBe("nyxarchon");
    expect(decoded.equippedLoadout?.techniques).toHaveLength(4);
  });

  it("falls back safely on malformed, non-object, oversized, or negative inputs (Review Focus #3)", () => {
    expect(decodeProfileShareParam(null, BASE_PROFILE)).toEqual(BASE_PROFILE);
    expect(decodeProfileShareParam(undefined, BASE_PROFILE)).toEqual(BASE_PROFILE);
    expect(decodeProfileShareParam("", BASE_PROFILE)).toEqual(BASE_PROFILE);
    expect(decodeProfileShareParam("%%%NOT_BASE64%%%", BASE_PROFILE)).toEqual(BASE_PROFILE);

    const nonObjectB64 = Buffer.from("null", "utf8").toString("base64url");
    expect(decodeProfileShareParam(nonObjectB64, BASE_PROFILE)).toEqual(BASE_PROFILE);

    const numB64 = Buffer.from("12345", "utf8").toString("base64url");
    expect(decodeProfileShareParam(numB64, BASE_PROFILE)).toEqual(BASE_PROFILE);

    const oversized = "A".repeat(9000);
    expect(decodeProfileShareParam(oversized, BASE_PROFILE)).toEqual(BASE_PROFILE);

    const negativePayload = Buffer.from(
      JSON.stringify({ level: -5, combatPower: Number.NaN, critRatePct: -20, classBranch: "invalid" }),
      "utf8"
    ).toString("base64url");
    const sanitized = decodeProfileShareParam(negativePayload, BASE_PROFILE);
    expect(sanitized.level).toBe(BASE_PROFILE.level);
    expect(sanitized.combatPower).toBe(BASE_PROFILE.combatPower);
    expect(sanitized.critRatePct).toBe(BASE_PROFILE.critRatePct);
    expect(sanitized.classBranch).toBe(BASE_PROFILE.classBranch);
  });
});
