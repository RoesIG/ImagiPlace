let jar = null,
  jarVersion = null,
  models = [],
  missing = new Set(),
  atlas,
  atlasSize = 2048,
  tile = 32,
  atlasNext = 1,
  atlasMap = new Map(),
  modelCache = new Map();
const terrain = new Set(
  "stone water dirt grass_block granite andesite diorite gravel sand coal_ore copper_ore iron_ore lapis_ore clay kelp kelp_plant seagrass tall_seagrass bubble_column short_grass"
    .split(" ")
    .map((n) => "minecraft:" + n),
);
const short = (n) => n.replace(/^minecraft:/, "");
const path = (n, kind, ext) => {
  let [ns, p] = n.includes(":") ? n.split(":") : ["minecraft", n];
  return `assets/${ns}/${kind}/${p}.${ext}`;
};
async function model(n, depth = 0) {
  if (depth > 25) return {};
  if (modelCache.has(n)) return modelCache.get(n);
  let j = await jar.json(path(n, "models", "json"));
  if (!j) return {};
  let p = j.parent ? await model(j.parent, depth + 1) : {};
  let out = { ...p, ...j, textures: { ...p.textures, ...j.textures } };
  modelCache.set(n, out);
  return out;
}
function textureRef(t, dict) {
  for (let j = 0; j < 25; j++) {
    if (t && typeof t === "object") t = t.sprite;
    if (typeof t !== "string") return null;
    if (!t.startsWith("#")) {
      if (Object.hasOwn(dict, t)) {
        t = dict[t];
        continue;
      }
      return t;
    }
    t = dict[t.slice(1)];
  }
  return null;
}
async function tex(n) {
  if (!n) return 0;
  if (atlasMap.has(n)) return atlasMap.get(n);
  let b = await jar.get(path(n, "textures", "png"));
  if (!b) return 0;
  if (atlasNext >= (atlasSize * atlasSize) / (tile * tile))
    throw Error("Demasiadas texturas");
  let im = await createImageBitmap(new Blob([b], { type: "image/png" }));
  if (atlasMap.has(n)) {
    im.close();
    return atlasMap.get(n);
  }
  let id = atlasNext++,
    x = (id % (atlasSize / tile)) * tile,
    y = Math.floor(id / (atlasSize / tile)) * tile;
  const ctx = atlas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  let h = Math.min(im.width, im.height);
  ctx.drawImage(im, 0, 0, im.width, h, x, y, tile, tile);
  im.close();
  atlasMap.set(n, id);
  return id;
}
const directions = {
    down: [0, -1, 0],
    up: [0, 1, 0],
    north: [0, 0, -1],
    south: [0, 0, 1],
    west: [-1, 0, 0],
    east: [1, 0, 0],
  },
  dirs = Object.keys(directions);
const add = (a, b) => a.map((v, i) => v + b[i]),
  sub = (a, b) => a.map((v, i) => v - b[i]),
  mul = (a, s) => a.map((v) => v * s),
  dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0),
  cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ],
  norm = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
