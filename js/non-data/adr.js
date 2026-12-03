(function () {
  "use strict";

  /* =========================================================
     ADR PAGE RENDERER
     Schema: Architecture Decision Record 1.0
     Compatibility: New schema only; no legacy fallbacks
     ========================================================= */

/* =======================================================
   PROFILE CONFIGURATIONS, APPLICATION & VALIDATION
   ======================================================= */

// 1. Profile configuration
   
  const ADR_PROFILES = {
    lightweight: {
      level: 0,
      required: [
        "summary",
        "context",
        "problem",
        "options",
        "decision",
        "tradeOffs",
        "consequences"
      ],
      optional: [
        "requirements",
        "criteria",
        "risks",
        "implementation",
        "validation",
        "evidence",
        "evolution"
      ],
      governance: "minimal",
      history: "basic"
    },

    standard: {
      level: 1,
      required: [
        "summary",
        "context",
        "problem",
        "options",
        "decision",
        "tradeOffs",
        "consequences",
        "requirements",
        "criteria",
        "risks"
      ],
      optional: [
        "evidence",
        "evolution"
      ],
      conditional: [
        "implementation",
        "validation"
      ],
      governance: "appropriate",
      history: "basic"
    },

    extended: {
      level: 2,
      required: [
        "summary",
        "context",
        "problem",
        "options",
        "decision",
        "tradeOffs",
        "consequences",
        "requirements",
        "criteria",
        "risks",
        "implementation",
        "validation",
        "evidence",
        "evolution"
      ],
      governance: "detailed",
      history: "detailed"
    }
  };


// 2. Profile selection helper

  function getAdrProfile(adr) {
    const requested = adr.profile || "standard";

    return Object.hasOwn(ADR_PROFILES, requested)
      ? requested
      : "standard";
  }


// 3. Profile Application Helper

function applyAdrProfile(article) {
  const adr = article.adr;
  const profileName = getAdrProfile(adr);
  const profile = ADR_PROFILES[profileName];

  const moduleData = {
    summary: adr.summary,
    context: adr.context,
    problem: adr.problem,
    requirements: adr.problem?.requirements,
    successCriteria: adr.problem?.successCriteria,
    options: adr.options,
    decision: adr.decision,
    criteria: adr.criteria,
    tradeOffs: adr.tradeOffs,
    consequences: adr.consequences,
    risks: adr.risks,
    implementation: adr.implementation,
    validation: adr.implementation && (
      adr.implementation.validationStrategy ||
      adr.implementation.rollbackStrategy ||
      adr.implementation.operationalReadiness
    ),
    evidence: adr.evidence,
    evolution: adr.evolution
  };

  function hasContent(value) {
    if (value === null || value === undefined || value === "") {
      return false;
    }

    if (Array.isArray(value)) {
      return value.some(hasContent);
    }

    if (typeof value === "object") {
      return Object.values(value).some(hasContent);
    }

    return true;
  }

  const required = new Set(profile.required || []);
  const optional = new Set(profile.optional || []);
  const conditional = new Set(profile.conditional || []);

  document.querySelectorAll("[data-adr-module]").forEach((node) => {
    const moduleName = node.dataset.adrModule;

    // Required modules remain visible, even if data is missing.
    if (required.has(moduleName)) {
      node.hidden = false;
      return;
    }

    // Optional and conditional modules appear when they
    // contain applicable data.
    if (optional.has(moduleName) || conditional.has(moduleName)) {
      node.hidden = !hasContent(moduleData[moduleName]);
      return;
    }

    // Unconfigured modules remain visible by default.
    node.hidden = false;
  });


const governanceLevels = {
  minimal: 0,
  appropriate: 1,
  detailed: 2
};

document.querySelectorAll("[data-adr-governance-level]")
  .forEach((node) => {
    const requiredLevel =
      governanceLevels[node.dataset.adrGovernanceLevel] ?? 0;

    node.hidden = profile.level < requiredLevel;
  });

  document.documentElement.dataset.adrProfile = profileName;
}


// 4. Validation

function validateAdrProfile(adr) {
  const profileName = getAdrProfile(adr);
  const profile = ADR_PROFILES[profileName];

  const moduleData = {
    summary: adr.summary,
    context: adr.context,
    problem: adr.problem,
    requirements: adr.problem?.requirements,
    criteria: adr.criteria,
    options: adr.options,
    decision: adr.decision,
    tradeOffs: adr.tradeOffs,
    consequences: adr.consequences,
    risks: adr.risks,
    implementation: adr.implementation,
    validation: adr.implementation?.validationStrategy,
    evidence: adr.evidence,
    evolution: adr.evolution
  };

  const missing = (profile.required || []).filter((name) =>
    !hasAdrData(moduleData[name])
  );

  return {
    profile: profileName,
    valid: missing.length === 0,
    missing
  };
}

function hasAdrData(value) {
  if (value === null || value === undefined || value === "") {
    return false;
  }

  if (Array.isArray(value)) {
    return value.some(hasAdrData);
  }

  if (typeof value === "object") {
    return Object.values(value).some(hasAdrData);
  }

  return true;
}


/* =======================================================
   UTILITY HELPERS
   ======================================================= */
   
  const $ = (id) => document.getElementById(id);

  const asArray = (value) =>
    Array.isArray(value) ? value : [];

  const hasValue = (value) =>
    value !== null &&
    value !== undefined &&
    value !== "";

  const text = (value, fallback = "—") => 
    hasValue(value) ? String(value) : fallback;

function makeElement(tag, className, value) { const node = document.createElement(tag);

if (className) {
  node.className = className;
}

if (hasValue(value)) {
  node.textContent = String(value);
}

return node;


}

function appendText(parent, tag, className, value) { if (!parent || !hasValue(value)) return null;

const node = makeElement(tag, className, value);
parent.appendChild(node);

return node;


}

function clear(node) { if (node) node.replaceChildren(); }

function setText(id, value, fallback = "—") { const node = $(id); if (node) node.textContent = text(value, fallback); }

function formatDate(value, fallback = "Not recorded") { if (!value) return fallback;

const date = new Date(value);

if (Number.isNaN(date.getTime())) {
  return String(value);
}

return date.toLocaleDateString("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC"
});


}

function formatConfidence(value) { if ( typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1 ) { return "Not assessed"; }

return `${Math.round(value * 100)}%`;


}

function setStatus(id, value) { const node = $(id); if (!node) return;

const status = text(value, "proposed");

node.textContent = status;
node.dataset.status = status
  .toLowerCase()
  .replace(/[^a-z0-9-]+/g, "-");


}

function createList(items, options = {}) { const list = document.createElement( options.ordered ? "ol" : "ul" );

if (options.className) {
  list.className = options.className;
}

asArray(items).forEach((item) => {
  if (!hasValue(item)) return;

  const li = document.createElement("li");

  if (typeof item === "object" && item !== null) {
    const heading =
      item.title ||
      item.name ||
      item.label ||
      item.description ||
      item.statement;

    const description =
      item.description ||
      item.statement ||
      item.rationale ||
      item.text;

    if (heading) {
      appendText(li, "strong", "", heading);
    }

    if (description && description !== heading) {
      appendText(li, "span", "", ` ${description}`);
    }

    if (isObject && hasValue(item.impact)) {
      appendText(
        li,
        "span",
        "adr-impact",
        ` Impact: ${item.impact}`
      );
    }

    if (item.priority) {
      appendText(
        li,
        "span",
        "adr-priority",
        ` Priority: ${item.priority}`
      );
    }
  } else {
    li.textContent = String(item);
  }

  list.appendChild(li);
});

return list;


}


function renderList(id, items, options = {}) {
  const container = $(id);
  if (!container) return;

  clear(container);

  const list = createList(items, options);

  // If the container is already a UL or OL, insert
  // the generated LI elements directly into it.
  if (
    container.tagName === "UL" ||
    container.tagName === "OL"
  ) {
    while (list.firstElementChild) {
      container.appendChild(list.firstElementChild);
    }

    // Preserve the requested list class where applicable.
    if (options.className) {
      container.classList.add(...options.className.split(/\s+/).filter(Boolean));
    }

    return;
  }

  // Preserve existing behavior for DIVs and other containers.
  container.appendChild(list);
}



function renderProse(id, values) {
  const container = $(id);
  if (!container) return;

  clear(container);

  if (typeof values === "string") {
    values = values.trim() ? [values] : [];
  }

  if (!Array.isArray(values)) {
    if (values && typeof values === "object") {
      values = [values];
    } else {
      return;
    }
  }

  values.forEach((item) => {
    if (!hasValue(item)) return;

    if (typeof item === "string") {
      appendText(container, "p", "", item);
      return;
    }

    if (typeof item !== "object" || item === null) {
      return;
    }

    if (hasValue(item.title)) {
      appendText(container, "h3", "", item.title);
    }

    const description =
      item.description ??
      item.statement ??
      item.text ??
      item.summary ??
      item.rationale;

    if (hasValue(description)) {
      appendText(container, "p", "", description);
    }
  });
}


function renderNamedCards(id, items, className) {
  const container = $(id);
  if (!container) return;

  clear(container);

  asArray(items).forEach((item) => {
    if (!item || typeof item !== "object") return;

    const card = makeElement("article", className);

    appendText(
      card,
      "h3",
      "",
      item.title || item.name || item.dimension ||
        item.label || item.id || "Item"
    );

    const fields = [
      ["Description", item.description],
      ["Summary", item.summary],
      ["Priority", item.priority],
      ["Rationale", item.rationale],
      ["Measure", item.measure],
      ["Target", item.target],
      ["Verification method", item.verificationMethod],
      ["Benefit", item.benefit],
      ["Cost", item.cost],
      ["Accepted limitation", item.acceptedLimitation],
      ["Impact", item.impact]
    ];

    fields.forEach(([label, value]) => {
      if (!hasValue(value)) return;

      const detail = makeElement("div", "adr-card-detail");

      appendText(detail, "strong", "", label);
      appendText(detail, "p", "", value);

      card.appendChild(detail);
    });

    container.appendChild(card);
  });
}


function renderRequirements(id, items) {
  const container = $(id);
  if (!container) return;

  clear(container);

  const requirements = asArray(items).filter(
    (item) => item && typeof item === "object"
  );

  if (!requirements.length) {
    appendText(container, "p", "adr-empty", "No requirements recorded.");
    return;
  }

  const list = makeElement("div", "adr-requirements-editorial");

  requirements.forEach((item, index) => {
    const row = makeElement("article", "adr-requirement");

    const id = item.id || `REQ-${String(index + 1).padStart(2, "0")}`;
    const title =
      item.title || item.name || item.label || item.dimension || id;

    const priority = text(item.priority, "Not specified");
    const priorityKey = priority.toLowerCase();

    row.dataset.priority =
      ["must", "mandatory"].includes(priorityKey)
        ? "must"
        : priorityKey;

    const rail = makeElement("div", "adr-requirement-rail");
    appendText(rail, "span", "adr-item-id", id);

    const priorityLabel = makeElement(
      "span",
      "adr-priority",
      priority
    );

    if (priorityKey === "must" || priorityKey === "mandatory") {
      priorityLabel.dataset.priority = "must";
    }

    rail.appendChild(priorityLabel);
    row.appendChild(rail);

    const content = makeElement("div", "adr-requirement-content");

    appendText(content, "h3", "", title);

    if (hasValue(item.description)) {
      appendText(content, "p", "", item.description);
    }

    if (hasValue(item.rationale)) {
      appendText(
        content,
        "p",
        "adr-requirement-rationale",
        item.rationale
      );
    }

    row.appendChild(content);
    list.appendChild(row);
  });

  container.appendChild(list);
}


function renderSuccessCriteria(id, items) {
  const container = $(id);
  if (!container) return;

  clear(container);

  const criteria = asArray(items).filter(
    (item) => item && typeof item === "object"
  );

  if (!criteria.length) {
    appendText(
      container,
      "p",
      "adr-empty",
      "No success criteria recorded."
    );
    return;
  }

  const scroll = makeElement("div", "adr-success-table-scroll");
  const table = makeElement("table", "adr-success-table");

  const caption = document.createElement("caption");
  caption.textContent = "Success criteria and verification";
  table.appendChild(caption);

  const thead = document.createElement("thead");
  const headerRow = document.createElement("tr");

  ["Success criterion", "Measure", "Target", "Verification"].forEach(
    (label) => {
      const th = document.createElement("th");
      th.scope = "col";
      th.textContent = label;
      headerRow.appendChild(th);
    }
  );

  thead.appendChild(headerRow);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");

  criteria.forEach((item, index) => {
    const row = document.createElement("tr");

    const title =
      item.title ||
      item.name ||
      item.dimension ||
      item.label ||
      item.id ||
      `Criterion ${index + 1}`;

    const criterionCell = document.createElement("th");
    criterionCell.scope = "row";

    appendText(criterionCell, "span", "adr-success-criterion-title", title);

    if (hasValue(item.description || item.summary)) {
      appendText(
        criterionCell,
        "p",
        "adr-success-criterion-description",
        item.description || item.summary
      );
    }

    row.appendChild(criterionCell);

    [
      item.measure,
      item.target,
      item.verificationMethod
    ].forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = hasValue(value) ? String(value) : "Not specified";
      if (!hasValue(value)) {
        cell.classList.add("is-unspecified");
      }
      row.appendChild(cell);
    });

    tbody.appendChild(row);
  });

  table.appendChild(tbody);
  scroll.appendChild(table);
  container.appendChild(scroll);
}


