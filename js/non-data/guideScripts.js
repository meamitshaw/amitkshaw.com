document.addEventListener("DOMContentLoaded", function () {

  /* =====================================================
     HELPERS
     ===================================================== */

	function renderInlineText(text) {

	const fragment = document.createDocumentFragment();

	if (text === null || text === undefined) {
	  return fragment;
	}

	text = String(text);

	if (!text) {
	  return fragment;
	}

	const pattern = /(\*\*\*.+?\*\*\*|\*\*.+?\*\*|\*.+?\*)/g;
	const parts = text.split(pattern);

	parts.forEach(part => {

	  if (
		part.startsWith("***") &&
		part.endsWith("***") &&
		part.length >= 6
	  ) {

		const strong = document.createElement("strong");
		const italic = document.createElement("em");

		italic.textContent = part.slice(3, -3);

		strong.appendChild(italic);
		fragment.appendChild(strong);

	  }

	  else if (
		part.startsWith("**") &&
		part.endsWith("**") &&
		part.length >= 4
	  ) {

		const strong = document.createElement("strong");

		strong.textContent = part.slice(2, -2);

		fragment.appendChild(strong);

	  }

	  else if (
		part.startsWith("*") &&
		part.endsWith("*") &&
		part.length >= 2
	  ) {

		const italic = document.createElement("em");

		italic.textContent = part.slice(1, -1);

		fragment.appendChild(italic);

	  }

	  else {

		fragment.appendChild(
		  document.createTextNode(part)
		);

	  }

	});

	return fragment;
	}


  /* =====================================================
     CONTENT BLOCK RENDERER
     ===================================================== */

  function renderContentBlock(block, container) {

    if (!block || !block.type || !container) {
      return;
    }


    /* -----------------------------------------------------
       PARAGRAPH
       ----------------------------------------------------- */

	if (block.type === "paragraph") {
	  const p = document.createElement("p");

	  p.className =
		"article-paragraph mb-6 leading-relaxed";

	  p.appendChild(
		renderInlineText(block.text || "")
	  );

	  if (block.animate) {
		p.setAttribute("data-aos", "fade-up");
		p.setAttribute("data-aos-delay", "50");
	  }

	  container.appendChild(p);
	  return;
	}


    /* -----------------------------------------------------
       IMAGE
       ----------------------------------------------------- */

    if (block.type === "image") {

      const figure = document.createElement("figure");

      figure.className =
        "my-10 overflow-hidden border border-[var(--line-light)] bg-[var(--surface)]";

      const img = document.createElement("img");

      img.src =
        block.src ||
        block.image ||
        "";

      img.alt =
        block.alt ||
        "";

      img.className =
        "w-full h-auto";

      img.setAttribute("data-aos", "zoom-in-up");
      img.setAttribute("data-aos-duration", "700");
      img.setAttribute("data-aos-delay", "100");
      img.setAttribute("data-aos-easing", "ease-out-cubic");
      img.setAttribute("data-aos-anchor-placement", "top-bottom");

      figure.appendChild(img);

      container.appendChild(figure);

      return;
    }


    /* -----------------------------------------------------
       QUOTE
       ----------------------------------------------------- */

    if (block.type === "quote") {

      const quote =
        document.createElement("blockquote");

      quote.className =
        "article-quote";

      quote.setAttribute(
        "data-aos",
        "fade-up"
      );

      quote.appendChild(
        renderInlineText(block.text || "")
      );

      container.appendChild(quote);

      return;
    }


	/* -----------------------------------------------------
	   CALLOUT
	   ----------------------------------------------------- */

	if (block.type === "callout") {

	  // Variant configuration
	  const variants = {

		insight: {
		  icon: "fa-lightbulb",
		  className: "article-callout--insight"
		},

		architecture: {
		  icon: "fa-diagram-project",
		  className: "article-callout--architecture"
		},

		warning: {
		  icon: "fa-triangle-exclamation",
		  className: "article-callout--warning"
		},

		ai: {
		  icon: "fa-brain",
		  className: "article-callout--ai"
		},

		strategy: {
		  icon: "fa-chart-line",
		  className: "article-callout--strategy"
		},

		quote: {
		  icon: "fa-quote-left",
		  className: "article-callout--quote"
		}

	  };

	  const config =
		variants[block.variant] || variants.insight;


	  // Wrapper
	  const callout =
		document.createElement("div");

	  callout.className =
		`article-callout ${config.className}`;

	  callout.setAttribute(
		"data-aos",
		"fade-up"
	  );


	  // Main row
	  const row =
		document.createElement("div");

	  row.className =
		"relative z-10 flex items-start gap-4";


	  // Icon container
	  const iconBox =
		document.createElement("div");

	  iconBox.className =
		"article-callout-icon";


	  const icon =
		document.createElement("i");

	  icon.className =
		`fas ${config.icon}`;

	  iconBox.appendChild(icon);


	  // Content
	  const content =
		document.createElement("div");

	  content.className =
		"flex-1";


	  const p =
		document.createElement("p");

	  p.appendChild(
		renderInlineText(block.text || "")
	  );


	  content.appendChild(p);

	  row.appendChild(iconBox);
	  row.appendChild(content);

	  callout.appendChild(row);

	  container.appendChild(callout);

	  return;
	}


    /* -----------------------------------------------------
       TABLE
       ----------------------------------------------------- */

    if (block.type === "table") {

      const data =
        Array.isArray(block.data)
          ? block.data
          : [];


      if (!data.length) {
        return;
      }


      const columnCount =
        Number(block.columns) ||
        data[0].length;


      const rowCount =
        Number(block.rows) ||
        data.length;


	  // Validate expected row count against actual data.
	  if (data.length !== rowCount) {

		console.warn(
		  `Table row mismatch. Expected ${rowCount}, received ${data.length}.`
		);

	  }

	  // Validate each row's structure and column count.
	  data.forEach((row, rowIndex) => {

		if (
		  !Array.isArray(row) ||
		  row.length !== columnCount
		) {

		  console.warn(
			`Table column mismatch in row ${rowIndex + 1}. Expected ${columnCount} columns.`
		  );

		}

	  });


      const wrapper =
        document.createElement("div");

      wrapper.className =
        "article-table";

      wrapper.setAttribute(
        "data-aos",
        "fade-up"
      );


      const table =
        document.createElement("table");


      data
        .slice(0, rowCount)
        .forEach((row, rowIndex) => {

          const tr =
            document.createElement("tr");


          for (
            let columnIndex = 0;
            columnIndex < columnCount;
            columnIndex++
          ) {

            const value =
              row?.[columnIndex] ?? "";


            const cell =
              rowIndex === 0
                ? document.createElement("th")
                : document.createElement("td");


            if (
              typeof value === "string"
            ) {

              cell.appendChild(
                renderInlineText(value)
              );

            }

            else {

              cell.textContent =
                String(value);

            }


            tr.appendChild(cell);

          }


          table.appendChild(tr);

        });


      wrapper.appendChild(table);

      container.appendChild(wrapper);

      return;
    }


    /* -----------------------------------------------------
       LIST
       ----------------------------------------------------- */

	if (block.type === "list") {

	  const list =
		document.createElement(
		  block.style === "number"
			? "ol"
			: "ul"
		);

	  list.className =
		block.style === "number"
		  ? "pl-7 mb-7 space-y-3 list-decimal"
		  : "pl-7 mb-7 space-y-3 list-disc";

	  list.setAttribute(
		"data-aos",
		"fade-up"
	  );

	  (Array.isArray(block.items) ? block.items : [])
		.forEach(item => {

		  const li =
			document.createElement("li");

		  // STRING ITEM //

		  if (typeof item === "string") {

			li.appendChild(
			  renderInlineText(item)
			);

		  }		

		  // OBJECT ITEM //
		  
		  else if (
			typeof item === "object" &&
			item !== null &&
			!Array.isArray(item)
		  ) {

			// Main item text
			if (item.text != null && item.text !== "") {

			  const title =
				document.createElement("div");

			  title.className =
				"font-semibold text-[var(--ink)] mb-1";

			  title.appendChild(
				renderInlineText(String(item.text))
			  );

			  li.appendChild(title);

			}
			else if (
			  Array.isArray(item.subItems) &&
			  item.subItems.length
			) {

			  // Avoid an empty bullet for content-only items.
			  li.classList.add("list-none");

			}

			// RECURSIVE SUB-ITEMS //

			if (
			  Array.isArray(item.subItems) &&
			  item.subItems.length
			) {

			  const subContainer =
				document.createElement("div");

			  subContainer.className =
				"mt-3 space-y-3";

			  item.subItems.forEach(subItem => {

				// Plain text sub-item
				if (typeof subItem === "string") {

				  const p =
					document.createElement("p");

				  p.appendChild(
					renderInlineText(subItem)
				  );

				  subContainer.appendChild(p);

				  return;

				}

				// Object-based block: delegate to the
				// central renderer to support nested types.
				if (
				  typeof subItem === "object" &&
				  subItem !== null &&
				  !Array.isArray(subItem)
				) {

				  renderContentBlock(
					subItem,
					subContainer
				  );

				}

			  });

			  li.appendChild(subContainer);

			}

		  }

		  list.appendChild(li);

		});

	  container.appendChild(list);

	  return;
	}

	// UNKNOWN CONTENT TYPE //

	console.warn(
	  "Unknown content block type:",
	  block.type
	);
	
  }


	/* =====================================================
	   RENDER MULTIPLE CONTENT BLOCKS
	   ===================================================== */

	function renderContentBlocks(container, blocks = []) {

	  if (!container || !Array.isArray(blocks)) {
		return;
	  }

	  blocks.forEach(block => {
		renderContentBlock(block, container);
	  });

	}

  /* =====================================================
     SECTION ICONS
     ===================================================== */

  function getSectionIcon(title) {

    const map = {

      "Key Highlights": "fa-lightbulb",
      "Architecture Overview": "fa-diagram-project",
      "Process Flow": "fa-diagram-project",
      "Practical Implementation Insights": "fa-gears",
      "Proposed Solution Architecture": "fa-gears",
      "When Should You Use?": "fa-check-circle",
      "What Vertex Tax Solution Does": "fa-chart-bar",
      "How Integration Works": "fa-arrows-rotate",
      "What Real-Time Processing Means in SAP FI-CA": "fa-bolt",
      "Why It Matters": "fa-chart-line",
      "Why Equipment Integration Matters for Architects": "fa-puzzle-piece",
      "How SAP BRIM Integration Enhances Credit Control": "fa-shield",
      "Business Benefits": "fa-trophy",
      "Optimize Your Subscription Architecture": "fa-gears",
      "How SAP S/4HANA Transforms Tax Operations": "fa-globe",
      "Invoice Adjustment Request and Tax Compliance": "fa-file-invoice-dollar",
      "How SAP RAR Supports IFRS 15": "fa-gears",
      "Digital Business Models Meet Quote-to-Cash (Q2C)": "fa-rocket",
      "Why Monetization Strategy Needs Technology Alignment": "fa-chart-bar",
      "How SAP BRIM Evolved": "fa-layer-group",
      "SAP BRIM in the S/4HANA Era": "fa-rocket",
      "Limitations in Vendor Invoice Processing": "fa-triangle-exclamation",
      "Why This Problem Is More Complex Than It Appears": "fa-puzzle-piece",
      "From Vision to Reality with SAP BTP and AI": "fa-rocket",
      "Beyond Financial Posting: The Future of Intelligent Reconciliation": "fa-layer-group",
      "Architectural Principles and Business Considerations": "fa-chess-knight",
      "From SAP Documentation to Architecture": "fa-graduation-cap",
      "The Business Problem": "fa-puzzle-piece",
      "One Subscription, Multiple Representations": "fa-layer-group",
      "Cross-Catalog Mapping As The Bridge": "fa-link",
      "From Technical Entitlement To Service Activation": "fa-toggle-on",
      "What If We Didn't Use An External Object?": "fa-link-slash",
      "What Would I Do Differently Today?": "fa-route",
      "The Bigger Architectural Pattern": "fa-globe",
      "Conclusion: Translating Intent Into Execution": "fa-lightbulb",
      "Design Time Vs. Runtime": "fa-magnifying-glass-chart",
      "The Shift in Mental Model": "fa-arrows-rotate",
      "Learn More": "fa-link"

    };

    return map[title] || "fa-circle";
  }




  /* =====================================================
     SCROLL HELPERS
     ===================================================== */

	function scrollContainer(container, direction) {
	  if (!container) return;

	  const distance = Math.max(
		120,
		Math.round(container.clientHeight * 0.7)
	  );

	  const reduceMotion = window.matchMedia(
		"(prefers-reduced-motion: reduce)"
	  ).matches;

	  container.scrollBy({
		top: distance * direction,
		behavior: reduceMotion ? "auto" : "smooth"
	  });
	}

	function updateArrowState(container, upBtn, downBtn) {
	  if (!container) return;

	  const maxScroll =
		container.scrollHeight - container.clientHeight;

	  const canScroll = maxScroll > 2;

	  if (upBtn) {
		const atTop = container.scrollTop <= 2;

		upBtn.disabled = !canScroll || atTop;

		upBtn.classList.toggle(
		  "opacity-30",
		  !canScroll || atTop
		);
	  }

	  if (downBtn) {
		const atBottom =
		  container.scrollTop >= maxScroll - 2;

		downBtn.disabled = !canScroll || atBottom;

		downBtn.classList.toggle(
		  "opacity-30",
		  !canScroll || atBottom
		);
	  }
	}


  /* =====================================================
     ARTICLE LOOKUP
     ===================================================== */

  const currentFile =
    window.location.pathname
      .split("/")
      .pop()
      .split("?")[0];


  const article =
    articles.find(
      a =>
        a.page &&
        a.page.endsWith(currentFile)
    );


  if (!article) {
    return;
  }

/* =====================================================
   STRUCTURED DATA HELPER
   ===================================================== */

function addStructuredData(id, data) {
  let script = document.getElementById(id);

  if (!script) {
    script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = id;
    document.head.appendChild(script);
  }

  script.textContent = JSON.stringify(data);
}


  /* =====================================================
     BREADCRUMB
     ===================================================== */

  document
    .getElementById("breadcrumb-title")
    .innerText =
      article.title;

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
		  "item": `${window.location.origin}/thinking/`
		},
		{
		  "@type": "ListItem",
		  "position": 3,
		  "name": article.title,
		  "item": window.location.href.split("#")[0]
		}
	  ]
	};

	addStructuredData(
	  "guide-breadcrumb-schema",
	  breadcrumb
	);

  /* =====================================================
     HERO
     ===================================================== */

  const heroSection =
    document.getElementById("hero-section");


  if (article.hero) {

    if (article.hero.image) {

      document
        .getElementById("hero-bg")
        .style.backgroundImage =
          `url('${article.hero.image}')`;

    }


    document
      .getElementById("hero-category")
      .innerText =
        article.category || "";


    document
      .getElementById("hero-eyebrow")
      .innerText =
        article.hero.eyebrow || "";


    document
      .getElementById("hero-title")
      .innerText =
        article.title;


    document
      .getElementById("hero-subtitle")
      .innerText =
        article.subtitle ||
        article.description ||
        "";


    document
      .getElementById("hero-reading-time")
      .innerText =
        article.readingTime || "";


    document
      .getElementById("hero-date")
      .innerText =
        article.date || "";


    document
      .getElementById("hero-source")
      .innerText =
        `${article.source || ""} · ${article.author || ""}`;


    const heroTags =
      document.getElementById("hero-tags");


    (article.tags || []).forEach(tag => {

      const span =
        document.createElement("span");

      span.className =
        `hero-tag`;

      span.innerText =
        tag;

      heroTags.appendChild(span);

    });

  }

  else {

    heroSection.style.display =
      "none";

  }


  /* =====================================================
     INTRO
     ===================================================== */

  const introContainer =
    document.getElementById("blog-intro");


  if (Array.isArray(article.intro)) {

    article.intro.forEach(item => {

      if (typeof item === "string") {

        renderContentBlock(
          {
            type: "paragraph",
            text: item
          },
          introContainer
        );

      }

      else if (
        typeof item === "object" &&
        item !== null
      ) {

        renderContentBlock(
          item,
          introContainer
        );

      }

    });

  }

  else if (
    typeof article.intro === "object" &&
    article.intro !== null
  ) {

    renderContentBlock(
      article.intro,
      introContainer
    );

  }

  else {

    renderContentBlock(
      {
        type: "paragraph",
        text:
          article.intro ||
          article.description ||
          ""
      },
      introContainer
    );

  }


  /* =====================================================
     ARTICLE SECTIONS
     ===================================================== */

  const container =
    document.getElementById(
      "blog-sections"
    );


  (article.sections || [])
    .forEach(sec => {

      if (sec.title) {

		const baseId = String(sec.title || "")
		  .normalize("NFKD")
		  .replace(/[\u0300-\u036f]/g, "")
		  .toLowerCase()
		  .replace(/[^a-z0-9]+/g, "-")
		  .replace(/^-|-+$/g, "") || "section";

		let sectionId = baseId;
		let suffix = 2;

		while (document.getElementById(sectionId)) {
		  sectionId = `${baseId}-${suffix++}`;
		}

		const h2 = document.createElement("h2");
		h2.id = sectionId;


        h2.setAttribute(
          "data-aos",
          "fade-up"
        );


        const span =
          document.createElement("span");

        span.innerText =
          sec.title;


        h2.appendChild(span);

        container.appendChild(h2);

      }


      if (sec.image) {

        const img =
          document.createElement("img");

        img.src =
          sec.image;

        img.alt =
          sec.title || "";

        img.className =
          "mb-8 border border-[var(--line-light)]";

        img.setAttribute(
          "data-aos",
          "zoom-in-up"
        );

        img.setAttribute(
          "data-aos-duration",
          "700"
        );

        container.appendChild(img);

      }


      if (sec.content) {

        if (Array.isArray(sec.content)) {

          sec.content.forEach(
            (block, index) => {

              if (!block) return;


              renderContentBlock(
                block,
                container
              );

            }
          );

        }

        else {

          renderContentBlock(
            {
              type: "paragraph",
              text: sec.content,
			  animate: true
            },
            container
          );

        }

      }


      if (sec.list) {

        renderContentBlock(
          {
            type: "list",
            items: sec.list
          },
          container
        );

      }

    });


  /* =====================================================
     TABLE OF CONTENTS
     ===================================================== */

	const tocList = document.getElementById("toc-list");
	const tocContent = document.getElementById("toc-content");
	const tocHeader = document.getElementById("toc-header");
	const tocIcon = document.getElementById("toc-toggle-icon");
	const tocProgress = document.getElementById("toc-progress");

	const articleContainer =
	  document.getElementById("blog-sections");

	const tocUp = document.getElementById("toc-up");
	const tocDown = document.getElementById("toc-down");

	let headings = [];
	let tocExpanded = true;

	function getUniqueHeadingId(heading) {
	  const baseId = heading.id.trim() ||
		heading.textContent.trim()
		  .normalize("NFKD")
		  .replace(/[\u0300-\u036f]/g, "")
		  .toLowerCase()
		  .replace(/[^a-z0-9]+/g, "-")
		  .replace(/^-|-$/g, "") ||
		"section";

	  let candidate = baseId;
	  let suffix = 2;

	  while (
		document.querySelectorAll(
		  `[id="${CSS.escape(candidate)}"]`
		).length > 1 ||
		(
		  document.getElementById(candidate) &&
		  document.getElementById(candidate) !== heading
		)
	  ) {
		candidate = `${baseId}-${suffix++}`;
	  }

	  heading.id = candidate;
	  return candidate;
	}

	function setupTocArrows() {
	  if (!tocList) return;

	  if (tocUp) {
		tocUp.addEventListener("click", () => {
		  scrollContainer(tocList, -1);
		});
	  }

	  if (tocDown) {
		tocDown.addEventListener("click", () => {
		  scrollContainer(tocList, 1);
		});
	  }

	  tocList.addEventListener("scroll", () => {
		updateArrowState(tocList, tocUp, tocDown);
	  }, { passive: true });
	}

	if (articleContainer && tocList) {
	  headings = Array.from(
		articleContainer.querySelectorAll("h2")
	  );

	  tocList.replaceChildren();

	  headings.forEach(heading => {
		const id = getUniqueHeadingId(heading);

		const link = document.createElement("a");
		link.href = `#${id}`;
		link.dataset.target = id;
		link.textContent = heading.textContent.trim();
		link.className = "block px-3 py-2 rounded-md";

		tocList.appendChild(link);
	  });
	}

	function updateActiveToc() {
	  if (!headings.length || !tocList) return;

	  let activeHeading = null;

	  headings.forEach(heading => {
		if (heading.getBoundingClientRect().top <= 150) {
		  activeHeading = heading;
		}
	  });

	  if (!activeHeading) {
		activeHeading = headings[0];
	  }

	  tocList.querySelectorAll("a[data-target]")
		.forEach(link => {
		  const active =
			link.dataset.target === activeHeading.id;

		  link.classList.toggle("active", active);

		  if (active) {
			link.setAttribute("aria-current", "location");
		  } else {
			link.removeAttribute("aria-current");
		  }
		});
	}

	function updateTocProgress() {
	  if (!tocProgress || !articleContainer) return;

	  const rect = articleContainer.getBoundingClientRect();
	  const articleTop = window.scrollY + rect.top;
	  const availableScroll =
		articleContainer.scrollHeight - window.innerHeight;

	  let progress = 0;

	  if (availableScroll > 0) {
		progress =
		  ((window.scrollY - articleTop) / availableScroll) * 100;
	  } else if (window.scrollY >= articleTop) {
		progress = 100;
	  }

	  progress = Math.max(0, Math.min(100, progress));

	  tocProgress.style.width = `${progress}%`;
	  tocProgress.setAttribute(
		"aria-valuenow",
		String(Math.round(progress))
	  );
	}

	let tocScrollFrame = 0;

	function handleTocScroll() {
	  if (tocScrollFrame) return;

	  tocScrollFrame = requestAnimationFrame(() => {
		tocScrollFrame = 0;
		updateActiveToc();
		updateTocProgress();
	  });
	}

	if (tocList) {
	  tocList.addEventListener("click", event => {
		const link = event.target.closest("a[data-target]");

		if (!link || !tocList.contains(link)) return;

		const target =
		  document.getElementById(link.dataset.target);

		if (!target) return;

		event.preventDefault();

		const reduceMotion = window.matchMedia(
		  "(prefers-reduced-motion: reduce)"
		).matches;

		target.scrollIntoView({
		  behavior: reduceMotion ? "auto" : "smooth",
		  block: "start"
		});

		history.replaceState(
		  null,
		  "",
		  `#${encodeURIComponent(target.id)}`
		);

		updateActiveToc();
	  });
	}

	if (tocHeader && tocContent) {
	  tocHeader.setAttribute("aria-expanded", "true");

	  if (tocIcon) {
		tocIcon.classList.add(
		  "transform",
		  "transition-transform",
		  "duration-300",
		  "rotate-180"
		);
	  }

	  tocContent.style.overflow = "hidden";

	  function refreshTocHeight() {
		tocContent.style.maxHeight = tocExpanded
		  ? `${tocContent.scrollHeight}px`
		  : "0px";
	  }

	  tocHeader.addEventListener("click", () => {
		tocExpanded = !tocExpanded;

		tocHeader.setAttribute(
		  "aria-expanded",
		  String(tocExpanded)
		);

		if (tocIcon) {
		  tocIcon.classList.toggle("rotate-180", tocExpanded);
		}

		refreshTocHeight();
	  });

	  refreshTocHeight();

	  window.addEventListener("resize", refreshTocHeight);
	}

	setupTocArrows();

	window.addEventListener("scroll", handleTocScroll, {
	  passive: true
	});

	window.addEventListener("resize", () => {
	  handleTocScroll();
	  updateArrowState(tocList, tocUp, tocDown);
	});

	updateActiveToc();
	updateTocProgress();
	updateArrowState(tocList, tocUp, tocDown);


  /* =====================================================
     FAQ
     ===================================================== */

	const faqWrapper = document.getElementById("faq-wrapper");
	const faqContainer = document.getElementById("faq-items");
	const faqSearch = document.getElementById("faq-search");

	const faqHeader = document.getElementById("faq-header");
	const faqContent = document.getElementById("faq-content");
	const faqIcon = document.getElementById("faq-toggle-icon");

	const faqScrollEl = document.getElementById("faq-scroll");
	const faqUp = document.getElementById("faq-up");
	const faqDown = document.getElementById("faq-down");

	const faqs = Array.isArray(article.faq)
	  ? article.faq
	  : [];

	let faqExpanded = true;

	function refreshFaqHeight() {
	  if (!faqContent) return;

	  faqContent.style.overflow = "hidden";
	  faqContent.style.maxHeight = faqExpanded
		? `${faqContent.scrollHeight}px`
		: "0px";
	}

	function updateFaqArrows() {
	  updateArrowState(faqScrollEl, faqUp, faqDown);
	}

	function closeAllFaqs() {
	  if (!faqContainer) return;

	  faqContainer.querySelectorAll(".faq-question")
		.forEach(button => {
		  button.setAttribute("aria-expanded", "false");

		  const answerId = button.getAttribute("aria-controls");
		  const answer = answerId
			? document.getElementById(answerId)
			: null;

		  if (answer) answer.hidden = true;
		});
	}

	if (faqContainer) {
	  faqContainer.replaceChildren();

	  faqs.forEach((faq, index) => {
		if (!faq || !String(faq.question || "").trim()) {
		  return;
		}

		const item = document.createElement("div");
		item.className = "faq-item space-y-2";

		const answerId = `faq-answer-${index}`;

		const button = document.createElement("button");
		button.type = "button";
		button.className =
		  "faq-question w-full text-left py-3 px-4 rounded-lg text-sm leading-6";
		button.textContent =
		  `${index + 1}. ${String(faq.question).trim()}`;

		button.setAttribute("aria-expanded", "false");
		button.setAttribute("aria-controls", answerId);

		const answer = document.createElement("p");
		answer.id = answerId;
		answer.className =
		  "faq-answer hidden px-4 text-sm leading-7";
		answer.textContent = String(faq.answer || "");
		answer.hidden = true;

		button.addEventListener("click", () => {
		  const shouldOpen =
			button.getAttribute("aria-expanded") !== "true";

		  closeAllFaqs();

		  if (shouldOpen) {
			button.setAttribute("aria-expanded", "true");
			answer.hidden = false;
			answer.classList.remove("hidden");
		  } else {
			answer.classList.add("hidden");
		  }

		  refreshFaqHeight();
		  updateFaqArrows();
		});

		item.append(button, answer);
		faqContainer.appendChild(item);
	  });
	}

	const hasFaqs = Boolean(
	  faqContainer &&
	  faqContainer.querySelector(".faq-question")
	);

	if (faqWrapper) {
	  faqWrapper.hidden = !hasFaqs;

	  if (!hasFaqs) {
		faqWrapper.style.display = "none";
	  }
	}

	if (hasFaqs && faqHeader && faqContent) {
	  faqHeader.setAttribute("aria-expanded", "true");

	  if (faqIcon) {
		faqIcon.classList.add(
		  "transform",
		  "transition-transform",
		  "duration-300",
		  "rotate-180"
		);
	  }

	  faqHeader.addEventListener("click", () => {
		faqExpanded = !faqExpanded;

		faqHeader.setAttribute(
		  "aria-expanded",
		  String(faqExpanded)
		);

		if (faqIcon) {
		  faqIcon.classList.toggle("rotate-180", faqExpanded);
		}

		refreshFaqHeight();
	  });

	  refreshFaqHeight();
	}

	if (faqSearch && faqContainer) {
	  faqSearch.addEventListener("input", function () {
		const query = this.value.trim().toLowerCase();

		faqContainer.querySelectorAll(".faq-item")
		  .forEach(item => {
			const matches =
			  item.textContent.toLowerCase().includes(query);

			item.hidden = !matches;

			if (!matches) {
			  const button = item.querySelector(".faq-question");
			  const answer = item.querySelector(".faq-answer");

			  if (button) {
				button.setAttribute("aria-expanded", "false");
			  }

			  if (answer) {
				answer.hidden = true;
				answer.classList.add("hidden");
			  }
			}
		  });

		refreshFaqHeight();
		updateFaqArrows();
	  });
	}

	if (faqScrollEl) {
	  if (faqUp) {
		faqUp.addEventListener("click", () => {
		  scrollContainer(faqScrollEl, -1);
		});
	  }

	  if (faqDown) {
		faqDown.addEventListener("click", () => {
		  scrollContainer(faqScrollEl, 1);
		});
	  }

	  faqScrollEl.addEventListener("scroll", updateFaqArrows, {
		passive: true
	  });
	}

	window.addEventListener("resize", () => {
	  refreshFaqHeight();
	  updateFaqArrows();
	});

	updateFaqArrows();


  /* =====================================================
     SEO / SOCIAL
     ===================================================== */

  document.title =
    `${article.title} | ${article.category} Guide`;


  const pageDescription =
    article.description ||
    (
      Array.isArray(article.intro)
        ? article.intro[0]
        : article.intro
    ) ||
    "";


  const pageUrl =
    article.slug
      ? `${window.location.origin}/thinking/${article.slug}.html`
      : window.location.href;


  const imageUrl =
    new URL(
      article.image,
      window.location.origin
    ).href;


  document
    .getElementById("meta-description")
    .content =
    pageDescription;


  document
    .getElementById("meta-keywords")
    .content =
    (article.keywords || [])
      .join(", ");


  document
    .getElementById("og-title")
    .content =
    article.title;


  document
    .getElementById("og-description")
    .content =
    pageDescription;


  document
    .getElementById("og-image")
    .content =
    imageUrl;


  document
    .getElementById("og-url")
    .content =
    pageUrl;


  document
    .getElementById("twitter-title")
    .content =
    article.title;


  document
    .getElementById("twitter-description")
    .content =
    pageDescription;


  document
    .getElementById("twitter-image")
    .content =
    imageUrl;


  document
    .querySelector(
      'link[rel="canonical"]'
    )
    .setAttribute(
      "href",
      pageUrl
    );


  /* =====================================================
     DISCUSSION CTA
     ===================================================== */

  const discussionBtn =
    document.getElementById(
      "discussion-email"
    );


  if (
    discussionBtn &&
    article.title
  ) {

    discussionBtn.href =
      `mailto:contact@amitkshaw.com?subject=${encodeURIComponent(
        `Discussion on ${article.title}`
      )}`;

  }


  /* =====================================================
     ARTICLE SCHEMA
     ===================================================== */

  function convertToISOTime(
    readingTime
  ) {

    if (!readingTime) {
      return null;
    }

    const mins =
      parseInt(readingTime);

    return `PT${mins}M`;

  }


  document
    .getElementById(
      "article-schema"
    )
    .textContent =
    JSON.stringify({

      "@context":
        "https://schema.org",

      "@type":
        "BlogPosting",

      "headline":
        article.title,

      "description":
        article.description,

      "image":
        imageUrl,

      "author": {
        "@type":
          "Person",
        "name":
          article.author ||
          "Amit Kumar Shaw"
      },

      "publisher": {
        "@type":
          "Organization",
        "name":
          "Amit Kumar Shaw"
      },

      "mainEntityOfPage": {
        "@type":
          "WebPage",
        "@id":
          window.location.href
      },

      "url":
        window.location.href,

      "keywords":
        (article.keywords || [])
          .join(", "),

      "timeRequired":
        convertToISOTime(
          article.readingTime
        ),

      "datePublished":
        article.date,

      "dateModified":
        article.date

    });


  /* =====================================================
     FAQ SCHEMA
     ===================================================== */

  if (faqs.length) {

    document
      .getElementById(
        "faq-schema"
      )
      .textContent =
      JSON.stringify({

        "@context":
          "https://schema.org",

        "@type":
          "FAQPage",

        "mainEntity":
          faqs.map(f => ({

            "@type":
              "Question",

            "name":
              f.question,

            "acceptedAnswer": {

              "@type":
                "Answer",

              "text":
                f.answer

            }

          }))

      });

  }


  /* =====================================================
     RELATED ARTICLES
     ===================================================== */

	/* URL HELPERS */

	function normalizeInternalPath(path) {
	  if (typeof path !== "string" || !path.trim()) {
		return "";
	  }

	  const value = path.trim();

	  return value.startsWith("/")
		? value
		: `/${value}`;
	}


	function resolveRelatedImageUrl(path) {
	  if (typeof path !== "string" || !path.trim()) {
		return "";
	  }

	  const value = path.trim();

	  // Preserve absolute HTTP(S) image URLs.
	  if (/^https?:\/\//i.test(value)) {
		return value;
	  }

	  // Preserve root-relative and already-relative paths.
	  if (value.startsWith("/") || value.startsWith("../")) {
		return value;
	  }

	  // Preserve Version 1's existing asset path convention.
	  return `../${value.replace(/^\.\/+/, "")}`;
	}


	/* CREATE RELATED ARTICLE CARD */

	function createRelatedCard(articleItem, index = 0) {
	  const item = articleItem || {};

	  const delay = 100 + index * 100;

	  const card = document.createElement("a");

	  /* Navigation */

	  if (item.bridge) {
		card.href = normalizeInternalPath(item.bridge);
	  } else if (item.page) {
		card.href = normalizeInternalPath(item.page);
	  } else if (item.link) {
		let externalUrl = "";

		try {
		  const parsedUrl = new URL(
			item.link,
			document.baseURI
		  );

		  if (
			parsedUrl.protocol === "https:" ||
			parsedUrl.protocol === "http:"
		  ) {
			externalUrl = parsedUrl.href;
		  }
		} catch {
		  // Leave the destination empty if the URL is invalid.
		}

		if (externalUrl) {
		  card.href = externalUrl;
		  card.target = "_blank";
		  card.rel = "noopener noreferrer";
		} else {
		  card.href = "#";
		}
	  } else {
		card.href = "#";
	  }

	  /* Card styling */

	  card.className =
		"related-card group p-2 flex flex-col justify-between";

	  card.setAttribute("data-aos", "fade-up");

	  card.setAttribute("data-aos-delay", String(delay));

	  /* Image */

	  const image = document.createElement("img");

	  const imageUrl = resolveRelatedImageUrl(item.image);

	  if (imageUrl) {
		image.src = imageUrl;
	  }

	  image.alt = item.title || "Related article";
	  image.loading = "lazy";
	  image.decoding = "async";

	  image.className =
		"w-full h-40 object-cover mb-5";

	  if (imageUrl) {
		card.appendChild(image);
	  }

	  /* Body */

	  const body = document.createElement("div");

	  /* Metadata */

	  const meta = document.createElement("div");

	  meta.className =
		"flex items-center justify-between gap-3 mb-4 min-w-0";

	  // Category

	  const category = document.createElement("span");

	  category.className =
		"related-category shrink-0 text-[9px] font-medium " +
		"px-2.5 py-1 rounded-full uppercase tracking-[.08em]";

	  category.textContent = item.category || "Article";

	  meta.appendChild(category);

	  // Tags

	  const tagsContainer = document.createElement("div");

	  tagsContainer.className =
		"flex items-center justify-end gap-x-2 min-w-0 overflow-hidden";

	  const tags = Array.isArray(item.tags)
		? item.tags
		: [];

	  tags.slice(0, 3).forEach((tag, tagIndex) => {
		const tagLabel = document.createElement("span");

		tagLabel.className =
		  "related-tag text-[10px] whitespace-nowrap";

		tagLabel.textContent =
		  `${tagIndex > 0 ? "· " : ""}${tag}`;

		tagsContainer.appendChild(tagLabel);
	  });

	  meta.appendChild(tagsContainer);

	  /* Title */

	  const title = document.createElement("h3");

	  title.className = "mb-3 transition-colors";

	  title.textContent =
		item.title || "Untitled article";

	  /* Description */

	  const description = document.createElement("p");

	  description.className =
		"text-sm text-[var(--muted)] leading-7 line-clamp-3";

	  description.textContent =
		item.description || "";

	  body.appendChild(meta);
	  body.appendChild(title);
	  body.appendChild(description);

	  card.appendChild(body);

	  /* Footer */

	  const footer = document.createElement("div");

	  footer.className =
		"mt-6 pt-4 border-t border-[var(--line-light)] " +
		"flex items-center justify-between gap-3";

	  // Source

	  const source = document.createElement("span");

	  source.className =
		"font-mono text-[9px] text-[var(--muted-light)] " +
		"uppercase tracking-[.06em]";

	  const sourceIcon = document.createElement("i");

	  sourceIcon.className =
		`${item.icon || "fas fa-link"} mr-2`;

	  sourceIcon.setAttribute("aria-hidden", "true");

	  source.appendChild(sourceIcon);

	  source.appendChild(
		document.createTextNode(
		  item.source || "Amit Kumar Shaw"
		)
	  );

	  // Read link

	  const read = document.createElement("span");

	  read.className =
		"text-xs font-semibold text-[var(--accent-dark)]";

	  read.appendChild(
		document.createTextNode("Read ")
	  );

	  const arrow = document.createElement("span");

	  arrow.className =
		"inline-block ml-1 transition-transform " +
		"group-hover:translate-x-1";

	  arrow.textContent = "→";

	  read.appendChild(arrow);

	  footer.appendChild(source);
	  footer.appendChild(read);

	  card.appendChild(footer);

	  return card;
	}


	/* -----------------------------------------------------
	   RENDER RELATED ARTICLES
	   ----------------------------------------------------- */

	const relatedContainer =
	  document.getElementById("related-list");

	if (relatedContainer) {
	  relatedContainer.replaceChildren();

	  const currentTags = Array.isArray(article?.tags)
		? article.tags
		: [];

	  const currentCategory = article?.category;

	  const relatedArticles = (
		Array.isArray(articles) ? articles : []
	  )
		.filter(function (item) {
		  return item &&
			item.id !== article?.id;
		})
		.map(function (item, originalIndex) {
		  let score = 0;

		  /* Matching category: +3 */

		  if (
			item.category &&
			item.category === currentCategory
		  ) {
			score += 3;
		  }

		  /* Shared tags: +2 per matching tag */

		  const itemTags = Array.isArray(item.tags)
			? item.tags
			: [];

		  currentTags.forEach(function (tag) {
			if (itemTags.includes(tag)) {
			  score += 2;
			}
		  });

		  /* SAP-specific relevance bonus: +1 */

		  const hasSapTag = function (tags) {
			return tags.some(function (tag) {
			  return typeof tag === "string" &&
				tag.toUpperCase().includes("SAP");
			});
		  };

		  if (
			hasSapTag(itemTags) &&
			hasSapTag(currentTags)
		  ) {
			score += 1;
		  }

		  return {
			article: item,
			score,
			originalIndex
		  };
		})
		.sort(function (a, b) {
		  return (
			b.score - a.score ||
			a.originalIndex - b.originalIndex
		  );
		})
		.slice(0, 3);

	  relatedArticles.forEach(function (entry, index) {
		relatedContainer.appendChild(
		  createRelatedCard(entry.article, index)
		);
	  });
	}


  /* =====================================================
     SCROLL PROGRESS
     ===================================================== */

  function updateProgress() {

    const winScroll =
      document.documentElement
        .scrollTop;


    const height =
      document.documentElement
        .scrollHeight -
      document.documentElement
        .clientHeight;


    const percentage =
      height > 0
        ? (winScroll / height) * 100
        : 0;


    document
      .getElementById(
        "progress-bar"
      )
      .style.width =
      `${percentage}%`;


    const articleEl =
      document.getElementById(
        "article-content"
      );


    if (!articleEl) return;


    const articleTop =
      articleEl.offsetTop;


    const articleHeight =
      articleEl.scrollHeight;


    const current =
      window.scrollY -
      articleTop;


    const total =
      articleHeight -
      window.innerHeight;


    let progress =
      total > 0
        ? (current / total) * 100
        : 0;


    progress =
      Math.max(
        0,
        Math.min(
          100,
          progress
        )
      );


    document
      .getElementById(
        "toc-progress"
      )
      .style.width =
      `${progress}%`;

  }


  /* =====================================================
     KEY TAKEAWAYS
     ===================================================== */


  window.addEventListener(
    "scroll",
    () => {

      if (
        window.scrollY > 500
      ) {

        takeawayPanel.classList.remove(
          "opacity-0",
          "pointer-events-none"
        );

        takeawayPanel.classList.add(
          "opacity-100"
        );

      }

      else {

        takeawayPanel.classList.add(
          "opacity-0",
          "pointer-events-none"
        );

        takeawayPanel.classList.remove(
          "opacity-100"
        );

      }

    }
  );


  if (
    article.keyTakeaways &&
    article.keyTakeaways.length
  ) {

    const wrapper =
      document.getElementById(
        "key-takeaways"
      );

    const shell =
      document.getElementById(
        "takeaways-shell"
      );

    const toggle =
      document.getElementById(
        "takeaways-toggle"
      );

    const content =
      document.getElementById(
        "takeaways-content"
      );

    const header =
      document.getElementById(
        "takeaways-header"
      );

    const list =
      document.getElementById(
        "takeaways-list"
      );


    wrapper.classList.remove(
      "hidden"
    );


    article.keyTakeaways
      .forEach(takeaway => {

        const li =
          document.createElement("li");

        li.className =
          "flex items-start gap-3";


        li.innerHTML = `

          <span
            class="takeaway-dot mt-2 w-1.5 h-1.5 rounded-full shrink-0">
          </span>

          <span>${takeaway}</span>

        `;


        list.appendChild(li);

      });


    toggle.addEventListener(
      "click",
      () => {

        takeawaysExpanded =
          !takeawaysExpanded;


        if (takeawaysExpanded) {

          shell.classList.add(
            "expanded",
            "w-full",
            "max-w-3xl",
            "px-3",
            "py-2"
          );


          header.classList.remove(
            "hidden"
          );


          content.style.maxHeight =
            content.scrollHeight +
            "px";

		toggle.innerHTML =
		  '<i class="fas fa-list-check" aria-hidden="true"></i>';

		toggle.setAttribute("aria-expanded", "true");
		toggle.setAttribute("aria-label", "Collapse key takeaways");

        }

        else {

          shell.classList.remove(
            "expanded",
            "w-full",
            "max-w-3xl",
            "px-3",
            "py-2"
          );


          header.classList.add(
            "hidden"
          );


          content.style.maxHeight =
            "0px";

		toggle.innerHTML =
		  '<i class="fas fa-list-check" aria-hidden="true"></i>';

		toggle.setAttribute("aria-expanded", "false");
		toggle.setAttribute("aria-label", "Expand key takeaways");

        }

      }
    );

  }


  /* =====================================================
     INSIGHT PANEL
     ===================================================== */

  const insightPanel =
    document.getElementById(
      "insight-panel"
    );

  const takeawayPanel =
    document.getElementById(
      "takeaways-panel"
    );
	
  let takeawaysExpanded =
    false;

	
  const insightToggle =
    document.getElementById(
      "insight-toggle"
    );

	/* INSIGHT TOGGLE VISIBILITY */

	window.addEventListener(
	  "scroll",
	  () => {

		if (window.scrollY > 500) {

		  insightToggle.classList.remove(
			"opacity-0",
			"pointer-events-none"
		  );

		  insightToggle.classList.add(
			"opacity-100"
		  );

		}

		else {

		  insightToggle.classList.add(
			"opacity-0",
			"pointer-events-none"
		  );

		  insightToggle.classList.remove(
			"opacity-100"
		  );

		}

	  },
	  { passive: true }
	);

  const insightIcon =
    document.getElementById(
      "insight-icon"
    );


  let insightOpen =
    false;


  if (
    article.insights &&
    article.insights.sections
  ) {

    const titleContainer =
      document.getElementById(
        "insight-title"
      );


    titleContainer.innerText =
      article.insights.title ||
      "Architectural Insights";


    const icon =
      document.createElement("i");


    icon.className =
      "fas fa-drafting-compass mr-3 text-sm";


    titleContainer.prepend(
      icon
    );


    const insightContent =
      document.getElementById(
        "insight-content"
      );


    article.insights.sections
      .forEach(sec => {

        const section =
          document.createElement(
            "div"
          );


        if (sec.title) {

          const h3 =
            document.createElement(
              "h3"
            );


          h3.className =
            "font-[var(--display)] text-xl text-[var(--ink)] mb-4 flex items-center gap-2";


          const icon =
            document.createElement(
              "i"
            );


          icon.className =
            `fas ${getSectionIcon(sec.title)} text-[var(--accent)] text-xs`;


          const span =
            document.createElement(
              "span"
            );


          span.innerText =
            sec.title;


          h3.appendChild(icon);
          h3.appendChild(span);

          section.appendChild(h3);

        }


        renderContentBlocks(
          section,
          sec.content || []
        );


        insightContent.appendChild(
          section
        );

      });


    insightToggle.addEventListener(
      "click",
      () => {

        insightOpen =
          !insightOpen;


        if (insightOpen) {
			
		  updateInsightPanelOffset();

          insightPanel.style.width =
            window.innerWidth < 640
              ? "100vw"
              : "480px";


          document.body.style.overflow =
            "hidden";


          insightIcon.classList.remove(
            "fa-drafting-compass"
          );

          insightIcon.classList.add(
            "fa-minus"
          );

		insightToggle.setAttribute(
		  "aria-expanded",
		  "true"
		);

		insightToggle.setAttribute(
		  "aria-label",
		  "Close architectural insights"
		);


        }

        else {

          insightPanel.style.width =
            "0px";


          document.body.style.overflow =
            "";


          insightIcon.classList.remove(
            "fa-minus"
          );

          insightIcon.classList.add(
            "fa-drafting-compass"
          );

        }

      }
    );

  }

  else {

    insightToggle.style.display =
      "none";

  }


  /* =====================================================
     FLOATING TOP
     ===================================================== */

  const floatingTop =
    document.getElementById(
      "floating-top"
    );


  window.addEventListener(
    "scroll",
    () => {

      const show =
        window.scrollY > 400;


      floatingTop.classList.toggle(
        "opacity-0",
        !show
      );


      floatingTop.classList.toggle(
        "pointer-events-none",
        !show
      );

    }
  );


  floatingTop.addEventListener(
    "click",
    () => {

      window.scrollTo({
        top: 0,
        behavior: "smooth"
      });

    }
  );


  /* =====================================================
     SHARE MENU
     ===================================================== */

  const shareBtn =
    document.getElementById(
      "share-btn"
    );

  const shareMenu =
    document.getElementById(
      "share-menu"
    );


  shareBtn.addEventListener(
    "click",
    e => {

      e.stopPropagation();


      const rect =
        shareBtn.getBoundingClientRect();


      shareMenu.style.top =
        `${rect.bottom + 10}px`;


      shareMenu.style.right =
        `${window.innerWidth - rect.right}px`;


      shareMenu.classList.toggle(
        "hidden"
      );

    }
  );


  const url =
    encodeURIComponent(
      window.location.href
    );


  const title =
    encodeURIComponent(
      document.title
    );


  document
    .getElementById(
      "share-linkedin"
    )
    .href =
      `https://www.linkedin.com/sharing/share-offsite/?url=${url}`;


  document
    .getElementById(
      "share-x"
    )
    .href =
      `https://twitter.com/intent/tweet?url=${url}&text=${title}`;


  document
    .getElementById(
      "share-email"
    )
    .href =
      `mailto:?subject=${title}&body=${url}`;


  document.addEventListener(
    "click",
    e => {

      if (
        !shareMenu.contains(e.target) &&
        e.target !== shareBtn &&
        !shareBtn.contains(e.target)
      ) {

        shareMenu.classList.add(
          "hidden"
        );

      }

    }
  );


	/* =====================================================
	   ARTICLE NAVIGATION + INSIGHT PANEL OFFSET
	   ===================================================== */

	const articleNav = document.querySelector(".article-nav");

	function updateInsightPanelOffset() {
	  if (!articleNav) return;

	  const navHeight = articleNav.getBoundingClientRect().height;

	  document.documentElement.style.setProperty(
		"--article-nav-height",
		`${navHeight}px`
	  );
	}

	function updateNavigation() {
	  if (!articleNav) return;

	  // Update the navbar's scrolled state
	  articleNav.classList.toggle(
		"is-scrolled",
		window.scrollY > 80
	  );

	  // Measure its updated height after the class change
	  updateInsightPanelOffset();
	}

	// Run on page load
	updateNavigation();

	// Run when scrolling
	window.addEventListener(
	  "scroll",
	  updateNavigation,
	  { passive: true }
	);

	// Track navbar size changes, including CSS transitions
	if (articleNav) {
	  const navObserver = new ResizeObserver(() => {
		updateInsightPanelOffset();
	  });

	  navObserver.observe(articleNav);
	}

	// Recalculate on viewport resize
	window.addEventListener(
	  "resize",
	  updateInsightPanelOffset
	);


  /* =====================================================
     GLOBAL SCROLL HANDLER
     ===================================================== */

  window.addEventListener(
    "scroll",
    () => {

      updateProgress();

    },
    {
      passive: true
    }
  );


  /* =====================================================
     INITIALIZATION
     ===================================================== */

  updateProgress();


  /* =====================================================
     RESIZE HANDLER
     ===================================================== */

  window.addEventListener(
    "resize",
    () => {

      if (
        insightOpen &&
        insightPanel
      ) {

        insightPanel.style.width =
          window.innerWidth < 640
            ? "100vw"
            : "480px";

      }


	if (
	  article.keyTakeaways &&
	  article.keyTakeaways.length
	) {

	  const takeawaysContent =
		document.getElementById(
		  "takeaways-content"
		);

	  if (
		takeawaysContent
	  ) {

		if (takeawaysExpanded) {

		  takeawaysContent.style.maxHeight =
			takeawaysContent.scrollHeight + "px";

		}

		else {

		  takeawaysContent.style.maxHeight =
			"0px";

		}
	  }
	 }
    }
  );


  /* =====================================================
     AOS INITIALIZATION
     ===================================================== */

  if (typeof AOS !== "undefined") {

    AOS.init({
      duration: 700,
      easing: "ease-out-cubic",
      once: true,
      offset: 80
    });

    AOS.refresh();

  }


  /* =====================================================
     FINAL STATE
     ===================================================== */

  if (
    insightPanel &&
    !insightOpen
  ) {

    insightPanel.style.width =
      "0px";

  }


}); // END DOMContentLoaded
