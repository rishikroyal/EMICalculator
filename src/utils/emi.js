export const EMI_LIMITS = {
  amount: { min: 1000, max: 100000000, step: 1000 },
  rate: { min: 0, max: 50, step: 0.1 },
  interestAmount: { min: 0, max: 500000000, step: 1000 },
  tenureMonths: { min: 1, max: 360, step: 1 },
  tenureYears: { min: 1, max: 30, step: 1 },
};

export const LOAN_SECTIONS = {
  car: {
    id: 'car',
    label: 'Car Loan',
    vehicleLabel: 'Car',
    subtitle: 'Compare typical bank car loan rates and calculate monthly EMI.',
    defaultAmount: 800000,
    defaultVehicleValue: 1000000,
    defaultRate: 8.55,
    defaultTenure: 5,
    defaultTenureUnit: 'years',
    rateSummary: '7.60% – 14.00% p.a. (indicative new car rates)',
    bankRates: [
      { bank: 'SBI', range: '8.55% – 9.50%', rate: 8.55 },
      { bank: 'HDFC Bank', range: '7.60% – 14.00%', rate: 7.6 },
      { bank: 'ICICI Bank', range: '8.40% – 11.50%', rate: 8.4 },
      { bank: 'Axis Bank', range: '8.85% – 11.70%', rate: 8.85 },
    ],
    ruleSuggestion: {
      badge: '20 / 4 / 10 Rule',
      heading: 'Smart Car Loan Guide',
      maxYears: 4,
      downPaymentPct: 20,
      incomePct: 10,
      points: [
        { code: '20%', text: 'Pay at least 20% down payment upfront.' },
        { code: '4 Yrs', text: 'Keep loan tenure to 4 years (48 months) or less.' },
        { code: '10%', text: 'Keep EMI + fuel within 10% of monthly income.' },
      ],
    },
  },
  bike: {
    id: 'bike',
    label: 'Bike Loan',
    vehicleLabel: 'Bike',
    subtitle: 'Check indicative two-wheeler bank interest rates and monthly EMI.',
    defaultAmount: 120000,
    defaultVehicleValue: 150000,
    defaultRate: 9.7,
    defaultTenure: 3,
    defaultTenureUnit: 'years',
    rateSummary: '9.05% – 18.00% p.a. (indicative two-wheeler rates)',
    bankRates: [
      { bank: 'SBI', range: '9.70% – 11.85%', rate: 9.7 },
      { bank: 'HDFC Bank', range: '9.05% – 18.00%', rate: 9.05 },
      { bank: 'ICICI Bank', range: '10.25% – 16.00%', rate: 10.25 },
      { bank: 'Axis Bank', range: '10.75% – 17.00%', rate: 10.75 },
    ],
    ruleSuggestion: {
      badge: '20 / 4 / 10 Bike Rule',
      heading: 'Smart Bike Loan Guide',
      maxYears: 3,
      downPaymentPct: 20,
      incomePct: 10,
      points: [
        { code: '20%', text: 'Pay at least 20% down payment on on-road price.' },
        { code: '3–4 Yrs', text: 'Cap tenure at 4 yrs max (2–3 yrs ideal for bikes).' },
        { code: '10%', text: 'Keep EMI + fuel under 10% of monthly income.' },
      ],
    },
  },
  personal: {
    id: 'personal',
    label: 'Personal Loan',
    subtitle: 'Calculate EMI by interest rate or set a target interest amount directly.',
    defaultAmount: 500000,
    defaultRate: 11.5,
    defaultInterestAmount: 100000,
    defaultTenure: 3,
    defaultTenureUnit: 'years',
    rateSummary: null,
    bankRates: [],
    ruleSuggestion: null,
  },
};

const roundToTwo = (num) => Math.round((num + Number.EPSILON) * 100) / 100;

/**
 * Validates raw form inputs for amount, annual interest rate (or interest amount),
 * and tenure. Returns normalized numeric values when valid, or field-specific errors.
 */