function renderSectionLists(adr) { 
  const context = adr.context || {};
  const problem = adr.problem || {};
  const summary = adr.summary || {};
  const decision = adr.decision || {};
  const implementation = adr.implementation || {};
  const evolution = adr.evolution || {};
  const governance = adr.governance || {};

const contextItems = [
  {
	title: "Business context",
	description: context.businessContext
  },
  {
	title: "Business model",
	description: context.businessModel
  },
  {
	title: "Existing architecture",
	description: context.existingArchitecture
  },
  {
	title: "Target architecture",
	description: context.targetArchitecture
  }
];

renderProse("adr-context-content", contextItems);

renderList("adr-drivers-content", context.architecturalDrivers);
renderList("adr-constraints-content", context.constraints);
renderList("adr-assumptions-content", context.assumptions);
renderList("adr-dependencies-content", context.dependencies);
renderList("adr-stakeholders-content", context.stakeholders);

renderProse("adr-problem-content", [
  {
    title: "Problem statement",
    description: problem.statement
  },
  {
    title: "Business impact",
    description: problem.businessImpact
  }
]);


renderRequirements(
  "adr-requirements-content",
  problem.requirements
);

renderSuccessCriteria(
  "adr-success-criteria-content",
  problem.successCriteria
);

renderList("adr-decision-conditions", decision.conditions);
renderList("adr-decision-exceptions", decision.exceptions);
renderList("adr-decision-exclusions", decision.exclusions);

renderProse(
  "adr-implementation-summary",
  implementation.approach
);

renderList(
  "adr-prerequisites-content",
  implementation.prerequisites
);

renderList(
  "adr-workstreams-content",
  implementation.workstreams
);

renderList(
  "adr-migration-content",
  implementation.migrationImplications
);

renderProse(
  "adr-validation-content",
  implementation.validationStrategy
);

renderProse(
  "adr-rollback-content",
  implementation.rollbackStrategy
);

renderProse(
  "adr-operational-readiness",
  implementation.operationalReadiness
);

renderList(
  "adr-follow-up-content",
  adr.followUpActions,
  { ordered: true }
);

renderList(
  "adr-review-triggers",
  governance.reviewTriggers
);

renderList(
  "adr-reconsideration-triggers",
  evolution.reconsiderationTriggers
);

renderList("adr-supersedes", evolution.supersedes);
renderList("adr-superseded-by", evolution.supersededBy);
renderList("adr-related-decisions", evolution.relatedADRs);

setText("adr-summary-statement", summary.statement, "");
setText("adr-summary-outcome", summary.outcome, "");
setText("adr-summary-rationale", summary.rationale, "");
setText("adr-summary-scope", summary.scope, "");
setText("adr-summary-caveat", summary.principalCaveat, "");
setText("adr-summary-confidence", formatConfidence(summary.confidence));

renderProse("adr-decision-content", [
  {
    title: "Decision statement",
    description: decision.statement
  },
  {
    title: "Rationale",
    description: decision.rationale
  }
]);


setText("adr-decision-owner", decision.decisionOwner, "");
setText("adr-approval-reference", decision.approvalReference, "Not recorded");

setText("adr-reversibility", evolution.reversibility, "Not assessed");
setText("adr-switching-costs", evolution.switchingCosts, "Not assessed");
setText("adr-next-review", formatDate(evolution.nextReviewDate));


}

