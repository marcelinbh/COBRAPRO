/** Internal fail-closed signal; never carries tokens, provider errors or user data. */
export class AuthUnavailableError extends Error {
  constructor() {
    super("Autenticação temporariamente indisponível.");
    this.name = "AuthUnavailableError";
  }
}
