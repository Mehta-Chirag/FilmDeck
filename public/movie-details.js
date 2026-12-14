let originalMainContent = null;
let originalMainClass = null;
let originalBackground = null;
let originalBackdropColor = null;

function getMovieField(movie, fields, fallback = "N/A") {
  for (const field of fields) {
    const value = movie[field];

    if (value !== undefined && value !== null && value !== "") {
      return value;
    }
  }

  return fallback;
}

function formatMovieList(value) {
  if (!value || value === "N/A") {
    return ["N/A"];
  }

  if (Array.isArray(value)) {
    return value.map((item) => {
      if (typeof item === "object" && item !== null) {
        return item.name || item.title || "N/A";
      }
      return String(item);
    });
  }

  if (typeof value === "object") {
    return Object.values(value).map(String);
  }

  return String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function escapeHTML(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function getImageUrl(value, imageSize = "w1280") {
  if (!value || value === "N/A") {
    return "";
  }

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  if (value.startsWith("/")) {
    return `https://image.tmdb.org/t/p/${imageSize}${value}`;
  }

  return "";
}

function createMetadata(label, values) {
  return `
        <p class="details-metadata-row">
            ${escapeHTML(label)}:
            ${values
              .map((value) => `<span>${escapeHTML(value)}</span>`)
              .join(", ")}
        </p>
    `;
}

window.showMovieDetails = function (movie) {
  const main = document.getElementById("main-content");
  const page = document.querySelector(".page");

  if (!main || !page) {
    console.error("Main content or page wrapper not found.");
    return;
  }

  // Save original listing page only once
  if (!originalMainContent) {
    originalMainContent = Array.from(main.childNodes);
    originalMainClass = main.className;
    originalBackground = page.style.getPropertyValue("--movie-backdrop");
    originalBackdropColor = page.style.getPropertyValue("--backdrop-color");
  }

  // Movie information
  const title = getMovieField(movie, ["title", "Title"], "Untitled");

  const poster = getImageUrl(
    getMovieField(movie, ["img_url", "image", "poster", "Image"], ""),
    "w500",
  );

  const backdrop = getImageUrl(
    getMovieField(
      movie,
      [
        "backdrop_url",
        "backdrop",
        "backdrop_path",
        "Backdrop",
        "background_url",
        "background",
      ],
      "",
    ),
    "w1280",
  );

  const backgroundImage = backdrop || poster;
  const backdropColor = "black";

  const ratingValue = Number(getMovieField(movie, ["rating", "Rating"], 0));

  const rating =
    ratingValue <= 10 ? Math.round(ratingValue * 10) : Math.round(ratingValue);
  
  const rating_star =
    "★".repeat(Math.floor(rating/20)) + "☆".repeat(5 - Math.floor(rating/20));

  const year = getMovieField(movie, ["year", "Year"]);
  const duration = getMovieField(movie, ["duration", "runtime", "Runtime"]);

  const description = getMovieField(movie, [
    "description",
    "overview",
    "Description",
  ]);

  const genres = formatMovieList(
    getMovieField(movie, ["genres", "genre", "Genre"], []),
  );

  const countries = formatMovieList(
    getMovieField(movie, ["countries", "country", "Country"], []),
  );

  const director = formatMovieList(
    getMovieField(movie, ["director", "Director"]),
  );

  const cast = formatMovieList(
    getMovieField(movie, ["cast", "Cast", "actors"], []),
  );

  // Change background according to selected movie
  page.style.setProperty(
    "--movie-backdrop",
    backgroundImage
      ? `url("${backgroundImage.replace(/["\\]/g, "\\$&")}")`
      : "none",
  );

  page.style.setProperty(
    "--backdrop-color",
    backdropColor
      ? "black"
      : "none",
  );

  // Replace listing content with details page
  main.className = "details-layout";

  main.innerHTML = `
        <button class="details-back-button" id="details-back-button">
            ← Back to Movies
        </button>

        <aside class="details-poster-section">

            <img
                src="${escapeHTML(poster)}"
                alt="${escapeHTML(title)} Poster"
                class="details-poster"
            >

            <button class="details-like-button">
                <span class="details-plus">✚</span>
                Add like...
                <span class="details-arrow">⌄</span>
            </button>

        </aside>

        <section class="details-info">

            <h1 class="details-title">
                ${escapeHTML(title)}
            </h1>

            <div class="details-stats">

                <div class="details-rating-circle">
                    ${rating}%
                </div>

                <div class="details-stars">
                    <span class="rating" >${escapeHTML(String(rating_star))}</span>
                    <small>
                        ${escapeHTML(String(ratingValue))} rating
                    </small>
                </div>

                <div class="details-duration">
                    ${escapeHTML(duration)}
                </div>

                <div class="details-year">
                    ${escapeHTML(year)}
                </div>

                <span class="details-hd">HD</span>

            </div>

            <p class="details-description">
                <strong>Watch ${escapeHTML(title)} on Soap2Day.</strong>
                ${escapeHTML(description)}
            </p>

            <div class="details-metadata">

                ${createMetadata("Genre", genres)}

                ${createMetadata("Country", countries)}

                ${createMetadata("Director", director)}

                ${createMetadata("Cast", cast)}

            </div>

        </section>
    `;

  // Back button
  document
    .getElementById("details-back-button")
    .addEventListener("click", function () {
      main.className = originalMainClass;
      document.body.style.overflow = "";
      document.querySelector(".circle-1").style.display = "block";
      document.querySelector(".circle-2").style.display = "block";
      document.querySelector(".circle-3").style.display = "block";
      document.querySelector(".circle-4").style.display = "block";
      main.replaceChildren(...originalMainContent);

      if (originalBackground) {
        page.style.setProperty("--movie-backdrop", originalBackground);
        page.style.setProperty("--backdrop-color", originalBackdropColor);
      } else {
        page.style.removeProperty("--movie-backdrop");
        page.style.removeProperty("--backdrop-color");
      }

      originalMainContent = null;
      originalMainClass = null;
      originalBackground = null;
      originalBackdropColor = null;
    });

  // Like button
  const likeButton = main.querySelector(".details-like-button");

  likeButton.addEventListener("click", function () {
    this.classList.toggle("details-liked");

    this.innerHTML = this.classList.contains("details-liked")
      ? '<span class="details-plus">✓</span> Added to favourites'
      : '<span class="details-plus">✚</span> Add like... <span class="details-arrow">⌄</span>';
  });
};
