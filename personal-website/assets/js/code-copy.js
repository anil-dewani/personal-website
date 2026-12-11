(function () {
  "use strict";

  const blocks = document.querySelectorAll(".markdown pre > code");
  for (const code of blocks) {
    const pre = code.parentElement;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "code-copy";
    button.textContent = "Copy";
    button.setAttribute("aria-label", "Copy code");
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(code.innerText);
        button.textContent = "Copied";
        window.setTimeout(() => {
          button.textContent = "Copy";
        }, 1500);
      } catch {
        button.textContent = "Copy failed";
      }
    });
    pre.append(button);
  }
})();
