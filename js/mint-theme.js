(() => {
  const key = "pathologyTrainerThemeV1";
  const system = matchMedia("(prefers-color-scheme: dark)");
  const choices = ["system", "light", "dark"];

  function savedTheme() {
    try {
      const value = localStorage.getItem(key);
      if (choices.includes(value)) return value;
    } catch {}
    return "system";
  }

  function apply() {
    const preference = savedTheme();
    const theme = preference === "system" ? (system.matches ? "dark" : "light") : preference;
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#111A17" : "#F3F8F6");
    for (const toggle of document.querySelectorAll("[data-mint-theme]")) {
      if (toggle.type === 'radio') toggle.checked = toggle.value === preference;
      else toggle.value = preference;
    }
  }

  apply();
  system.addEventListener("change", apply);
  window.addEventListener("storage", event => { if (event.key === key || event.key === null) apply(); });
  document.addEventListener("DOMContentLoaded", apply);
  document.addEventListener("mint:controls", apply);
  document.addEventListener("change", event => {
    if (!event.target.matches("[data-mint-theme]") || !choices.includes(event.target.value)) return;
    try { localStorage.setItem(key, event.target.value); } catch {}
    apply();
  });
})();
