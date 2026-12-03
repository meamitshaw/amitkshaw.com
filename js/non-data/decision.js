(function () {
  "use strict";

  /* =========================================================
     DECISION PAGE RENDERER
     Schema: Architecture Decision 1.0
     Compatibility: New schema only; no legacy fallbacks
     ========================================================= */

/* =======================================================
   PROFILE CONFIGURATIONS, APPLICATION & VALIDATION
   ======================================================= */

// 1. Profile configuration
   

const DECISION_PROFILES = {
  lightweight: {
    level: 0,
    required: [
      "summary",
      "context",
      "problem",
      "criteria",
      "options",
      "recommendation",
      "takeaway"
    ],
    optional: [
      "tradeOffs",
      "consequences",
      "scenarios",
      "mistakes",
      "evidence"
    ],
    governance: "minimal"
  },

  standard: {
    level: 1,
    required: [
      "summary",
      "context",
      "problem",
      "criteria",
      "options",
      "recommendation",
      "tradeOffs",
      "consequences",
      "scenarios",
      "mistakes",
      "takeaway",
      "evidence"
    ],
    optional: [],
    governance: "appropriate"
  },

  extended: {
    level: 2,
    required: [
      "summary",
      "context",
      "problem",
      "criteria",
      "options",
      "recommendation",
      "tradeOffs",
      "consequences",
      "scenarios",
      "mistakes",
      "takeaway",
      "evidence"
    ],
    optional: [],
    governance: "detailed"
  }
};



// 2. Profile selection helper

  function getDecisionProfile(decision) {
    const requested = decision.profile || "standard";

    return Object.hasOwn(DECISION_PROFILES, requested)
      ? requested
      : "standard";
  }


// 3. Profile module helper

function getDecisionModuleData(article) {
  return {
    summary: article.summary,
    context: article.context,
    problem: article.question,
    criteria: article.drivers,
    options: article.alternatives,
    tradeOffs: article.tradeOffs,
    recommendation: article.recommendation,
    consequences: article.consequences,
    scenarios: article.scenarios,
    mistakes: article.commonMistakes,
    takeaway: article.takeaway,
    evidence: [
      ...asArray(article.references),
      ...asArray(article.furtherReading)
    ]
  };
}


// 3. Profile Application Helper

function applyDecisionProfile(article) {
  const profileName = getDecisionProfile(article.decision || {});
  const profile = DECISION_PROFILES[profileName];

  const moduleData = getDecisionModuleData(article);

  const required = new Set(profile.required || []);
  const optional = new Set(profile.optional || []);
  const included = new Set([...required, ...optional]);

  // Apply module visibility.
  document.querySelectorAll("[data-decision-module]")
    .forEach((node) => {
      const name = node.dataset.decisionModule;

      // Modules not included in this profile are hidden.
      if (!included.has(name)) {
        node.hidden = true;
        return;
      }

      // Required modules remain visible, even if incomplete.
      if (required.has(name)) {
        node.hidden = false;
        return;
      }

      // Optional modules are visible only when populated.
      node.hidden = !hasDecisionData(moduleData[name]);
    });

  // Apply governance visibility.
  const governanceLevels = {
    minimal: 0,
    appropriate: 1,
    detailed: 2
  };

  document.querySelectorAll("[data-decision-governance-level]")
    .forEach((node) => {
      const requiredLevel =
        governanceLevels[node.dataset.decisionGovernanceLevel];

      // An unknown governance label should not accidentally
      // hide content through an implicit fallback.
      if (requiredLevel === undefined) {
        console.warn(
          "[DECISION] Unknown governance level:",
          node.dataset.decisionGovernanceLevel
        );
        return;
      }

      node.hidden = profile.level < requiredLevel;
    });

  document.documentElement.dataset.decisionProfile = profileName;
}


// 4. Profile Validation 

function validateDecisionProfile(article) {
  article = article || {};

  const profileName = getDecisionProfile(article.decision || {});
  const profile = DECISION_PROFILES[profileName];

  const moduleData = getDecisionModuleData(article);

  // Check that every required profile module has content.
  const missing = (profile.required || []).filter(
    (name) => !hasDecisionData(moduleData[name])
  );

  const errors = [];

  // Validate the fields consumed by the problem renderer.
  const question = article.question;

  if (hasDecisionData(question)) {
    if (!isRecord(question)) {
      errors.push(
        'Article field "question" must be an object.'
      );
    } else if (
      !hasDecisionData(question.statement) &&
      !hasDecisionData(question.whyItMatters) &&
      !hasDecisionData(question.decisionScope)
    ) {
      errors.push(
        'Article field "question" must contain at least one of: statement, whyItMatters, decisionScope.'
      );
    }
  }

  // Validate the structure of the context array.
  const contextValidation = validateContext(article.context);

  errors.push(...contextValidation.errors);

  // Warn about unexpected collection types.

	const collectionFields = [
	  "alternatives",
	  "tradeOffs",
	  "consequences",
	  "scenarios",
	  "commonMistakes",
	  "references",
	  "furtherReading"
	];

	collectionFields.forEach((field) => {
	  const value = article[field];

	  // Allow omitted or null optional collections.
	  if (value === undefined || value === null) {
		return;
	  }

	  if (!Array.isArray(value)) {
		errors.push(
		  `Article field "${field}" must be an array.`
		);
	  }
	});

	// Drivers use a grouped object, not an array.
	if (
	  article.drivers !== undefined &&
	  article.drivers !== null
	) {
	  if (
		typeof article.drivers !== "object" ||
		Array.isArray(article.drivers)
	  ) {
		errors.push(
		  'Article field "drivers" must be an object containing business, architecture, constraints, and assumptions.'
		);
	  } else {
		const driverGroups = [
		  "business",
		  "architecture",
		  "constraints",
		  "assumptions"
		];

		driverGroups.forEach((group) => {
		  const value = article.drivers[group];

		  if (value !== undefined && value !== null && !Array.isArray(value)) {
			errors.push(
			  `Article field "drivers.${group}" must be an array.`
			);
		  }
		});
	  }
	}

  return {
    profile: profileName,
    valid: missing.length === 0 && errors.length === 0,
    missing,
    errors
  };
}


// 5. Profile Data Validation

function hasDecisionData(value) {
  if (value === null || value === undefined) {
    return false;
  }

  if (typeof value === "string") {
    return value.trim().length > 0;
  }

  if (typeof value === "number") {
    return Number.isFinite(value);
  }

  if (typeof value === "boolean") {
    return true;
  }

  if (Array.isArray(value)) {
    return value.some(hasDecisionData);
  }

  if (typeof value === "object") {
    return Object.values(value).some(hasDecisionData);
  }

  return false;
}


function validateContext(context) {
  const requiredIds = [
    "business-context",
    "existing-architecture",
    "architectural-requirements",
    "target-architecture"
  ];

  const errors = [];
  const missing = [];

  if (!Array.isArray(context)) {
    return {
      valid: false,
      missing: [...requiredIds],
      errors: ["Context must be an array of objects."]
    };
  }

  const seenIds = new Set();
  const presentIds = new Set();

  context.forEach((item, index) => {
    const entryLabel = `Context entry ${index + 1}`;

    if (
      !item ||
      typeof item !== "object" ||
      Array.isArray(item)
    ) {
      errors.push(`${entryLabel} must be an object.`);
      return;
    }

    const id =
      typeof item.id === "string" ? item.id.trim() : "";

    const title =
      typeof item.title === "string" ? item.title.trim() : "";

    const description =
      typeof item.description === "string"
        ? item.description.trim()
        : "";

    if (!id) {
      errors.push(`${entryLabel} is missing a valid ID.`);
    } else {
      if (seenIds.has(id)) {
        errors.push(`Duplicate context ID: "${id}".`);
      }

      seenIds.add(id);
      presentIds.add(id);
    }

    if (!title) {
      errors.push(`${entryLabel} is missing a title.`);
    }

    if (!description) {
      errors.push(`${entryLabel} is missing a description.`);
    }
  });

  requiredIds.forEach((id) => {
    if (!presentIds.has(id)) {
      missing.push(id);
      errors.push(`Missing required context entry: "${id}".`);
    }
  });

  return {
    valid: errors.length === 0,
    missing,
    errors
  };
}



/* =======================================================
   UTILITY HELPERS
   ======================================================= */
   
const $ = (id) => document.getElementById(id);

const asArray = (value) =>
  Array.isArray(value) ? value : [];

// ADD THIS HELPER HERE
const isRecord = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value);

const hasValue = (value) =>
  value !== null &&
  value !== undefined &&
  value !== "";

const text = (value, fallback = "—") => 
  hasValue(value) ? String(value) : fallback;


/* STRUCTURED DATA HELPERS */

function addStructuredData(id, schema) {
  let script = document.getElementById(id);

  if (!script) {
    script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = id;
    document.head.appendChild(script);
  }

  script.textContent = JSON.stringify(schema);
}


function makeElement(tag, className, value) { 
  const node = document.createElement(tag);

  if (className) {
    node.className = className;
  }

  if (hasValue(value)) {
    node.textContent = String(value);
  }

  return node;
}


function appendText(parent, tag, className, value) {
  if (!parent || !hasValue(value)) return null;

  const node = makeElement(tag, className, value);
  parent.appendChild(node);

  return node;


}


function appendLabeledFields(parent, fields, className) {
  if (!parent) return;

  fields.forEach(([label, value]) => {
    if (!hasValue(value)) return;

    const detail = makeElement("div", className);

    appendText(detail, "strong", "", label);
    appendText(detail, "p", "", value);

    parent.appendChild(detail);
  });
}


function clear(node) {
  if (node) node.replaceChildren();
}


function setText(id, value, fallback = "—") {
  const node = $(id); 
  if (node) node.textContent = text(value, fallback);
}


function formatDate(value, fallback = "Not recorded") {
  if (!value) return fallback;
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


function setStatus(id, value) {
  const node = $(id);
  if (!node) return;

  const status = text(value, "Draft").trim();

  node.textContent = status;
  node.dataset.status = status
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-");
}


function createList(items, options = {}) {
  const list = document.createElement(
    options.ordered ? "ol" : "ul"
  );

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
        item.dimension ||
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

      if (hasValue(item.impact)) {
        appendText(
          li,
          "span",
          "decision-impact",
          ` Impact: ${item.impact}`
        );
      }

      if (hasValue(item.priority)) {
        appendText(
          li,
          "span",
          "decision-priority",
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


// CONTEXT RENDERING

function renderContext(context) {
  const container = $("decision-context-content");
  if (!container) return;

  clear(container);

  if (!Array.isArray(context)) {
    console.warn("[DECISION] Context must be an array.");
    return;
  }

  context.forEach((item) => {
    if (
      !item ||
      typeof item !== "object" ||
      Array.isArray(item)
    ) {
      console.warn("[DECISION] Invalid context entry:", item);
      return;
    }

    if (!hasValue(item.title) && !hasValue(item.description)) {
      return;
    }

    const section = makeElement("section", "decision-context-item");

    appendText(
      section,
      "h3",
      "",
      item.title || "Context"
    );

    appendText(
      section,
      "p",
      "",
      item.description
    );

    container.appendChild(section);
  });
}


// PROBLEM RENDERING

function renderQuestion(question) {
  renderProse("decision-problem-content", [
    {
      title: "Architectural question",
      description: question?.statement
    },
    {
      title: "Why it matters",
      description: question?.whyItMatters
    },
    {
      title: "Decision scope",
      description: question?.decisionScope
    }
  ]);
}


// CRITERIA RENDERING

function renderCriteria(drivers) {
  const container = $("decision-criteria-content");
  if (!container) return;

  clear(container);

  const groups = [
    {
      title: "Business drivers",
      description: "Outcomes the business must achieve.",
      items: drivers?.business
    },
    {
      title: "Architectural drivers",
      description: "Principles shaping the solution design.",
      items: drivers?.architecture
    },
    {
      title: "Constraints",
      description: "Conditions that limit the available choices.",
      items: drivers?.constraints
    },
    {
      title: "Assumptions",
      description: "Conditions that must be validated.",
      items: drivers?.assumptions
    }
  ];

  groups.forEach((group) => {
    const items = asArray(group.items);
    if (!items.length) return;

    const card = makeElement("article", "decision-criterion");

    appendText(card, "h3", "", group.title);
    appendText(card, "p", "", group.description);
    card.appendChild(createList(items));

    container.appendChild(card);
  });
}


// OPTIONS RENDERING

function renderOptionCards(alternatives) {
  const container = $("decision-options-content");
  if (!container) return;

  clear(container);

  asArray(alternatives).forEach((option, index) => {
	if (!isRecord(option)) return;
    const card = makeElement("article", "decision-option-card");

    card.dataset.optionId = option.id || "";

    const header = makeElement("div", "decision-option-header");

    appendText(
      header,
      "span",
      "decision-option-number",
      String(index + 1).padStart(2, "0")
    );

    appendText(header, "h3", "", option.name || "Alternative");

    card.appendChild(header);

    appendText(card, "p", "decision-option-summary", option.summary);
    appendText(
      card,
      "p",
      "decision-option-approach",
      option.architectureApproach
    );

    const groups = [
      ["Advantages", option.advantages],
      ["Limitations", option.limitations],
      ["Suitable when", option.suitableWhen]
    ];

    groups.forEach(([heading, values]) => {
      const items = asArray(values);
      if (!items.length) return;

      appendText(card, "h4", "", heading);
      card.appendChild(createList(items));
    });

    container.appendChild(card);
  });
}


// TRADE-OFFS RENDERING

function renderTradeoffs(items) {
  const container = $("decision-tradeoffs-content");
  if (!container) return;

  clear(container);

  asArray(items).forEach((item) => {
	if (!isRecord(item)) return;  
    const card = makeElement("article", "decision-tradeoff-card");

    appendText(card, "h3", "", item.dimension || "Trade-off");

	appendLabeledFields(card, [
	  ["Benefit", item.benefit],
	  ["Cost", item.cost],
	  ["Architectural rationale", item.rationale],
	  ["Decision boundary", item.decisionBoundary]
	], "decision-tradeoff-detail");

    container.appendChild(card);
  });
}


// RECOMMENDATION RENDERING

function renderRecommendation(recommendation) {
  recommendation = recommendation || {};

  // Recommendation statement and rationale
  renderProse("decision-recommendation-content", [
    {
      title: "Architectural position",
      description: recommendation.position
    },
    {
      title: "Rationale",
      description: recommendation.rationale
    }
  ]);

  // Conditions for choosing each approach
  const container = $("decision-recommendation-conditions");
  if (container) {
    clear(container);

    asArray(recommendation.chooseWhen).forEach((approach) => {
      if (!approach || typeof approach !== "object") return;

      const li = document.createElement("li");

      // Use the label supplied by the data.
      // Fall back to the identifier if no label is provided.
      const title =
        approach.approachName ||
        approach.title ||
        approach.label ||
        approach.approachId ||
        "Approach not specified";

      appendText(li, "strong", "", title);

      if (approach.rationale) {
        appendText(li, "p", "", approach.rationale);
      }

      const conditions = asArray(approach.conditions);

      if (conditions.length) {
        li.appendChild(createList(conditions));
      }

      container.appendChild(li);
    });
  }

  // Conditions that could change the recommendation
  renderList(
    "decision-recommendation-exceptions",
    recommendation.conditionsThatChangeRecommendation
  );

  // Required validations
  renderList(
    "decision-recommendation-validations",
    recommendation.validationRequirements
  );
}


// CONSEQUENCES RENDERING

function renderConsequences(consequences) {
  const container = $("decision-consequences-content");
  if (!container) return;

  clear(container);

  asArray(consequences).forEach((item) => {
	if (!isRecord(item)) return;  
    const card = makeElement("article", "decision-consequence-card");

    card.dataset.area = item.area || "";
    card.dataset.impact = String(item.impact || "").toLowerCase();

    const area = (item.area || "general")
      .replace(/-/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());

    appendText(card, "h3", "", area);
    appendText(card, "p", "", item.description);

    if (hasValue(item.impact)) {
      appendText(
        card,
        "span",
        "decision-impact",
        `Impact: ${item.impact}`
      );
    }

    if (hasValue(item.response)) {
      appendText(card, "h4", "", "Architectural response");
      appendText(card, "p", "", item.response);
    }

    container.appendChild(card);
  });
}


// SCENARIOS RENDERING

function renderScenarios(scenarios) {
  const container = $("decision-scenarios-summary");
  if (!container) return;

  clear(container);

  asArray(scenarios).forEach((scenario) => {
    if (!scenario || typeof scenario !== "object") return;

    const card = makeElement("article", "decision-scenario-card");

    card.dataset.scenarioId = scenario.id || "";

    appendText(card, "h3", "", scenario.title);
    appendText(card, "p", "", scenario.context);

    // Use the display name provided by the article data.
    const approach =
      scenario.preferredApproachName ||
      scenario.preferredApproachLabel ||
      scenario.preferredApproachId;

    if (approach) {
      appendText(
        card,
        "p",
        "decision-scenario-approach",
        `Indicative approach: ${approach}`
      );
    } else {
      appendText(
        card,
        "p",
        "decision-scenario-approach",
        scenario.decisionStatus || "Requires further evaluation"
      );
    }

    if (scenario.reasoning) {
      appendText(card, "h4", "", "Reasoning");
      appendText(card, "p", "", scenario.reasoning);
    }

    const caveats = asArray(scenario.caveats);

    if (caveats.length) {
      appendText(card, "h4", "", "Caveats");
      card.appendChild(createList(caveats));
    }

    container.appendChild(card);
  });
}


// MISTAKES RENDERING

function renderMistakes(items) {
  const container = $("decision-common-mistakes-summary");
  if (!container) return;

  clear(container);

  asArray(items).forEach((item) => {
	if (!isRecord(item)) return;  
    const card = makeElement("article", "decision-mistake-card");

    card.dataset.mistakeId = item.id || "";

    appendText(card, "h3", "", item.title);
    appendText(card, "p", "", item.explanation);

    container.appendChild(card);
  });
}


// TAKEAWAY RENDERING

function renderTakeaway(takeaway) {
  const container = $("decision-takeaway-summary");
  if (!container) return;

  clear(container);

  if (!takeaway) return;

  appendText(container, "p", "decision-takeaway-intro", takeaway.summary);

  const keyPoints = asArray(takeaway.keyPoints);

  if (keyPoints.length) {
    appendText(container, "h3", "", "Key architectural principles");
    container.appendChild(createList(keyPoints));
  }
}


// EVIDENCE RENDERING

function renderEvidence(article) {
  const container = $("decision-evidence-content");
  if (container) {
    clear(container);

    asArray(article.references).forEach((reference) => {
    if (!isRecord(reference)) return;		
      const card = makeElement("article", "decision-evidence-card");

      appendText(card, "h3", "", reference.title);
      appendText(card, "p", "", reference.relevance);

      if (hasValue(reference.sourceName)) {
        appendText(
          card,
          "p",
          "decision-evidence-meta",
          `Source: ${reference.sourceName}`
        );
      }

      appendSafeLink(card, reference.url, "Open official reference");

      container.appendChild(card);
    });
  }

  const referenceContainer = $("decision-references-content");
  if (!referenceContainer) return;

  clear(referenceContainer);

  asArray(article.furtherReading).forEach((reference) => {
	if (!isRecord(reference)) return;  
    const li = document.createElement("li");

    appendText(li, "strong", "", reference.title);
    appendText(li, "p", "", reference.description);

    appendSafeLink(li, reference.url, "Read more");

    referenceContainer.appendChild(li);
  });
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


// TAG RENDERING

function renderTags(tags) {
  const container = $("decision-tags");
  if (!container) return;

  clear(container);

  asArray(tags).forEach((tag) => {
	if (typeof tag !== "string" || !tag.trim()) return;  
    if (!hasValue(tag)) return;

    appendText(container, "span", "decision-tag", tag);
  });
}



/* =====================================================
   BREADCRUMB STRUCTURED DATA
   ===================================================== */

function renderDecisionBreadcrumbSchema(article) {
  const currentUrl = window.location.href.split("#")[0];

  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": `${window.location.origin}/`
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Thinking",
        "item": new URL("../thinking.html", currentUrl).href
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": article.title || "Architecture Decision",
        "item": currentUrl
      }
    ]
  };

  addStructuredData("decision-breadcrumb-schema", breadcrumb);
}



/* =====================================================
   ARCHITECTURE DECISION ARTICLE STRUCTURED DATA
   ===================================================== */

function renderDecisionArticleSchema(article) {
  const currentUrl = window.location.href.split("#")[0];

  const description =
    article.description ||
    article.excerpt ||
    article.subtitle ||
    "";

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "headline": article.title || "",
    "description": description,
    "author": {
      "@type": "Person",
      "name": article.author || "Amit Kumar Shaw"
    },
    "publisher": {
      "@type": "Person",
      "name": "Amit Kumar Shaw"
    },
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": currentUrl
    },
    "url": currentUrl
  };

  if (Array.isArray(article.keywords) && article.keywords.length) {
    articleSchema.keywords = article.keywords.join(", ");
  } else if (Array.isArray(article.tags) && article.tags.length) {
    articleSchema.keywords = article.tags.join(", ");
  }

  // Include an image only when a valid image URL is available.
  if (typeof article.image === "string" && article.image.trim()) {
    try {
      const imageUrl = new URL(
        article.image,
        document.baseURI
      );

      if (["http:", "https:"].includes(imageUrl.protocol)) {
        articleSchema.image = imageUrl.href;
      }
    } catch {
      // Ignore an invalid image URL.
    }
  }

  // Optional reading time.
  if (typeof convertToISOTime === "function") {
    const isoReadingTime = convertToISOTime(article.readingTime);

    if (isoReadingTime) {
      articleSchema.timeRequired = isoReadingTime;
    }
  }

  if (article.date) {
    articleSchema.datePublished = article.date;
  }

  if (article.dateModified || article.date) {
    articleSchema.dateModified =
      article.dateModified || article.date;
  }

  addStructuredData("decision-article-schema", articleSchema);
}


// HERO RENDERING

function renderHero(article, decision) {
  const summary = article.summary || {};

  setText("decision-record-id", decision.recordId, "AD");
  setText("decision-title", article.title, "Untitled decision");
  setText("decision-subtitle", article.subtitle, "");
  setText("decision-category", article.category, "");
  setText("decision-reading-time", article.readingTime, "");

  const dateNode = $("decision-date");

  if (dateNode) {
    dateNode.textContent = formatDate(article.date, "");
    dateNode.dateTime = article.date || "";
  }

  const modifiedNode = $("decision-modified-date");

  if (modifiedNode) {
    modifiedNode.textContent = formatDate(article.dateModified);
    modifiedNode.dateTime = article.dateModified || "";
  }

  setText("decision-owner", article.author, "Author not recorded");
  setText("decision-author", article.author, "Author not recorded");
  setText("decision-schema-version", decision.schemaVersion, "1.0");
  setText("decision-toc-record-id", decision.recordId, "—");

  setText(
    "decision-summary-statement",
    summary.statement,
    "No decision summary provided."
  );

  setText("decision-summary-position", summary.position, "");
  setText("decision-summary-rationale", summary.why, "");
  setText(
    "decision-principal-caveat",
    summary.targetArchitecture,
    ""
  );

  
const status = decision.status || "Draft";
const statusNode = $("decision-status");

setStatus("decision-status", status);

if (statusNode) {
  statusNode.title = getStatusDescription(status);
  statusNode.setAttribute(
	"aria-label",
	`Publication status: ${status}. ${getStatusDescription(status)}`
  );
}



const pageDescription =
  article.description ||
  article.excerpt ||
  article.subtitle ||
  article.title ||
  "";

const pageTitle =
  `${article.title || "Architecture Decision"} | Architecture Decision`;

const pageUrl = window.location.href.split("#")[0];

// Meta description
const descriptionMeta = $("decision-meta-description");

if (descriptionMeta) {
  descriptionMeta.content = pageDescription;
}

// Meta keywords
const keywordsMeta = $("decision-meta-keywords");

if (keywordsMeta) {
  const keywords = Array.isArray(article.keywords)
    ? article.keywords
    : [];

  keywordsMeta.content = keywords.join(", ");
}

// Meta author
const authorMeta = $("decision-meta-author");

if (authorMeta) {
  authorMeta.content = article.author || "Amit Kumar Shaw";
}

// Canonical URL
const canonical = $("decision-canonical");

if (canonical) {
  canonical.href = pageUrl;
}

// Open Graph
const ogTitle = $("decision-og-title");
const ogDescription = $("decision-og-description");
const ogUrl = $("decision-og-url");
const ogImage = $("decision-og-image");

// Twitter / X
const twitterTitle = $("decision-twitter-title");
const twitterDescription = $("decision-twitter-description");
const twitterImage = $("decision-twitter-image");

if (ogTitle) ogTitle.content = pageTitle;
if (ogDescription) ogDescription.content = pageDescription;
if (ogUrl) ogUrl.content = pageUrl;

if (twitterTitle) twitterTitle.content = pageTitle;
if (twitterDescription) twitterDescription.content = pageDescription;

// Only populate image metadata when an actual image is configured.
if (typeof article.image === "string" && article.image.trim()) {
  try {
    const imageUrl = new URL(article.image, document.baseURI);

    if (["http:", "https:"].includes(imageUrl.protocol)) {
      if (ogImage) ogImage.content = imageUrl.href;
      if (twitterImage) twitterImage.content = imageUrl.href;
    }
  } catch {
    // Leave image metadata unchanged if the URL is invalid.
  }
}

document.title = pageTitle;

}


// ARTICLE RENDERING 

function render(article) {
  const decision = article.decision || {};

  renderHero(article, decision);
  renderTags(article.tags);

  renderContext(article.context);
  renderQuestion(article.question);
  renderCriteria(article.drivers);
  renderOptionCards(article.alternatives);
  renderTradeoffs(article.tradeOffs);
  renderRecommendation(article.recommendation);
  renderConsequences(article.consequences);
  renderScenarios(article.scenarios);
  renderMistakes(article.commonMistakes);
  renderTakeaway(article.takeaway);
  renderEvidence(article);

  renderDecisionBreadcrumbSchema(article);
  renderDecisionArticleSchema(article);

  applyDecisionProfile(article);
  synchroniseDecisionToc();

  // Recalculate the active TOC link after visibility changes.
  window.dispatchEvent(new Event("scroll"));

  document.body.classList.add("decision-ready");

}


// GET STATUS

function getStatusDescription(status) {
  const descriptions = {
    draft: "This decision record is a draft and may not be ready for publication.",
    published: "This decision record is published.",
    archived: "This decision record is archived and retained for reference."
  };

  return descriptions[String(status || "").trim().toLowerCase()] ||
    "The publication status is not specified or is invalid.";
}


// GET ARTICLE

function getArticles() {
  if (Array.isArray(window.articles)) {
    return window.articles;
  }

  // articles.js declares a top-level const articles.
  try {
    if (typeof articles !== "undefined" && Array.isArray(articles)) {
      return articles;
    }
  } catch {
    // The data script may not have loaded.
  }

  return null;
}


// FIND ARTICLE

function findArticle(articles) {
  const filename = window.location.pathname
    .split("/")
    .pop()
    .replace(/\.html?$/i, "")
    .toLowerCase();

  // Only consider Architecture Decision articles.
  const records = articles.filter(
    (article) =>
      article &&
      article.form === "decision"
  );

  // Priority 1: Match the filename against the slug.
  const slugMatch = records.find(
    (article) =>
      typeof article.slug === "string" &&
      article.slug.trim().toLowerCase() === filename
  );

  if (slugMatch) {
    return slugMatch;
  }

  // Priority 2: If no slug matches, try the article ID.
  const idMatch = records.find(
    (article) =>
      typeof article.id === "string" &&
      article.id.trim().toLowerCase() === filename
  );

  return idMatch || null;
}


function showError(title, message) { setText("decision-title", title); setText("decision-subtitle", message);

const main = $("decision-main");

if (main && !$("decision-error-message")) {
  const error = makeElement("div", "decision-error", message);
  error.id = "decision-error-message";
  error.setAttribute("role", "alert");

  const target = main.querySelector(".decision-container") || main;
  target.prepend(error);
}

console.error(`[DECISION] ${title}: ${message}`);


}

/* =======================================================
   SCROLL PROGRESS
   ======================================================= */

function initialiseScrollProgress() {
  const progress = document.getElementById(
    "decision-scroll-progress"
  );

  const bar = document.getElementById(
    "decision-scroll-progress-bar"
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
  const navbar = document.querySelector(".decision-nav");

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
    ".decision-page .decision-toc-details"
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
    ".decision-page .decision-toc nav"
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
	  !link.hidden &&
	  !section.closest("[hidden]") &&
	  !section.closest("[aria-hidden='true']")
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


function synchroniseDecisionToc() {
  const toc = document.querySelector(
    ".decision-page .decision-toc nav"
  );

  if (!toc) return;

  const links = Array.from(
    toc.querySelectorAll('a[href^="#"]')
  );

  links.forEach((link) => {
    const href = link.getAttribute("href");

    let id;

    try {
      id = decodeURIComponent(href.slice(1));
    } catch {
      link.hidden = true;
      return;
    }

    const section = document.getElementById(id);

    if (!section) {
      link.hidden = true;
      return;
    }

    // Check visibility, including hidden ancestors.
    const isVisible =
      !section.closest("[hidden]") &&
      !section.closest("[aria-hidden='true']");

    link.hidden = !isVisible;
  });
}



/* =======================================================
   FLOATING BACK TO TOP
   ======================================================= */

function initialiseBackToTop() {
  const button = document.getElementById("decision-floating-top");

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
  const container = document.querySelector(".decision-analytics");
  const button = container?.querySelector(
    ".decision-analytics__trigger"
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




/* =========================================================
   RELATED ARTICLES / CONTINUE READING
   ========================================================= */

function getRelatedTags(article) {
  return asArray(article?.tags).filter(
    (tag) => typeof tag === "string" && tag.trim()
  );
}


/* Resolve article navigation URLs safely. */

function resolveRelatedHref(item) {
  const candidate = item?.bridge || item?.page || item?.link;

  if (typeof candidate !== "string" || !candidate.trim()) {
    return null;
  }

  try {
    const url = new URL(candidate.trim(), document.baseURI);

    if (!["http:", "https:"].includes(url.protocol)) {
      return null;
    }

    return {
      href: url.href,
      external: url.origin !== window.location.origin
    };
  } catch {
    return null;
  }
}


/* Resolve related article image paths. */

function resolveRelatedImage(imagePath) {
  if (typeof imagePath !== "string" || !imagePath.trim()) {
    return null;
  }

  try {
    // Preserve the image path convention used by your other page.
    const normalized = `../${imagePath.trim().replace(/^\/+/, "")}`;
    const url = new URL(normalized, document.baseURI);

    if (!["http:", "https:"].includes(url.protocol)) {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
}


/* Create a related article card. */


function createRelatedCard(item, index = 0) {
  if (!isRecord(item)) return null;

  const destination = resolveRelatedHref(item);

  if (!destination) return null;

  const card = makeElement("a", "decision-related-card");

  card.href = destination.href;

  if (destination.external) {
    card.target = "_blank";
    card.rel = "noopener noreferrer";
  }

  card.setAttribute("data-aos", "fade-up");
  card.setAttribute("data-aos-delay", String(100 + index * 100));

  /* Image */

  const imagePath = resolveRelatedImage(item.image);

  if (imagePath) {
    const image = document.createElement("img");

    image.src = imagePath;
    image.alt = item.title || "Related article";
    image.loading = "lazy";
    image.decoding = "async";
    image.className = "decision-related-image";

    image.addEventListener("error", () => {
      image.remove();
    }, { once: true });

    card.appendChild(image);
  }

  /* Body */

  const body = makeElement("div", "decision-related-card-body");

  const meta = makeElement("div", "decision-related-meta");

  meta.appendChild(
    makeElement(
      "span",
      "decision-related-category",
      item.category || "Article"
    )
  );

  const tagsContainer = makeElement(
    "div",
    "decision-related-tags"
  );

  getRelatedTags(item).slice(0, 3).forEach((tag, tagIndex) => {
    tagsContainer.appendChild(
      makeElement(
        "span",
        "decision-related-tag",
        `${tagIndex > 0 ? "· " : ""}${tag}`
      )
    );
  });

  meta.appendChild(tagsContainer);
  body.appendChild(meta);

  body.appendChild(
    makeElement(
      "h3",
      "decision-related-card-title",
      item.title || "Untitled article"
    )
  );

  body.appendChild(
    makeElement(
      "p",
      "decision-related-description",
      item.description || item.excerpt || ""
    )
  );

  card.appendChild(body);

  /* Footer */

  const footer = makeElement("div", "decision-related-footer");

  const source = makeElement("span", "decision-related-source");

  const sourceIcon = document.createElement("i");

  sourceIcon.className = item.icon || "fas fa-link";
  sourceIcon.setAttribute("aria-hidden", "true");

  source.appendChild(sourceIcon);
  source.appendChild(
    document.createTextNode(item.source || "Amit Kumar Shaw")
  );

  const read = makeElement("span", "decision-related-read");

  read.appendChild(document.createTextNode("Read "));

  read.appendChild(
    makeElement("span", "decision-related-arrow", "→")
  );

  footer.appendChild(source);
  footer.appendChild(read);
  card.appendChild(footer);

  return card;
}



/* Score and render related articles. */

function renderRelatedArticles(currentArticle, articleList) {
  const container = $("decision-related-list");

  if (!container) return;

  clear(container);

  const currentTags = getRelatedTags(currentArticle);
  const currentCategory = currentArticle?.category;

  const currentId = currentArticle?.id;

  const candidates = asArray(articleList)
    .filter((item) => {
      if (!isRecord(item)) return false;

      // Exclude the current record.
      if (currentId != null && item.id === currentId) {
        return false;
      }

      // Recommend actual article records only.
      return Boolean(item.slug || item.page || item.bridge || item.link);
    })
    .map((item, originalIndex) => {
      let score = 0;

      const itemTags = getRelatedTags(item);

      // Same category: +3.
      if (
        currentCategory &&
        item.category === currentCategory
      ) {
        score += 3;
      }

      // Each shared tag: +2.
      const currentTagSet = new Set(currentTags);

      itemTags.forEach((tag) => {
        if (currentTagSet.has(tag)) {
          score += 2;
        }
      });

      // Both articles have a tag containing "SAP": +1.
      const hasSAP = (tags) =>
        tags.some((tag) => /\bSAP\b/i.test(tag));

      if (hasSAP(currentTags) && hasSAP(itemTags)) {
        score += 1;
      }

      return {
        article: item,
        score,
        originalIndex
      };
    })
    .sort((a, b) =>
      b.score - a.score ||
      a.originalIndex - b.originalIndex
    );

  /* Prefer relevant articles, then fill remaining slots
     with other eligible articles if necessary. */

  const relatedArticles = candidates.slice(0, 3);

  relatedArticles.forEach(({ article }, index) => {
    const card = createRelatedCard(article, index);

    if (card) {
      container.appendChild(card);
    }
  });

  /* Empty state */

  if (!container.children.length) {
    container.appendChild(
      makeElement(
        "p",
        "decision-related-empty",
        "More related articles will appear here as the journal grows."
      )
    );
  }

  // Initialize animations for newly created cards when AOS exists.
  if (window.AOS && typeof window.AOS.refresh === "function") {
    window.AOS.refresh();
  }
}




// INITIALISATION FUNCTION

function init() {
  if (window.AOS && typeof window.AOS.init === "function") {
    window.AOS.init({
      once: true,
      duration: 600,
      offset: 60
    });
  }	
	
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
      "Check that articles.js loads successfully before decision.js."
    );
    return;
  }

  const article = findArticle(articles);

  if (!article) {
    showError(
      "Decision record not found",
      "No Architecture Decision matches this HTML filename. Check the article slug or ID."
    );
    return;
  }


  try {
    const validation = validateDecisionProfile(article);

    if (!validation.valid) {
      if (validation.missing.length) {
        console.warn(
          "[DECISION] Missing required modules:",
          validation.missing
        );
      }

      if (validation.errors.length) {
        console.error(
          "[DECISION] Schema validation errors:\n- " +
          validation.errors.join("\n- ")
        );
      }

      showError(
        "Invalid decision record",
        "This decision record does not satisfy its required schema. Check the browser console for details."
      );

      return;
    }

    console.info(
      `[DECISION] Profile "${validation.profile}" passed validation.`
    );

    render(article);

	// Render related articles using the complete article collection.
	renderRelatedArticles(article, articles);	

  } catch (error) {
    console.error("[DECISION] Rendering failed:", error);

    showError(
      "Unable to render article",
      "Check the browser console for the rendering error."
    );
  }

}


if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
})();