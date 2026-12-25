import { SourceType } from "./SourceType";

export class ReportRequest {
  public constructor(
    public readonly sourceType: SourceType,
    public readonly value: string,
    public readonly description: string
  ) {}
}
