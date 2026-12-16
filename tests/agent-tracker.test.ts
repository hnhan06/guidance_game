import { describe, expect, it } from "vitest";
import {
  appendSnapshot,
  computeSnapshotDelta,
  createSnapshot,
  parseSnapshotsSafe,
  rankNextBestActions,
} from "@/extensions/agent-tracker";
import { analyzeCurrentPower } from "@/extensions/power-audit";
import type { PowerAuditInput } from "@/database/types";

function makeInput(overrides: Partial<PowerAuditInput> = {}): PowerAuditInput {
  return {
    level: 55,
    combatPower: 195000,
    serverDay: 7,
    classBranch: "sorcerer",
    budget: "light",
    currentMap: "Cinder Ridge V",
    totalClassLevel: 44,
    t2ClassLevel: 14,
    atkFlat: 15400,
    defFlat: 11100,
    hpFlat: 56000,
    playerSpd: 7000,
    bossSpd: 5200,
    critRatePct: 22,
    critDmgPct: 50,
    blockRatePct: 10,
    accuracyPct: 18,
    buffDmgPct: 8,
    healBuffPct: 0,
    monsterDmgPct: 6,
    elementalMasteryFlat: 900,
    elementalMasteryPct: 80,
    elementalResFlat: 300,
    physicalMasteryFlat: 100,
    physicalResFlat: 300,
    stellatie: 120,
    skillTickets: 25,
    dawnium: 3500,
    fateFruits: 220,
    petCrystals: 40,
    aurodrasilEnergy: 3240,
    spareGearShards: 10,
    relicRollPct: 55,
    ...overrides,
  };
}

