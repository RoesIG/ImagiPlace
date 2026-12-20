"use strict";
// Dimensions in blocks, anchored at the centre of the feet. These are planning references.
function types11() {
  return {
    villager: ["Aldeano", 0.6, 1.95],
    zombie: ["Zombi", 0.6, 1.95],
    pillager: ["Saqueador", 0.6, 1.95],
    iron_golem: ["Gólem de hierro", 1.4, 2.7],
    cow: ["Vaca", 0.9, 1.4],
    sheep: ["Oveja", 0.9, 1.3],
    pig: ["Cerdo", 0.9, 0.9],
    chicken: ["Gallina", 0.4, 0.7],
    minecart: ["Vagoneta", 0.98, 0.7],
    hopper_minecart: ["Vagoneta con tolva", 0.98, 0.7],
    afk: ["Posición AFK", 0.6, 1.8],
  };
}
function blankFarm11() {
  return { edition: "java", version: "26.4", entities: [] };
}
function validateFarm11(f, size, base = null, authorization = null) {
  const patch = !!base,
    types = types11(),
    err = (m) => {
      throw Error("Granjas · " + m);
    };
  function fields(obj, keys) {
    if (!obj || Array.isArray(obj) || typeof obj !== "object")
      err("Se esperaba un objeto");
    for (let k of Object.keys(obj))
      if (!keys.includes(k)) err("Campo desconocido " + k);
  }
  fields(f, [
    "edition",
    "version",
    "entities",
    ...(patch ? ["remove"] : ["steps", "conditions"]),
  ]);
  if (f.edition !== "java" || f.version !== "26.4")
    err('Usa edition "java" y version "26.4"');
  for (const k of ["steps", "conditions"])
    if (
      k in f &&
      (!Array.isArray(f[k]) ||
        f[k].length > 100 ||
        f[k].some((s) => typeof s !== "string" || !s.trim() || s.length > 500))
    )
      err(k + " admite hasta 100 textos de 1–500 caracteres");
  if (!Array.isArray(f.entities) || f.entities.length > 512)
    err("entities debe ser una lista de hasta 512 referencias");
  if ("remove" in f && (!Array.isArray(f.remove) || f.remove.length > 512))
    err("remove debe ser una lista de IDs");
  if (
    patch &&
    (!authorization || authorization.readOnly || !authorization.bounds)
  )
    err("Se requiere una zona autorizada");
  const current = new Map((base?.farm?.entities || []).map((e) => [e.id, e])),
    seen = new Set();
  function check(e) {
    if (!patch) return;
    const p = e.pos.map(Math.floor),
      i = p[0] + size[0] * (p[2] + p[1] * size[2]);
    if (
      !inBounds09(p, authorization.bounds) ||
      (authorization.set && !authorization.set.has(i)) ||
      protectedIndex05(base, i)
    )
      err("Origen o destino fuera de la zona autorizada o protegido · " + e.id);
  }
  for (const id of f.remove || []) {
    if (!current.has(id) || seen.has(id))
      err("Referencia inexistente o duplicada en remove");
    check(current.get(id));
    seen.add(id);
    current.delete(id);
  }
  for (let e of f.entities) {
    fields(e, ["id", "type", "pos", "yaw", "note"]);
    if (
      typeof e.id !== "string" ||
      !/^[A-Za-z][A-Za-z0-9_-]{0,47}$/.test(e.id) ||
      seen.has(e.id)
    )
      err("ID inválido o repetido · " + e.id);
    seen.add(e.id);
    if (typeof e.type !== "string" || !Object.hasOwn(types, e.type))
      err("Tipo desconocido · " + e.id);
    if (
      !Array.isArray(e.pos) ||
      e.pos.length !== 3 ||
      e.pos.some((v, k) => !Number.isFinite(v) || v < 0 || v >= size[k])
    )
      err("Pies fuera de los límites · " + e.id);
    if (!Number.isFinite(e.yaw) || e.yaw < 0 || e.yaw >= 360)
      err("yaw debe estar entre 0 y menos de 360 · " + e.id);
    if ("note" in e && (typeof e.note !== "string" || e.note.length > 320))
      err("Nota inválida · " + e.id);
    if (current.has(e.id)) check(current.get(e.id));
    check(e);
    current.set(e.id, e);
  }
  if (current.size > 512) err("Máximo de 512 referencias por variante");
  if (patch && !base.farm && !current.size) return undefined;
  const out = structuredClone(patch ? base.farm || blankFarm11() : f);
  out.entities = structuredClone([...current.values()]);
  return out;
}
function farmSchema11(patch) {
  const id = { type: "string", pattern: "^[A-Za-z][A-Za-z0-9_-]{0,47}$" },
    texts = {
      type: "array",
      maxItems: 100,
      items: { type: "string", pattern: "\\S", maxLength: 500 },
    };
  return {
    type: "object",
    additionalProperties: false,
    required: ["edition", "version", "entities"],
    properties: {
      edition: { const: "java" },
      version: { const: "26.4" },
      entities: {
        type: "array",
        maxItems: 512,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["id", "type", "pos", "yaw"],
          properties: {
            id,
            type: { enum: Object.keys(types11()) },
            pos: {
              type: "array",
              minItems: 3,
              maxItems: 3,
              items: { type: "number", minimum: 0 },
            },
            yaw: { type: "number", minimum: 0, exclusiveMaximum: 360 },
            note: { type: "string", maxLength: 320 },
          },
        },
      },
      ...(patch
        ? {
            remove: {
              type: "array",
              maxItems: 512,
              uniqueItems: true,
              items: id,
            },
          }
        : { steps: texts, conditions: texts }),
    },
  };
}
function contextFarm11(w, a) {
  if (!w.farm || a.readOnly) return {};
  const set = authSet09(a);
  return {
    farm: {
      ...blankFarm11(),
      entities: w.farm.entities.filter((e) => {
        const p = e.pos.map(Math.floor),
          i = p[0] + w.size[0] * (p[2] + p[1] * w.size[2]);
        return (
          inBounds09(p, a.bounds) &&
          (!set || set.has(i)) &&
          !protectedIndex05(w, i)
        );
      }),
    },
  };
}
function farmDelta11(before, after) {
  const rows = [],
    old = new Map((before?.entities || []).map((e) => [e.id, e]));
  for (const e of after?.entities || []) {
    const a = old.get(e.id);
    if (JSON.stringify(a) !== JSON.stringify(e)) rows.push([a, e]);
    old.delete(e.id);
  }
  for (const a of old.values()) rows.push([a, null]);
  return rows;
}
function farmReview11(before, after) {
  if (!after && !before) return "";
  const delta = farmDelta11(before, after),
    describe = (e) =>
      types11()[e.type][0] +
      " [" +
      e.pos.join(", ") +
      "] · " +
      e.yaw +
      "°" +
      (e.note ? " · " + e.note : "");
  return `<details open class="farmReview11"><summary>Granjas · ${delta.length} referencias modificadas · Java 26.4</summary><div>${delta.map(([a, b]) => "<p><b>" + esc((b || a).id) + "</b> " + esc(a ? (b ? describe(a) + " → " + describe(b) : "Quitar " + describe(a)) : "Añadir " + describe(b)) + "</p>").join("")}
 ${[...(after?.conditions || []), ...(after?.steps || [])].map((s) => "<p>" + esc(s) + "</p>").join("")}</div><small>Se guardan en el proyecto. Verifica la granja en Minecraft.</small></details>`;
}
function extractFarm11(w, bounds, selected = null) {
  if (!w.farm) return undefined;
  const entities = w.farm.entities
    .filter((e) => {
      const p = e.pos.map(Math.floor);
      return inBounds09(p, bounds) && (!selected || selected.has(idx091(w, p)));
    })
    .map((e) => ({ ...e, pos: e.pos.map((n, k) => n - bounds[0][k]) }));
  return entities.length ? { ...blankFarm11(), entities } : undefined;
}
function transformPiece09(piece, turn = 0, mirror = null) {
  const out = transformBlocks11(piece, turn, mirror);
  if (piece.farm) {
    const entities = piece.farm.entities.map((e) => {
      let [x, y, z] = e.pos,
        [w, , d] = piece.size,
        yaw = e.yaw;
      // Keep a mark exactly on the outside edge in the last voxel.
      const flip = (n, v) => Math.min(n - 1e-7, n - v);
      if (mirror === "x") {
        x = flip(w, x);
        yaw = -yaw;
      }
      if (mirror === "z") {
        z = flip(d, z);
        yaw = 180 - yaw;
      }
      for (let k = 0; k < turn; k++) {
        [x, z] = [flip(d, z), x];
        [w, d] = [d, w];
        yaw += 90;
      }
      return { ...e, pos: [x, y, z], yaw: (yaw + 720) % 360 };
    });
    out.farm = validateFarm11({ ...piece.farm, entities }, out.size);
  }
  return out;
}
function placeFarm11(piece, origin, move = false, prior = world.farm) {
  if (!piece.farm?.entities.length) return prior;
  const next = structuredClone(prior || blankFarm11());
  for (const ref of piece.farm.entities) {
    let e = { ...ref, pos: add(ref.pos, origin) },
      prev = next.entities.find((r) => r.id === ref.id);
    const protectedAt = (p) =>
      protectedIndex05(world, index(...p.map(Math.floor)));
    if (
      e.pos.some((v, k) => v < 0 || v >= world.size[k]) ||
      protectedAt(e.pos) ||
      (move && prev && protectedAt(prev.pos))
    )
      throw Error("Referencia fuera del espacio o protegida · " + e.id);
    if (move && prev) Object.assign(prev, e);
    else
      next.entities.push({
        ...e,
        id:
          "r" +
          uid()
            .replace(/[^A-Za-z0-9]/g, "")
            .slice(0, 40),
      });
  }
  return validateFarm11(next, world.size);
}