function rot(p, axis, angle) {
  let a = (angle * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a),
    [x, y, z] = p;
  return axis === "x"
    ? [x, y * c - z * s, y * s + z * c]
    : axis === "y"
      ? [x * c + z * s, y, -x * s + z * c]
      : [x * c - y * s, x * s + y * c, z];
}
function points(f, a, b) {
  let [x, y, z] = a,
    [X, Y, Z] = b;
  return {
    up: [
      [x, Y, z],
      [X, Y, z],
      [X, Y, Z],
      [x, Y, Z],
    ],
    down: [
      [x, y, Z],
      [X, y, Z],
      [X, y, z],
      [x, y, z],
    ],
    north: [
      [X, Y, z],
      [x, Y, z],
      [x, y, z],
      [X, y, z],
    ],
    south: [
      [x, Y, Z],
      [X, Y, Z],
      [X, y, Z],
      [x, y, Z],
    ],
    west: [
      [x, Y, z],
      [x, Y, Z],
      [x, y, Z],
      [x, y, z],
    ],
    east: [
      [X, Y, Z],
      [X, Y, z],
      [X, y, z],
      [X, y, Z],
    ],
  }[f];
}
function uvDefault(f, a, b) {
  let [x, y, z] = a,
    [X, Y, Z] = b;
  return {
    up: [x, z, X, Z],
    down: [x, 16 - Z, X, 16 - z],
    north: [16 - X, 16 - Y, 16 - x, 16 - y],
    south: [x, 16 - Y, X, 16 - y],
    west: [z, 16 - Y, Z, 16 - y],
    east: [16 - Z, 16 - Y, 16 - z, 16 - y],
  }[f];
}
function match(rule, p) {
  if (!rule) return true;
  if (rule.OR) return rule.OR.some((r) => match(r, p));
  if (rule.AND) return rule.AND.every((r) => match(r, p));
  return Object.entries(rule).every(([k, v]) =>
    String(v)
      .split("|")
      .some((x) => (x.startsWith("!") ? p[k] !== x.slice(1) : p[k] === x)),
  );
}
function variants(b, p) {
  let a = [];
  if (b?.variants) {
    for (let [k, v] of Object.entries(b.variants)) {
      if (
        !k ||
        k.split(",").every((x) => {
          let [k, v] = x.split("=");
          return v.split("|").includes(p[k]);
        })
      ) {
        a.push(Array.isArray(v) ? v[0] : v);
        break;
      }
    }
  }
  for (let m of b?.multipart || [])
    if (match(m.when, p)) a.push(Array.isArray(m.apply) ? m.apply[0] : m.apply);
  return a;
}
const airModel = { faces: [], opaque: false };
function faceTint(name, face) {
  if (face.tintindex === undefined) return [1, 1, 1];
  if (/water|bubble_column/.test(name)) return [0.35, 0.55, 0.85];
  if (/redstone/.test(name)) return [1, 0.2, 0.15];
  if (/leaves|grass|fern|vine/.test(name)) return [0.54, 0.77, 0.36];
  return [1, 1, 1];
}
async function buildState(p) {
  let name = p.Name,
    props = p.Properties || {};
  if (isAir(name)) return airModel;
  if (/:(water|lava|bubble_column)$/.test(name)) return fluidState09(p);
  if (name.endsWith("_banner")) return bannerState(p);
  if (/chest$|shulker_box$/.test(name)) return specialState(p);
  let b = await jar.json(path(name, "blockstates", "json")),
    choices = variants(b, props),
    faces = [],
    opaque = false,
    fallback = false;
  for (let ch of choices) {
    let m = await model(ch.model);
    if (!m.elements?.length) continue;
    for (let el of m.elements) {
      let a = el.from,
        b = el.to;
      for (let [f, fd] of Object.entries(el.faces || {})) {
        if (!directions[f]) continue;
        let t = await tex(textureRef(fd.texture, m.textures || {})),
          ps = points(f, a, b),
          u = fd.uv || uvDefault(f, a, b),
          uv = [
            [u[0], u[1]],
            [u[2], u[1]],
            [u[2], u[3]],
            [u[0], u[3]],
          ];
        let turns = ((fd.rotation || 0) / 90) % 4;
        for (let i = 0; i < turns; i++) uv.unshift(uv.pop());
        const transform = (v) => {
          if (el.rotation) {
            let r = el.rotation,
              origin = r.origin || [8, 8, 8];
            let q = rot(sub(v, origin), r.axis, r.angle);
            if (r.rescale) {
              let s = 1 / Math.cos((r.angle * Math.PI) / 180);
              q = q.map((x, i) => ("xyz"[i] === r.axis ? x : x * s));
            }
            v = add(q, origin);
          }
          v = sub(v, [8, 8, 8]);
          v = rot(v, "x", -(ch.x || 0));
          v = rot(v, "y", -(ch.y || 0));
          return mul(add(v, [8, 8, 8]), 1 / 16);
        };
        ps = ps.map(transform);
        if (ch.uvlock) {
          let normal = rot(
              rot(directions[f], "x", -(ch.x || 0)),
              "y",
              -(ch.y || 0),
            ).map(Math.round),
            face = dirs.find((d) =>
              directions[d].every((v, i) => v === normal[i]),
            );
          if (face) {
            let lo = [0, 1, 2].map((i) => Math.min(...ps.map((v) => v[i]))),
              hi = [0, 1, 2].map((i) => Math.max(...ps.map((v) => v[i]))),
              canonical = points(face, lo, hi);
            let locked = ps.map(
              (v) =>
                uv[
                  canonical.findIndex((q) =>
                    q.every((x, i) => Math.abs(x - v[i]) < 1e-6),
                  )
                ],
            );
            if (locked.every(Boolean)) uv = locked;
          }
        }
        let nn = norm(cross(sub(ps[1], ps[0]), sub(ps[2], ps[0])));
        let dir = fd.cullface
          ? rot(
              rot(directions[fd.cullface], "x", -(ch.x || 0)),
              "y",
              -(ch.y || 0),
            ).map(Math.round)
          : null;
        let light =
          0.63 + 0.37 * Math.max(0, dot(mul(nn, -1), norm([-0.4, 1, -0.7])));
        if (el.shade === false) light = 1;
        faces.push({
          ps,
          uv,
          t,
          dir,
          c: faceTint(name, fd).map((v) => v * light),
        });
      }
    }
    if (
      choices.length === 1 &&
      m.elements.length === 1 &&
      m.elements[0].from.every((v) => v === 0) &&
      m.elements[0].to.every((v) => v === 16) &&
      Object.keys(m.elements[0].faces || {}).length === 6 &&
      !/glass|leaves|ice|water|slime|honey/.test(name)
    )
      opaque = true;
  }
  if (!faces.length) {
    const specialGeometry = await specialModel100(p);
    if (specialGeometry) return specialGeometry;
    fallback = true;
    missing.add(name);
    let special = /water|bubble_column/.test(name),
      t = await tex(
        special
          ? "minecraft:block/water_still"
          : `minecraft:block/${short(name)}`,
      ),
      a = [0, 0, 0],
      b = special ? [16, 14, 16] : [16, 16, 16];
    if (/chest|shulker_box/.test(name)) {
      a = [1, 0, 1];
      b = [15, 14, 15];
    }
    for (let f of dirs)
      faces.push({
        ps: points(f, a, b).map((p) => mul(p, 1 / 16)),
        uv: [
          [0, 0],
          [16, 0],
          [16, 16],
          [0, 16],
        ],
        t,
        dir: directions[f],
        c: special ? [0.36, 0.56, 0.87] : [0.7, 0.65, 0.53],
      });
  }
  return {
    faces,
    opaque,
    fallback,
    translucent:
      /glass|water|ice|slime_block|honey_block|bubble_column/.test(name) &&
      !/pane.*iron/.test(name),
  };
}
const stateKey = (p) =>
  p.Name +
  "|" +
  Object.entries(p.Properties || {})
    .sort()
    .map((a) => a.join("="))
    .join(",");
