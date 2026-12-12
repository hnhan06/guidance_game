import { describe, expect, it } from "vitest";
import { analyzeCurrentPower, parseGameNumber } from "@/extensions/power-audit";
import { evaluateSixThresholds } from "@/extensions/account-checker";
import { calculateSpdAnalysis } from "@/extensions/spd-calculator";
import { calculateBedExpStatus, calculateTreasureProgress } from "@/extensions/treasure-tracker";
import type { PowerAuditInput } from "@/database/types";

const sampleLv55Input: PowerAuditInput = {
  level: 55,
  combatPower: 195000,
  serverDay: 7,
  classBranch: "sorcerer",
  budget: "light",
  currentMap: "Rặng Núi Tro Tàn V",
  totalClassLevel: 44,
  t2ClassLevel: 14,
  elementalMasteryPct: 112,
  blockRatePct: 10,
  critRatePct: 38,
  accuracyPct: 22,
  playerSpd: 7200,
  bossSpd: 5200,
  stellatie: 120,
  skillTickets: 35,
  dawnium: 2400,
  fateFruits: 160,
  petCrystals: 45,
  aurodrasilEnergy: 1400,
  spareGearShards: 18,
  relicRollPct: 45,
};

describe("Extensions Layer — Power Audit & Calculators", () => {
  it("analyzes Lv 55 / 195k LC snapshot with gacha & surplus inventory verdicts", () => {
    const report = analyzeCurrentPower(sampleLv55Input);
    expect(report.detectedTier).toBe("T2");
    expect(report.expectedLcForLevel).toBeGreaterThan(190000);
    expect(report.gachaDecisions).toHaveLength(3);
    expect(report.inventoryVerdicts.length).toBeGreaterThanOrEqual(6);
    // Dawnium < 3000 triggers hoard verdict & warning
    const dawniumVerdict = report.inventoryVerdicts.find((v) => v.item.includes("Dawnium"));
    expect(dawniumVerdict?.action).toBe("hoard");
    // Sorcerer with >= 100% EM gets Lightning skill swap tip
    expect(report.realPowerActions.some((a) => a.includes("Bí Thuật Sấm Sét"))).toBe(true);
    // Energy < 3240 triggers hoard verdict
    const energyVerdict = report.inventoryVerdicts.find((v) => v.item.includes("Aurodrasil"));
    expect(energyVerdict?.action).toBe("hoard");
  });

  it("handles zero and negative inputs safely without NaN or Infinity (Review Focus #1)", () => {
    const weirdReport = analyzeCurrentPower({
      ...sampleLv55Input,
      level: 0,
      combatPower: -100,
      bossSpd: 0,
      playerSpd: -50,
      aurodrasilEnergy: -50,
    });
    expect(Number.isFinite(weirdReport.lcRatioPct)).toBe(true);
    expect(weirdReport.detectedTier).toBe("T1");

    const spdZero = calculateSpdAnalysis(5000, 0);
    expect(spdZero.ratio).toBe(0);
    expect(spdZero.severity).toBe("warn");

    const treasureNeg = calculateTreasureProgress(-50);
    expect(treasureNeg.currentEnergy).toBe(0);
    expect(treasureNeg.missingEnergy).toBe(3240);
  });

  it("enforces class-specific thresholds and 48/16 hard stop alert (Review Focus #4)", () => {
    const knightResult = evaluateSixThresholds({
      classBranch: "knight",
      budget: "f2p",
      totalClassLevel: 48,
      t2ClassLevel: 16,
      dawnium: 3500,
      fateFruits: 250,
      petCrystals: 65,
      elementalMasteryPct: 0,
      blockRatePct: 88,
      critRatePct: 10,
      accuracyPct: 10,
    });

    const stopItem = knightResult.items.find((i) => i.id === 3);
    expect(stopItem?.severity).toBe("critical");
    expect(stopItem?.statusLabel).toContain("DỪNG XẢ STELLATIE");

    const statItem = knightResult.items.find((i) => i.id === 6);
    expect(statItem?.title).toContain("Kỵ Sĩ");
    expect(statItem?.severity).toBe("critical"); // Block <= 100%
  });

  it("calculates SPD ratio zones and Bed EXP 36h cap accurately", () => {
    expect(calculateSpdAnalysis(5000, 5000).severity).toBe("critical"); // 1.0x < 1.1x
    expect(calculateSpdAnalysis(7200, 5000).severity).toBe("good"); // 1.44x in 1.1-1.9x
    expect(calculateSpdAnalysis(7200, 5000).estimatedCt50).toBe(67);
    expect(calculateSpdAnalysis(10000, 5000).zoneLabel).toContain("Đột Phá 1");

    const now = Date.now();
    expect(calculateBedExpStatus(now - 10 * 3600 * 1000, now).severity).toBe("good");
    expect(calculateBedExpStatus(now - 32 * 3600 * 1000, now).severity).toBe("warn");
    expect(calculateBedExpStatus(now - 38 * 3600 * 1000, now).severity).toBe("critical");
  });

  it("parses K/M game notation and catches real in-game Boss DPS gaps", () => {
    expect(parseGameNumber("15.4K")).toBe(15400);
    expect(parseGameNumber("2.14k")).toBe(2140);
    expect(parseGameNumber("1.6M")).toBe(1600000);

    const realSheetReport = analyzeCurrentPower({
      ...sampleLv55Input,
      critRatePct: 1.6,
      accuracyPct: 10,
      healBuffPct: 10.2,
      harmonyWind: 783,
      harmonyWater: 600,
      harmonyFire: 302,
      harmonyLight: 595,
      harmonyDark: 825,
    });
    expect(realSheetReport.realPowerActions.some((a) => a.includes("Tỷ Lệ Chí Mạng đang rất thấp"))).toBe(true);
    expect(realSheetReport.realPowerActions.some((a) => a.includes("BUFF Trị Liệu"))).toBe(true);
    expect(realSheetReport.realPowerActions.some((a) => a.includes("dàn trải 5 hệ"))).toBe(true);
  });
});