describe("Agent Progress Tracker (src/extensions/agent-tracker.ts)", () => {
  it("createSnapshot builds an AgentSnapshot with derived tier, lcRatioPct, and warningsCount", () => {
    const input = makeInput({
      level: 60,
      combatPower: 250000,
      totalClassLevel: 48,
      t2ClassLevel: 16,
      stellatie: 200,
      dawnium: 1500,
    });
    const now = 1_700_000_000_000;
    const snap = createSnapshot(input, "Sau đi phó bản tối", now);

    expect(snap.createdAt).toBe(now);
    expect(snap.label).toBe("Sau đi phó bản tối");
    expect(snap.detectedTier).toBe("T2");
    expect(Number.isFinite(snap.lcRatioPct)).toBe(true);
    expect(snap.warningsCount).toBeGreaterThanOrEqual(2);
    expect(snap.id.length).toBeGreaterThan(0);
    expect(snap.input.level).toBe(60);
  });

  it("appendSnapshot caps history at 30 newest entries with newest entry first", () => {
    let history = [] as ReturnType<typeof createSnapshot>[];
    const baseTime = 1_700_000_000_000;

    for (let i = 1; i <= 35; i++) {
      const snap = createSnapshot(
        makeInput({ level: 40 + i, combatPower: 100000 + i * 5000 }),
        `Snap #${i}`,
        baseTime + i * 3_600_000
      );
      history = appendSnapshot(history, snap);
    }

    expect(history).toHaveLength(30);
    expect(history[0].label).toBe("Snap #35");
    expect(history[29].label).toBe("Snap #6");
  });

  it("computeSnapshotDelta returns null when previous snapshot is null", () => {
    const current = createSnapshot(makeInput(), "First", 1_700_000_000_000);
    expect(computeSnapshotDelta(null, current)).toBeNull();
  });

  it("computeSnapshotDelta computes exact signed deltas including negative combatPowerDelta and elapsedHours without NaN/Infinity", () => {
    const prev = createSnapshot(
      makeInput({
        level: 55,
        combatPower: 220000,
        critRatePct: 12.5,
        accuracyPct: 10,
        playerSpd: 8500,
        dawnium: 1200, // triggers warning
      }),
      "Before gear swap",
      1_700_000_000_000
    );

    const curr = createSnapshot(
      makeInput({
        level: 57,
        combatPower: 205000, // swapped fake-CP gear -> negative delta (-15000)
        critRatePct: 24.75,
        accuracyPct: 18.5,
        playerSpd: 7100, // reduced excess SPD -> negative delta (-1400)
        dawnium: 3600, // resolved warning
      }),
      "After gear swap",
      1_700_000_000_000 + 5.5 * 3_600_000
    );

    const delta = computeSnapshotDelta(prev, curr);
    expect(delta).not.toBeNull();
    if (!delta) return;

    expect(delta.levelDelta).toBe(2);
    expect(delta.combatPowerDelta).toBe(-15000);
    expect(delta.critRateDelta).toBe(12.25);
    expect(delta.accuracyDelta).toBe(8.5);
    expect(delta.spdDelta).toBe(-1400);
    expect(delta.warningsDelta).toBe(curr.warningsCount - prev.warningsCount);
    expect(delta.elapsedHours).toBe(5.5);

    for (const val of Object.values(delta)) {
      expect(Number.isFinite(val)).toBe(true);
    }
  });

  it("rankNextBestActions returns 3-5 actions sorted strictly descending by impactScore (0..100) and prioritizes critical issues", () => {
    const criticalInput = makeInput({
      level: 55,
      combatPower: 140000, // critical low LC
      totalClassLevel: 48,
      t2ClassLevel: 16,
      stellatie: 350, // T2 hoarding warning
      critRatePct: 2.0, // critically low Crit
      accuracyPct: 6.0, // critically low Accuracy
      healBuffPct: 12, // minor wasted stat
      dawnium: 1800,
    });
    const report = analyzeCurrentPower(criticalInput);
    const actions = rankNextBestActions(criticalInput, report);

    expect(actions.length).toBeGreaterThanOrEqual(3);
    expect(actions.length).toBeLessThanOrEqual(5);

    for (let i = 0; i < actions.length; i++) {
      expect(actions[i].impactScore).toBeGreaterThanOrEqual(0);
      expect(actions[i].impactScore).toBeLessThanOrEqual(100);
      expect(actions[i].title.length).toBeGreaterThan(0);
      expect(actions[i].reason.length).toBeGreaterThan(0);
      expect(actions[i].concreteStep.length).toBeGreaterThan(0);
      if (i > 0) {
        expect(actions[i - 1].impactScore).toBeGreaterThan(actions[i].impactScore);
      }
    }

    // Top actions should prioritize critical issues (hoarding 48/16, low crit/accuracy, or critical LC) over minor tips
    const topTwoText = actions
      .slice(0, 2)
      .map((a) => `${a.title} ${a.reason}`.toLowerCase())
      .join(" ");
    expect(
      topTwoText.includes("48/16") ||
        topTwoText.includes("stellatie") ||
        topTwoText.includes("chí mạng") ||
        topTwoText.includes("chính xác") ||
        topTwoText.includes("lực chiến")
    ).toBe(true);
  });

  it("rankNextBestActions still returns 3-5 valid sorted actions for an optimal account", () => {
    const healthyInput = makeInput({
      level: 85,
      combatPower: 1200000,
      critRatePct: 45,
      accuracyPct: 32,
      elementalMasteryFlat: 2200,
      elementalResFlat: 900,
      physicalResFlat: 900,
      dawnium: 5000,
      aurodrasilEnergy: 3240,
    });
    const report = analyzeCurrentPower(healthyInput);
    const actions = rankNextBestActions(healthyInput, report);

    expect(actions.length).toBeGreaterThanOrEqual(3);
    expect(actions.length).toBeLessThanOrEqual(5);
    for (let i = 1; i < actions.length; i++) {
      expect(actions[i - 1].impactScore).toBeGreaterThan(actions[i].impactScore);
    }
  });

  it("parseSnapshotsSafe returns [] safely on null, malformed JSON, and non-array JSON", () => {
    expect(parseSnapshotsSafe(null)).toEqual([]);
    expect(parseSnapshotsSafe("")).toEqual([]);
    expect(parseSnapshotsSafe("{broken")).toEqual([]);
    expect(parseSnapshotsSafe('{"not":"array"}')).toEqual([]);
    expect(parseSnapshotsSafe("[123, null, {}]")).toEqual([]);

    const validSnap = createSnapshot(makeInput(), "Valid", 1_700_000_000_000);
    const parsed = parseSnapshotsSafe(JSON.stringify([validSnap, { bad: true }]));
    expect(parsed).toHaveLength(1);
    expect(parsed[0].id).toBe(validSnap.id);
    expect(parsed[0].label).toBe("Valid");
  });
});
