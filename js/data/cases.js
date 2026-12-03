/* =========================================================
   CASE DATA
   Single source of truth for:
   - Cases index
   - Featured cases
   - Selected casework
   - Future dedicated case pages
   ========================================================= */

const cases = [

  {
    id: "telco-erp-transformation",

    number: "01",
    rank: 1,

    feature: true,
    published: true,
    presentation: "primary",

    taxonomy: {
      industry: "Telecommunication",
      category: "ERP Transformation"
    },

    title: "ERP Transformation",

    project: {
      name: "ERP Transformation Phase 1",
      release: "S/4HANA 2022"
    },

    company: {
      display: "American Telecommunications Company",
      confidential: true
    },

    role: "Lead Solution Architect",

    claim:
      "One billing-to-ledger architecture for ten billers, designed for 1B+ records a month",

    period: "2023 onward",

    problem:
      "Ten billing systems, ten banking partners and 20+ satellite applications had to behave like one connected business, without every source becoming its own integration project.",

    decision: {
      title: "One ingestion pattern, not ten integrations",
      text:
        "All ten billers enter through the same pattern: Convergent Mediation, Convergent Invoicing, FI-CA, FI-GL. Where standard SAP fell short on tax, I designed custom tax-only adjustment, tax split and tax-on-tax processing."
    },


    platform: [
      "S/4HANA",
	  "BRIM",
	  "FI-CA",
      "FSCM",	  
      "CM",
	  "CPI"
    ],

    summary:
      "A high-volume SAP transformation designed to consolidate fragmented billing, payment, credit, and financial processes into a unified enterprise architecture.",

    mission:
      "Consolidate fragmented telecom billing systems into a unified SAP S/4HANA BRIM architecture capable of processing massive financial transaction volumes.",

    transformation: {
      before: [
        "Fragmented billing systems",
        "Separate payment flows",
        "Manual reconciliation"
      ],

      after: [
        "SAP S/4HANA / BRIM",
        "FI-CA / Payments & Collections",
        "FSCM / Credit & Dispute"
      ]
    },

    outcomes: [
      {
        value: "1B+",
        label: "records / month, designed"
      },
	  {
		value: "Up to 7M",
		label: "line items / invoice"
	  },	  
      {
        value: "Up to 70%",
        label: "process automation"
      },
      {
        value: "Real-time",
        label: "payment posting"
      }
    ],

    impact: [
      "Invoice data processing at enterprise scale",
	  "Open item management and intercompany settlement postings",
      "Real-time payments, automated refunds and settlement",
      "Deferred revenue and Cost postings",
      "Credit & Dispute integration"
    ],

    scope: [
      "Receivables Management",
      "Payments",
	  "Collections",
      "Credit",
      "Dispute"
    ],

    casePage: {
      enabled: true,
      slug: "/cases/telco-erp-transformation.html"
    }
  },


  {
    id: "telecom-rar-transformation",

    number: "02",
    rank: 2,

    feature: true,
    published: true,
    presentation: "secondary",

    taxonomy: {
      industry: "Telecommunication",
      category: "Revenue Accounting"
    },

    title: "Revenue Accounting Transformation",

    project: {
      name: "1ERP Transformation",
      release: "S/4HANA 1709"
    },

    company: {
      display: "Major Telecommunications Conglomerate",
      confidential: true
    },

    role: "SAP RAR Consultant",

    claim:
      "Every telecom contract recognized under IFRS 15, automated from order to ledger",

	period: "2019 - 2020",

    problem:
      "IFRS 15 came into force while a greenfield ERP was being built. Every multi-component contract had to follow one revenue model and reconcile to the ledger.",

    decision: {
      title: "One revenue model, no hand-built exceptions",
      text:
        "Standalone selling prices and obligation logic sit in BRF+ decision tables, so every commercial scenario, including month-to-month terms and early cancellation fees, follows the same model across BRIM, SD and RAR."
    },


    platform: [
      "S/4HANA",
      "RAR",
      "BRIM",
      "SD"
    ],

    summary:
      "Revenue accounting transformation supporting complex telecommunications contracts, performance obligations, and automated revenue recognition.",

    mission:
      "Enable IFRS-15 compliant revenue recognition by implementing SAP Revenue Accounting and Reporting and integrating it with SAP BRIM and SD.",

    outcomes: [
      {
        value: "IFRS-15",
        label: "compliance framework"
      },
      {
        value: "Automated",
        label: "revenue logic"
      }
    ],

    impact: [
      "Configured BRF+ decision tables for automated revenue recognition",
      "Integrated SAP BRIM, SD and RAR",
      "Migrated legacy revenue contracts",
      "Improved financial reconciliation"
    ],

    scope: [
      "Revenue Recognition",
      "Contract Accounting",
      "IFRS-15"
    ],

    casePage: {
      enabled: true,
      slug: "/cases/telecom-rar-transformation.html"
    }
  },


  {
    id: "software-subscription-brim",

    number: "03",
    rank: 3,

    feature: true,
    published: true,
    presentation: "secondary",

    taxonomy: {
      industry: "Software / SaaS",
      category: "Subscription Transformation"
    },

    title: "Subscription / BRIM Transformation",

    project: {
      name: "Apollo Program",
      release: "S/4HANA 1909"
    },

    company: {
      display: "American Software Company",
      confidential: true
    },

    role: "Solution Architect",

    claim:
      "One subscription-to-cash backbone, with tax handled from order to invoice",

    period: "2020 – 2021",

    problem:
      "A legacy ECC landscape could not support subscriptions. Orders still came from a legacy front end, every product variant needed its own SKU, and tax had to be right in every jurisdiction.",

    decision: {
      title: "Attributes and pricing factors, not an SKU per variant",
      text:
        "Subscription offers are defined by attributes such as term, usage and business model using Advanced Variant Configuration, and pricing factors derive each price. That replaced SKU-bound products and manual price lists."
    },


    platform: [
      "S/4HANA",
      "BRIM",
      "Vertex",
      "MuleSoft"
    ],

    summary:
      "Designing a scalable subscription architecture connecting order management, subscription processes, billing, and financial operations.",

    mission:
      "Implement a scalable SAP BRIM platform on S/4HANA supporting subscription-based business models and seamless order-to-cash processing.",

    outcomes: [
      {
        value: "Vertex × BRIM",
        label: "tax engine integration"
      },
      {
        value: "Multi-channel",
        label: "billing"
      }
    ],

    impact: [
      "Integrated legacy ECC with S/4HANA SOM via MuleSoft",
      "Configured complex subscription products using AVC",
      "Implemented automated CI and FI-CA billing workflows"
    ],

    scope: [
      "Subscription",
      "Order Management",
      "Billing",
      "Financial Integration"
    ],

    casePage: {
      enabled: true,
      slug: "/cases/software-subscription-brim.html"
    }
  },


  {
    id: "online-media-vendor-settlement",

    number: "04",
    rank: 4,
	surface: "accent",

    feature: false,
    published: true,
    presentation: "index",

    taxonomy: {
      industry: "Online Media",
      category: "Financial Operations"
    },

    title: "Vendor Settlement & Financial Operations",

    project: {
      name: "Project Amplify",
      release: "S/4HANA 2021"
    },

    company: {
      display: "European Online Media Advertising Company",
      confidential: true
    },

    role: "Business Analyst",

    claim:
      "Vendor settlement and payments standardized across a high-volume digital advertising ecosystem",

	period: "2021 - 2023",

    problem:
      "Enable automated payment processing and scalable financial operations through standardized vendor settlement and accounts payable processes.",


    platform: [
      "S/4HANA 2021",
      "BRIM",
      "FI-CA",
      "FI-BA",
      "OpenText"
    ],

    summary:
      "Standardizing global vendor settlement and accounts payable processes across a high-volume digital advertising ecosystem.",

    mission:
      "Enable automated payment processing and scalable financial operations through standardized vendor settlement and accounts payable processes.",

    outcomes: [
      {
        value: "Up to 40%",
        label: "faster vendor payments (estimated)"
      },
      {
        value: "Automated",
        label: "vendor settlement"
      }
    ],

    impact: [
      "Automated vendor payments using FI-CA Payment Program and DMEE",
      "Implemented three-way invoice validation",
      "Integrated OpenText for automated global check printing"
    ],

    scope: [
      "Vendor Settlement",
      "Payments",
      "Accounts Payable"
    ],

    casePage: {
      enabled: false
    }
  },


  {
    id: "power-utilities-meter-to-cash",

    number: "05",
    rank: 5,

    feature: false,
    published: true,
    presentation: "index",

    taxonomy: {
      industry: "Power & Utilities",
      category: "Meter-to-Cash"
    },

    title: "Meter-to-Cash & FI-CA",

    project: {
      name: "SAP ISU FI-CA",
      release: "SAP ECC 6.0"
    },

    company: {
      display: "Power & Utilities Company",
      confidential: true
    },

    role: "Functional Consultant",

    claim:
      "Payment handling and exception management automated across a utilities meter-to-cash landscape",

	period: "2016 - 2017",

    problem:
      "Optimize SAP IS-U FI-CA workflows to streamline meter-to-cash processes and reduce manual intervention through RPA and multi-channel payment solutions.",


    platform: [
      "SAP ECC 6.0",
	  "SAP ISU",
      "FI-CA",
      "RPA"
    ],

    summary:
      "Optimizing payment handling, clearing, and exception management across utility financial processes.",

    mission:
      "Optimize SAP IS-U FI-CA workflows to streamline meter-to-cash processes and reduce manual intervention through RPA and multi-channel payment solutions.",

    outcomes: [
      {
        value: "80%",
        label: "manual reduction"
      },
      {
        value: "RPA",
        label: "exception handling"
      }
    ],

    impact: [
      "Configured end-to-end FI-CA payment and clearing lifecycle",
      "Implemented RPA for EMMA exception management",
      "Automated multi-channel payments"
    ],

    scope: [
      "Payment Handling",
      "Clearing",
      "Exception Management",
      "Automation"
    ],

    casePage: {
      enabled: false
    }
  }

];


