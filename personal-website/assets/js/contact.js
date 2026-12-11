(function () {
  "use strict";

  const form = document.getElementById("contact-form");
  if (!form) return;

  const status = document.getElementById("contact-status");
  const button = form.querySelector('button[type="submit"]');

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    status.textContent = "";
    status.className = "mt-3";
    button.disabled = true;

    const data = new FormData(form);
    let token = data.get("cf-turnstile-response");

    if (!token && typeof window.loadTurnstile === "function") {
      window.loadTurnstile();
      status.textContent = "Completing verification…";
      const started = Date.now();
      while (!token && Date.now() - started < 10000) {
        await new Promise((resolve) => setTimeout(resolve, 250));
        const field = form.querySelector('input[name="cf-turnstile-response"]');
        token = field ? field.value : "";
      }
    }

    if (!token) {
      status.textContent = "Please complete the Turnstile verification.";
      status.classList.add("text-danger");
      button.disabled = false;
      return;
    }

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          email: data.get("email"),
          message: data.get("message"),
          website: data.get("website"),
          turnstileToken: token,
        }),
      });

      const result = await response.json().catch(() => ({}));
      if (response.ok && result.ok) {
        form.reset();
        status.textContent = "Thanks — your message has been sent.";
        status.classList.add("text-success");
      } else {
        status.textContent = result.error || "Something went wrong. Please try again.";
        status.classList.add("text-danger");
      }
    } catch {
      status.textContent = "Network error. Please try again.";
      status.classList.add("text-danger");
    } finally {
      button.disabled = false;
      if (window.contactWidgetId && window.turnstile) {
        window.turnstile.reset(window.contactWidgetId);
      }
    }
  });
})();
