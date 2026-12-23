import { ListKind } from "./ListKind";
import { SourceType } from "./SourceType";

export class SourceListEntry {
  public constructor(
    public readonly id: string,
    public readonly listKind: ListKind,
    public readonly sourceType: SourceType,
    public readonly value: string,
    public readonly reason: string,
    public readonly addedBy: string,
    public readonly createdAt: string
  ) {}
}
