/** The keys of the on-screen calculator a teacher can give a student. */
export type CalculatorKey =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '.'
  | '+'
  | '-'
  | '×'
  | '÷'
  | '='
  | 'C'
  | 'back';

type Operation = '+' | '-' | '×' | '÷';

/** A basic four-function calculator, worked left to right like a handheld one. */
export interface CalculatorState {
  readonly display: string;
  readonly stored: number | null;
  readonly operation: Operation | null;
  /** The next digit starts a new number. */
  readonly fresh: boolean;
  /** The last calculation divided by zero. */
  readonly error: boolean;
}

export const calculatorStart: CalculatorState = {
  display: '0',
  stored: null,
  operation: null,
  fresh: true,
  error: false,
};

const maxDigits = 12;

const isOperation = (key: CalculatorKey): key is Operation =>
  key === '+' || key === '-' || key === '×' || key === '÷';

/** A result as a person writes it: no rounding noise (0.30000000000000004) or trailing zeros. */
const shown = (value: number): string => String(Number(value.toPrecision(maxDigits)));

function apply(stored: number, operation: Operation, value: number): number | null {
  if (operation === '+') return stored + value;
  if (operation === '-') return stored - value;
  if (operation === '×') return stored * value;
  return value === 0 ? null : stored / value;
}

/** Works out the waiting operation, if any, with the number on the display. */
function settle(state: CalculatorState): CalculatorState {
  const value = Number(state.display);
  if (state.stored === null || state.operation === null || state.fresh) {
    return { ...state, stored: state.fresh && state.stored !== null ? state.stored : value };
  }
  const result = apply(state.stored, state.operation, value);
  if (result === null) return { ...calculatorStart, error: true };
  return { ...state, display: shown(result), stored: result };
}

function type(state: CalculatorState, key: CalculatorKey): CalculatorState {
  const start = state.fresh ? '0' : state.display;
  if (key === '.') {
    if (start.includes('.')) return { ...state, display: start, fresh: false };
    return { ...state, display: `${start}.`, fresh: false };
  }
  if (start.replace(/[-.]/g, '').length >= maxDigits) return state;
  return { ...state, display: start === '0' ? key : `${start}${key}`, fresh: false };
}

/** The calculator after one key. */
export function pressKey(before: CalculatorState, key: CalculatorKey): CalculatorState {
  const state = before.error ? calculatorStart : before;
  if (key === 'C') return calculatorStart;
  if (key === 'back') {
    if (state.fresh) return state;
    const display = state.display.slice(0, -1);
    return { ...state, display: display === '' || display === '-' ? '0' : display };
  }
  if (isOperation(key)) {
    const settled = settle(state);
    if (settled.error) return settled;
    return { ...settled, operation: key, fresh: true };
  }
  if (key === '=') {
    if (state.operation === null) return { ...state, fresh: true };
    const settled = settle({ ...state, fresh: false });
    if (settled.error) return settled;
    return { ...settled, stored: null, operation: null, fresh: true };
  }
  return type(state, key);
}

export const pressKeys = (
  state: CalculatorState,
  keys: readonly CalculatorKey[],
): CalculatorState => keys.reduce(pressKey, state);
