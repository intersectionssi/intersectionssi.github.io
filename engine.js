// SSI arithmetic (FHWA-SA-21-008, figures 5 to 29).
// I = { vol:{EBR..SBL}, spd:{mjT..rEx}, lan:{EBT,WBT,NBT,SBT}, a:25, b:3 }
const Z = 13.7e6, BTCAV = { P: 1, S: 0.01, T: 0.45 }, F_CONST = 0.5;
function riOf(P, I) { return P > 0 ? I.a * (Math.log10(P) - I.b) : null; }
function calcPoint(p, I) {
  // exposure: product of the two conflicting daily volumes
  const ex = p.f.reduce((m, g) => m * g.reduce((s, k) => s + (+I.vol[k] || 0), 0), 1);
  const v1 = +I.spd[p.a] || 0, v2 = +I.spd[p.b] || 0;
  // severity
  const dv = Math.sqrt(Math.max(0, v1 * v1 + v2 * v2 - 2 * v1 * v2 * Math.cos(p.g * Math.PI / 180))) / 2;
  const one = Math.pow(dv / 67.29, 3.79), fsi = 2 * one - one * one;
  // complexity
  const lanes = a => a.reduce((s, m) => s + (+I.lan[m] || 0), 0), n = lanes(p.l), div = p.t === 'D';
  const a1 = BTCAV[p.c] + (1 - F_CONST) * (1 - BTCAV[p.c]);
  const cs = div ? 0 : lanes(p.x), ms = !p.m ? 0 : n === 1 ? 1 : n === 2 ? 1.75 : 1.75 + 0.5 * (n - 2);
  const vc = typeof p.v === 'string' ? +I.spd[p.v] || 0 : p.v;
  const a2 = div ? 1 : cs + ms, a3 = div ? 1 : 1 - (60 - vc) / 60 * (0.1 / 0.15);
  const L = div ? 1 : a1 * a2 * a3, P = ex * fsi * L;
  return { ex, v1, v2, dv, one, fsi, a1, cs, ms, a2, vc, a3, L, P, ri: riOf(P, I) };
}
function calc(d, I) {
  const r = d.pts.map(p => calcPoint(p, I)), E = { D: 0, M: 0, C: 0 }, N = { D: 0, M: 0, C: 0 };
  r.forEach((x, i) => { E[d.pts[i].t] += x.P; N[d.pts[i].t]++; });
  const s = t => N[t] ? 100 * Math.exp(-E[t] / Z) : null, tot = E.D + E.M + E.C;
  const R = r.map(x => x.ri).filter(x => x != null);
  return { r, E, N, tot, ssi: { D: s('D'), M: s('M'), C: s('C') }, all: 100 * Math.exp(-tot / d.div / Z),
    max: R.length ? Math.max(...R) : null, mean: R.length ? R.reduce((a, b) => a + b, 0) / R.length : null, sum: riOf(tot, I) };
}
if (typeof module !== 'undefined') module.exports = { calc, calcPoint };
