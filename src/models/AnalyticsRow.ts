export class AnalyticsRow {
  public constructor(
    public readonly label: string,
    public readonly count: number,
    public readonly detail: string = ""
  ) {}
}
