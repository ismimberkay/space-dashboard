(function () {
  try {
    var root = document.documentElement;
    var rawTheme = localStorage.getItem("space-dashboard.theme");
    var pref = rawTheme ? JSON.parse(rawTheme) : "system";
    var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    var dark = pref === "dark" || (pref !== "light" && prefersDark);
    root.classList.toggle("dark", dark);
    root.classList.toggle("light", !dark);
    var nightVision = JSON.parse(localStorage.getItem("space-dashboard.nightVision") || "false") === true;
    root.classList.toggle("night-vision", nightVision);
  } catch (error) {
    // Storage may be blocked; the default dark theme stays active.
  }
})();