const catalog = new Map(),
  implicit098 = new Map();
let lang = {};
const label = (n) =>
  lang["block.minecraft." + short(n)] ||
  lang["item.minecraft." + short(n)] ||
  short(n).replaceAll("_", " ");
function resetAtlas() {
  fluidAtlas09.clear();
  atlasMap.clear();
  modelCache.clear();
  missing.clear();
  atlasNext = 1;
  atlas = document.createElement("canvas");
  atlas.width = atlas.height = atlasSize;
  const c = atlas.getContext("2d");
  c.fillStyle = "#586170";
  c.fillRect(0, 0, tile, tile);
  c.fillStyle = "#778192";
  c.fillRect(0, 0, 16, 16);
  c.fillRect(16, 16, 16, 16);
}
async function cropTex(name, rect) {
  const k = name + ":" + rect.join(",");
  if (atlasMap.has(k)) return atlasMap.get(k);
  let b = await jar.get(path(name, "textures", "png"));
  if (!b) return 0;
  let im = await createImageBitmap(new Blob([b]));
  if (atlasMap.has(k)) {
    im.close();
    return atlasMap.get(k);
  }
  let id = atlasNext++,
    ctx = atlas.getContext("2d");
  if (id >= (atlasSize * atlasSize) / (tile * tile)) throw Error("Atlas lleno");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    im,
    ...rect,
    (id % (atlasSize / tile)) * tile,
    Math.floor(id / (atlasSize / tile)) * tile,
    tile,
    tile,
  );
  im.close();
  atlasMap.set(k, id);
  return id;
}
async function specialState(p) {
  let n = short(p.Name),
    prop = p.Properties || {},
    faces = [],
    sh = n.endsWith("shulker_box"),
    col = n.replace("_shulker_box", ""),
    texName = sh
      ? "minecraft:entity/shulker/shulker" +
        (col === "shulker_box" ? "" : "_" + col)
      : "minecraft:entity/chest/" +
        (n === "ender_chest"
          ? "ender"
          : n === "trapped_chest"
            ? "trapped"
            : "normal");
  let rotY = { north: 180, south: 0, east: 90, west: 270 }[prop.facing] || 0;
  if (!sh)
    rotY = { north: 0, south: 180, east: -90, west: 90 }[prop.facing] || 0;
  async function part(a, b, uvs) {
    for (let f of dirs) {
      let t = await cropTex(texName, uvs[f] || uvs.south);
      let ps = points(f, a, b).map((v) => {
        let q = sub(v, [8, 8, 8]);
        if (sh) {
          if (prop.facing === "down") q = rot(q, "x", 180);
          else if (prop.facing && prop.facing !== "up") {
            q = rot(q, "x", 90);
            q = rot(q, "y", rotY);
          }
        } else q = rot(q, "y", rotY);
        return mul(add(q, [8, 8, 8]), 1 / 16);
      });
      faces.push({
        ps,
        t,
        uv: [
          [0, 0],
          [16, 0],
          [16, 16],
          [0, 16],
        ],
        dir: null,
        c: [
          f === "up" ? 1 : 0.82,
          f === "up" ? 1 : 0.82,
          f === "up" ? 1 : 0.82,
        ],
      });
    }
  }
  if (sh) {
    await part([0, 0, 0], [16, 8, 16], {
      up: [16, 16, 16, 16],
      down: [32, 16, 16, 16],
      north: [0, 28, 16, 8],
      south: [32, 28, 16, 8],
      east: [48, 28, 16, 8],
      west: [16, 28, 16, 8],
    });
    await part([0, 8, 0], [16, 16, 16], {
      up: [16, 0, 16, 16],
      down: [32, 0, 16, 16],
      north: [0, 16, 16, 8],
      south: [32, 16, 16, 8],
      east: [48, 16, 16, 8],
      west: [16, 16, 16, 8],
    });
  } else {
    let type = prop.type || "single",
      left = type === "left",
      right = type === "right",
      lo = right ? 0 : 1,
      hi = left ? 16 : 15,
      base = texName;
    if (
      type !== "single" &&
      (await jar.get(path(base + "_" + type, "textures", "png")))
    )
      texName = base + "_" + type;
    let width = hi - lo;
    await part([lo, 0, 1], [hi, 10, 15], {
      up: [14, 19, width, 14],
      down: [28, 19, width, 14],
      north: [14, 33, width, 10],
      south: [42, 33, width, 10],
      east: [28, 33, 14, 10],
      west: [0, 33, 14, 10],
    });
    await part([lo, 10, 1], [hi, 14, 15], {
      up: [14, 0, width, 14],
      down: [28, 0, width, 14],
      north: [14, 14, width, 5],
      south: [42, 14, width, 5],
      east: [28, 14, 14, 5],
      west: [0, 14, 14, 5],
    });
    if (type === "single")
      await part([7, 7, 0], [9, 11, 2], { south: [0, 0, 2, 4] });
    else
      await part([left ? 15 : 0, 7, 0], [left ? 16 : 1, 11, 2], {
        south: [0, 0, 2, 4],
      });
  }
  return { faces, opaque: false, translucent: false };
}
function collectProps(b) {
  let r = {};
  function walk(o) {
    if (!o) return;
    for (let [k, v] of Object.entries(o)) {
      if (k === "OR" || k === "AND") {
        v.forEach(walk);
        continue;
      }
      if (typeof v === "string")
        for (let s of v.split("|"))
          if (!s.startsWith("!")) (r[k] ??= new Set()).add(s);
    }
  }
  for (let k of Object.keys(b.variants || {})) {
    if (k) walk(Object.fromEntries(k.split(",").map((x) => x.split("="))));
  }
  for (let m of b.multipart || []) walk(m.when);
  return Object.fromEntries(Object.entries(r).map(([k, v]) => [k, [...v]]));
}
function defaultState(name, legacy = false) {
  let props = (legacy && implicit098.get(name)) || catalog.get(name) || {},
    p = {};
  for (let [k, vs] of Object.entries(props)) {
    let pref = {
      facing: name.endsWith("shulker_box") ? "up" : "north",
      axis: "y",
      half: "bottom",
      face: "floor",
      shape: "straight",
      type: name.endsWith("chest") ? "single" : "bottom",
      waterlogged: "false",
      open: "false",
      powered: "false",
      lit: "false",
      level: name === "minecraft:light" ? "15" : "0",
      distance: "7",
      persistent: "false",
      occupied: "false",
      rotation: "0",
      part: "foot",
      hinge: "left",
      north: name.endsWith("_wall") ? "none" : "false",
      south: name.endsWith("_wall") ? "none" : "false",
      east: name.endsWith("_wall") ? "none" : "false",
      west: name.endsWith("_wall") ? "none" : "false",
      up: "true",
      down: "false",
    }[k];
    p[k] = vs.includes(pref) ? pref : vs[0];
  }
  return { Name: name, ...(Object.keys(p).length ? { Properties: p } : {}) };
}
async function bootAssets() {
  if (!window.IMAGIPLACE_ASSET_PACK)
    throw Error("No se encontró el paquete de recursos");
  jar = new Jar(
    Uint8Array.from(atob(window.IMAGIPLACE_ASSET_PACK), (c) => c.charCodeAt(0)),
  );
  delete window.IMAGIPLACE_ASSET_PACK;
  jarVersion = await jar.json("version.json");
  lang =
    (await jar.json("assets/minecraft/lang/es_es.json")) ||
    (await jar.json("assets/minecraft/lang/en_us.json")) ||
    {};
  for (let n of jar.files.keys()) {
    if (!/^assets\/minecraft\/blockstates\/[^/]+\.json$/.test(n)) continue;
    let name = "minecraft:" + n.split("/").pop().slice(0, -5);
    let p = collectProps(await jar.json(n));
    if (name.endsWith("_wall"))
      for (let d of ["north", "south", "east", "west"])
        p[d] = ["none", "low", "tall"];
    if (
      name.endsWith("_fence") ||
      name.endsWith("glass_pane") ||
      name.endsWith("iron_bars")
    )
      for (let d of ["north", "south", "east", "west"])
        p[d] = ["false", "true"];
    if (name.endsWith("_wall_banner"))
      p.facing = ["north", "east", "south", "west"];
    else if (name.endsWith("_banner"))
      p.rotation = Array.from({ length: 16 }, (_, i) => String(i));
    if (/chest$/.test(name))
      Object.assign(p, {
        facing: ["north", "east", "south", "west"],
        ...(name.endsWith("ender_chest")
          ? {}
          : { type: ["single", "left", "right"] }),
        waterlogged: ["false", "true"],
      });
    if (name.endsWith("shulker_box"))
      p.facing = ["up", "down", "north", "south", "east", "west"];
    if (/:(water|lava)$/.test(name))
      p.level = Array.from({ length: 16 }, (_, i) => "" + i);
    // v1 omitted properties that were absent from blockstate models. Keep those exact omissions when recompiling a v1 file.
    const legacy = { ...p };
    const flag = ["false", "true"];
    if (name.endsWith("_leaves"))
      Object.assign(p, {
        distance: ["1", "2", "3", "4", "5", "6", "7"],
        persistent: flag,
        waterlogged: flag,
      });
    if (
      /(_slab|_stairs|_wall|_fence|_trapdoor|_sign|glass_pane|iron_bars|_lantern|:lantern|:ladder|:chain|:iron_chain|:scaffolding|:sea_pickle|:campfire|:soul_campfire|:pointed_dripstone|:amethyst_cluster|_amethyst_bud|:candle|_candle|:rail|_rail)$/.test(
        name,
      )
    )
      p.waterlogged = flag;
    if (/(_door|_trapdoor|_fence_gate|_button|:lever)$/.test(name))
      p.powered = flag;
    if (name.endsWith("_bed"))
      Object.assign(p, {
        part: ["foot", "head"],
        facing: ["north", "east", "south", "west"],
        occupied: flag,
      });
    if (name === "minecraft:redstone_wire")
      p.power = Array.from({ length: 16 }, (_, i) => String(i));
    if (/_sign$/.test(name))
      Object.assign(
        p,
        name.includes("wall_")
          ? { facing: ["north", "east", "south", "west"] }
          : { rotation: Array.from({ length: 16 }, (_, i) => String(i)) },
      );
    if (/_(wall_)?(head|skull)$/.test(name) && !name.endsWith("piston_head"))
      Object.assign(
        p,
        name.includes("_wall_")
          ? { facing: ["north", "east", "south", "west"] }
          : { rotation: Array.from({ length: 16 }, (_, i) => String(i)) },
      );
    if (name.endsWith("copper_golem_statue") || name.endsWith(":decorated_pot"))
      p.facing = ["north", "east", "south", "west"];
    if (name === "minecraft:light") {
      p.level = Array.from({ length: 16 }, (_, i) => String(15 - i));
      p.waterlogged = flag;
    }
    if (Object.keys(legacy).length !== Object.keys(p).length)
      implicit098.set(name, legacy);
    catalog.set(name, p);
  }
  for (let n of ["minecraft:lava", "minecraft:water"])
    if (!catalog.has(n))
      catalog.set(n, {
        level: Array.from({ length: 16 }, (_, i) => String(i)),
      });
  resetAtlas();
  return catalog.size;
}

