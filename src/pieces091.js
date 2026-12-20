// Piece workshop, explicit placement and opt-in, revisioned links. No automatic world writes.
const pieceBy091 = (id) => pieces.find((p) => p.id === id);
const pieceOffset091 = (p) => p.offset || [0, 0, 0];
const xyzKey091 = (p) => p.join(",");
const sameState091 = (a, b) =>
  !!a &&
  !!b &&
  ((isAir(a.Name) && isAir(b.Name)) || stateKey(a) === stateKey(b));
const inside091 = (w, p) =>
  p.every((v, k) => Number.isInteger(v) && v >= 0 && v < w.size[k]);
const idx091 = (w, p) =>
  inside091(w, p) ? p[0] + w.size[0] * (p[2] + w.size[2] * p[1]) : -1;
const local091 = (w, p) => p.map((v, k) => v - (w.min?.[k] || 0));
const absolute091 = (w, p) => p.map((v, k) => v + (w.min?.[k] || 0));
const stateAt091 = (w, p) => {
  let i = idx091(w, p);
  return i < 0 ? null : w.palette[w.grid[i]];
};
function pieceWorld091(p) {
  let w = makeWorld(p.size.slice()),
    ids = new Map([[stateKey(AIR), 0]]);
  if (p.farm) w.farm = validateFarm11(p.farm, p.size);
  w.min = pieceOffset091(p).slice();
  for (let [x, y, z, s] of p.blocks) {
    let i = idx091(w, [x, y, z]);
    if (i < 0 || !s?.Name)
      throw Error("La pieza contiene coordenadas o estados inválidos");
    if (isAir(s.Name)) continue;
    let k = stateKey(s);
    if (!ids.has(k)) {
      if (w.palette.length >= 65535)
        throw Error("Demasiados estados en la pieza");
      ids.set(k, w.palette.length);
      w.palette.push(structuredClone(s));
    }
    w.grid[i] = ids.get(k);
  }
  w.total = w.grid.reduce((n, id) => n + !!id, 0);
  return w;
}
function pieceData091(w) {
  let [W, H, D] = w.size,
    blocks = [];
  for (let i = 0; i < w.grid.length; i++) {
    let s = w.palette[w.grid[i]];
    if (!s || isAir(s.Name)) continue;
    blocks.push([
      i % W,
      Math.floor(i / (W * D)),
      Math.floor(i / W) % D,
      structuredClone(s),
    ]);
  }
  return {
    farm: structuredClone(w.farm),
    size: w.size.slice(),
    offset: (w.min || [0, 0, 0]).slice(),
    blocks,
  };
}
function initPiece091(p) {
  p.id ||= uid();
  p.revision ??= 1;
  p.links ??= [];
  p.offset ??= [0, 0, 0];
  return p;
}
async function persistPieces091() {
  await dbSet("pieces", pieces);
}
// Thumbnails use a small sampled voxel surface, without allocating another WebGL renderer.
function thumb091(cv, p) {
  let c = cv.getContext("2d"),
    [W, H, D] = p.size,
    step = Math.max(1, Math.ceil(Math.max(W, H, D) / 28)),
    cells = new Map();
  for (let [x, y, z, s] of p.blocks) {
    let q = [Math.floor(x / step), Math.floor(y / step), Math.floor(z / step)];
    cells.set(xyzKey091(q), [...q, s]);
  }
  let a = [...cells.values()].sort(
    (a, b) => a[0] + a[2] + a[1] - (b[0] + b[2] + b[1]) || a[1] - b[1],
  );
  let scale = Math.min(
      150 / (Math.ceil(W / step) + Math.ceil(D / step)),
      100 /
        (Math.ceil(H / step) + (Math.ceil(W / step) + Math.ceil(D / step)) / 2),
    ),
    ox = 90 - (((W - D) / step) * scale) / 2,
    oy = 108 - (((W + D) / step) * scale) / 4;
  let color = (s) => {
    let n = s.Name;
    if (/grass|leaves|moss/.test(n)) return "#729257";
    if (/quartz|white|calcite/.test(n)) return "#e0ded2";
    if (/red|brick|copper/.test(n)) return "#a66e5e";
    if (/wood|log|planks|dirt/.test(n)) return "#9a805d";
    if (/water|blue/.test(n)) return "#638aa8";
    return "#9ba4a5";
  };
  for (let [x, y, z, s] of a) {
    let px = ox + (x - z) * scale,
      py = oy + ((x + z) * scale) / 2 - y * scale,
      fill = color(s);
    for (let [pts, shade] of [
      [
        [
          [0, 0],
          [1, -0.5],
          [2, 0],
          [1, 0.5],
        ],
        0,
      ],
      [
        [
          [0, 0],
          [1, 0.5],
          [1, 1.5],
          [0, 1],
        ],
        0.36,
      ],
      [
        [
          [1, 0.5],
          [2, 0],
          [2, 1],
          [1, 1.5],
        ],
        0.19,
      ],
    ]) {
      c.beginPath();
      pts.forEach(([u, v], i) =>
        i
          ? c.lineTo(px + u * scale, py + v * scale)
          : c.moveTo(px + u * scale, py + v * scale),
      );
      c.closePath();
      c.fillStyle = fill;
      c.fill();
      if (shade) {
        c.fillStyle = `rgba(0,0,0,${shade})`;
        c.fill();
      }
    }
  }
}
async function openWorkshop091(p) {
  if (!assetReady) throw Error("Espera a que se carguen los recursos");
  initPiece091(p);
  if (project?.pieceWorkshop === p.id) {
    closeDialog();
    return;
  }
  if (project) await saveCurrent();
  let draft = p.draftId && (await dbGet("project:" + p.draftId));
  if (!draft) {
    draft = {
      id: uid(),
      pieceWorkshop: p.id,
      name: p.name,
      active: 0,
      progress: [],
      variants: [{ name: "Taller", data: pieceWorld091(p), progress: [] }],
      original: null,
    };
    p.draftId = draft.id;
    await persistPieces091();
  }
  closeDialog();
  await openProject(draft);
  setTool("place");
  notice(
    "Taller: los cambios se guardan como borrador; publica la pieza cuando esté lista",
  );
}
async function publishPiece091() {
  let p = pieceBy091(project?.pieceWorkshop);
  if (!p) throw Error("La pieza original ya no está en la biblioteca");
  let d = pieceData091(world);
  if (!d.blocks.length && !confirm("La pieza está vacía. ¿Publicarla así?"))
    return;
  await saveCurrent();
  let changed =
    JSON.stringify([p.size, pieceOffset091(p), p.blocks, p.farm]) !==
    JSON.stringify([d.size, d.offset, d.blocks, d.farm]);
  Object.assign(p, d, {
    name: project.name,
    revision: (p.revision || 1) + (changed ? 1 : 0),
    thumb: project.thumb || null,
  });
  await persistPieces091();
  notice(
    "Pieza guardada en biblioteca · versión " +
      p.revision +
      " · la isla no se ha modificado",
  );
  refresh();
}
function workshopCard091(p, inside) {
  initPiece091(p);
  let el = document.createElement("article");
  el.className = "project-card piece-card091";
  el.innerHTML = `<div class="preview"><canvas width="180" height="128"></canvas></div><h3>${esc(p.name)}</h3><small>${p.size.join(" × ")} · ${fmt(p.blocks.length)} bloques · v${p.revision}</small><small>${p.links.length ? `${p.links.length} vínculo(s) · ${p.links.filter((l) => l.revision !== p.revision).length} por revisar` : "Sin vínculos"}</small><div class="actions"><button data-editpiece>Editar</button>${inside ? "<button data-insertpiece>Insertar</button>" : ""}<button data-linkpiece>Vínculos</button><button data-pieceopts title="Más acciones">⋯</button></div>`;
  thumb091(el.querySelector("canvas"), p);
  el.querySelector("[data-editpiece]").onclick = () =>
    busy("Abriendo taller…", () => openWorkshop091(p));
  if (inside)
    el.querySelector("[data-insertpiece]").onclick = () => startInsert091(p);
  el.querySelector("[data-linkpiece]").onclick = () => linksDialog091(p);
  el.querySelector("[data-pieceopts]").onclick = () => pieceOptions091(p);
  return el;
}
function pieceOptions091(p) {
  dialog(
    p.name,
    `<div class="row"><button id="renamePiece091">Renombrar</button><button id="duplicatePiece091">Duplicar</button><button id="exportPiece091">Exportar .litematic</button><button id="deletePiece091" class="danger-button">Eliminar de biblioteca</button></div>`,
  );
  $("renamePiece091").onclick = () =>
    busy("Renombrando…", async () => {
      let n = prompt("Nombre", p.name)?.trim();
      if (!n) return;
      p.name = n;
      if (p.draftId) {
        if (project?.id === p.draftId) {
          project.name = n;
          await saveCurrent();
          refresh();
        } else {
          let draft = await dbGet("project:" + p.draftId);
          if (draft) {
            draft.name = n;
            await dbSet("project:" + draft.id, draft);
            let m = projects.find((x) => x.id === draft.id);
            if (m) m.name = n;
            await dbSet("projects", projects);
          }
        }
      }
      await persistPieces091();
      closeDialog();
      renderHome();
    });
  $("duplicatePiece091").onclick = () =>
    busy("Duplicando…", async () => {
      pieces.push({
        ...structuredClone(p),
        id: uid(),
        name: p.name + " · copia",
        revision: 1,
        links: [],
        draftId: null,
      });
      await persistPieces091();
      closeDialog();
      renderHome();
    });
  $("exportPiece091").onclick = () =>
    busy("Exportando pieza…", () =>
      exportLitematic(pieceWorld091(p), {
        name: p.name,
        active: 0,
        original: null,
      }),
    );
  $("deletePiece091").onclick = () =>
    busy("Eliminando…", async () => {
      if (
        !confirm(
          "Eliminar la pieza y sus vínculos de la biblioteca? Las construcciones colocadas y el borrador del taller no se borrarán.",
        )
      )
        return;
      if (p.draftId) {
        if (project?.id === p.draftId) {
          delete project.pieceWorkshop;
          await saveCurrent();
        } else {
          let d = await dbGet("project:" + p.draftId);
          if (d) {
            delete d.pieceWorkshop;
            await dbSet("project:" + d.id, d);
            let m = projects.find((x) => x.id === d.id);
            if (m) delete m.pieceWorkshop;
            await dbSet("projects", projects);
          }
        }
      }
      pieces = pieces.filter((x) => x.id !== p.id);
      await persistPieces091();
      closeDialog();
      renderHome();
      refresh();
    });
}
function newPiece091() {
  dialog(
    "Nueva pieza",
    `<label class="field">Nombre<input id="pieceName091" value="Nueva pieza"></label>${dimsFields([24, 24, 24])}<button class="primary" id="createPiece091">Abrir taller</button>`,
  );
  $("createPiece091").onclick = () =>
    busy("Creando pieza…", async () => {
      let w = makeWorld(readDims()),
        p = initPiece091({
          id: uid(),
          name: $("pieceName091").value.trim() || "Nueva pieza",
          ...pieceData091(w),
        });
      pieces.push(p);
      await persistPieces091();
      await openWorkshop091(p);
    });
}
const importPiece091 = document.createElement("input");
importPiece091.type = "file";
importPiece091.accept = ".litematic";
importPiece091.hidden = true;
document.body.append(importPiece091);
importPiece091.onchange = () => {
  let f = importPiece091.files[0];
  importPiece091.value = "";
  if (!f) return;
  busy("Importando pieza…", async () => {
    let { w, name } = await importLitematic(f);
    let p = initPiece091({
      id: uid(),
      name,
      ...pieceData091(w),
      offset: [0, 0, 0],
    });
    pieces.push(p);
    await persistPieces091();
    await openWorkshop091(p);
  });
};
function library091() {
  dialog(
    "Taller de piezas",
    '<div class="row"><button id="newPieceDlg091" class="primary">＋ Nueva pieza</button><button id="importPieceDlg091">Importar .litematic</button><button id="extractPieceDlg091">Extraer selección</button></div><div class="projects piece-grid091" id="pieceGrid091"></div>',
  );
  $("newPieceDlg091").onclick = newPiece091;
  $("importPieceDlg091").onclick = () => importPiece091.click();
  $("extractPieceDlg091").disabled =
    !world || mode !== "edit" || (!selection && !blockSelection08());
  $("extractPieceDlg091").onclick = extractDialog091;
  for (let p of pieces)
    $("pieceGrid091").append(workshopCard091(p, !!world && mode === "edit"));
  if (!pieces.length)
    $("pieceGrid091").textContent =
      "Todavía no hay piezas. Crea una o extrae una construcción de un proyecto.";
}
$("piecesBtn").onclick = library091;
$("newPieceHome091").onclick = newPiece091;
$("importPieceHome091").onclick = () => importPiece091.click();
const homeBase091 = renderHome;
renderHome = function () {
  homeBase091();
  $("homePieces").replaceChildren();
  for (let p of pieces) $("homePieces").append(workshopCard091(p, false));
  if (!pieces.length)
    $("homePieces").textContent =
      "Extrae una construcción o crea una pieza desde cero.";
};
$("projectSearch").oninput = renderHome;
const refreshBase091 = refresh;
refresh = function () {
  refreshBase091();
  let p = pieceBy091(project?.pieceWorkshop);
  $("publishPiece091").hidden = !p;
  $("pieceLinks091").hidden = !p;
  if (p) $("crumb").textContent = "Taller de piezas";
};
$("publishPiece091").onclick = () => busy("Guardando pieza…", publishPiece091);
$("pieceLinks091").onclick = () => {
  let p = pieceBy091(project?.pieceWorkshop);
  if (p) linksDialog091(p);
};
function variantId091(p) {
  let v = p.variants[p.active];
  return (v.linkId091 ||= uid());
}
function createLink091(
  p,
  anchor,
  rows,
  frame = p.size,
  turn = 0,
  mirror = null,
) {
  let l = {
    id: uid(),
    projectId: project.id,
    variantId: variantId091(project),
    projectName: project.name,
    variantName: project.variants[project.active].name,
    anchor: absolute091(world, anchor),
    offset: pieceOffset091(p).slice(),
    frame: frame.slice(),
    turn,
    mirror,
    revision: p.revision,
    baseline: rows.map((r) => structuredClone(r)),
  };
  p.links.push(l);
  return l;
}
function extractData091(w, bounds, selected = null) {
  let [lo, hi] = bounds,
    blocks = [];
  let add = (i) => {
    let st = w.palette[w.grid[i]];
    if (st && !isAir(st.Name))
      blocks.push([...coords(i).map((v, k) => v - lo[k]), structuredClone(st)]);
  };
  if (selected) {
    for (let i of selected) add(i);
  } else {
    for (let y = lo[1]; y <= hi[1]; y++)
      for (let z = lo[2]; z <= hi[2]; z++)
        for (let x = lo[0]; x <= hi[0]; x++) {
          let i = idx091(w, [x, y, z]);
          if (i >= 0) add(i);
        }
  }
  return {
    size: hi.map((v, k) => v - lo[k] + 1),
    blocks,
    farm: extractFarm11(w, bounds, selected),
  };
}
function extractDialog091() {
  if (!world || mode !== "edit" || (!selection && !blockSelection08()))
    return notice("Selecciona una región o bloques primero");
  let exact = blockSelection08(),
    bounds = (exact ? selectionBounds08() : selection).map((a) => a.slice()),
    data = extractData091(world, bounds, exact ? blockSet08 : null);
  if (!data?.blocks.length && !data.farm?.entities.length)
    return notice("Selección vacía");
  let source = world;
  dialog(
    "Extraer construcción",
    `<p>${fmt(data.blocks.length)} bloques · ${data.size.join(" × ")}. Se conserva su posición y no se elimina nada de este proyecto.</p><label class="field">Nombre<input id="extractName091" value="Pieza ${pieces.length + 1}"></label><label class="field"><span><input type="checkbox" id="extractLink091"> Vincular con este proyecto y variante</span></label><div class="row"><button class="primary" id="extractOpen091">Guardar y abrir taller</button><button id="extractSave091">Solo guardar</button></div>`,
  );
  for (let [id, open] of [
    ["extractOpen091", true],
    ["extractSave091", false],
  ])
    $(id).onclick = () =>
      busy("Extrayendo…", async () => {
        if (world !== source) throw Error("El proyecto cambió");
        let p = initPiece091({
          id: uid(),
          name: $("extractName091").value.trim() || "Pieza",
          ...data,
        });
        if ($("extractLink091").checked) {
          if (project.pieceWorkshop)
            throw Error("Vincula desde un proyecto, no desde otro taller");
          let rows = data.blocks.map(([x, y, z, s]) => [
            ...absolute091(world, [
              bounds[0][0] + x,
              bounds[0][1] + y,
              bounds[0][2] + z,
            ]),
            s,
          ]);
          createLink091(p, bounds[0], rows);
          await saveCurrent();
        }
        pieces.push(p);
        await persistPieces091();
        closeDialog();
        if (open) await openWorkshop091(p);
        else notice("Pieza guardada sin modificar el proyecto");
      });
}
const moreBase091 = $("moreSel06").onclick;
$("moreSel06").onclick = () => {
  moreBase091();
  if ($("savePiece")) {
    $("savePiece").textContent = "Extraer pieza";
    $("savePiece").onclick = extractDialog091;
  }
};
const exactBase091 = exactPiece08;
exactPiece08 = function (copy) {
  if (copy) return exactBase091(true);
  return extractDialog091();
};
// Transform around a fixed placement frame; cropping the workshop preserves its origin offset.
function mapLink091(p, l) {
  let [W, , D] = l.frame,
    offset = pieceOffset091(p),
    out = new Map();
  for (let [x, y, z, s] of p.blocks) {
    x += offset[0] - l.offset[0];
    y += offset[1] - l.offset[1];
    z += offset[2] - l.offset[2];
    if (l.mirror === "x") x = W - 1 - x;
    if (l.mirror === "z") z = D - 1 - z;
    let q =
      l.turn === 1
        ? [D - 1 - z, y, x]
        : l.turn === 2
          ? [W - 1 - x, y, D - 1 - z]
          : l.turn === 3
            ? [z, y, W - 1 - x]
            : [x, y, z];
    q = q.map((v, k) => v + l.anchor[k]);
    out.set(xyzKey091(q), [...q, transformState09(s, l.turn, l.mirror)]);
  }
  return out;
}
function planLink091(w, p, l, policy = "update") {
  let desired = mapLink091(p, l),
    old = new Map(l.baseline.map((r) => [xyzKey091(r.slice(0, 3)), r])),
    changes = [],
    conflicts = [],
    keep = new Map(old);
  for (let k of new Set([...old.keys(), ...desired.keys()])) {
    let a = old.get(k),
      b = desired.get(k),
      row = b || a,
      abs = row.slice(0, 3),
      q = local091(w, abs),
      i = idx091(w, q),
      prev = a?.[3] || AIR,
      next = b?.[3] || AIR;
    if (a && b && sameState091(prev, next)) continue;
    if ((!b && policy !== "sync") || (a && b && policy === "add")) continue;
    let actual = stateAt091(w, q);
    if (i < 0 || protectedIndex05(w, i) || !sameState091(actual, prev)) {
      conflicts.push({
        q,
        reason:
          i < 0
            ? "fuera del espacio"
            : protectedIndex05(w, i)
              ? "protegido"
              : "cambió desde el último vínculo",
      });
      continue;
    }
    changes.push({ i, q, abs, old: prev, next });
    if (b) keep.set(k, b);
    else keep.delete(k);
  }
  return { changes, conflicts, keep, desired };
}
function placementPlan091(w, p, anchor) {
  let changes = [],
    conflicts = [],
    same = 0;
  for (let [x, y, z, s] of p.blocks) {
    let q = [x + anchor[0], y + anchor[1], z + anchor[2]],
      i = idx091(w, q);
    if (i < 0 || protectedIndex05(w, i)) {
      conflicts.push({ q, reason: i < 0 ? "fuera del espacio" : "protegido" });
      continue;
    }
    let old = w.palette[w.grid[i]];
    if (sameState091(old, s)) {
      same++;
      continue;
    }
    changes.push({ i, q, old, next: s });
  }
  return { changes, conflicts, same };
}
async function applyRows091(rows) {
  if (massPreview05)
    throw Error(
      "Cancela la vista previa de materiales antes de aplicar la pieza",
    );
  for (let r of rows) {
    if (
      !sameState091(stateAt091(world, r.q), r.old) ||
      protectedIndex05(world, r.i)
    )
      throw Error("El destino cambió; vuelve a revisar la colocación");
  }
  let edits = [],
    ids = new Map();
  for (let r of rows) {
    let k = stateKey(r.next);
    if (!ids.has(k)) ids.set(k, isAir(r.next.Name) ? 0 : await stateId(r.next));
    edits.push([r.i, ids.get(k)]);
  }
  if (edits.length) await apply09(edits);
}
let insertion091 = null;
function startInsert091(p) {
  if (!world || mode !== "edit")
    return notice("Abre un proyecto para insertar una pieza");
  initPiece091(p);
  insertion091 = {
    source: p.id,
    turn: 0,
    mirror: null,
    anchor: world.size.map((n, k) =>
      Math.max(0, Math.floor((n - p.size[k]) / 2)),
    ),
  };
  insertion091.anchor[1] = 0;
  selectedPiece = { ...p };
  clearBlocks08();
  selection = null;
  setTool("piece");
  closeDialog();
  placementDialog091(insertion091.anchor);
}
function placementDialog091(anchor) {
  if (!insertion091 || !world) return;
  let source = pieceBy091(insertion091.source);
  if (!source) return notice("No se encontró la pieza", true);
  let session = insertion091,
    w = world;
  session.anchor = anchor.slice();
  dialog(
    "Colocar · " + source.name,
    `<p>Elige la esquina de origen. El aire de una pieza no borra bloques del proyecto.</p><div class="cols">${["X", "Y", "Z"].map((n, k) => `<label class="field">${n}<input type="number" step="1" id="pasteCoord091${k}" value="${anchor[k]}"></label>`).join("")}</div><div class="row"><button id="rotPaste091">↻ Girar 90°</button><button id="flipPaste091">Reflejar X</button><button id="cursorPaste091">Elegir en el visor</button></div><p id="pasteInfo091"></p><label><input type="checkbox" id="overwritePaste091"> Permitir reemplazar bloques ocupados</label><label><input type="checkbox" id="linkPaste091" ${project.pieceWorkshop ? "disabled" : ""}> Vincular esta instancia a la pieza</label><div class="row"><button id="applyPaste091" class="primary">Colocar pieza</button><button id="cancelPaste091">Cancelar</button></div>`,
  );
  let read = () => [0, 1, 2].map((k) => Number($("pasteCoord091" + k).value));
  let calculate = () => {
    let p = transformPiece09(source, session.turn, session.mirror);
    selectedPiece = {
      ...p,
      id: source.id + ":" + session.turn + ":" + session.mirror,
    };
    let a = read(),
      plan = placementPlan091(w, p, a),
      occupied = plan.changes.filter((r) => !isAir(r.old.Name)).length;
    $("pasteInfo091").textContent =
      `${p.size.join(" × ")} · ${fmt(plan.changes.length)} cambios · ${fmt(occupied)} reemplazos · ${fmt(plan.conflicts.length)} fuera o protegidos · ${fmt(plan.same)} iguales${p.farm ? " · " + p.farm.entities.length + " referencias independientes (solo se vinculan bloques)" : ""}`;
    $("applyPaste091").disabled =
      plan.conflicts.length > 0 ||
      (occupied > 0 && !$("overwritePaste091").checked);
    hover = { place: a, hit: null };
    previewKey = "";
    requestPreview();
    redraw = true;
    return { p, a, plan, occupied };
  };
  for (let k = 0; k < 3; k++) $("pasteCoord091" + k).oninput = calculate;
  $("overwritePaste091").onchange = calculate;
  $("rotPaste091").onclick = () => {
    session.turn = (session.turn + 1) % 4;
    calculate();
  };
  $("flipPaste091").onclick = () => {
    session.mirror = session.mirror ? null : "x";
    calculate();
  };
  $("cursorPaste091").onclick = () => {
    session.anchor = read();
    closeDialog();
    setTool("piece");
    notice(
      "Haz clic en el lugar de destino. Puedes volver a las coordenadas desde las opciones.",
    );
  };
  $("cancelPaste091").onclick = () => {
    closeDialog();
    setTool("place");
  };
  $("applyPaste091").onclick = () =>
    busy("Colocando pieza…", async () => {
      if (world !== w || insertion091 !== session)
        throw Error("El proyecto cambió");
      let { p, a, plan, occupied } = calculate();
      if (
        plan.conflicts.length ||
        (occupied && !$("overwritePaste091").checked)
      )
        throw Error("Resuelve los límites, protecciones o reemplazos");
      let linked = $("linkPaste091").checked;
      closeDialog();
      await groupedFarm11(placeFarm11(p, a), () => applyRows091(plan.changes));
      if (linked) {
        let rows = p.blocks.map(([x, y, z]) => {
          let q = [a[0] + x, a[1] + y, a[2] + z];
          return [...absolute091(w, q), structuredClone(stateAt091(w, q))];
        });
        createLink091(
          source,
          a,
          rows,
          source.size,
          session.turn,
          session.mirror,
        );
        await saveCurrent();
        await persistPieces091();
      } else await saveCurrent();
      setTool("place");
      notice("Pieza colocada" + (linked ? " y vinculada" : ""));
    });
  calculate();
}
const setToolBase091 = setTool;
setTool = function (t) {
  if (t !== "piece") {
    insertion091 = null;
    if (hover && !hover.hit) hover = null;
  }
  setToolBase091(t);
  if (t === "piece" && insertion091) {
    $("toolOptions").innerHTML =
      '<small>Colocación de pieza</small><button class="wide" id="coordsPaste091">Coordenadas / girar</button><button class="wide" id="cancelToolPaste091">Cancelar</button>';
    $("coordsPaste091").onclick = () => placementDialog091(insertion091.anchor);
    $("cancelToolPaste091").onclick = () => setTool("place");
  }
};
const editBase091 = editAt;
editAt = async function (hit) {
  if (tool !== "piece" || !insertion091) return editBase091(hit);
  if (editing) return;
  let anchor = hit?.place || hit?.hit || insertion091.anchor;
  placementDialog091(anchor);
};
const openBase091 = openProject;
openProject = async function (...args) {
  insertion091 = null;
  return openBase091(...args);
};
// Links are updated only from a reviewed, explicitly opened project/variant.
function linksDialog091(p) {
  initPiece091(p);
  dialog(
    "Vínculos · " + p.name,
    `<p>Los cambios del taller no se aplican solos. Elige una instancia para revisar sus diferencias.</p><div id="linksList091" class="scroll-list"></div>`,
  );
  let list = $("linksList091");
  if (!p.links.length)
    list.textContent =
      "Esta pieza es independiente. Puedes vincularla al extraerla o al insertarla.";
  for (let l of p.links) {
    let e = document.createElement("div");
    e.className = "mat";
    e.innerHTML = `<div class="matname"><strong>${esc(l.projectName)} · ${esc(l.variantName)}</strong><small>Origen ${l.anchor.join(" / ")} · v${l.revision} / v${p.revision}${l.revision === p.revision ? "" : " · revisar"}</small></div><button data-review>Revisar</button><button data-unlink title="Desvincular">×</button>`;
    e.querySelector("[data-review]").onclick = () =>
      busy("Abriendo destino…", async () => {
        if (project) await saveCurrent();
        let dest = await dbGet("project:" + l.projectId);
        if (!dest || !projects.some((x) => x.id === l.projectId))
          throw Error("El proyecto vinculado ya no existe");
        let i = dest.variants.findIndex((v) => v.linkId091 === l.variantId);
        if (i < 0) throw Error("La variante vinculada ya no existe");
        if (project?.id !== dest.id || project.active !== i) {
          dest.active = i;
          closeDialog();
          await openProject(dest);
        }
        reviewLink091(p, l);
      });
    e.querySelector("[data-unlink]").onclick = () =>
      busy("Desvinculando…", async () => {
        if (
          !confirm("Desvincular esta instancia? No se borrará ningún bloque.")
        )
          return;
        p.links = p.links.filter((x) => x.id !== l.id);
        await persistPieces091();
        linksDialog091(p);
      });
    list.append(e);
  }
}
function reviewLink091(p, l) {
  let w = world;
  dialog(
    "Actualizar · " + p.name,
    `<p>Destino: ${esc(project.name)} · ${esc(project.variants[project.active].name)}. Los cambios manuales y regiones protegidas no se sobrescriben.</p><label class="field">Modo<select id="linkPolicy091"><option value="update">Añadir y reemplazar (conservar bloques retirados)</option><option value="add">Solo añadir</option><option value="sync">Sincronizar también eliminaciones</option></select></label><div id="linkSummary091"></div><canvas id="linkMap091" width="440" height="210"></canvas><div class="row"><button id="linkApply091" class="primary">Aplicar cambios revisados</button><button id="linkBack091">Volver</button></div>`,
  );
  let draw = () => {
    let plan = planLink091(w, p, l, $("linkPolicy091").value),
      adds = plan.changes.filter((r) => isAir(r.old.Name)).length,
      del = plan.changes.filter((r) => isAir(r.next.Name)).length;
    $("linkSummary091").textContent =
      `${fmt(adds)} añadidos · ${fmt(plan.changes.length - adds - del)} reemplazos · ${fmt(del)} eliminaciones · ${fmt(plan.conflicts.length)} conflictos omitidos` +
      (plan.conflicts.length
        ? " · " +
          plan.conflicts
            .slice(0, 3)
            .map((x) => x.q.join("/") + " " + x.reason)
            .join("; ")
        : "");
    $("linkApply091").disabled = !plan.changes.length;
    let c = $("linkMap091").getContext("2d"),
      pts = [...plan.changes, ...plan.conflicts];
    c.fillStyle = "#192025";
    c.fillRect(0, 0, 440, 210);
    if (pts.length) {
      let lo = [Infinity, Infinity],
        hi = [-Infinity, -Infinity];
      for (let { q } of pts) {
        lo[0] = Math.min(lo[0], q[0]);
        lo[1] = Math.min(lo[1], q[2]);
        hi[0] = Math.max(hi[0], q[0]);
        hi[1] = Math.max(hi[1], q[2]);
      }
      let scale = Math.min(
        410 / (hi[0] - lo[0] + 1),
        180 / (hi[1] - lo[1] + 1),
      );
      for (let r of pts) {
        c.fillStyle = r.reason
          ? "#e7bc65"
          : isAir(r.next.Name)
            ? "#e05b68"
            : isAir(r.old.Name)
              ? "#20bfa9"
              : "#6195ea";
        c.fillRect(
          15 + (r.q[0] - lo[0]) * scale,
          15 + (r.q[2] - lo[1]) * scale,
          Math.max(1, scale),
          Math.max(1, scale),
        );
      }
    }
    return plan;
  };
  $("linkPolicy091").onchange = draw;
  $("linkBack091").onclick = () => linksDialog091(p);
  $("linkApply091").onclick = () =>
    busy("Actualizando vínculo…", async () => {
      if (
        world !== w ||
        project.id !== l.projectId ||
        project.variants[project.active].linkId091 !== l.variantId
      )
        throw Error("El destino cambió");
      let plan = draw();
      if (!plan.changes.length) return;
      if (
        !confirm(
          "Aplicar " +
            fmt(plan.changes.length) +
            " cambios? Se omitirán " +
            fmt(plan.conflicts.length) +
            " conflictos.",
        )
      )
        return;
      closeDialog();
      await applyRows091(plan.changes);
      for (let r of plan.changes) {
        let k = xyzKey091(r.abs),
          actual = stateAt091(w, r.q);
        if (actual && !isAir(actual.Name))
          plan.keep.set(k, [...r.abs, structuredClone(actual)]);
        else plan.keep.delete(k);
      }
      l.baseline = [...plan.keep.values()];
      l.variantId = variantId091(project);
      l.variantName = project.variants[project.active].name;
      let pending = planLink091(w, p, l, "sync");
      if (!pending.changes.length && !pending.conflicts.length)
        l.revision = p.revision;
      await saveCurrent();
      await persistPieces091();
      notice(
        "Actualización aplicada. " +
          fmt(plan.conflicts.length) +
          " conflictos conservados.",
      );
    });
  draw();
}
