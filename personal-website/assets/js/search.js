(function () {
  "use strict";

  const input = document.querySelector("[data-search-client]");
  if (!input) return;

  const results = document.getElementById("search-results");
  const status = document.getElementById("search-status");
  let clientPromise = null;
  let timer = null;

  const getClient = () => {
    if (!clientPromise) {
      clientPromise = import(input.dataset.searchClient).then(async ({ createSearch }) => {
        const client = createSearch();
        await client.init();
        return client;
      });
    }
    return clientPromise;
  };

  input.addEventListener("focus", () => getClient(), { once: true });

  input.addEventListener("input", () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(async () => {
      const query = input.value.trim();
      results.replaceChildren();
      if (!query) {
        status.textContent = "";
        return;
      }

      status.textContent = "Searching…";
      try {
        const client = await getClient();
        const { total, results: hits } = await client.search(query, { limit: 20 });
        results.replaceChildren(
          ...hits.map((hit) => {
            const link = document.createElement("a");
            link.className = "list-group-item list-group-item-action";
            link.href = hit.url;

            const title = document.createElement("div");
            title.className = "fw-bold";
            title.textContent = hit.title || hit.url;

            const crumbs = Array.isArray(hit.localCrumbs) && hit.localCrumbs.length
              ? hit.localCrumbs.join(" › ")
              : "";
            const crumb = document.createElement("div");
            crumb.className = "text-muted small";
            crumb.textContent = crumbs;

            const snippet = document.createElement("div");
            snippet.className = "text-muted small";
            snippet.textContent = hit.snippet || "";

            link.append(title);
            if (crumbs) link.append(crumb);
            link.append(snippet);
            return link;
          }),
        );
        status.textContent = total === 0 ? "No results." : `${total} result${total === 1 ? "" : "s"}.`;
      } catch (error) {
        status.textContent = "Search is unavailable right now.";
        console.error(error);
      }
    }, 150);
  });

  const initial = new URLSearchParams(window.location.search).get("q");
  if (initial) {
    input.value = initial;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "/" && document.activeElement !== input) {
      event.preventDefault();
      input.focus();
    }
  });
})();
