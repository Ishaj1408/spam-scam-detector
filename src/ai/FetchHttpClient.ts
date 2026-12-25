import { AppError } from "../errors/AppError";
import { HttpClient } from "./HttpClient";

export class FetchHttpClient implements HttpClient {
  public async postJson(
    url: string,
    headers: Record<string, string>,
    body: unknown,
    timeoutMs: number
  ): Promise<unknown> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new AppError(`AI provider returned HTTP ${response.status}.`);
      }

      return (await response.json()) as unknown;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError("AI provider request failed.", error);
    } finally {
      clearTimeout(timeout);
    }
  }
}
