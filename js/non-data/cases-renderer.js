// =========================================================
// CASES RENDERER
// =========================================================
// Every case uses the same slots, in the same order:
//
//   kicker -> claim -> meta line -> challenge -> what I did
//   -> key decision (cases with a case page) -> proof / link
//
// Only the depth changes between the three presentations:
//
//   primary   -> flagship case (full detail, before/after)
//   secondary -> editorial supporting cases
//   index     -> archive rows (no case page, all detail on the card)
//
// Data source: js/data/cases.js
// The outcome numbers for cases 01-03 live in the outcomes strip
// (js/data/outcomes-data.js); archive rows show their own outcomes.
// =========================================================


document.addEventListener("DOMContentLoaded", () => {

  renderCases();
  renderContributions();

});


// =========================================================
// HELPERS
// =========================================================

function escapeHTML(value) {

  if (value === undefined || value === null) {
    return "";
  }

  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

}

function renderList(items = [], className = "") {

  if (!items.length) {
    return "";
  }

  return `
    <ul class="${className}">
      ${items.map(item => `<li>${escapeHTML(item)}</li>`).join("")}
    </ul>
  `;

}


// =========================================================
// SHARED SLOTS
// =========================================================

/* 1. Kicker: number, industry, category */
function renderKicker(caseItem) {

  return `
    <div class="case-kicker">
      <span class="case-kicker-number">${escapeHTML(caseItem.number)}</span>
      <span>${escapeHTML(caseItem.taxonomy.industry)}</span>
      <span>${escapeHTML(caseItem.taxonomy.category)}</span>
    </div>
  `;

}

/* 2. Claim: what was achieved, in one sentence */
function renderClaim(caseItem, level = "h3") {

  return `
    <${level} class="case-claim">
      ${escapeHTML(caseItem.claim || caseItem.title)}
    </${level}>
  `;

}

/* 3. Meta line: role, company, period, project, release */
function renderMetaLine(caseItem) {

  const parts = [
    `<strong>${escapeHTML(caseItem.role)}</strong>`,
    escapeHTML(caseItem.company.display),
    caseItem.period ? escapeHTML(caseItem.period) : "",
    escapeHTML(caseItem.project.name),
    escapeHTML(caseItem.project.release)
  ].filter(Boolean);

  return `
    <p class="case-meta-line">
      ${parts.map(part => `<span>${part}</span>`).join("")}
    </p>
  `;

}

/* 4. Challenge */
function renderChallenge(caseItem) {

  const text = caseItem.problem || caseItem.mission;

  if (!text) {
    return "";
  }

  return `
    <div class="case-block case-challenge">
      <span class="case-label">THE CHALLENGE</span>
      <p>${escapeHTML(text)}</p>
    </div>
  `;

}

/* 5. What I did */
function renderDid(caseItem) {

  if (!caseItem.impact || !caseItem.impact.length) {
    return "";
  }

  return `
    <div class="case-block case-did">
      <span class="case-label">WHAT I DID</span>
      ${renderList(caseItem.impact, "case-did-list")}
    </div>
  `;

}

/* 6. Key decision (cases with a case page) */
function renderDecision(caseItem) {

  if (!caseItem.decision) {
    return "";
  }

  return `
    <div class="case-decision">
      <span class="case-label">KEY DECISION</span>
      <strong>${escapeHTML(caseItem.decision.title)}</strong>
      <p>${escapeHTML(caseItem.decision.text)}</p>
    </div>
  `;

}

/* Before / after (flagship only) */
function renderArchitectureFlow(transformation) {

  if (!transformation || !transformation.before || !transformation.after) {
    return "";
  }

  return `
    <div class="architecture-flow" aria-label="Before and after architecture">

      <div class="architecture-state">

        <span class="architecture-state-label">BEFORE</span>

        ${transformation.before.map(item => `
          <div class="architecture-node muted">${escapeHTML(item)}</div>
        `).join("")}

      </div>

      <div class="architecture-arrow" aria-hidden="true">
        <i class="fas fa-arrow-right"></i>
      </div>

      <div class="architecture-state after">

        <span class="architecture-state-label">AFTER</span>

        ${transformation.after.map((item, index) => `
          <div class="architecture-node ${index === 0 ? "primary" : ""}">
            ${escapeHTML(item)}
          </div>
        `).join("")}

      </div>

    </div>
  `;

}