// Special static banner geometry: base dye and orientation; pattern NBT not yet displayed.
async function bannerState(p) {
  let name = short(p.Name),
    wall = name.endsWith("_wall_banner"),
    col = name.replace(/_(wall_)?banner$/, ""),
    prop = p.Properties || {},
    faces = [],
    cloth = await bannerTexture(col),
    wood = await bannerTexture("pole"),
    ang = wall
      ? { north: 0, east: -90, south: 180, west: 90 }[prop.facing] || 0
      : -(Number(prop.rotation) || 0) * 22.5;
  function part(a, b, t) {
    for (let f of dirs) {
      let ps = points(f, a, b).map((v) =>
        mul(add(rot(sub(v, [8, 0, 8]), "y", ang), [8, 0, 8]), 1 / 16),
      );
      faces.push({
        ps,
        t,
        uv: [
          [0, 0],
          [16, 0],
          [16, 16],
          [0, 16],
        ],
        dir: null,
        c: f === "up" ? [1, 1, 1] : [0.86, 0.86, 0.86],
      });
    }
  }
  if (wall) {
    part([1, -13, 14], [15, 14, 14.7], cloth);
    part([0, 14, 13], [16, 15.5, 15], wood);
  } else {
    part([7.3, 0, 7.3], [8.7, 28, 8.7], wood);
    part([1, 0, 6.6], [15, 27, 7.3], cloth);
    part([0, 27, 6], [16, 28.5, 8], wood);
  }
  return { faces, opaque: false, translucent: false };
}

