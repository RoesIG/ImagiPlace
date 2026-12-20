// One canonical block grid, shared by import, editing, instructions and export.
let world = null,
  project = null,
  projects = [],
  pieces = [],
  history = [],
  redo = [],
  hidden = new Set(),
  mode = "edit",
  layer = 0,
  activeBlock = null,
  tool = "place",
  first = null,
  selection = null;
const MAX_CELLS = 32000000,
  AIR = { Name: "minecraft:air" },
  fmt = (n) => Number(n).toLocaleString("es-CL"),
  uid = () =>
    crypto.randomUUID?.() ||
    Date.now().toString(36) + Math.random().toString(36).slice(2);
function makeWorld(size) {
  let n = size.reduce((a, b) => a * b, 1);
  if (
    size.length !== 3 ||
    size.some((v) => !Number.isInteger(v) || v < 1) ||
    n > MAX_CELLS
  )
    throw Error("Dimensiones inválidas o superiores a 32 millones de celdas");
  return {
    size,
    grid: new Uint16Array(n),
    palette: [AIR],
    min: [0, 0, 0],
    version: jarVersion.world_version,
    counts: new Map(),
    total: 0,
    entities: 0,
    tiles: 0,
  };
}
function index(x, y, z) {
  let [w, h, d] = world.size;
  return x >= 0 && y >= 0 && z >= 0 && x < w && y < h && z < d
    ? x + w * (z + d * y)
    : -1;
}
function coords(i) {
  let [w, h, d] = world.size;
  return [i % w, Math.floor(i / (w * d)), Math.floor(i / w) % d];
}
function recount() {
  if (typeof staleWater11 === "function") staleWater11();
  if (typeof layerCounts100 !== "undefined") layerCounts100.delete(world.grid);
  world.counts = new Map();
  world.total = 0;
  let tally = Kernel.tally(world.grid, world.palette.length);
  for (let i = 0; i < tally.length; i++) {
    let n = world.palette[i]?.Name;
    if (!n || isAir(n) || !tally[i]) continue;
    world.total += tally[i];
    world.counts.set(n, (world.counts.get(n) || 0) + tally[i]);
  }
}
async function stateId(p) {
  let k = stateKey(p),
    i = world.palette.findIndex((v) => stateKey(v) === k);
  if (i !== -1) return i;
  if (world.palette.length >= 65535) throw Error("Demasiados estados");
  world.palette.push(p);
  models.push(await buildState(p));
  uploadAtlas();
  return world.palette.length - 1;
}
function boxIndices(a, b) {
  let lo = a.map((v, i) => Math.min(v, b[i])),
    hi = a.map((v, i) => Math.max(v, b[i])),
    r = [];
  for (let y = lo[1]; y <= hi[1]; y++)
    for (let z = lo[2]; z <= hi[2]; z++)
      for (let x = lo[0]; x <= hi[0]; x++) {
        let i = index(x, y, z);
        if (i >= 0) r.push(i);
      }
  return r;
}
async function applyChanges(changes, restrictToEdits = false) {
  changes = [...new Map(changes).entries()].filter(
    ([i]) => i >= 0 && i < world.grid.length,
  );
  Kernel.check(changes, world);
  let edits = [];
  if (
    project.original &&
    project.active === 0 &&
    changes.some(
      ([i, id]) => i >= 0 && i < world.grid.length && world.grid[i] !== id,
    )
  ) {
    project.variants.push({
      name: "Edición " + project.variants.length,
      data: snapshot(),
      progress: [...project.progress],
    });
    project.active = project.variants.length - 1;
  }
  for (let [i, id] of changes) {
    if (i < 0 || i >= world.grid.length || world.grid[i] === id) continue;
    edits.push([i, world.grid[i], id]);
    world.grid[i] = id;
  }
  if (!edits.length) return;
  const initial = world.palette.length;
  let additional;
  try {
    additional = normalizeConnections(world, affectedNeighbors(edits));
    // A move/copy may only rewrite the previewed source and destination cells.
    if (restrictToEdits) {
      const allowed = new Set(edits.map(([i]) => i));
      additional = additional.filter(([i, previous]) => {
        if (allowed.has(i)) return true;
        world.grid[i] = previous;
        return false;
      });
    }
  } catch (e) {
    for (const [i, id] of edits) world.grid[i] = id;
    world.palette.length = initial;
    throw e;
  }
  let merged = new Map(edits.map((e) => [e[0], e]));
  for (let e of additional) {
    if (merged.has(e[0])) merged.get(e[0])[2] = e[2];
    else merged.set(e[0], e);
  }
  edits = [...merged.values()].filter((e) => e[1] !== e[2]);
  let addedModels = models.length < world.palette.length;
  try {
    while (models.length < world.palette.length)
      models.push(await buildState(world.palette[models.length]));
  } catch (e) {
    for (const [i, id] of edits) world.grid[i] = id;
    world.palette.length = initial;
    models.length = initial;
    throw e;
  }
  if (addedModels) uploadAtlas();
  if (!edits.length) return;
  if (typeof recordStroke08 !== "undefined" && recordStroke08(edits)) {
  } else {
    history.push(edits);
    trimHistory05();
  }
  redo = [];
  changed(edits);
}
function undoEdit(reverse = false) {
  let src = reverse ? redo : history,
    dst = reverse ? history : redo,
    a = src.pop();
  if (!a) return;
  for (let [i, old, n] of a) world.grid[i] = reverse ? n : old;
  dst.push(a);
  if (a.farm11) undoFarm11(a.farm11, reverse);
  if (a.length) changed(a, !reverse);
}
function changed(edits, backwards = false) {
  if (typeof staleWater11 === "function") staleWater11();
  let cached = layerCounts100.get(world.grid);
  if (cached) {
    let plane = world.size[0] * world.size[2];
    for (let [i] of edits) cached.delete(Math.floor(i / plane));
  }
  previewKey = "";
  requestPreview();
  for (let [, a, b] of edits) {
    let old = world.palette[backwards ? b : a]?.Name,
      n = world.palette[backwards ? a : b]?.Name;
    if (old === n) continue;
    if (old && !isAir(old)) {
      let v = (world.counts.get(old) || 0) - 1;
      if (v > 0) world.counts.set(old, v);
      else world.counts.delete(old);
      world.total--;
    }
    if (n && !isAir(n)) {
      world.counts.set(n, (world.counts.get(n) || 0) + 1);
      world.total++;
    }
  }
  if (project.progress?.length) {
    let ys = new Set();
    for (let [i] of edits) ys.add(coords(i)[1]);
    project.progress = project.progress.filter((y) => !ys.has(y));
  }
  refreshEdit07(edits);
  dirtyMesh07(edits);
  scheduleSave();
}

