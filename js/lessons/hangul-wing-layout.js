document.addEventListener("DOMContentLoaded", function () {
  document
    .querySelectorAll(".wing-letter-table .table-hangul-svg")
    .forEach(function (svg) {
      if (svg.closest(".consonant-wing-table thead")) {
        svg.setAttribute("viewBox", "17 -13 66 66");
        return;
      }
      var bounds = svg.getBBox(),
        viewport = svg.viewBox.baseVal;
      if (!bounds.width && !bounds.height) return;
      svg.setAttribute(
        "viewBox",
        [
          bounds.x + bounds.width / 2 - viewport.width / 2,
          bounds.y + bounds.height / 2 - viewport.height / 2,
          viewport.width,
          viewport.height,
        ].join(" "),
      );
    });
  var vowelTable = document.querySelector(
    ".wing-letter-table:not(.consonant-wing-table)",
  );
  var reference = document.querySelector(
    ".consonant-wing-table tbody tr:nth-child(2)",
  );
  function syncLetterRows() {
    vowelTable.style.setProperty(
      "--wing-letter-row-height",
      reference.getBoundingClientRect().height + "px",
    );
  }
  syncLetterRows();
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(syncLetterRows).observe(reference);
  } else {
    window.addEventListener("resize", syncLetterRows);
  }
});
