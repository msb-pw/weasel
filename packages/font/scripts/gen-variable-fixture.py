"""Writes the variable font the outline tests read, and the static copies of it they compare against.

Run with fontTools 4.38 on the path: python3 packages/font/scripts/gen-variable-fixture.py

Every shape is made up here, so the fonts carry no one's license. fontTools builds the variable font from seven masters
(varLib) and cuts each named instance out of it (varLib.instancer), so the expected values come from no code of ours.
Two axes, an `avar` on each, an intermediate master and a corner one give the tables overlapping and intermediate
regions; `variable-no-hvar.ttf` is the same font without `HVAR`.
"""
import io
import json
import os

from fontTools.designspaceLib import AxisDescriptor, DesignSpaceDocument, InstanceDescriptor, SourceDescriptor
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.tables._g_l_y_f import USE_MY_METRICS
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.varLib import build, instancer, mutator
from fontTools.varLib.featureVars import addFeatureVariations

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "outline", "__fixtures__")
ORDER = [".notdef", "space", "A", "V", "T", "o", "period", "acute", "Aacute", "Tsmall", "Vslanted"]
CMAP = {0x20: "space", 0x41: "A", 0x56: "V", 0x54: "T", 0x6F: "o", 0x2E: "period", 0xB4: "acute", 0xC1: "Aacute",
        0x1D1B: "Tsmall", 0x2F: "Vslanted"}

# (wght, wdth) of each master, in design coordinates, and what each makes of the stem, the width and the rest.
MASTERS = {
    "Regular": dict(at=(400, 100), stem=83, width=611, rise=0, kern=0),
    "Thin": dict(at=(100, 100), stem=21, width=574, rise=-13, kern=7),
    "SemiBold": dict(at=(650, 100), stem=139, width=655, rise=3, kern=-19),
    "Black": dict(at=(900, 100), stem=207, width=703, rise=31, kern=-41),
    "Narrow": dict(at=(400, 75), stem=71, width=452, rise=2, kern=5),
    "Wide": dict(at=(400, 125), stem=90, width=787, rise=-5, kern=-11),
    "BlackNarrow": dict(at=(900, 75), stem=170, width=521, rise=47, kern=-23),
}
INSTANCES = [("Regular", 400, 100), ("Bold", 700, 100), ("Thin Narrow", 100, 75), ("Black Condensed", 850, 80),
             ("Light Wide", 250, 117)]


def polygon(contours):
    pen = TTGlyphPen(None)
    for contour in contours:
        pen.moveTo(contour[0])
        for p in contour[1:]:
            pen.lineTo(p)
        pen.closePath()
    return pen.glyph()


