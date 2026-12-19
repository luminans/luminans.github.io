"""Build vowel profiles with a shared lower jaw. Run from any directory."""
from copy import deepcopy
from pathlib import Path
import json
import math
import re
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
NS = "http://www.w3.org/2000/svg"
ET.register_namespace("", NS)


def tag(name):
    return f"{{{NS}}}{name}"


def jaw_path(root, fill):
    return next(p for p in root.findall(tag("path")) if p.get("fill") == fill)


def absolute_segments(path):
    """Expand the line and Bézier commands used in the profile outlines."""
    tokens = re.findall(r"[A-Za-z]|[-+]?(?:\d*\.\d+|\d+\.?\d*)", path)
    segments, i, command, current, control, start = [], 0, None, (0, 0), None, None
    while i < len(tokens):
        if tokens[i].isalpha():
            command = tokens[i]
            i += 1
        op = command.lower()
        if op == "z":
            segments.append(("Z", []))
            current, control = start, None
            continue
        n = {"m": 2, "l": 2, "h": 1, "v": 1, "c": 6, "s": 4}[op]
        values = list(map(float, tokens[i:i+n]))
        i += n
        x, y = current
        relative = command.islower()
        if op == "h":
            points = [(values[0] + (x if relative else 0), y)]
        elif op == "v":
            points = [(x, values[0] + (y if relative else 0))]
        else:
            points = [(values[j] + (x if relative else 0),
                       values[j+1] + (y if relative else 0)) for j in range(0, n, 2)]
        if op == "s":
            reflected = (2*x-control[0], 2*y-control[1]) if control else current
            points.insert(0, reflected)
        kind = "C" if op in ("c", "s") else "M" if op == "m" else "L"
        segments.append((kind, points))
        current = points[-1]
        control = points[-2] if kind == "C" else None
        if op == "m":
            start = current
            command = "l" if relative else "L"
    return segments


def serialize_segments(segments):
    return " ".join(kind + " ".join(f"{x:.3f},{y:.3f}" for x, y in points)
                    for kind, points in segments)


def sample_lip(path, count=256):
    """Sample the closed lip outline at equal distances for rigid registration."""
    tokens = re.findall(r"[A-Za-z]|[-+]?(?:\d*\.\d+|\d+\.?\d*)", path)
    points, i, command, current, control, start = [], 0, None, (0, 0), None, None
    while i < len(tokens):
        if tokens[i].isalpha():
            command = tokens[i]
            i += 1
        op = command.lower()
        if op == "z":
            points.append(start)
            current, control = start, None
            continue
        n = {"m": 2, "l": 2, "h": 1, "v": 1, "c": 6, "s": 4}[op]
        values = list(map(float, tokens[i:i + n]))
        i += n
        x, y = current
        relative = command.islower()
        if op == "h":
            end = (values[0] + (x if relative else 0), y)
        elif op == "v":
            end = (x, values[0] + (y if relative else 0))
        else:
            pairs = [(values[j] + (x if relative else 0),
                      values[j + 1] + (y if relative else 0))
                     for j in range(0, n, 2)]
            end = pairs[-1]
        if op == "m":
            start = end
            points.append(end)
            command = "l" if relative else "L"
        elif op in ("c", "s"):
            if op == "c":
                a, b, end = pairs
            else:
                a = (2 * x - control[0], 2 * y - control[1]) if control else current
                b, end = pairs
            for step in range(1, 33):
                t = step / 32
                points.append(tuple((1-t)**3 * current[k] + 3*(1-t)**2*t*a[k]
                                    + 3*(1-t)*t*t*b[k] + t**3*end[k] for k in (0, 1)))
            control = b
        else:
            points.append(end)
        current = end
        if op not in ("c", "s"):
            control = None
    lengths = [0.0]
    for a, b in zip(points, points[1:]):
        lengths.append(lengths[-1] + math.dist(a, b))
    result, j = [], 1
    for step in range(count):
        distance = lengths[-1] * step / count
        while j < len(lengths) - 1 and lengths[j] < distance:
            j += 1
        span = lengths[j] - lengths[j - 1]
        t = (distance - lengths[j - 1]) / span if span else 0
        result.append(tuple(points[j - 1][k] * (1-t) + points[j][k] * t for k in (0, 1)))
    return result


