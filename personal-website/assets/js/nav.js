(function () {
  "use strict";

  const toggler = document.querySelector(".navbar-toggler");
  const menu = document.getElementById("navbar-menu");
  if (!toggler || !menu) return;

  const setOpen = (open) => {
    menu.classList.toggle("show", open);
    toggler.setAttribute("aria-expanded", String(open));
  };

  toggler.addEventListener("click", () => {
    setOpen(!menu.classList.contains("show"));
  });

  menu.addEventListener("click", (event) => {
    if (event.target.closest("a") && window.matchMedia("(max-width: 767.98px)").matches) {
      setOpen(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.classList.contains("show")) {
      setOpen(false);
      toggler.focus();
    }
  });
})();
