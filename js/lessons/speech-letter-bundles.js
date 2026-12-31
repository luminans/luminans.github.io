// One template for every Speech Production + Letter Formation bundle,
// on every page: identical layout everywhere. The profile cell has a
// generous fixed height (185px) and the image is contained in it, so
// the subcaptions below never move when the mouth opens in animation.
(function () {
  function speechLetterBundleHTML(bundle) {
    var imgClass =
      (bundle.animated ? "articulatespeech " : "") +
      (bundle.flipped ? "fonleft" : "");
    var svgClass = bundle.animated ? "letterformation" : "";
    return (
      '<table class="table"><tbody style="text-align: center">' +
      '<tr class="speech-letter-artwork"><td style="border: none; height: 185px; vertical-align: middle">' +
      "<img" +
      (bundle.imgId ? ' id="' + bundle.imgId + '"' : "") +
      ' class="' +
      imgClass.trim() +
      '"' +
      " style=\"display: block; margin: 0 auto; width: 200px; height: 185px; object-fit: contain; object-position: center top; vertical-align: top; background: url('images/nasaltract.svg') center top no-repeat; background-size: 200px auto; z-index: 99\"" +
      [" src", '="', bundle.src, '"'].join("") +
      (bundle.alt ? ' alt="' + bundle.alt + '"' : "") +
      " /></td>" +
      '<td style="border: none; height: 185px; vertical-align: middle">' +
      "<svg" +
      (bundle.svgId ? ' id="' + bundle.svgId + '"' : "") +
      ' class="' +
      svgClass +
      '"' +
      " style=\"width: 150px; height: 150px; padding: 0; overflow: visible; fill: none; stroke: #020202; stroke-width: 4.5; stroke-linecap: round; stroke-linejoin: round; background: linear-gradient(to bottom, rgba(255, 255, 255, 0.7) 0%, rgba(255, 255, 255, 0.7) 100%), url('images/hundlipattern.svg') center center no-repeat; background-size: 100% 100%\"" +
      ' xmlns="http://www.w3.org/2000/svg" viewbox="0 0 100 100"></svg>' +
      "</td></tr>" +
      '<tr class="speech-letter-captions"><th style="text-align: center; border: none">Speech Production</th>' +
      '<th style="text-align: center; border: none">Letter Formation</th></tr>' +
      "</tbody></table>"
    );
  }
  document.querySelectorAll("figure.figure-center").forEach(function (figure) {
    var img = figure.querySelector(
      'img.articulatespeech, img[id$="-speech-profile"], #base-speech-profile, #raised-speech-profile',
    );
    if (!img) return;
    var svg = figure.querySelector("svg");
    figure.innerHTML = speechLetterBundleHTML({
      animated: img.classList.contains("articulatespeech"),
      flipped: img.classList.contains("fonleft"),
      imgId: img.id || "",
      svgId: svg ? svg.id || "" : "",
      src: img.getAttribute("src") || "images/speech00.svg",
      alt: img.getAttribute("alt") || "",
    });
  });
})();
