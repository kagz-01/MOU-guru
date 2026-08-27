export type CircuitBreakerState = "CLOSED" | "OPEN" | "HALF_OPEN";

export interface CircuitBreakerOptions {
  failureThreshold?: number;
  successThreshold?: number;
  resetTimeout?: number;
  timeout?: number;
}

export interface CircuitBreakerStats {
  state: CircuitBreakerState;
  failureCount: number;
  successCount: number;
  totalRequests: number;
  totalFailures: number;
  totalSuccesses: number;
}

export class CircuitBreaker<T extends (...args: any[]) => any> {
  private _state: CircuitBreakerState = "CLOSED";
  private failureCount: number = 0;
  private successCount: number = 0;
  private failureThreshold: number;
  private successThreshold: number;
  private resetTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private lastFailureTime: number = 0;
  private _timeout: number;
  private onOpen?: () => void;
  private onClose?: () => void;
  private onHalfOpen?: () => void;

  constructor(options: CircuitBreakerOptions = {}) {
    this.failureThreshold = options.failureThreshold ?? 5;
    this.successThreshold = options.successThreshold ?? 3;
    this._timeout = options.timeout ?? 30000;
  }

  get state(): CircuitBreakerState {
    return this._state;
  }

  get stats(): CircuitBreakerStats {
    return {
      state: this._state,
      failureCount: this.failureCount,
      successCount: this.successCount,
      totalRequests: this.failureCount + this.successCount,
      totalFailures: this.failureCount,
      totalSuccesses: this.successCount,
    };
  }

  async execute<TResult>(
    fn: () => Promise<TResult>,
    fallback: () => TResult | Promise<TResult>,
  ): Promise<TResult> {
    if (this._state === "OPEN") {
      if (
        this.resetTimeoutId !== null &&
        Date.now() - this.lastFailureTime >= this._timeout
      ) {
        this._state = "HALF_OPEN";
        this.successCount = 0;
        console.log("[Circuit Breaker] Transitioning to HALF_OPEN");
        this.onHalfOpen?.();
      } else {
        console.warn(
          "[Circuit Breaker] Circuit OPEN — returning fallback without calling API",
        );
        return fallback() as unknown as TResult;
      }
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      return fallback() as unknown as TResult;
    }
  }

  private onSuccess(): void {
    if (this._state === "HALF_OPEN") {
      this.successCount++;
      if (this.successCount >= this.successThreshold) {
        this.reset();
      }
    } else {
      this.failureCount = 0;
    }
  }

  private onFailure(): void {
    this.failureCount++;
    this.lastFailureTime = Date.now();

    if (this._state === "HALF_OPEN") {
      this.open();
    } else if (this.failureCount >= this.failureThreshold) {
      this.open();
    }
  }

  private open(): void {
    this._state = "OPEN";
    this.successCount = 0;
    this.lastFailureTime = Date.now();
    if (this.resetTimeoutId !== null) clearTimeout(this.resetTimeoutId);
    this.resetTimeoutId = setTimeout(() => {
      this._state = "HALF_OPEN";
      this.successCount = 0;
      console.log(
        "[Circuit Breaker] Transitioning from OPEN to HALF_OPEN (reset timeout)",
      );
      this.onHalfOpen?.();
    }, this._timeout);

    console.warn(
      `[Circuit Breaker] Circuit opened after ${this.failureCount} failures`,
    );
    if (this.onOpen) this.onOpen();
  }

  private reset(): void {
    this._state = "CLOSED";
    this.failureCount = 0;
    this.successCount = 0;
    console.log("[Circuit Breaker] Circuit closed (recovery confirmed)");
    if (this.onClose) this.onClose();
  }
}
