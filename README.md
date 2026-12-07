# Loan EMI Calculator

A reusable React component (with an optional `<loan-emi-calculator>` Custom Element) styled in black-and-white **Minimalism & Swiss Style** with a full-page **Dark Mode / Light Mode** toggle, dedicated **Car Loan**, **Bike Loan**, and **Personal Loan** sections, Indian number-in-words readouts, real-time input validation, and PDF export.

## Features

- **Loan Sections**:
  - **Car Loan**: Displays indicative car loan rates from major Indian banks (SBI, HDFC Bank, ICICI Bank, Axis Bank) with one-click rate selection, plus a **20 / 4 / 10 Rule** side panel where entering **Total Car Value** computes the 20% down payment, remaining 80% loan, EMI, total interest, total payable, and 10% monthly income guide.
  - **Bike Loan**: Displays indicative two-wheeler loan rates from major banks with one-click rate selection and **20 / 4 / 10 Bike Rule** calculations from **Total Bike Value**.
  - **Personal Loan**: Allows switching between **Rate (%)** and **Interest Amount (₹)** to set a target interest amount directly and view the resulting EMI and implied reducing-balance annual rate.
- **Numbers in Words**: Indian English word readouts (`Thousand`, `Lakh`, `Crore`) beside numeric amounts so large figures are easy to read at a glance.
- **Validation**: Field-level checks for empty, non-numeric, negative, fractional-month, and out-of-bounds values with accessible `aria-invalid` and `role="alert"` messages.
- **Monochrome Dark / Light Mode**: Top-bar toggle inverts the entire page between pure black-on-white and pure white-on-black.
- **PDF Export**: Click **Convert to PDF & Download** to generate and download an A4 PDF summary of the loan breakdown, word readouts, 20/4/10 vehicle details, and indicative bank rates.
- **Web Component Support**: Primary `<LoanEmiCalculator />` React component plus `registerLoanEmiCalculator()` in `src/web-component.js` to mount as `<loan-emi-calculator>`.

## Running Locally

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```

## Project Structure

```text
src/
  components/
    LoanEmiCalculator.jsx   # Main React UI component (Car, Bike, Personal sections)
    LoanEmiCalculator.css   # Swiss Minimalist black/white styling
  utils/
    emi.js                  # Validation, EMI math, bank presets, INR & words formatters
    pdfExport.js            # A4 PDF report generator using jsPDF
  web-component.js          # Optional Custom Element wrapper
  App.jsx                   # Host application entry
  index.css                 # Monochrome light/dark CSS variables
  main.jsx                  # React DOM entry point
```