def register_lip(source, reference):
    """Least-squares rigid transform from a source lip to the ㅗ reference."""
    a, b = sample_lip(source), sample_lip(reference)
    ac = tuple(sum(p[k] for p in a) / len(a) for k in (0, 1))
    bc = tuple(sum(p[k] for p in b) / len(b) for k in (0, 1))
    dot = cross = 0.0
    for p, q in zip(a, b):
        x, y = p[0] - ac[0], p[1] - ac[1]
        u, v = q[0] - bc[0], q[1] - bc[1]
        dot += x*u + y*v
        cross += x*v - y*u
    angle = math.atan2(cross, dot)
    c, s = math.cos(angle), math.sin(angle)
    tx = bc[0] - c*ac[0] + s*ac[1] + 4.7
    ty = bc[1] - s*ac[0] - c*ac[1] + 13.89
    return c, s, tx, ty


def register_jaw(source, reference):
    """Fit the source jaw to the reference without changing its scale."""
    a, b = sample_lip(source), sample_lip(reference)
    ac = tuple(sum(p[k] for p in a) / len(a) for k in (0, 1))
    bc = tuple(sum(p[k] for p in b) / len(b) for k in (0, 1))
    dot = cross = 0.0
    for p, q in zip(a, b):
        x, y = p[0] - ac[0], p[1] - ac[1]
        u, v = q[0] - bc[0], q[1] - bc[1]
        dot += x*u + y*v
        cross += x*v - y*u
    angle = math.atan2(cross, dot)
    c, s = math.cos(angle), math.sin(angle)
    return c, s, bc[0] - c*ac[0] + s*ac[1], bc[1] - s*ac[0] - c*ac[1]


def tongue_head_registration(source, reference):
    """Register the first tongue contour's endpoints to position the head."""
    def first_curve(path):
        match = re.match(r"M([^c]+)c([^a-zA-Z]+)", path)
        numbers = r"[-+]?(?:\d*\.\d+|\d+\.?\d*)"
        start = list(map(float, re.findall(numbers, match.group(1))))
        curve = list(map(float, re.findall(numbers, match.group(2))))
        return start, (start[0] + curve[4], start[1] + curve[5])

    a, b = first_curve(source)
    u, v = first_curve(reference)
    angle = math.atan2(v[1]-u[1], v[0]-u[0]) - math.atan2(b[1]-a[1], b[0]-a[0])
    c, s = math.cos(angle), math.sin(angle)
    return c, s, u[0] + 4.7 - c*a[0] + s*a[1], u[1] + 13.89 - s*a[0] - c*a[1]


def move_upper_lip(path, displacement):
    """Move the upper-lip end of the reference outline, keeping the jaw fixed."""
    tokens = re.findall(r"[A-Za-z]|[-+]?(?:\d*\.\d+|\d+\.?\d*)", path)
    segments, i, command, x, y = [], 0, None, 0.0, 0.0
    while i < len(tokens):
        if tokens[i].isalpha():
            command = tokens[i]
            i += 1
        op = command.lower()
        if op == "z":
            segments.append(("Z", []))
            command = None
            continue
        count = {"m": 2, "c": 6, "l": 2, "h": 1}[op]
        values = list(map(float, tokens[i:i + count]))
        i += count
        relative = command.islower()
        if op == "h":
            points = [(x + values[0] if relative else values[0], y)]
            kind = "L"
        else:
            points = [(values[j] + (x if relative else 0),
                       values[j + 1] + (y if relative else 0))
                      for j in range(0, count, 2)]
            kind = op.upper()
        x, y = points[-1]
        segments.append((kind, points))
        if op == "m":
            command = "l" if relative else "L"

    curves = [j for j, (kind, _) in enumerate(segments) if kind == "C"]
    # Only the upper-lip tip and its adjoining curves move. In particular,
    # the chin-to-lip curve remains identical to the reference jaw.
    weights = {0: [1], curves[0]: [0.8, 0.25, 0],
               curves[-2]: [0, 0.3, 0.65], curves[-1]: [0.9, 1, 1]}
    result = []
    for j, (kind, points) in enumerate(segments):
        offsets = weights.get(j, [0] * len(points))
        coords = []
        for (px, py), w in zip(points, offsets):
            shift_x, shift_y = displacement(px, py)
            coords.append(f"{px + shift_x * w:.3f},{py + shift_y * w:.3f}")
        result.append(kind + " ".join(coords))
    return " ".join(result)