function renderTags(items = [], className = "case-tags") {

  if (!items.length) {
    return "";
  }

  return `
    <ul class="${className}">
      ${items.map(item => `<li>${escapeHTML(item)}</li>`).join("")}
    </ul>
  `;

}

/* Outcomes (archive rows only; 01-03 are in the outcomes strip) */
function renderRowOutcomes(outcomes = []) {

  if (!outcomes.length) {
    return "";
  }

  return `
    <div class="case-row-outcomes">
      ${outcomes.map(item => `
        <span>
          <strong>${escapeHTML(item.value)}</strong>
          ${escapeHTML(item.label)}
        </span>
      `).join("")}
    </div>
  `;

}

/* Link: stretched over the whole card */
function renderCaseLink(caseItem) {

  if (
    !caseItem.casePage ||
    caseItem.casePage.enabled !== true ||
    !caseItem.casePage.slug
  ) {
    return "";
  }

  return `
    <a
      href="${escapeHTML(caseItem.casePage.slug)}"
      class="case-link"
      aria-label="Read the ${escapeHTML(caseItem.title)} case study"
    >
      <span>Read the case study</span>
      <i class="fas fa-arrow-right" aria-hidden="true"></i>
    </a>
  `;

}


// =========================================================
// ENTRY POINT
// =========================================================

function renderCases() {

  const featuredContainer = document.getElementById("featured-cases");
  const selectedContainer = document.getElementById("selected-casework");

  if (!featuredContainer && !selectedContainer) {
    return;
  }

  if (featuredContainer) {

    featuredContainer.innerHTML = getFeaturedCases()
      .map((caseItem, index) =>
        index === 0
          ? renderPrimaryCase(caseItem)
          : renderSecondaryCase(caseItem)
      )
      .join("");

  }

  if (selectedContainer) {

    selectedContainer.innerHTML =
      renderSelectedCasework(getSelectedCases());

  }

}


// =========================================================
// PRIMARY / FLAGSHIP
// =========================================================

function renderPrimaryCase(caseItem) {

  return `

    <article
      id="case-${escapeHTML(caseItem.id)}"
      class="case-card case-card--primary"
      data-case-id="${escapeHTML(caseItem.id)}"
      data-aos="fade-up"
    >

      <div class="case-card-main">

        ${renderKicker(caseItem)}
        ${renderClaim(caseItem)}
        ${renderMetaLine(caseItem)}
        ${renderChallenge(caseItem)}
        ${renderArchitectureFlow(caseItem.transformation)}
        ${renderDid(caseItem)}
        ${renderDecision(caseItem)}

      </div>

      <aside class="case-card-aside">

        <span class="case-aside-label">PLATFORM</span>
        ${renderTags(caseItem.platform, "case-aside-tags")}

        ${
          caseItem.scope && caseItem.scope.length
            ? `
              <span class="case-aside-label">ARCHITECTURAL FOCUS</span>
              ${renderList(caseItem.scope, "case-aside-list")}
            `
            : ""
        }

        <p class="case-aside-note">
          Architecture, decisions, trade-offs, and
          transformation context are explored in the
          dedicated case study.
        </p>

        ${renderCaseLink(caseItem)}

      </aside>

    </article>

  `;

}


// =========================================================
// SECONDARY (editorial)
// =========================================================

function renderSecondaryCase(caseItem) {

  const reverse = caseItem.number === "02" ? "case-card--reverse" : "";

  return `

    <article
      id="case-${escapeHTML(caseItem.id)}"
      class="case-card case-card--secondary ${reverse}"
      data-case-id="${escapeHTML(caseItem.id)}"
      data-aos="fade-up"
    >

      <div class="case-card-rail">

        <span class="case-rail-number">${escapeHTML(caseItem.number)}</span>

        <span class="case-aside-label">PLATFORM</span>
        ${renderTags(caseItem.platform, "case-aside-tags")}

        ${renderCaseLink(caseItem)}

      </div>

      <div class="case-card-main">

        <div class="case-kicker">
          <span>${escapeHTML(caseItem.taxonomy.industry)}</span>
          <span>${escapeHTML(caseItem.taxonomy.category)}</span>
        </div>

        ${renderClaim(caseItem)}
        ${renderMetaLine(caseItem)}
        ${renderChallenge(caseItem)}
        ${renderDid(caseItem)}
        ${renderDecision(caseItem)}

      </div>

    </article>

  `;

}


