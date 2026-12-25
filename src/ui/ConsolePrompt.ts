import readline from "readline";

export interface ConsolePrompt {
  ask(prompt: string): Promise<string>;
  close(): void;
  hasEnded(): boolean;
}

export class ReadlinePrompt implements ConsolePrompt {
  private readonly reader = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: false,
  });

  private readonly lines = this.reader[Symbol.asyncIterator]();
  private ended = false;

  public async ask(prompt: string): Promise<string> {
    process.stdout.write(prompt);
    const nextLine = await this.lines.next();
    if (nextLine.done) {
      this.ended = true;
      return "";
    }

    return nextLine.value;
  }

  public close(): void {
    this.reader.close();
  }

  public hasEnded(): boolean {
    return this.ended;
  }
}
