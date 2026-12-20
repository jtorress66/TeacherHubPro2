'use client';

import { useState } from 'react';
import { calculatorStart, pressKey, type CalculatorKey } from '@thp/domain';
import { createTranslator, type Locale, type Translate } from '@thp/i18n';

const keyRows: readonly (readonly CalculatorKey[])[] = [
  ['7', '8', '9', '÷'],
  ['4', '5', '6', '×'],
  ['1', '2', '3', '-'],
  ['0', '.', '=', '+'],
];

const keyNames: Partial<Record<CalculatorKey, string>> = {
  '+': 'calc_plus',
  '-': 'calc_minus',
  '×': 'calc_times',
  '÷': 'calc_divide',
  '=': 'calc_equals',
  '.': 'calc_point',
  C: 'calc_clear',
  back: 'calc_back',
};

const keyLabel = (t: Translate, key: CalculatorKey): string | undefined => {
  const name = keyNames[key];
  return name === undefined ? undefined : t(`skills.${name}` as Parameters<Translate>[0]);
};

/** A basic four-function calculator, worked left to right like a handheld one. */
function Calculator(props: { readonly t: Translate }) {
  const { t } = props;
  const [state, setState] = useState(calculatorStart);
  const press = (key: CalculatorKey) => {
    setState((before) => pressKey(before, key));
  };
  return (
    <div className="calculator" data-testid="calculator">
      <output
        className="calculator-display"
        aria-label={t('skills.calcDisplay')}
        aria-live="polite"
      >
        {state.error ? t('skills.calcError') : state.display}
      </output>
      <div className="calculator-keys">
        <button
          type="button"
          className="calculator-key wide"
          onClick={() => {
            press('C');
          }}
        >
          C<span className="visually-hidden"> {keyLabel(t, 'C')}</span>
        </button>
        <button
          type="button"
          className="calculator-key wide"
          aria-label={keyLabel(t, 'back')}
          onClick={() => {
            press('back');
          }}
        >
          ⌫
        </button>
        {keyRows.flat().map((key) => (
          <button
            key={key}
            type="button"
            className={`calculator-key${/[0-9]/.test(key) ? '' : ' operation'}`}
            aria-label={keyLabel(t, key)}
            onClick={() => {
              press(key);
            }}
          >
            {key}
          </button>
        ))}
      </div>
    </div>
  );
}

const lineFrom = -10;
const lineTo = 20;

/** A number line from -10 to 20, every number marked and labelled. */
function NumberLine(props: { readonly t: Translate }) {
  const step = 24;
  const width = (lineTo - lineFrom) * step + 40;
  const numbers = Array.from({ length: lineTo - lineFrom + 1 }, (_, index) => lineFrom + index);
  return (
    <div className="number-line-scroll">
      <svg
        className="number-line"
        role="img"
        aria-label={props.t('skills.numberLineAlt')}
        viewBox={`0 0 ${String(width)} 56`}
        width={width}
        height={56}
      >
        <line x1={10} y1={20} x2={width - 10} y2={20} className="number-line-axis" />
        {numbers.map((n) => {
          const x = 20 + (n - lineFrom) * step;
          return (
            <g key={n}>
              <line
                x1={x}
                y1={n % 5 === 0 ? 10 : 14}
                x2={x}
                y2={n % 5 === 0 ? 30 : 26}
                className={n === 0 ? 'number-line-zero' : 'number-line-tick'}
              />
              <text x={x} y={48} textAnchor="middle" className="number-line-label">
                {n}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** The times table up to 10 × 10. */
function TimesTable(props: { readonly t: Translate }) {
  const ten = Array.from({ length: 10 }, (_, index) => index + 1);
  return (
    <div className="table-scroll">
      <table className="times-table">
        <caption className="visually-hidden">{props.t('skills.support_times_table')}</caption>
        <thead>
          <tr>
            <th scope="col">×</th>
            {ten.map((n) => (
              <th key={n} scope="col">
                {n}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ten.map((row) => (
            <tr key={row}>
              <th scope="row">{row}</th>
              {ten.map((n) => (
                <td key={n}>{row * n}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The math aids a student's teacher chose, each opened when needed. */
export function MathTools(props: {
  readonly locale: Locale;
  readonly calculator: boolean;
  readonly numberLine: boolean;
  readonly timesTable: boolean;
}) {
  const t = createTranslator(props.locale);
  return (
    <section className="card stack math-tools" aria-labelledby="math-tools-heading">
      <h2 id="math-tools-heading">{t('skills.mathTools')}</h2>
      {props.calculator ? (
        <details>
          <summary>{t('skills.support_calculator')}</summary>
          <Calculator t={t} />
        </details>
      ) : null}
      {props.numberLine ? (
        <details>
          <summary>{t('skills.support_number_line')}</summary>
          <NumberLine t={t} />
        </details>
      ) : null}
      {props.timesTable ? (
        <details>
          <summary>{t('skills.support_times_table')}</summary>
          <TimesTable t={t} />
        </details>
      ) : null}
    </section>
  );
}
