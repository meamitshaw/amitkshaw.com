document.addEventListener("DOMContentLoaded", function () {
  if (typeof articles === "undefined") {
    console.error("Article data not found. Check the articles.js script path.");
    return;
  }	
  "use strict";

  // =====================================================
  // ARTICLE & PUBLICATION — EDITORIAL JOURNAL
  // =====================================================

	const $ = (selector, root = document) => root.querySelector(selector);

	const $$ = (selector, root = document) =>
	Array.from(root.querySelectorAll(selector));

	const getById = (id) => document.getElementById(id);

  // =====================================================
  // HELPERS
  // =====================================================

	function slugify(value) {
	return String(value || "")
	  .toLowerCase()
	  .normalize("NFD")
	  .replace(/[\u0300-\u036f]/g, "")
	  .replace(/[^a-z0-9]+/g, "-")
	  .replace(/^-+|-+$/g, "") || "article-section";
	}

	function resolveUrl(path) {
	if (!path) return "";

	try {
	  return new URL(path, window.location.href).href;
	} catch {
	  return "";
	}
	}

	function setText(id, value) {
	const element = getById(id);

	if (element) {
	  element.textContent = value == null ? "" : String(value);
	}
	}

	function setMeta(id, value) {
	const element = getById(id);

	if (element) {
	  element.setAttribute("content", value || "");
	}
	}

	function setSchema(id, data) {
	const element = getById(id);

	if (element) {
	  element.textContent = JSON.stringify(data);
	}
	}

	function appendIcon(className, parent) {
	const icon = document.createElement("i");
	icon.className = className;
	icon.setAttribute("aria-hidden", "true");

	parent.appendChild(icon);

	return icon;
	}

	function makeElement(tag, className, text) {
	const element = document.createElement(tag);

	if (className) {
	  element.className = className;
	}

	if (text !== undefined && text !== null) {
	  element.textContent = String(text);
	}

	return element;
	}

	function getTagColor(tag) {
	const colors = {
	  "SAP BRIM": "tag-sap-brim",
	  "SAP RAR": "tag-sap-rar",
	  "SAP FSCM": "tag-sap-fscm",
	  "SAP FI": "tag-sap-fi",
	  "SAP BTP": "tag-sap-btp"
	};

	return colors[tag] || "tag-default";
	}

	function getSectionIcon(title) {
	const icons = {
	  "Key Highlights": "fa-lightbulb",
	  "Architecture Overview": "fa-diagram-project",
	  "Process Flow": "fa-diagram-project",
	  "Practical Implementation Insights": "fa-gears",
	  "When Should You Use?": "fa-circle-check",
	  "What Vertex Tax Solution Does": "fa-chart-column",
	  "How Integration Works": "fa-arrows-rotate",
	  "What Real-Time Processing Means in SAP FI-CA": "fa-bolt",
	  "Why It Matters": "fa-chart-line",
	  "Why Equipment Integration Matters for Architects": "fa-puzzle-piece",
	  "How SAP BRIM Integration Enhances Credit Control": "fa-shield-halved",
	  "Business Benefits": "fa-trophy",
	  "Optimize Your Subscription Architecture": "fa-gears",
	  "How SAP S/4HANA Transforms Tax Operations": "fa-globe",
	  "Invoice Adjustment Request and Tax Compliance": "fa-file-invoice-dollar",
	  "How SAP RAR Supports IFRS 15": "fa-scale-balanced",
	  "Digital Business Models Meet Quote-to-Cash (Q2C)": "fa-rocket",
	  "Why Monetization Strategy Needs Technology Alignment": "fa-chart-column",
	  "How SAP BRIM Evolved": "fa-layer-group",
	  "SAP BRIM in the S/4HANA Era": "fa-rocket",
	  "Architectural Principles and Business Considerations": "fa-chess-knight",
	  "Learn More": "fa-arrow-up-right-from-square"
	};

	return icons[title] || "fa-minus";
	}

	function getTagClass(tag) {
	return getTagColor(tag);
	}

	function addTag(container, text, className) {
	const tag = makeElement("span", className, text);
	container.appendChild(tag);
	}

	function scrollContainer(container, direction) {
	if (!container) return;

	container.scrollBy({
	  top: direction * Math.max(container.clientHeight * 0.8, 100),
	  behavior: "smooth"
	});
	}

	function updateArrowState(container, upButton, downButton) {
	if (!container || !upButton || !downButton) return;

	const maxScroll =
	  container.scrollHeight - container.clientHeight;

	upButton.disabled = container.scrollTop <= 1;
	downButton.disabled = container.scrollTop >= maxScroll - 1;

	upButton.setAttribute("aria-disabled", String(upButton.disabled));
	downButton.setAttribute("aria-disabled", String(downButton.disabled));
	}

	function setCollapsible(header, content, icon, expanded, maxHeight) {
	if (!header || !content) return;

	header.setAttribute("aria-expanded", String(expanded));

	content.style.maxHeight = expanded
	  ? (maxHeight || content.scrollHeight) + "px"
	  : "0px";

	content.classList.toggle("overflow-hidden", !expanded);

	if (icon) {
	  icon.classList.toggle("rotate-180", !expanded);
	}
	}

	function attachCollapsible(header, content, icon, getExpanded, setExpanded) {
	if (!header || !content) return;

	function toggle() {
	  const nextState = !getExpanded();

	  setExpanded(nextState);

	  setCollapsible(
		header,
		content,
		icon,
		nextState,
		nextState ? content.scrollHeight : 0
	  );
	}

	header.addEventListener("click", toggle);

	header.addEventListener("keydown", function (event) {
	  if (event.key === "Enter" || event.key === " ") {
		event.preventDefault();
		toggle();
	  }
	});
	}

	function convertToISOTime(readingTime) {
	if (!readingTime) return undefined;

	const match = String(readingTime).match(/\d+/);

	if (!match) return undefined;

	return `PT${parseInt(match[0], 10)}M`;
	}

	function normalizeReadingTime(value) {
	if (!value) return "";

	const text = String(value).trim();

	if (/min|minute/i.test(text)) {
	  return text;
	}

	const match = text.match(/\d+/);

	return match ? `${match[0]} min read` : text;
	}

  // =====================================================
  // FIND CURRENT ARTICLE
  // =====================================================

	const articleList = typeof articles !== "undefined" &&
	Array.isArray(articles)
	? articles
	: Array.isArray(window.articles)
	  ? window.articles
	  : [];

	const currentFile = window.location.pathname
	.split("/")
	.pop()
	.split("?")[0];

	const article = articleList.find(function (item) {
	if (!item || !item.bridge) return false;

	const bridgeFile = String(item.bridge)
	.split("/")
	.pop()
	.split("?")[0];

	return bridgeFile === currentFile;
	});

	if (!article) {
	console.error(
	  "Editorial Journal: No matching article found for",
	  currentFile,
	  "Available bridge paths:",
	  articleList.map(item => item && item.bridge)
	);

	return;
	}

	const author = article.author || "Amit Kumar Shaw";
	const originalSource = article.source || "Original publication";
	const originalUrl = resolveUrl(article.link);
	const articleTitle = article.title || "Article";


  // =====================================================
  // NAVIGATION
  // =====================================================

	(() => {
	  const journalNav = document.querySelector(".journal-nav");

	  if (!journalNav) return;

	  const SCROLL_THRESHOLD = 80;
	  let isScrolled = null;
	  let ticking = false;

	  function updateNavigation() {
		const nextState = window.scrollY > SCROLL_THRESHOLD;

		if (nextState !== isScrolled) {
		  journalNav.classList.toggle("is-scrolled", nextState);
		  isScrolled = nextState;
		}

		// Measure the navbar after its state has been updated.
		document.documentElement.style.setProperty(
		  "--journal-nav-height",
		  `${journalNav.getBoundingClientRect().height}px`
		);

		ticking = false;
	  }

	  function onScroll() {
		if (ticking) return;

		ticking = true;
		window.requestAnimationFrame(updateNavigation);
	  }

	  updateNavigation();

	  window.addEventListener("scroll", onScroll, {
		passive: true
	  });

	  window.addEventListener("resize", updateNavigation, {
		passive: true
	  });

	  if ("ResizeObserver" in window) {
		const observer = new ResizeObserver(() => {
		  document.documentElement.style.setProperty(
			"--journal-nav-height",
			`${journalNav.getBoundingClientRect().height}px`
		  );
		});

		observer.observe(journalNav);
	  }
	})();


  // =====================================================
  // BREADCRUMB, CATEGORY, TAGS & ARTICLE HEADER
  // =====================================================

	// CATEGORY & TAGS RENDERER
	
	function renderArticleTaxonomy(article) {
	  const tagContainer = document.getElementById("bridge-tags");

	  if (!tagContainer) return;

	  // Clear stale content if this function runs more than once.
	  tagContainer.replaceChildren();

	  const category =
		typeof article.category === "string"
		  ? article.category.trim()
		  : "";

	  const tags = Array.isArray(article.tags)
		? article.tags.filter(
			(tag) => typeof tag === "string" && tag.trim() !== ""
		  )
		: [];

	  // Primary category
	  if (category) {
		const categoryElement = document.createElement("span");

		categoryElement.className = "tag-category";
		categoryElement.textContent = category;

		tagContainer.appendChild(categoryElement);
	  }

	  // Secondary topics
	  if (tags.length > 0) {
		const topicGroup = document.createElement("div");

		topicGroup.className = "tag-topics";
		topicGroup.setAttribute("aria-label", "Article topics");

		tags.forEach((tag) => {
		  const topicElement = document.createElement("span");

		  topicElement.className = "tag-topic";
		  topicElement.textContent = tag.trim();

		  topicGroup.appendChild(topicElement);
		});

		tagContainer.appendChild(topicGroup);
	  }

	  tagContainer.hidden = !category && tags.length === 0;
	}

	// BREADCRUMB & ARTICLE HEADER
	
	setText("breadcrumb-title", articleTitle);
	setText("bridge-title", articleTitle);

	const readingTime = normalizeReadingTime(article.readingTime);

	const readingTimeElement = $("#reading-time span");

	if (readingTimeElement) {
	readingTimeElement.textContent = readingTime;
	}

	renderArticleTaxonomy(article);

  // =====================================================
  // OPTIONAL ARTICLE DECK
  // =====================================================

	const deck = getById("article-deck");

	if (deck) {
	const description = article.description || "";

	if (description) {
	  deck.textContent = description;
	  deck.hidden = false;
	} else {
	  deck.hidden = true;
	}
	}

  // =====================================================
  // PUBLICATION HISTORY
  // Original author + expanded edition author
  // =====================================================

	const originalName = getById("original-publication-name");
	const originalLink = getById("original-publication-link");

	if (originalName) {
	originalName.textContent = originalSource;
	}

	if (originalLink) {
	if (originalUrl) {
	  originalLink.href = originalUrl;
	  originalLink.target = "_blank";
	  originalLink.rel = "noopener noreferrer";
	  originalLink.style.pointerEvents = "";
	  originalLink.style.textDecoration = "";
	  originalLink.removeAttribute("aria-disabled");
	} else {
	  // Keep the original source visible when no URL exists.
	  originalLink.removeAttribute("href");
	  originalLink.removeAttribute("target");
	  originalLink.removeAttribute("rel");
	  originalLink.style.pointerEvents = "none";
	  originalLink.style.textDecoration = "none";
	  originalLink.setAttribute("aria-disabled", "true");
	}
	}

	// Original author and expanded author are explicitly
	// identified in the HTML provenance panel.
	//
	// article.author remains the author used by the
	// article metadata and structured data.
	//
	// The provenance copy intentionally communicates:
	// "Originally written by Amit Kumar Shaw"
	// "Expanded by Amit Kumar Shaw"

  // =====================================================
  // SOURCE / AUTHOR METADATA
  // =====================================================

	const sourceElement = getById("bridge-source");

	if (sourceElement) {
	sourceElement.textContent =
	  `Originally published on ${originalSource} · ` +
	  `Written and expanded by ${author}`;
	}

  // =====================================================
  // INTRODUCTION
  // =====================================================

	const introContainer = getById("bridge-intro");

	if (introContainer) {
	introContainer.replaceChildren();

	const intro = Array.isArray(article.intro)
	  ? article.intro
	  : [article.intro || article.description || ""];

	intro.forEach(function (text) {
	  if (!text) return;

	  const paragraph = makeElement(
		"p",
		"",
		text
	  );

	  introContainer.appendChild(paragraph);
	});
	}

  // =====================================================
  // ARTICLE SECTIONS
  // =====================================================

	const sectionsContainer = getById("bridge-sections");

	const usedIds = new Set();

	function getUniqueSectionId(title) {
	const base = slugify(title);
	let id = base;
	let index = 2;

	while (usedIds.has(id) || getById(id)) {
	  id = `${base}-${index++}`;
	}

	usedIds.add(id);

	return id;
	}

	function renderSectionImage(section, container) {
	if (!section.image) return;

	const imageUrl = resolveUrl(section.image);

	if (!imageUrl) return;

	const image = document.createElement("img");

	image.src = imageUrl;
	image.alt = section.imageAlt || section.title || articleTitle;
	image.loading = "lazy";
	image.decoding = "async";

	image.setAttribute("data-aos", "zoom-in-up");
	image.setAttribute("data-aos-duration", "700");

	container.appendChild(image);
	}

	function renderListItem(item, list) {
	const li = document.createElement("li");

	// Legacy format: string.
	if (typeof item === "string") {
	  li.textContent = item;
	  list.appendChild(li);
	  return;
	}

	if (!item || typeof item !== "object") {
	  return;
	}

	// New format: { text, subItems }.
	if (item.text) {
	  const title = makeElement(
		"div",
		"font-semibold",
		item.text
	  );

	  li.appendChild(title);
	} else {
	  li.style.listStyle = "none";
	}

	if (Array.isArray(item.subItems) && item.subItems.length) {
	  const subContainer = makeElement(
		"div",
		"mt-2"
	  );

	  item.subItems.forEach(function (subItem) {
		const text =
		  typeof subItem === "string"
			? subItem
			: subItem && subItem.text;

		if (!text) return;

		const paragraph = makeElement(
		  "p",
		  "",
		  text
		);

		paragraph.style.marginBottom = "6px";

		subContainer.appendChild(paragraph);
	  });

	  li.appendChild(subContainer);
	}

	list.appendChild(li);
	}

	function renderContentBlock(block, container) {
	if (!block) return;

	if (typeof block === "string") {
	  container.appendChild(
		makeElement("p", "", block)
	  );

	  return;
	}

	if (block.type === "paragraph") {
	  if (!block.text) return;

	  const paragraph = makeElement(
		"p",
		"",
		block.text
	  );

	  container.appendChild(paragraph);

	  return;
	}

	if (block.type === "list") {
	  const ordered = block.style === "number";

	  const list = document.createElement(
		ordered ? "ol" : "ul"
	  );

	  (block.items || []).forEach(function (item) {
		renderListItem(item, list);
	  });

	  container.appendChild(list);
	}
	}

	if (sectionsContainer) {
	sectionsContainer.replaceChildren();

	(article.sections || []).forEach(function (section) {
	  if (!section || typeof section !== "object") return;

	  if (section.title) {
		const sectionId = getUniqueSectionId(section.title);

		const heading = document.createElement("h2");
		heading.id = sectionId;

		heading.setAttribute("data-aos", "fade-up");
		heading.setAttribute("data-aos-offset", "80");

		appendIcon(
		  `fas ${getSectionIcon(section.title)}`,
		  heading
		);

		const title = makeElement(
		  "span",
		  "",
		  section.title
		);

		heading.appendChild(title);
		sectionsContainer.appendChild(heading);
	  }

	  renderSectionImage(section, sectionsContainer);

	  if (Array.isArray(section.content)) {
		section.content.forEach(function (block) {
		  renderContentBlock(block, sectionsContainer);
		});
	  } else if (section.content) {
		sectionsContainer.appendChild(
		  makeElement("p", "", section.content)
		);
	  }

	  if (Array.isArray(section.list) && section.list.length) {
		const list = document.createElement("ul");

		section.list.forEach(function (item) {
		  renderListItem(item, list);
		});

		sectionsContainer.appendChild(list);
	  }
	});
	}

  // =====================================================
  // TABLE OF CONTENTS
  // =====================================================

	const tocList = getById("toc-list");
	const tocContent = getById("toc-content");
	const tocHeader = getById("toc-header");
	const tocIcon = getById("toc-toggle-icon");

	if (tocList) {
	tocList.replaceChildren();

	$$("#bridge-sections h2").forEach(function (heading) {
	  const link = document.createElement("a");

	  link.href = `#${heading.id}`;
	  link.dataset.target = heading.id;
	  link.textContent = heading.textContent.trim();

	  tocList.appendChild(link);
	});
	}

	let tocExpanded = true;

	if (tocContent && tocHeader) {
	const initialHeight =
	  (article.sections || []).filter((section) => section.title).length > 5
		? 1000
		: 350;

	tocContent.style.maxHeight = initialHeight + "px";

	attachCollapsible(
	  tocHeader,
	  tocContent,
	  tocIcon,
	  () => tocExpanded,
	  (value) => {
		tocExpanded = value;
	  }
	);

	setCollapsible(
	  tocHeader,
	  tocContent,
	  tocIcon,
	  true,
	  initialHeight
	);
	}

	// Smooth scrolling.
	if (tocList) {
	tocList.addEventListener("click", function (event) {
	  const link = event.target.closest("a[data-target]");

	  if (!link) return;

	  const target = getById(link.dataset.target);

	  if (!target) return;

	  event.preventDefault();

	  target.scrollIntoView({
		behavior: window.matchMedia(
		  "(prefers-reduced-motion: reduce)"
		).matches ? "auto" : "smooth",
		block: "start"
	  });

	  if (history.replaceState) {
		history.replaceState(null, "", `#${target.id}`);
	  }
	});
	}

	// Highlight the active section.
	function updateActiveToc() {
	const headings = $$("#bridge-sections h2");
	const links = $$("#toc-list a");

	if (!headings.length || !links.length) return;

	let activeId = headings[0].id;

	headings.forEach(function (heading) {
	  if (heading.getBoundingClientRect().top <= 140) {
		activeId = heading.id;
	  }
	});

	links.forEach(function (link) {
	  const isActive = link.dataset.target === activeId;

	  link.classList.toggle("active", isActive);

	  if (isActive) {
		link.setAttribute("aria-current", "location");
	  } else {
		link.removeAttribute("aria-current");
	  }
	});
	}

  // =====================================================
  // FAQ RENDERING
  // =====================================================

	const faqContainer = getById("faq-items");
	const faqs = Array.isArray(article.faq)
	? article.faq
	: [];

	if (faqContainer) {
	faqContainer.replaceChildren();

	faqs.forEach(function (faq, index) {
	  if (!faq || !faq.question) return;

	  const wrapper = document.createElement("div");

	  const button = makeElement(
		"button",
		"faq-question",
		`${index + 1}. ${faq.question}`
	  );

	  button.type = "button";
	  button.setAttribute("aria-expanded", "false");
	  button.setAttribute("aria-controls", `faq-answer-${index}`);

	  const answer = makeElement(
		"p",
		"faq-answer",
		faq.answer || ""
	  );

	  answer.id = `faq-answer-${index}`;
	  answer.hidden = true;

	  button.addEventListener("click", function () {
		const shouldOpen =
		  button.getAttribute("aria-expanded") !== "true";

		// Close other answers.
		$$(".faq-question", faqContainer).forEach(function (otherButton) {
		  otherButton.setAttribute("aria-expanded", "false");

		  const otherId = otherButton.getAttribute("aria-controls");
		  const otherAnswer = otherId ? getById(otherId) : null;

		  if (otherAnswer) {
			otherAnswer.hidden = true;
		  }
		});

		button.setAttribute(
		  "aria-expanded",
		  String(shouldOpen)
		);

		answer.hidden = !shouldOpen;
	  });

	  wrapper.appendChild(button);
	  wrapper.appendChild(answer);

	  faqContainer.appendChild(wrapper);
	});
	}

	// FAQ search.
	const faqSearch = getById("faq-search");

	if (faqSearch && faqContainer) {
	faqSearch.addEventListener("input", function () {
	  const query = this.value.trim().toLowerCase();

	  $$(":scope > div", faqContainer).forEach(function (item) {
		const matches = item.textContent
		  .toLowerCase()
		  .includes(query);

		item.hidden = !matches;

		if (!matches) {
		  const button = $(".faq-question", item);
		  const answer = $(".faq-answer", item);

		  if (button) {
			button.setAttribute("aria-expanded", "false");
		  }

		  if (answer) {
			answer.hidden = true;
		  }
		}
	  });

	  updateFaqArrowState();
	});
	}

	// FAQ collapsible header.
	const faqHeader = getById("faq-header");
	const faqContent = getById("faq-content");
	const faqIcon = getById("faq-toggle-icon");

	let faqExpanded = true;

	if (faqHeader && faqContent) {
	attachCollapsible(
	  faqHeader,
	  faqContent,
	  faqIcon,
	  () => faqExpanded,
	  (value) => {
		faqExpanded = value;
	  }
	);

	faqContent.style.maxHeight = faqContent.scrollHeight + "px";
	}

  // =====================================================
  // TOC / FAQ SCROLL CONTROLS
  // =====================================================

	const tocUp = getById("toc-up");
	const tocDown = getById("toc-down");

	function updateTocArrowState() {
	updateArrowState(tocList, tocUp, tocDown);
	}

	if (tocUp && tocList) {
	tocUp.addEventListener("click", function () {
	  scrollContainer(tocList, -1);
	});

	tocList.addEventListener("scroll", updateTocArrowState);
	}

	if (tocDown && tocList) {
	tocDown.addEventListener("click", function () {
	  scrollContainer(tocList, 1);
	});
	}

	const faqScroll = getById("faq-scroll");
	const faqUp = getById("faq-up");
	const faqDown = getById("faq-down");

	function updateFaqArrowState() {
	updateArrowState(faqScroll, faqUp, faqDown);
	}

	if (faqUp && faqScroll) {
	faqUp.addEventListener("click", function () {
	  scrollContainer(faqScroll, -1);
	});

	faqScroll.addEventListener("scroll", updateFaqArrowState);
	}

	if (faqDown && faqScroll) {
	faqDown.addEventListener("click", function () {
	  scrollContainer(faqScroll, 1);
	});
	}

	function updateFaqArrowStateAfterLayout() {
	if (faqScroll) {
	  faqScroll.style.overflowY = "auto";
	}

	updateFaqArrowState();
	}

  // =====================================================
  // ORIGINAL PUBLICATION CTA
  // =====================================================

	const fullLink = getById("bridge-full-link");

	if (fullLink) {
	if (originalUrl) {
	  fullLink.href = originalUrl;
	  fullLink.target = "_blank";
	  fullLink.rel = "noopener noreferrer";
	  fullLink.style.display = "inline-flex";
	} else {
	  fullLink.removeAttribute("href");
	  fullLink.removeAttribute("target");
	  fullLink.removeAttribute("rel");
	  fullLink.style.display = "none";
	}
	}

  // =====================================================
  // SEO METADATA
  // =====================================================

	document.title =
	`${articleTitle} | Article & Publication`;

	const description =
	article.description ||
	(Array.isArray(article.intro)
	  ? article.intro[0]
	  : article.intro) ||
	"";

	setMeta("meta-description", description);
	setMeta(
	"meta-keywords",
	(article.keywords || []).join(", ")
	);

	setMeta("og-title", articleTitle);
	setMeta("og-description", description);

	const imageUrl = resolveUrl(article.image);

	setMeta("og-image", imageUrl);

	const canonical = $("link[rel='canonical']");

	const canonicalUrl = article.slug
	? new URL(
	  `/thinking/${article.slug}.html`,
	  window.location.origin
	).href
	: window.location.href.split("#")[0];

	if (canonical) {
	canonical.href = canonicalUrl;
	}

	setMeta("og-url", canonicalUrl);
	setMeta("twitter-title", articleTitle);
	setMeta("twitter-description", description);
	setMeta("twitter-image", imageUrl);

  // =====================================================
  // ARTICLE STRUCTURED DATA
  // =====================================================

	const articleSchema = {
	"@context": "https://schema.org",
	"@type": "BlogPosting",
	"headline": articleTitle,
	"description": description,
	"author": {
	  "@type": "Person",
	  "name": author
	},
	"publisher": {
	  "@type": "Person",
	  "name": "Amit Kumar Shaw"
	},
	"mainEntityOfPage": {
	  "@type": "WebPage",
	  "@id": window.location.href.split("#")[0]
	},
	"url": window.location.href.split("#")[0],
	"keywords": (article.keywords || []).join(", ")
	};

	if (imageUrl) {
	articleSchema.image = imageUrl;
	}

	const isoReadingTime = convertToISOTime(article.readingTime);

	if (isoReadingTime) {
	articleSchema.timeRequired = isoReadingTime;
	}

	if (article.date) {
	articleSchema.datePublished = article.date;
	articleSchema.dateModified = article.date;
	}

	setSchema("article-schema", articleSchema);

  // =====================================================
  // FAQ STRUCTURED DATA
  // =====================================================

	if (faqs.length) {
	setSchema("faq-schema", {
	  "@context": "https://schema.org",
	  "@type": "FAQPage",
	  "mainEntity": faqs
		.filter((faq) => faq && faq.question)
		.map(function (faq) {
		  return {
			"@type": "Question",
			"name": faq.question,
			"acceptedAnswer": {
			  "@type": "Answer",
			  "text": faq.answer || ""
			}
		  };
		})
	});
	} else {
	setSchema("faq-schema", {});
	}


  // =====================================================
  // BREADCRUMB STRUCTURED DATA
  // =====================================================

  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": window.location.origin + "/"
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Thinking",
        "item": window.location.origin + "/thinking/"
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": articleTitle,
        "item": canonicalUrl
      }
    ]
  };

  setSchema("article-breadcrumb-schema", breadcrumb);