// Crop the actual banner cloth and apply the vanilla dye tint; no wool texture.
const bannerDyes = {
  white: 0xf9fffe,
  orange: 0xf9801d,
  magenta: 0xc74ebd,
  light_blue: 0x3ab3da,
  yellow: 0xfed83d,
  lime: 0x80c71f,
  pink: 0xf38baa,
  gray: 0x474f52,
  light_gray: 0x9d9d97,
  cyan: 0x169c9c,
  purple: 0x8932b8,
  blue: 0x3c44aa,
  brown: 0x835432,
  green: 0x5e7c16,
  red: 0xb02e26,
  black: 0x1d1d21,
};
async function bannerTexture(col) {
  let key = "banner:" + col;
  if (atlasMap.has(key)) return atlasMap.get(key);
  let bytes = await jar.get(
    "assets/minecraft/textures/entity/banner/banner_base.png",
  );
  if (!bytes)
    return tex(
      "minecraft:block/" + (col === "pole" ? "oak_planks" : col + "_wool"),
    );
  let im = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
  if (atlasMap.has(key)) {
    im.close();
    return atlasMap.get(key);
  }
  if (atlasNext >= (atlasSize * atlasSize) / (tile * tile))
    throw Error("Demasiadas texturas");
  let id = atlasNext++,
    x = (id % (atlasSize / tile)) * tile,
    y = Math.floor(id / (atlasSize / tile)) * tile,
    c = atlas.getContext("2d");
  c.imageSmoothingEnabled = false;
  if (col === "pole") c.drawImage(im, 44, 3, 2, 39, x, y, tile, tile);
  else {
    c.drawImage(im, 1, 1, 20, 40, x, y, tile, tile);
    let data = c.getImageData(x, y, tile, tile),
      d = bannerDyes[col] ?? bannerDyes.white;
    for (let i = 0; i < data.data.length; i += 4) {
      data.data[i] *= ((d >> 16) & 255) / 255;
      data.data[i + 1] *= ((d >> 8) & 255) / 255;
      data.data[i + 2] *= (d & 255) / 255;
    }
    c.putImageData(data, x, y);
  }
  im.close();
  atlasMap.set(key, id);
  return id;
}

