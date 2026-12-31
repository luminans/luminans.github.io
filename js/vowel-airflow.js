(function () {
  "use strict";
  var ns = "http://www.w3.org/2000/svg",
    transforms = window.vowelProfileTransforms,
    blueY = HangulConstants.vowelProfile.blueY,
    roundedBlue = HangulConstants.vowelProfile.roundedBlue,
    contours = HangulConstants.vowelProfile.contours;

  function element(tag, attributes) {
    var node = document.createElementNS(ns, tag);
    Object.keys(attributes).forEach(function (key) {
      node.setAttribute(key, attributes[key]);
    });
    return node;
  }

  function showContour(wrapper, frame) {
    var overlay = wrapper.querySelector("svg"),
      contour = contours[frame],
      t = transforms[frame],
      spots = overlay.querySelectorAll("[data-pressure]"),
      reference = overlay.querySelector("[data-reference]"),
      showReference = /^(02|04|05|06|07)$/.test(frame);
    overlay.style.display = contour || showReference ? "" : "none";
    reference.style.display = showReference ? "" : "none";
    if (showReference) {
      var blueBall = reference.querySelector("ellipse"),
        position =
          frame === "02" || frame === "04" || frame === "05" || frame === "06"
            ? roundedBlue
            : { cx: 84.7, cy: blueY, rx: 13, ry: 10 };
      Object.keys(position).forEach(function (key) {
        blueBall.setAttribute(key, position[key]);
      });
    }
    spots.forEach(function (spot) {
      spot.style.display = contour ? "" : "none";
    });
    overlay.setAttribute(
      "aria-label",
      (contour ? contour.label + " air pressure" : "") +
        (showReference ? "; blue ㆍ reference" : ""),
    );
    if (!contour) return;
    Array.prototype.forEach.call(spots, function (spot, index) {
      var scale = index === 0 ? 1.2 : 1,
        x = frame === "07" ? 108 : t.c * contour.x - t.s * contour.y + t.x,
        y =
          frame === "07"
            ? 78
            : frame === "04" || frame === "05"
              ? roundedBlue.cy
              : t.s * contour.x + t.c * contour.y + t.y,
        // The tangent of the palatal curve at the ㅗ pressure center.
        rotation =
          frame === "07"
            ? -38.8
            : frame === "04"
              ? 0
              : (Math.atan2(t.s, t.c) * 180) / Math.PI +
                (frame === "06" ? 26.74 : 0);
      spot.setAttribute("cx", x);
      spot.setAttribute("cy", y);
      spot.setAttribute(
        "transform",
        "rotate(" + rotation + " " + x + " " + y + ")",
      );
      spot.setAttribute("rx", contour.rx * scale);
      spot.setAttribute("ry", contour.ry * scale);
    });
  }

  function showHead(wrapper, frame) {
    var head = wrapper.querySelector(".vowel-head"),
      back = wrapper.querySelector(".vowel-back"),
      upperTeeth = wrapper.querySelector(".vowel-upper-teeth"),
      lowerTeeth = wrapper.querySelector(".vowel-lower-teeth"),
      image = wrapper.querySelector(".articulate"),
      t = transforms[frame],
      angle = Math.atan2(t.s, t.c),
      blend = /^(02|04|05|06)$/.test(frame) ? 0.5 : 1,
      backAngle = blend * angle,
      backX = t.x,
      backY = t.y,
      // Anchor the rear wall beside the soft palate in the reference pose.
      anchorX = 21.605,
      anchorY = 55.041;
    if (blend !== 1) {
      backX =
        t.c * anchorX -
        t.s * anchorY +
        t.x -
        (Math.cos(backAngle) * anchorX - Math.sin(backAngle) * anchorY);
      backY =
        t.s * anchorX +
        t.c * anchorY +
        t.y -
        (Math.sin(backAngle) * anchorX + Math.cos(backAngle) * anchorY);
    }
    // The rounded frame is a complete reference-aligned drawing.
    [head, back, upperTeeth, lowerTeeth].forEach(function (layer) {
      layer.style.display = frame === "07" ? "none" : "";
    });
    if (frame === "07") return;
    head.style.left = (100 * t.x) / 170 + "%";
    head.style.top = (100 * t.y) / 144 + "%";
    head.style.transform = "rotate(" + angle + "rad)";
    back.style.left = (100 * backX) / 170 + "%";
    back.style.top = (100 * backY) / 144 + "%";
    back.style.transform = "rotate(" + backAngle + "rad)";
    // Carry the upper teeth with the registered head for ㅓ and ㅜ.
    upperTeeth.style.display = "";
    upperTeeth.style.transform =
      frame === "02" ||
      frame === "04" ||
      frame === "05" ||
      frame === "06" ||
      frame === "07"
        ? "translate(" +
          (100 * t.x) / 170 +
          "%, " +
          (100 * t.y) / 144 +
          "%) rotate(" +
          Math.atan2(t.s, t.c) +
          "rad) translate(" +
          (-100 * 4.7) / 170 +
          "%, " +
          (-100 * 13.89) / 144 +
          "%)"
        : "";
    lowerTeeth.style.display = frame === "06" ? "" : "none";
    if (frame === "06") {
      image.insertAdjacentElement("afterend", upperTeeth);
      upperTeeth.insertAdjacentElement("afterend", lowerTeeth);
    } else {
      wrapper.insertBefore(upperTeeth, image);
    }
  }

  document
    .querySelectorAll("#fonrite02, #fonrite04, #fonrite05, #fonrite06")
    .forEach(function (image) {
      var frame = image.id.slice(-2),
        wrapper = document.createElement("span"),
        head = document.createElement("span"),
        back = document.createElement("span"),
        upperTeeth = document.createElement("span"),
        lowerTeeth = document.createElement("span"),
        overlay = element("svg", { viewBox: "0 0 170 144", role: "img" }),
        defs = element("defs", {}),
        id = "pressure-" + frame,
        gradient = element("radialGradient", { id: id }),
        halo = element("radialGradient", { id: id + "-halo" }),
        blue = element("radialGradient", { id: id + "-blue" }),
        reference = element("g", { "data-reference": "" });
      wrapper.className = "vowel-airflow";
      wrapper.dataset.originalFrame = frame;
      image.parentNode.insertBefore(wrapper, image);
      back.className = "vowel-back";
      back.setAttribute("aria-hidden", "true");
      wrapper.appendChild(back);
      head.className = "vowel-head";
      head.setAttribute("aria-hidden", "true");
      wrapper.appendChild(head);
      upperTeeth.className = "vowel-upper-teeth";
      upperTeeth.setAttribute("aria-hidden", "true");
      wrapper.appendChild(upperTeeth);
      lowerTeeth.className = "vowel-lower-teeth";
      lowerTeeth.setAttribute("aria-hidden", "true");
      wrapper.appendChild(lowerTeeth);
      wrapper.appendChild(image);
      showHead(wrapper, frame);
      [
        ["0%", "#ff321b", ".99"],
        ["35%", "#ff4826", ".96"],
        ["70%", "#ff7033", ".78"],
        ["90%", "#ff9a50", ".32"],
        ["100%", "#ffb66a", "0"],
      ].forEach(function (stop) {
        gradient.appendChild(
          element("stop", {
            offset: stop[0],
            "stop-color": stop[1],
            "stop-opacity": stop[2],
          }),
        );
      });
      halo.appendChild(
        element("stop", {
          offset: "65%",
          "stop-color": "#fff",
          "stop-opacity": ".8",
        }),
      );
      halo.appendChild(
        element("stop", {
          offset: "100%",
          "stop-color": "#fff",
          "stop-opacity": "0",
        }),
      );
      [
        ["0%", "#0058ff", ".95"],
        ["35%", "#1677ff", ".9"],
        ["70%", "#509bff", ".65"],
        ["90%", "#83baff", ".25"],
        ["100%", "#b4d7ff", "0"],
      ].forEach(function (stop) {
        blue.appendChild(
          element("stop", {
            offset: stop[0],
            "stop-color": stop[1],
            "stop-opacity": stop[2],
          }),
        );
      });
      defs.appendChild(gradient);
      defs.appendChild(halo);
      defs.appendChild(blue);
      overlay.appendChild(defs);
      // Keep the neutral ㆍ at the same jaw-relative position in every profile.
      reference.appendChild(
        element("ellipse", {
          cx: 84.7,
          cy: 55.9,
          rx: 13,
          ry: 10,
          fill: "url(#" + id + "-blue)",
        }),
      );
      overlay.appendChild(reference);
      overlay.appendChild(
        element("ellipse", {
          "data-pressure": "",
          fill: "url(#" + id + "-halo)",
        }),
      );
      overlay.appendChild(
        element("ellipse", { "data-pressure": "", fill: "url(#" + id + ")" }),
      );
      wrapper.appendChild(overlay);
      showContour(wrapper, frame);
    });

  // ㅜ shares the unrotated ㅡ profile canvas and anatomy.
  (function () {
    var image = document.querySelector("#fonrite07"),
      wrapper,
      overlay,
      defs;
    if (!image) return;
    wrapper = image.parentElement;
    overlay = element("svg", {
      viewBox: "0 0 157.597 120.396",
      role: "img",
      "aria-label": "ㅜ air pressure and blue ㆍ reference",
    });
    defs = element("defs", {});
    [
      ["flat-blue", ["#0058ff", "#1677ff", "#509bff", "#b4d7ff"]],
      ["flat-red", ["#ff321b", "#ff4826", "#ff7033", "#ffb66a"]],
    ].forEach(function (entry) {
      var gradient = element("radialGradient", { id: entry[0] });
      ["0%", "35%", "70%", "100%"].forEach(function (offset, i) {
        gradient.appendChild(
          element("stop", {
            offset: offset,
            "stop-color": entry[1][i],
            "stop-opacity": [".99", ".94", ".75", "0"][i],
          }),
        );
      });
      defs.appendChild(gradient);
    });
    overlay.appendChild(defs);
    overlay.appendChild(
      element(
        "ellipse",
        Object.assign({}, roundedBlue, { fill: "url(#flat-blue)" }),
      ),
    );
    overlay.appendChild(
      element("ellipse", {
        cx: 108,
        cy: 78,
        rx: 13,
        ry: 9.3,
        fill: "url(#flat-red)",
        // Follow the tongue contour approaching the tip.
        transform: "rotate(-38.8 108 78)",
      }),
    );
    wrapper.appendChild(overlay);
  })();

  // Keep the pressure overlay and the displayed profile on the same frame.
  window.setVowelProfileFrame = function (image, frame) {
    var wrapper = image.parentElement;
    if (wrapper && wrapper.classList.contains("vowel-flat-profile")) {
      if (frame === null) frame = wrapper.dataset.restingFrame || "07";
      var source =
        HundliResources.images[
          frame === "03" && wrapper.dataset.restingFrame === "03"
            ? "aligned-speech-03"
            : frame === "07"
              ? "speech-07-flat-profile"
              : "speech-" + frame
        ];
      if (!source) return false;
      image.src = source;
      var overlay = wrapper.querySelector("svg");
      if (overlay) overlay.style.display = frame === "07" ? "" : "none";
      return true;
    }
    if (!wrapper || !wrapper.classList.contains("vowel-airflow")) return false;
    if (frame === null) frame = wrapper.dataset.originalFrame;
    if (!/^(00|01|02|03|04|05|06|07)$/.test(frame)) {
      wrapper.querySelector("svg").style.display = "none";
      return false;
    }
    image.src = HundliResources.images[HundliResources.profiles[frame].aligned];
    showHead(wrapper, frame);
    showContour(wrapper, frame);
    return true;
  };
})();
