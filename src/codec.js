async function inflate(data, kind) {
  return new Uint8Array(
    await new Response(
      new Blob([data]).stream().pipeThrough(new DecompressionStream(kind)),
    ).arrayBuffer(),
  );
}
function nbt(bytes) {
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let o = 0;
  const take = (m, n) => {
      const x = d[m](o);
      o += n;
      return x;
    },
    u = () => take("getUint8", 1),
    i = () => take("getInt32", 4),
    s = () => {
      const n = take("getUint16", 2),
        r = new TextDecoder().decode(bytes.subarray(o, o + n));
      o += n;
      return r;
    };
  function val(t) {
    switch (t) {
      case 1:
        return take("getInt8", 1);
      case 2:
        return take("getInt16", 2);
      case 3:
        return i();
      case 4:
        return take("getBigInt64", 8);
      case 5:
        return take("getFloat32", 4);
      case 6:
        return take("getFloat64", 8);
      case 7: {
        let n = i();
        if (n < 0 || n > bytes.length - o) throw Error("NBT inválido");
        let a = bytes.slice(o, o + n);
        o += n;
        return a;
      }
      case 8:
        return s();
      case 9: {
        let t = u(),
          n = i();
        if (n < 0) throw Error("NBT inválido");
        if (n > bytes.byteLength - o) throw Error("Lista NBT incompleta");
        return Array.from({ length: n }, () => val(t));
      }
      case 10: {
        let a = Object.create(null),
          t;
        while ((t = u())) a[s()] = val(t);
        return a;
      }
      case 11: {
        let n = i();
        if (n < 0 || n * 4 > bytes.length - o) throw Error("NBT incompleto");
        return Array.from({ length: n }, i);
      }
      case 12: {
        let n = i();
        if (n < 0 || n * 8 > bytes.length - o) throw Error("NBT incompleto");
        return Array.from({ length: n }, () => take("getBigUint64", 8));
      }
      default:
        throw Error("NBT desconocido " + t);
    }
  }
  if (u() !== 10) throw Error("No es un NBT válido");
  s();
  return val(10);
}
function parseSchem(root, onProgress = () => {}) {
  const regions = Object.values(root.Regions || {});
  if (!regions.length) throw Error("Sin regiones");
  let min = [Infinity, Infinity, Infinity],
    max = [-Infinity, -Infinity, -Infinity],
    names = ["x", "y", "z"];
  for (const r of regions)
    for (let a = 0; a < 3; a++) {
      let p = r.Position[names[a]],
        s = r.Size[names[a]],
        q = p + Math.sign(s) * (Math.abs(s) - 1);
      min[a] = Math.min(min[a], p, q);
      max[a] = Math.max(max[a], p, q);
    }
  const size = max.map((x, i) => x - min[i] + 1),
    [W, H, D] = size;
  if (
    !size.every((v) => Number.isSafeInteger(v) && v > 0) ||
    !Number.isSafeInteger(W * H * D) ||
    W * H * D > 32000000
  )
    throw Error(
      "Límite de seguridad: 32 millones de celdas (64 MB de cuadrícula). Divide el schematic en regiones más pequeñas.",
    );
  const grid = new Uint16Array(W * H * D),
    palette = [{ Name: "minecraft:air" }],
    map = new Map([["minecraft:air|", 0]]);
  const key = (p) =>
    p.Name +
    "|" +
    Object.entries(p.Properties || {})
      .sort()
      .map((a) => a.join("="))
      .join(",");
  for (const r of regions) {
    let sz = names.map((n) => Math.abs(r.Size[n])),
      origin = names.map(
        (n, a) =>
          Math.min(
            r.Position[n],
            r.Position[n] + Math.sign(r.Size[n]) * (sz[a] - 1),
          ) - min[a],
      );
    let remap = r.BlockStatePalette.map((p) => {
      let k = key(p);
      if (!map.has(k)) {
        if (palette.length >= 65535) throw Error("Demasiados estados");
        map.set(k, palette.length);
        palette.push(p);
      }
      return map.get(k);
    });
    let b = Math.max(2, Math.ceil(Math.log2(remap.length))),
      mask = (1 << b) - 1;
    if (
      !remap.length ||
      sz.some((k) => !Number.isSafeInteger(k) || k < 1) ||
      r.BlockStates.length < Math.ceil((sz[0] * sz[1] * sz[2] * b) / 64)
    )
      throw Error("Región incompleta o sin estados");
    let words = new Uint32Array(r.BlockStates.length * 2 + 2);
    for (let k = 0; k < r.BlockStates.length; k++) {
      let v = r.BlockStates[k];
      words[k * 2] = Number(v & 0xffffffffn);
      words[k * 2 + 1] = Number(v >> 32n);
    }
    for (let y = 0, j = 0; y < sz[1]; y++)
      for (let z = 0; z < sz[2]; z++)
        for (let x = 0; x < sz[0]; x++, j++) {
          let bit = j * b,
            w = Math.floor(bit / 32),
            shift = bit % 32,
            v = words[w] >>> shift;
          if (shift + b > 32) v |= words[w + 1] << (32 - shift);
          let id = remap[v & mask];
          if (id === undefined) throw Error("Paleta NBT inválida");
          if (j % 262144 === 0) onProgress(j / (sz[0] * sz[1] * sz[2]));
          grid[origin[0] + x + W * (origin[2] + z + D * (origin[1] + y))] = id;
        }
  }
  let counts = new Map(),
    total = 0,
    tally = new Uint32Array(palette.length);
  for (let i = 0; i < grid.length; i++) tally[grid[i]]++;
  for (let i = 0; i < tally.length; i++) {
    let name = palette[i].Name;
    if (isAir(name) || !tally[i]) continue;
    counts.set(name, (counts.get(name) || 0) + tally[i]);
    total += tally[i];
  }
  onProgress(1);
  return {
    grid,
    palette,
    size,
    min,
    counts,
    total,
    version: root.MinecraftDataVersion,
    entities: regions.reduce((n, r) => n + (r.Entities?.length || 0), 0),
    tiles: regions.reduce((n, r) => n + (r.TileEntities?.length || 0), 0),
  };
}
const isAir = (n) => /:(air|cave_air|void_air)$/.test(n);
// ZIP central directory: load only requested assets from the user-provided JAR.
class Jar {
  constructor(b) {
    this.b = b;
    this.d = new DataView(b.buffer, b.byteOffset, b.byteLength);
    this.files = new Map();
    let d = this.d,
      o = b.length - 22;
    while (
      o >= Math.max(0, b.length - 65557) &&
      d.getUint32(o, true) !== 0x06054b50
    )
      o--;
    if (o < 0 || d.getUint32(o, true) !== 0x06054b50)
      throw Error("JAR/ZIP inválido");
    let n = d.getUint16(o + 10, true),
      p = d.getUint32(o + 16, true);
    for (let j = 0; j < n; j++) {
      if (d.getUint32(p, true) !== 0x02014b50)
        throw Error("Directorio ZIP inválido");
      let a = d.getUint16(p + 28, true),
        e = d.getUint16(p + 30, true),
        c = d.getUint16(p + 32, true),
        name = new TextDecoder().decode(b.subarray(p + 46, p + 46 + a));
      this.files.set(name, {
        method: d.getUint16(p + 10, true),
        size: d.getUint32(p + 20, true),
        offset: d.getUint32(p + 42, true),
      });
      p += 46 + a + e + c;
    }
  }
  async get(n) {
    let f = this.files.get(n);
    if (!f) return null;
    let p = f.offset,
      d = this.d;
    p += 30 + d.getUint16(p + 26, true) + d.getUint16(p + 28, true);
    let b = this.b.subarray(p, p + f.size);
    if (f.method === 0) return b;
    if (f.method === 8) return inflate(b, "deflate-raw");
    throw Error("Compresión ZIP no compatible");
  }
  async json(n) {
    let b = await this.get(n);
    return b ? JSON.parse(new TextDecoder().decode(b)) : null;
  }
}