// =========================================================
// ARCHIVE
// =========================================================

function renderSelectedCasework(indexCases) {

  if (!indexCases.length) {
    return "";
  }

  return `

    <section class="selected-casework-section" data-aos="fade-up">

      <header class="selected-casework-header">

        <div>

          <div class="selected-cases-kicker">ARCHIVE</div>

          <h3 class="selected-casework-title">Earlier engagements</h3>

        </div>

        <p>
          Earlier work across industries, platforms,
          and financial process environments, shown
          here in full without a separate case study.
        </p>

      </header>

      <div class="case-index">
        ${indexCases.map(renderCaseIndexRow).join("")}
      </div>

    </section>

  `;

}

function renderCaseIndexRow(caseItem) {

  return `

    <article
      id="case-${escapeHTML(caseItem.id)}"
      class="case-row"
      data-case-id="${escapeHTML(caseItem.id)}"
      data-surface="${escapeHTML(caseItem.surface || "")}"
      data-aos="fade-up"
    >

      ${renderKicker(caseItem)}
      ${renderClaim(caseItem)}
      ${renderMetaLine(caseItem)}
      ${renderChallenge(caseItem)}
      ${renderDid(caseItem)}
      ${renderRowOutcomes(caseItem.outcomes)}
      ${renderTags(caseItem.platform, "case-tags")}

    </article>

  `;

}


// =========================================================
// CONTRIBUTIONS (own section, after Cases)
// =========================================================

function renderProducts(products = []) {

  if (!products.length) {
    return "";
  }

  return `

    <ul class="contribution-products">

      ${products.map(product => `

        <li class="contribution-product">

          <div class="contribution-product-head">

            <strong>${escapeHTML(product.name)}</strong>

            ${
              product.descriptor
                ? `<span>${escapeHTML(product.descriptor)}</span>`
                : ""
            }

          </div>

          <p>${escapeHTML(product.description)}</p>

          ${
            product.href
              ? `
                <a
                  href="${escapeHTML(product.href)}"
                  class="contribution-product-link"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="${escapeHTML(product.name)} on acuitilabs.com (opens in a new tab)"
                >
                  <span>acuitilabs.com</span>
                  <i class="fas fa-arrow-up-right" aria-hidden="true"></i>
                </a>
              `
              : ""
          }

        </li>

      `).join("")}

    </ul>

  `;

}

function renderContribution(item) {

  return `

    <article class="contribution-item" data-aos="fade-up">

      <div class="contribution-label">${escapeHTML(item.number)}</div>

      <div class="contribution-content">

        <h3>${escapeHTML(item.title)}</h3>

        <p>${escapeHTML(item.summary)}</p>

        ${renderProducts(item.products)}

        ${
          item.evidence && item.evidence.length
            ? `
              <div class="contribution-evidence">
                ${item.evidence.map(e => `<span>${escapeHTML(e)}</span>`).join("")}
              </div>
            `
            : ""
        }

      </div>

    </article>

  `;

}

function renderContributions() {

  const container = document.getElementById("contributions");

  if (!container || !Array.isArray(contributions)) {
    return;
  }

  container.innerHTML = `

    <header class="contributions-header">

      <div class="contribution-cases-kicker">Consulting practice</div>

      <div class="contributions-header-grid">

        <h2 class="contributions-title">
          Beyond the <span>deliverable.</span>
        </h2>

        <p>
          Contributions to the consulting practice beyond
          individual project delivery, through products,
          mentoring, and solution shaping.
        </p>

      </div>

    </header>

    <div class="contributions-grid">
      ${contributions.map(renderContribution).join("")}
    </div>

  `;

}
