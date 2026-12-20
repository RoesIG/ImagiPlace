// Portable local library backup. No resources, application code or world files are executed.
function bytesTo64_06(b) {
  let parts = [];
  for (let i = 0; i < b.length; i += 32768)
    parts.push(String.fromCharCode(...b.subarray(i, i + 32768)));
  return btoa(parts.join(""));
}
function bytesFrom64_06(s) {
  if (typeof s !== "string") throw Error("Datos binarios inválidos");
  let raw = atob(s),
    out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}
function encodeWorld06(w) {
  let bytes = new Uint8Array(w.grid.length * 2);
  let d = new DataView(bytes.buffer);
  for (let i = 0; i < w.grid.length; i++) d.setUint16(i * 2, w.grid[i], true);
  return {
    ...w,
    counts: undefined,
    grid: bytesTo64_06(bytes),
    encoding: "u16le-base64",
  };
}
function decodeWorld06(w) {
  if (
    !w ||
    w.encoding !== "u16le-base64" ||
    !Array.isArray(w.size) ||
    w.size.length !== 3 ||
    w.size.some((n) => !Number.isSafeInteger(n) || n < 1) ||
    w.size.reduce((a, b) => a * b, 1) > MAX_CELLS ||
    !Array.isArray(w.palette) ||
    !w.palette.length ||
    w.palette.length > 65535 ||
    w.palette.some((s) => typeof s?.Name !== "string")
  )
    throw Error("Construcción inválida en la copia");
  if (w.farm !== undefined) validateFarm11(w.farm, w.size);
  let bytes = bytesFrom64_06(w.grid),
    len = w.size.reduce((a, b) => a * b, 1);
  if (bytes.length !== len * 2) throw Error("Longitud de cuadrícula inválida");
  let grid = new Uint16Array(len),
    dv = new DataView(bytes.buffer);
  for (let i = 0; i < len; i++) {
    let n = dv.getUint16(i * 2, true);
    if (n >= w.palette.length) throw Error("Estado de bloque inválido");
    grid[i] = n;
  }
  for (let r of w.protected || []) {
    if (
      !Array.isArray(r.lo) ||
      !Array.isArray(r.hi) ||
      r.lo.length !== 3 ||
      r.hi.length !== 3 ||
      r.lo.some((n, i) => !Number.isInteger(n) || n < 0 || n > r.hi[i]) ||
      r.hi.some((n, i) => !Number.isInteger(n) || n >= w.size[i])
    )
      throw Error("Región protegida inválida");
  }
  let { encoding, ...base } = w;
  return { ...base, grid };
}
function encodeProject06(p) {
  return {
    ...p,
    original: p.original ? bytesTo64_06(p.original) : null,
    variants: p.variants.map((v) => ({ ...v, data: encodeWorld06(v.data) })),
  };
}
function decodeProject06(p) {
  if (
    !p ||
    typeof p.name !== "string" ||
    !Array.isArray(p.variants) ||
    !p.variants.length ||
    !Number.isInteger(p.active) ||
    p.active < 0 ||
    p.active >= p.variants.length
  )
    throw Error("Proyecto inválido en copia");
  return {
    ...p,
    original: p.original ? bytesFrom64_06(p.original) : null,
    variants: p.variants.map((v) => ({ ...v, data: decodeWorld06(v.data) })),
  };
}
async function exportBackup06() {
  if (project) await saveCurrent();
  await saveQueue;
  let out = {
    format: "imagiplace-backup",
    version: 1,
    created: new Date().toISOString(),
    settings11: backupPrefs11(),
    projects: [],
    pieces: structuredClone(pieces),
  };
  for (let i = 0; i < projects.length; i++) {
    progress05("Preparando proyecto " + (i + 1) + " de " + projects.length);
    let p = await dbGet("project:" + projects[i].id);
    if (!p) throw Error("Falta el proyecto " + projects[i].name);
    out.projects.push(encodeProject06(p));
    await nextTick05();
  }
  progress05("Comprimiendo copia");
  let json = JSON.stringify(out),
    blob = new Blob([json]);
  let compressed = await new Response(
    blob.stream().pipeThrough(new CompressionStream("gzip")),
  ).blob();
  downloadBlob(
    "ImagiPlace_" +
      new Date().toISOString().slice(0, 10) +
      ".imagiplace-backup",
    compressed,
  );
  notice("Copia de biblioteca preparada");
}
async function decodeBackup06(file) {
  let b = new Uint8Array(await file.arrayBuffer());
  if (b[0] === 31 && b[1] === 139) b = await inflate(b, "gzip");
  let o = JSON.parse(new TextDecoder().decode(b));
  if (
    o.format !== "imagiplace-backup" ||
    o.version !== 1 ||
    !Array.isArray(o.projects) ||
    !Array.isArray(o.pieces)
  )
    throw Error("No es una copia de seguridad de ImagiPlace");
  if (
    o.pieces.some(
      (p) =>
        !p ||
        typeof p.name !== "string" ||
        !Array.isArray(p.blocks) ||
        !Array.isArray(p.size),
    )
  )
    throw Error("Pieza inválida");
  for (const p of o.pieces)
    if (p.farm !== undefined) validateFarm11(p.farm, p.size);
  return {
    projects: o.projects.map(decodeProject06),
    pieces: o.pieces,
    settings11: validPrefs11(o.settings11),
  };
}
async function mergeBackup06(o) {
  if (project) await saveCurrent();
  await saveQueue;
  if (
    new Set(o.projects.map((p) => p.id)).size !== o.projects.length ||
    new Set(o.pieces.map((p) => p.id)).size !== o.pieces.length
  )
    throw Error("La copia contiene identificadores duplicados.");
  let metas = projects.slice(),
    newPieces = pieces.slice(),
    added = [],
    projectMap = new Map(o.projects.map((p) => [p.id, uid()])),
    pieceMap = new Map(o.pieces.map((p) => [p.id, uid()]));
  for (let p of o.projects) {
    p.id = projectMap.get(p.id);
    for (const variant of p.variants) delete variant.aiAuthorization;
    if (p.pieceWorkshop) {
      p.pieceWorkshop = pieceMap.get(p.pieceWorkshop);
      if (!p.pieceWorkshop) delete p.pieceWorkshop;
    }
    let v = p.variants[p.active];
    metas.push({
      id: p.id,
      name: p.name,
      modified: p.modified || Date.now(),
      size: v.data.size.slice(),
      variants: p.variants.length,
      thumb: p.thumb,
      pieceWorkshop: p.pieceWorkshop,
    });
    added.push(p);
  }
  for (let p of o.pieces) {
    let id = pieceMap.get(p.id),
      draftId = projectMap.get(p.draftId) || null,
      links = (p.links || [])
        .filter((l) => projectMap.has(l.projectId))
        .map((l) => ({
          ...l,
          id: uid(),
          projectId: projectMap.get(l.projectId),
        }));
    newPieces.push({ ...p, id, draftId, links });
  }
  await new Promise((resolve, reject) => {
    let t = db.transaction("data", "readwrite"),
      s = t.objectStore("data");
    t.oncomplete = resolve;
    t.onerror = () => reject(t.error || Error("No se pudo restaurar"));
    t.onabort = () => reject(t.error || Error("Restauración cancelada"));
    try {
      for (let p of added) s.put(p, "project:" + p.id);
      s.put(metas, "projects");
      s.put(newPieces, "pieces");
    } catch (e) {
      t.abort();
      reject(e);
    }
  });
  projects = metas;
  pieces = newPieces;
  renderHome();
  notice(
    `${added.length} proyectos y ${o.pieces.length} piezas añadidos sin sustituir los actuales`,
  );
}
let backupInput06 = document.createElement("input");
backupInput06.type = "file";
backupInput06.accept = ".imagiplace-backup";
backupInput06.hidden = true;
document.body.append(backupInput06);
$("backup06").onclick = () => {
  dialog(
    "Copia de seguridad de ImagiPlace",
    `<p>Guarda todos los proyectos, variantes, progreso, regiones protegidas, originales y piezas reutilizables en un archivo comprimido. Guarda también los principales ajustes visuales, paneles, favoritos y controles. Los idiomas importados y el historial de deshacer permanecen en su entorno original.</p><div class="row"><button class="primary" id="makeBackup06">Descargar copia completa</button><button id="loadBackup06">Restaurar copia</button></div><p>Restaurar añade copias independientes. Nunca sustituye tus proyectos actuales. Para islas grandes espera a que termine la descarga.</p>`,
  );
  $("makeBackup06").onclick = () => {
    closeDialog();
    busy("Preparando copia de seguridad…", exportBackup06);
  };
  $("loadBackup06").onclick = () => {
    closeDialog();
    backupInput06.click();
  };
};
backupInput06.onchange = async () => {
  let file = backupInput06.files[0];
  backupInput06.value = "";
  if (!file) return;
  await busy("Comprobando copia…", async () => {
    let o = await decodeBackup06(file);
    if (
      confirm(
        `Añadir ${o.projects.length} proyectos y ${o.pieces.length} piezas a tu biblioteca? No se sustituirá nada.`,
      )
    ) {
      await mergeBackup06(o);
      if (
        Object.keys(o.settings11 || {}).length &&
        confirm(
          "La biblioteca ya se añadió. ¿Sustituir además los ajustes visuales, paneles, favoritos y controles actuales por los de esta copia? Puedes cancelar para mantener los tuyos.",
        )
      ) {
        applyPrefs11(o.settings11);
        notice(
          "Ajustes transferidos. Vuelve a abrir el archivo para aplicarlos.",
        );
      }
    }
  });
};

