/**
 * Generic finite state machine for character animation states.
 *
 * Each state has optional enter/update/exit callbacks.
 * Transition rules define valid (from -> to) pairs with guard conditions.
 */

export interface StateCallbacks<TCtx> {
  enter?: (ctx: TCtx) => void;
  update?: (ctx: TCtx, dt: number) => void;
  exit?: (ctx: TCtx) => void;
}

export interface TransitionRule<TCtx> {
  from: string | '*';
  to: string;
  condition: (ctx: TCtx) => boolean;
  priority?: number;
}

export class AnimationStateMachine<TCtx> {
  private states: Map<string, StateCallbacks<TCtx>> = new Map();
  private transitions: TransitionRule<TCtx>[] = [];
  private _currentState: string;
  private _previousState: string;
  private _stateTime: number = 0;

  constructor(initialState: string) {
    this._currentState = initialState;
    this._previousState = initialState;
  }

  get currentState(): string {
    return this._currentState;
  }

  get previousState(): string {
    return this._previousState;
  }

  /** Time (in seconds) spent in the current state. */
  get stateTime(): number {
    return this._stateTime;
  }

  addState(name: string, callbacks: StateCallbacks<TCtx>): this {
    this.states.set(name, callbacks);
    return this;
  }

  addTransition(rule: TransitionRule<TCtx>): this {
    this.transitions.push(rule);
    return this;
  }

  /** Force-set a state, bypassing transition rules. */
  forceState(name: string, ctx: TCtx): void {
    if (name === this._currentState) return;
    const oldCallbacks = this.states.get(this._currentState);
    oldCallbacks?.exit?.(ctx);

    this._previousState = this._currentState;
    this._currentState = name;
    this._stateTime = 0;

    const newCallbacks = this.states.get(this._currentState);
    newCallbacks?.enter?.(ctx);
  }

  /**
   * Evaluate all transitions whose `from` matches the current state (or '*'),
   * pick the highest-priority one whose condition is true, and switch.
   * Then run the current state's update callback.
   */
  update(ctx: TCtx, dt: number): void {
    // Gather applicable transitions
    let bestRule: TransitionRule<TCtx> | null = null;
    let bestPriority = -Infinity;

    for (const rule of this.transitions) {
      if (rule.from !== '*' && rule.from !== this._currentState) continue;
      if (rule.to === this._currentState) continue;
      const priority = rule.priority ?? 0;
      if (priority > bestPriority && rule.condition(ctx)) {
        bestRule = rule;
        bestPriority = priority;
      }
    }

    if (bestRule) {
      this.forceState(bestRule.to, ctx);
    }

    this._stateTime += dt;

    const callbacks = this.states.get(this._currentState);
    callbacks?.update?.(ctx, dt);
  }

  /** Check if the machine is currently in a given state. */
  is(state: string): boolean {
    return this._currentState === state;
  }
}