let db;
async function initDB() {
  db = await new Promise((res, rej) => {
    let r = indexedDB.open("ImagiPlace", 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore("data");
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  projects = (await dbGet("projects")) || [];
  pieces = (await dbGet("pieces")) || [];
}
function dbGet(key) {
  return new Promise((res, rej) => {
    let r = db.transaction("data").objectStore("data").get(key);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
function dbSet(key, value) {
  return new Promise((res, rej) => {
    let t = db.transaction("data", "readwrite");
    t.objectStore("data").put(value, key);
    t.oncomplete = res;
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  });
}
function snapshot() {
  return {
    ...(project?.variants[project.active]?.data || {}),
    counts: undefined,
    total: world.total,
    size: world.size.slice(),
    grid: world.grid.slice(),
    palette: structuredClone(world.palette),
    min: world.min.slice(),
    version: world.version,
    farm: structuredClone(world.farm),
    entities: world.entities,
    tiles: world.tiles,
    protected: structuredClone(world.protected || []),
  };
}
let savePending100 = false,
  saveFailed100 = false,
  latestWrite100 = 0,
  writing100 = 0;
window.addEventListener("beforeunload", (e) => {
  if (
    savePending100 ||
    saveFailed100 ||
    writing100 ||
    (typeof recordingBuilding09 !== "undefined" && recordingBuilding09)
  ) {
    e.preventDefault();
    e.returnValue = "";
  }
});
let saveTimer,
  saveQueue = Promise.resolve();
function scheduleSave() {
  savePending100 = true;
  clearTimeout(saveTimer);
  $("saveStatus").textContent = "Cambios pendientes";
  saveTimer = setTimeout(
    () => {
      captureThumb = true;
      redraw = true;
      saveCurrent().catch((e) => notice(e.message, true));
    },
    world.grid.length > 2000000 ? 2500 : 700,
  );
}
async function saveCurrent() {
  clearTimeout(saveTimer);
  if (!project || !world) return;
  savePending100 = false;
  project.modified = Date.now();
  project.variants[project.active].data = snapshot();
  if (!(
    typeof guideBuilding09 !== "undefined" &&
    guideBuilding09 &&
    mode === "guide"
  ))
    project.variants[project.active].progress = [...(project.progress || [])];
  project.camera = { yaw, pitch, dist, target: [...target] };
  const sequence = ++latestWrite100;
  const owner = project;
  let saved = { ...project, variants: project.variants.map((v) => ({ ...v })) },
    meta = {
      id: saved.id,
      name: saved.name,
      modified: saved.modified,
      size: world.size.slice(),
      variants: saved.variants.length,
      thumb: saved.thumb,
      pieceWorkshop: saved.pieceWorkshop,
    };
  let write = async () => {
    const next = projects.slice(),
      i = next.findIndex((p) => p.id === saved.id);
    if (i < 0) next.push(meta);
    else next[i] = meta;
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction("data", "readwrite"),
          store = tx.objectStore("data");
        tx.oncomplete = resolve;
        tx.onabort = () => reject(tx.error || Error("Guardado cancelado"));
        tx.onerror = () => reject(tx.error || Error("Error de almacenamiento"));
        try {
          store.put(saved, "project:" + saved.id);
          store.put(next, "projects");
          if (linkedWrite12.has(owner))
            store.put(linkedWrite12.get(owner), "pieces");
        } catch (err) {
          tx.abort();
          reject(err);
        }
      });
      projects = next;
      if (linkedWrite12.has(owner)) {
        pieces = linkedWrite12.get(owner);
        linkedWrite12.delete(owner);
      }
      if (sequence === latestWrite100 && project === owner && !savePending100)
        $("saveStatus").textContent = "Guardado local";
      if (sequence === latestWrite100) saveFailed100 = false;
    } catch (e) {
      saveFailed100 = true;
      $("saveStatus").textContent = "Sin guardar · exporta una copia";
      throw e;
    }
  };
  saveQueue = saveQueue.catch(() => {}).then(write);
  writing100++;
  try {
    await saveQueue;
  } finally {
    writing100--;
  }
}
async function openProject(p, initialMode = "edit") {
  const data = p?.variants?.[p.active]?.data;
  if (
    !data ||
    !Array.isArray(data.size) ||
    data.size.length !== 3 ||
    data.size.some((v) => !Number.isSafeInteger(v) || v < 1) ||
    data.size.reduce((x, y) => x * y, 1) > MAX_CELLS ||
    data.grid.length !== data.size.reduce((x, y) => x * y, 1) ||
    !data.palette?.length
  )
    throw Error(
      "Datos de proyecto incompletos. Restaura una copia verificada.",
    );
  if (data.farm !== undefined) validateFarm11(data.farm, data.size);
  if (typeof toggleFarm11 === "function") {
    if (farmView11.active) toggleFarm11(false);
    closeLayer11();
  }
  // A cancelled write can reopen the previous variant while a mesh is waiting
  // for its first tick. Invalidate it before changing the grid or the atlas.
  // setMode will schedule a full mesh once the new palette is ready.
  ++meshJob05;
  meshRunning07 = false;
  meshReady07 = false;
  dirty07.clear();
  project = p;
  let v = p.variants[p.active];
  world = { ...structuredClone(v.data), counts: new Map() };
  project.progress = [...(v.progress || [])];
  world.protected ??= [];
  history = [];
  redo = [];
  hidden.clear();
  selection = null;
  first = null;
  layer = 0;
  recount();
  await prepareModels();
  resetCamera();
  if (p.camera) {
    ({ yaw, pitch, dist, target } = p.camera);
  }
  $("home").hidden = true;
  $("studio").hidden = false;
  setMode(initialMode);
  await saveCurrent();
}
async function createProject(name, w, original = null, initialMode = "edit") {
  let p = {
    id: uid(),
    name,
    active: 0,
    progress: [],
    variants: [
      { name: original ? "Original" : "Diseño", data: w, progress: [] },
    ],
    original,
  };
  await openProject(p, initialMode);
}
async function importLitematic(file) {
  let bytes = new Uint8Array(await file.arrayBuffer()),
    raw = bytes;
  if (raw[0] === 31 && raw[1] === 139) raw = await inflate(raw, "gzip");
  let root = nbt(raw),
    w = parseSchem(root);
  return {
    w,
    bytes,
    name: root.Metadata?.Name || file.name.replace(/\.litematic$/i, ""),
  };
}
function downloadBlob(name, b, type = "application/octet-stream") {
  let u = URL.createObjectURL(new Blob([b], { type })),
    a = document.createElement("a");
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
}
function serial(w) {
  return { ...w, grid: Array.from(w.grid), counts: undefined };
}
function unserial(w) {
  let n = makeWorld(w.size);
  if (w.farm !== undefined) validateFarm11(w.farm, w.size);
  if (
    !Array.isArray(w.palette) ||
    !w.palette.length ||
    w.palette.length > 65535 ||
    w.palette.some((v) => !v || typeof v.Name !== "string") ||
    !Array.isArray(w.grid) ||
    w.grid.length !== n.grid.length ||
    w.grid.some((v) => !Number.isInteger(v) || v < 0 || v >= w.palette.length)
  )
    throw Error("Proyecto inválido");
  return { ...n, ...w, grid: Uint16Array.from(w.grid) };
}
// Litematic NBT writer with explicit tag types, little bit packing in long array.
async function exportLitematic(exportWorld = world, exportProject = project) {
  let world = exportWorld,
    project = exportProject;
  if (
    world.farm &&
    !confirm(
      "El .litematic solo exporta la construcción. Las referencias estáticas y pasos se conservan en tu proyecto y en Granjas → Guía → Descargar guía. ¿Exportar bloques?",
    )
  )
    return;
  if (project.original && project.active === 0) {
    const base = project.original;
    let orig = await inflate(base, "gzip").catch(() => base);
    let old = parseSchem(nbt(orig));
    if (
      old.min.join() === world.min.join() &&
      old.size.join() === world.size.join() &&
      old.grid.length === world.grid.length &&
      old.grid.every(
        (v, i) =>
          stateKey(old.palette[v]) === stateKey(world.palette[world.grid[i]]),
      )
    ) {
      downloadBlob(project.name + ".litematic", base);
      return;
    }
  }
  if (
    (world.entities || world.tiles) &&
    !confirm(
      "La exportación editada conserva los estados de bloques, pero no los datos internos de cofres, carteles ni entidades. ¿Continuar?",
    )
  )
    return;
  let a = new Uint8Array(65536),
    pos = 0,
    enc = new TextEncoder();
  const byte = (n) => {
      if (pos === a.length) {
        let next = new Uint8Array(a.length * 2);
        next.set(a);
        a = next;
      }
      a[pos++] = n & 255;
    },
    shortN = (n) => {
      byte(n >> 8);
      byte(n);
    },
    int = (n) => {
      byte(n >> 24);
      byte(n >> 16);
      byte(n >> 8);
      byte(n);
    },
    long = (n) => {
      n = BigInt.asUintN(64, BigInt(n));
      for (let s = 56; s >= 0; s -= 8) byte(Number((n >> BigInt(s)) & 255n));
    },
    str = (s) => {
      let b = enc.encode(s);
      shortN(b.length);
      for (let v of b) byte(v);
    },
    tag = (t, k, fn) => {
      byte(t);
      str(k);
      fn();
    },
    I = (k, n) => tag(3, k, () => int(n)),
    S = (k, n) => tag(8, k, () => str(n)),
    L = (k, n) => tag(4, k, () => long(n)),
    C = (k, fn) =>
      tag(10, k, () => {
        fn();
        byte(0);
      }),
    vec = (k, p) =>
      C(k, () => {
        I("x", p[0]);
        I("y", p[1]);
        I("z", p[2]);
      }),
    empty = (k) =>
      tag(9, k, () => {
        byte(10);
        int(0);
      });
  let bits = Math.max(2, Math.ceil(Math.log2(world.palette.length))),
    words = new Uint32Array(Math.ceil((world.grid.length * bits) / 64) * 2);
  for (let i = 0; i < world.grid.length; i++) {
    let b = i * bits,
      s = b % 32,
      w = Math.floor(b / 32),
      v = world.grid[i];
    words[w] |= v << s;
    if (s + bits > 32) words[w + 1] |= v >>> (32 - s);
  }
  byte(10);
  str("");
  I("Version", 6);
  I("SubVersion", 1);
  I("MinecraftDataVersion", jarVersion.world_version);
  C("Metadata", () => {
    S("Name", project.name);
    S("Author", "ImagiPlace");
    S("Description", "ImagiPlace 1.2.1");
    I("RegionCount", 1);
    I("TotalBlocks", world.total);
    I("TotalVolume", world.grid.length);
    L("TimeCreated", Date.now());
    L("TimeModified", Date.now());
    vec("EnclosingSize", world.size);
  });
  C("Regions", () =>
    C("ImagiPlace", () => {
      vec("Position", world.min || [0, 0, 0]);
      vec("Size", world.size);
      tag(9, "BlockStatePalette", () => {
        byte(10);
        int(world.palette.length);
        for (let p of world.palette) {
          S("Name", p.Name);
          if (p.Properties)
            C("Properties", () => {
              for (let [k, v] of Object.entries(p.Properties)) S(k, v);
            });
          byte(0);
        }
      });
      tag(12, "BlockStates", () => {
        int(words.length / 2);
        for (let j = 0; j < words.length; j += 2) {
          int(words[j + 1]);
          int(words[j]);
        }
      });
      for (let k of [
        "Entities",
        "TileEntities",
        "PendingBlockTicks",
        "PendingFluidTicks",
      ])
        empty(k);
    }),
  );
  byte(0);
  let compressed = await new Response(
    new Blob([a.subarray(0, pos)])
      .stream()
      .pipeThrough(new CompressionStream("gzip")),
  ).arrayBuffer();
  downloadBlob(project.name + ".litematic", compressed);
}
