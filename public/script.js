// ==========================================
// 1. DOM ELEMENTS
// ==========================================

const movieContainer = document.getElementById("movie-container");

const searchInput = document.getElementById("search-input");

const mobileSearchInput = document.getElementById("mobile-search-input");

const prevBtn = document.getElementById("prev-btn");

const nextBtn = document.getElementById("next-btn");

const pageNumber = document.getElementById("page-number");

// ==========================================
// 2. APPLICATION VARIABLES
// ==========================================

function getPageFromUrl() {
  const match = window.location.pathname.match(/^\/movies\/(\d+)\/?$/);

  return match ? Math.max(1, Number(match[1]) || 1) : 1;
}

let currentPage = getPageFromUrl();

let searchQuery = "";

let searchTimeout;

// ==========================================
// 3. UPDATE URL
// ==========================================

function updatePageUrl() {
  const newUrl = currentPage === 1 ? "/movies" : `/movies/${currentPage}`;

  window.history.pushState({ page: currentPage }, "", newUrl);
}

// ==========================================
// 4. LOAD MOVIES FROM MONGODB
// ==========================================

async function loadMovies() {
  movieContainer.innerHTML = "<p>Loading movies...</p>";

  try {
    const response = await fetch(
      `/api/movies?page=${currentPage}&search=${encodeURIComponent(searchQuery)}`,
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "Unable to fetch movies");
    }

    movieContainer.innerHTML = "";

    if (result.movies.length === 0) {
      movieContainer.innerHTML = "<p>No movies found.</p>";

      pageNumber.textContent = "0 / 0";

      prevBtn.disabled = true;

      nextBtn.disabled = true;

      return;
    }

    // Update pagination information

    pageNumber.textContent = `${result.page} / ${result.totalPages}`;

    prevBtn.disabled = currentPage <= 1;

    nextBtn.disabled = currentPage >= result.totalPages;

    // ==================================
    // 5. CREATE MOVIE CARDS
    // ==================================

    result.movies.forEach((movie, index) => {
      const title = movie.title || movie.Title || "Untitled";

      const image =
        movie.image || movie.img_url || movie.poster || movie.Image || "";

      const rating = movie.rating || movie.Rating || "N/A";

      const year = movie.year || movie.Year || "";

      // Movie card

      const card = document.createElement("article");

      card.className = "movie-card";

      // Poster container

      const poster = document.createElement("a");

      poster.className = "poster";

      poster.href = "#";

      card.addEventListener("click", function (event) {
        event.preventDefault();
        document.body.style.overflow = "hidden";
        document.querySelector(".circle-1").style.display = "none";
        document.querySelector(".circle-2").style.display = "none";
        document.querySelector(".circle-3").style.display = "none";
        document.querySelector(".circle-4").style.display = "none";
        window.showMovieDetails(movie);
      });

      // Poster image

      const img = document.createElement("img");

      img.alt = title;

      img.decoding = "async";

      img.loading = index < 6 ? "eager" : "lazy";

      if (index < 3) {
        img.fetchPriority = "high";
      }

      // Image loaded successfully

      img.onload = function () {
        img.classList.add("loaded");
      };

      // Image loading error

      img.onerror = function () {
        poster.classList.add("has-error");

        img.remove();
      };

      poster.appendChild(img);

      // Load image after 1 second

      if (image) {
        setTimeout(() => {
          img.src = image;
        }, 1000);
      } else {
        poster.classList.add("has-error");
      }

      // Year

      if (year) {
        const yearElement = document.createElement("span");

        yearElement.className = "year";

        yearElement.textContent = year;

        poster.appendChild(yearElement);
      }

      // Movie title

      const heading = document.createElement("h2");

      heading.textContent = title;

      // Movie rating

      const ratingText = document.createElement("p");

      ratingText.textContent = `Rating: ${rating}`;

      // Append elements

      card.appendChild(poster);

      card.appendChild(heading);

      // card.appendChild(ratingText);

      movieContainer.appendChild(card);
    });
  } catch (error) {
    console.error("Movie loading error:", error);

    movieContainer.innerHTML =
      "<p>Unable to load movies. Please try again.</p>";
  }
}

// ==========================================
// 6. MOVIE SEARCH
// ==========================================

function handleSearch(value) {
  searchQuery = value.trim();

  searchInput.value = value;

  mobileSearchInput.value = value;

  currentPage = 1;

  // Reset URL when searching

  window.history.replaceState({ page: 1 }, "", "/movies");

  clearTimeout(searchTimeout);

  searchTimeout = setTimeout(() => {
    loadMovies();
  }, 400);
}

// Desktop search

searchInput.addEventListener("input", function () {
  handleSearch(this.value);
});

// Mobile search

mobileSearchInput.addEventListener("input", function () {
  handleSearch(this.value);
});

// ==========================================
// 7. PAGINATION
// ==========================================

// Previous page

prevBtn.addEventListener("click", function () {
  if (currentPage > 1) {
    currentPage--;

    updatePageUrl();

    loadMovies();
  }
});

// Next page

nextBtn.addEventListener("click", function () {
  currentPage++;

  updatePageUrl();

  loadMovies();
});

// ==========================================
// 8. BROWSER BACK / FORWARD
// ==========================================

window.addEventListener("popstate", function () {
  currentPage = getPageFromUrl();
  loadMovies();
});

// ==========================================
// 9. MOBILE NAVIGATION
// ==========================================

const toggle = document.querySelector(".menu-toggle");

const nav = document.querySelector(".mobile-nav");

if (toggle && nav) {
  toggle.addEventListener("click", function () {
    nav.classList.toggle("open");

    toggle.setAttribute("aria-expanded", nav.classList.contains("open"));
  });
}

// ==========================================
// 10. INITIAL PAGE LOAD
// ==========================================

loadMovies();