// Backup v1 remains readable by the earlier loader. Only UI preferences on this
// allow-list can be transferred. Never import tab IDs, file paths or contexts.
const prefNames11 = [
  "imagi.appearance09",
  "imagi.bounds11",
  "imagi.pointer12",
  "imagi.colors12",
  "imagi.controls09",
  "imagi.favorites095",
  "imagi.guide096",
  "imagi.guideSlice098",
  "imagi.guideSupport097",
  "imagi.lastShape094",
  "imagi.motion096",
  "imagi.render094",
  "imagi.resourceLang095",
  "imagi.shapes094",
  "imagiplace.panels.v2",
  "imagiplace.performance",
];
function backupPrefs11() {
  const values = {};
  for (const k of prefNames11)
    try {
      const raw = localStorage.getItem(k);
      if (raw !== null) values[k] = JSON.parse(raw);
    } catch {}
  return values;
}
function validPrefs11(values) {
  const result = {};
  if (!values || typeof values !== "object") return result;
  // Only scalar UI values and safe, bounded structures. No arbitrary language packs.
  const safe = (o, n = 0) =>
    n < 7 &&
    (typeof o === "boolean" ||
      (Number.isFinite(o) && Math.abs(o) <= 32000000) ||
      (typeof o === "string" && /^[a-zA-Z0-9#.+:_ -]{0,120}$/.test(o)) ||
      (!!o &&
        typeof o === "object" &&
        Object.entries(o).every(
          ([k, v]) =>
            /^[a-zA-Z0-9_-]{1,70}$/.test(k) &&
            !["__proto__", "constructor", "prototype"].includes(k) &&
            safe(v, n + 1),
        )));
  for (const k of prefNames11) {
    const v = values[k];
    if (!safe(v)) continue;
    if (k === "imagi.favorites095") {
      if (
        !Array.isArray(v) ||
        v.some(
          (s) => typeof s !== "string" || !/^minecraft:[a-z0-9_]+$/.test(s),
        )
      )
        continue;
    } else if (k === "imagi.guideSlice098") {
      if (typeof v !== "boolean") continue;
    } else if (k === "imagi.render094") {
      if (![0, 1, 2, 3].includes(v)) continue;
    } else if (
      k === "imagi.lastShape094" ||
      k === "imagi.motion096" ||
      k === "imagi.resourceLang095"
    ) {
      if (typeof v !== "string") continue;
    } else if (!v || typeof v !== "object" || Array.isArray(v)) continue;
    if (
      k === "imagi.controls09" &&
      Object.values(v).some((s) => typeof s !== "string")
    )
      continue;
    if (
      k === "imagiplace.panels.v2" &&
      Object.values(v).some(
        (o) =>
          !o ||
          typeof o !== "object" ||
          Object.values(o).some((el) => !el || typeof el !== "object"),
      )
    )
      continue;
    if (
      k === "imagi.bounds11" &&
      (!["always", "off", "selection"].includes(v.show) ||
        !Number.isFinite(v.width) ||
        v.width < 0.5 ||
        v.width > 5 ||
        !Number.isFinite(v.opacity) ||
        v.opacity < 0 ||
        v.opacity > 100)
    )
      continue;
    result[k] = v;
  }
  return result;
}
function applyPrefs11(values) {
  const stash = [];
  try {
    for (const [k, v] of Object.entries(validPrefs11(values))) {
      stash.push([k, localStorage.getItem(k)]);
      localStorage.setItem(k, JSON.stringify(v));
    }
  } catch (e) {
    for (let [k, v] of stash.reverse())
      try {
        if (v === null) localStorage.removeItem(k);
        else localStorage.setItem(k, v);
      } catch {}
    throw Error(
      "Biblioteca restaurada. No se pudieron transferir los ajustes.",
    );
  }
  return stash.length;
}
