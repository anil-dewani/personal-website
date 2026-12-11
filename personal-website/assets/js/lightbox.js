(function () {
  "use strict";

  const links = Array.from(document.querySelectorAll("[data-lightbox]"));
  const dialog = document.getElementById("photo-lightbox");
  if (!links.length || !dialog) return;

  const image = document.getElementById("photo-lightbox-image");
  const caption = document.getElementById("photo-lightbox-caption");
  let currentLinks = links;
  let index = 0;
  let lastFocus = null;

  const show = (nextIndex) => {
    if (!currentLinks.length) return;
    index = (nextIndex + currentLinks.length) % currentLinks.length;
    const link = currentLinks[index];
    image.src = link.dataset.full;
    image.alt = link.dataset.title || "";
    const place = [link.dataset.title, link.dataset.location].filter(Boolean).join(" — ");
    const details = [link.dataset.camera, link.dataset.date].filter(Boolean).join(" · ");
    caption.textContent = details ? `${place} · ${details}` : place;
    dialog.setAttribute("aria-label", `Photo: ${link.dataset.title || ""}`);
  };

  links.forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      currentLinks = links.filter((candidate) => !candidate.closest("[data-gallery-card]")?.hidden);
      lastFocus = link;
      show(Math.max(0, currentLinks.indexOf(link)));
      dialog.showModal();
    });
  });

  const filter = document.getElementById("photo-filter");
  if (filter) {
    const locations = [...new Set(links.map((link) => link.dataset.location).filter(Boolean))].sort();
    for (const location of locations) {
      const option = document.createElement("option");
      option.value = location;
      option.textContent = location;
      filter.append(option);
    }
    filter.addEventListener("change", () => {
      const value = filter.value;
      for (const link of links) {
        const card = link.closest("[data-gallery-card]");
        if (card) card.hidden = value !== "" && link.dataset.location !== value;
      }
    });
  }

  dialog.querySelector(".photo-lightbox-close").addEventListener("click", () => dialog.close());
  dialog.querySelector(".photo-lightbox-prev").addEventListener("click", () => show(index - 1));
  dialog.querySelector(".photo-lightbox-next").addEventListener("click", () => show(index + 1));

  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      show(index - 1);
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      show(index + 1);
    }
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  dialog.addEventListener("close", () => {
    image.removeAttribute("src");
    if (lastFocus) lastFocus.focus();
  });
})();
