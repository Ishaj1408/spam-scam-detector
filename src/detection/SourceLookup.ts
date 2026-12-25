import { SourceMatchStatus } from "../models/SourceMatchStatus";
import { SourceType } from "../models/SourceType";

export interface SourceLookup {
  checkSource(sourceType: SourceType, value: string): SourceMatchStatus;
}
