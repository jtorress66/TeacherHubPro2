import { describe, expect, it } from 'vitest';
import { calculatorStart, pressKeys, type CalculatorKey } from './calculator.ts';

const run = (...keys: CalculatorKey[]) => pressKeys(calculatorStart, keys);

describe('the student calculator', () => {
  it('starts at zero', () => {
    expect(calculatorStart.display).toBe('0');
  });

  it('multiplies, adds, subtracts and divides', () => {
    expect(run('1', '2', '×', '3', '=').display).toBe('36');
    expect(run('7', '+', '8', '=').display).toBe('15');
    expect(run('4', '-', '9', '=').display).toBe('-5');
    expect(run('9', '÷', '4', '=').display).toBe('2.25');
  });

  it('works left to right like a basic calculator, showing each step', () => {
    const steps = run('1', '+', '2', '×');
    expect(steps.display).toBe('3');
    expect(pressKeys(steps, ['3', '=']).display).toBe('9');
  });

  it('shows 0.1 + 0.2 as 0.3, not a long rounding error', () => {
    expect(run('.', '1', '+', '.', '2', '=').display).toBe('0.3');
  });

  it('says it cannot divide by zero, and starts again on the next key', () => {
    const error = run('5', '÷', '0', '=');
    expect(error.error).toBe(true);
    expect(pressKeys(error, ['2']).display).toBe('2');
    expect(pressKeys(error, ['2']).error).toBe(false);
  });

  it('clears, deletes the last digit and keeps one decimal point', () => {
    expect(run('1', '2', 'C').display).toBe('0');
    expect(run('1', '2', '3', 'back').display).toBe('12');
    expect(run('5', 'back').display).toBe('0');
    expect(run('1', '.', '.', '5').display).toBe('1.5');
  });

  it('starts a new number after equals and after an operation', () => {
    expect(run('2', '+', '3', '=', '4').display).toBe('4');
    expect(run('2', '+', '3', '=', '×', '2', '=').display).toBe('10');
  });

  it('stops at twelve digits', () => {
    expect(run(...Array.from({ length: 14 }, () => '9' as const)).display).toBe('999999999999');
  });

  it('takes the last operation when two are pressed in a row', () => {
    expect(run('6', '+', '×', '2', '=').display).toBe('12');
  });
});
