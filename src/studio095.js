// 0.9.5: visual catalogue, material ledger, local resource language. No project schema changes.
const languageNames095 = { en_us: "English", es_es: "Español" };
let resourceLang095 = "en_us",
  english095 = {},
  languages095 = {},
  localeReady095 = false;
try {
  Object.assign(languageNames095, readPref09("imagi.customLang096", {}));
  resourceLang095 = readPref09("imagi.resourceLang095", "en_us");
  for (let k of Object.keys(languageNames095)) {
    let v = localStorage.getItem("imagi.lang095." + k);
    if (v) languages095[k] = JSON.parse(v);
  }
} catch {}
const boot095 = bootAssets;
bootAssets = async function () {
  let count = await boot095();
  english095 = (await jar.json("assets/minecraft/lang/en_us.json")) || {};
  languages095.en_us = english095;
  for (let k of Object.keys(languageNames095))
    if (!languages095[k]) {
      let l = await jar.json("assets/minecraft/lang/" + k + ".json");
      if (l) languages095[k] = l;
    }
  if (!languages095[resourceLang095])
    resourceLang095 = languages095.es_es ? "es_es" : "en_us";
  lang = { ...english095, ...languages095[resourceLang095] };
  localeReady095 = true;
  return count;
};
function norm095(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[_:]+/g, " ")
    .trim();
}
function matches095(n, q) {
  let key = "block.minecraft." + short(n),
    item = "item.minecraft." + short(n),
    hay = norm095(
      [
        n,
        label(n),
        english095[key],
        english095[item],
        ...Object.values(languages095).map((l) => l[key] || l[item]),
      ].join(" "),
    );
  return norm095(q)
    .split(/\s+/)
    .every((t) => hay.includes(t));
}
function setLanguage095(k) {
  if (!languages095[k]) return false;
  resourceLang095 = k;
  lang = { ...english095, ...languages095[k] };
  writePref09("imagi.resourceLang095", k);
  if (assetReady) {
    renderCatalog();
    renderMaterials();
    if (typeof renderLayer11 === "function") renderLayer11();
    renderActive();
    renderHotbar09();
    $("orientation").hidden = true;
  }
  return true;
}
function storeLanguage095(k, data) {
  if (!data || typeof data !== "object" || Array.isArray(data))
    throw Error("El JSON no es un archivo de idioma de Minecraft");
  let entries = Object.entries(data).filter(
    ([n, v]) => /^(block|item)\.minecraft\./.test(n) && typeof v === "string",
  );
  if (entries.length < 100)
    throw Error("El archivo no contiene suficientes nombres de Minecraft");
  languages095[k] = Object.fromEntries(entries);
  try {
    localStorage.setItem("imagi.lang095." + k, JSON.stringify(languages095[k]));
  } catch {
    notice(
      "El idioma se aplicará durante esta sesión. Falta espacio para guardarlo.",
      true,
    );
  }
  setLanguage095(k);
}
function languageDialog095() {
  let e = $("settingsBody09");
  e.innerHTML = `<div class="language095"><h3>Idioma de los recursos de Minecraft</h3><p>La interfaz de ImagiPlace sigue en español. Los identificadores de los bloques no cambian.</p><div class="language-list095">${Object.entries(
    languageNames095,
  )
    .map(
      ([k, n]) =>
        `<button data-lang095="${k}" class="${resourceLang095 === k ? "active" : ""}"><strong>${n}</strong><small>${languages095[k] ? "Disponible sin conexión" : "Requiere descargar o importar"}</small></button>`,
    )
    .join(
      "",
    )}</div><div id="languageStatus095" role="status"></div><label class="field">Importar archivo de idioma<select id="importLangCode095">${Object.entries(
    languageNames095,
  )
    .filter(([k]) => k !== "en_us")
    .map(([k, n]) => `<option value="${k}">${n}</option>`)
    .join(
      "",
    )}</select></label><input id="importLangFile095" type="file" accept=".json,application/json"><p>Los idiomas adicionales no vienen en el JAR. Puedes descargar los nombres de Minecraft 26.4 desde el archivo de recursos de MC Assets, o importar un JSON local. Una vez cargado se guarda en este navegador.</p><div class="row"><a href="https://mcasset.cloud/26.4/assets/minecraft/lang" target="_blank" rel="noopener noreferrer">Archivos de idioma 26.4</a></div><div class="language-preview095"><strong>${esc(label("minecraft:lever"))}</strong><small>${esc(label("minecraft:quartz_block"))} · ${esc(label("minecraft:dark_oak_planks"))}</small></div></div>`;
  e.querySelectorAll("[data-lang095]").forEach(
    (b) =>
      (b.onclick = async () => {
        let k = b.dataset.lang095;
        if (setLanguage095(k)) {
          languageDialog095();
          return;
        }
        let status = $("languageStatus095");
        status.textContent = "Descargando " + languageNames095[k] + "…";
        b.disabled = true;
        try {
          let r = await fetch(
            "https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/26.4/assets/minecraft/lang/" +
              k +
              ".json",
            { signal: AbortSignal.timeout(12000) },
          );
          if (!r.ok) throw Error("HTTP " + r.status);
          storeLanguage095(k, await r.json());
          if ($("languageStatus095")) languageDialog095();
        } catch (err) {
          if (status.isConnected)
            status.textContent =
              "No se pudo descargar. Importa el archivo JSON manualmente.";
        } finally {
          b.disabled = false;
        }
      }),
  );
  $("importLangFile095").onchange = async (ev) => {
    let f = ev.target.files[0],
      k = $("importLangCode095").value;
    if (!f) return;
    try {
      if (f.size > 4000000) throw Error("Archivo demasiado grande");
      storeLanguage095(k, JSON.parse(await f.text()));
      languageDialog095();
      notice("Idioma guardado");
    } catch (err) {
      $("languageStatus095").textContent = err.message;
    }
  };
}
const settingsBase095 = settingsDialog09;
settingsDialog09 = function (tab = "appearance") {
  settingsBase095(tab === "language" ? "appearance" : tab);
  let row = document.querySelector(".settings-tabs09");
  if (!row) return;
  let b = document.createElement("button");
  b.textContent = "Idioma";
  b.id = "languageTab095";
  b.onclick = () => settingsDialog09("language");
  row.append(b);
  if (tab === "language") {
    row
      .querySelectorAll("button")
      .forEach((x) => x.classList.toggle("active", x === b));
    languageDialog095();
  }
};
// Thumbnails are actual block-state geometry, projected isometrically with cropped/rotated UVs.
const iconCache095 = new Map(),
  iconIssue095 = new Map(
    Object.entries(window.IMAGIPLACE_THUMBS095?.issues || {}),
  ),
  iconQueue095 = [];