profiles = {
    # Source file, lower-lip bounding-box origin, and jaw fill.
    "00": ("speech00.svg", 104.927, 79.430, "url(#b)"),
    "01": ("speech01.svg", 104.927, 79.430, "url(#b)"),
    "02": ("speech02-no-dot.svg", 98.482, 90.098, "url(#b)"),
    "03": ("speech03.svg", 104.927, 79.430, "url(#b)"),
    "04": ("speech04.svg", 95.045, 97.783, "url(#b)"),
    "05": ("speech05.svg", 102.156, 84.370, "url(#b)"),
    "06": ("speech06.svg", 98.482, 90.098, "url(#b)"),
    "07": ("speech07.svg", 104.933, 79.428, "url(#d)"),
}
images = ROOT / "images"
master = ET.parse(images / profiles["06"][0]).getroot()
master_jaw = deepcopy(jaw_path(master, "url(#b)"))
master_jaw.set("fill", "url(#shared-jaw)")
master_gradient = deepcopy(next(g for g in master.findall(tag("radialGradient"))
                                if g.get("id") == "b"))
master_gradient.set("id", "shared-jaw")
master_lip = deepcopy(master.findall(tag("path"))[0])
master_lip.set("fill", "url(#shared-lip)")
master_teeth = deepcopy(jaw_path(master, "#B8B8B8"))
master_tongue = deepcopy(jaw_path(master, "url(#d)"))
master_tongue.set("fill", "url(#shared-tongue)")
tongue_gradient = deepcopy(next(g for g in master.findall(tag("radialGradient"))
                                if g.get("id") == "d"))
tongue_gradient.set("id", "shared-tongue")
lip_gradient = deepcopy(next(g for g in master.findall(tag("radialGradient"))
                             if g.get("id") == "a"))
lip_gradient.set("id", "shared-lip")
reference_transform = "translate(4.700 13.890)"
reference_lip = master.findall(tag("path"))[0].get("d")
reference_tip = tuple(map(float, re.findall(r"[-+]?(?:\d*\.\d+|\d+\.?\d*)",
                                            master_jaw.get("d"))[:2]))
transforms = {}
for number, (filename, _, _, _) in profiles.items():
    source = ET.parse(images / filename).getroot()
    lip = source.findall(tag("path"))[0].get("d")
    c, s, tx, ty = register_lip(lip, reference_lip)
    if number in ("02", "04", "05", "06"):
        flat_source = ET.parse(images / "speech03.svg").getroot()
        c, s, tx, ty = register_jaw(jaw_path(source, "url(#b)").get("d"),
                                     jaw_path(flat_source, "url(#b)").get("d"))
    elif number == "07":
        # Align the original ㅜ head, palate and nose to the shared tongue,
        # using the tongue's own contour rather than the lower lip.
        c, s, tx, ty = tongue_head_registration(
            jaw_path(source, "url(#e)").get("d"), master_tongue.get("d"))
    transforms[number] = (c, s, tx, ty)

transform_data = {number: {"c": round(c, 9), "s": round(s, 9),
                           "x": round(tx, 6), "y": round(ty, 6)}
                  for number, (c, s, tx, ty) in transforms.items()}
(ROOT / "js" / "vowel-profile-transforms.js").write_text(
    "window.vowelProfileTransforms = " + json.dumps(transform_data, ensure_ascii=True) + ";\n",
    encoding="utf-8")

# Keep the rear profile with the upper jaw and head in its original pose.
nasal = ET.parse(images / "nasaltract.svg").getroot()
head = deepcopy(nasal)
head.remove(jaw_path(head, "#B8B8B8"))
rear = deepcopy(head)
rear_path = jaw_path(rear, "url(#b)")
for child in list(rear):
    if child.tag == tag("path") and child is not rear_path:
        rear.remove(child)
head.remove(jaw_path(head, "url(#b)"))
ET.ElementTree(rear).write(images / "vowel-back.svg", encoding="utf-8", xml_declaration=True)
ET.ElementTree(head).write(images / "vowel-head.svg", encoding="utf-8", xml_declaration=True)
throat = deepcopy(nasal)
upper_teeth = jaw_path(throat, "#B8B8B8")
for child in list(throat):
    if child.tag == tag("path"):
        throat.remove(child)
