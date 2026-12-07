import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import LoanEmiCalculator from './components/LoanEmiCalculator';

class LoanEmiCalculatorElement extends HTMLElement {
  connectedCallback() {
    if (this._root) return;
    this._root = createRoot(this);
    const defaultAmount = Number(this.getAttribute('default-amount')) || 500000;
    const defaultRate = Number(this.getAttribute('default-rate')) || 10.5;
    const defaultTenure = Number(this.getAttribute('default-tenure')) || 5;
    const defaultTenureUnit = this.getAttribute('default-tenure-unit') || 'years';

    this._root.render(
      createElement(LoanEmiCalculator, {
        defaultAmount,
        defaultRate,
        defaultTenure,
        defaultTenureUnit,
      })
    );
  }

  disconnectedCallback() {
    this._root?.unmount();
    this._root = null;
  }
}

export function registerLoanEmiCalculator(tagName = 'loan-emi-calculator') {
  if (typeof window !== 'undefined' && !customElements.get(tagName)) {
    customElements.define(tagName, LoanEmiCalculatorElement);
  }
}