function renderCriteria(criteria) {
  const container = $("adr-criteria-content");
  if (!container) return;

  clear(container);

  asArray(criteria).forEach((criterion) => {
    const card = makeElement("article", "adr-criterion");

    card.dataset.criterionId = criterion.id || "";
    card.dataset.mandatory = String(Boolean(criterion.mandatory));

    const main = makeElement("div", "adr-criterion-main");

    appendText(main, "h3", "", criterion.name || criterion.id || "Untitled criterion");

    if (criterion.description) {
      appendText(main, "p", "", criterion.description);
    }

    card.appendChild(main);

    const metadata = makeElement("div", "adr-criterion-meta");

    appendText(
      metadata,
      "span",
      "",
      `Importance: ${text(criterion.importance, "Not specified")}`
    );

    appendText(
      metadata,
      "span",
      "",
      `Weight: ${
        typeof criterion.weight === "number"
          ? `${criterion.weight}%`
          : "Not specified"
      }`
    );

    const mandatoryLabel = makeElement(
      "span",
      "",
      criterion.mandatory ? "Mandatory" : "Non-mandatory"
    );

    mandatoryLabel.dataset.mandatory = String(Boolean(criterion.mandatory));
    metadata.appendChild(mandatoryLabel);

    card.appendChild(metadata);

    if (criterion.evaluationMethod) {
      appendText(
        card,
        "p",
        "adr-evaluation-method",
        `Evaluation method: ${criterion.evaluationMethod}`
      );
    }

    container.appendChild(card);
  });
}

