/* =========================================================
   THINKING PAGE
   thinkingScripts.js
   ========================================================= */

(function () {

  "use strict";


	/* =======================================================
	   STATE
	   ======================================================= */

	let activeFilter = "all";
	let searchQuery = "";


	/* =======================================================
	   URL STATE
	   ======================================================= */

	function getInitialFilter() {

	  const params =
		new URLSearchParams(
		  window.location.search
		);

	  const form =
		normalise(
		  params.get("form")
		);

	  const validFilters = [
		"all",
		"decision",
		"guide",
		"article",
		"note",
		"guest"
	  ];

	  if (
		validFilters.includes(form)
	  ) {
		return form;
	  }

	  return "all";

	}


  /* =======================================================
     DOM
     ======================================================= */

	const archive =
	document.getElementById("thinking-archive");

	const featured =
	document.getElementById("thinking-featured");
	
	const latest =
	document.getElementById("thinking-latest");

	const breadcrumbCurrent =
	document.getElementById(
	  "thinking-breadcrumb-current"
	);

	const searchInput =
	document.getElementById("thinking-search");
	
	const searchClear =
	document.getElementById(
	  "thinking-search-clear"
	);

	const archiveCount =
	document.getElementById("thinking-archive-count");

	const filterButtons =
	document.querySelectorAll(
	  "[data-thinking-filter]"
	);


  /* =======================================================
     HELPERS
     ======================================================= */

	function escapeHtml(value) {

	return String(value ?? "")
	  .replace(/&/g, "&amp;")
	  .replace(/</g, "&lt;")
	  .replace(/>/g, "&gt;")
	  .replace(/"/g, "&quot;")
	  .replace(/'/g, "&#039;");

	}


	function normalise(value) {

	return String(value ?? "")
	  .trim()
	  .toLowerCase();

	}


	function getArticles() {

	  if (
		Array.isArray(window.thinkingArticles)
	  ) {
		return window.thinkingArticles;
	  }


	  if (
		Array.isArray(window.THINKING_ARTICLES)
	  ) {
		return window.THINKING_ARTICLES;
	  }


	  if (
		typeof articles !== "undefined" &&
		Array.isArray(articles)
	  ) {
		return articles;
	  }


	  return [];

	}

	function formatDate(dateValue) {

	  if (!dateValue) {
		return "";
	  }


	  const date =
		new Date(dateValue);


	  if (Number.isNaN(date.getTime())) {
		return dateValue;
	  }


	  return date.toLocaleDateString(
		"en-GB",
		{
		  day: "2-digit",
		  month: "short",
		  year: "numeric"
		}
	  );

	}

	function getArticleAuthor(article) {

	  return (
		article.author ||
		"Amit Kumar Shaw"
	  );

	}

  /* =======================================================
     STRUCTURED DATA
     ======================================================= */

	function getAbsoluteArticleUrl(article) {

	const articleUrl =
	  getArticleUrl(article);

	if (
	  !articleUrl ||
	  articleUrl === "#"
	) {
	  return "";
	}

	try {

	  return new URL(
		articleUrl,
		window.location.origin
	  ).href;

	} catch (error) {

	  return "";

	}

	}


	function addStructuredData(id, data) {

	const existing =
	  document.getElementById(id);

	if (existing) {
	  existing.remove();
	}


	const script =
	  document.createElement("script");

	script.type =
	  "application/ld+json";

	script.id = id;

	script.textContent =
	  JSON.stringify(data);

	document.head.appendChild(
	  script
	);

	}


	function renderThinkingStructuredData() {

	const articles =
	  getArticles();


    /* =====================================================
       ITEM LIST
       ===================================================== */

	const itemListElements =
	  articles
		.map(function (article, index) {

		  const url =
			getAbsoluteArticleUrl(
			  article
			);

		  if (!url) {
			return null;
		  }


		  const item = {

			"@type": "ListItem",

			"position":
			  index + 1,

			"url":
			  url,

			"name":
			  article.title ||
			  "Untitled"

		  };


		  if (article.image) {

			try {

			  item.image =
				new URL(
				  article.image,
				  window.location.origin
				).href;

			} catch (error) {
			  /* Ignore invalid image URL */
			}

		  }


		  if (
			article.description ||
			article.excerpt
		  ) {

			item.description =
			  article.description ||
			  article.excerpt;

		  }


		  item.author = {
			"@type": "Person",
			"name":
			  getArticleAuthor(
				article
			  )
		  };


		  if (article.date) {

			item.datePublished =
			  article.date;

		  }


		  if (article.dateModified) {

			item.dateModified =
			  article.dateModified;

		  }


		  return item;

		})
		.filter(Boolean);


	const itemList = {

	  "@context":
		"https://schema.org",

	  "@type":
		"ItemList",

	  "name":
		"Thinking",

	  "description":
		"Architectural decisions, enterprise architecture guides, technical articles, architecture notes, and invited perspectives by Amit Kumar Shaw.",

	  "url":
		window.location.href,

	  "numberOfItems":
		itemListElements.length,

	  "itemListElement":
		itemListElements

	};


	addStructuredData(
	  "thinking-item-list-schema",
	  itemList
	);


    /* =====================================================
       BREADCRUMB
       ===================================================== */

	const breadcrumb = {

	  "@context":
		"https://schema.org",

	  "@type":
		"BreadcrumbList",

	  "itemListElement": [

		{
		  "@type":
			"ListItem",

		  "position":
			1,

		  "name":
			"Home",

		  "item":
			window.location.origin + "/"
		},

		{
		  "@type":
			"ListItem",

		  "position":
			2,

		  "name":
			"Thinking",

		  "item":
			window.location.href
		}

	  ]

	};


	addStructuredData(
	  "thinking-breadcrumb-schema",
	  breadcrumb
	);

	}


  /* =======================================================
     VISIBLE BREADCRUMB HELPERS
     ======================================================= */

	function updateBreadcrumb() {

	  if (!breadcrumbCurrent) {
		return;
	  }


	  const labels = {

		all:
		  "Thinking",

		decision:
		  "Architecture Decisions",

		guide:
		  "Architecture Guides",

		article:
		  "Articles & Publications",

		note:
		  "Architecture Notes",

		guest:
		  "Guest Perspectives"

	  };


	  breadcrumbCurrent.textContent =
		labels[activeFilter] ||
		labels.all;

	}



/* =======================================================
   ARTICLE FORM
   ======================================================= */

	const FORM_LABELS = {
	  decision: "Architecture Decisions",
	  guide: "Architecture Guide",
	  article: "Article & Publication",
	  note: "Architecture Note",
	  guest: "Guest Perspective"
	};


	function getArticleForm(article) {

	  /*
	   * `form` is the canonical classification.
	   */

	  const explicitForm =
		normalise(article.form);

	  if (
		explicitForm &&
		Object.prototype.hasOwnProperty.call(
		  FORM_LABELS,
		  explicitForm
		)
	  ) {
		return explicitForm;
	  }


	  /*
	   * Temporary compatibility fallback
	   * for older articles that may not yet
	   * have a `form` property.
	   */

	  const source =
		normalise(article.source);


	  if (
		source.includes(
		  "architecture decision"
		)
	  ) {
		return "decision";
	  }


	  if (
		source.includes(
		  "architecture guide"
		)
	  ) {
		return "guide";
	  }


	  if (
		source.includes("guest")
	  ) {
		return "guest";
	  }


	  if (
		source.includes("note")
	  ) {
		return "note";
	  }


	  if (
		source.includes("article") ||
		source.includes("publication")
	  ) {
		return "article";
	  }


	  return "";
	}


	function getArticleFormLabel(article) {

	  const form =
		getArticleForm(article);

	  return (
		FORM_LABELS[form] ||
		article.source ||
		article.type ||
		"Thinking"
	  );

	}


	function updateFormCounts() {

	  const articles = getArticles();

	  const counts = {
		all: articles.length,
		decision: 0,
		guide: 0,
		article: 0,
		note: 0,
		guest: 0
	  };


	  articles.forEach(function (article) {

		const form =
		  getArticleForm(article);

		if (
		  Object.prototype.hasOwnProperty.call(
			counts,
			form
		  )
		) {
		  counts[form]++;
		}

	  });


	  Object.keys(counts).forEach(function (form) {

		const countElement =
		  document.querySelector(
			`[data-form-count="${form}"]`
		  );

		if (!countElement) {
		  return;
		}


		countElement.textContent =
		  counts[form];

	  });

	}


	function getArticleSearchText(article) {

	  return [
		article.title,
		article.subtitle,
		article.description,
		article.excerpt,
		article.type,
		article.category,
		article.form,
		getArticleFormLabel(article),
		article.keywords,
		article.topic,
		article.tags,
		article.source,
		article.author
	  ]
		.flat()
		.filter(Boolean)
		.join(" ")
		.toLowerCase();

	}



	function getArticleUrl(article) {

	  return (
		article.page ||
		article.bridge ||
		article.link ||		
		article.href ||
		"#"
	  );

	}

	function getArticleCategory(article) {

	  return normalise(
		article.category ||
		""
	  );

	}


	function getArticleTags(article) {

	  if (!Array.isArray(article.tags)) {
		return [];
	  }

	  return article.tags
		.filter(Boolean)
		.slice(0, 3);

	}


	function getArticleReadingTime(article) {

	  return article.readingTime ||
		"";

	}


	function getArticleSubtitle(article) {

	  return (
		article.subtitle ||
		""
	  );

	}


  /* =======================================================
     FILTERING
     ======================================================= */

	function getFilteredArticles() {

	  const articles =
		getArticles();


	  return articles
		.filter(
		  function (article) {

			const form =
			  getArticleForm(article);


			const matchesFilter =
			  activeFilter === "all" ||
			  form === activeFilter;


			const matchesSearch =
			  !searchQuery ||
			  getArticleSearchText(article)
				.includes(searchQuery);


			return (
			  matchesFilter &&
			  matchesSearch
			);

		  }
		)
		.sort(
		  function (a, b) {

			const dateA =
			  new Date(a.date || 0);

			const dateB =
			  new Date(b.date || 0);


			return dateB - dateA;

		  }
		);

	}


  /* =======================================================
     ARCHIVE RENDER
     ======================================================= */

	function renderArchive() {

	  if (!archive) {
		return;
	  }


	  const articles =
		getFilteredArticles();


	  if (!articles.length) {

		archive.innerHTML = `
		  <div class="thinking-empty">
			No thinking found.
		  </div>
		`;

		updateArchiveCount(0);

		return;
	  }


	  archive.innerHTML =
		articles
		  .map(
			function (article, index) {

			  const title =
				escapeHtml(
				  article.title ||
				  "Untitled"
				);


			  const subtitle =
				escapeHtml(
				  getArticleSubtitle(article)
				);


			  const description =
				escapeHtml(
				  article.description ||
				  article.excerpt ||
				  ""
				);


			  const form =
				escapeHtml(
				  getArticleFormLabel(
					article
				  )
				);



			  const category =
				escapeHtml(
				  article.category ||
				  ""
				);


			  const date =
			    escapeHtml(
				  formatDate(
				    article.date ||
				    article.year ||
				    ""
				  )
			    );


			  const readingTime =
				escapeHtml(
				  getArticleReadingTime(article)
				);


			  const url =
				escapeHtml(
				  getArticleUrl(article)
				);


			  const number =
				String(index + 1)
				  .padStart(2, "0");


			  return `
				<article
				  class="thinking-archive-item"
				>

				  <div
					class="thinking-archive-index"
				  >
					${number}
				  </div>


				  <div class="thinking-archive-main">

					<div
					  class="thinking-archive-type"
					>

					  ${form}

					  ${
						category
						  ? `
							<span
							  class="thinking-archive-category"
							>
							  · ${category}
							</span>
						  `
						  : ""
					  }

					</div>


					<h3
					  class="thinking-archive-title"
					>
					  ${title}
					</h3>


					${
					  subtitle
						? `
						  <div
							class="thinking-archive-subtitle"
						  >
							${subtitle}
						  </div>
						`
						: ""
					}


					${
					  description
						? `
						  <p
							class="thinking-archive-description"
						  >
							${description}
						  </p>
						`
						: ""
					}

				  </div>


				  <div
					class="thinking-archive-meta"
				  >

					${
					  date
						? `
						  <div>
							${date}
						  </div>
						`
						: ""
					}


					${
					  readingTime
						? `
						  <div>
							${readingTime}
						  </div>
						`
						: ""
					}

				  </div>


				  <a
					href="${url}"
					class="thinking-archive-arrow"
					aria-label="Read ${title}"
				  >

					<i
					  class="fas fa-arrow-right text-[9px]"
					></i>

				  </a>

				</article>
			  `;

			}
		  )
		  .join("");


	  updateArchiveCount(
		articles.length
	  );

	}


  /* =======================================================
     ARCHIVE COUNT
     ======================================================= */

	function updateArchiveCount(count) {

	  if (!archiveCount) {
		return;
	  }


	  const label =
		count === 1
		  ? "1 item"
		  : `${count} items`;


	  if (searchQuery) {

		archiveCount.textContent =
		  `${label} matching "${searchQuery}"`;

		return;

	  }


	  if (activeFilter !== "all") {

		const labels = {

		  decision:
			"Architecture Decisions",

		  guide:
			"Architecture Guides",

		  article:
			"Articles & Publications",

		  note:
			"Architecture Notes",

		  guest:
			"Guest Perspectives"

		};


		archiveCount.textContent =
		  `${label} in ${labels[activeFilter] || "collection"}`;

		return;

	  }


	  archiveCount.textContent =
		`${label} in collection`;

	}



  /* =======================================================
     FEATURED
     ======================================================= */

  function renderFeatured() {

    if (!featured) {
      return;
    }


    const articles =
      getArticles();


    if (!articles.length) {
      return;
    }


    const featuredArticle =
      articles.find(
        function (article) {

          return (
            article.featured === true ||
            article.featured === "true"
          );

        }
      ) || articles[0];


    if (!featuredArticle) {
      return;
    }


    const title =
      escapeHtml(
        featuredArticle.title ||
        "Featured thinking"
      );


	const subtitle =
	  escapeHtml(
		getArticleSubtitle(
		  featuredArticle
		)
	  );


    const description =
      escapeHtml(
        featuredArticle.description ||
        featuredArticle.excerpt ||
        ""
      );


	const form =
	escapeHtml(
	  getArticleFormLabel(
		featuredArticle
	  )
	);

	const category =
	escapeHtml(
	  featuredArticle.category ||
	  ""
	);

    const date =
      escapeHtml(
        featuredArticle.date ||
        featuredArticle.year ||
        ""
      );

	const readingTime =
	escapeHtml(
	  getArticleReadingTime(
		featuredArticle
	  )
	);


	const author =
	escapeHtml(
	  getArticleAuthor(
		featuredArticle
	  )
	);

    const url =
      escapeHtml(
        getArticleUrl(
          featuredArticle
        )
      );


	featured.innerHTML = `

	<div class="thinking-featured-content">

	  <div class="thinking-featured-meta">

		<span class="accent">
		  ${form}
		</span>

		${
		  category
			? `
			  <span>·</span>
			  <span>${category}</span>
			`
			: ""
		}

		${
		  readingTime
			? `
			  <span>·</span>
			  <span>${readingTime}</span>
			`
			: ""
		}

	  </div>


	  <h2
		class="thinking-featured-title"
	  >
		${title}
	  </h2>


	  ${
		subtitle
		  ? `
			<p
			  class="thinking-featured-subtitle"
			>
			  ${subtitle}
			</p>
		  `
		  : ""
	  }


	  ${
		description
		  ? `
			<p
			  class="thinking-featured-description"
			>
			  ${description}
			</p>
		  `
		  : ""
	  }


	  <a
		href="${url}"
		class="thinking-featured-link"
	  >

		Read the thinking

		<i class="fas fa-arrow-right"></i>

	  </a>

	</div>


	<aside class="thinking-featured-side">

	  <div class="thinking-featured-side-label">
		Featured thinking
	  </div>


	  <div
		class="thinking-featured-side-title"
	  >
		From architectural intent
		to consequences in practice.
	  </div>


	  <div
		class="thinking-featured-details"
	  >

		${
		  date
			? `
			  <div
				class="thinking-featured-detail"
			  >

				<span
				  class="thinking-featured-detail-label"
				>
				  Published
				</span>

				<span
				  class="thinking-featured-detail-value"
				>
				  ${date}
				</span>

			  </div>
			`
			: ""
		}


		<div
		  class="thinking-featured-detail"
		>

		  <span
			class="thinking-featured-detail-label"
		  >
			Author
		  </span>

		  <span
			class="thinking-featured-detail-value"
		  >
			${author}
		  </span>

		</div>


		${
		  category
			? `
			  <div
				class="thinking-featured-detail"
			  >

				<span
				  class="thinking-featured-detail-label"
				>
				  Topic
				</span>

				<span
				  class="thinking-featured-detail-value"
				>
				  ${category}
				</span>

			  </div>
			`
			: ""
		}

	  </div>

	</aside>

	`;

	}



  /* =======================================================
     LATEST
     ======================================================= */

	function renderLatest() {

	  if (!latest) {
		return;
	  }


	  const articles =
		getArticles()

		  .slice()

		  .sort(function (a, b) {

			return (
			  new Date(b.date || 0) -
			  new Date(a.date || 0)
			);

		  })

		  .slice(0, 2);


	  if (!articles.length) {

		latest.innerHTML = `
		  <div class="thinking-empty">
			No recent thinking found.
		  </div>
		`;

		return;

	  }


	  latest.innerHTML =
		articles
		  .map(function (article, index) {

			const title =
			  escapeHtml(
				article.title ||
				"Untitled"
			  );


			const subtitle =
			  escapeHtml(
				getArticleSubtitle(article)
			  );


			const form =
			  escapeHtml(
				getArticleFormLabel(article)
			  );


			const date =
			  escapeHtml(
				formatDate(
				  article.date ||
				  article.year ||
				  ""
				)
			  );


			const readingTime =
			  escapeHtml(
				getArticleReadingTime(article)
			  );


			const url =
			  escapeHtml(
				getArticleUrl(article)
			  );


			const number =
			  String(index + 1)
				.padStart(2, "0");


			return `

			  <article
				class="thinking-latest-item"
			  >

				<div
				  class="thinking-latest-index"
				>
				  ${number}
				</div>


				<div>

				  <div
					class="thinking-latest-type"
				  >
					${form}
				  </div>


				  <h3
					class="thinking-latest-item-title"
				  >
					${title}
				  </h3>


				  ${
					subtitle
					  ? `
						<div
						  class="thinking-latest-item-subtitle"
						>
						  ${subtitle}
						</div>
					  `
					  : ""
				  }

				</div>


				<div
				  class="thinking-latest-meta"
				>

				  ${
					date
					  ? `<div>${date}</div>`
					  : ""
				  }

				  ${
					readingTime
					  ? `<div>${readingTime}</div>`
					  : ""
				  }

				</div>


				<a
				  href="${url}"
				  class="thinking-latest-arrow"
				  aria-label="Read ${title}"
				>

				  <i
					class="fas fa-arrow-right text-[9px]"
				  ></i>

				</a>

			  </article>

			`;

		  })
		  .join("");

	}


  /* =======================================================
     FILTER BUTTONS
     ======================================================= */

  function setActiveFilter(filter) {

    activeFilter =
      normalise(filter) ||
      "all";

	const url =
	  new URL(window.location.href);

	if (activeFilter === "all") {

	  url.searchParams.delete("form");

	} else {

	  url.searchParams.set(
		"form",
		activeFilter
	  );

	}
	
	if (searchQuery) {

	url.searchParams.set(
	  "q",
	  searchQuery
	);

	} else {

	url.searchParams.delete("q");

	}	

	window.history.replaceState(
	  {},
	  "",
	  url
	);


    filterButtons.forEach(
      function (button) {

        const buttonFilter =
          normalise(
            button.dataset
              .thinkingFilter
          );


        const isActive =
          buttonFilter ===
          activeFilter;


        button.classList.toggle(
          "is-active",
          isActive
        );


        button.setAttribute(
          "aria-pressed",
          String(isActive)
        );

      }
    );

	updateBreadcrumb();
    renderArchive();

  }


  function initialiseFilters() {

    filterButtons.forEach(
      function (button) {

        button.addEventListener(
          "click",
          function () {

            setActiveFilter(
              button.dataset
                .thinkingFilter
            );

          }
        );

      }
    );

  }


  /* =======================================================
     SEARCH
     ======================================================= */

	function initialiseSearch() {

	  if (!searchInput) {
		return;
	  }


	  searchInput.addEventListener(
		"input",
		function () {

		  searchQuery =
			normalise(
			  searchInput.value
			);


		  const url =
			new URL(
			  window.location.href
			);


		  if (searchQuery) {

			url.searchParams.set(
			  "q",
			  searchQuery
			);

		  } else {

			url.searchParams.delete(
			  "q"
			);

		  }


		  window.history.replaceState(
			{},
			"",
			url
		  );


		  updateSearchClear();

		  renderArchive();

		}
	  );


	  /*
	   * Clear search
	   */

	  updateSearchClear();


	  if (searchClear) {

		searchClear.addEventListener(
		  "click",
		  function () {

			searchInput.value = "";

			searchQuery = "";


			updateSearchClear();


			const url =
			  new URL(
				window.location.href
			  );

			url.searchParams.delete(
			  "q"
			);


			window.history.replaceState(
			  {},
			  "",
			  url
			);


			renderArchive();

			searchInput.focus();

		  }
		);

	  }

	}


  /* =======================================================
     CLEAR SEARCH
     ======================================================= */
	 
	function updateSearchClear() {

	  if (!searchClear || !searchInput) {
		return;
	  }


	  searchClear.style.display =
		searchQuery
		  ? "block"
		  : "none";

	}

  /* =======================================================
     NAVBAR SCROLL STATE
     ======================================================= */

	function initialiseNavbar() {
	  const navbar = document.querySelector(".thinking-nav");

	  if (!navbar) return;

	  const updateNavbar = () => {
		navbar.classList.toggle("is-scrolled", window.scrollY > 40);
	  };

	  window.addEventListener("scroll", updateNavbar, {
		passive: true
	  });

	  updateNavbar();
	}

	if (document.readyState === "loading") {
	  document.addEventListener("DOMContentLoaded", initialiseNavbar, {
		once: true
	  });
	} else {
	  initialiseNavbar();
	}


  /* =======================================================
     SCROLL PROGRESS
     ======================================================= */

  function initialiseScrollProgress() {

    const bar =
      document.getElementById(
        "scroll-progress"
      );


    if (!bar) {
      return;
    }


    function updateProgress() {

      const scrollTop =
        window.scrollY;


      const docHeight =
        document.documentElement
          .scrollHeight -
        window.innerHeight;


      const progress =
        docHeight > 0
          ? (
              scrollTop /
              docHeight
            ) * 100
          : 0;


      bar.style.width =
        `${progress}%`;

    }


    window.addEventListener(
      "scroll",
      updateProgress,
      {
        passive: true
      }
    );


    updateProgress();

  }


  /* =======================================================
     AOS
     ======================================================= */

  function initialiseAOS() {

    if (
      typeof window.AOS ===
      "undefined"
    ) {
      return;
    }


    window.AOS.init({

      duration: 800,

      easing:
        "ease-out-cubic",

      once: true,

      offset: 60

    });

  }


  /* =======================================================
     INITIALISE
     ======================================================= */

	function initialiseThinkingPage() {

	  initialiseAOS();

	  initialiseFilters();

	  initialiseSearch();

	  initialiseScrollProgress();
	  
	  initialiseNavbar();
	  
	  updateFormCounts();

	  renderFeatured();
	  
	  renderLatest();
	  
	  renderThinkingStructuredData();

	  setActiveFilter(
		getInitialFilter()
	  );

	}


  /* =======================================================
     START
     ======================================================= */

  if (
    document.readyState ===
    "loading"
  ) {

    document.addEventListener(
      "DOMContentLoaded",
      initialiseThinkingPage
    );

  } else {

    initialiseThinkingPage();

  }

})();
