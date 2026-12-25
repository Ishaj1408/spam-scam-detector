import { InputType } from "./InputType";

export class CheckInput {
  public constructor(
    public readonly inputType: InputType,
    public readonly sender: string = "",
    public readonly subject: string = "",
    public readonly body: string = "",
    public readonly attachmentNames: string[] = [],
    public readonly phoneNumber: string = "",
    public readonly url: string = "",
    public readonly paymentId: string = ""
  ) {}

  public combinedText(): string {
    return `${this.sender} ${this.subject} ${this.body} ${this.url} ${this.paymentId}`.trim();
  }
}