let iconRunning095 = 0;
function thumbnailState095(n) {
  let st = defaultState(n),
    p = st.Properties || {};
  if (p.face && catalog.get(n)?.face?.includes("floor")) p.face = "floor";
  if (n.endsWith("_door") && p.half) p.half = "lower";
  if (
    n.endsWith("_wall") ||
    n.endsWith("_fence") ||
    n.endsWith("glass_pane") ||
    n.endsWith("iron_bars")
  ) {
    for (let d of ["north", "south", "east", "west"])
      if (p[d] !== undefined)
        p[d] = n.endsWith("_wall")
          ? d === "east" || d === "west"
            ? "low"
            : "none"
          : d === "east" || d === "west"
            ? "true"
            : "false";
  }
  return st;
}
function paintModel095(cv, m) {
  let c = cv.getContext("2d"),
    W = cv.width,
    H = cv.height;
  c.clearRect(0, 0, W, H);
  c.imageSmoothingEnabled = false;
  let view = [1, 0.9, 1],
    pr = (v) => [(v[0] - v[2]) * 0.866, (v[0] + v[2]) * 0.46 - v[1]];
  let points = m.faces.flatMap((f) => f.ps.map(pr));
  if (!points.length) return;
  let xmin = Math.min(...points.map((p) => p[0])),
    xmax = Math.max(...points.map((p) => p[0])),
    ymin = Math.min(...points.map((p) => p[1])),
    ymax = Math.max(...points.map((p) => p[1])),
    s = Math.min(
      (W - 12) / Math.max(0.001, xmax - xmin),
      (H - 12) / Math.max(0.001, ymax - ymin),
      W * 0.64,
    ),
    project = (v) => {
      let p = pr(v);
      return [
        W / 2 + (p[0] - (xmin + xmax) / 2) * s,
        H / 2 + (p[1] - (ymin + ymax) / 2) * s,
      ];
    };
  let faces = m.faces
    .slice()
    .sort(
      (a, b) =>
        a.ps.reduce((t, v) => t + dot(v, view), 0) -
        b.ps.reduce((t, v) => t + dot(v, view), 0),
    );
  let max = atlasSize / tile,
    tmp = document.createElement("canvas");
  tmp.width = tmp.height = tile;
  let tc = tmp.getContext("2d");
  tc.imageSmoothingEnabled = false;
  for (let f of faces) {
    let ps = f.ps.map(project),
      [a, b, d, e] = ps,
      uv = f.uv.map((v) => v.map((x) => (x * tile) / 16)),
      [u, v, , z] = uv,
      ux = v[0] - u[0],
      uy = v[1] - u[1],
      vx = z[0] - u[0],
      vy = z[1] - u[1],
      det = ux * vy - uy * vx;
    if (Math.abs(det) < 1e-8) continue;
    let dx = b[0] - a[0],
      dy = b[1] - a[1],
      ex = e[0] - a[0],
      ey = e[1] - a[1],
      A = (dx * vy - ex * uy) / det,
      B = (dy * vy - ey * uy) / det,
      C = (ex * ux - dx * vx) / det,
      D = (ey * ux - dy * vx) / det;
    if (Math.abs(A * D - B * C) < 1e-8) continue;
    tc.globalCompositeOperation = "source-over";
    tc.clearRect(0, 0, tile, tile);
    tc.drawImage(
      atlas,
      (f.t % max) * tile,
      Math.floor(f.t / max) * tile,
      tile,
      tile,
      0,
      0,
      tile,
      tile,
    );
    tc.globalCompositeOperation = "multiply";
    tc.fillStyle = `rgb(${f.c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255)).join(",")})`;
    tc.fillRect(0, 0, tile, tile);
    tc.globalCompositeOperation = "destination-in";
    tc.drawImage(
      atlas,
      (f.t % max) * tile,
      Math.floor(f.t / max) * tile,
      tile,
      tile,
      0,
      0,
      tile,
      tile,
    );
    c.save();
    c.beginPath();
    ps.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
    c.closePath();
    c.clip();
    c.transform(
      A,
      B,
      C,
      D,
      a[0] - A * u[0] - C * u[1],
      a[1] - B * u[0] - D * u[1],
    );
    c.drawImage(tmp, 0, 0);
    c.restore();
  }
}
function pumpIcons095() {
  while (iconRunning095 < 3 && iconQueue095.length) {
    let { n, st, resolve } = iconQueue095.shift();
    iconRunning095++;
    (async () => {
      try {
        let m = await buildState(st);
        if (m.fallback || m.faces.some((f) => !f.t) || !m.faces.length) {
          iconIssue095.set(
            n,
            m.fallback
              ? "Modelo aproximado"
              : !m.faces.length
                ? "Sin geometría"
                : "Textura faltante",
          );
          if (m.fallback || !m.faces.length || m.faces.some((f) => !f.t)) {
            resolve("");
            return;
          }
        }
        let cv = document.createElement("canvas");
        cv.width = cv.height = 96;
        paintModel095(cv, m);
        resolve(cv.toDataURL("image/png"));
      } catch (err) {
        iconIssue095.set(n, err.message);
        resolve("");
      } finally {
        iconRunning095--;
        pumpIcons095();
      }
    })();
  }
}
thumb = function (n) {
  if (window.IMAGIPLACE_THUMBS095) {
    return Promise.resolve(window.IMAGIPLACE_THUMBS095.icons[n] || "");
  }
  let st = thumbnailState095(n),
    k = stateKey(st);
  if (!iconCache095.has(k))
    iconCache095.set(
      k,
      new Promise((resolve) => {
        iconQueue095.push({ n, st, resolve });
        pumpIcons095();
      }),
    );
  return iconCache095.get(k);
};
iconImg = function (n) {
  let i = document.createElement("img");
  i.alt = "";
  i.className = "block-icon095";
  i.decoding = "async";
  thumb(n).then((u) => {
    if (u) i.src = u;
    else {
      let svg =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="11" y="11" width="42" height="42" rx="10" fill="#6b6475"/><text x="32" y="42" text-anchor="middle" font-size="29" fill="white">?</text></svg>';
      i.src = "data:image/svg+xml," + encodeURIComponent(svg);
      i.title = "Modelo no disponible: " + label(n);
    }
  });
  return i;
};
const categories095 = [
  ["all", "Todo"],
  ["favorites", "Favoritos"],
  ["recent", "Recientes"],
  ["solid", "Bloques"],
  ["stairs", "Escaleras"],
  ["slabs", "Losas"],
  ["walls", "Muros"],
  ["fences", "Vallas"],
  ["glass", "Cristal"],
  ["doors", "Puertas"],
  ["light", "Iluminación"],
  ["plants", "Vegetación"],
  ["redstone", "Redstone"],
  ["decor", "Decoración"],
];
let category095 = "all",
  catLimit095 = 60,
  favorites095 = new Set(readPref09("imagi.favorites095", []));
