export class EmailCheckRequest {
  public constructor(
    public readonly sender: string,
    public readonly subject: string,
    public readonly body: string,
    public readonly attachmentNames: string[]
  ) {}
}
