/* ==========================================================
   OUTCOME DATA
   Backward compatible: every entry keeps index, value, label,
   description and category. New optional fields:

   caseId     id from cases.js this outcome belongs to (null = no case page yet)
   caseNumber "01" | "02" | "03", handy for display and sorting
   evidence   how strong the claim is, so the UI can label it honestly:
              "achieved"  delivered and demonstrated in the target state
              "designed"  capacity the architecture was designed for
              "observed"  measured or seen after go-live
              "reported"  reported by the client or team, not independently measured
              "delivered" a capability that was implemented (no metric claimed)
   featured   true for the headline outcome of each case
   published  false hides an entry until it can be sourced
   qualifier  optional small-print caveat to show beside the value
   ========================================================== */

const outcomeData = [

  /* ---------- Headline outcomes (one per case) ---------- */

  {
    index: "01",
    value: "Up to 7M",
    label: "Line items per invoice",
    description:
      "Processes single invoices with up to 7 million line items using standard and custom SAP CI solutions with multithreading.",
    category: "Scale",
    caseId: "telco-erp-transformation",
    caseNumber: "01",
    evidence: "achieved",
    featured: true,
    published: true
  },

  {
    index: "02",
    value: "IFRS 15",
    label: "Compliant revenue recognition",
    description:
      "SAP RAR integrated with SAP BRIM and SD to automate revenue recognition under IFRS 15 / ASC 606, from order to ledger, driven by BRF+ decision logic.",
    category: "Compliance",
    caseId: "telecom-rar-transformation",
    caseNumber: "02",
    evidence: "delivered",
    featured: true,
    published: true
  },

  {
    index: "03",
    value: "Vertex",
    label: "Tax engine integrated with BRIM",
    description:
      "Implemented external tax estimation at order capture, tax finalization during invoicing, and a new withholding tax solution in FI-CA.",
    category: "Tax",
    caseId: "software-subscription-brim",
    caseNumber: "03",
    evidence: "delivered",
    featured: true,
    published: true
  },

  /* ---------- Case 01: enterprise billing and finance ---------- */

  {
    index: "04",
    value: "1B+",
    label: "Records per month, designed",
    description:
      "Architecture designed for more than one billion records per month across a high-volume enterprise billing and financial ecosystem.",
    category: "Scale",
    caseId: "telco-erp-transformation",
    caseNumber: "01",
    evidence: "designed",
    featured: false,
    published: true,
    qualifier: "Designed capacity, not actual monthly throughput."
  },

  {
    index: "05",
    value: "T+2-3",
    label: "Month-end close",
    description:
      "The business now closes within two to three days in most months following go-live, compared with the previous T+5 to T+7 cycle.",
    category: "Finance",
    caseId: "telco-erp-transformation",
    caseNumber: "01",
    evidence: "observed",
    featured: false,
    published: true,
    qualifier: "Achieved in most months; one or two early months took longer."
  },

  {
    // SOURCE NEEDED: this figure is not in the project summaries or CV.
    index: "06",
    value: "Up to 70%",
    label: "Manual effort reduction",
    description:
      "Automation across billing, refunds, credit checks, payments and reconciliation, reducing manual processing effort.",
    category: "Efficiency",
    caseId: "telco-erp-transformation",
    caseNumber: "01",
    evidence: "reported",
    featured: false,
    published: true,
    qualifier: "Reported operational impact."
  },

  {
    index: "07",
    value: "10",
    label: "Billing systems integrated",
    description:
      "Ten upstream billing systems connected to one SAP BRIM billing and receivables backbone through Convergent Mediation and Convergent Invoicing.",
    category: "Integration",
    caseId: "telco-erp-transformation",
    caseNumber: "01",
    evidence: "delivered",
    featured: false,
    published: true
  },

  {
    index: "08",
    value: "10+",
    label: "Bank integrations",
    description:
      "Ten banking partners supporting automated payment runs, bank-file processing, AutoPay, real-time payments and reconciliation.",
    category: "Payments",
    caseId: "telco-erp-transformation",
    caseNumber: "01",
    evidence: "delivered",
    featured: false,
    published: true
  },

  {
    index: "09",
    value: "20+",
    label: "Satellite systems",
    description:
      "More than twenty satellite applications and customer portals connected, alongside external payment, marketing and print-service providers.",
    category: "Ecosystem",
    caseId: "telco-erp-transformation",
    caseNumber: "01",
    evidence: "delivered",
    featured: false,
    published: true
  },

  /* ---------- Case 02: revenue accounting ---------- */

  {
    index: "10",
    value: "Automated",
    label: "Revenue logic",
    description:
      "BRF+ decision tables automate and standardize revenue accounting across contract types, including month-to-month contracts and early cancellation fees.",
    category: "Automation",
    caseId: "telecom-rar-transformation",
    caseNumber: "02",
    evidence: "delivered",
    featured: false,
    published: true
  },

  {
    index: "11",
    value: "Real-time",
    label: "BRIM, SD and RAR integration",
    description:
      "Real-time integration across SAP BRIM, SD and RAR, so revenue follows the order through billing and fulfillment.",
    category: "Integration",
    caseId: "telecom-rar-transformation",
    caseNumber: "02",
    evidence: "delivered",
    featured: false,
    published: true
  },

  {
    index: "12",
    value: "Reconciled",
    label: "Source systems to FI-GL",
    description:
      "Open revenue contracts migrated from legacy systems, and revenue reconciled between source systems and the general ledger to support audit readiness.",
    category: "Control",
    caseId: "telecom-rar-transformation",
    caseNumber: "02",
    evidence: "delivered",
    featured: false,
    published: true
  },

  /* ---------- Case 03: subscription / BRIM ---------- */

  {
    index: "13",
    value: "MuleSoft",
    label: "Legacy orders into SOM",
    description:
      "Legacy ECC orders brought into S/4HANA Subscription Order Management through a MuleSoft mediation layer, creating subscription orders and provider contracts.",
    category: "Integration",
    caseId: "software-subscription-brim",
    caseNumber: "03",
    evidence: "delivered",
    featured: false,
    published: true
  },

  {
    index: "14",
    value: "Unified",
    label: "Multi-channel billing",
    description:
      "Subscription and services orders flow into one Convergent Invoicing and FI-CA process, with SD billing consolidation and automated payment workflows.",
    category: "Billing",
    caseId: "software-subscription-brim",
    caseNumber: "03",
    evidence: "delivered",
    featured: false,
    published: true
  },

  {
    index: "15",
    value: "Attribute-based",
    label: "Subscription offers",
    description:
      "Subscription offers defined by attributes such as term, intended usage, business model and access, with pricing factors deriving each price, replacing a stock keeping unit for every variant.",
    category: "Product",
    caseId: "software-subscription-brim",
    caseNumber: "03",
    evidence: "delivered",
    featured: false,
    published: true
  },

  /* ---------- Other engagements (no case page yet) ---------- */

  {
    index: "16",
    value: "3-Way",
    label: "Vendor invoice matching",
    description:
      "Customized vendor invoice processing that matches invoice, goods receipt and purchase order within the settlement process, strengthening financial controls.",
    category: "Control",
    caseId: "online-media-vendor-settlement",
    caseNumber: "04",
    evidence: "delivered",
    featured: false,
    published: true
  },

  {
    // Confirmed by the author: RPA exception-management work (2017).
    index: "17",
    value: "~80%",
    label: "Exception effort",
    description:
      "RPA-based exception management across complex financial operations, reducing repetitive manual intervention.",
    category: "Automation",
    caseId: "power-utilities-meter-to-cash",
    caseNumber: "05",
    evidence: "reported",
    featured: false,
    published: true
  }
];


/* ==========================================================
   OUTCOME SETS (tabs in the outcomes strip)
   ids      pick specific outcomes by their index
   caseId / caseIds   every published outcome of those cases
   ========================================================== */

const outcomeSets = [
  { id: "highlights", label: "Highlights", ids: ["01", "02", "03", "04"] },
  { id: "case-01", label: "01 · Billing & Finance", caseId: "telco-erp-transformation" },
  { id: "case-02", label: "02 · Revenue Accounting", caseId: "telecom-rar-transformation" },
  { id: "case-03", label: "03 · Subscription", caseId: "software-subscription-brim" },
  { id: "earlier", label: "Earlier work", caseIds: ["online-media-vendor-settlement", "power-utilities-meter-to-cash"] }
];

/* Allows quick checks in Node; ignored in the browser. */
if (typeof module !== "undefined" && module.exports) {
  module.exports = outcomeData;
}