export function validateEmiInputs({
  amount,
  rate,
  interestAmount = '',
  interestMode = 'rate',
  tenure,
  tenureUnit = 'years',
}) {
  const errors = {
    amount: '',
    rate: '',
    interestAmount: '',
    tenure: '',
  };

  const parsedAmount = Number(amount);
  if (amount === '' || amount === null || amount === undefined) {
    errors.amount = 'Enter a loan amount.';
  } else if (!Number.isFinite(parsedAmount)) {
    errors.amount = 'Loan amount must be a valid number.';
  } else if (parsedAmount < EMI_LIMITS.amount.min) {
    errors.amount = `Minimum loan amount is ${formatCurrency(EMI_LIMITS.amount.min)}.`;
  } else if (parsedAmount > EMI_LIMITS.amount.max) {
    errors.amount = `Maximum loan amount is ${formatCurrency(EMI_LIMITS.amount.max)}.`;
  }

  let parsedRate = null;
  let parsedInterestAmount = null;

  if (interestMode === 'amount') {
    parsedInterestAmount = Number(interestAmount);
    if (
      interestAmount === '' ||
      interestAmount === null ||
      interestAmount === undefined
    ) {
      errors.interestAmount = 'Enter an interest amount.';
    } else if (!Number.isFinite(parsedInterestAmount)) {
      errors.interestAmount = 'Interest amount must be a valid number.';
    } else if (parsedInterestAmount < EMI_LIMITS.interestAmount.min) {
      errors.interestAmount = 'Interest amount cannot be negative.';
    } else if (parsedInterestAmount > EMI_LIMITS.interestAmount.max) {
      errors.interestAmount = `Interest amount cannot exceed ${formatCurrency(
        EMI_LIMITS.interestAmount.max
      )}.`;
    }
  } else {
    parsedRate = Number(rate);
    if (rate === '' || rate === null || rate === undefined) {
      errors.rate = 'Enter an annual interest rate.';
    } else if (!Number.isFinite(parsedRate)) {
      errors.rate = 'Interest rate must be a valid number.';
    } else if (parsedRate < EMI_LIMITS.rate.min) {
      errors.rate = 'Interest rate cannot be negative.';
    } else if (parsedRate > EMI_LIMITS.rate.max) {
      errors.rate = `Interest rate cannot exceed ${EMI_LIMITS.rate.max}% p.a.`;
    }
  }

  const parsedTenure = Number(tenure);
  const isMonths = tenureUnit === 'months';
  const tenureLimits = isMonths ? EMI_LIMITS.tenureMonths : EMI_LIMITS.tenureYears;
  const unitLabel = isMonths ? 'months' : 'years';

  if (tenure === '' || tenure === null || tenure === undefined) {
    errors.tenure = 'Enter a loan tenure.';
  } else if (!Number.isFinite(parsedTenure)) {
    errors.tenure = 'Tenure must be a valid number.';
  } else if (parsedTenure < tenureLimits.min || parsedTenure > tenureLimits.max) {
    errors.tenure = `Tenure must be between ${tenureLimits.min} and ${tenureLimits.max} ${unitLabel}.`;
  } else if (isMonths && !Number.isInteger(parsedTenure)) {
    errors.tenure = 'Tenure in months must be a whole number.';
  }

  const months = isMonths ? parsedTenure : Math.round(parsedTenure * 12);
  if (
    !errors.tenure &&
    (months < EMI_LIMITS.tenureMonths.min || months > EMI_LIMITS.tenureMonths.max)
  ) {
    errors.tenure = `Total tenure must be between ${EMI_LIMITS.tenureMonths.min} and ${EMI_LIMITS.tenureMonths.max} months.`;
  }

  const isValid =
    !errors.amount && !errors.rate && !errors.interestAmount && !errors.tenure;

  return {
    isValid,
    errors,
    parsed: isValid
      ? {
          principal: parsedAmount,
          annualRate: parsedRate,
          interestAmount: parsedInterestAmount,
          interestMode,
          months,
        }
      : null,
  };
}

/**
 * Calculates monthly EMI, total payment, and total interest using the
 * standard reducing-balance formula (handling 0% interest cleanly).
 */
export function calculateEmi({ principal, annualRate, months }) {
  if (principal <= 0 || months <= 0 || annualRate < 0) {
    throw new Error('Invalid inputs for EMI calculation.');
  }

  const monthlyRate = annualRate / 12 / 100;

  let rawMonthlyEmi;
  if (monthlyRate === 0) {
    rawMonthlyEmi = principal / months;
  } else {
    const growthFactor = Math.pow(1 + monthlyRate, months);
    rawMonthlyEmi = (principal * monthlyRate * growthFactor) / (growthFactor - 1);
  }

  const rawTotalPayment = rawMonthlyEmi * months;
  const rawTotalInterest = Math.max(0, rawTotalPayment - principal);

  const monthlyEmi = roundToTwo(rawMonthlyEmi);
  const totalPayment = roundToTwo(rawTotalPayment);
  const totalInterest = roundToTwo(rawTotalInterest);

  const principalSharePct =
    totalPayment > 0 ? roundToTwo((principal / totalPayment) * 100) : 100;
  const interestSharePct = roundToTwo(100 - principalSharePct);

  return {
    monthlyEmi,
    totalPayment,
    totalInterest,
    principalSharePct,
    interestSharePct,
    months,
    impliedAnnualRate: roundToTwo(annualRate),
  };
}

/**
 * Finds the reducing-balance annual interest rate (% p.a.) corresponding to a
 * given total interest amount over `months` installments.
 */
export function solveImpliedAnnualRate({ principal, totalInterest, months }) {
  if (principal <= 0 || months <= 0 || totalInterest <= 0) return 0;

  const interestForMonthlyRate = (monthlyRate) => {
    if (monthlyRate === 0) return 0;
    const growth = Math.pow(1 + monthlyRate, months);
    const emi = (principal * monthlyRate * growth) / (growth - 1);
    return emi * months - principal;
  };

  let low = 0;
  let high = 1;
  while (interestForMonthlyRate(high) < totalInterest && high < 100) {
    high *= 2;
  }

  for (let i = 0; i < 60; i += 1) {
    const mid = (low + high) / 2;
    if (interestForMonthlyRate(mid) < totalInterest) {
      low = mid;
    } else {
      high = mid;
    }
  }

  return roundToTwo(((low + high) / 2) * 12 * 100);
}

