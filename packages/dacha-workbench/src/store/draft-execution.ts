/**
 * Runs one synchronous edit. A caught operation error still aborts the edit.
 * Retained callbacks lose access as soon as the edit returns.
 */
export class DraftExecution {
  private closed = false;
  private failure?: { error: unknown };

  reject(error: unknown): never {
    this.failure ??= { error };
    throw error;
  }

  guard = <T>(operation: () => T): T => {
    if (this.closed) {
      throw new Error('Draft is closed');
    }
    if (this.failure) {
      throw this.failure.error;
    }
    try {
      return operation();
    } catch (error) {
      this.reject(error);
    }
  };

  run(action: () => void): void {
    try {
      const result: unknown = action();
      if (
        result &&
        typeof (result as PromiseLike<unknown>).then === 'function'
      ) {
        void Promise.resolve(result).catch(() => undefined);
        throw new Error('Actions must be synchronous');
      }
      if (this.failure) {
        throw this.failure.error;
      }
    } finally {
      this.closed = true;
    }
  }
}
