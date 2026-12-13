var Seal = function () {
  function hashStr(s) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function rng(seed) {
    var a = seed >>> 0;
    var r = function r() {
      a |= 0;
      a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    r.range = function (lo, hi) {
      return lo + r() * (hi - lo);
    };
    r.int = function (lo, hi) {
      return Math.floor(r.range(lo, hi + 1));
    };
    r.pick = function (arr) {
      return arr[Math.floor(r() * arr.length)];
    };
    r.chance = function (p) {
      return r() < p;
    };
    return r;
  }
  var f = function f(n) {
    return Math.round(n * 10) / 10;
  };
  var CX = 300;

  // --- primitives ---
  var S = function S(d) {
    return "<path class=\"s\" d=\"".concat(d, "\"/>");
  };
  var F = function F(d) {
    return "<path class=\"f\" d=\"".concat(d, "\"/>");
  };
  var dot = function dot(x, y, r) {
    return "<circle class=\"f\" cx=\"".concat(f(x), "\" cy=\"").concat(f(y), "\" r=\"").concat(f(r), "\"/>");
  };
  var ring = function ring(x, y, r) {
    return "<circle class=\"s\" cx=\"".concat(f(x), "\" cy=\"").concat(f(y), "\" r=\"").concat(f(r), "\"/>");
  };
  function diamond(x, y, s) {
    var rot = arguments.length > 3 && arguments[3] !== undefined ? arguments[3] : 0;
    var w = s * 0.75,
      h = s * 1.25,
      k = 0.22;
    var d = "M".concat(f(x), ",").concat(f(y - h), " Q").concat(f(x + w * k), ",").concat(f(y - h * k), " ").concat(f(x + w), ",").concat(f(y), " Q").concat(f(x + w * k), ",").concat(f(y + h * k), " ").concat(f(x), ",").concat(f(y + h), " Q").concat(f(x - w * k), ",").concat(f(y + h * k), " ").concat(f(x - w), ",").concat(f(y), " Q").concat(f(x - w * k), ",").concat(f(y - h * k), " ").concat(f(x), ",").concat(f(y - h), "Z");
    return rot ? "<g transform=\"rotate(".concat(f(rot), " ").concat(f(x), " ").concat(f(y), ")\">").concat(F(d), "</g>") : F(d);
  }
  function quatrefoil(x, y, r) {
    var k = 0.2 * r;
    var d = "M".concat(f(x), ",").concat(f(y - r), " Q").concat(f(x + k), ",").concat(f(y - k), " ").concat(f(x + r), ",").concat(f(y), " Q").concat(f(x + k), ",").concat(f(y + k), " ").concat(f(x), ",").concat(f(y + r), " Q").concat(f(x - k), ",").concat(f(y + k), " ").concat(f(x - r), ",").concat(f(y), " Q").concat(f(x - k), ",").concat(f(y - k), " ").concat(f(x), ",").concat(f(y - r), "Z");
    return F(d) + dot(x, y - r, r * 0.22) + dot(x + r, y, r * 0.22) + dot(x, y + r, r * 0.22) + dot(x - r, y, r * 0.22);
  }
  // spiral curl starting at (x,y) heading in direction a0 (radians), dir = 1 cw / -1 ccw
  function curl(x, y, r, a0) {
    var dir = arguments.length > 4 && arguments[4] !== undefined ? arguments[4] : 1;
    var turns = arguments.length > 5 && arguments[5] !== undefined ? arguments[5] : 1.35;
    // centre of spiral sits perpendicular to heading
    var cx = x + Math.cos(a0 + dir * Math.PI / 2) * r;
    var cy = y + Math.sin(a0 + dir * Math.PI / 2) * r;
    var start = Math.atan2(y - cy, x - cx);
    var pts = [];
    var N = 40,
      T = turns * Math.PI * 2;
    for (var i = 0; i <= N; i++) {
      var t = i / N * T;
      var rad = r * (1 - 0.72 * (t / T));
      pts.push("".concat(f(cx + rad * Math.cos(start + dir * t)), ",").concat(f(cy + rad * Math.sin(start + dir * t))));
    }
    var last = pts[pts.length - 1].split(',').map(Number);
    return S('M' + pts.join(' L')) + dot(last[0], last[1], Math.max(2.2, r * 0.16));
  }
  // cubic arm from (x0,y0) to (x1,y1) ending in a curl or diamond
  function arm(x0, y0, x1, y1, bend, end, R) {
    var mx = (x0 + x1) / 2,
      my = (y0 + y1) / 2;
    var dx = x1 - x0,
      dy = y1 - y0,
      L = Math.hypot(dx, dy) || 1;
    var nx = -dy / L,
      ny = dx / L;
    var c1x = x0 + dx * 0.25 + nx * bend,
      c1y = y0 + dy * 0.25 + ny * bend;
    var c2x = mx + dx * 0.3 - nx * bend * 0.6,
      c2y = my + dy * 0.3 - ny * bend * 0.6;
    var out = S("M".concat(f(x0), ",").concat(f(y0), " C").concat(f(c1x), ",").concat(f(c1y), " ").concat(f(c2x), ",").concat(f(c2y), " ").concat(f(x1), ",").concat(f(y1)));
    var a = Math.atan2(y1 - c2y, x1 - c2x);
    if (end === 'curl') out += curl(x1, y1, R.range(9, 15), a, R.chance(0.5) ? 1 : -1);else if (end === 'diamond') out += diamond(x1 + Math.cos(a) * 9, y1 + Math.sin(a) * 9, 7, a * 180 / Math.PI + 90);else out += dot(x1, y1, 4);
    return out;
  }
  function bowtie(x, y, s) {
    return S("M".concat(f(x - s), ",").concat(f(y - s * 0.7), " L").concat(f(x), ",").concat(f(y), " L").concat(f(x - s), ",").concat(f(y + s * 0.7), "Z M").concat(f(x + s), ",").concat(f(y - s * 0.7), " L").concat(f(x), ",").concat(f(y), " L").concat(f(x + s), ",").concat(f(y + s * 0.7), "Z")) + dot(x, y, s * 0.28);
  }
  function fan(x, y, r, a0, a1, n) {
    var out = '';
    var pts = [];
    for (var i = 0; i <= n; i++) {
      var a = a0 + (a1 - a0) * i / n;
      var ex = x + Math.cos(a) * r,
        ey = y + Math.sin(a) * r;
      out += S("M".concat(f(x), ",").concat(f(y), " L").concat(f(ex), ",").concat(f(ey)));
      pts.push([ex, ey]);
    }
    var d = "M".concat(f(pts[0][0]), ",").concat(f(pts[0][1]));
    for (var _i = 1; _i < pts.length; _i++) {
      var _a = a0 + (a1 - a0) * (_i - 0.5) / n;
      d += " Q".concat(f(x + Math.cos(_a) * r * 1.22), ",").concat(f(y + Math.sin(_a) * r * 1.22), " ").concat(f(pts[_i][0]), ",").concat(f(pts[_i][1]));
    }
    return out + S(d) + dot(x, y, 4);
  }
  // little "grove": wavy base with stalks topped by diamonds (right-facing)
  function grove(x, y, w, n, R) {
    var out = S("M".concat(f(x), ",").concat(f(y), " Q").concat(f(x + w * 0.3), ",").concat(f(y + 10), " ").concat(f(x + w * 0.55), ",").concat(f(y), " T").concat(f(x + w), ",").concat(f(y - 2)));
    out += curl(x + w, y - 2, 8, -0.2, 1);
    for (var i = 0; i < n; i++) {
      var sx = x + w * (0.15 + 0.7 * i / Math.max(1, n - 1));
      var h = R.range(22, 36);
      out += S("M".concat(f(sx), ",").concat(f(y + 3), " L").concat(f(sx), ",").concat(f(y - h))) + diamond(sx, y - h - 8, 5.5);
      if (R.chance(0.5)) out += S("M".concat(f(sx - 4), ",").concat(f(y + 6), " L").concat(f(sx - 4), ",").concat(f(y + 20), " M").concat(f(sx + 4), ",").concat(f(y + 6), " L").concat(f(sx + 4), ",").concat(f(y + 20)));
    }
    return out;
  }
  function stalk(x, y, h) {
    return S("M".concat(f(x), ",").concat(f(y), " L").concat(f(x), ",").concat(f(y - h))) + diamond(x, y - h - 8, 6);
  }

  // --- emblems (centred at 0,0, ~ radius 28) ---
  var EMB = {
    khatam: function khatam() {
      var d = '';
      for (var _i3 = 0, _ref2 = [0, 45]; _i3 < _ref2.length; _i3++) {
        var rot = _ref2[_i3];
        var p = [];
        for (var i = 0; i < 4; i++) {
          var a = (rot + 45 + i * 90) * Math.PI / 180;
          p.push("".concat(f(Math.cos(a) * 26), ",").concat(f(Math.sin(a) * 26)));
        }
        d += 'M' + p.join(' L') + 'Z ';
      }
      return S(d) + ring(0, 0, 9) + dot(0, 0, 3);
    },
    khamsa: function khamsa() {
      return S('M-13,22 C-22,17 -24,8 -26,1 Q-27,-6 -21,-4 L-13,4 L-13,-20 A4,4 0 0 1 -5,-20 L-5,-6 M-4,-6 L-4,-26 A4,4 0 0 1 4,-26 L4,-6 M5,-6 L5,-20 A4,4 0 0 1 13,-20 L13,4 L21,-4 Q27,-6 26,1 C24,8 22,17 13,22 Z') + S('M-9,9 Q0,1 9,9 Q0,17 -9,9Z') + dot(0, 9, 2.6);
    },
    hexagram: function hexagram() {
      var tri = function tri(o) {
        var p = [];
        for (var i = 0; i < 3; i++) {
          var a = (o + i * 120 - 90) * Math.PI / 180;
          p.push("".concat(f(Math.cos(a) * 27), ",").concat(f(Math.sin(a) * 27)));
        }
        return 'M' + p.join(' L') + 'Z';
      };
      return S(tri(0) + ' ' + tri(60)) + dot(0, 0, 2.5);
    },
    cross: function cross() {
      return S('M0,-24 L0,26 M-19,-6 L19,-6') + diamond(0, -30, 5) + diamond(0, 32, 5) + diamond(-25, -6, 5, 90) + diamond(25, -6, 5, 90) + ring(0, -6, 5);
    },
    lotus: function lotus() {
      var o = '';
      [[-62, 20], [-31, 25], [0, 30], [31, 25], [62, 20]].forEach(function (_ref3) {
        var a = _ref3[0],
          l = _ref3[1];
        o += "<g transform=\"rotate(".concat(a, " 0 14)\">").concat(S("M0,14 Q".concat(f(l * 0.34), ",").concat(f(14 - l * 0.55), " 0,").concat(f(14 - l), " Q").concat(f(-l * 0.34), ",").concat(f(14 - l * 0.55), " 0,14Z")), "</g>");
      });
      return o + S('M-24,20 Q0,28 24,20') + dot(0, 14, 3);
    },
    wheel: function wheel() {
      var o = ring(0, 0, 21) + ring(0, 0, 5);
      for (var i = 0; i < 8; i++) {
        var a = i * Math.PI / 4;
        o += S("M".concat(f(Math.cos(a) * 5), ",").concat(f(Math.sin(a) * 5), " L").concat(f(Math.cos(a) * 21), ",").concat(f(Math.sin(a) * 21))) + diamond(Math.cos(a) * 28, Math.sin(a) * 28, 4, i * 45 + 90);
      }
      return o;
    },
    coin: function coin() {
      return ring(0, 0, 25) + ring(0, 0, 19) + S('M-7,-7 L7,-7 L7,7 L-7,7Z') + dot(0, -13, 2.4) + dot(0, 13, 2.4) + dot(-13, 0, 2.4) + dot(13, 0, 2.4);
    },
    torii: function torii() {
      return S('M-32,-20 Q0,-12 32,-20 M-24,-9 L24,-9 M-15,-17 L-15,26 M15,-17 L15,26 M0,-15 L0,-9') + S('M-34,-23 L-30,-17 M34,-23 L30,-17');
    },
    crossroads: function crossroads() {
      return S('M0,-28 L0,28 M-28,0 L28,0') + ring(0, 0, 11) + dot(-14, -14, 3) + dot(14, -14, 3) + dot(-14, 14, 3) + dot(14, 14, 3) + curl(0, -28, 5, -Math.PI / 2, 1, 1) + curl(0, 28, 5, Math.PI / 2, 1, 1);
    },
    caduceus: function caduceus() {
      var a = 'M0,24',
        b = 'M0,24';
      for (var i = 1; i <= 24; i++) {
        var y = 24 - i * 2.1,
          x = Math.sin(i / 24 * Math.PI * 2) * 10;
        a += " L".concat(f(x), ",").concat(f(y));
        b += " L".concat(f(-x), ",").concat(f(y));
      }
      return S('M0,-30 L0,30') + S(a) + S(b) + dot(0, -32, 3.5) + fan(0, -24, 16, -Math.PI * 0.95, -Math.PI * 0.6, 4) + fan(0, -24, 16, -Math.PI * 0.4, -Math.PI * 0.05, 4);
    },
    ankh: function ankh() {
      return S('M0,-2 C-12,-12 -11,-30 0,-30 C11,-30 12,-12 0,-2Z M0,-2 L0,30 M-19,1 L19,1');
    },
    rune: function rune() {
      return S('M-17,-24 L17,24 M17,-24 L-17,24 M0,-29 L0,29 M0,-12 L10,-20 M0,12 L-10,20');
    },
    stamp: function stamp() {
      return S('M-20,-20 L20,-20 L20,20 L-20,20Z M-11,1 L-3,10 L13,-10');
    }
  };
  function emblem(name, x, y) {
    var sc = arguments.length > 3 && arguments[3] !== undefined ? arguments[3] : 1;
    return "<g transform=\"translate(".concat(f(x), " ").concat(f(y), ") scale(").concat(sc, ")\">").concat((EMB[name] || EMB.khatam)(), "</g>");
  }

  // --- tiers: each returns {center, half, h} drawn from y0 downward ---
  function tierShield(y0, emb, R) {
    var w = R.range(150, 190),
      h = R.range(150, 180);
    var d = "M".concat(CX, ",").concat(f(y0 + 16), " C").concat(f(CX + w * 0.12), ",").concat(f(y0 - 6), " ").concat(f(CX + w * 0.52), ",").concat(f(y0 - 4), " ").concat(f(CX + w * 0.5), ",").concat(f(y0 + h * 0.36), " C").concat(f(CX + w * 0.48), ",").concat(f(y0 + h * 0.66), " ").concat(f(CX + w * 0.14), ",").concat(f(y0 + h * 0.84), " ").concat(CX, ",").concat(f(y0 + h));
    var half = S(d);
    var center = emblem(emb, CX, y0 + h * 0.42, 1.15);
    // bowties inside
    var rows = [[0.3, 0.3], [0.62, 0.22]];
    rows.forEach(function (_ref4) {
      var ry = _ref4[0],
        rx = _ref4[1];
      half += bowtie(CX + w * rx, y0 + h * ry, 7);
    });
    half += dot(CX + w * 0.12, y0 + h * 0.8, 3.5);
    center += "<rect class=\"s\" x=\"".concat(CX - 10, "\" y=\"").concat(f(y0 + 10), "\" width=\"20\" height=\"12\"/>");
    return {
      center: center,
      half: half,
      h: h,
      w: w * 0.5
    };
  }
  function tierLobes(y0, emb, R) {
    var w = R.range(170, 215),
      h = R.range(120, 150);
    var half = S("M".concat(CX, ",").concat(f(y0 + 8), " C").concat(f(CX + w * 0.2), ",").concat(f(y0 - 22), " ").concat(f(CX + w * 0.5), ",").concat(f(y0 - 8), " ").concat(f(CX + w * 0.5), ",").concat(f(y0 + h * 0.45), " C").concat(f(CX + w * 0.5), ",").concat(f(y0 + h * 0.9), " ").concat(f(CX + w * 0.18), ",").concat(f(y0 + h), " ").concat(CX, ",").concat(f(y0 + h * 0.82)));
    half += curl(CX + w * 0.2, y0 + h * 0.62, 16, -Math.PI / 2, 1) + curl(CX + w * 0.32, y0 + h * 0.34, 11, Math.PI, -1);
    half += bowtie(CX + w * 0.4, y0 + h * 0.62, 6);
    var center = "<circle class=\"bg s\" cx=\"".concat(CX, "\" cy=\"").concat(f(y0 + h * 0.42), "\" r=\"33\"/>") + emblem(emb, CX, y0 + h * 0.42, 0.95);
    return {
      center: center,
      half: half,
      h: h,
      w: w * 0.5
    };
  }
  function tierArch(y0, emb, R) {
    var w = R.range(120, 150),
      h = R.range(150, 175);
    var half = S("M".concat(CX, ",").concat(f(y0), " Q").concat(f(CX + w * 0.1), ",").concat(f(y0 + h * 0.25), " ").concat(f(CX + w * 0.5), ",").concat(f(y0 + h * 0.45), " L").concat(f(CX + w * 0.5), ",").concat(f(y0 + h), " L").concat(CX, ",").concat(f(y0 + h)));
    half += S("M".concat(f(CX + w * 0.5 + 8), ",").concat(f(y0 + h * 0.5), " L").concat(f(CX + w * 0.5 + 8), ",").concat(f(y0 + h)));
    for (var i = 0; i < 3; i++) half += dot(CX + w * 0.5 + 16, y0 + h * (0.58 + i * 0.14), 3);
    half += diamond(CX + w * 0.5, y0 + h * 0.45 - 12, 6);
    var center = emblem(emb, CX, y0 + h * 0.62, 1.1) + diamond(CX, y0 - 10, 7);
    return {
      center: center,
      half: half,
      h: h,
      w: w * 0.5 + 20
    };
  }
  function tierRing(y0, emb, R) {
    var r = R.range(55, 68),
      cy = y0 + r + 8;
    var half = '';
    var n = R.int(3, 4);
    for (var i = 0; i <= n; i++) {
      var a = -Math.PI / 2 + Math.PI * i / n;
      half += diamond(CX + Math.cos(a) * (r + 14), cy + Math.sin(a) * (r + 14), 6, a * 180 / Math.PI + 90);
    }
    var center = ring(CX, cy, r) + ring(CX, cy, r - 9) + emblem(emb, CX, cy, 1.2);
    return {
      center: center,
      half: half,
      h: r * 2 + 16,
      w: r + 20
    };
  }
  function tierComb(y0, emb, R) {
    var w = R.range(95, 130),
      n = R.int(2, 3);
    var barY = y0 + 76;
    var half = S("M".concat(CX, ",").concat(f(barY), " L").concat(f(CX + w), ",").concat(f(barY))) + curl(CX + w, barY, 12, 0, -1);
    for (var i = 1; i <= n; i++) {
      var tx = CX + w * (i / (n + 0.6));
      var th = R.range(30, 52);
      half += S("M".concat(f(tx), ",").concat(f(barY), " L").concat(f(tx), ",").concat(f(barY + th))) + diamond(tx, barY + th + 9, 6);
      half += S("M".concat(f(tx - 5), ",").concat(f(barY + 10), " L").concat(f(tx + 5), ",").concat(f(barY + 10)));
    }
    var center = emblem(emb, CX, y0 + 34, 1.05) + S("M".concat(CX, ",").concat(f(barY), " L").concat(CX, ",").concat(f(barY + 58))) + diamond(CX, barY + 68, 7);
    return {
      center: center,
      half: half,
      h: 150,
      w: w
    };
  }
  // asymmetric S-serpent, the cast-letter creature
  function tierSerpent(y0, emb, R) {
    var h = 190;
    var y = y0;
    var body = "M".concat(CX - 58, ",").concat(f(y + 28), " C").concat(CX - 20, ",").concat(f(y + 2), " ").concat(CX + 60, ",").concat(f(y + 10), " ").concat(CX + 56, ",").concat(f(y + 60), " C").concat(CX + 52, ",").concat(f(y + 102), " ").concat(CX - 64, ",").concat(f(y + 92), " ").concat(CX - 60, ",").concat(f(y + 138), " C").concat(CX - 56, ",").concat(f(y + 180), " ").concat(CX + 30, ",").concat(f(y + 184), " ").concat(CX + 62, ",").concat(f(y + 160));
    var center = S(body);
    // ribs on the back
    for (var i = 0; i < 4; i++) center += S("M".concat(f(CX - 18 + i * 12), ",").concat(f(y + 14 + i * 1.5), " l6,-9"));
    center += dot(CX - 52, y + 24, 3.5) + diamond(CX - 72, y + 34, 7, -60) + diamond(CX + 74, y + 154, 7, 60);
    center += "<g transform=\"translate(".concat(CX + 8, " ").concat(f(y + 104), ") scale(0.75)\">").concat((EMB[emb] || EMB.khatam)(), "</g>");
    var half = '';
    return {
      center: center,
      half: half,
      h: h,
      w: 80,
      noSpine: true
    };
  }
  var TIER_FNS = {
    shield: tierShield,
    lobes: tierLobes,
    arch: tierArch,
    ring: tierRing,
    comb: tierComb,
    serpent: tierSerpent
  };
  function crown(y0, R) {
    var half = fan(CX + 58, y0 + 30, 34, -Math.PI * 0.95, -Math.PI * 0.2, 6);
    half += S("M".concat(CX + 8, ",").concat(f(y0 + 40), " Q").concat(CX + 30, ",").concat(f(y0 + 52), " ").concat(CX + 58, ",").concat(f(y0 + 30)));
    half += quatrefoil(CX + 110, y0 + 20, 9);
    var center = S("M".concat(CX - 12, ",").concat(f(y0 + 8), " L").concat(CX + 12, ",").concat(f(y0 + 8), " L").concat(CX + 12, ",").concat(f(y0 + 30), " L").concat(CX - 12, ",").concat(f(y0 + 30), "Z")) + diamond(CX, y0 - 4, 7) + S("M".concat(CX, ",").concat(f(y0 + 30), " L").concat(CX, ",").concat(f(y0 + 60)));
    return {
      center: center,
      half: half,
      h: 60
    };
  }
  function base(y0, R) {
    var lean = R.range(8, 16);
    var px = CX + R.range(88, 120),
      ph = R.range(110, 140),
      pw = 30;
    var half = "<g transform=\"rotate(".concat(f(lean), " ").concat(f(px), " ").concat(f(y0), ")\">");
    half += S("M".concat(f(px - pw / 2), ",").concat(f(y0), " L").concat(f(px + pw / 2), ",").concat(f(y0), " L").concat(f(px + pw / 2), ",").concat(f(y0 + ph), " L").concat(f(px - pw / 2), ",").concat(f(y0 + ph), "Z"));
    half += S("M".concat(f(px - pw / 2), ",").concat(f(y0), " L").concat(f(px), ",").concat(f(y0 - 16), " L").concat(f(px + pw / 2), ",").concat(f(y0))) + diamond(px, y0 - 26, 6);
    var fill = R.pick(['dots', 'bows']);
    for (var i = 0; i < 4; i++) {
      var yy = y0 + 18 + i * (ph - 30) / 3;
      half += fill === 'dots' ? "<ellipse class=\"s\" cx=\"".concat(f(px), "\" cy=\"").concat(f(yy), "\" rx=\"6\" ry=\"8\"/>") : bowtie(px, yy, 7);
    }
    half += curl(px + pw / 2, y0 + ph, 13, Math.PI / 2, -1) + curl(px - pw / 2, y0 + ph, 11, Math.PI / 2, 1);
    half += '</g>';
    // candelabrum in the middle
    var center = S("M".concat(CX - 40, ",").concat(f(y0 + 30), " Q").concat(CX, ",").concat(f(y0 + 50), " ").concat(CX + 40, ",").concat(f(y0 + 30)));
    center += curl(CX - 40, y0 + 30, 9, Math.PI * 1.1, 1) + curl(CX + 40, y0 + 30, 9, -0.1, -1);
    [-18, -6, 6, 18].forEach(function (dx) {
      center += S("M".concat(CX + dx, ",").concat(f(y0 + 40), " L").concat(CX + dx, ",").concat(f(y0 + 8))) + S("M".concat(CX + dx, ",").concat(f(y0 + 44), " L").concat(CX + dx, ",").concat(f(y0 + 74))) + diamond(CX + dx, y0 + 82, 5);
    });
    center += S("M".concat(CX, ",").concat(f(y0 - 30), " L").concat(CX, ",").concat(f(y0 + 8)));
    return {
      center: center,
      half: half,
      h: ph + 30
    };
  }
  // opportunity name as a band of marks, the script only the addressees read
  function cipher(text, y0) {
    var bytes = new TextEncoder().encode(text || '—').slice(0, 24);
    var bits = [];
    bytes.forEach(function (b) {
      for (var i = 5; i >= 0; i--) bits.push(b >> i & 1);
    });
    var step = 5.2,
      w = bits.length * step,
      x0 = CX - w / 2;
    var d = '';
    bits.forEach(function (b, i) {
      var x = x0 + i * step;
      d += b ? "M".concat(f(x), ",").concat(f(y0), " L").concat(f(x), ",").concat(f(y0 + 14), " ") : "M".concat(f(x), ",").concat(f(y0 + 5), " L").concat(f(x), ",").concat(f(y0 + 9), " ");
    });
    return "<g class=\"thin\">".concat(S(d), "</g>") + diamond(x0 - 12, y0 + 7, 4, 90) + diamond(x0 + w + 8, y0 + 7, 4, 90);
  }
  var INK = {
    stroke: 5.2,
    color: '#0a0a0a',
    bg: '#ffffff'
  };
  var CAST = {
    stroke: 10.5,
    color: '#b6b3ad',
    bg: '#ecebe8'
  };
  function defs(mode, U) {
    if (mode === 'cast') return "<filter id=\"".concat(U, "fx\" x=\"-8%\" y=\"-8%\" width=\"116%\" height=\"116%\" color-interpolation-filters=\"sRGB\">\n      <feGaussianBlur in=\"SourceAlpha\" stdDeviation=\"3.2\" result=\"b\"/>\n      <feDiffuseLighting in=\"b\" surfaceScale=\"7\" diffuseConstant=\"1.15\" lighting-color=\"#ffffff\" result=\"lit\"><feDistantLight azimuth=\"235\" elevation=\"48\"/></feDiffuseLighting>\n      <feComposite in=\"lit\" in2=\"SourceAlpha\" operator=\"in\" result=\"litc\"/>\n      <feBlend in=\"litc\" in2=\"SourceGraphic\" mode=\"multiply\" result=\"shade\"/>\n      <feTurbulence type=\"fractalNoise\" baseFrequency=\"0.9\" numOctaves=\"2\" seed=\"7\" result=\"n\"/>\n      <feColorMatrix in=\"n\" type=\"saturate\" values=\"0\" result=\"ng\"/>\n      <feComponentTransfer in=\"ng\" result=\"nl\"><feFuncR type=\"linear\" slope=\"0.55\" intercept=\"0.62\"/><feFuncG type=\"linear\" slope=\"0.55\" intercept=\"0.62\"/><feFuncB type=\"linear\" slope=\"0.55\" intercept=\"0.62\"/></feComponentTransfer>\n      <feBlend in=\"nl\" in2=\"shade\" mode=\"multiply\" result=\"tex\"/>\n      <feComposite in=\"tex\" in2=\"SourceAlpha\" operator=\"in\" result=\"obj\"/>\n      <feGaussianBlur in=\"SourceAlpha\" stdDeviation=\"7\" result=\"sb\"/>\n      <feOffset in=\"sb\" dx=\"6\" dy=\"9\" result=\"so\"/>\n      <feComponentTransfer in=\"so\" result=\"sh\"><feFuncA type=\"linear\" slope=\"0.32\"/></feComponentTransfer>\n      <feMerge><feMergeNode in=\"sh\"/><feMergeNode in=\"obj\"/></feMerge>\n    </filter>");
    return "<filter id=\"".concat(U, "fx\" x=\"-4%\" y=\"-4%\" width=\"108%\" height=\"108%\">\n      <feTurbulence type=\"fractalNoise\" baseFrequency=\"0.035\" numOctaves=\"2\" seed=\"11\" result=\"t\"/>\n      <feDisplacementMap in=\"SourceGraphic\" in2=\"t\" scale=\"3.6\" xChannelSelector=\"R\" yChannelSelector=\"G\"/>\n    </filter>");
  }

  /**
   * opts: { seedText, emblems:[names], cipherText, mode:'ink'|'cast', variant, background:true }
   * returns { svg, width, height }
   */

  // --- the plate: an engraved frame around the seal (pebbled band, ribbon with rings, hexagonal panel, swag and tassels, cartouche) ---
  function plate(H0, R, label) {
    var sc = 0.86,
      PW = 760,
      cw = 600 * sc,
      ch = H0 * sc,
      top = 158,
      PH = Math.ceil(ch + top + 178),
      tx = (PW - cw) / 2;
    var o = '',
      mir = '';
    o += "<rect class=\"s\" x=\"8\" y=\"8\" width=\"".concat(PW - 16, "\" height=\"").concat(PH - 16, "\"/><rect class=\"s hair\" x=\"13\" y=\"13\" width=\"").concat(PW - 26, "\" height=\"").concat(PH - 26, "\"/>");
    // pebbles: three loose rows of small stones all round the band
    var peb = function peb(x, y) {
      var rx = R.range(2.6, 5.2),
        ry = R.range(2, 4.2);
      o += "<ellipse class=\"f\" cx=\"".concat(f(x), "\" cy=\"").concat(f(y), "\" rx=\"").concat(f(rx), "\" ry=\"").concat(f(ry), "\" transform=\"rotate(").concat(f(R.range(0, 180)), " ").concat(f(x), " ").concat(f(y), ")\"/>");
    };
    for (var row = 0; row < 3; row++) {
      var d = 23 + row * 8.2;
      for (var x = d; x < PW - d; x += R.range(8.5, 10.5)) {
        peb(x, d + R.range(-1.4, 1.4));
        peb(x, PH - d + R.range(-1.4, 1.4));
      }
      for (var y = d + 8; y < PH - d - 8; y += R.range(8.5, 10.5)) {
        peb(d + R.range(-1.4, 1.4), y);
        peb(PW - d + R.range(-1.4, 1.4), y);
      }
    }
    // ribbon, knotted with rings
    o += "<rect class=\"s\" x=\"52\" y=\"52\" width=\"".concat(PW - 104, "\" height=\"").concat(PH - 104, "\"/><rect class=\"s hair\" x=\"58\" y=\"58\" width=\"").concat(PW - 116, "\" height=\"").concat(PH - 116, "\"/>");
    [[55, 55], [PW - 55, 55], [55, PH - 55], [PW - 55, PH - 55], [PW / 2, 55], [PW / 2, PH - 55], [55, PH / 2], [PW - 55, PH / 2]].forEach(function (_ref5) {
      var x = _ref5[0],
        y = _ref5[1];
      o += "<circle class=\"bg\" cx=\"".concat(x, "\" cy=\"").concat(y, "\" r=\"15\"/>") + ring(x, y, 15) + ring(x, y, 9) + dot(x, y, 2.6);
    });
    // the hexagonal panel the seal stands in
    var hx = function hx(i) {
      var pts = [[PW / 2, 76 + i], [PW - 76 - i, 150 + i * .4], [PW - 76 - i, PH - 150 - i * .4], [PW / 2, PH - 76 - i], [76 + i, PH - 150 - i * .4], [76 + i, 150 + i * .4]];
      return 'M' + pts.map(function (p) {
        return f(p[0]) + ',' + f(p[1]);
      }).join(' L') + 'Z';
    };
    o += S(hx(0)) + "<path class=\"s hair\" d=\"".concat(hx(8), "\"/>");
    // spandrels: rosettes, curls and quatrefoils between the panel and the ribbon (drawn once, mirrored)
    var rosette = function rosette(x, y, r) {
      var g = ring(x, y, r) + ring(x, y, r * .82) + dot(x, y, r * .16);
      for (var i = 0; i < 8; i++) {
        var a = i / 8 * Math.PI * 2,
          c = Math.cos(a),
          s2 = Math.sin(a);
        g += "<ellipse class=\"s\" cx=\"".concat(f(x + c * r * .48), "\" cy=\"").concat(f(y + s2 * r * .48), "\" rx=\"").concat(f(r * .3), "\" ry=\"").concat(f(r * .12), "\" transform=\"rotate(").concat(f(a * 180 / Math.PI), " ").concat(f(x + c * r * .48), " ").concat(f(y + s2 * r * .48), ")\"/>");
      }
      return g;
    };
    mir += rosette(118, 110, 30) + rosette(118, PH - 110, 30);
    mir += curl(170, 92, 12, 0, 1) + curl(214, 84, 9, .3, -1) + curl(258, 78, 7, .2, 1) + quatrefoil(300, 70, 6);
    mir += curl(170, PH - 92, 12, 0, -1) + curl(214, PH - 84, 9, -.3, 1) + curl(258, PH - 78, 7, -.2, -1) + quatrefoil(300, PH - 70, 6);
    for (var _y = 210; _y < PH - 210; _y += 56) mir += diamond(92, _y, 5) + "<path class=\"s hair\" d=\"M".concat(f(92), ",").concat(f(_y + 10), " L").concat(f(92), ",").concat(f(_y + 46), "\"/>");
    // swag and tassels under the apex
    var t1 = PW / 2 - 150,
      ty1 = 76 + (150 - 76) * (150 / (PW / 2 - 76)) + 4;
    mir += S("M".concat(f(t1), ",").concat(f(ty1), " Q").concat(f(PW / 2 - 75), ",").concat(f(ty1 + 48), " ").concat(f(PW / 2), ",").concat(f(84))) + "<path class=\"s hair\" d=\"M".concat(f(t1 + 8), ",").concat(f(ty1 + 2), " Q").concat(f(PW / 2 - 75), ",").concat(f(ty1 + 38), " ").concat(f(PW / 2), ",").concat(f(92), "\"/>");
    var tassel = function tassel(x, y) {
      return S("M".concat(f(x), ",").concat(f(y), " L").concat(f(x), ",").concat(f(y + 16))) + dot(x, y + 20, 4.5) + F("M".concat(f(x - 4), ",").concat(f(y + 24), " Q").concat(f(x), ",").concat(f(y + 21), " ").concat(f(x + 4), ",").concat(f(y + 24), " L").concat(f(x + 7), ",").concat(f(y + 44), " L").concat(f(x - 7), ",").concat(f(y + 44), "Z")) + "<path class=\"s hair\" d=\"M".concat(f(x - 7), ",").concat(f(y + 46), " L").concat(f(x - 8), ",").concat(f(y + 52), " M").concat(f(x - 3), ",").concat(f(y + 46), " L").concat(f(x - 3), ",").concat(f(y + 53), " M").concat(f(x + 3), ",").concat(f(y + 46), " L").concat(f(x + 3), ",").concat(f(y + 53), " M").concat(f(x + 7), ",").concat(f(y + 46), " L").concat(f(x + 8), ",").concat(f(y + 52), "\"/>");
    };
    mir += tassel(t1, ty1);
    o += tassel(PW / 2, 84);
    o += mir + "<g transform=\"translate(".concat(PW, " 0) scale(-1 1)\">").concat(mir, "</g>");
    // cartouche with the number
    var cy = PH - 122;
    o += "<rect class=\"bg\" x=\"".concat(PW / 2 - 150, "\" y=\"").concat(cy, "\" width=\"300\" height=\"42\" rx=\"6\"/>") + "<rect class=\"s\" x=\"".concat(PW / 2 - 150, "\" y=\"").concat(cy, "\" width=\"300\" height=\"42\" rx=\"6\"/>") + "<rect class=\"s hair\" x=\"".concat(PW / 2 - 144, "\" y=\"").concat(cy + 6, "\" width=\"288\" height=\"30\" rx=\"4\"/>") + curl(PW / 2 - 160, cy + 21, 8, Math.PI, -1) + curl(PW / 2 + 160, cy + 21, 8, 0, 1);
    o += "<text x=\"".concat(PW / 2, "\" y=\"").concat(cy + 27, "\" text-anchor=\"middle\" class=\"tx\">D1V1N3 \xB7 ").concat(label || '', "</text>");
    return {
      o: o,
      W: PW,
      H: PH,
      inner: "translate(".concat(f(tx), " ").concat(f(top), ") scale(").concat(sc, ")")
    };
  }

  // --- silver: the seal cast in relief, on an oval medal or a repoussé plate ---
  var SILVER = {
    stroke: 9,
    color: '#d9d6cf',
    bg: '#a9a59e'
  };
  function silverSVG(half, center, H0, R, opts, U, css) {
    var oval = R.chance(0.5),
      PW = oval ? 720 : 760,
      PH = oval ? 960 : 1040,
      cx = PW / 2,
      cy = PH / 2;
    var esc2 = function esc2(t) {
      return String(t || '').toUpperCase().replace(/[<>&"]/g, '');
    };
    var words = "QUOD BONUM FELIX FAUSTUMQUE SIT \u2722 ".concat(esc2(opts.cipherText), " \u2722 D1V1N3 \u2722 ").concat(esc2(opts.label), " \u2722 ");
    var metal = "<linearGradient id=\"".concat(U, "m\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#4f4d49\"/><stop offset=\".2\" stop-color=\"#dcdad5\"/><stop offset=\".42\" stop-color=\"#85827c\"/><stop offset=\".66\" stop-color=\"#ebe9e4\"/><stop offset=\".85\" stop-color=\"#8c8983\"/><stop offset=\"1\" stop-color=\"#5c5a56\"/></linearGradient>\n      <linearGradient id=\"").concat(U, "fd\" x1=\"0\" y1=\"0\" x2=\".3\" y2=\"1\"><stop offset=\"0\" stop-color=\"#cfccc5\"/><stop offset=\".5\" stop-color=\"#9d9a93\"/><stop offset=\"1\" stop-color=\"#bdbab3\"/></linearGradient>\n      <radialGradient id=\"").concat(U, "sheen\" cx=\".3\" cy=\".2\" r=\".85\"><stop offset=\"0\" stop-color=\"#fff\" stop-opacity=\".5\"/><stop offset=\".55\" stop-color=\"#fff\" stop-opacity=\"0\"/></radialGradient>\n      <radialGradient id=\"").concat(U, "boss\" cx=\".35\" cy=\".3\" r=\".75\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\".35\" stop-color=\"#d4d1cb\"/><stop offset=\"1\" stop-color=\"#4b4945\"/></radialGradient>\n      <filter id=\"").concat(U, "rel\" x=\"-4%\" y=\"-4%\" width=\"108%\" height=\"108%\" color-interpolation-filters=\"sRGB\">\n        <feGaussianBlur in=\"SourceAlpha\" stdDeviation=\"2.6\" result=\"b\"/>\n        <feDiffuseLighting in=\"b\" surfaceScale=\"5\" diffuseConstant=\"1.05\" lighting-color=\"#ffffff\" result=\"d\"><feDistantLight azimuth=\"225\" elevation=\"42\"/></feDiffuseLighting>\n        <feSpecularLighting in=\"b\" surfaceScale=\"5\" specularConstant=\"1.1\" specularExponent=\"24\" lighting-color=\"#ffffff\" result=\"sp\"><feDistantLight azimuth=\"225\" elevation=\"42\"/></feSpecularLighting>\n        <feComposite in=\"d\" in2=\"SourceAlpha\" operator=\"in\" result=\"dd\"/>\n        <feBlend in=\"dd\" in2=\"SourceGraphic\" mode=\"multiply\" result=\"sh\"/>\n        <feComposite in=\"sp\" in2=\"SourceAlpha\" operator=\"in\" result=\"ss\"/>\n        <feComposite in=\"ss\" in2=\"sh\" operator=\"arithmetic\" k1=\"0\" k2=\".9\" k3=\"1\" k4=\"0\" result=\"lit\"/>\n        <feGaussianBlur in=\"SourceAlpha\" stdDeviation=\"2.5\" result=\"sb\"/><feOffset in=\"sb\" dx=\"3\" dy=\"4\" result=\"so\"/>\n        <feComponentTransfer in=\"so\" result=\"sd\"><feFuncA type=\"linear\" slope=\".55\"/></feComponentTransfer>\n        <feMerge><feMergeNode in=\"sd\"/><feMergeNode in=\"lit\"/></feMerge>\n      </filter>\n      <filter id=\"").concat(U, "drop\" x=\"-10%\" y=\"-10%\" width=\"120%\" height=\"120%\"><feGaussianBlur stdDeviation=\"12\"/></filter>");
    var inner = "<g>".concat(half, "</g><g transform=\"translate(600 0) scale(-1 1)\">").concat(half, "</g>").concat(center);
    var sc = Math.min((oval ? 470 : 470) / 600, (oval ? 600 : 640) / H0);
    var place = "translate(".concat(f(cx - 300 * sc), " ").concat(f(cy - H0 * sc / 2 + (oval ? 10 : 0)), ") scale(").concat(f(sc), ")");
    var base = '',
      relief = '',
      top = '',
      clip = '';
    if (oval) {
      var rx = 334,
        ry = 448;
      var d = '';
      for (var i = 0; i <= 160; i++) {
        var _a2 = i / 160 * Math.PI * 2,
          k = 1 + Math.sin(_a2 * 7 + 1) * .004 + R.range(-1, 1) * .003;
        d += (i ? 'L' : 'M') + f(cx + Math.cos(_a2) * rx * k) + ',' + f(cy + Math.sin(_a2) * ry * k);
      }
      d += 'Z';
      base += "<path d=\"".concat(d, "\" fill=\"#000\" opacity=\".55\" filter=\"url(#").concat(U, "drop)\" transform=\"translate(10 14)\"/><path d=\"").concat(d, "\" fill=\"url(#").concat(U, "m)\"/>");
      clip = "<clipPath id=\"".concat(U, "cf\"><ellipse cx=\"").concat(cx, "\" cy=\"").concat(cy, "\" rx=\"").concat(rx - 50, "\" ry=\"").concat(ry - 56, "\"/></clipPath>");
      base += "<ellipse cx=\"".concat(cx, "\" cy=\"").concat(cy, "\" rx=\"").concat(rx - 50, "\" ry=\"").concat(ry - 56, "\" fill=\"url(#").concat(U, "fd)\"/>");
      var rays = '';
      for (var _i4 = -60; _i4 <= 60; _i4++) rays += "<path d=\"M".concat(cx, ",").concat(cy - ry + 40, " L").concat(f(cx + _i4 * 9), ",").concat(cy + ry, "\" stroke=\"").concat(_i4 % 2 ? '#ffffff' : '#000000', "\" stroke-opacity=\"").concat(_i4 % 2 ? .22 : .12, "\" stroke-width=\"1.6\"/>");
      base += "<g clip-path=\"url(#".concat(U, "cf)\">").concat(rays, "</g>");
      relief += "<ellipse cx=\"".concat(cx, "\" cy=\"").concat(cy, "\" rx=\"").concat(rx - 30, "\" ry=\"").concat(ry - 34, "\" fill=\"none\" stroke=\"").concat(SILVER.color, "\" stroke-width=\"5\"/><ellipse cx=\"").concat(cx, "\" cy=\"").concat(cy, "\" rx=\"").concat(rx - 52, "\" ry=\"").concat(ry - 58, "\" fill=\"none\" stroke=\"").concat(SILVER.color, "\" stroke-width=\"4\"/>");
      var a = rx - 12,
        b = ry - 14;
      var per = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
      clip += "<path id=\"".concat(U, "tp\" d=\"M").concat(cx - a, ",").concat(cy, " A").concat(a, ",").concat(b, " 0 1,1 ").concat(cx + a, ",").concat(cy, " A").concat(a, ",").concat(b, " 0 1,1 ").concat(cx - a, ",").concat(cy, "\"/>");
      var txt = words;
      while (txt.length < per / 21) txt += words;
      relief += "<text class=\"tx2\"><textPath href=\"#".concat(U, "tp\" textLength=\"").concat(f(per * .985), "\" lengthAdjust=\"spacing\">").concat(txt.slice(0, Math.floor(per / 21)), "</textPath></text>");
      relief += "<g transform=\"".concat(place, "\">").concat(inner, "</g>");
      top += "<path d=\"".concat(d, "\" fill=\"url(#").concat(U, "sheen)\"/>");
    } else {
      var x0 = 24,
        y0 = 24,
        w = PW - 48,
        h = PH - 48;
      var _d = '';
      var edge = function edge(xa, ya, xb, yb, n) {
        for (var _i5 = 0; _i5 <= n; _i5++) {
          var t = _i5 / n;
          _d += (_d ? 'L' : 'M') + f(xa + (xb - xa) * t + R.range(-1.6, 1.6)) + ',' + f(ya + (yb - ya) * t + R.range(-1.6, 1.6));
        }
      };
      edge(x0, y0, x0 + w, y0, 40);
      edge(x0 + w, y0, x0 + w, y0 + h, 50);
      edge(x0 + w, y0 + h, x0, y0 + h, 40);
      edge(x0, y0 + h, x0, y0, 50);
      _d += 'Z';
      base += "<path d=\"".concat(_d, "\" fill=\"#000\" opacity=\".55\" filter=\"url(#").concat(U, "drop)\" transform=\"translate(10 14)\"/><path d=\"").concat(_d, "\" fill=\"url(#").concat(U, "m)\"/>");
      base += "<rect x=\"".concat(x0 + 74, "\" y=\"").concat(y0 + 74, "\" width=\"").concat(w - 148, "\" height=\"").concat(h - 148, "\" fill=\"url(#").concat(U, "fd)\"/>");
      var fr = function fr(i, sw) {
        return "<rect x=\"".concat(x0 + i, "\" y=\"").concat(y0 + i, "\" width=\"").concat(w - 2 * i, "\" height=\"").concat(h - 2 * i, "\" fill=\"none\" stroke=\"").concat(SILVER.color, "\" stroke-width=\"").concat(sw, "\"/>");
      };
      relief += fr(14, 5) + fr(64, 5) + fr(78, 3);
      for (var _i6 = 0; _i6 < 1; _i6++) {
        var ins = 92;
        var beads = '';
        var bx0 = x0 + ins,
          by0 = y0 + ins,
          bw = w - 2 * ins,
          bh = h - 2 * ins;
        for (var t = 0; t <= bw; t += 15) beads += "<circle cx=\"".concat(f(bx0 + t), "\" cy=\"").concat(f(by0), "\" r=\"3.6\"/><circle cx=\"").concat(f(bx0 + t), "\" cy=\"").concat(f(by0 + bh), "\" r=\"3.6\"/>");
        for (var _t = 15; _t < bh; _t += 15) beads += "<circle cx=\"".concat(f(bx0), "\" cy=\"").concat(f(by0 + _t), "\" r=\"3.6\"/><circle cx=\"").concat(f(bx0 + bw), "\" cy=\"").concat(f(by0 + _t), "\" r=\"3.6\"/>");
        relief += "<g fill=\"".concat(SILVER.color, "\">").concat(beads, "</g>");
      }
      // corner fans with a boss, quarter arcs
      [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (_ref6) {
        var a = _ref6[0],
          b = _ref6[1];
        var kx = a ? -1 : 1,
          ky = b ? -1 : 1,
          px = a ? x0 + w - 92 : x0 + 92,
          py = b ? y0 + h - 92 : y0 + 92;
        relief += "<path d=\"M".concat(f(px + kx * 150), ",").concat(f(py), " A150,150 0 0,").concat(a ^ b ? 0 : 1, " ").concat(f(px), ",").concat(f(py + ky * 150), "\" fill=\"none\" stroke=\"").concat(SILVER.color, "\" stroke-width=\"4\"/>");
        for (var _i7 = 0; _i7 < 7; _i7++) {
          var an = Math.atan2(ky, kx) + (_i7 - 3) * .24,
            ex = px + kx * 26 + Math.cos(an) * 34,
            ey = py + ky * 26 + Math.sin(an) * 34;
          relief += "<ellipse cx=\"".concat(f(ex), "\" cy=\"").concat(f(ey), "\" rx=\"20\" ry=\"7\" transform=\"rotate(").concat(f(an * 180 / Math.PI), " ").concat(f(ex), " ").concat(f(ey), ")\" fill=\"none\" stroke=\"").concat(SILVER.color, "\" stroke-width=\"3.4\"/>");
        }
        top += "<circle cx=\"".concat(f(px + kx * 26), "\" cy=\"").concat(f(py + ky * 26), "\" r=\"17\" fill=\"url(#").concat(U, "boss)\"/>");
      });
      top += [[x0 + 39, y0 + 39], [x0 + w - 39, y0 + 39], [x0 + 39, y0 + h - 39], [x0 + w - 39, y0 + h - 39]].map(function (_ref7) {
        var a = _ref7[0],
          b = _ref7[1];
        return "<circle cx=\"".concat(a, "\" cy=\"").concat(b, "\" r=\"11\" fill=\"url(#").concat(U, "boss)\"/>");
      }).join('');
      // the inscription runs round the border band
      var m = 39,
        L0 = x0 + m + 24,
        T0 = y0 + m,
        R0 = x0 + w - m,
        B0 = y0 + h - m;
      clip += "<path id=\"".concat(U, "tp\" d=\"M").concat(L0, ",").concat(T0, " L").concat(R0 - 24, ",").concat(T0, " M").concat(R0, ",").concat(T0 + 24, " L").concat(R0, ",").concat(B0 - 24, " M").concat(R0 - 24, ",").concat(B0, " L").concat(L0, ",").concat(B0, " M").concat(x0 + m, ",").concat(B0 - 24, " L").concat(x0 + m, ",").concat(T0 + 24, "\"/>");
      var _per = 2 * (w - 2 * m - 48) + 2 * (h - 2 * m - 48);
      var _txt = words;
      while (_txt.length < _per / 19) _txt += words;
      relief += "<text class=\"tx2\" dominant-baseline=\"central\"><textPath href=\"#".concat(U, "tp\" textLength=\"").concat(f(_per * .97), "\" lengthAdjust=\"spacing\">").concat(_txt.slice(0, Math.floor(_per / 19)), "</textPath></text>");
      relief += "<g transform=\"".concat(place, "\">").concat(inner, "</g>");
      top += "<path d=\"".concat(_d, "\" fill=\"url(#").concat(U, "sheen)\"/>");
    }
    var css2 = css + "#".concat(U, " .tx2{fill:").concat(SILVER.color, ";font:700 25px Georgia,'Times New Roman',serif;letter-spacing:2px} #").concat(U, " .tx3{fill:").concat(SILVER.color, ";font:700 26px Georgia,'Times New Roman',serif}");
    var svg = "<svg xmlns=\"http://www.w3.org/2000/svg\" id=\"".concat(U, "\" viewBox=\"0 0 ").concat(PW, " ").concat(PH, "\" width=\"").concat(PW, "\" height=\"").concat(PH, "\">\n<defs><style>").concat(css2, "</style>").concat(metal).concat(clip, "</defs>\n<rect width=\"").concat(PW, "\" height=\"").concat(PH, "\" fill=\"#0b0b0b\"/>\n").concat(base, "<g filter=\"url(#").concat(U, "rel)\">").concat(relief, "</g>").concat(top, "\n</svg>");
    return {
      svg: svg,
      width: PW,
      height: PH
    };
  }
  function generate(opts) {
    var R = rng(hashStr((opts.seedText || '') + '#' + (opts.variant || 0)));
    var emblems = (opts.emblems && opts.emblems.length ? opts.emblems : ['khatam']).slice();
    var mode = opts.mode === 'cast' ? 'cast' : opts.mode === 'silver' ? 'silver' : 'ink';
    var P = mode === 'cast' ? CAST : mode === 'silver' ? SILVER : INK;
    var main = emblems.slice(0, 5);
    var extra = emblems.slice(5);
    var tiers = main.slice();
    // fill to at least 3 tiers, repeating emblems
    while (tiers.length < 3) tiers.push(main[tiers.length % main.length]);
    var y = 70;
    var center = '',
      half = '';
    var c = crown(y, R);
    center += c.center;
    half += c.half;
    y += c.h;
    var kinds = Object.keys(TIER_FNS);
    var prevKind = '';
    var serpentUsed = false;
    var junctions = [];
    tiers.forEach(function (emb, i) {
      var kind;
      do {
        kind = R.pick(kinds);
      } while (kind === prevKind || kind === 'serpent' && (serpentUsed || R.chance(0.55)));
      if (kind === 'serpent') serpentUsed = true;
      prevKind = kind;
      y += 22;
      var t = TIER_FNS[kind](y, emb, R);
      center += t.center;
      half += t.half;
      junctions.push({
        y: y - 11,
        w: t.w,
        top: y,
        h: t.h
      });
      y += t.h;
    });
    // spine segments + side ornaments at junctions
    junctions.forEach(function (j, i) {
      center += S("M".concat(CX, ",").concat(f(j.y - 12), " L").concat(CX, ",").concat(f(j.y + 12))) + dot(CX, j.y, 4.5);
      var side = R.pick(['grove', 'arm', 'arm', 'stalks']);
      var x0 = CX + Math.max(26, j.w) + 4,
        yy = j.top + j.h * R.range(0.3, 0.6);
      if (side === 'grove') half += grove(x0 + 6, yy, R.range(55, 75), R.int(2, 3), R);else if (side === 'stalks') {
        half += stalk(x0 + 14, yy, 30) + stalk(x0 + 30, yy + 6, 44) + S("M".concat(f(x0), ",").concat(f(yy + 6), " Q").concat(f(x0 + 22), ",").concat(f(yy + 16), " ").concat(f(x0 + 44), ",").concat(f(yy + 4)));
      } else half += arm(x0 - 6, yy, x0 + R.range(55, 85), yy + R.range(-50, 40), R.range(-26, 26), R.pick(['curl', 'diamond']), R);
      if (R.chance(0.6)) half += quatrefoil(x0 + R.range(70, 110), j.top + R.range(0, j.h), R.range(6, 9));
    });
    // extra emblems as small medallions on the flanks
    extra.forEach(function (emb, i) {
      var j = junctions[i % junctions.length];
      var x = CX + 200,
        yy = j.top + j.h * 0.5;
      var g = emblem(emb, x, yy, 0.55) + ring(x, yy, 20);
      center += g + "<g transform=\"translate(600 0) scale(-1 1)\">".concat(g, "</g>");
    });
    y += 30;
    var b = base(y, R);
    center += b.center;
    half += b.half;
    y += b.h;
    y += 34;
    center += cipher(opts.cipherText || '', y);
    y += 14;
    var H = Math.ceil(y + 60);
    var U = opts.uid || 'sl';
    var css = "#".concat(U, " .s{fill:none;stroke:").concat(P.color, ";stroke-width:").concat(P.stroke, ";stroke-linecap:round;stroke-linejoin:round}\n      #").concat(U, " .f{fill:").concat(P.color, ";stroke:").concat(P.color, ";stroke-width:").concat(P.stroke * 0.5, ";stroke-linejoin:round}\n      #").concat(U, " .thin .s{stroke-width:").concat(mode === 'cast' ? 3.6 : 2.2, "}\n      #").concat(U, " .bg{fill:").concat(opts.background === false ? 'none' : P.bg, "}\n      #").concat(U, " .hair{fill:none;stroke:").concat(P.color, ";stroke-width:").concat(mode === 'cast' ? 2 : 1.3, "}\n      #").concat(U, " .tx{fill:").concat(P.color, ";font:600 15px Georgia,'Times New Roman',serif;letter-spacing:3px}");
    if (mode === 'silver') return silverSVG(half, center, H, R, opts, U, css);
    var pl = opts.plate ? plate(H, R, opts.label) : null;
    var SW = pl ? pl.W : 600,
      SH = pl ? pl.H : H;
    var svg = "<svg xmlns=\"http://www.w3.org/2000/svg\" id=\"".concat(U, "\" viewBox=\"0 0 ").concat(SW, " ").concat(SH, "\" width=\"").concat(SW, "\" height=\"").concat(SH, "\">\n<defs><style>").concat(css, "</style>").concat(defs(mode, U), "</defs>\n").concat(opts.background === false ? '' : "<rect width=\"".concat(SW, "\" height=\"").concat(SH, "\" fill=\"").concat(P.bg, "\"/>"), "\n<g filter=\"url(#").concat(U, "fx)\">\n").concat(pl ? pl.o : '', "<g").concat(pl ? " transform=\"".concat(pl.inner, "\"") : '', ">\n<g>").concat(half, "</g><g transform=\"translate(600 0) scale(-1 1)\">").concat(half, "</g>\n").concat(center, "\n</g></g>\n</svg>");
    return {
      svg: svg,
      width: SW,
      height: SH
    };
  }
  function icon(name) {
    return "<svg viewBox=\"-38 -38 76 76\" aria-hidden=\"true\">".concat((EMB[name] || EMB.khatam)(), "</svg>");
  }
  return {
    generate: generate,
    icon: icon,
    EMBLEMS: Object.keys(EMB),
    hashStr: hashStr
  };
}();
var TRADS = [{
  id: 'islam',
  name: 'Islam',
  emblem: 'khatam',
  figs: [{
    id: 'fattah',
    name: 'Al‑Fattāḥ',
    role: 'Celui qui ouvre',
    role_en: 'The Opener',
    text: 'يا فتاح يا رزاق',
    lang: 'ar',
    gloss: 'Ô Celui qui ouvre, ô Celui qui pourvoit',
    gloss_en: 'O Opener, O Provider'
  }, {
    id: 'yassir',
    name: 'Duʿāʾ de facilitation',
    name_en: 'Duʿāʾ for ease',
    role: 'Pour les démarches',
    role_en: 'For paperwork',
    text: 'رب يسر ولا تعسر',
    lang: 'ar',
    gloss: 'Seigneur, facilite et ne complique pas',
    gloss_en: 'Lord, make it easy, do not make it hard'
  }]
}, {
  id: 'baraka',
  name: 'Baraka populaire',
  name_en: 'Folk baraka',
  emblem: 'khamsa',
  figs: [{
    id: 'khamsa',
    name: 'Khamsa',
    role: 'Contre le mauvais œil',
    role_en: 'Against the evil eye',
    text: 'خمسة وخميس',
    lang: 'ar',
    gloss: 'Cinq et jeudi',
    gloss_en: 'Five and Thursday'
  }, {
    id: 'baraka',
    name: 'Baraka',
    role: 'La grâce qui circule',
    role_en: 'The grace that circulates',
    text: 'البركة',
    lang: 'ar',
    gloss: 'La baraka',
    gloss_en: 'Baraka'
  }]
}, {
  id: 'judaisme',
  name: 'Judaïsme',
  name_en: 'Judaism',
  emblem: 'hexagram',
  figs: [{
    id: 'bsd',
    name: 'Besiyata dishmaya',
    role: 'Inscrit en tête des documents',
    role_en: 'Written at the top of documents',
    text: 'בס״ד',
    lang: 'he',
    gloss: 'Avec l’aide du Ciel',
    gloss_en: 'With the help of Heaven'
  }, {
    id: 'hatzlacha',
    name: 'Hatzlacha',
    role: 'Réussite',
    role_en: 'Success',
    text: 'בהצלחה',
    lang: 'he',
    gloss: 'Avec succès',
    gloss_en: 'Good luck'
  }]
}, {
  id: 'christianisme',
  name: 'Christianisme',
  name_en: 'Christianity',
  emblem: 'cross',
  figs: [{
    id: 'joseph',
    name: 'Saint Joseph',
    role: 'Patron des travailleurs',
    role_en: 'Patron of workers',
    text: 'Sancte Ioseph, ora pro nobis.',
    lang: 'la',
    gloss: 'Saint Joseph, priez pour nous',
    gloss_en: 'Saint Joseph, pray for us'
  }, {
    id: 'gaetan',
    name: 'Saint Gaëtan',
    name_en: 'Saint Cajetan',
    role: 'Patron des chercheurs d’emploi',
    role_en: 'Patron of job seekers',
    text: 'Sancte Caietane, ora pro nobis.',
    lang: 'la',
    gloss: 'Saint Gaëtan, priez pour nous',
    gloss_en: 'Saint Cajetan, pray for us'
  }, {
    id: 'jude',
    name: 'Saint Jude',
    role: 'Causes désespérées',
    role_en: 'Lost causes',
    text: 'Sancte Iuda Thaddaee, ora pro nobis.',
    lang: 'la',
    gloss: 'Saint Jude Thaddée, priez pour nous',
    gloss_en: 'Saint Jude Thaddeus, pray for us'
  }]
}, {
  id: 'hindouisme',
  name: 'Hindouisme',
  name_en: 'Hinduism',
  emblem: 'lotus',
  figs: [{
    id: 'ganesh',
    name: 'Ganesh',
    name_en: 'Ganesha',
    role: 'Lève les obstacles',
    role_en: 'Remover of obstacles',
    text: 'ॐ गं गणपतये नमः',
    lang: 'sa',
    gloss: 'Om, salut à Ganapati',
    gloss_en: 'Om, salutations to Ganapati'
  }, {
    id: 'lakshmi',
    name: 'Lakshmi',
    role: 'Prospérité',
    role_en: 'Prosperity',
    text: 'ॐ श्रीं महालक्ष्म्यै नमः',
    lang: 'sa',
    gloss: 'Om, salut à la grande Lakshmi',
    gloss_en: 'Om, salutations to the great Lakshmi'
  }, {
    id: 'sarasvati',
    name: 'Sarasvatī',
    role: 'Arts et savoir',
    role_en: 'Arts and learning',
    text: 'ॐ ऐं सरस्वत्यै नमः',
    lang: 'sa',
    gloss: 'Om, salut à Sarasvatī',
    gloss_en: 'Om, salutations to Sarasvatī'
  }]
}, {
  id: 'bouddhisme',
  name: 'Bouddhisme',
  name_en: 'Buddhism',
  emblem: 'wheel',
  figs: [{
    id: 'avalokita',
    name: 'Avalokiteśvara',
    role: 'Compassion',
    role_en: 'Compassion',
    text: 'ཨོཾ་མ་ཎི་པདྨེ་ཧཱུྃ',
    lang: 'bo',
    gloss: 'Om, le joyau dans le lotus',
    gloss_en: 'Om, the jewel in the lotus'
  }, {
    id: 'vasudhara',
    name: 'Vasudhārā',
    role: 'Abondance',
    role_en: 'Abundance',
    text: 'ॐ वसुधारे स्वाहा',
    lang: 'sa',
    gloss: 'Om, Vasudhārā, svāhā',
    gloss_en: 'Om, Vasudhārā, svāhā'
  }]
}, {
  id: 'chine',
  name: 'Religion populaire chinoise',
  name_en: 'Chinese folk religion',
  emblem: 'coin',
  figs: [{
    id: 'caishen',
    name: 'Caishen',
    role: 'Dieu de la fortune',
    role_en: 'God of wealth',
    text: '招財進寶',
    lang: 'zh-Hant',
    gloss: 'Attirer la richesse, faire entrer les trésors',
    gloss_en: 'Draw in wealth, bring in treasure'
  }, {
    id: 'wenchang',
    name: 'Wenchang Dijun',
    role: 'Lettres et concours',
    role_en: 'Letters and examinations',
    text: '金榜題名',
    lang: 'zh-Hant',
    gloss: 'Voir son nom sur la liste d’or des lauréats',
    gloss_en: 'See your name on the golden list of laureates'
  }]
}, {
  id: 'shinto',
  name: 'Shintō',
  emblem: 'torii',
  figs: [{
    id: 'tenjin',
    name: 'Tenjin',
    role: 'Examens et concours',
    role_en: 'Exams and selections',
    text: '合格祈願',
    lang: 'ja',
    gloss: 'Prière pour être reçu·e',
    gloss_en: 'A prayer to be accepted'
  }, {
    id: 'inari',
    name: 'Inari',
    role: 'Prospérité des affaires',
    role_en: 'Prosperous business',
    text: '商売繁盛',
    lang: 'ja',
    gloss: 'Que les affaires prospèrent',
    gloss_en: 'May business thrive'
  }]
}, {
  id: 'orisha',
  name: 'Yoruba et Vodou',
  name_en: 'Yoruba and Vodou',
  emblem: 'crossroads',
  figs: [{
    id: 'eshu',
    name: 'Èṣù',
    role: 'Gardien des carrefours',
    role_en: 'Keeper of crossroads',
    text: 'Àṣẹ',
    lang: 'yo',
    gloss: 'Qu’il en soit ainsi',
    gloss_en: 'So be it'
  }, {
    id: 'legba',
    name: 'Papa Legba',
    role: 'Ouvre la barrière',
    role_en: 'Opens the gate',
    text: 'Papa Legba, ouvri baryè a pou mwen.',
    lang: 'ht',
    gloss: 'Papa Legba, ouvre‑moi la barrière',
    gloss_en: 'Papa Legba, open the gate for me'
  }]
}, {
  id: 'antiquite',
  name: 'Grèce et Rome',
  name_en: 'Greece and Rome',
  emblem: 'caduceus',
  figs: [{
    id: 'tyche',
    name: 'Tychè',
    name_en: 'Tyche',
    role: 'En tête des décrets',
    role_en: 'At the top of decrees',
    text: 'Ἀγαθῇ Τύχῃ',
    lang: 'grc',
    gloss: 'À la bonne fortune',
    gloss_en: 'To good fortune'
  }, {
    id: 'hermes',
    name: 'Hermès',
    name_en: 'Hermes',
    role: 'Messages et gains',
    role_en: 'Messages and profit',
    text: 'Ἑρμῆς Κερδῷος',
    lang: 'grc',
    gloss: 'Hermès du profit',
    gloss_en: 'Hermes of gain'
  }, {
    id: 'fortuna',
    name: 'Fortuna',
    role: 'Ouverture des entreprises',
    role_en: 'For new undertakings',
    text: 'Quod bonum, felix, faustum fortunatumque sit.',
    lang: 'la',
    gloss: 'Que cela soit bon, heureux, favorable et fortuné',
    gloss_en: 'May it be good, happy, favourable and fortunate'
  }]
}, {
  id: 'egypte',
  name: 'Égypte ancienne',
  name_en: 'Ancient Egypt',
  emblem: 'ankh',
  figs: [{
    id: 'ankh',
    name: 'ʿnḫ wḏꜣ snb',
    role: 'Formule des documents royaux',
    role_en: 'Formula of royal documents',
    text: '𓋹𓍑𓋴',
    lang: 'egy',
    gloss: 'Vie, prospérité, santé',
    gloss_en: 'Life, prosperity, health'
  }]
}, {
  id: 'nordique',
  name: 'Monde germanique ancien',
  name_en: 'Early Germanic world',
  emblem: 'rune',
  figs: [{
    id: 'gibu',
    name: 'gibu auja',
    role: 'Formule des bractéates',
    role_en: 'Bracteate formula',
    text: 'ᚷᛁᛒᚢ ᚨᚢᛃᚨ',
    lang: 'gem',
    gloss: 'Je donne la chance',
    gloss_en: 'I give luck'
  }]
}, {
  id: 'administration',
  name: 'Administration',
  emblem: 'stamp',
  figs: [{
    id: 'jury',
    name: 'Le jury',
    name_en: 'The jury',
    role: 'Instance souveraine',
    role_en: 'Sovereign body',
    text: 'Que le jury lise au‑delà de la première page.',
    text_en: 'May the jury read past the first page.',
    lang: 'fr'
  }, {
    id: 'filtre',
    name: 'Le filtre de présélection',
    name_en: 'The pre‑selection filter',
    role: 'Instance automatique',
    role_en: 'Automated body',
    text: 'Que le filtre me laisse passer.',
    text_en: 'May the filter let me through.',
    lang: 'fr'
  }, {
    id: 'secretariat',
    name: 'Le secrétariat',
    name_en: 'The secretariat',
    role: 'Instance de réception',
    role_en: 'Receiving body',
    text: 'Que la pièce jointe soit reçue et ouverte.',
    text_en: 'May the attachment be received and opened.',
    lang: 'fr'
  }, {
    id: 'commission',
    name: 'La commission',
    name_en: 'The committee',
    role: 'Instance délibérante',
    role_en: 'Deliberating body',
    text: 'Que la commission se tienne à la date annoncée.',
    text_en: 'May the committee meet on the announced date.',
    lang: 'fr'
  }]
}];
window.Seal = Seal;
window.TRADS = TRADS;
