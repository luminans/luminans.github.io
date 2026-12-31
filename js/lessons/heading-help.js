// Create the same narration and reading controls for each annotated lesson note.
(function () {
  document.querySelectorAll("[data-lesson-controls]").forEach(function (group) {
    var id = group.getAttribute("data-lesson-controls");
    group.insertAdjacentHTML(
      "afterbegin",
      '<button class="lesson-icon lesson-listen" type="button" data-note="' +
        id +
        '" aria-label="Listen to the explanation"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg></button>' +
        '<button class="lesson-icon lesson-read" type="button" data-note="' +
        id +
        '" aria-expanded="false" aria-controls="' +
        id +
        '" aria-label="Read the explanation"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" /><path d="M8 9h8M8 12.5h5" /></svg></button>',
    );
  });
})();