async function fluidState09(p) {
  let lava = p.Name === "minecraft:lava",
    n = Number(p.Properties?.level || 0),
    height = n >= 8 ? 16 : n === 0 ? 14.2 : Math.max(2, 14.2 - n * 1.65),
    t = await animatedTex09(
      "minecraft:block/" + (lava ? "lava_still" : "water_still"),
    ),
    side = await animatedTex09(
      "minecraft:block/" + (lava ? "lava_flow" : "water_flow"),
    );
  return {
    opaque: false,
    translucent: !lava,
    fluid: lava ? "lava" : "water",
    fluidHeight: height / 16,
    faces: dirs.map((f) => ({
      ps: points(f, [0, 0, 0], [16, height, 16]).map((v) => mul(v, 1 / 16)),
      uv: [
        [0, 0],
        [16, 0],
        [16, 16],
        [0, 16],
      ],
      t: f === "up" || f === "down" ? t : side || t,
      dir: directions[f],
      c: lava ? [1, 1, 1] : [0.36, 0.56, 0.87],
    })),
  };
}

// Reserve contiguous atlas slots for liquid animation. The shader chooses a frame; geometry is never rebuilt for animation.
const fluidAtlas09 = new Map();
async function animatedTex09(n) {
  if (fluidAtlas09.has(n)) return fluidAtlas09.get(n).start;
  let bytes = await jar.get(path(n, "textures", "png"));
  if (!bytes) return 0;
  let im = await createImageBitmap(new Blob([bytes], { type: "image/png" })),
    count = Math.max(1, Math.min(64, Math.floor(im.height / im.width))),
    meta = await jar.json(path(n, "textures", "png") + ".mcmeta"),
    seq = meta?.animation?.frames || Array.from({ length: count }, (_, i) => i),
    frames = seq
      .slice(0, 64)
      .map((v) => (typeof v === "object" ? v.index : v))
      .filter((v) => Number.isInteger(v) && v >= 0 && v < count);
  if (!frames.length) frames = [0];
  if (atlasNext + frames.length >= (atlasSize * atlasSize) / (tile * tile)) {
    im.close();
    return tex(n);
  }
  let start = atlasNext,
    c = atlas.getContext("2d");
  c.imageSmoothingEnabled = false;
  for (let f of frames) {
    let id = atlasNext++;
    c.drawImage(
      im,
      0,
      f * im.width,
      im.width,
      im.width,
      (id % (atlasSize / tile)) * tile,
      Math.floor(id / (atlasSize / tile)) * tile,
      tile,
      tile,
    );
  }
  im.close();
  fluidAtlas09.set(n, {
    start,
    count: frames.length,
    time: Math.max(1, meta?.animation?.frametime || 1),
  });
  atlasMap.set(n, start);
  return start;
}

