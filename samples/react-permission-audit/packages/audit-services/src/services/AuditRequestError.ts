export class AuditRequestError extends Error {
  public constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    // Restore the prototype chain: the build targets ES5, where Error subclasses lose it.
    Object.setPrototypeOf(this, AuditRequestError.prototype);
    this.name = "AuditRequestError";
  }
}
