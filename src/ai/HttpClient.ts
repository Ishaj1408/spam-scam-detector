export interface HttpClient {
  postJson(
    url: string,
    headers: Record<string, string>,
    body: unknown,
    timeoutMs: number
  ): Promise<unknown>;
}
