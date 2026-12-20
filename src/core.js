// Offline ABI v100. JS owns the canonical grid. Rust only borrows fixed batches.
function createKernel100(forceJS = false) {
  const B = 65536,
    OUT = 2 * B,
    F = 3 * B;
  let wasm = null,
    a = null,
    error = "";
  const stats = {
    mesh: 0,
    merged: 0,
    shapes: 0,
    compared: 0,
    counted: 0,
    frames: 0,
    calls: 0,
    full: 0,
    incremental: 0,
  };
  try {
    if (forceJS || new URLSearchParams(location.search).get("motor") === "js")
      throw Error("Modo compatible solicitado");
    const bytes = Uint8Array.from(atob(IMAGI_BINARY), (s) => s.charCodeAt(0));
    const instance = new WebAssembly.Instance(new WebAssembly.Module(bytes));
    if (instance.exports.abi() !== 100) throw Error("ABI incompatible");
    const start = instance.exports.memory_start();
    a = new Uint32Array(instance.exports.memory.buffer, start, 5 * B);
    wasm = instance.exports;
  } catch (e) {
    error = e.message;
  }
  function tally(grid, n) {
    if (!wasm) {
      const out = new Uint32Array(n);
      for (let i = 0; i < grid.length; i++) out[grid[i]]++;
      return out;
    }
    a.fill(0, OUT, OUT + n);
    for (let i = 0; i < grid.length; i += B) {
      const b = grid.subarray(i, i + B);
      a.set(b);
      wasm.tally(b.length);
    }
    stats.counted += grid.length;
    return a.slice(OUT, OUT + n);
  }
  function supports(w, grid, y, ids) {
    const size = w.size[0] * w.size[2],
      off = y * size;
    let yes = 0,
      no = 0;
    if (wasm) {
      a.set(ids, F);
      if (!y) a.fill(0, B, 2 * B);
    }
    for (let i = off; i < off + size; i += B) {
      const end = Math.min(off + size, i + B);
      if (wasm) {
        a.set(grid.subarray(i, end));
        if (y) a.set(w.grid.subarray(i - size, end - size), B);
        yes += wasm.support(end - i);
        for (let j = 0; j < end - i; j++) no += a[OUT + j] === 1;
      } else
        for (let j = i; j < end; j++)
          if (ids[grid[j]]) {
            if (y && ids[w.grid[j - size]]) yes++;
            else no++;
          }
    }
    return [yes, no];
  }
  function compare(before, after, emit) {
    const k1 = before.palette.map(stateKey),
      k2 = after.palette.map(stateKey),
      g = before.grid,
      h = after.grid;
    if (!wasm) {
      for (let i = 0; i < g.length; i++) if (k1[g[i]] !== k2[h[i]]) emit(i);
      return;
    }
    const ids = new Map(),
      id = (k) => {
        if (!ids.has(k)) ids.set(k, ids.size);
        return ids.get(k);
      };
    a.set(k1.map(id), F);
    a.set(k2.map(id), F + B);
    for (let i = 0; i < g.length; i += B) {
      let batch = g.subarray(i, i + B);
      a.set(batch);
      a.set(h.subarray(i, i + B), B);
      const n = wasm.compare(batch.length);
      for (let j = 0; j < n; j++) emit(i + a[OUT + j]);
    }
    stats.compared += g.length;
  }
  function shapes(g, visit) {
    const kind = [
      "box",
      "circle",
      "ring",
      "cylinder",
      "sphere",
      "dome",
      "pyramid",
      "arch",
    ].indexOf(g.shape);
    const [w, h, d] = g.size,
      res = [];
    for (let off = 0; off < w * h * d; off += B) {
      let n = wasm.shape(
        kind,
        w,
        h,
        d,
        g.thickness || 1,
        Number(!!g.hollow),
        off,
      );
      for (let j = 0; j < n; j++) {
        let i = a[OUT + j];
        const x = i % w,
          y = Math.floor(i / (w * d)),
          z = Math.floor(i / w) % d;
        if (visit) visit(x, y, z);
        else res.push([x, y, z]);
      }
    }
    stats.shapes++;
    return res;
  }
  function transform(piece, turn, flip) {
    const [w, h, d] = piece.size,
      out = [];
    for (let i = 0; i < piece.blocks.length; i += B) {
      let n = Math.min(B, piece.blocks.length - i);
      for (let j = 0; j < n; j++) {
        let b = piece.blocks[i + j];
        a[j] = b[0];
        a[B + j] = b[2];
      }
      wasm.transform(n, w, d, turn, flip === "x" ? 1 : flip === "z" ? 2 : 0);
      for (let j = 0; j < n; j++) {
        let b = piece.blocks[i + j];
        out.push([a[j], b[1], a[B + j], transformState09(b[3], turn, flip)]);
      }
    }
    return { size: turn % 2 ? [d, h, w] : [w, h, d], blocks: out };
  }
  function check(rows, w) {
    for (let off = 0; off < rows.length; off += B) {
      let n = Math.min(B, rows.length - off);
      for (let k = 0; k < n; k++) {
        const [i, id] = rows[k + off];
        if (
          !Number.isSafeInteger(i) ||
          !Number.isSafeInteger(id) ||
          id < 0 ||
          id >= w.palette.length ||
          i < 0 ||
          i >= w.grid.length
        )
          throw Error("Edición no válida en la posición " + i);
        if (wasm) {
          a[k] = i;
          a[B + k] = id;
        }
      }
      if (wasm && wasm.check_delta(n, w.grid.length, w.palette.length))
        throw Error("Edición fuera del proyecto");
    }
  }
  const faceNames = ["west", "east", "down", "up", "north", "south"];
  const standardUV = JSON.stringify([
    [0, 0],
    [16, 0],
    [16, 16],
    [0, 16],
  ]);
  // Quads use a single atlas tile and a face tag. Derivatives are evaluated before fract in GLSL.
  function meshPlan(shown, enabled) {
    if (!wasm || !enabled) return null;
    const faces = [],
      flags = new Uint8Array(models.length);
    for (let i = 1; i < models.length; i++) {
      if (!shown[i]) continue;
      let m = models[i];
      flags[i] = m.opaque ? 3 : 1;
      if (!m.opaque || m.translucent || m.faces.length !== 6 || m.fallback)
        continue;
      let ordered = faceNames.map((name) =>
        m.faces.find(
          (f) => f.dir && f.dir.every((v, k) => directions[name][k] === v),
        ),
      );
      if (
        ordered.some(
          (f, d) =>
            !f ||
            JSON.stringify(f.uv) !== standardUV ||
            JSON.stringify(f.ps) !==
              JSON.stringify(points(faceNames[d], [0, 0, 0], [1, 1, 1])),
        )
      )
        continue;
      flags[i] = 7;
      faces[i] = ordered;
    }
    return { flags, faces };
  }
  function sector(plan, grid, box, cx, cy, cz, W, D, solid) {
    const [xl, yl, zl, xr, yr, zr] = box,
      P = W * D;
    const lo = Math.max(xl, cx - 1),
      hi = Math.min(xr + 1, cx + 17);
    if (lo >= hi) return 0;
    a.fill(0, 0, 5832);
    a.fill(0, B, B + 5832);
    for (let y = Math.max(yl, cy - 1); y <= Math.min(yr, cy + 16); y++)
      for (let z = Math.max(zl, cz - 1); z <= Math.min(zr, cz + 16); z++) {
        let start = y * P + z * W;
        let j = lo - cx + 1 + 18 * (z - cz + 1 + 18 * (y - cy + 1));
        a.set(grid.subarray(start + lo, start + hi), j);
      }
    a.set(plan.flags, F);
    const n = wasm.mesh();
    stats.mesh++;
    stats.merged += n;
    for (let k = 0; k < n; k++) {
      const word = a[OUT + k],
        x = cx + (word & 15),
        y = cy + ((word >> 4) & 15),
        z = cz + ((word >> 8) & 15),
        dir = (word >> 12) & 7,
        w = 1 + ((word >> 16) & 15),
        h = 1 + ((word >> 20) & 15),
        id = grid[x + W * z + P * y],
        f = plan.faces[id][dir],
        sx = dir < 2 ? 1 : w,
        sy = dir === 2 || dir === 3 ? 1 : h,
        sz = dir < 2 ? w : dir < 4 ? h : 1,
        u = ((f.t % 64) + 0.5) / 64,
        v = (Math.floor(f.t / 64) + 0.5) / 64;
      let [r, g, b] = f.c;
      if (renderStyle094 === 2)
        r = g = b = (Math.max(r, g, b) + Math.min(r, g, b)) * 0.5;
      for (let pt = 0; pt < 4; pt++) {
        const p = f.ps[pt];
        solid.push(
          x + p[0] * sx,
          y + p[1] * sy,
          z + p[2] * sz,
          u,
          v,
          r,
          g,
          b,
          (230 + dir) / 255,
        );
      }
    }
    plan.visible = a[B + 6000];
    return plan.visible - a[B + 6001];
  }

  function countRegion(w, lo, hi) {
    const [W, , D] = w.size,
      flags = w.palette.map((s) => +!isAir(s.Name));
    let count = 0;
    if (wasm) a.set(flags, F);
    for (
      let off = lo[1] * W * D, end = (hi[1] + 1) * W * D;
      off < end;
      off += B
    ) {
      const row = w.grid.subarray(off, Math.min(off + B, end));
      if (wasm) {
        a.set(row);
        count += wasm.region(
          row.length,
          off,
          W,
          D,
          lo[0],
          lo[2],
          hi[0],
          hi[2],
          65536,
        );
      } else
        for (let j = 0; j < row.length; j++) {
          const i = j + off,
            x = i % W,
            z = Math.floor(i / W) % D;
          if (x >= lo[0] && x <= hi[0] && z >= lo[2] && z <= hi[2])
            count += flags[row[j]];
        }
    }
    return count;
  }
  function paint(grid, off, end, id, review) {
    for (; off < end; off += B) {
      const n = Math.min(end - off, B);
      a.set(grid.subarray(off, off + n));
      const same = wasm.paint(n, id);
      if (review) {
        review.equal = (review.equal || 0) + same;
        review.overlaps = (review.overlaps || 0) + a[OUT];
      }
      grid.set(a.subarray(0, n), off);
    }
  }
  return {
    wasm,
    error,
    stats,
    tally,
    countRegion,
    paint,
    supports,
    compare,
    shapes,
    transform,
    check,
    meshPlan,
    sector,
  };
}
const Kernel = createKernel100();
const View100 = {
  profile: "balanced",
  fps: 60,
  fluids: false,
  scale: 1,
  last: -Infinity,
  lost: false,
  cuts: null,
  guideMaterials: new Set(),
  guideBuilt: new Set(),
  isGuideTarget(i) {
    return !guideBuilding09 || guideGrid09?.[i];
  },
  get name() {
    return Kernel.wasm ? "Rust / WASM" : "JS compatible";
  },
  bounds(w, lo, hi) {
    const c = mode === "edit" && this.cuts?.grid === w.grid ? this.cuts : null;
    return [
      c?.x0 ?? 0,
      lo,
      c?.z0 ?? 0,
      c?.x1 ?? w.size[0] - 1,
      hi,
      c?.z1 ?? w.size[2] - 1,
    ];
  },
  inside(p) {
    const c = this.cuts;
    return (
      mode !== "edit" ||
      c?.grid !== world?.grid ||
      (p[0] >= c.x0 && p[0] <= c.x1 && p[2] >= c.z0 && p[2] <= c.z1)
    );
  },
};
try {
  let p = JSON.parse(localStorage.getItem("imagiplace.performance") || "{}");
  for (let k of ["profile", "fps", "scale", "fluids"])
    if (k in p) View100[k] = p[k];
} catch {}
