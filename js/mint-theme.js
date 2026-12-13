(() => {
  const key = "pathologyTrainerThemeV1";
  const system = matchMedia("(prefers-color-scheme: dark)");
  const choices = [
    { value: "light", icon: "sun", label: "Светлая" },
    { value: "dark", icon: "moon", label: "Тёмная" },
    { value: "system", icon: "monitor", label: "Как в системе" }
  ];
  const validTheme = value => choices.some(choice => choice.value === value);
  const icon = (name, cssClass = "ico") => `<svg class="${cssClass}" aria-hidden="true"><use href="assets/mint/icons.svg#${name}"></use></svg>`;

  function savedTheme() {
    try {
      const value = localStorage.getItem(key);
      if (validTheme(value)) return value;
    } catch {}
    return "system";
  }

  let preference = savedTheme();

  function apply() {
    const theme = preference === "system" ? (system.matches ? "dark" : "light") : preference;
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#111A17" : "#F3F8F6");
    for (const toggle of document.querySelectorAll("[data-mint-theme]")) {
      if (toggle.type === "radio") toggle.checked = toggle.value === preference;
      else toggle.setAttribute("aria-pressed", String(toggle.value === preference));
    }
    document.querySelector("[data-mint-theme-icon] use")?.setAttribute(
      "href", `assets/mint/icons.svg#${choices.find(choice => choice.value === preference).icon}`
    );
  }

  function selectTheme(value) {
    preference = value;
    try { localStorage.setItem(key, value); } catch {}
    apply();
  }

  function setupPicker() {
    const control = document.querySelector("[data-mint-theme-control]");
    if (!control) return;
    control.innerHTML = `
      <button class="mint-theme-trigger" type="button" aria-label="Цветовая тема" aria-expanded="false" aria-controls="mint-theme-panel">
        <span data-mint-theme-icon>${icon("monitor")}</span>
      </button>
      <div class="mint-theme-panel" id="mint-theme-panel" role="group" aria-labelledby="mint-theme-title" hidden>
        <p id="mint-theme-title">Тема оформления</p>
        ${choices.map(({ value, icon: name, label }) => `
          <button type="button" class="mint-theme-choice" data-mint-theme value="${value}" aria-pressed="false">
            ${icon(name)}<span>${label}</span>${icon("check", "ico mint-theme-check")}
          </button>`).join("")}
      </div>`;

    const trigger = control.querySelector(".mint-theme-trigger");
    const panel = control.querySelector(".mint-theme-panel");

    function close(restoreFocus = false) {
      if (panel.hidden) return;
      panel.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
      if (restoreFocus) trigger.focus();
    }

    trigger.addEventListener("click", () => {
      if (!panel.hidden) return close(true);
      panel.hidden = false;
      trigger.setAttribute("aria-expanded", "true");
      panel.querySelector(".mint-theme-choice").focus();
    });
    panel.addEventListener("click", event => {
      const choice = event.target.closest("[data-mint-theme]");
      if (!choice) return;
      selectTheme(choice.value);
      close(true);
    });
    control.addEventListener("keydown", event => {
      if (event.key !== "Escape" || panel.hidden) return;
      event.stopPropagation();
      close(true);
    });
    control.addEventListener("focusout", event => {
      if (!control.contains(event.relatedTarget)) close();
    });
    document.addEventListener("click", event => {
      if (!control.contains(event.target)) close();
    });
    window.addEventListener("hashchange", () => close());
  }

  apply();
  system.addEventListener("change", apply);
  window.addEventListener("storage", event => {
    if (event.key !== key && event.key !== null) return;
    preference = savedTheme();
    apply();
  });
  document.addEventListener("DOMContentLoaded", () => {
    setupPicker();
    apply();
  });
  document.addEventListener("mint:controls", apply);
  document.addEventListener("change", event => {
    if (!event.target.matches("input[type=radio][data-mint-theme]") || !validTheme(event.target.value)) return;
    selectTheme(event.target.value);
  });
})();
