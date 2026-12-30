import { LookupResult } from "../models/LookupResult";
import { ListKind } from "../models/ListKind";
import { SourceListEntry } from "../models/SourceListEntry";
import { SourceType } from "../models/SourceType";

export interface SourceListRepository {
  findById(entryId: string): LookupResult<SourceListEntry>;
  findMatch(
    listKind: ListKind,
    sourceType: SourceType,
    value: string
  ): LookupResult<SourceListEntry>;
  findAnyMatch(sourceType: SourceType, value: string): LookupResult<SourceListEntry>;
  listByKind(listKind: ListKind): SourceListEntry[];
  save(entry: SourceListEntry): void;
  deleteById(entryId: string): void;
  nextEntryId(): string;
}