def outlines(stem, width, rise):
    cap = 700 + rise
    mid = width // 2
    glyphs = {
        ".notdef": polygon([[(50, 0), (50, 700), (450, 700), (450, 0)]]),
        "space": TTGlyphPen(None).glyph(),
        "A": polygon([
            [(17, 0), (mid - stem // 2, cap), (mid + stem // 2, cap), (width - 17, 0), (width - 17 - stem, 0),
             (mid, cap - stem), (17 + stem, 0)],
            [(150, 200), (150, 200 + stem), (width - 150, 200 + stem), (width - 150, 200)],
        ]),
        "V": polygon([[(17, cap), (17 + stem, cap), (mid, stem), (width - 17 - stem, cap), (width - 17, cap),
                       (mid + stem // 2, 0), (mid - stem // 2, 0)]]),
        "T": polygon([[(31, cap - stem), (31, cap), (width - 31, cap), (width - 31, cap - stem),
                       (mid + stem // 2, cap - stem), (mid + stem // 2, 0), (mid - stem // 2, 0),
                       (mid - stem // 2, cap - stem)]]),
        "period": polygon([[(40, 0), (40, stem + 20), (60 + stem, stem + 20), (60 + stem, 0)]]),
        "acute": polygon([[(40, 560 + rise), (40 + stem, 720 + rise), (90 + 2 * stem, 720 + rise),
                           (70 + stem, 560 + rise)]]),
    }
    # Two rings of off-curve points alone, so every on-curve point is implied.
    pen = TTGlyphPen(None)
    x, y = (width - 90) // 2, 260 + rise // 2
    for rx, ry, turn in ((x, y, 1), (x - stem, y - stem, -1)):
        ring = [(-rx, -ry), (-rx, ry), (rx, ry), (rx, -ry)][::turn]
        pen.qCurveTo(*[(45 + x + dx, y - 10 + dy) for dx, dy in ring], None)
        pen.closePath()
    glyphs["o"] = pen.glyph()
    pen = TTGlyphPen(glyphs)
    pen.addComponent("A", (1, 0, 0, 1, 0, 0))
    pen.addComponent("acute", (1, 0, 0, 1, mid - 70 - stem // 2, 140 + rise))
    glyphs["Aacute"] = pen.glyph()
    glyphs["Aacute"].components[0].flags |= USE_MY_METRICS
    pen = TTGlyphPen(glyphs)
    pen.addComponent("T", (0.5, 0, 0, 0.75, 11 + stem // 3, -rise))
    glyphs["Tsmall"] = pen.glyph()
    pen = TTGlyphPen(glyphs)
    pen.addComponent("V", (0.75, 0.125, -0.25, 1, 170 + rise, 9))
    pen.addComponent("period", (1, 0, 0, 1, width - 100, stem))
    glyphs["Vslanted"] = pen.glyph()
    advances = {".notdef": 500, "space": 190 + stem // 2, "A": width, "V": width - 3, "T": width + 2,
                "o": width - 1, "period": 100 + stem, "acute": 130 + 2 * stem, "Aacute": width,
                "Tsmall": width // 2 + 22, "Vslanted": width + 61}
    return glyphs, advances


def master(name, spec):
    stem, width, rise, kern = spec["stem"], spec["width"], spec["rise"], spec["kern"]
    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(ORDER)
    fb.setupCharacterMap(CMAP)
    glyphs, advances = outlines(stem, width, rise)
    fb.setupGlyf(glyphs)
    glyf = fb.font["glyf"]
    for g in ORDER:
        glyf[g].recalcBounds(glyf)
    fb.setupHorizontalMetrics({g: (advances[g], getattr(glyf[g], "xMin", 0)) for g in ORDER})
    fb.setupHorizontalHeader(ascent=930, descent=-240, lineGap=0)
    fb.setupVerticalMetrics({g: (1000 + 2 * rise, 880 + rise - getattr(glyf[g], "yMax", 0)) for g in ORDER})
    fb.setupVerticalHeader(ascent=500 + rise, descent=-500, lineGap=0)
    fb.setupNameTable({"familyName": "Weasel Fixture", "styleName": "Regular", "psName": "WeaselFixture-Regular",
                       "fullName": "Weasel Fixture Regular", "uniqueFontIdentifier": "weasel fixture",
                       "version": "Version 1.000"}, mac=False)
    # USE_TYPO_METRICS, so the line is set by the fields MVAR varies.
    fb.setupOS2(version=4, fsSelection=0x40 | 0x80, usWeightClass=400, sTypoAscender=910 + 2 * rise,
                sTypoDescender=-230 - rise, sTypoLineGap=40 + stem // 4, usWinAscent=1000 + rise, usWinDescent=300 + stem,
                sxHeight=510 + rise, sCapHeight=700 + rise, yStrikeoutSize=stem // 2 + 10, yStrikeoutPosition=300 + rise,
                ySubscriptYSize=600 + stem, ySubscriptYOffset=75 + rise, ySuperscriptYSize=610 + stem,
                ySuperscriptYOffset=350 + rise)
    fb.setupPost(keepGlyphNames=False, underlinePosition=-90 - stem // 5, underlineThickness=30 + stem // 3)
    cvt = fb.font["cvt "] = newTable("cvt ")
    from array import array
    cvt.values = array("h", [stem, width, 700 + rise, -12])
    # One pair by glyph and one by class, and a pair the default instance does not kern.
    addOpenTypeFeaturesFromString(fb.font, f"""
        languagesystem DFLT dflt;
        languagesystem latn dflt;
        @round = [o period];
        feature kern {{
            pos A V {-53 + kern};
            pos V A {-47 + 2 * kern};
            pos A T {kern};
            subtable;
            pos [T V] @round {-71 + kern};
        }} kern;
        markClass acute <anchor {60 + stem} {560 + rise}> @top;
        feature mark {{
            pos base [A V] <anchor {width // 2} {700 + rise}> mark @top;
        }} mark;
    """)
    fb.font["head"].created = fb.font["head"].modified = 3800000000
    return fb.font


def cff_master(name, spec):
    """The two letters of a master whose outlines are in CFF, so the variable font's are in CFF2."""
    stem, width, kern = spec["stem"], spec["width"], spec["kern"]
    fb = FontBuilder(1000, isTTF=False)
    order = [".notdef", "A", "V"]
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap({0x41: "A", 0x56: "V"})
    shapes = {".notdef": [(50, 0), (50, 700), (450, 700)], "A": [(17, 0), (width // 2, 700), (width - 17, 0), (17 + stem, stem)],
              "V": [(17, 700), (17 + stem, 640), (width - 17, 700), (width // 2, 0)]}
    strings = {}
    for g in order:
        pen = T2CharStringPen(width, None)
        pen.moveTo(shapes[g][0])
        for p in shapes[g][1:]:
            pen.lineTo(p)
        pen.closePath()
        strings[g] = pen.getCharString()
    # opentype.js reads no charstring of a font whose private dictionary is empty.
    fb.setupCFF("WeaselFixtureCFF-Regular", {}, strings, {"BlueValues": [-12, 0, 700, 712], "StdHW": stem})
    fb.setupHorizontalMetrics({g: (width, 17) for g in order})
    fb.setupHorizontalHeader(ascent=930, descent=-240)
    fb.setupNameTable({"familyName": "Weasel Fixture CFF", "styleName": "Regular", "psName": "WeaselFixtureCFF-Regular"}, mac=False)
    fb.setupOS2(version=4, sTypoAscender=910, sTypoDescender=-230)
    fb.setupPost(keepGlyphNames=False)
    addOpenTypeFeaturesFromString(fb.font, f"languagesystem latn dflt; feature kern {{ pos A V {-53 + kern}; }} kern;")
    fb.font["head"].created = fb.font["head"].modified = 3800000000
    # varLib merges the private dictionary as read from a file.
    written = io.BytesIO()
    fb.font.recalcTimestamp = False
    fb.font.save(written)
    return TTFont(written)


def designspace(master=master, family="WeaselFixture"):
    doc = DesignSpaceDocument()
    for tag, name, lo, default, hi, knots in (
        ("wght", "Weight", 100, 400, 900, [(100, 100), (250, 310), (400, 400), (700, 760), (900, 900)]),
        ("wdth", "Width", 75, 100, 125, [(75, 75), (90, 84), (100, 100), (125, 125)]),
    ):
        axis = AxisDescriptor()
        axis.tag, axis.name, axis.minimum, axis.default, axis.maximum, axis.map = tag, name, lo, default, hi, knots
        doc.addAxis(axis)
    for name, spec in MASTERS.items():
        source = SourceDescriptor()
        source.name, source.font = name, master(name, spec)
        source.location = dict(zip(("Weight", "Width"), spec["at"]))
        source.copyInfo = name == "Regular"
        doc.addSource(source)
    for style, wght, wdth in INSTANCES:
        inst = InstanceDescriptor()
        inst.familyName, inst.styleName = "Weasel Fixture", style
        inst.postScriptFontName = family + "-" + style.replace(" ", "")
        inst.userLocation = {"Weight": wght, "Width": wdth}
        inst.location = {"Weight": doc.axes[0].map_forward(wght), "Width": doc.axes[1].map_forward(wdth)}
        doc.addInstance(inst)
    return doc


def save(font, name):
    font.recalcTimestamp = False
    path = os.path.join(OUT, name)
    font.save(path)
    print(name, os.path.getsize(path), " ".join(k for k in font.keys() if k != "GlyphOrder"))


os.makedirs(OUT, exist_ok=True)
variable, _, _ = build(designspace())
# A heavy weight sets its period as the accent, so one feature depends on where the instance stands.
addFeatureVariations(variable, [([{"wght": (0.5, 1.0)}], {"period": "acute"})])
save(variable, "variable.ttf")
PATH = os.path.join(OUT, "variable.ttf")
for style, wght, wdth in INSTANCES[1:]:
    cut = instancer.instantiateVariableFont(TTFont(PATH), {"wght": wght, "wdth": wdth})
    save(cut, "instance-" + style.replace(" ", "") + ".ttf")
plain = TTFont(PATH)
del plain["HVAR"]
save(plain, "variable-no-hvar.ttf")

cff, _, _ = build(designspace(cff_master, "WeaselFixtureCFF"))
save(cff, "variable-cff2.otf")
# instancer cuts no CFF2 font; mutator, which it replaced, does. opentype.js draws no CFF2 font without a variation
# store, so what the cut font holds is written out rather than the font.
cut = mutator.instantiateVariableFont(TTFont(os.path.join(OUT, "variable-cff2.otf")), {"wght": 850, "wdth": 80})
glyphs = {}
for g, c in (("A", "A"), ("V", "V")):
    pen = RecordingPen()
    cut.getGlyphSet()[cut.getBestCmap()[ord(c)]].draw(pen)
    glyphs[c] = {"advance": cut["hmtx"][cut.getBestCmap()[ord(c)]][0], "points": [list(p) for _, args in pen.value for p in args]}
pair = cut["GPOS"].table.LookupList.Lookup[0].SubTable[0].PairSet[0].PairValueRecord[0]
with open(os.path.join(OUT, "instance-cff2-BlackCondensed.json"), "w") as out:
    json.dump({"glyphs": glyphs, "kernAV": pair.Value1.XAdvance}, out, indent=1)
    out.write("\n")
