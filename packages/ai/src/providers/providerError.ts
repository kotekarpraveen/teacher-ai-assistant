export class ProviderRequestError extends Error {
  constructor(
    message: string,
    public readonly retryable: boolean,
    public readonly statusCode?: number,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "ProviderRequestError";
  }
}

export function isRetryableProviderError(error: unknown): error is ProviderRequestError {
  return error instanceof ProviderRequestError && error.retryable;
}
