/**
 * Simple pub/sub event bus for puzzle element communication.
 *
 * Puzzle elements (switches, doors, pressure plates, etc.) use this
 * shared bus to broadcast state changes and listen for triggers.
 */

type Callback = (...args: unknown[]) => void;

class PuzzleEventBus {
  private listeners: Map<string, Set<Callback>> = new Map();

  /** Subscribe to an event. */
  on(event: string, callback: Callback): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
  }

  /** Unsubscribe from an event. */
  off(event: string, callback: Callback): void {
    const set = this.listeners.get(event);
    if (set) {
      set.delete(callback);
      if (set.size === 0) {
        this.listeners.delete(event);
      }
    }
  }

  /** Emit an event, invoking all registered callbacks. */
  emit(event: string, data?: unknown): void {
    const set = this.listeners.get(event);
    if (set) {
      for (const cb of set) {
        cb(data);
      }
    }
  }

  /** Remove all listeners for every event. */
  clear(): void {
    this.listeners.clear();
  }
}

/** Singleton event bus shared across all puzzle elements. */
export const puzzleEventBus = new PuzzleEventBus();
