document.addEventListener("DOMContentLoaded", () => {
  const root = document.documentElement;
  const themeToggle = document.querySelector("#theme-toggle");
  const themeColor = document.querySelector('meta[name="theme-color"]');

  function setTheme(theme) {
    const activeTheme = theme === "light" ? "light" : "dark";
    root.setAttribute("data-theme", activeTheme);

    if (themeToggle) {
      const isLight = activeTheme === "light";
      themeToggle.setAttribute("aria-pressed", String(isLight));
      const nextThemeLabel = isLight ? "Switch to dark theme" : "Switch to light theme";
      themeToggle.textContent = "◐";
      themeToggle.setAttribute("aria-label", nextThemeLabel);
      themeToggle.setAttribute("title", nextThemeLabel);
    }

    if (themeColor) {
      themeColor.setAttribute("content", activeTheme === "light" ? "#f4efe8" : "#151311");
    }

    try {
      localStorage.setItem("noir-coffee-theme", activeTheme);
    } catch (error) {
      // Theme switching still works if browser storage is unavailable.
    }
  }

  let savedTheme = "dark";
  try {
    savedTheme = localStorage.getItem("noir-coffee-theme") || "dark";
  } catch (error) {
    savedTheme = "dark";
  }
  setTheme(savedTheme);

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const currentTheme = root.getAttribute("data-theme");
      setTheme(currentTheme === "light" ? "dark" : "light");
    });
  }

  // SPA navigation.
  const sections = document.querySelectorAll(".page-section");
  const navLinks = document.querySelectorAll(".nav-link");
  const validRoutes = ["home", "menu", "about", "ui-kit"];
  const nav = document.querySelector(".main-nav");
  const menuToggle = document.querySelector("#menu-toggle");

  function showRoute() {
    let route = window.location.hash.slice(1).toLowerCase();

    if (!validRoutes.includes(route)) {
      route = "home";
      if (window.location.hash !== "#home") {
        history.replaceState(null, "", "#home");
      }
    }

    sections.forEach((section) => {
      section.classList.toggle("is-hidden", section.id !== route);
    });

    navLinks.forEach((link) => {
      const isActive = link.getAttribute("href") === `#${route}`;
      link.classList.toggle("is-active", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });

    if (nav) nav.classList.remove("is-open");
    if (menuToggle) {
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Open navigation");
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  if (!window.location.hash) {
    history.replaceState(null, "", "#home");
  }
  showRoute();
  window.addEventListener("hashchange", showRoute);

  // Global stopwatch; it is created once and survives SPA navigation.
  const stopwatchDisplay = document.querySelector("#stopwatch-time");
  let elapsedSeconds = 0;

  function formatTime(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  if (stopwatchDisplay) {
    window.setInterval(() => {
      elapsedSeconds += 1;
      stopwatchDisplay.textContent = formatTime(elapsedSeconds);
    }, 1000);
  }

  // Menu categories, search and screen states.
  const categoryButtons = document.querySelectorAll(".category-button");
  const productCards = Array.from(document.querySelectorAll("#product-grid .product-card"));
  const productSearch = document.querySelector("#product-search");
  const statePanels = document.querySelectorAll("[data-screen-state]");
  const stateButtons = document.querySelectorAll("[data-state-target]");
  let selectedCategory = "all";
  let loadingTimer;

  function getVisibleProducts() {
    const query = productSearch ? productSearch.value.trim().toLowerCase() : "";
    return productCards.filter((card) => {
      const matchesCategory = selectedCategory === "all" || card.dataset.category === selectedCategory;
      const matchesSearch = card.textContent.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }

  function updateProductVisibility() {
    const visibleProducts = getVisibleProducts();
    productCards.forEach((card) => {
      card.classList.toggle("is-hidden", !visibleProducts.includes(card));
    });
    return visibleProducts.length;
  }

  function renderState(stateName) {
    let nextState = stateName;
    if (nextState === "content" && updateProductVisibility() === 0) {
      nextState = "empty";
    }

    statePanels.forEach((panel) => {
      panel.classList.toggle("is-hidden", panel.dataset.screenState !== nextState);
    });

    stateButtons.forEach((button) => {
      const isSelected = button.dataset.stateTarget === nextState;
      button.classList.toggle("is-selected", isSelected);
      button.setAttribute("aria-pressed", String(isSelected));
    });
  }

  function applyFilters() {
    window.clearTimeout(loadingTimer);
    renderState("content");
  }

  function resetFilters() {
    if (productSearch) productSearch.value = "";
    selectedCategory = "all";

    categoryButtons.forEach((button) => {
      const isSelected = button.dataset.category === "all";
      button.classList.toggle("is-selected", isSelected);
      button.setAttribute("aria-pressed", String(isSelected));
    });
    applyFilters();
  }

  function loadMenu() {
    window.clearTimeout(loadingTimer);
    renderState("loading");
    loadingTimer = window.setTimeout(() => {
      renderState("content");
    }, 1700);
  }

  categoryButtons.forEach((button) => {
    button.addEventListener("click", () => {
      selectedCategory = button.dataset.category;
      categoryButtons.forEach((item) => {
        const isSelected = item === button;
        item.classList.toggle("is-selected", isSelected);
        item.setAttribute("aria-pressed", String(isSelected));
      });
      applyFilters();
    });
  });

  if (productSearch) productSearch.addEventListener("input", applyFilters);

  stateButtons.forEach((button) => {
    button.addEventListener("click", () => {
      window.clearTimeout(loadingTimer);
      renderState(button.dataset.stateTarget);
    });
  });

  document.querySelectorAll('[data-action="refresh"], [data-action="retry"]').forEach((button) => {
    button.addEventListener("click", loadMenu);
  });

  const resetButton = document.querySelector('[data-action="reset-filters"]');
  if (resetButton) resetButton.addEventListener("click", resetFilters);
  renderState("content");

  // Mobile navigation.
  if (menuToggle && nav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("is-open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
      menuToggle.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
    });
  }

  // Review form and character counter.
  const reviewForm = document.querySelector("#review-form");
  const nameInput = document.querySelector("#review-name");
  const messageInput = document.querySelector("#review-message");
  const characterCount = document.querySelector("#char-count");
  const reviewList = document.querySelector("#review-list");
  const reviewCount = document.querySelector("#review-count");
  const formStatus = document.querySelector("#form-status");

  function updateReviewCount() {
    if (reviewCount && reviewList) {
      reviewCount.textContent = String(reviewList.querySelectorAll(".review-card").length);
    }
  }

  if (messageInput && characterCount) {
    messageInput.addEventListener("input", () => {
      characterCount.textContent = `${messageInput.value.length} / 240`;
    });
  }

  function showFormStatus(message, isError = false) {
    if (!formStatus) return;
    formStatus.textContent = message;
    formStatus.classList.toggle("is-error", isError);
  }

  if (reviewForm && nameInput && messageInput && reviewList) {
    reviewForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = nameInput.value.trim();
      const message = messageInput.value.trim();

      if (!name || !message) {
        showFormStatus("Please fill in both fields.", true);
        return;
      }
      if (name.length < 2 || message.length < 5) {
        showFormStatus("Name must contain 2 characters and review 5 characters.", true);
        return;
      }

      const reviewCard = document.createElement("article");
      reviewCard.className = "review-card";

      const stars = document.createElement("div");
      stars.className = "review-stars";
      stars.setAttribute("aria-label", "5 out of 5 stars");
      stars.textContent = "★★★★★";

      const reviewText = document.createElement("p");
      reviewText.textContent = `“${message}”`;

      const reviewerName = document.createElement("span");
      reviewerName.textContent = name.toUpperCase();

      reviewCard.append(stars, reviewText, reviewerName);
      reviewList.prepend(reviewCard);
      reviewForm.reset();
      if (characterCount) characterCount.textContent = "0 / 240";
      showFormStatus("Thank you! Your note has been added.");
      updateReviewCount();
    });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && formStatus) {
      formStatus.textContent = "";
      formStatus.classList.remove("is-error");
    }
  });

  const currentYear = document.querySelector("#current-year");
  if (currentYear) currentYear.textContent = String(new Date().getFullYear());
  updateReviewCount();
});