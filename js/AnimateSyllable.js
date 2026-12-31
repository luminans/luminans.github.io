/*jslint browser: true*/
/*global $*/

function initialize(svg) {
  var delay = 0,
    speed = HangulConstants.lettering.fallbackSpeed,
    duration = 0,
    paths = $("path", svg),
    length;
  Array.from(paths).forEach(function (path) {
    delay += duration + HangulConstants.lettering.fallbackGapMs;
    length = path.getTotalLength();
    duration = length / speed;
    $(path)
      .css("transition", "none")
      .attr("data-duration", duration)
      .attr("data-delay", delay)
      .attr("stroke-dashoffset", length)
      .attr("stroke-dasharray", length + "," + length);
  });
}

function animate(svg) {
  var delay,
    length,
    duration,
    paths = $("path", svg);
  Array.from(paths).forEach(function (path) {
    delay = $(path).attr("data-delay");
    duration = $(path).attr("data-duration");
    length = $(path).attr("stroke-dashoffset");
    $(path).css(
      "animation",
      "letter-stroke-reveal 0s " + delay + "ms forwards",
    );
    $(path)
      .css(
        "transition",
        "stroke-dashoffset " + duration + "ms " + delay + "ms linear",
      )
      .attr("stroke-dashoffset", "0");
  });
}
