import { AlertType } from "./AlertType";
import { Verdict } from "./Verdict";

export class AlertEvent {
  public constructor(
    public readonly userId: string,
    public readonly alertType: AlertType,
    public readonly relatedId: string,
    public readonly verdict: string,
    public readonly score: number,
    public readonly message: string,
    public readonly createdAt: string
  ) {}

  public static highRisk(
    userId: string,
    verdict: Verdict,
    score: number,
    createdAt: string
  ): AlertEvent {
    return new AlertEvent(
      userId,
      AlertType.HighRisk,
      "CHECK",
      verdict,
      score,
      "High-risk detection needs attention.",
      createdAt
    );
  }
}
