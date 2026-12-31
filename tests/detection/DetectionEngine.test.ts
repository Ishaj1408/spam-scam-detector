import { DetectionEngine } from "../../src/detection/DetectionEngine";
import { CheckInput } from "../../src/models/CheckInput";
import { InputType } from "../../src/models/InputType";
import { LookupResult } from "../../src/models/LookupResult";
import { RuleHit } from "../../src/models/RuleHit";
import { Verdict } from "../../src/models/Verdict";
import { IDetectionRule } from "../../src/detection/IDetectionRule";

class FixedScoreRule implements IDetectionRule {
  public readonly id = "fixed-score";

  public constructor(private readonly points: number) {}

  public appliesTo(): boolean {
    return true;
  }

  public evaluate(): LookupResult<RuleHit> {
    return LookupResult.hit(
      new RuleHit(this.id, "Fixed score", this.points, "test")
    );
  }
}

describe("DetectionEngine", () => {
  const thresholds = {
    safeMaxScore: 29,
    suspiciousMaxScore: 69,
    scamMinScore: 70,
  };

  it("maps scores onto SAFE, SUSPICIOUS, SPAM, and SCAM", () => {
    const input = new CheckInput(InputType.Message, "", "", "hello");

    expect(new DetectionEngine([new FixedScoreRule(10)], thresholds).evaluate(input).verdict).toBe(
      Verdict.Safe
    );
    expect(new DetectionEngine([new FixedScoreRule(40)], thresholds).evaluate(input).verdict).toBe(
      Verdict.Suspicious
    );
    expect(new DetectionEngine([new FixedScoreRule(80)], thresholds).evaluate(input).verdict).toBe(
      Verdict.Spam
    );
    expect(new DetectionEngine([new FixedScoreRule(90)], thresholds).evaluate(input).verdict).toBe(
      Verdict.Scam
    );
  });

  it("uses scamMinScore when mapping spam and scam verdicts", () => {
    const input = new CheckInput(InputType.Message, "", "", "hello");
    const raisedScamThresholds = {
      safeMaxScore: 29,
      suspiciousMaxScore: 69,
      scamMinScore: 80,
    };

    expect(
      new DetectionEngine([new FixedScoreRule(75)], raisedScamThresholds).evaluate(input)
        .verdict
    ).toBe(Verdict.Suspicious);
    expect(
      new DetectionEngine([new FixedScoreRule(80)], raisedScamThresholds).evaluate(input)
        .verdict
    ).toBe(Verdict.Spam);
    expect(
      new DetectionEngine([new FixedScoreRule(95)], raisedScamThresholds).evaluate(input)
        .verdict
    ).toBe(Verdict.Scam);
  });

  it("caps the score at 100", () => {
    const engine = new DetectionEngine(
      [new FixedScoreRule(80), new FixedScoreRule(40)],
      thresholds
    );

    const result = engine.evaluate(new CheckInput(InputType.Url, "", "", "", [], "", "https://example.com"));

    expect(result.score).toBe(100);
  });
});
