export class RuleHit {
  public constructor(
    public readonly ruleId: string,
    public readonly ruleName: string,
    public readonly points: number,
    public readonly detail: string
  ) {}
}