/* =========================================================
   CONTRIBUTION DATA
   ========================================================= */

const contributions = [

  {
    number: "01",
    presentation: "contribution",

    title: "Innovation & Products",

    summary:
      "Reusable accelerators and product concepts built on SAP BRIM, developed beyond individual project delivery and offered through the consulting practice.",

    products: [
      {
        name: "AcuitiPay",
        descriptor: "Connected vehicles",
        description:
          "A SAP BRIM-based accelerator that brings billing, payments, subscriptions and data management for the connected-vehicle ecosystem onto one platform.",
        href: "https://www.acuitilabs.com/acuitipay/"
      },
      {
        name: "AcuitiMobi",
        descriptor: "Public transport",
        description:
          "A real-time, on-demand Mobility-as-a-Service application that brings journey planning, booking and payment for public transport into one app.",
        href: "https://www.acuitilabs.com/acuitimobi/"
      }
    ]
  },

  {
    number: "02",

    title: "Mentoring",

    summary:
      "Developing consultants, sharing architectural practices, and contributing to professional growth across the practice.",

    evidence: [
      "SAP BRIM",
      "SAP RAR",
      "SAP FSCM"
    ]
  },

  {
    number: "03",

    title: "Pre-sales & PoCs",

    summary:
      "Solution shaping, prototypes, workshops, and architectural contribution before delivery begins.",

    evidence: [
      "RFP responses",
      "Workshops",
      "Proof-of-Concepts"
    ]
  }

];


/* =========================================================
   CASE SELECTION
   ========================================================= */

function getFeaturedCases() {

  return cases
    .filter(caseItem =>
      caseItem.feature === true &&
      caseItem.published === true
    )
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 3);

}


function getSelectedCases() {

  return cases
    .filter(caseItem =>
      caseItem.feature !== true &&
      caseItem.published === true
    )
    .sort((a, b) => a.rank - b.rank);

}


function getCaseById(id) {

  return cases.find(caseItem =>
    caseItem.id === id
  );

}