/**
 * Calculates monthly EMI and implied annual interest rate from a fixed total
 * interest amount.
 */
export function calculateEmiFromInterestAmount({
  principal,
  interestAmount,
  months,
}) {
  if (principal <= 0 || months <= 0 || interestAmount < 0) {
    throw new Error('Invalid inputs for interest-amount EMI calculation.');
  }

  const rawTotalPayment = principal + interestAmount;
  const rawMonthlyEmi = rawTotalPayment / months;

  const monthlyEmi = roundToTwo(rawMonthlyEmi);
  const totalPayment = roundToTwo(rawTotalPayment);
  const totalInterest = roundToTwo(interestAmount);

  const principalSharePct =
    totalPayment > 0 ? roundToTwo((principal / totalPayment) * 100) : 100;
  const interestSharePct = roundToTwo(100 - principalSharePct);
  const impliedAnnualRate = solveImpliedAnnualRate({
    principal,
    totalInterest: interestAmount,
    months,
  });

  return {
    monthlyEmi,
    totalPayment,
    totalInterest,
    principalSharePct,
    interestSharePct,
    months,
    impliedAnnualRate,
  };
}

/**
 * Computes 20% down payment and remaining 80% loan amount from total vehicle price.
 */
export function calculateVehicleFinancing({ vehicleValue, downPaymentPct = 20 }) {
  const value = Number(vehicleValue);
  const minVehicleValue = Math.ceil(
    EMI_LIMITS.amount.min / (1 - downPaymentPct / 100)
  );
  const maxVehicleValue = Math.floor(
    EMI_LIMITS.amount.max / (1 - downPaymentPct / 100)
  );

  if (vehicleValue === '' || vehicleValue === null || vehicleValue === undefined) {
    return { isValid: false, error: 'Enter total vehicle value.', result: null };
  }
  if (!Number.isFinite(value)) {
    return { isValid: false, error: 'Vehicle value must be a valid number.', result: null };
  }
  if (value < minVehicleValue) {
    return {
      isValid: false,
      error: `Minimum value is ${formatCurrency(minVehicleValue)}.`,
      result: null,
    };
  }
  if (value > maxVehicleValue) {
    return {
      isValid: false,
      error: `Maximum value is ${formatCurrency(maxVehicleValue)}.`,
      result: null,
    };
  }

  const downPayment = roundToTwo((value * downPaymentPct) / 100);
  const remainingLoan = roundToTwo(value - downPayment);

  return {
    isValid: true,
    error: '',
    result: {
      vehicleValue: roundToTwo(value),
      downPayment,
      remainingLoan,
    },
  };
}

export function formatCurrency(value, { decimals = 0 } = {}) {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety',
];

function twoDigitsToWords(num) {
  if (num < 20) return ONES[num];
  const ten = Math.floor(num / 10);
  const one = num % 10;
  return one ? `${TENS[ten]}-${ONES[one]}` : TENS[ten];
}

function threeDigitsToWords(num) {
  const hundred = Math.floor(num / 100);
  const rest = num % 100;
  const parts = [];
  if (hundred > 0) parts.push(`${ONES[hundred]} Hundred`);
  if (rest > 0) parts.push(twoDigitsToWords(rest));
  return parts.join(' ');
}

/**
 * Converts a non-negative integer into Indian English number words
 * (Thousand, Lakh, Crore).
 */
export function numberToIndianWords(num) {
  if (!Number.isFinite(num) || num < 0) return '';
  const n = Math.floor(num);
  if (n === 0) return 'Zero';

  const parts = [];
  const crores = Math.floor(n / 10000000);
  if (crores > 0) {
    parts.push(`${numberToIndianWords(crores)} Crore`);
  }

  const lakhs = Math.floor((n % 10000000) / 100000);
  if (lakhs > 0) {
    parts.push(`${twoDigitsToWords(lakhs)} Lakh`);
  }

  const thousands = Math.floor((n % 100000) / 1000);
  if (thousands > 0) {
    parts.push(`${twoDigitsToWords(thousands)} Thousand`);
  }

  const remainder = n % 1000;
  if (remainder > 0) {
    parts.push(threeDigitsToWords(remainder));
  }

  return parts.join(' ');
}

export function formatAmountInWords(value, { round = true } = {}) {
  if (!Number.isFinite(value) || value < 0) return '';

  if (round) {
    const rounded = Math.round(value);
    const unit = rounded === 1 ? 'Rupee' : 'Rupees';
    return `${numberToIndianWords(rounded)} ${unit}`;
  }

  const totalPaise = Math.round(value * 100);
  const rupees = Math.floor(totalPaise / 100);
  const paise = totalPaise % 100;
  const rupeeUnit = rupees === 1 ? 'Rupee' : 'Rupees';
  const base = `${numberToIndianWords(rupees)} ${rupeeUnit}`;

  if (paise > 0) {
    return `${base} and ${twoDigitsToWords(paise)} Paise`;
  }
  return base;
}