function renderComparisonMatrix(options, criteria) {
  const table = document.querySelector(".adr-comparison-table");
  const head = table?.querySelector("thead");
  const body = $("adr-comparison-body");

  if (!table || !head || !body) return;

  clear(head);
  clear(body);

  const headerRow = document.createElement("tr");

  [
    "Criterion",
    "Importance",
    ...asArray(options).map((option) => option.name)
  ].forEach((label) => {
    const th = makeElement("th", "", label);
    th.scope = "col";
    headerRow.appendChild(th);
  });

  head.appendChild(headerRow);

  asArray(criteria).forEach((criterion) => {
    const row = document.createElement("tr");

    const criterionCell = makeElement(
      "th",
      "",
      criterion.name || criterion.id
    );
    criterionCell.scope = "row";
    row.appendChild(criterionCell);

    row.appendChild(
      makeElement(
        "td",
        "",
        criterion.importance || "Not specified"
      )
    );

    asArray(options).forEach((option) => {
      const cell = document.createElement("td");

      const assessment = asArray(option.evaluation).find(
        (entry) => entry.criterionId === criterion.id
      );

      if (!assessment) {
        const label = makeElement(
          "span",
          "adr-assessment",
          "Not assessed"
        );

        label.dataset.assessment = "not-assessed";
        cell.appendChild(label);
        row.appendChild(cell);
        return;
      }

      const details = document.createElement("details");
      details.className = "adr-assessment-details";

      const summary = makeElement(
        "summary",
        "adr-assessment",
        formatAssessment(assessment.assessment)
      );

      summary.dataset.assessment =
		String(assessment.assessment || "not-assessed")
		  .trim()
		  .toLowerCase()
		  .replace(/\s+/g, "-");

      details.appendChild(summary);

      const rationale = makeElement(
        "div",
        "adr-assessment-rationale"
      );

      appendText(
        rationale,
        "p",
        "",
        assessment.rationale
      );

      if (assessment.confidence !== undefined &&
          assessment.confidence !== null) {
        appendText(
          rationale,
          "p",
          "adr-confidence",
          `Confidence: ${formatConfidence(assessment.confidence)}`
        );
      }

      if (asArray(assessment.evidenceIds).length) {
        appendText(
          rationale,
          "h4",
          "",
          "Supporting evidence"
        );

        rationale.appendChild(
          createList(assessment.evidenceIds)
        );
      }

      details.appendChild(rationale);
      cell.appendChild(details);
      row.appendChild(cell);
    });

    body.appendChild(row);
  });
}

function formatAssessment(value) { const labels = { "strong-fit": "Strong fit", "good-fit": "Good fit", "partial-fit": "Partial fit", "poor-fit": "Poor fit", "not-fit": "Not a fit", "not-assessed": "Not assessed", "meets": "Meets", "partially-meets": "Partially meets", "does-not-meet": "Does not meet", "not-applicable": "Not applicable" };

return labels[value] || text(value, "Not assessed")
  .replace(/-/g, " ")
  .replace(/\b\w/g, (letter) => letter.toUpperCase());


}

