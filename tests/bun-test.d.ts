declare module 'bun:test' {
  export function describe(label: string, fn: () => void): void;
  export function test(label: string, fn: () => void | Promise<void>): void;
  export interface Matchers<T> {
    toBe(expected: T): void;
    toEqual(expected: T): void;
    toContain(expected: unknown): void;
    toBeGreaterThan(expected: number): void;
    not: Matchers<T>;
  }
  export function expect<T>(actual: T): Matchers<T>;
}
