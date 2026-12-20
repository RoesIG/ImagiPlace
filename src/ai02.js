// Version 1 interchange remains backwards-compatible. This is data, never executable code.
const AI_EXAMPLE = {
  format: "imagiplace-design",
  version: 1,
  name: "Muralla de ejemplo",
  size: [16, 8, 5],
  operations: [
    {
      op: "fill",
      from: [0, 0, 1],
      to: [15, 4, 3],
      block: "minecraft:stone_bricks",
    },
    { op: "erase", from: [6, 0, 1], to: [9, 3, 3] },
    {
      op: "line",
      from: [0, 5, 1],
      to: [15, 5, 1],
      block: "minecraft:stone_brick_stairs",
      properties: { facing: "north", half: "bottom", shape: "straight" },
    },
    { op: "set", at: [1, 6, 2], block: "minecraft:quartz_block" },
  ],
};
const AI_DOC = `IMAGIPLACE · PROTOCOLO DE DISEÑO v1 · Minecraft Java 26.4
Tu tarea es crear una construcción real con bloques vanilla. No escribas comandos de Minecraft ni una descripción como sustituto del diseño. Entrega UN único objeto JSON completo en un bloque de código con etiqueta json, o adjunta un archivo .json si puedes. No uses citas, enlaces, elipsis, comentarios ni Markdown dentro del JSON. Nunca dejes valores vacíos, especialmente los arrays entre corchetes. Si la interfaz elimina arrays al copiar, vuelve a entregarlo como archivo .json o dentro de un bloque de código literal. No prometas un schematic binario si no puedes producirlo: ImagiPlace exporta el diseño a .litematic.
EJEMPLO COMPLETO Y VÁLIDO (no es el diseño solicitado):
${JSON.stringify(AI_EXAMPLE, null, 2)}
REGLAS
1. Raíz obligatoria: format = "imagiplace-design", version = 1 (número), name (texto), size = [ancho X, alto Y, largo Z], operations = array. X crece al este, Y hacia arriba, Z al sur. Cada posición es EXACTAMENTE [x,y,z], tres enteros. Tamaños positivos; 0 <= x < size[0], 0 <= y < size[1], 0 <= z < size[2]. La posición [0,0,0] es una esquina inferior. Nunca uses "from":, "to":, "size": o "at": sin valor. No uses objetos {x,y,z}, números sueltos ni cadenas para las posiciones.
2. Operaciones válidas, aplicadas en orden (las últimas sobrescriben las anteriores):
- set: {"op":"set","at":[1,2,3],"block":"minecraft:stone_bricks"}
- fill: {"op":"fill","from":[0,0,0],"to":[3,2,4],"block":"minecraft:stone_bricks"} (caja inclusiva)
- line: {"op":"line","from":[0,0,0],"to":[5,0,0],"block":"minecraft:stone_bricks"} (una fila inclusiva; diagonal por redondeo)
- erase: {"op":"erase","from":[1,1,1],"to":[2,3,2]} (caja de aire)
- shape: {"op":"shape","at":[0,0,0],"size":[9,5,9],"shape":"cylinder","hollow":true,"thickness":1,"block":"minecraft:stone_bricks"}. Formas: box, circle, ring, cylinder, sphere, dome, pyramid, arch. circle/ring usan altura 1; hollow es booleano, thickness entero para anillo. El punto at es la esquina mínima, no el centro. La forma debe caber completa.
3. block es el identificador exacto minecraft:... de un bloque existente. properties es opcional y contiene únicamente pares clave/valor de estados válidos, TODOS los valores son texto, incluso "true". Escaleras: facing north/east/south/west (dirección hacia la parte alta), half bottom/top, shape straight/inner_left/inner_right/outer_left/outer_right. Losas: type bottom/top/double. Troncos y pilares: axis x/y/z. Puertas: half lower/upper, facing cardinal, hinge left/right; coloca las dos mitades. Banners de pared: usa minecraft:red_wall_banner u otro color y facing cardinal; banners de suelo: minecraft:red_banner con rotation "0" a "15". El dibujo personalizado de banners no es compatible aún. Deja las conexiones de muros, vallas, paneles y rejas sin especificar; la app las calcula. Cofres dobles: coloca dos del mismo tipo y facing contiguos perpendicularmente a facing. No inventes propiedades. La documentación completa contiene el catálogo disponible.
4. Diseña para Minecraft real: evita soportes inexistentes en arena/grava, faroles suspendidos sin anclaje, puertas incompletas, elementos atravesados y detalles que no se puedan colocar. Respeta simetría, profundidad real en bloques, circulaciones e interiores si se solicitan. No rellenes zonas ocultas sin necesidad. No simules ángulos de bloques que no existen. Usa operaciones compactas pero no sacrifiques detalles. Máximo 12 millones de celdas, 50000 operaciones, 2 millones de celdas por caja, 1 millón por forma y 24 millones de colocaciones acumuladas. No generes código ejecutable.
4a. Revisa el resultado FINAL después de todas las operaciones, no solo cada operación aislada. Cada farol colgante necesita un soporte válido directamente encima (o una cadena conectada a un soporte); cada farol de pie necesita una superficie debajo. Los banners de pared necesitan una cara de apoyo detrás según facing; los de pie necesitan suelo. Las escaleras y losas no sirven como soporte universal. Revisa también enredaderas, antorchas, botones y plantas. No uses detalles aislados flotantes como ornamentos salvo petición explícita. Para diseños arquitectónicos, comprueba ambos lados, esquinas y continuidad de cornisas; conserva aire en huecos y puertas. Estas reglas son una revisión de diseño, no una simulación de toda la física del juego.
5. Antes de responder, comprueba sintaxis JSON (sin comas finales ni valores faltantes), dimensiones, cada coordenada, IDs, estados y orden de operaciones. Verifica que el ejemplo de tu respuesta contiene literalmente los arrays. No afirmes haber renderizado o probado el diseño si no lo hiciste.
DISEÑO ARQUITECTÓNICO — obligatorio para construcciones sofisticadas
A. Antes de generar el archivo, fija la orientación, planta, altura y ejes de simetría. Escribe internamente una lista de volúmenes con coordenadas y verifica que todas las esquinas caben. Si la fachada mira al norte, está en Z menor; sur es Z mayor. No confundas X con Z ni diseñes desde la cámara. Para espejo X alrededor de c, usa x2=2*c-x; si el centro cae entre bloques usa c semientero. Invierte east/west y los giros de escaleras interiores/exteriores cuando corresponda.
B. Diseña de lo grande a lo pequeño: base, estructura, huecos, columnas, marcos, cornisas, tejado, ornamentos. No uses un enorme fill al final que tape lo anterior. Reserva los huecos con erase DESPUÉS del volumen y ANTES de añadir marcos. Usa contornos y paredes de uno o pocos bloques, no macizos invisibles salvo necesidad estructural. La paleta debe tener un material dominante, otro de contraste y pocos acentos repetidos. El relieve debe existir físicamente en Z/X (entrantes y salientes), no solo cambiar color.
C. Geometría: las cajas fill y erase incluyen AMBOS extremos; longitud de X=toX-fromX+1. line es una línea discreta, no una pared; para una pared usa fill. En shape, at es la esquina mínima del volumen. circle y ring son horizontales en XZ y size[1]=1; para un contorno usa ring, NO circle+hollow (la capa única puede seguir llena). thickness controla el anillo, no el grosor general de otras figuras. hollow genera una superficie de una celda mediante vecinos; no equivale a dejar una puerta o una cúpula abierta. Para arcos verticales precisos, usa filas explícitas simétricas, o calcula cada Y y sus extremos; evita confiar en la forma arch si necesitas una abertura de medidas exactas. Para un arco X/Y de 9 bloques, crea un hueco de 5 de ancho abajo, después 3 y luego 1 en la cima; conserva pilares simétricos. Para círculos verticales usa set/line por filas calculadas. No inventes axis en shape: la orientación del generador interactivo no forma parte de este protocolo.
D. Escaleras: facing indica el lado alto: north=-Z, south=+Z, east=+X, west=-X. Para subir desde el norte hacia el sur usa facing south y half bottom; una escalera ascendente con X creciente usa east. En cornisas, escoge half top si la superficie inferior debe ser plana. Espejo X intercambia east/west, no north/south; espejo Z intercambia north/south. shape straight por defecto; solo usa inner/outer si existen vecinos compatibles. Losas: bottom ocupa la mitad baja, top la alta, double el bloque completo. No pongas stairs facing up/down ni slabs half. Tronco vertical axis y; rama horizontal X axis x. Banners de pared mirando norte necesitan soporte al sur (+Z), mirando este al oeste (-X). Para puertas coloca lower y upper en Y consecutivas con facing y hinge iguales. Para cofres dobles, adyacentes en el eje perpendicular a su facing, deja las conexiones automáticas.
E. Construcciones orgánicas: tronco no perfectamente cilíndrico, base ensanchada, ramas conectadas que disminuyen de grosor, copa de masas superpuestas y bordes irregulares. Evita rellenar por completo los interiores de copas o rocas si no se ven. Conserva hojas con persistent=true si el estado existe. Para lámparas, revisa soportes y acceso a redstone; no prometas circuitos funcionales sin diseñarlos explícitamente.
F. Simula o revisa el resultado final, operación por operación, como mapa posición → último estado. Comprueba puertas, pasos transitables, simetría, soporte de decoración, caras visibles y que no se sobrescribieron huecos y ornamentos. Comprueba el tamaño y el catálogo de estados (adjunta manual completo cuando la construcción sea compleja). Si tienes ejecución de código, genera y valida el JSON con un programa; si no, usa operaciones pequeñas y repetibles, verifica cada extremo, y no afirmes haberlo ejecutado. No entregues pseudocódigo ni generadores de bucles: solo JSON expandido y válido. Si el archivo es muy largo, adjunta el .json completo en vez de truncarlo. Si ImagiPlace devuelve un diagnóstico, corrige el mismo diseño y conserva sus proporciones salvo que el usuario pida cambios.
6. Para modificar una estructura existente, recibe un archivo imagiplace-context (palette y runs: [x,y,z,length,paletteIndex] en dirección +X). Devuelve format "imagiplace-patch", version 1, name, size EXACTAMENTE igual al original y operations. Si selection no es null, respeta sus límites; no alteres regiones no solicitadas ni las regiones protected (lo/hi inclusivos) del contexto. Aplica únicamente los cambios necesarios; no reconstruyas todo. El importador crea una variante. El usuario debe revisar la vista 3D y validar antes de exportar.
`;
function parseAIDesign(raw) {
  let s = raw.replace(/^\uFEFF/, "").trim(),
    m = s.match(/^```(?:json)?\s*([\s\S]*?)```$/i);
  if (s.length > 33554432 || new TextEncoder().encode(s).length > 33554432)
    throw Error("El JSON excede 32 MiB. Divide la estructura en módulos.");
  if (m) s = m[1].trim();
  try {
    return JSON.parse(s);
  } catch (e) {
    let absent = [...s.matchAll(/"(size|from|to|at)"\s*:\s*(?=[,}\]])/g)];
    if (absent.length) {
      let pos = absent[0].index;
      throw Error(
        `JSON inválido: faltan ${absent.length} arrays de coordenadas. Primer campo: ${absent[0][1]}, línea ${s.slice(0, pos).split("\n").length}, carácter ${pos + 1}. Debe ser [x,y,z] con tres enteros. Pide un archivo .json si tu IA elimina los corchetes al copiar.`,
      );
    }
    throw Error(
      "JSON inválido: " +
        e.message +
        " · Entrega un único objeto JSON completo dentro de un bloque de código, sin comentarios ni valores vacíos.",
    );
  }
}
function compileAIDesign(doc, patchBase = null, review = null) {
  const legacy = doc?.version === 1;
  doc = normalizeDesign100(doc, review);

  if (
    !doc ||
    typeof doc !== "object" ||
    Array.isArray(doc) ||
    doc.version !== 1 ||
    doc.format !== (patchBase ? "imagiplace-patch" : "imagiplace-design")
  )
    throw Error(
      "Formato o versión incorrectos. Esperado: " +
        (patchBase ? "imagiplace-patch" : "imagiplace-design") +
        " v1",
    );
  if (
    !Array.isArray(doc.size) ||
    doc.size.length !== 3 ||
    doc.size.some((v) => !Number.isInteger(v) || v < 1)
  )
    throw Error("size debe contener tres enteros positivos [X,Y,Z]");
  if (patchBase && doc.size.join() !== patchBase.size.join())
    throw Error("Dimensiones incompatibles con el proyecto");
  if (!patchBase && doc.size.reduce((a, b) => a * b, 1) > 12000000)
    throw Error("Los diseños IA nuevos admiten hasta 12 millones de celdas");
  let w = patchBase
    ? {
        ...patchBase,
        grid: patchBase.grid.slice(),
        palette: structuredClone(patchBase.palette),
        counts: new Map(),
      }
    : makeWorld(doc.size);
  if (!Array.isArray(doc.operations) || doc.operations.length > 50000)
    throw Error("operations debe ser un array de hasta 50000 operaciones");
  let size = w.size,
    idx = (p, key = "coordenada") => {
      if (
        !Array.isArray(p) ||
        p.length !== 3 ||
        p.some((v, i) => !Number.isInteger(v) || v < 0 || v >= size[i])
      )
        throw Error(
          `${key}: ${JSON.stringify(p)} fuera de límites o no es un array de tres enteros; tamaño ${size.join("×")}`,
        );
      return p[0] + size[0] * (p[2] + size[2] * p[1]);
    },
    ids = new Map(w.palette.map((p, i) => [stateKey(p), i])),
    budget = 0,
    changed = patchBase ? new Set() : null;
  for (let [n, op] of doc.operations.entries()) {
    try {
      if (!op || typeof op !== "object" || Array.isArray(op))
        throw Error("Debe ser un objeto");
      if (!["set", "line", "fill", "erase", "shape"].includes(op.op))
        throw Error("Operación desconocida: " + op.op);
      let id = 0;
      if (op.op !== "erase") {
        if (!catalog.has(op.block))
          throw Error("Bloque desconocido: " + op.block);
        let p = defaultState(op.block, legacy);
        if (
          op.properties != null &&
          (typeof op.properties !== "object" || Array.isArray(op.properties))
        )
          throw Error("properties debe ser un objeto");
        for (let [k, v] of Object.entries(op.properties || {})) {
          const list = catalog.get(op.block);
          if (
            !Object.hasOwn(list, k) ||
            !list[k].includes(String(v)) ||
            !["string", "boolean", "number"].includes(typeof v)
          )
            throw Error(
              "operations[" +
                n +
                "].properties." +
                k +
                " · " +
                op.block +
                " en [" +
                (op.at || op.from) +
                "] · " +
                String(v) +
                " · " +
                (Object.hasOwn(list, k)
                  ? "Valores admitidos " + list[k].join(", ")
                  : "Propiedades disponibles " +
                    (Object.keys(list).join(", ") || "ninguna")),
            );
          (p.Properties ??= {})[k] = String(v);
        }
        let key = stateKey(p);
        if (!ids.has(key)) {
          if (w.palette.length >= 65535) throw Error("Demasiados estados");
          ids.set(key, w.palette.length);
          w.palette.push(p);
        }
        id = ids.get(key);
      }
      let points = [];
      if (op.op === "set") {
        idx(op.at, "at");
        points = [op.at];
      } else if (op.op === "line") {
        idx(op.from, "from");
        idx(op.to, "to");
        if (
          Math.max(...op.from.map((v, i) => Math.abs(v - op.to[i]))) >=
          24000000 - budget
        )
          throw Error("Línea demasiado larga");
        const steps = Math.max(
          ...op.from.map((v, i) => Math.abs(v - op.to[i])),
        );
        points = {
          length: steps + 1,
          *[Symbol.iterator]() {
            for (let j = 0; j <= steps; j++)
              yield op.from.map((v, i) =>
                Math.round(v + (op.to[i] - v) * (steps ? j / steps : 0)),
              );
          },
        };
      } else if (op.op === "fill" || op.op === "erase") {
        idx(op.from, "from");
        idx(op.to, "to");
        let a = op.from.map((v, i) => Math.min(v, op.to[i])),
          b = op.from.map((v, i) => Math.max(v, op.to[i]));
        let n = b.reduce((s, v, i) => s * (v - a[i] + 1), 1);
        if (n > 2000000) throw Error("Caja demasiado grande");
        if (
          !patchBase &&
          Kernel.wasm &&
          n >= 4096 &&
          b[0] - a[0] + 1 >= 32 &&
          (op.op === "erase" ||
            !w.palette.some((v) =>
              /stairs|slab|banner|lantern|torch|door|flower_pot|fence|wall_sign/.test(
                v.Name,
              ),
            ))
        ) {
          budget += n;
          if (budget > 24000000) throw Error("Diseño demasiado grande");
          const [W, H, D] = size;
          if (a[0] === 0 && a[2] === 0 && b[0] === W - 1 && b[2] === D - 1)
            Kernel.paint(w.grid, a[1] * W * D, (b[1] + 1) * W * D, id, review);
          else
            for (let y = a[1]; y <= b[1]; y++)
              for (let z = a[2]; z <= b[2]; z++) {
                let start = W * (z + D * y);
                Kernel.paint(
                  w.grid,
                  start + a[0],
                  start + b[0] + 1,
                  id,
                  review,
                );
              }
          continue;
        }
        points = {
          length: n,
          *[Symbol.iterator]() {
            for (let y = a[1]; y <= b[1]; y++)
              for (let z = a[2]; z <= b[2]; z++)
                for (let x = a[0]; x <= b[0]; x++) yield [x, y, z];
          },
        };
      } else {
        if (
          ![
            "box",
            "circle",
            "ring",
            "cylinder",
            "sphere",
            "dome",
            "pyramid",
            "arch",
          ].includes(op.shape) ||
          !Array.isArray(op.size) ||
          op.size.length !== 3 ||
          op.size.some((v) => !Number.isInteger(v) || v < 1) ||
          op.size.reduce((a, b) => a * b, 1) > 1000000
        )
          throw Error("Forma o dimensiones inválidas");
        idx(op.at, "at");
        idx(
          op.at.map((v, i) => v + op.size[i] - 1),
          "extremo de forma",
        );
        let local = op.local100 ? { ...op, size: op.local100.size } : op;
        points = shapePoints(local).map((p) =>
          add(op.local100 ? turnPoint100(p, op.local100) : p, op.at),
        );
      }
      budget += points.length;
      if (budget > 24000000) throw Error("Diseño demasiado grande");
      for (let p of points) {
        let i = idx(p);
        if (
          patchBase &&
          typeof permitPatch09 === "function" &&
          !permitPatch09(p, i)
        )
          throw Error("Cambio fuera del alcance autorizado: " + p);
        if (patchBase && protectedIndex05(w, i) && w.grid[i] !== id)
          throw Error("Cambio en región protegida: " + p);
        if (
          review &&
          w.grid[i] !== id &&
          w.grid[i] &&
          /stairs|slab|banner|lantern|torch|door|flower_pot|fence|wall_sign/.test(
            w.palette[w.grid[i]]?.Name || "",
          ) &&
          op.op !== "erase"
        ) {
          review.overwritten = (review.overwritten || 0) + 1;
          if ((review.samples ??= []).length < 12)
            review.samples.push(
              `Operación ${n + 1}: ${w.palette[w.grid[i]].Name} sobrescrito en [${p.join(",")}]`,
            );
        }
        if (review && w.grid[i] === id) review.equal = (review.equal || 0) + 1;
        if (review && w.grid[i] && w.grid[i] !== id)
          review.overlaps = (review.overlaps || 0) + 1;
        w.grid[i] = id;
        if (patchBase) {
          changed.add(i);
          if (changed.size > 500000)
            throw Error(
              "Divide el parche en zonas de hasta 500 000 celdas distintas para poder registrar los cambios.",
            );
        }
      }
    } catch (e) {
      throw Error(
        `${op?.source100 || ""} Operación ${n + 1} (${op?.op || "?"}): ${e.message}`,
      );
    }
  }
  if (patchBase) {
    let [W, H, D] = w.size,
      affected = new Set();
    for (let i of changed) {
      let p = [i % W, Math.floor(i / (W * D)), Math.floor(i / W) % D];
      affected.add(i);
      for (let d of Object.values(directions)) {
        let q = add(p, d);
        if (q.every((v, k) => v >= 0 && v < size[k])) affected.add(idx(q));
      }
    }
    let adjustments = normalizeConnections(w, affected, legacy);
    if (review) review.derived = adjustments.length;
  } else {
    let adjustments = normalizeConnections(w, null, legacy);
    if (review) review.derived = adjustments.length;
  }
  if (Object.hasOwn(doc, "farm"))
    w.farm = validateFarm11(doc.farm, w.size, patchBase, auth09);
  if (review) review.visits = budget;
  return w;
}
async function copyText(text, field) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    let t = document.createElement("textarea");
    t.value = text;
    (document.querySelector("dialog[open]") || document.body).append(t);
    t.select();
    let copied = document.execCommand("copy");
    if (copied) t.remove();
    else {
      t.style.height = "100px";
      t.focus();
      t.select();
      return false;
    }
  }
  return true;
}
function aiError(e) {
  let area = $("aiError");
  area.hidden = false;
  area.replaceChildren();
  let t = document.createElement("strong");
  t.textContent = "No se pudo importar el diseño";
  let p = document.createElement("div");
  p.textContent = e.message;
  let b = document.createElement("button");
  b.textContent = "Copiar error para mi IA";
  b.onclick = async () => {
    let ok = await copyText(
      "Corrige el diseño anterior de ImagiPlace. " +
        e.message +
        " Devuelve el JSON completo y válido en un bloque de código o un archivo .json. Conserva las dimensiones y el diseño solicitado.",
    );
    b.textContent = ok ? "Error copiado" : "Selecciona el texto y pulsa Ctrl+C";
  };
  area.append(t, p, b);
  area.scrollIntoView({ block: "nearest" });
}
$("learnAI").onclick = () => {
  dialog(
    "Aprende a usar ImagiPlace con tu IA",
    `<p>Utiliza tu asistente habitual. No necesitas configurar una IA ni instalar nada.</p><section class="ai-card"><h3>01 · Copiar y pegar</h3><p>Copia las instrucciones, pégalas en un chat nuevo y añade tu petición, con medidas y materiales. Copia la respuesta JSON y vuelve a «Importar diseño IA».</p><button class="primary" id="copyAI">Copiar instrucciones rápidas</button><small id="copyStatus"></small></section><section class="ai-card"><h3>02 · Un único manual completo</h3><p>Descarga el archivo de texto. En tu IA, pulsa el clip o el botón + para adjuntarlo. Escribe lo que quieres construir. Si el código se copia incompleto, pide que te lo entregue como .json.</p><button id="manualAI">Descargar manual completo (.txt)</button></section><section class="ai-card"><h3>03 · Modificar una construcción</h3><p>En el editor, usa Exportar IA → Descargar contexto. Adjunta ese archivo a tu chat y pide cambios concretos. Importa la respuesta como modificación para conservar el original.</p></section><details><summary>Ver instrucciones rápidas</summary><textarea readonly id="aiManual"></textarea></details>`,
  );
  $("aiManual").value = AI_DOC;
  $("copyAI").onclick = async () => {
    $("copyStatus").textContent = (await copyText(AI_DOC))
      ? " Instrucciones copiadas."
      : " Selecciona el texto y pulsa Ctrl+C.";
  };
  $("manualAI").onclick = () =>
    downloadBlob(
      "ImagiPlace_manual_IA_0.4.txt",
      AI_DOC +
        "\nCATÁLOGO (estados detectados en recursos, no exhaustivos):\n" +
        [...catalog].map(([n, p]) => n + " " + JSON.stringify(p)).join("\n"),
      "text/plain",
    );
};
$("importAI").onclick = () => aiImportDialog(false);
function aiImportDialog(patch) {
  dialog(
    patch ? "Importar cambios de IA" : "Importar diseño de IA",
    `<p>Pega el JSON completo (también puedes pegar el bloque de código de tu IA) o carga un archivo .json.</p><textarea id="aiText" placeholder="Pega el diseño aquí…" spellcheck="false"></textarea><div id="aiError" class="ai-error" role="alert" hidden></div><div class="row"><button id="aiFile">Abrir archivo</button><button class="primary" id="aiApply">Validar e importar</button></div>`,
  );
  $("aiFile").onclick = () => $("fileAI").click();
  $("aiApply").onclick = async () => {
    let doc, w;
    try {
      doc = parseAIDesign($("aiText").value);
      w = compileAIDesign(doc, patch ? snapshot() : null);
    } catch (e) {
      aiError(e);
      return;
    }
    $("aiError").hidden = true;
    await busy("Preparando diseño…", async () => {
      closeDialog();
      if (patch) {
        await saveCurrent();
        project.variants.push({
          name: doc.name || "Propuesta IA",
          data: w,
          progress: [],
        });
        project.active = project.variants.length - 1;
        await openProject(project);
      } else await createProject(String(doc.name || "Diseño IA"), w);
    });
  };
}
