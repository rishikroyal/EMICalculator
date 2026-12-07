import { jsPDF } from 'jspdf';
import { formatAmountInWords } from './emi';

export function formatPdfCurrency(value) {
  if (!Number.isFinite(value)) return '-';
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(value));
  return `Rs. ${formatted}`;
}

/**
 * Builds structured rows for the loan PDF summary so both the PDF renderer
 * and unit tests share a single source of truth.
 */
export function buildLoanSummaryData({
  section,
  parsedInputs,
  result,
  vehicleFinancing = null,
  vehicleEmiResult = null,
}) {
  const filename = `${section.id}-loan-emi-summary.pdf`;
  const interestRow =
    parsedInputs.interestMode === 'amount'
      ? {
          label: 'Target Interest Amount',
          value: formatPdfCurrency(parsedInputs.interestAmount),
          words: formatAmountInWords(parsedInputs.interestAmount, { round: false }),
        }
      : {
          label: 'Interest Rate (p.a.)',
          value: `${parsedInputs.annualRate}%`,
          words: '',
        };

  const rows = [
    {
      label: 'Loan Type',
      value: section.label,
      words: '',
    },
    {
      label: 'Principal Amount',
      value: formatPdfCurrency(parsedInputs.principal),
      words: formatAmountInWords(parsedInputs.principal, { round: false }),
    },
    interestRow,
    {
      label: 'Loan Tenure',
      value: `${result.months} ${result.months === 1 ? 'month' : 'months'}`,
      words: '',
    },
    {
      label: 'Monthly EMI',
      value: formatPdfCurrency(result.monthlyEmi),
      words: formatAmountInWords(result.monthlyEmi),
    },
    {
      label: 'Total Interest Payable',
      value: formatPdfCurrency(result.totalInterest),
      words: formatAmountInWords(result.totalInterest),
    },
    {
      label: 'Total Amount Payable',
      value: formatPdfCurrency(result.totalPayment),
      words: formatAmountInWords(result.totalPayment),
    },
    {
      label: 'Principal / Interest Split',
      value: `${result.principalSharePct.toFixed(1)}% / ${result.interestSharePct.toFixed(1)}%`,
      words: '',
    },
  ];

  if (parsedInputs.interestMode === 'amount') {
    rows.push({
      label: 'Implied Reducing Rate',
      value: `${result.impliedAnnualRate}% p.a.`,
      words: '',
    });
  }

  let vehicleRows = [];
  if (section.ruleSuggestion && vehicleFinancing?.isValid && vehicleFinancing.result) {
    vehicleRows = [
      {
        label: `Total ${section.vehicleLabel} Value`,
        value: formatPdfCurrency(vehicleFinancing.result.vehicleValue),
        words: formatAmountInWords(vehicleFinancing.result.vehicleValue, { round: false }),
      },
      {
        label: 'Down Payment (20%)',
        value: formatPdfCurrency(vehicleFinancing.result.downPayment),
        words: formatAmountInWords(vehicleFinancing.result.downPayment),
      },
      {
        label: 'Remaining Loan (80%)',
        value: formatPdfCurrency(vehicleFinancing.result.remainingLoan),
        words: formatAmountInWords(vehicleFinancing.result.remainingLoan),
      },
    ];

    if (vehicleEmiResult) {
      vehicleRows.push({
        label: 'Suggested Monthly Income (10% Rule)',
        value: `${formatPdfCurrency(vehicleEmiResult.monthlyEmi * 10)} / month`,
        words: formatAmountInWords(vehicleEmiResult.monthlyEmi * 10),
      });
    }
  }

  return {
    filename,
    title: `${section.label} EMI Summary`,
    generatedOn: new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    rows,
    vehicleTitle: section.ruleSuggestion?.badge || '',
    vehicleRows,
    bankRates: section.bankRates || [],
  };
}

/**
 * Generates and downloads a formatted A4 PDF report of the current loan calculation.
 */
export function downloadLoanSummaryPdf(params) {
  const summary = buildLoanSummaryData(params);
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 44;
  const contentWidth = pageWidth - marginX * 2;

  // Header banner
  doc.setFillColor(15, 118, 110);
  doc.rect(0, 0, pageWidth, 84, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(summary.title, marginX, 40);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Generated on ${summary.generatedOn}`, marginX, 60);

  let y = 114;

  const drawSectionHeading = (headingText) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(headingText, marginX, y);
    y += 8;
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 18;
  };

  const drawRows = (items) => {
    items.forEach((item) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10.5);
      doc.setTextColor(71, 85, 105);
      doc.text(item.label, marginX, y);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(item.value, pageWidth - marginX, y, { align: 'right' });

      if (item.words) {
        y += 13;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(100, 116, 139);
        doc.text(item.words, pageWidth - marginX, y, {
          align: 'right',
          maxWidth: contentWidth,
        });
      }

      y += 20;
    });
  };

  drawSectionHeading('Loan & EMI Breakdown');
  drawRows(summary.rows);

  if (summary.vehicleRows.length > 0) {
    y += 6;
    drawSectionHeading(`${summary.vehicleTitle} Breakdown`);
    drawRows(summary.vehicleRows);
  }

  if (summary.bankRates.length > 0) {
    y += 6;
    drawSectionHeading('Indicative Bank Rates (p.a.)');
    summary.bankRates.forEach((bank) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(71, 85, 105);
      doc.text(bank.bank, marginX, y);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(`${bank.range} p.a.`, pageWidth - marginX, y, { align: 'right' });
      y += 18;
    });
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    'Note: Values are indicative estimates generated by Loan EMI Calculator.',
    marginX,
    doc.internal.pageSize.getHeight() - 32
  );

  doc.save(summary.filename);
  return summary.filename;
}