// Block entities with no element array in the client models. The approximation is
// explicit: only the state is used, never a remote skin or user-supplied NBT.
async function specialModel100(p) {
  const n = short(p.Name),
    pr = p.Properties || {},
    faces = [],
    wall = n.includes("_wall_");
  let ang =
    { south: 0, west: -90, east: 90, north: 180 }[pr.facing] ??
    -22.5 * (Number(pr.rotation) || 0);
  const region = (name, ...rect) => cropTex("minecraft:entity/" + name, rect);
  const block = (name) => tex("minecraft:block/" + name);
  function part(a, b, map, which = dirs) {
    for (const f of which) {
      const ps = points(f, a, b).map((v) =>
        mul(add(rot(sub(v, [8, 0, 8]), "y", ang), [8, 0, 8]), 1 / 16),
      );
      const shade =
        f === "up"
          ? 1
          : f === "down"
            ? 0.6
            : f === "south" || f === "north"
              ? 0.91
              : 0.78;
      faces.push({
        ps,
        t: typeof map === "number" ? map : (map[f] ?? map.base),
        uv: [
          [0, 0],
          [16, 0],
          [16, 16],
          [0, 16],
        ],
        dir: null,
        c: [shade, shade, shade],
      });
    }
  }
  if (/_(head|skull)$/.test(n) && !n.includes("piston")) {
    let type = n.replace(/_(wall_)?(head|skull)$/, "");
    const skin = {
      player: "player/wide/steve",
      piglin: "piglin/piglin",
      creeper: "creeper/creeper",
      skeleton: "skeleton/skeleton",
      wither_skeleton: "skeleton/wither_skeleton",
      zombie: "zombie/zombie",
      dragon: "enderdragon/dragon",
    }[type];
    if (!skin) return;
    let x = 0,
      y = 0,
      w = 8,
      h = 8,
      d = 8;
    if (type === "dragon") {
      x = 112;
      y = 30;
      w = h = d = 16;
    }
    if (type === "piglin") w = 10;
    const side = (i, j, u, v) => region(skin, x + i, y + j, u, v);
    const map = {
      south: await side(d, d, w, h),
      east: await side(d + w, d, d, h),
      north: await side(2 * d + w, d, w, h),
      west: await side(0, d, d, h),
      up: await side(d, 0, w, d),
      down: await side(d + w, 0, w, d),
    };
    const z = wall ? 0 : 4,
      floor = wall ? 4 : 0;
    part([4, floor, z], [12, floor + 8, z + 8], map);
    if (type === "piglin") {
      part(
        [6, floor + 1, z + 8],
        [10, floor + 4, z + 9.2],
        await region(skin, 32, 2, 4, 3),
      );
      for (let off of [2, 12])
        part([off, floor + 3, z + 3], [off + 2, floor + 7, z + 4], map.east);
    } else if (type === "dragon") {
      const dark = await block("black_concrete");
      part([5, floor + 1, z + 8], [11, floor + 3, z + 12], dark);
      for (let off of [5, 10])
        part([off, floor + 8, z + 1], [off + 1, floor + 10, z + 2], dark);
    }
  } else if (n.endsWith("copper_golem_statue")) {
    const stage = n.match(/oxidized|exposed|weathered/)?.[0];
    const copper = await block(stage ? stage + "_copper" : "copper_block"),
      face = await region(
        "copper_golem/copper_golem" + (stage ? "_" + stage : ""),
        10,
        10,
        8,
        6,
      );
    for (let x of [5, 8.5]) part([x, 0, 6], [x + 2.5, 3, 10], copper);
    for (let x of [3, 11]) part([x, 3, 6], [x + 2, 8, 10], copper);
    part([5, 3, 5], [11, 8, 11], copper);
    part([4, 8, 5], [12, 13, 11], { base: copper, south: face });
    const eye = await region("copper_golem/copper_golem_eyes", 11, 12, 2, 2);
    for (let x of [5, 9])
      part([x, 9.85, 11.01], [x + 2, 11.3, 11.01], eye, ["south"]);
    part([7, 8, 11], [9, 11, 12.5], copper);
    part([7.5, 13, 7.5], [8.5, 15, 8.5], copper);
    part([7, 15, 7], [9, 16, 9], copper);
  } else if (n === "decorated_pot") {
    const clay = await block("terracotta"),
      rim = await block("brown_terracotta");
    part([1, 0, 1], [15, 13, 15], {
      base: await region("decorated_pot/decorated_pot_side", 1, 1, 14, 14),
      up: clay,
      down: clay,
    });
    part([5, 13, 5], [11, 15, 11], clay);
    part([4, 15, 4], [12, 16, 12], rim);
    part([5, 16.02, 5], [11, 16.02, 11], await block("black_terracotta"), [
      "up",
    ]);
  } else if (n === "conduit")
    part([5, 5, 5], [11, 11, 11], await region("conduit/base", 6, 6, 6, 6));
  else if (n === "end_gateway" || n === "end_portal")
    part(
      [0, 0, 0],
      [16, n === "end_gateway" ? 16 : 1, 16],
      await tex("minecraft:environment/end_sky"),
    );
  else if (n === "moving_piston") {
    part([6, 0, 6], [10, 10, 10], await block("piston_side"));
    part([0, 10, 0], [16, 14, 16], {
      base: await block("piston_side"),
      up: await block("piston_top"),
    });
  } else if (["light", "structure_void", "barrier"].includes(n)) {
    const t = await tex("minecraft:item/" + (n === "light" ? "light_15" : n));
    part([0, 0, 8], [16, 16, 8], t, ["south", "north"]);
    part([8, 0, 0], [8, 16, 16], t, ["east", "west"]);
  } else return;
  return { faces, opaque: false, translucent: false, fallback: true };
}