function renderOptionCards(options, criteria) { const container = $("adr-options-content"); if (!container) return;

clear(container);

asArray(options).forEach((option, index) => {
  const card = makeElement("article", "adr-option-card");

  card.dataset.optionId = option.id || "";

  if (option.selected) {
    card.classList.add("is-selected");
  }

  const header = makeElement("div", "adr-option-header");

  appendText(
    header,
    "span",
    "adr-option-number",
    String(index + 1).padStart(2, "0")
  );

  const titleGroup = document.createElement("div");

  appendText(titleGroup, "h3", "", option.name);

  if (option.selected) {
    appendText(
      titleGroup,
      "span",
      "adr-option-tag",
      "Selected option"
    );
  }

  header.appendChild(titleGroup);
  card.appendChild(header);

  appendText(card, "p", "adr-option-summary", option.summary);
  appendText(
    card,
    "p",
    "adr-option-approach",
    option.architectureApproach
  );

  [
    ["Advantages", option.advantages],
    ["Disadvantages", option.disadvantages],
    ["Assumptions", option.assumptions],
    ["Constraints", option.constraints],
    ["Risks", option.risks]
  ].forEach(([label, values]) => {
    if (!asArray(values).length) return;

    appendText(card, "h4", "", label);
    card.appendChild(createList(values));
  });

  if (option.rejectionRationale) {
    appendText(
      card,
      "p",
      "adr-rejection-rationale",
      `Rejection rationale: ${option.rejectionRationale}`
    );
  }

  const evaluation = makeElement("div", "adr-option-evaluation");
  appendText(evaluation, "h4", "", "Assessment by criterion");

  asArray(criteria).forEach((criterion) => {
    const assessment = asArray(option.evaluation).find(
      (entry) => entry.criterionId === criterion.id
    );

    if (!assessment) return;

    const row = makeElement("div", "adr-option-evaluation-row");

    appendText(row, "strong", "", criterion.name);
    appendText(
      row,
      "span",
      "adr-assessment",
      formatAssessment(assessment.assessment)
    );
    appendText(row, "p", "", assessment.rationale);

    evaluation.appendChild(row);
  });

  card.appendChild(evaluation);
  container.appendChild(card);
});


}

function renderTradeoffs(items) { const container = $("adr-tradeoffs-content"); if (!container) return;

clear(container);

asArray(items).forEach((item) => {
  const card = makeElement("article", "adr-tradeoff-card");

  appendText(card, "h3", "", item.dimension);

  [
    ["Benefit", item.benefit],
    ["Cost", item.cost],
    ["Accepted limitation", item.acceptedLimitation],
    ["Rationale", item.rationale]
  ].forEach(([label, value]) => {
    if (!hasValue(value)) return;

    const detail = makeElement("div", "adr-tradeoff-detail");
    appendText(detail, "strong", "", label);
    appendText(detail, "p", "", value);
    card.appendChild(detail);
  });

  if (asArray(item.affectedStakeholders).length) {
    appendText(card, "h4", "", "Affected stakeholders");
    card.appendChild(createList(item.affectedStakeholders));
  }

  container.appendChild(card);
});


}

function renderConsequences(consequences) { 
  const container = $("adr-consequences-content"); if (!container) return;

clear(container);

const domains = [
  "positive",
  "negative",
  "business",
  "architecture",
  "integration",
  "data",
  "security",
  "financial",
  "operational",
  "organizational",
  "implementation"
];

domains.forEach((domain) => {
  const items = asArray(consequences?.[domain]);
  if (!items.length) return;

  const group = makeElement("section", "adr-consequence-group");
  group.dataset.domain = domain;

  appendText(
    group,
    "h3",
    "adr-consequence-domain",
    domain.replace(/-/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase())
  );

  items.forEach((item) => {
    const card = makeElement("article", "adr-consequence-card");

const isObject =
  item !== null && typeof item === "object";

const title = isObject
  ? item.title || item.name || "Consequence"
  : String(item);

appendText(card, "h4", "", title);

if (isObject && item.description &&
    item.description !== title) {
  appendText(card, "p", "", item.description);
}

	if (isObject && hasValue(item.impact)) {
	  appendText(
		card,
		"span",
		"adr-impact",
		`Impact: ${item.impact}`
	  );
	}

    group.appendChild(card);
  });

  container.appendChild(group);
});


}

function renderEvidence(adr) { const container = $("adr-evidence-content"); if (!container) return;

clear(container);

const evidence = asArray(adr.evidence);
const references = asArray(adr.references);

evidence.forEach((item) => {
  const card = makeElement("article", "adr-evidence-card");

  appendText(card, "h3", "", item.title);
  appendText(card, "p", "", item.description);

  const metadata = [
    ["Evidence ID", item.id],
    ["Type", item.type],
    ["Source", item.sourceName],
    ["Accessed", formatDate(item.accessedDate)],
    ["Confidence", formatConfidence(item.confidence)],
    ["Limitations", item.limitations]
  ];

  metadata.forEach(([label, value]) => {
    if (!hasValue(value)) return;

    const line = makeElement("p", "adr-evidence-meta");
    appendText(line, "strong", "", `${label}: `);
    line.appendChild(document.createTextNode(String(value)));
    card.appendChild(line);
  });

  if (asArray(item.supportsCriteria).length) {
    appendText(card, "h4", "", "Supports criteria");
    card.appendChild(createList(item.supportsCriteria));
  }

  appendSafeLink(card, item.url, "Open evidence source");

  container.appendChild(card);
});

const referenceContainer = $("adr-references-content");

if (referenceContainer) {
  clear(referenceContainer);

  references.forEach((reference) => {
    const item = makeElement("li", "");

    if (typeof reference === "string") {
      item.textContent = reference;
    } else {
      appendText(
        item,
        "strong",
        "",
        reference.title || reference.label || "Reference"
      );

      appendText(item, "p", "", reference.description);

      appendSafeLink(
        item,
        reference.url,
        reference.url || "Open reference"
      );
    }

    referenceContainer.appendChild(item);
  });
}


}

