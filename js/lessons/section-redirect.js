// Preserve bookmarks to sections moved into their own lesson pages.
(function () {
  function redirectSection() {
    let id;
    try {
      id = decodeURIComponent(location.hash.slice(1));
    } catch {
      return;
    }
    const anchor = document.getElementById(id);
    const target = anchor && anchor.getAttribute("data-lesson-redirect");
    if (target) {
      location.replace(new URL(target, document.baseURI).href + location.hash);
    }
  }
  window.addEventListener("hashchange", redirectSection);
  redirectSection();
})();
