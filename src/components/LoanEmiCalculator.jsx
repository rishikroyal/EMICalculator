import { useEffect, useId, useMemo, useState } from 'react';
import {
  EMI_LIMITS,
  LOAN_SECTIONS,
  calculateEmi,
  calculateEmiFromInterestAmount,
  calculateVehicleFinancing,
  formatAmountInWords,
  formatCurrency,
  validateEmiInputs,
} from '../utils/emi';
import { downloadLoanSummaryPdf } from '../utils/pdfExport';
import './LoanEmiCalculator.css';

function clampNumber(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function sliderFillStyle(value, min, max) {
  const span = max - min;
  const pct = span > 0 ? clampNumber(((value - min) / span) * 100, 0, 100) : 0;
  return { '--slider-pct': `${pct.toFixed(2)}%` };
}

function SectionIcon({ id }) {
  if (id === 'car') {
    return (
      <svg className="emi-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L16 11l-2.7-3.6a1 1 0 0 0-.8-.4H5.24a2 2 0 0 0-1.8 1.1l-.8 1.63A6 6 0 0 0 2 12.42V16h2" />
        <circle cx="6.5" cy="16.5" r="2.5" />
        <circle cx="16.5" cy="16.5" r="2.5" />
      </svg>
    );
  }
  if (id === 'bike') {
    return (
      <svg className="emi-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="5.5" cy="17.5" r="3.5" />
        <circle cx="18.5" cy="17.5" r="3.5" />
        <path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm-3 11.5V14l-3-3 4-3 2 3h2" />
      </svg>
    );
  }
  return (
    <svg className="emi-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="M2 10h20" />
    </svg>
  );
}

const SECTION_LIST = [LOAN_SECTIONS.car, LOAN_SECTIONS.bike, LOAN_SECTIONS.personal];

export function LoanEmiCalculator({
  defaultSection = 'car',
  defaultAmount,
  defaultRate,
  defaultTenure,
  defaultTenureUnit,
  title = 'Loan EMI Calculator',
}) {
  const initialSection = LOAN_SECTIONS[defaultSection] || LOAN_SECTIONS.car;

  const [activeSectionId, setActiveSectionId] = useState(initialSection.id);
  const [amountInput, setAmountInput] = useState(
    String(defaultAmount ?? initialSection.defaultAmount)
  );
  const [vehicleValueInput, setVehicleValueInput] = useState(
    String(
      defaultAmount !== undefined
        ? Math.round(defaultAmount / 0.8)
        : initialSection.defaultVehicleValue ?? ''
    )
  );
  const [rateInput, setRateInput] = useState(
    String(defaultRate ?? initialSection.defaultRate)
  );
  const [interestMode, setInterestMode] = useState('rate');
  const [interestAmountInput, setInterestAmountInput] = useState(
    String(LOAN_SECTIONS.personal.defaultInterestAmount)
  );
  const [tenureInput, setTenureInput] = useState(
    String(defaultTenure ?? initialSection.defaultTenure)
  );
  const [tenureUnit, setTenureUnit] = useState(
    (defaultTenureUnit ?? initialSection.defaultTenureUnit) === 'months'
      ? 'months'
      : 'years'
  );
  const [isRulePopupOpen, setIsRulePopupOpen] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute(
      'data-theme',
      isDarkMode ? 'dark' : 'light'
    );
    return () => {
      document.documentElement.removeAttribute('data-theme');
    };
  }, [isDarkMode]);

  const amountId = useId();
  const vehicleValueId = useId();
  const rateId = useId();
  const interestAmountId = useId();
  const tenureId = useId();

  const activeSection = LOAN_SECTIONS[activeSectionId] || LOAN_SECTIONS.car;
  const effectiveInterestMode =
    activeSectionId === 'personal' ? interestMode : 'rate';

  const validation = useMemo(
    () =>
      validateEmiInputs({
        amount: amountInput,
        rate: rateInput,
        interestAmount: interestAmountInput,
        interestMode: effectiveInterestMode,
        tenure: tenureInput,
        tenureUnit,
      }),
    [
      amountInput,
      rateInput,
      interestAmountInput,
      effectiveInterestMode,
      tenureInput,
      tenureUnit,
    ]
  );

  const result = useMemo(() => {
    if (!validation.isValid || !validation.parsed) return null;
    if (validation.parsed.interestMode === 'amount') {
      return calculateEmiFromInterestAmount(validation.parsed);
    }
    return calculateEmi(validation.parsed);
  }, [validation]);

  const applySectionDefaults = (sectionId) => {
    const nextSection = LOAN_SECTIONS[sectionId] || LOAN_SECTIONS.car;
    setActiveSectionId(nextSection.id);
    setAmountInput(String(nextSection.defaultAmount));
    setVehicleValueInput(
      nextSection.defaultVehicleValue !== undefined
        ? String(nextSection.defaultVehicleValue)
        : ''
    );
    setRateInput(String(nextSection.defaultRate));
    setTenureInput(String(nextSection.defaultTenure));
    setTenureUnit(nextSection.defaultTenureUnit);
    setInterestMode('rate');
    if (nextSection.defaultInterestAmount !== undefined) {
      setInterestAmountInput(String(nextSection.defaultInterestAmount));
    }
    if (nextSection.ruleSuggestion) {
      setIsRulePopupOpen(true);
    }
  };

  const handleVehicleValueChange = (nextValue) => {
    setVehicleValueInput(nextValue);
    const financing = calculateVehicleFinancing({
      vehicleValue: nextValue,
      downPaymentPct: activeSection.ruleSuggestion?.downPaymentPct ?? 20,
    });
    if (financing.isValid && financing.result) {
      setAmountInput(String(Math.round(financing.result.remainingLoan)));
    }
  };

  const handleInterestModeChange = (nextMode) => {
    if (nextMode === interestMode) return;
    if (nextMode === 'amount' && result) {
      setInterestAmountInput(String(Math.round(result.totalInterest)));
    } else if (nextMode === 'rate' && result) {
      setRateInput(String(result.impliedAnnualRate));
    }
    setInterestMode(nextMode);
  };

  const handleTenureUnitChange = (nextUnit) => {
    if (nextUnit === tenureUnit) return;
    const current = Number(tenureInput);

    if (Number.isFinite(current) && current > 0) {
      if (nextUnit === 'months') {
        const converted = clampNumber(
          Math.round(current * 12),
          EMI_LIMITS.tenureMonths.min,
          EMI_LIMITS.tenureMonths.max
        );
        setTenureInput(String(converted));
      } else {
        const rawYears = current / 12;
        const roundedYears =
          current % 12 === 0 ? rawYears : Number(rawYears.toFixed(1));
        const converted = clampNumber(
          roundedYears,
          EMI_LIMITS.tenureYears.min,
          EMI_LIMITS.tenureYears.max
        );
        setTenureInput(String(converted));
      }
    }

    setTenureUnit(nextUnit);
  };

  const handleReset = () => {
    if (activeSectionId === initialSection.id) {
      setAmountInput(String(defaultAmount ?? initialSection.defaultAmount));
      setVehicleValueInput(
        String(
          defaultAmount !== undefined
            ? Math.round(defaultAmount / 0.8)
            : initialSection.defaultVehicleValue ?? ''
        )
      );
      setRateInput(String(defaultRate ?? initialSection.defaultRate));
      setTenureInput(String(defaultTenure ?? initialSection.defaultTenure));
      setTenureUnit(
        (defaultTenureUnit ?? initialSection.defaultTenureUnit) === 'months'
          ? 'months'
          : 'years'
      );
      setInterestMode('rate');
      setInterestAmountInput(String(LOAN_SECTIONS.personal.defaultInterestAmount));
      return;
    }
    applySectionDefaults(activeSectionId);
  };

  const activeTenureLimits =
    tenureUnit === 'months' ? EMI_LIMITS.tenureMonths : EMI_LIMITS.tenureYears;

  const parsedAmountNum = Number(amountInput);
  const amountWords =
    amountInput !== '' && Number.isFinite(parsedAmountNum) && parsedAmountNum >= 0
      ? formatAmountInWords(parsedAmountNum, { round: false })
      : '';

  const parsedInterestAmountNum = Number(interestAmountInput);
  const interestAmountWords =
    interestAmountInput !== '' &&
    Number.isFinite(parsedInterestAmountNum) &&
    parsedInterestAmountNum >= 0
      ? formatAmountInWords(parsedInterestAmountNum, { round: false })
      : '';

  const sliderAmount = Number.isFinite(parsedAmountNum)
    ? clampNumber(parsedAmountNum, EMI_LIMITS.amount.min, EMI_LIMITS.amount.max)
    : EMI_LIMITS.amount.min;

  const sliderRate = Number.isFinite(Number(rateInput))
    ? clampNumber(Number(rateInput), EMI_LIMITS.rate.min, EMI_LIMITS.rate.max)
    : EMI_LIMITS.rate.min;

  const interestSliderMax = Math.max(
    100000,
    Math.min(10000000, Math.round(sliderAmount * 2))
  );
  const sliderInterestAmount = Number.isFinite(parsedInterestAmountNum)
    ? clampNumber(parsedInterestAmountNum, 0, interestSliderMax)
    : 0;

  const sliderTenure = Number.isFinite(Number(tenureInput))
    ? clampNumber(Number(tenureInput), activeTenureLimits.min, activeTenureLimits.max)
    : activeTenureLimits.min;

  const ruleSuggestion = activeSection.ruleSuggestion;
  const maxSuggestedMonths = ruleSuggestion ? ruleSuggestion.maxYears * 12 : null;
  const exceedsSuggestedTenure =
    Boolean(ruleSuggestion && result) && result.months > maxSuggestedMonths;

  const vehicleFinancing = useMemo(
    () =>
      ruleSuggestion
        ? calculateVehicleFinancing({
            vehicleValue: vehicleValueInput,
            downPaymentPct: ruleSuggestion.downPaymentPct,
          })
        : { isValid: false, error: '', result: null },
    [ruleSuggestion, vehicleValueInput]
  );

  const parsedVehicleValueNum = Number(vehicleValueInput);
  const vehicleValueWords =
    vehicleValueInput !== '' &&
    Number.isFinite(parsedVehicleValueNum) &&
    parsedVehicleValueNum >= 0
      ? formatAmountInWords(parsedVehicleValueNum, { round: false })
      : '';

  const vehicleEmiResult = useMemo(() => {
    if (!vehicleFinancing.isValid || !vehicleFinancing.result) return null;
    if (!validation.parsed && (validation.errors.rate || validation.errors.tenure)) {
      return null;
    }
    const rateNum = Number(rateInput);
    const tenureNum = Number(tenureInput);
    const months =
      tenureUnit === 'months' ? tenureNum : Math.round(tenureNum * 12);
    if (!Number.isFinite(rateNum) || rateNum < 0 || !Number.isFinite(months) || months <= 0) {
      return null;
    }
    return calculateEmi({
      principal: vehicleFinancing.result.remainingLoan,
      annualRate: rateNum,
      months,
    });
  }, [
    vehicleFinancing,
    validation.parsed,
    validation.errors.rate,
    validation.errors.tenure,
    rateInput,
    tenureInput,
    tenureUnit,
  ]);

  const handleApplySuggestedTenure = () => {
    if (!ruleSuggestion) return;
    setTenureUnit('years');
    setTenureInput(String(ruleSuggestion.maxYears));
  };

  const handleDownloadPdf = () => {
    if (!result || !validation.parsed) return;
    downloadLoanSummaryPdf({
      section: activeSection,
      parsedInputs: validation.parsed,
      result,
      vehicleFinancing,
      vehicleEmiResult,
    });
  };

  return (
    <div className="emi-layout">
      <section className="emi-card" aria-label={title}>
      <header className="emi-header">
        <div>
          <span className="emi-eyebrow">Smart Finance Planner</span>
          <h1 className="emi-title">{title}</h1>
          <p className="emi-subtitle">{activeSection.subtitle}</p>
        </div>
        <div className="emi-header-actions">
          <button
            type="button"
            className={`emi-theme-btn ${isDarkMode ? 'is-active' : ''}`}
            aria-pressed={isDarkMode}
            onClick={() => setIsDarkMode((prev) => !prev)}
          >
            <svg className="emi-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" aria-hidden="true">
              {isDarkMode ? (
                <>
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
                </>
              ) : (
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              )}
            </svg>
            {isDarkMode ? 'Light Mode' : 'Dark Mode'}
          </button>
          <button type="button" className="emi-reset-btn" onClick={handleReset}>
            <svg className="emi-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" aria-hidden="true">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            Reset
          </button>
        </div>
      </header>

      {/* Loan Type Sections */}
      <nav className="emi-section-tabs" aria-label="Loan type">
        {SECTION_LIST.map((section) => (
          <button
            key={section.id}
            type="button"
            className={`emi-section-tab ${
              activeSectionId === section.id ? 'is-active' : ''
            }`}
            aria-pressed={activeSectionId === section.id}
            onClick={() => applySectionDefaults(section.id)}
          >
            <SectionIcon id={section.id} />
            <span>{section.label}</span>
          </button>
        ))}
      </nav>

      {/* Indicative Bank Interest Rates for Car & Bike Loans */}
      {activeSection.bankRates.length > 0 && (
        <div
          className="emi-bank-rates"
          aria-label={`${activeSection.label} bank interest rates`}
        >
          <div className="emi-bank-rates-head">
            <span className="emi-bank-rates-title">
              Banks charging for {activeSection.label}
            </span>
            <span className="emi-bank-rates-range">
              {activeSection.rateSummary}
            </span>
          </div>
          <div className="emi-bank-grid">
            {activeSection.bankRates.map((item) => {
              const isSelected = Number(rateInput) === item.rate;
              return (
                <button
                  key={item.bank}
                  type="button"
                  className={`emi-bank-chip ${isSelected ? 'is-active' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => setRateInput(String(item.rate))}
                >
                  <span className="emi-bank-name">{item.bank}</span>
                  <span className="emi-bank-range">{item.range} p.a.</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="emi-grid">
        <form
          className="emi-inputs"
          onSubmit={(e) => e.preventDefault()}
          noValidate
        >
          {/* Loan Amount */}
          <div className={`emi-field ${validation.errors.amount ? 'has-error' : ''}`}>
            <div className="emi-field-top">
              <label htmlFor={amountId} className="emi-label">
                Loan Amount
              </label>
              <div className="emi-input-wrap">
                <span className="emi-affix" aria-hidden="true">₹</span>
                <input
                  id={amountId}
                  type="number"
                  inputMode="numeric"
                  min={EMI_LIMITS.amount.min}
                  max={EMI_LIMITS.amount.max}
                  step={EMI_LIMITS.amount.step}
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  aria-invalid={Boolean(validation.errors.amount)}
                  aria-describedby={
                    validation.errors.amount ? `${amountId}-error` : undefined
                  }
                  className="emi-number-input"
                />
              </div>
            </div>

            {amountWords && (
              <p className="emi-words-hint">
                {amountWords}
              </p>
            )}

            <input
              type="range"
              aria-label="Loan Amount slider"
              min={EMI_LIMITS.amount.min}
              max={10000000}
              step={10000}
              value={Math.min(sliderAmount, 10000000)}
              style={sliderFillStyle(Math.min(sliderAmount, 10000000), EMI_LIMITS.amount.min, 10000000)}
              onChange={(e) => setAmountInput(e.target.value)}
              className="emi-slider"
            />

            <div className="emi-field-meta">
              {validation.errors.amount ? (
                <p id={`${amountId}-error`} className="emi-error" role="alert">
                  {validation.errors.amount}
                </p>
              ) : (
                <div className="emi-range-labels">
                  <span>{formatCurrency(EMI_LIMITS.amount.min)} (1 Thousand)</span>
                  <span>{formatCurrency(10000000)}+ (1 Crore+)</span>
                </div>
              )}
            </div>
          </div>

          {/* Personal Loan Interest Mode Toggle */}
          {activeSectionId === 'personal' && (
            <div className="emi-mode-row">
              <span className="emi-mode-label">Calculate Personal Loan By</span>
              <div className="emi-unit-toggle" role="group" aria-label="Interest input mode">
                <button
                  type="button"
                  className={`emi-unit-btn ${interestMode === 'rate' ? 'is-active' : ''}`}
                  aria-pressed={interestMode === 'rate'}
                  onClick={() => handleInterestModeChange('rate')}
                >
                  Rate (%)
                </button>
                <button
                  type="button"
                  className={`emi-unit-btn ${interestMode === 'amount' ? 'is-active' : ''}`}
                  aria-pressed={interestMode === 'amount'}
                  onClick={() => handleInterestModeChange('amount')}
                >
                  Interest Amount (₹)
                </button>
              </div>
            </div>
          )}

          {/* Interest Rate OR Interest Amount */}
          {effectiveInterestMode === 'amount' ? (
            <div
              className={`emi-field ${
                validation.errors.interestAmount ? 'has-error' : ''
              }`}
            >
              <div className="emi-field-top">
                <label htmlFor={interestAmountId} className="emi-label">
                  Interest Amount
                </label>
                <div className="emi-input-wrap">
                  <span className="emi-affix" aria-hidden="true">₹</span>
                  <input
                    id={interestAmountId}
                    type="number"
                    inputMode="numeric"
                    min={EMI_LIMITS.interestAmount.min}
                    max={EMI_LIMITS.interestAmount.max}
                    step={EMI_LIMITS.interestAmount.step}
                    value={interestAmountInput}
                    onChange={(e) => setInterestAmountInput(e.target.value)}
                    aria-invalid={Boolean(validation.errors.interestAmount)}
                    aria-describedby={
                      validation.errors.interestAmount
                        ? `${interestAmountId}-error`
                        : undefined
                    }
                    className="emi-number-input"
                  />
                </div>
              </div>

              {interestAmountWords && (
                <p className="emi-words-hint">
                  {interestAmountWords}
                </p>
              )}

              <input
                type="range"
                aria-label="Interest Amount slider"
                min={0}
                max={interestSliderMax}
                step={1000}
                value={sliderInterestAmount}
                style={sliderFillStyle(sliderInterestAmount, 0, interestSliderMax)}
                onChange={(e) => setInterestAmountInput(e.target.value)}
                className="emi-slider"
              />

              <div className="emi-field-meta">
                {validation.errors.interestAmount ? (
                  <p
                    id={`${interestAmountId}-error`}
                    className="emi-error"
                    role="alert"
                  >
                    {validation.errors.interestAmount}
                  </p>
                ) : (
                  <div className="emi-range-labels">
                    <span>₹0</span>
                    <span>{formatCurrency(interestSliderMax)}</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className={`emi-field ${validation.errors.rate ? 'has-error' : ''}`}>
              <div className="emi-field-top">
                <label htmlFor={rateId} className="emi-label">
                  Interest Rate (p.a.)
                </label>
                <div className="emi-input-wrap">
                  <input
                    id={rateId}
                    type="number"
                    inputMode="decimal"
                    min={EMI_LIMITS.rate.min}
                    max={EMI_LIMITS.rate.max}
                    step={EMI_LIMITS.rate.step}
                    value={rateInput}
                    onChange={(e) => setRateInput(e.target.value)}
                    aria-invalid={Boolean(validation.errors.rate)}
                    aria-describedby={
                      validation.errors.rate ? `${rateId}-error` : undefined
                    }
                    className="emi-number-input emi-number-input--short"
                  />
                  <span className="emi-affix" aria-hidden="true">%</span>
                </div>
              </div>

              <input
                type="range"
                aria-label="Interest Rate slider"
                min={EMI_LIMITS.rate.min}
                max={30}
                step={0.1}
                value={Math.min(sliderRate, 30)}
                style={sliderFillStyle(Math.min(sliderRate, 30), EMI_LIMITS.rate.min, 30)}
                onChange={(e) => setRateInput(e.target.value)}
                className="emi-slider"
              />

              <div className="emi-field-meta">
                {validation.errors.rate ? (
                  <p id={`${rateId}-error`} className="emi-error" role="alert">
                    {validation.errors.rate}
                  </p>
                ) : (
                  <div className="emi-range-labels">
                    <span>0%</span>
                    <span>30% (max 50%)</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Loan Tenure */}
          <div className={`emi-field ${validation.errors.tenure ? 'has-error' : ''}`}>
            <div className="emi-field-top">
              <label htmlFor={tenureId} className="emi-label">
                Loan Tenure
              </label>
              <div className="emi-tenure-controls">
                <div className="emi-input-wrap">
                  <input
                    id={tenureId}
                    type="number"
                    inputMode="decimal"
                    min={activeTenureLimits.min}
                    max={activeTenureLimits.max}
                    step={tenureUnit === 'months' ? 1 : 0.5}
                    value={tenureInput}
                    onChange={(e) => setTenureInput(e.target.value)}
                    aria-invalid={Boolean(validation.errors.tenure)}
                    aria-describedby={
                      validation.errors.tenure ? `${tenureId}-error` : undefined
                    }
                    className="emi-number-input emi-number-input--short"
                  />
                </div>
                <div className="emi-unit-toggle" role="group" aria-label="Tenure unit">
                  <button
                    type="button"
                    className={`emi-unit-btn ${tenureUnit === 'years' ? 'is-active' : ''}`}
                    aria-pressed={tenureUnit === 'years'}
                    onClick={() => handleTenureUnitChange('years')}
                  >
                    Yr
                  </button>
                  <button
                    type="button"
                    className={`emi-unit-btn ${tenureUnit === 'months' ? 'is-active' : ''}`}
                    aria-pressed={tenureUnit === 'months'}
                    onClick={() => handleTenureUnitChange('months')}
                  >
                    Mo
                  </button>
                </div>
              </div>
            </div>

            <input
              type="range"
              aria-label="Loan Tenure slider"
              min={activeTenureLimits.min}
              max={activeTenureLimits.max}
              step={activeTenureLimits.step}
              value={sliderTenure}
              style={sliderFillStyle(sliderTenure, activeTenureLimits.min, activeTenureLimits.max)}
              onChange={(e) => setTenureInput(e.target.value)}
              className="emi-slider"
            />

            <div className="emi-field-meta">
              {validation.errors.tenure ? (
                <p id={`${tenureId}-error`} className="emi-error" role="alert">
                  {validation.errors.tenure}
                </p>
              ) : (
                <div className="emi-range-labels">
                  <span>
                    {activeTenureLimits.min} {tenureUnit === 'months' ? 'mo' : 'yr'}
                  </span>
                  <span>
                    {activeTenureLimits.max} {tenureUnit === 'months' ? 'mo' : 'yr'}
                  </span>
                </div>
              )}
            </div>
          </div>
        </form>

        {/* Output Summary */}
        <div className="emi-results" aria-live="polite">
          {result && validation.parsed ? (
            <>
              <div className="emi-primary-output">
                <span className="emi-output-label">
                  {activeSection.label} · Monthly EMI
                </span>
                <strong className="emi-output-value">
                  {formatCurrency(result.monthlyEmi)}
                </strong>
                <span className="emi-output-words">
                  {formatAmountInWords(result.monthlyEmi)}
                </span>
                <span className="emi-output-caption">
                  for {result.months} {result.months === 1 ? 'month' : 'months'}
                  {effectiveInterestMode === 'amount' && (
                    <> · implied {result.impliedAnnualRate}% p.a.</>
                  )}
                </span>
              </div>

              <dl className="emi-breakdown-list">
                <div className="emi-breakdown-item">
                  <div className="emi-breakdown-row">
                    <dt>Principal Amount</dt>
                    <dd>
                      {formatCurrency(validation.parsed.principal)}
                    </dd>
                  </div>
                  <div className="emi-breakdown-words">
                    {formatAmountInWords(validation.parsed.principal, { round: false })}
                  </div>
                </div>

                <div className="emi-breakdown-item">
                  <div className="emi-breakdown-row">
                    <dt>Total Interest</dt>
                    <dd className="emi-interest-highlight">
                      {formatCurrency(result.totalInterest)}
                    </dd>
                  </div>
                  <div className="emi-breakdown-words">
                    {formatAmountInWords(result.totalInterest)}
                  </div>
                </div>

                <div className="emi-breakdown-item emi-breakdown-row--total">
                  <div className="emi-breakdown-row">
                    <dt>Total Payable</dt>
                    <dd>
                      {formatCurrency(result.totalPayment)}
                    </dd>
                  </div>
                  <div className="emi-breakdown-words">
                    {formatAmountInWords(result.totalPayment)}
                  </div>
                </div>

                {effectiveInterestMode === 'amount' && (
                  <div className="emi-breakdown-item">
                    <div className="emi-breakdown-row">
                      <dt>Implied Interest Rate</dt>
                      <dd>
                        {result.impliedAnnualRate}% p.a.
                      </dd>
                    </div>
                  </div>
                )}
              </dl>

              <div className="emi-ratio">
                <div
                  className="emi-ratio-bar"
                  role="img"
                  aria-label={`Principal ${result.principalSharePct}% and Interest ${result.interestSharePct}%`}
                >
                  <div
                    className="emi-ratio-principal"
                    style={{ width: `${result.principalSharePct}%` }}
                  />
                  <div
                    className="emi-ratio-interest"
                    style={{ width: `${result.interestSharePct}%` }}
                  />
                </div>
                <div className="emi-ratio-legend">
                  <span>
                    <i className="emi-dot emi-dot--principal" aria-hidden="true" />
                    Principal ({result.principalSharePct.toFixed(1)}%)
                  </span>
                  <span>
                    <i className="emi-dot emi-dot--interest" aria-hidden="true" />
                    Interest ({result.interestSharePct.toFixed(1)}%)
                  </span>
                </div>
              </div>

              <button
                type="button"
                className="emi-pdf-btn"
                onClick={handleDownloadPdf}
              >
                <svg className="emi-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                Convert to PDF &amp; Download
              </button>
            </>
          ) : (
            <div className="emi-invalid-state">
              <p className="emi-invalid-title">Waiting for valid inputs</p>
              <p className="emi-invalid-desc">
                Fix the highlighted input fields to calculate your monthly EMI and total interest.
              </p>
            </div>
          )}
        </div>
      </div>
      </section>

      {ruleSuggestion && (
        isRulePopupOpen ? (
          <aside
            className="emi-popup"
            role="region"
            aria-label={ruleSuggestion.badge}
          >
            <div className="emi-popup-header">
              <div>
                <span className="emi-popup-badge">{ruleSuggestion.badge}</span>
                <h2 className="emi-popup-title">{ruleSuggestion.heading}</h2>
              </div>
              <button
                type="button"
                className="emi-popup-close"
                aria-label="Close suggestion popup"
                onClick={() => setIsRulePopupOpen(false)}
              >
                ×
              </button>
            </div>

            <ul className="emi-popup-rules">
              {ruleSuggestion.points.map((point) => (
                <li key={point.code} className="emi-popup-rule-item">
                  <span className="emi-popup-code">{point.code}</span>
                  <span className="emi-popup-text">{point.text}</span>
                </li>
              ))}
            </ul>

            <div className="emi-popup-vehicle-box">
              <label htmlFor={vehicleValueId} className="emi-popup-field-label">
                Total {activeSection.vehicleLabel} Value
              </label>
              <div
                className={`emi-input-wrap emi-popup-input-wrap ${
                  vehicleFinancing.error ? 'has-error' : ''
                }`}
              >
                <span className="emi-affix" aria-hidden="true">₹</span>
                <input
                  id={vehicleValueId}
                  type="number"
                  inputMode="numeric"
                  min={1250}
                  max={125000000}
                  step={10000}
                  value={vehicleValueInput}
                  onChange={(e) => handleVehicleValueChange(e.target.value)}
                  aria-invalid={Boolean(vehicleFinancing.error)}
                  aria-describedby={
                    vehicleFinancing.error ? `${vehicleValueId}-error` : undefined
                  }
                  className="emi-number-input emi-popup-number-input"
                />
              </div>
              {vehicleValueWords && (
                <p className="emi-popup-words">
                  {vehicleValueWords}
                </p>
              )}
              {vehicleFinancing.error && (
                <p
                  id={`${vehicleValueId}-error`}
                  className="emi-error"
                  role="alert"
                >
                  {vehicleFinancing.error}
                </p>
              )}
            </div>

            {vehicleFinancing.isValid && vehicleFinancing.result && (
              <div className="emi-popup-checks">
                <div className="emi-popup-check-item">
                  <div className="emi-popup-check-row">
                    <span>Down Payment (20%)</span>
                    <strong>
                      {formatCurrency(vehicleFinancing.result.downPayment)}
                    </strong>
                  </div>
                  <div className="emi-popup-subwords">
                    {formatAmountInWords(vehicleFinancing.result.downPayment)}
                  </div>
                </div>

                <div className="emi-popup-check-item">
                  <div className="emi-popup-check-row">
                    <span>Remaining Loan (80%)</span>
                    <strong>
                      {formatCurrency(vehicleFinancing.result.remainingLoan)}
                    </strong>
                  </div>
                  <div className="emi-popup-subwords">
                    {formatAmountInWords(vehicleFinancing.result.remainingLoan)}
                  </div>
                </div>

                {vehicleEmiResult && (
                  <>
                    <div className="emi-popup-check-item">
                      <div className="emi-popup-check-row">
                        <span>Monthly EMI</span>
                        <strong>
                          {formatCurrency(vehicleEmiResult.monthlyEmi)}
                        </strong>
                      </div>
                    </div>

                    <div className="emi-popup-check-item">
                      <div className="emi-popup-check-row">
                        <span>Total Interest</span>
                        <strong>
                          {formatCurrency(vehicleEmiResult.totalInterest)}
                        </strong>
                      </div>
                    </div>

                    <div className="emi-popup-check-item">
                      <div className="emi-popup-check-row">
                        <span>Total Payable</span>
                        <strong>
                          {formatCurrency(vehicleEmiResult.totalPayment)}
                        </strong>
                      </div>
                    </div>

                    <div className="emi-popup-check-item">
                      <div className="emi-popup-check-row">
                        <span>Suggested Income (10% EMI)</span>
                        <strong>
                          {formatCurrency(vehicleEmiResult.monthlyEmi * 10)}/mo
                        </strong>
                      </div>
                    </div>
                  </>
                )}

                {exceedsSuggestedTenure ? (
                  <div className="emi-popup-alert">
                    <p>
                      Tenure is above the {ruleSuggestion.maxYears}-year limit.
                    </p>
                    <button
                      type="button"
                      className="emi-popup-apply-btn"
                      onClick={handleApplySuggestedTenure}
                    >
                      Apply {ruleSuggestion.maxYears} Years
                    </button>
                  </div>
                ) : (
                  <p className="emi-popup-ok">
                    Tenure fits within the {ruleSuggestion.maxYears}-year guideline.
                  </p>
                )}
              </div>
            )}
          </aside>
        ) : (
          <button
            type="button"
            className="emi-popup-reopen"
            onClick={() => setIsRulePopupOpen(true)}
          >
            {ruleSuggestion.badge} Tip
          </button>
        )
      )}
    </div>
  );
}

export default LoanEmiCalculator;