throat.set("width", "170")
throat.set("height", "144")
throat.set("viewBox", "0 0 170 144")
teeth_layer = deepcopy(throat)
for child in list(teeth_layer):
    if child.tag == tag("g"):
        teeth_layer.remove(child)
ET.SubElement(teeth_layer, tag("g"), {"transform": reference_transform}).append(upper_teeth)
ET.ElementTree(teeth_layer).write(images / "vowel-upper-teeth.svg", encoding="utf-8", xml_declaration=True)

lower_teeth_layer = ET.Element(tag("svg"), {
    "width": "170", "height": "144", "viewBox": "0 0 170 144"
})
reference_teeth = deepcopy(jaw_path(ET.parse(images / "speech03.svg").getroot(), "#B8B8B8"))
rounded_teeth = jaw_path(ET.parse(images / "speech06.svg").getroot(), "#B8B8B8")
tc, ts, dx, dy = register_jaw(reference_teeth.get("d"), rounded_teeth.get("d"))
hc, hs, hx, hy = transforms["06"]
teeth_pose = ET.SubElement(lower_teeth_layer, tag("g"), {
    "transform": f"matrix({hc*tc-hs*ts:.9f} {hs*tc+hc*ts:.9f} "
                 f"{-hc*ts-hs*tc:.9f} {-hs*ts+hc*tc:.9f} "
                 f"{hc*dx-hs*dy+hx:.6f} {hs*dx+hc*dy+hy:.6f})"
})
teeth_pose.append(reference_teeth)
ET.ElementTree(lower_teeth_layer).write(images / "vowel-lower-teeth.svg",
                                       encoding="utf-8", xml_declaration=True)

# Register the original ㅜ jaw outline to the unrotated ㅡ reference.
# The shared chin and jaw curves provide the alignment landmarks.
flat = ET.parse(images / "speech03.svg").getroot()
rounded = ET.parse(images / "speech07.svg").getroot()
flat_jaw = jaw_path(flat, "url(#b)")
flat_segments = absolute_segments(flat_jaw.get("d"))
rounded_segments = absolute_segments(jaw_path(rounded, "url(#d)").get("d"))
landmarks = [(p, q) for i in range(3, 25)
             for p, q in zip(rounded_segments[i][1], flat_segments[i][1])]
source_center = tuple(sum(p[k] for p, _ in landmarks) / len(landmarks) for k in (0, 1))
target_center = tuple(sum(q[k] for _, q in landmarks) / len(landmarks) for k in (0, 1))
dot = cross = 0.0
for p, q in landmarks:
    x, y = p[0] - source_center[0], p[1] - source_center[1]
    u, v = q[0] - target_center[0], q[1] - target_center[1]
    dot += x*u + y*v
    cross += x*v - y*u
angle = math.atan2(cross, dot)
c, s = math.cos(angle), math.sin(angle)
tx = target_center[0] - c*source_center[0] + s*source_center[1]
ty = target_center[1] - s*source_center[0] - c*source_center[1]
aligned_segments = [(kind, [(c*x - s*y + tx, s*x + c*y + ty) for x, y in points])
                    for kind, points in rounded_segments]
flat_jaw.set("d", serialize_segments(aligned_segments))
# Restore the original upper-lip contour as well. Its tip meets the lower
# lip in the ㅜ drawing; keep a narrow visible gap between them.
upper_lip = deepcopy(rounded.findall(tag("path"))[-1])
upper_gradient = deepcopy(next(g for g in rounded.findall(tag("radialGradient"))
                               if g.get("id") == "b"))
upper_gradient.set("id", "rounded-upper-lip")
flat.insert(0, upper_gradient)
upper_points = absolute_segments(upper_lip.get("d"))
upper_points = [(kind, [(x, y + 0.8 * max(0, min(1, (y - 57) / 5)))
                         for x, y in points]) for kind, points in upper_points]