/* =====================================================
   RELATED ARTICLES
   Version 2 structure + Version 1 design and scoring
   ===================================================== */

	const relatedContainer = getById("related-list");


	/* HELPERS */

	function normalizeRelatedPath(path) {
	  if (typeof path !== "string" || !path.trim()) {
		return "";
	  }

	  const value = path.trim();

	  return value.startsWith("/") ? value : `/${value}`;
	}


	function getRelatedTags(item) {
	  return Array.isArray(item?.tags) ? item.tags : [];
	}


	function createRelatedElement(tag, className = "", text = "") {
	  const element = document.createElement(tag);

	  if (className) {
		element.className = className;
	  }

	  element.textContent = text;

	  return element;
	}


	/* CREATE RELATED ARTICLE CARD */

	function createRelatedCard(relatedArticle, index = 0) {
	  const item = relatedArticle || {};
	  const card = document.createElement("a");

	  /* Navigation: bridge → page → external link */

	  if (item.bridge) {
		card.href = normalizeRelatedPath(item.bridge);
	  } else if (item.page) {
		card.href = normalizeRelatedPath(item.page);
	  } else if (item.link) {
		try {
		  const resolved = new URL(
			resolveUrl(item.link),
			document.baseURI
		  );

		  if (
			resolved.protocol === "https:" ||
			resolved.protocol === "http:"
		  ) {
			card.href = resolved.href;
			card.target = "_blank";
			card.rel = "noopener noreferrer";
		  } else {
			card.href = "#";
		  }
		} catch {
		  card.href = "#";
		}
	  } else {
		card.href = "#";
	  }

	  /* Card */

	  card.className =
		"related-card group p-2 flex flex-col justify-between";

	  card.setAttribute("data-aos", "fade-up");
	  card.setAttribute(
		"data-aos-delay",
		String(100 + index * 100)
	  );

	  /* Image */

	  const imagePath = item.image
		? resolveUrl(`../${item.image.replace(/^\/+/, "")}`)
		: "";

	  if (imagePath) {
		const image = document.createElement("img");

		image.src = imagePath;
		image.alt = item.title || "Related article";
		image.loading = "lazy";
		image.decoding = "async";

		image.className =
		  "related-image w-full h-40 object-cover mb-5";

		image.addEventListener("error", function () {
		  image.remove();
		}, { once: true });

		card.appendChild(image);
	  }

	  /* Body */

	  const body = createRelatedElement("div", "related-body");

	  /* Metadata */

	  const meta = createRelatedElement(
		"div",
		"related-meta flex items-center justify-between gap-3 mb-4 min-w-0"
	  );

	  const category = createRelatedElement(
		"span",
		"related-category shrink-0",
		item.category || "Article"
	  );

	  meta.appendChild(category);

	  const tagsContainer = createRelatedElement(
		"div",
		"related-tags flex items-center justify-end gap-x-2 min-w-0 overflow-hidden"
	  );

	  getRelatedTags(item)
		.slice(0, 3)
		.forEach(function (tag, tagIndex) {
		  const tagLabel = createRelatedElement(
			"span",
			"related-tag whitespace-nowrap",
			`${tagIndex > 0 ? "· " : ""}${tag}`
		  );

		  tagsContainer.appendChild(tagLabel);
		});

	  meta.appendChild(tagsContainer);

	  /* Title */

	  const title = createRelatedElement(
		"h3",
		"mb-3 transition-colors",
		item.title || "Untitled article"
	  );

	  /* Description */

	  const description = createRelatedElement(
		"p",
		"related-description text-sm text-[var(--muted)] leading-7 line-clamp-3",
		item.description || ""
	  );

	  body.appendChild(meta);
	  body.appendChild(title);
	  body.appendChild(description);

	  card.appendChild(body);

	  /* Footer */

	  const footer = createRelatedElement(
		"div",
		"related-footer mt-6 pt-4 border-t border-[var(--line-light)] flex items-center justify-between gap-3"
	  );

	  const source = createRelatedElement(
		"span",
		"related-source font-mono text-[9px] text-[var(--muted-light)] uppercase tracking-[.06em]"
	  );

	  const sourceIcon = document.createElement("i");

	  sourceIcon.className = `${item.icon || "fas fa-link"} mr-2`;
	  sourceIcon.setAttribute("aria-hidden", "true");

	  source.appendChild(sourceIcon);
	  source.appendChild(
		document.createTextNode(item.source || "Amit Kumar Shaw")
	  );

	  const read = createRelatedElement(
		"span",
		"related-read text-xs font-semibold"
	  );

	  read.appendChild(document.createTextNode("Read "));

	  const arrow = createRelatedElement(
		"span",
		"related-arrow inline-block ml-1 transition-transform",
		"→"
	  );

	  read.appendChild(arrow);

	  footer.appendChild(source);
	  footer.appendChild(read);

	  card.appendChild(footer);

	  return card;
	}

	/* RELATED ARTICLE SCORING */

	if (relatedContainer) {
	  relatedContainer.replaceChildren();

	  const currentTags = getRelatedTags(article);
	  const currentCategory = article?.category;

	  const sourceArticles = Array.isArray(articleList)
		? articleList
		: [];

	  const relatedArticles = sourceArticles
		.filter(function (item) {
		  return item && item.id !== article?.id;
		})
		.map(function (item, originalIndex) {
		  let score = 0;

		  const itemTags = getRelatedTags(item);

		  // Matching category: +3 points

		  if (
			item.category &&
			item.category === currentCategory
		  ) {
			score += 3;
		  }

		  // Each shared tag: +2 points

		  currentTags.forEach(function (tag) {
			if (itemTags.includes(tag)) {
			  score += 2;
			}
		  });

		  // SAP overlap: +1 point

		  const hasSAP = function (tags) {
			return tags.some(function (tag) {
			  return typeof tag === "string" &&
				tag.includes("SAP");
			});
		  };

		  if (hasSAP(itemTags) && hasSAP(currentTags)) {
			score += 1;
		  }

		  return {
			article: item,
			score: score,
			originalIndex: originalIndex
		  };
		})
		.sort(function (a, b) {
		  return (
			b.score - a.score ||
			a.originalIndex - b.originalIndex
		  );
		})
		.slice(0, 3);

	  /* Render cards */

	  if (relatedArticles.length) {
		relatedArticles.forEach(function (entry, index) {
		  relatedContainer.appendChild(
			createRelatedCard(entry.article, index)
		  );
		});
	  } else {
		const emptyMessage = createRelatedElement(
		  "p",
		  "related-empty",
		  "More related articles will appear here as the journal grows."
		);

		relatedContainer.appendChild(emptyMessage);
	  }
	}

  // =====================================================
  // SCROLL PROGRESS
  // =====================================================

	const progressBar = getById("progress-bar");
	const articleContent = getById("article-content");
	const tocProgress = getById("toc-progress");

	let scrollTicking = false;

	function updateScrollProgress() {
	const scrollTop =
	  window.scrollY ||
	  document.documentElement.scrollTop;

	const scrollHeight =
	  document.documentElement.scrollHeight -
	  window.innerHeight;

	const pageProgress = scrollHeight > 0
	  ? Math.min(100, Math.max(0, (scrollTop / scrollHeight) * 100))
	  : 0;

	if (progressBar) {
	  progressBar.style.width = `${pageProgress}%`;
	}

	if (tocProgress && articleContent) {
	  const articleTop =
		articleContent.getBoundingClientRect().top + window.scrollY;

	  const articleHeight = articleContent.offsetHeight;
	  const availableHeight = Math.max(
		1,
		articleHeight - window.innerHeight
	  );

	  const articleProgress = Math.min(
		100,
		Math.max(
		  0,
		  ((scrollTop - articleTop) / availableHeight) * 100
		)
	  );

	  tocProgress.style.width = `${articleProgress}%`;
	}

	updateActiveToc();

	scrollTicking = false;
	}

	window.addEventListener("scroll", function () {
	if (scrollTicking) return;

	scrollTicking = true;

	window.requestAnimationFrame(updateScrollProgress);
	}, { passive: true });


  /* =====================================================
     FLOATING TOP
     ===================================================== */

	const floatingTop = getById("floating-top");

	if (floatingTop) {
	  function updateFloatingTop() {
		const show = window.scrollY > 400;

		// Move focus away before hiding the button.
		if (!show && document.activeElement === floatingTop) {
		  floatingTop.blur();
		}

		floatingTop.classList.toggle("opacity-0", !show);
		floatingTop.classList.toggle("pointer-events-none", !show);

		floatingTop.setAttribute("aria-hidden", String(!show));
		floatingTop.setAttribute("tabindex", show ? "0" : "-1");
	  }

	  floatingTop.addEventListener("click", function () {
		window.scrollTo({
		  top: 0,
		  behavior: window.matchMedia(
			"(prefers-reduced-motion: reduce)"
		  ).matches ? "auto" : "smooth"
		});
	  });

	  window.addEventListener("scroll", updateFloatingTop, {
		passive: true
	  });

	  updateFloatingTop();
	}


  // =====================================================
  // INITIALIZE COLLAPSIBLE CONTENT & AOS
  // =====================================================

	function refreshLayout() {
	if (faqContent && faqExpanded) {
	  faqContent.style.maxHeight =
		faqContent.scrollHeight + "px";
	}

	updateTocArrowState();
	updateFaqArrowStateAfterLayout();
	updateActiveToc();
	updateScrollProgress();
	}

	// Update the collapsible FAQ height when answers open.
	if (faqContainer) {
	faqContainer.addEventListener("click", function (event) {
	  if (!event.target.closest(".faq-question")) return;

	  window.requestAnimationFrame(function () {
		if (faqContent && faqExpanded) {
		  faqContent.style.maxHeight =
			faqContent.scrollHeight + "px";
		}

		updateFaqArrowStateAfterLayout();
	  });
	});
	}

	// Refresh dimensions after images and fonts have loaded.
	window.addEventListener("load", refreshLayout);
	window.addEventListener("resize", refreshLayout);

	if (document.fonts && document.fonts.ready) {
	document.fonts.ready.then(refreshLayout);
	}

	if (typeof AOS !== "undefined") {
	AOS.init({
	  once: true,
	  mirror: false,
	  duration: 700,
	  easing: "ease-out-cubic",
	  offset: 80
	});
	}

	refreshLayout();

	});