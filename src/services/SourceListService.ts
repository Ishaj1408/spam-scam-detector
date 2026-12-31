import { AppError } from "../errors/AppError";
import { ListKind } from "../models/ListKind";
import { SourceListEntry } from "../models/SourceListEntry";
import { SourceMatchStatus } from "../models/SourceMatchStatus";
import { SourceType } from "../models/SourceType";
import { UserRole } from "../models/UserRole";
import { SourceListRepository } from "../repositories/SourceListRepository";
import { normalizeSourceValue } from "../utils/SourceNormalizer";
import { AuditAction } from "../models/AuditAction";
import { AuditService } from "./AuditService";
import { SessionService } from "./SessionService";

export class SourceListService {
  public constructor(
    private readonly sourceLists: SourceListRepository,
    private readonly sessions: SessionService,
    private readonly clock: () => Date = () => new Date(),
    private readonly audit?: AuditService
  ) {}

  public addEntry(
    listKind: ListKind,
    sourceType: SourceType,
    value: string,
    reason: string
  ): SourceListEntry {
    const currentUser = this.sessions.requireUser();
    this.assertCanAdd(currentUser.role, listKind);

    const normalizedValue = normalizeSourceValue(sourceType, value);
    this.assertNotAlreadyListed(sourceType, normalizedValue);

    const entry = new SourceListEntry(
      this.sourceLists.nextEntryId(),
      listKind,
      sourceType,
      normalizedValue,
      reason.trim() === "" ? "No reason provided" : reason.trim(),
      currentUser.id,
      this.clock().toISOString()
    );
    this.sourceLists.save(entry);
    this.audit?.record(
      AuditAction.ListAdd,
      entry.id,
      `${entry.listKind} ${entry.sourceType} ${entry.value}`
    );
    return entry;
  }

  public removeEntry(listKind: ListKind, entryId: string): void {
    const currentUser = this.sessions.requireUser();
    this.assertCanManage(currentUser.role, listKind);

    const lookup = this.sourceLists.findById(entryId);
    if (!lookup.found || lookup.getValue().listKind !== listKind) {
      throw new AppError(`List entry ${entryId} was not found.`);
    }

    this.sourceLists.deleteById(entryId);
    this.audit?.record(AuditAction.ListRemove, entryId, `${listKind} entry removed`);
  }

  public listEntries(listKind: ListKind): SourceListEntry[] {
    const currentUser = this.sessions.requireUser();
    this.assertCanView(currentUser.role, listKind);
    return this.sourceLists.listByKind(listKind);
  }

  public ensureBlacklisted(
    sourceType: SourceType,
    value: string,
    reason: string
  ): void {
    const currentUser = this.sessions.requireUser();
    if (currentUser.role !== UserRole.Admin && currentUser.role !== UserRole.Analyst) {
      throw new AppError("Only an admin or analyst can add blacklist entries.");
    }

    const normalizedValue = normalizeSourceValue(sourceType, value);
    const existing = this.sourceLists.findAnyMatch(sourceType, normalizedValue);
    if (existing.found && existing.getValue().listKind === ListKind.Blacklist) {
      return;
    }
    if (existing.found) {
      throw new AppError(
        `Cannot confirm this report because ${normalizedValue} is on the whitelist. An admin must remove it from the whitelist first.`
      );
    }

    const entry = new SourceListEntry(
      this.sourceLists.nextEntryId(),
      ListKind.Blacklist,
      sourceType,
      normalizedValue,
      reason.trim() === "" ? "No reason provided" : reason.trim(),
      currentUser.id,
      this.clock().toISOString()
    );
    this.sourceLists.save(entry);
    this.audit?.record(
      AuditAction.ListAdd,
      entry.id,
      `${entry.listKind} ${entry.sourceType} ${entry.value}`
    );
  }

  public checkSource(sourceType: SourceType, value: string): SourceMatchStatus {
    this.sessions.requireUser();
    const normalizedValue = normalizeSourceValue(sourceType, value);
    const lookup = this.sourceLists.findAnyMatch(sourceType, normalizedValue);
    if (!lookup.found) {
      return SourceMatchStatus.Unknown;
    }

    return lookup.getValue().listKind === ListKind.Whitelist
      ? SourceMatchStatus.Whitelisted
      : SourceMatchStatus.Blacklisted;
  }

  private assertCanAdd(role: UserRole, listKind: ListKind): void {
    if (listKind === ListKind.Whitelist) {
      this.assertCanManage(role, listKind);
      return;
    }

    if (role !== UserRole.Admin && role !== UserRole.Analyst) {
      throw new AppError("Only an admin or analyst can add blacklist entries.");
    }
  }

  private assertCanManage(role: UserRole, listKind: ListKind): void {
    if (role !== UserRole.Admin) {
      throw new AppError(`Only an admin can manage the ${listKind.toLowerCase()}.`);
    }
  }

  private assertCanView(role: UserRole, listKind: ListKind): void {
    if (role === UserRole.Admin) {
      return;
    }

    if (role === UserRole.Analyst && listKind === ListKind.Blacklist) {
      return;
    }

    throw new AppError("You do not have permission to view this list.");
  }

  private assertNotAlreadyListed(sourceType: SourceType, value: string): void {
    const existing = this.sourceLists.findAnyMatch(sourceType, value);
    if (!existing.found) {
      return;
    }

    throw new AppError(
      `${value} is already on the ${existing.getValue().listKind.toLowerCase()}.`
    );
  }
}