upper_lip.set("d", serialize_segments(upper_points))
upper_lip.set("fill", "url(#rounded-upper-lip)")
upper_lip.set("transform", f"matrix({c:.9f} {s:.9f} {-s:.9f} {c:.9f} {tx:.6f} {ty:.6f})")
flat.append(upper_lip)
for part in list(flat.findall(tag("path"))):
    if part.get("d", "").strip() == "m 54,65 h 40":
        flat.remove(part)
ET.ElementTree(flat).write(images / "speech07-flat-profile.svg", encoding="utf-8", xml_declaration=True)

for number, (filename, lip_x, lip_y, fill) in profiles.items():
    if number in ("02", "04", "05", "06"):
        # Keep the ㅡ lower jaw and its attached contour exactly in place.
        # Move the original tongue with the registered profile. Upper teeth
        # are supplied by the head layer in their original jaw-relative pose.
        root = ET.parse(images / "speech03.svg").getroot()
        source = ET.parse(images / filename).getroot()
        root.set("width", "170")
        root.set("height", "144")
        root.set("viewBox", "0 0 170 144")
        lower_teeth = jaw_path(root, "#B8B8B8")
        root.remove(lower_teeth)
        for part in list(root.findall(tag("path"))):
            if (number not in ("02", "04", "06") and part.get("fill") == "url(#c)") or part.get("d", "").strip() == "m 54,65 h 40":
                root.remove(part)
        tongue_fill = "d" if number == "06" else "c"
        tongue_gradient = deepcopy(next(g for g in source.findall(tag("radialGradient"))
                                       if g.get("id") == tongue_fill))
        tongue_gradient.set("id", f"tongue-{number}")
        root.insert(0, tongue_gradient)
        c, s, tx, ty = transforms[number]
        if number == "06":
            # Keep the original puckered lip and blend its contours into the
            # aligned ㅡ jaw at the chin and inside the mouth.
            reference_jaw = jaw_path(root, "url(#b)")
            reference = absolute_segments(reference_jaw.get("d"))
            original = absolute_segments(jaw_path(source, "url(#b)").get("d"))

            def placed(point):
                x, y = point
                return c*x - s*y + tx, s*x + c*y + ty

            def reversed_curve(index):
                controls = original[index][1]
                return "C", [placed(controls[1]), placed(controls[0]),
                             placed(original[index - 1][1][-1])]

            lip_tip = placed(original[0][1][0])
            jaw_outline = [("M", [lip_tip])]
            jaw_outline.extend(reversed_curve(i) for i in (26, 25, 24))
            jaw_outline.extend(reference[4:24])
            inner_lip = placed(original[1][1][-1])
            start = reference[23][1][-1]
            previous_control = reference[23][1][-2]
            dx, dy = start[0] - previous_control[0], start[1] - previous_control[1]
            length = math.hypot(dx, dy)
            jaw_outline.append(("C", [(start[0] + 3*dx/length, start[1] + 3*dy/length),
                                       (inner_lip[0], inner_lip[1] + 3), inner_lip]))
            jaw_outline.extend([reversed_curve(1), ("Z", [])])
            # Extend the lower lip slightly toward the tooth tip. Keep the
            # adjoining Bézier handles connected to the new tip.
            lip_dx, lip_dy = -6.5, -4.5
            def extend_point(point):
                return point[0] + lip_dx, point[1] + lip_dy
            jaw_outline[0] = ("M", [extend_point(lip_tip)])
            tip_x, tip_y = extend_point(lip_tip)
            jaw_outline[1][1][0] = (tip_x + 3.5, tip_y - 0.6)
            jaw_outline[-2][1][-1] = (tip_x, tip_y)
            jaw_outline[-2][1][-2] = (tip_x - 3.5, tip_y + 0.6)
            reference_jaw.set("d", serialize_segments(jaw_outline))
        moving = ET.SubElement(root, tag("g"), {
            "transform": f"matrix({c:.9f} {s:.9f} {-s:.9f} {c:.9f} {tx:.6f} {ty:.6f})"
        })
        if number not in ("02", "04", "06"):
            tongue = deepcopy(jaw_path(source, f"url(#{tongue_fill})"))
            tongue.set("fill", f"url(#tongue-{number})")
            moving.append(tongue)
        if number == "06":
            # The original ㅗ drawing includes a separate upper-lip contour.
            upper_lip = deepcopy(source.findall(tag("path"))[-1])
            upper_gradient = deepcopy(next(g for g in source.findall(tag("radialGradient"))
                                           if g.get("id") == "b"))
            upper_gradient.set("id", "upper-lip-06")
            upper_lip.set("fill", "url(#upper-lip-06)")
            # Extend the underside of the upper lip over the upper tooth tips.
            upper_outline = absolute_segments(upper_lip.get("d"))
            kind, points = upper_outline[4]
            upper_outline[3][1][-2] = (136.0, 65.0)
            upper_outline[3][1][-1] = (132.3, 65.0)
            upper_outline[4] = (kind, [(128.6, 65.0), (120.5, 59), points[-1]])
            upper_lip.set("d", serialize_segments(upper_outline))
            root.insert(0, upper_gradient)
            moving.append(upper_lip)
        if number != "06":
            root.append(lower_teeth)
        ET.ElementTree(root).write(images / f"aligned-speech{number}.svg",
                                   encoding="utf-8", xml_declaration=True)
        continue
    root = ET.parse(images / filename).getroot()
    root.set("width", "170")
    root.set("height", "144")
    root.set("viewBox", "0 0 170 144")
    c, s, tx, ty = transforms[number]
    transform = f"matrix({c:.9f} {s:.9f} {-s:.9f} {c:.9f} {tx:.6f} {ty:.6f})"
    defs = ET.Element(tag("defs"))
    defs.append(deepcopy(master_gradient))
    defs.append(deepcopy(lip_gradient))
    defs.append(deepcopy(tongue_gradient))
    original = jaw_path(root, fill)
    index = list(root).index(original)
    root.remove(original)
    # The lower jaw, lip and teeth come from the ㅗ reference.
    lower = ET.Element(tag("g"), {
        "transform": reference_transform
    })
    jaw = deepcopy(master_jaw)
    if number != "06":
        source_tip = tuple(map(float, re.findall(r"[-+]?(?:\d*\.\d+|\d+\.?\d*)",
                                                original.get("d"))[:2]))
        def upper_displacement(x, y):
            # Preserve the source upper-lip tip's relationship to the head.
            u = x + source_tip[0] - reference_tip[0]
            v = y + source_tip[1] - reference_tip[1]
            return c*u - s*v + tx - (x + 4.7), s*u + c*v + ty - (y + 13.89)
        jaw.set("d", move_upper_lip(jaw.get("d"), upper_displacement))
    lower.append(jaw)
    root.insert(index, lower)
    lip = root.findall(tag("path"))[0]
    teeth = jaw_path(root, "#B8B8B8")
    tongue_fill = "url(#d)" if number == "06" else "url(#e)" if number == "07" else "url(#c)"
    tongue = jaw_path(root, tongue_fill)
    root.remove(tongue)
    fixed_tongue = ET.Element(tag("g"), {"transform": reference_transform})
    fixed_tongue.append(deepcopy(master_tongue))
    root.append(fixed_tongue)
    fixed = [fixed_tongue, lower]
    for original_part, reference_part in ((lip, master_lip), (teeth, master_teeth)):
        position = list(root).index(original_part)
        root.remove(original_part)
        group = ET.Element(tag("g"), {"transform": reference_transform})
        group.append(deepcopy(reference_part))
        root.insert(position, group)
        fixed.append(group)
    # Translate the tongue and other moving parts together.
    for child in list(root):
        if child in fixed:
            continue
        if child.tag in (tag("path"), tag("circle"), tag("ellipse"), tag("line")):
            fixed_line = number == "03" and child.tag == tag("path") and child.get("d", "").strip() == "m 54,65 h 40"
            if fixed_line:
                # Put the horizontal reference through the neutral ㆍ position.
                child.set("d", "M 59.8 42.01 h 40.4")
            position = list(root).index(child)
            root.remove(child)
            group = ET.Element(tag("g"), {"transform": reference_transform if fixed_line else transform})
            group.append(child)
            root.insert(position, group)
    # Draw the fixed jaw over the moving tongue. This prevents a displaced
    # tongue from changing the visible lower-jaw edge.
    for part in fixed:
        root.remove(part)
    root.extend(fixed)
    root.insert(0, defs)
    ET.ElementTree(root).write(images / f"aligned-speech{number}.svg",
                               encoding="utf-8", xml_declaration=True)