function appendSafeLink(parent, url, label) { if (!parent || !url) return;

try {
  const parsed = new URL(url, location.href);

  if (!["http:", "https:"].includes(parsed.protocol)) {
    return;
  }

  const link = makeElement("a", "", label);
  link.href = parsed.href;

  if (parsed.origin !== location.origin) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }

  parent.appendChild(link);
} catch {
  // Ignore malformed URLs.
}


}


function renderRisks(risks) {
  const container = $("adr-risks-content");
  if (!container) return;

  clear(container);

  const items = asArray(risks).filter(
    (risk) =>
      typeof risk === "string" ||
      (risk && typeof risk === "object")
  );

  if (!items.length) {
    appendText(container, "p", "adr-empty", "No risks recorded.");
    return;
  }

  items.forEach((risk, index) => {
    const card = makeElement("article", "adr-risk-card");

    if (typeof risk === "string") {
      appendText(card, "h3", "", risk);
      container.appendChild(card);
      return;
    }

    const title =
      risk.title || risk.name || risk.id || `Risk ${index + 1}`;

    card.dataset.riskId = risk.id || "";

    const header = makeElement("div", "adr-risk-header");
    const main = makeElement("div", "adr-risk-main");

    appendText(main, "h3", "", title);

    if (hasValue(risk.description)) {
      appendText(main, "p", "adr-risk-description", risk.description);
    }

    header.appendChild(main);

    if (hasValue(risk.severity)) {
      const severity = makeElement(
        "span",
        "adr-risk-level",
        risk.severity
      );

      severity.dataset.severity = String(risk.severity)
        .trim()
        .toLowerCase();

      header.appendChild(severity);
    }

    card.appendChild(header);

    const metadata = makeElement("div", "adr-risk-metadata");

    [
      ["Likelihood", risk.likelihood],
      ["Impact", risk.impact],
      ["Owner", risk.owner],
      ["Status", risk.status]
    ].forEach(([label, value]) => {
      if (!hasValue(value)) return;

      const item = makeElement("div", "adr-risk-meta-item");
      appendText(item, "span", "adr-risk-meta-label", label);
      appendText(item, "span", "adr-risk-meta-value", String(value));
      metadata.appendChild(item);
    });

    if (metadata.childElementCount) {
      card.appendChild(metadata);
    }

    if (hasValue(risk.mitigation)) {
      const mitigation = makeElement("div", "adr-risk-mitigation");

      appendText(mitigation, "h4", "", "Mitigation");
      appendText(mitigation, "p", "", risk.mitigation);

      card.appendChild(mitigation);
    }

    container.appendChild(card);
  });
}


function renderGovernance(adr) {
  const governance = adr.governance || {};
  const decision = adr.decision || {};
  const evolution = adr.evolution || {};

  setText(
    "adr-governance-owner",
    decision.decisionOwner || adr.decisionOwner
  );

  setText(
    "adr-approval-reference",
    decision.approvalReference,
    "Not recorded"
  );

  setText(
    "adr-approval-date",
    formatDate(governance.approvalDate)
  );

  setText(
    "adr-next-review",
    formatDate(evolution.nextReviewDate)
  );

  renderList(
    "adr-review-triggers",
    governance.reviewTriggers
  );


  // Governance participants
  renderList(
    "adr-governance-contributors",
    governance.contributors
  );

  renderList(
    "adr-governance-reviewers",
    governance.reviewers
  );

  renderList(
    "adr-governance-approvers",
    governance.approvers
  );

  // Evolution details
  setText(
    "adr-evolution-reversibility",
    evolution.reversibility,
    "Not recorded"
  );

  setText(
    "adr-evolution-switching-costs",
    evolution.switchingCosts,
    "Not recorded"
  );

  renderList(
    "adr-reconsideration-triggers",
    evolution.reconsiderationTriggers
  );

  // ADR relationships
  renderList(
    "adr-supersedes",
    evolution.supersedes
  );

  renderList(
    "adr-superseded-by",
    evolution.supersededBy
  );


  renderList(
    "adr-related-decisions",
    evolution.relatedADRs
  );

  const history = $("adr-history-content");
  if (!history) return;

  clear(history);

  asArray(adr.history).forEach((entry) => {
    const item = makeElement("li", "adr-history-entry");

    appendText(item, "span", "adr-history-version", entry.version);
    appendText(item, "h3", "", entry.description);
    appendText(item, "p", "", formatDate(entry.date));

const status = makeElement(
  "span",
  "adr-history-status"
);

status.textContent = entry.status || "";

if (entry.status) {
  status.dataset.status = String(entry.status)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-");
}

item.appendChild(status);    

    history.appendChild(item);
  });
}

function renderTags(tags) {
  const container = $("adr-tags");
  if (!container) return;

  clear(container);

  asArray(tags).forEach((tag) => {
    if (!hasValue(tag)) return;

    appendText(container, "span", "adr-tag", tag);
  });
}

