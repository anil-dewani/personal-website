(function () {
  "use strict";

  const links = Array.from(document.querySelectorAll("[data-lightbox]"));
  const dialog = document.getElementById("photo-lightbox");
  if (!links.length || !dialog) return;

  const image = document.getElementById("photo-lightbox-image");
  const caption = document.getElementById("photo-lightbox-caption");
  let index = 0;
  let lastFocus = null;

  const show = (nextIndex) => {
    index = (nextIndex + links.length) % links.length;
    const link = links[index];
    image.src = link.dataset.full;
    image.alt = link.dataset.title || "";
    caption.textContent = [link.dataset.title, link.dataset.location].filter(Boolean).join(" — ");
    dialog.setAttribute("aria-label", `Photo: ${link.dataset.title || ""}`);
  };

  links.forEach((link, linkIndex) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      lastFocus = link;
      show(linkIndex);
      dialog.showModal();
    });
  });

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