function family095(n) {
  let s = short(n);
  if (/_stairs$/.test(s)) return "stairs";
  if (/_slab$/.test(s)) return "slabs";
  if (/_wall$/.test(s)) return "walls";
  if (/fence|iron_bars/.test(s)) return "fences";
  if (/glass|ice/.test(s)) return "glass";
  if (/door|trapdoor/.test(s)) return "doors";
  if (
    /torch|lantern|glowstone|shroomlight|sea_lantern|light$|candle|froglight/.test(
      s,
    )
  )
    return "light";
  if (
    /sapling|flower|leaves|mushroom|grass$|fern|vine|bush|azalea|tulip|orchid|roots|crop|wheat|seagrass|kelp|cactus|bamboo/.test(
      s,
    )
  )
    return "plants";
  if (
    /redstone|lever|button|pressure_plate|piston|repeater|comparator|observer|dispenser|dropper|target|sculk_sensor/.test(
      s,
    )
  )
    return "redstone";
  if (
    /banner|bed|chest|sign|head|skull|pot|rail|carpet|ladder|chain|shulker|coral|bell|campfire|frame|bookshelf|shelf/.test(
      s,
    )
  )
    return "decor";
  return "solid";
}
function chooseBlock095(n) {
  activeBlock = defaultState(n);
  if (["erase", "eraseBox", "piece"].includes(tool)) setTool("place");
  renderActive();
  requestPreview();
  $("catalog")
    .querySelectorAll(".block")
    .forEach((b) => b.classList.toggle("active", b.dataset.block095 === n));
}
function toggleFavorite095(n) {
  if (favorites095.has(n)) favorites095.delete(n);
  else favorites095.add(n);
  writePref09("imagi.favorites095", [...favorites095]);
  renderCatalog();
}
function initCatalog095() {
  let el = $("catalogPanel"),
    controls = document.createElement("div");
  controls.id = "catalogControls095";
  controls.innerHTML = `<div class="catalog-toolbar095"><select id="catalogCategory095" aria-label="Categoría">${categories095.map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select><button id="catalogAudit095" title="Diagnóstico de recursos">${icon093("validate")}</button></div><div class="catalog-tabs095"><button data-cat095="all">Todo</button><button data-cat095="favorites">★ Favoritos</button><button data-cat095="recent">Recientes</button></div>`;
  $("blockSearch").after(controls);
  let more = document.createElement("button");
  more.id = "catalogMore095";
  more.textContent = "Cargar más";
  $("catalogCount").after(more);
  more.onclick = () => {
    catLimit095 += 60;
    renderCatalog();
  };
  controls.querySelectorAll("[data-cat095]").forEach(
    (b) =>
      (b.onclick = () => {
        category095 = b.dataset.cat095;
        catLimit095 = 60;
        renderCatalog();
      }),
  );
  $("catalogCategory095").onchange = (e) => {
    category095 = e.target.value;
    catLimit095 = 60;
    renderCatalog();
  };
  $("blockSearch").oninput = () => {
    catLimit095 = 60;
    renderCatalog();
  };
  $("catalogAudit095").onclick = auditCatalog095;
}
renderCatalog = function () {
  if (!assetReady || !$("catalogControls095")) return;
  let area = $("catalog"),
    q = $("blockSearch").value,
    scroll = area.scrollTop;
  let a = [...catalog.keys()].filter((n) => !isAir(n) && matches095(n, q));
  if (category095 === "favorites") a = a.filter((n) => favorites095.has(n));
  else if (category095 === "recent") {
    let recent = [...new Set(recent09.map((s) => s.Name))];
    a = recent.filter((n) => a.includes(n));
  } else if (category095 !== "all")
    a = a.filter((n) => family095(n) === category095);
  if (category095 !== "recent") {
    const sort = new Intl.Collator(
      { en_us: "en", es_es: "es" }[resourceLang095],
      { numeric: true, sensitivity: "base" },
    );
    a.sort((a, b) => sort.compare(label(a), label(b)) || a.localeCompare(b));
  }
  if (category095 === "all" && !q) {
    let preferred = [
      "quartz_block",
      "quartz_bricks",
      "quartz_stairs",
      "quartz_slab",
      "quartz_pillar",
      "stone",
      "stone_bricks",
      "oak_planks",
      "glass",
      "chest",
      "grass_block",
      "lever",
    ].map((n) => "minecraft:" + n);
    a = [...new Set([...preferred.filter((n) => a.includes(n)), ...a])];
  }
  area.replaceChildren();
  $("catalogCategory095").value = category095;
  document
    .querySelectorAll("[data-cat095]")
    .forEach((b) =>
      b.classList.toggle("active", b.dataset.cat095 === category095),
    );
  for (let n of a.slice(0, catLimit095)) {
    let b = document.createElement("button");
    b.className =
      "block catalog-tile095" + (activeBlock?.Name === n ? " active" : "");
    b.dataset.block095 = n;
    b.title = label(n) + " · " + n;
    b.setAttribute("aria-label", label(n));
    let name = document.createElement("span");
    name.textContent = label(n);
    b.append(iconImg(n), name);
    if (favorites095.has(n)) {
      let star = document.createElement("i");
      star.textContent = "★";
      star.className = "favorite095";
      b.append(star);
    }
    b.onclick = () => chooseBlock095(n);
    bindMenu093(
      b,
      () => label(n),
      () => [
        opt093("Usar bloque", "place", () => chooseBlock095(n)),
        opt093(
          favorites095.has(n) ? "Quitar favorito" : "Añadir favorito",
          "pin",
          () => toggleFavorite095(n),
        ),
      ],
    );
    area.append(b);
  }
  $("catalogCount").textContent =
    fmt(Math.min(a.length, catLimit095)) + " de " + fmt(a.length) + " bloques";
  $("catalogMore095").hidden = a.length <= catLimit095;
  area.scrollTop = scroll;
};
async function auditCatalog095() {
  dialog(
    "Diagnóstico del catálogo",
    `<p>Comprueba geometrías y texturas del estado representativo de cada bloque. No modifica el proyecto. Los modelos especiales pueden seguir siendo aproximados.</p><progress id="auditProgress095" max="1" value="0"></progress><p id="auditStatus095">Preparando…</p><div id="auditResults095"></div><button id="auditCancel095">Detener</button>`,
  );
  let status = $("auditStatus095"),
    progress = $("auditProgress095"),
    results = $("auditResults095"),
    cancel = $("auditCancel095"),
    stopped = false;
  cancel.onclick = () => {
    stopped = true;
    cancel.disabled = true;
  };
  let names = [...catalog.keys()].filter((n) => !isAir(n));
  progress.max = names.length;
  let issues = [];
  for (let [i, n] of names.entries()) {
    if (stopped || !status.isConnected) break;
    await thumb(n);
    if (iconIssue095.has(n)) issues.push([n, iconIssue095.get(n)]);
    progress.value = i + 1;
    status.textContent =
      fmt(i + 1) +
      " / " +
      fmt(names.length) +
      " · " +
      issues.length +
      " incidencias";
    if (i % 12 === 0) await nextTick05();
  }
  if (!status.isConnected) return;
  results.replaceChildren();
  let p = document.createElement("p");
  p.textContent = stopped ? "Revisión detenida." : "Revisión terminada.";
  results.append(p);
  for (let [n, reason] of issues.slice(0, 100)) {
    let d = document.createElement("div");
    d.className = "audit-line095";
    d.textContent = label(n) + " — " + reason;
    results.append(d);
  }
  let b = document.createElement("button");
  b.textContent = "Exportar diagnóstico";
  b.onclick = () => {
    let a = document.createElement("a"),
      url = URL.createObjectURL(
        new Blob(
          [JSON.stringify({ checked: progress.value, issues }, null, 2)],
          { type: "application/json" },
        ),
      );
    a.href = url;
    a.download = "imagiplace-diagnostico.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  results.append(b);
  cancel.disabled = true;
}
// Ledger: quantities refer to placed blocks, not a crafting bill.
let matMode095 = "stacks",
  matSort095 = "quantity";
function stackSize095(n) {
  let s = short(n);
  if (
    /^(water|lava|bubble_column|fire|soul_fire|air|cave_air|void_air|moving_piston|piston_head|nether_portal|end_portal|end_gateway|redstone_wire|tripwire)$/.test(
      s,
    ) ||
    /^potted_/.test(s)
  )
    return 0;
  if (/_bed$|shulker_box$/.test(s)) return 1;
  if (/_banner$|_sign$/.test(s)) return 16;
  return 64;
}
function matNumber095(n) {
  return new Intl.NumberFormat("es-CL").format(n);
}
function stackInfo095(n, c) {
  let cap = stackSize095(n);
  return {
    cap,
    full: cap ? Math.floor(c / cap) : 0,
    rem: cap ? c % cap : 0,
    slots: cap ? Math.ceil(c / cap) : 0,
  };
}
function stackLabel100(s) {
  if (!s.cap) return "Sin pila directa";
  if (s.cap === 1) return "No apilable";
  const single = s.rem === 1 ? " suelto" : " sueltos";
  return [
    s.full ? matNumber095(s.full) + (s.full === 1 ? " stack" : " stacks") : "",
    s.rem ? s.rem + single : "",
  ]
    .filter(Boolean)
    .join(" + ");
}
function initMaterials095() {
  let summary = document.createElement("div");
  summary.id = "materialSummary095";
  $("materialSearch").before(summary);
  let controls = document.createElement("div");
  controls.id = "materialControls095";
  controls.innerHTML =
    '<div class="material-modes095"><button data-matmode095="stacks">Stacks</button><button data-matmode095="blocks">Bloques</button><button data-matmode095="storage">Almacenamiento</button></div><div class="material-sort095"><select id="materialSort095" aria-label="Ordenar materiales"><option value="quantity">Mayor cantidad</option><option value="name">Nombre</option><option value="family">Familia</option></select><button id="materialExport095" title="Exportar lista">' +
    icon093("download") +
    "</button></div>";
  $("materialSearch").after(controls);
  controls.querySelectorAll("[data-matmode095]").forEach(
    (b) =>
      (b.onclick = () => {
        matMode095 = b.dataset.matmode095;
        renderMaterials();
      }),
  );
  $("materialSort095").onchange = (e) => {
    matSort095 = e.target.value;
    renderMaterials();
  };
  $("materialExport095").onclick = () => {
    if (!world) return;
    let lines = [
      "Materiales — " + project.name,
      mode === "edit"
        ? $("selectedOnly100")?.checked
          ? "Solo selección"
          : "Proyecto entero"
        : (guideBuilding09?.name || "Proyecto") +
          " · " +
          (materialScope === "layer"
            ? "Y " + layer
            : materialScope === "remaining"
              ? "Restante"
              : "Total"),
      "Las pilas son estimaciones por tipo de bloque. Las cantidades representan bloques colocados.",
      "",
    ];
    for (let [n, c] of materialCounts()) {
      if (!matches095(n, $("materialSearch").value)) continue;
      let s = stackInfo095(n, c);
      lines.push(
        `${label(n)} · ${matNumber095(c)} bloques · ${stackLabel100(s)}${s.cap > 1 ? " (capacidad estimada " + s.cap + ")" : ""}`,
      );
    }
    let a = document.createElement("a"),
      u = URL.createObjectURL(
        new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" }),
      );
    a.href = u;
    a.download = "materiales.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  };
  let action = $("materialActions"),
    details = document.createElement("details"),
    head = document.createElement("summary");
  details.className = "material-edit095";
  head.textContent = "Acciones de materiales";
  details.append(head);
  for (let el of [...action.children]) details.append(el);
  action.append(details);
  $("materialSearch").oninput = () => renderMaterials();
  $("matAll").onclick = () => {
    for (let n of materialCounts().keys())
      if (matches095(n, $("materialSearch").value)) selectedMaterials.add(n);
    renderMaterials();
  };
}
renderMaterials = function () {
  if (!world || !$("materialSummary095")) return;
  let e = $("materials"),
    scroll = e.scrollTop,
    counts = materialCounts(),
    total = 0,
    stacks = 0,
    slots = 0;
  if (mode === "edit" && $("selectedOnly100")?.checked)
    for (let id of selectedMaterials)
      if (!counts.has(id)) selectedMaterials.delete(id);
  for (let [n, c] of counts) {
    let x = stackInfo095(n, c);
    total += c;
    if (x.cap > 1) stacks += x.full;
    slots += x.slots;
  }
  $("materialSummary095").title =
    "Conteo de bloques colocados; las pilas y los espacios son estimaciones. Puertas, camas, losas dobles y otros estados pueden requerir una conversión al objeto.";
  $("materialSummary095").innerHTML =
    `<div><small>${mode === "guide" ? (materialScope === "layer" ? "Bloques de capa" : materialScope === "remaining" ? "Pendientes" : "Bloques totales") : $("selectedOnly100")?.checked ? "Selección" : "Bloques totales"}</small><strong>${matNumber095(total)}</strong></div><div><small>Materiales</small><strong>${matNumber095(counts.size)}</strong></div><div><small>${matMode095 === "storage" ? "Espacios aprox." : "Stacks completos"}</small><strong>${matNumber095(matMode095 === "storage" ? slots : stacks)}</strong></div>`;
  $("materialCount").textContent = counts.size;
  document
    .querySelectorAll("[data-matmode095]")
    .forEach((b) =>
      b.classList.toggle("active", b.dataset.matmode095 === matMode095),
    );
  let q = $("materialSearch").value,
    a = [...counts].filter(([n]) => matches095(n, q));
  a.sort((a, b) =>
    matSort095 === "name"
      ? label(a[0]).localeCompare(label(b[0]))
      : matSort095 === "family"
        ? family095(a[0]).localeCompare(family095(b[0])) || b[1] - a[1]
        : b[1] - a[1],
  );
  e.replaceChildren();
  for (let [n, c] of a) {
    let s = stackInfo095(n, c),
      r = document.createElement("div");
    r.dataset.material = n;
    r.title =
      n +
      " · " +
      (s.cap > 1
        ? "Capacidad estimada de " + s.cap + " por stack"
        : stackLabel100(s));
    r.className =
      "mat-ledger095" +
      (selectedMaterials.has(n) ? " picked" : "") +
      (hidden.has(n) ? " dimmed" : "");
    let main = document.createElement("div");
    main.className = "mat-main095";
    let art = document.createElement("div");
    art.className = "mat-art095";
    art.append(iconImg(n));
    let info = document.createElement("div");
    info.className = "mat-info095";
    let name = document.createElement("strong");
    name.textContent = label(n);
    let sub = document.createElement("small");
    sub.textContent =
      resourceLang095 === "en_us"
        ? short(n).replaceAll("_", " ")
        : english095["block.minecraft." + short(n)] || short(n);
    let desc = document.createElement("div");
    desc.className = "mat-desc095";
    if (matMode095 === "stacks") {
      const parts = stackLabel100(s).split(" + ");
      desc.innerHTML =
        "<span>" +
        parts[0] +
        "</span>" +
        (parts[1] ? "<small> + " + parts[1] + "</small>" : "");
    } else if (matMode095 === "storage")
      desc.textContent = s.cap
        ? matNumber095(s.slots) + " espacios aprox."
        : "Sin pila directa";
    else desc.textContent = "Bloques colocados";
    info.append(name, sub, desc);
    let num = document.createElement("div");
    num.className = "mat-total095";
    num.innerHTML = `<strong>${matNumber095(c)}</strong><small>${c === 1 ? "bloque" : "bloques"}</small>`;
    main.append(art, info, num);
    r.append(main);
    if (mode === "edit") {
      let actions = document.createElement("div");
      actions.className = "mat-quick095";
      let cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = selectedMaterials.has(n);
      cb.title = "Seleccionar material";
      cb.setAttribute("aria-label", "Seleccionar " + label(n));
      cb.onchange = () => {
        if (cb.checked) selectedMaterials.add(n);
        else selectedMaterials.delete(n);
        r.classList.toggle("picked", cb.checked);
        updateMatSelected();
      };
      let eye = document.createElement("button");
      eye.title = hidden.has(n) ? "Mostrar" : "Ocultar";
      eye.setAttribute("aria-label", eye.title + " " + label(n));
      eye.textContent = hidden.has(n) ? "◌" : "◉";
      eye.onclick = () => {
        if (hidden.has(n)) hidden.delete(n);
        else hidden.add(n);
        renderMaterials();
        rebuild();
      };
      actions.append(cb, eye);
      name.onclick = () => cb.click();
      r.append(actions);
    }
    if (matMode095 === "stacks" && s.cap > 1 && s.rem) {
      let bar = document.createElement("div");
      bar.className = "mat-progress095";
      bar.innerHTML = `<div><i style="width:${(s.rem / s.cap) * 100}%"></i></div><small>${s.rem}/${s.cap}</small>`;
      r.append(bar);
    }
    e.append(r);
  }
  if (!a.length) {
    let empty = document.createElement("p");
    empty.textContent = "No hay materiales en esta vista.";
    empty.className = "mat-empty095";
    e.append(empty);
  }
  e.scrollTop = scroll;
  updateMatSelected();
};
const selectWork095 = document.createElement("div");
selectWork095.id = "selectionWork095";
selectWork095.hidden = true;
$("viewport").append(selectWork095);
const panelDefaultBase095 = panelDefault;
panelDefault = function (id) {
  let d = panelDefaultBase095(id);
  if (!["materialsPanel", "catalogPanel"].includes(id)) return d;
  let w = $("floatingPanels").clientWidth || innerWidth,
    h = $("floatingPanels").clientHeight || innerHeight,
    width = Math.min(
      id === "materialsPanel" ? 430 : 380,
      Math.max(225, w - 24),
    );
  return {
    ...d,
    x:
      mode === "guide" && id === "materialsPanel"
        ? 12
        : Math.max(65, w - width - 12),
    y: 12,
    width,
    height: Math.min(
      id === "materialsPanel" ? 610 : 570,
      Math.max(180, h - 24),
    ),
  };
};
initCatalog095();
initMaterials095();
if (assetReady) renderCatalog();

let materialRefreshTimer095 = 0;
refreshEdit07 = function (edits) {
  if (mode !== "edit" || String(project.active) !== $("variant").value) {
    refresh();
    return;
  }
  $("blockCount").textContent = fmt(world.total) + " bloques";
  $("materialCount").textContent = world.counts.size;
  $("undo").disabled = !history.length;
  $("redo").disabled = !redo.length;
  updateMatSelected();
  if (!materialRefreshTimer095)
    materialRefreshTimer095 = setTimeout(() => {
      materialRefreshTimer095 = 0;
      if (world && !$("studio").hidden) renderMaterials();
    }, 80);
};
