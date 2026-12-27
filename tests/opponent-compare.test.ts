import { describe, expect, it } from "vitest";
import { compareWithOpponent } from "@/extensions/opponent-compare";
import type { PowerAuditInput } from "@/database/types";

const BASE_PLAYER: PowerAuditInput = {
  level: 95,
  combatPower: 1_500_000,
  serverDay: 38,
  classBranch: "sorcerer",
  budget: "f2p",
  currentMap: "Aqualis XI",
  totalClassLevel: 72,
  t2ClassLevel: 24,
  atkFlat: 50_000,
  defFlat: 22_000,
  hpFlat: 480_000,
  playerSpd: 14_000,
  bossSpd: 12_500,
  critRatePct: 35,
  critDmgPct: 120,
  blockRatePct: 10,
  accuracyPct: 22,
  elementalMasteryFlat: 2_800,
  elementalMasteryPct: 0,
  harmonyLight: 1_500,
  stellatie: 100,
  skillTickets: 20,
  dawnium: 3000,
  fateFruits: 150,
  petCrystals: 40,
  aurodrasilEnergy: 1000,
  spareGearShards: 10,
  relicRollPct: 60,
};

describe("1-vs-1 Opponent Comparison Engine", () => {
  it("computes stat deltas with explicit flat vs % units and prioritized catch-up steps", () => {
    const strongerOpponent: PowerAuditInput = {
      ...BASE_PLAYER,
      combatPower: 2_400_000,
      atkFlat: 74_000,
      elementalMasteryFlat: 4_800,
      critRatePct: 52,
      critDmgPct: 160,
      playerSpd: 17_500,
      harmonyLight: 2_600,
    };

    const report = compareWithOpponent(BASE_PLAYER, strongerOpponent, "griffin");

    expect(report.opponentDps).toBeGreaterThan(report.myDps);
    expect(report.dpsRatioPct).toBeLessThan(100);
    expect(report.radarAxes).toHaveLength(6);

    const masteryDelta = report.statDeltas.find((d) => d.key === "masteryFlat");
    expect(masteryDelta?.unit).toBe("flat");
    expect(masteryDelta?.status).toBe("behind");
    expect(masteryDelta?.gap).toBe(2000);

    const critDelta = report.statDeltas.find((d) => d.key === "critRatePct");
    expect(critDelta?.unit).toBe("%");
    expect(critDelta?.status).toBe("behind");

    expect(report.catchUpPlan.length).toBeGreaterThanOrEqual(3);
    expect(report.catchUpPlan[0].estimatedGainPct).toBeGreaterThan(0);
  });

  it("reports ahead/even status when player is stronger than opponent", () => {
    const weakerOpponent: PowerAuditInput = {
      ...BASE_PLAYER,
      combatPower: 900_000,
      atkFlat: 32_000,
      elementalMasteryFlat: 1_500,
      critRatePct: 22,
    };

    const report = compareWithOpponent(BASE_PLAYER, weakerOpponent, "griffin");
    expect(report.myDps).toBeGreaterThan(report.opponentDps);
    expect(report.dpsRatioPct).toBeGreaterThan(100);
    expect(report.catchUpPlan[0].id).toBe("catchup-ahead");
  });
});
