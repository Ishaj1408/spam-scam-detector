import fs from "fs";
import os from "os";
import path from "path";
import { loadRuleConfig } from "../../src/detection/RuleConfig";
import { AppError } from "../../src/errors/AppError";

describe("RuleConfig", () => {
  it("loads the default detection rules", () => {
    const config = loadRuleConfig();

    expect(config.thresholds.safeMaxScore).toBe(29);
    expect(config.weights.blacklistedSource).toBe(70);
  });

  it("rejects missing weights or unordered thresholds", () => {
    const invalidConfigPath = path.join(
      os.tmpdir(),
      `invalid-detection-rules-${Date.now()}.json`
    );
    fs.writeFileSync(
      invalidConfigPath,
      JSON.stringify({
        thresholds: {
          safeMaxScore: 80,
          suspiciousMaxScore: 69,
          scamMinScore: 70,
        },
        weights: {
          blacklistedSource: 70,
        },
      })
    );

    try {
      expect(() => loadRuleConfig(invalidConfigPath)).toThrow(AppError);
    } finally {
      fs.unlinkSync(invalidConfigPath);
    }
  });
});