function renderHero(article, adr) { const summary = adr.summary || {}; const decision = adr.decision || {};

setText("adr-record-id", adr.recordId, "ADR");
setText("adr-title", article.title, "Untitled ADR");
setText("adr-subtitle", article.subtitle, "");
setText("adr-category", article.category, "");
setText("adr-reading-time", article.readingTime, "");
setText("adr-date", formatDate(article.date), "");
setText("adr-owner", decision.decisionOwner || adr.decisionOwner);
setText("adr-scope", summary.scope);
setText("adr-review-date", formatDate(adr.reviewDate));
setText("adr-toc-record-id", adr.recordId);

setText(
  "adr-summary-statement",
  summary.statement,
  "No decision summary provided."
);

setText("adr-summary-outcome", summary.outcome, "");

setText(
  "adr-summary-confidence",
  formatConfidence(summary.confidence)
);

setText(
  "adr-principal-caveat",
  summary.principalCaveat,
  ""
);
setStatus("adr-status", adr.status);
setStatus("adr-final-status", adr.status);

setText("adr-decision-date", formatDate(adr.decisionDate));
setText("adr-effective-date", formatDate(adr.effectiveDate));
setText("adr-modified-date", formatDate(article.dateModified));

setText("adr-schema-version", adr.schemaVersion);
setText("adr-decision-type", adr.decisionType);

setText(
  "adr-author",
  article.author,
  "Author not recorded"
);

const description = $("adr-meta-description");
if (description) {
  description.content =
    article.description || article.excerpt || article.title || "";
}

document.title = `${article.title} | Architecture Decision Record`;

}

function render(article) { const adr = article.adr;

if (!adr || adr.schemaVersion !== "1.0") {
  throw new Error(
    "The article does not contain a supported ADR schemaVersion 1.0 record."
  );
}

renderHero(article, adr);
renderTags(article.tags);
renderSectionLists(adr);
renderCriteria(adr.criteria);
renderComparisonMatrix(adr.options, adr.criteria);
renderOptionCards(adr.options, adr.criteria);
renderTradeoffs(adr.tradeOffs);
renderConsequences(adr.consequences);
renderEvidence(adr);
renderRisks(adr.risks);
renderGovernance(adr);

setText(
  "adr-status-description",
  getStatusDescription(adr.status),
  ""
);

applyAdrProfile(article);
synchroniseAdrToc();

document.body.classList.add("adr-ready");


}

function getStatusDescription(status) { const descriptions = { proposed: "Proposed for review; formal approval is pending.", accepted: "Accepted as the current architectural decision.", approved: "Approved through the applicable governance process.", rejected: "The proposed decision was rejected.", deprecated: "This decision is deprecated and should not guide new work without review.", superseded: "A later decision has superseded this record." };

return descriptions[String(status || "").toLowerCase()] ||
  "Consult the decision owner for the current lifecycle status.";


}

function getArticles() { if (Array.isArray(window.articles)) { return window.articles; }

// Supports a classic script that declares:
// const articles = [...]
try {
  if (typeof articles !== "undefined" && Array.isArray(articles)) {
    return articles;
  }
} catch {
  // The data may not be exposed globally.
}

return null;


}

function findArticle(articles) { const params = new URLSearchParams(location.search);

const requested =
  params.get("adr") ||
  params.get("slug") ||
  params.get("id") ||
  params.get("record");

const records = articles.filter((article) =>
  article &&
  article.form === "adr" &&
  article.adr &&
  article.adr.schemaVersion === "1.0"
);

if (requested) {
  const match = records.find((article) =>
    [article.id, article.slug, article.adr.recordId]
      .some((value) =>
        String(value || "").toLowerCase() === requested.toLowerCase()
      )
  );

  if (match) return match;
}

const currentPath = location.pathname;

const pathMatch = records.find((article) => {
  if (!article.page) return false;

  try {
    return new URL(article.page, location.href).pathname === currentPath;
  } catch {
    return false;
  }
});

return pathMatch || (!requested ? records[0] : null);


}

function showError(title, message) { setText("adr-title", title); setText("adr-subtitle", message);

const main = $("adr-main");

if (main && !$("adr-error-message")) {
  const error = makeElement("div", "adr-error", message);
  error.id = "adr-error-message";
  error.setAttribute("role", "alert");

  const target = main.querySelector(".adr-container") || main;
  target.prepend(error);
}

console.error(`[ADR] ${title}: ${message}`);


}

/* =======================================================
   SCROLL PROGRESS
   ======================================================= */

function initialiseScrollProgress() {
  const progress = document.getElementById(
    "adr-scroll-progress"
  );

  const bar = document.getElementById(
    "adr-scroll-progress-bar"
  );

  if (!progress || !bar) return;

  let ticking = false;

  function updateProgress() {
    const scrollTop =
      window.scrollY ||
      document.documentElement.scrollTop;

    const scrollHeight =
      document.documentElement.scrollHeight -
      window.innerHeight;

    const percentage =
      scrollHeight > 0
        ? Math.min(
            100,
            Math.max(0, (scrollTop / scrollHeight) * 100)
          )
        : 0;

    bar.style.transform = `scaleX(${percentage / 100})`;

    progress.setAttribute(
      "aria-valuenow",
      String(Math.round(percentage))
    );

    ticking = false;
  }

  function onScroll() {
    if (ticking) return;

    ticking = true;
    window.requestAnimationFrame(updateProgress);
  }

  window.addEventListener("scroll", onScroll, {
    passive: true
  });

  window.addEventListener("resize", onScroll, {
    passive: true
  });

  // Calculate the initial state.
  updateProgress();
}

/* =======================================================
   NAVBAR SCROLL STATE
   ======================================================= */

function initialiseNavbar() {
  const navbar = document.querySelector(".adr-nav");

  if (!navbar) return;

  const updateNavbar = () => {
    navbar.classList.toggle("is-scrolled", window.scrollY > 40);
  };

  window.addEventListener("scroll", updateNavbar, {
    passive: true
  });

  updateNavbar();
}

/* =======================================================
   RESPONSIVE TABLE OF CONTENTS
   ======================================================= */

function initialiseResponsiveToc() {
  const toc = document.querySelector(
    ".adr-page .adr-toc-details"
  );

  if (!toc) return;

  const desktop = window.matchMedia("(min-width: 769px)");

  function updateToc() {
    if (desktop.matches) {
      // Desktop: always expanded
      toc.open = true;
    } else {
      // Mobile: collapsed by default when entering mobile mode
      toc.open = false;
    }
  }

  updateToc();

  desktop.addEventListener("change", updateToc);
}

/* =========================================================
   TOC SCROLL SPY
   ========================================================= */

function initialiseTocScrollSpy() {
  const toc = document.querySelector(
    ".adr-page .adr-toc nav"
  );

  if (!toc) return;

  const links = Array.from(
    toc.querySelectorAll('a[href^="#"]')
  );

  const sections = links
    .map((link) => {
      const id = decodeURIComponent(
        link.getAttribute("href").slice(1)
      );

      const section = document.getElementById(id);

      return section ? { link, section } : null;
    })
    .filter(Boolean);

  if (!sections.length) return;

  let ticking = false;
  let activeLink = null;

function updateActiveSection() {
  const activationPoint = window.innerHeight * 0.35;

  // Ignore links and sections that are hidden.
  const visibleSections = sections.filter(
    ({ link, section }) =>
      !link.hidden && !section.hidden
  );

  if (!visibleSections.length) {
    ticking = false;
    return;
  }

  // Choose the active section from visible sections only.
  let current = visibleSections[0];

  for (const item of visibleSections) {
    if (
      item.section.getBoundingClientRect().top <=
      activationPoint
    ) {
      current = item;
    } else {
      break;
    }
  }

  if (activeLink !== current.link) {
    links.forEach((link) => {
      link.classList.remove("is-active");
      link.removeAttribute("aria-current");
    });

    current.link.classList.add("is-active");
    current.link.setAttribute("aria-current", "location");

    activeLink = current.link;
  }

  ticking = false;
}

  function requestUpdate() {
    if (ticking) return;

    ticking = true;
    window.requestAnimationFrame(updateActiveSection);
  }

  window.addEventListener("scroll", requestUpdate, {
    passive: true
  });

  window.addEventListener("resize", requestUpdate, {
    passive: true
  });

  // Update immediately on page load.
  updateActiveSection();
}


/* =========================================================
   TOC SYNCHRONIZATION
   ========================================================= */

function synchroniseAdrToc() {
  const toc = document.querySelector(
    ".adr-page .adr-toc nav"
  );

  if (!toc) return;

  const links = Array.from(
    toc.querySelectorAll('a[href^="#"]')
  );

  links.forEach((link) => {
    const href = link.getAttribute("href");
    const id = decodeURIComponent(href.slice(1));
    const section = document.getElementById(id);

    if (!section) {
      link.hidden = true;
      return;
    }

    // Hide the link when its target section is hidden.
    link.hidden = section.hidden;
  });
}


/* =======================================================
   FLOATING BACK TO TOP
   ======================================================= */

function initialiseBackToTop() {
  const button = document.getElementById("adr-floating-top");

  if (!button) return;

  let ticking = false;

  function updateButton() {
    const shouldShow = window.scrollY > 300;

    button.hidden = false;
    button.classList.toggle("is-visible", shouldShow);
    button.setAttribute("aria-hidden", String(!shouldShow));

    button.tabIndex = shouldShow ? 0 : -1;

    ticking = false;
  }

  function onScroll() {
    if (ticking) return;

    ticking = true;
    window.requestAnimationFrame(updateButton);
  }

  button.addEventListener("click", () => {
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches
        ? "auto"
        : "smooth"
    });
  });

  window.addEventListener("scroll", onScroll, {
    passive: true
  });

  updateButton();
}

/* =======================================================
   ANALYTICS TOOLTIP
   ======================================================= */

function initialiseAnalyticsTooltip() {
  const container = document.querySelector(".adr-analytics");
  const button = container?.querySelector(
    ".adr-analytics__trigger"
  );

  if (!container || !button) return;

  function setOpen(open) {
    container.classList.toggle("is-open", open);
    button.setAttribute("aria-expanded", String(open));
  }

  button.addEventListener("click", () => {
    setOpen(!container.classList.contains("is-open"));
  });

  document.addEventListener("click", (event) => {
    if (!container.contains(event.target)) {
      setOpen(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      setOpen(false);
      button.blur();
    }
  });
}

function init() {
  initialiseScrollProgress();
  initialiseNavbar();
  initialiseResponsiveToc();
  initialiseTocScrollSpy();
  initialiseBackToTop();
  initialiseAnalyticsTooltip();
  
const articles = getArticles();

if (!articles) {
  showError(
    "Article data unavailable",
    "Check that articles.js loads before adr.js and exposes the articles array."
  );
  return;
}

const article = findArticle(articles);

if (!article) {
  showError(
    "Decision record not found",
    "Check the adr URL parameter and confirm that the article uses the new ADR schema."
  );
  return;
}

try {
  render(article);
} catch (error) {
  showError(
    "Unable to render decision record",
    error.message || "An unexpected rendering error occurred."
  );
}


}

if (document.readyState === "loading") { 
  document.addEventListener("DOMContentLoaded", init, { once: true }); } else { init(); } })();

