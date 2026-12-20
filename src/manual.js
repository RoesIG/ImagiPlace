"use strict";
// Examples are shared by the prompt builder, tests, and downloadable guides.
const gate100 = {
  format: "imagiplace-design",
  version: 1,
  name: "Puerta al norte",
  size: [9, 7, 5],
  operations: [
    {
      op: "fill",
      from: [0, 0, 0],
      to: [8, 0, 4],
      block: "minecraft:stone_bricks",
    },
    {
      op: "fill",
      from: [1, 1, 2],
      to: [7, 5, 2],
      block: "minecraft:quartz_block",
    },
    { op: "erase", from: [3, 1, 2], to: [5, 3, 2] },
    {
      op: "shape",
      shape: "arch",
      at: [1, 1, 1],
      size: [7, 5, 1],
      block: "minecraft:stone_bricks",
    },
    {
      op: "line",
      from: [1, 6, 1],
      to: [7, 6, 1],
      block: "minecraft:quartz_slab",
      properties: { type: "bottom" },
    },
    { op: "set", at: [4, 5, 0], block: "minecraft:sea_lantern" },
  ],
};
const modular100 = {
  format: "imagiplace-design",
  version: 2,
  name: "Acueducto modular",
  size: [35, 11, 7],
  components: [
    {
      id: "pilar",
      size: [3, 9, 5],
      operations: [
        {
          op: "fill",
          from: [0, 0, 0],
          to: [2, 1, 4],
          block: "minecraft:deepslate_bricks",
        },
        {
          op: "fill",
          from: [1, 2, 1],
          to: [1, 7, 3],
          block: "minecraft:quartz_pillar",
          properties: { axis: "y" },
        },
        {
          op: "fill",
          from: [0, 8, 0],
          to: [2, 8, 4],
          block: "minecraft:quartz_block",
        },
        {
          op: "set",
          at: [1, 7, 0],
          block: "minecraft:quartz_stairs",
          properties: { facing: "south", half: "top" },
        },
        {
          op: "set",
          at: [1, 7, 4],
          block: "minecraft:quartz_stairs",
          properties: { facing: "north", half: "top" },
        },
      ],
    },
    {
      id: "arco",
      size: [7, 8, 3],
      operations: [
        {
          op: "shape",
          at: [0, 0, 0],
          size: [7, 8, 3],
          shape: "arch",
          block: "minecraft:stone_bricks",
        },
      ],
    },
  ],
  operations: [
    {
      op: "use",
      component: "arco",
      at: [2, 1, 2],
      count: 4,
      step: [8, 0, 0],
      phase: "Arcos",
    },
    {
      op: "use",
      component: "pilar",
      at: [0, 0, 1],
      count: 5,
      step: [8, 0, 0],
      phase: "Pilares",
    },
    {
      op: "fill",
      from: [0, 9, 0],
      to: [34, 9, 6],
      block: "minecraft:stone_bricks",
      phase: "Canal",
    },
    ...[0, 6].map((z) => ({
      op: "line",
      from: [0, 10, z],
      to: [34, 10, z],
      block: "minecraft:stone_brick_wall",
      phase: "Pretil",
    })),
  ],
};
const extras100 = [
  {
    format: "imagiplace-design",
    version: 1,
    name: "Cúpula de vidrio",
    size: [21, 12, 21],
    operations: [
      {
        op: "shape",
        shape: "ring",
        at: [0, 0, 0],
        size: [21, 2, 21],
        thickness: 2,
        block: "minecraft:quartz_block",
      },
      {
        op: "shape",
        shape: "dome",
        at: [0, 2, 0],
        size: [21, 10, 21],
        hollow: true,
        block: "minecraft:light_blue_stained_glass",
      },
      {
        op: "shape",
        shape: "circle",
        at: [9, 11, 9],
        size: [3, 1, 3],
        block: "minecraft:gold_block",
      },
    ],
  },
  {
    format: "imagiplace-design",
    version: 1,
    name: "Abeto iluminado",
    size: [15, 20, 15],
    operations: [
      ...[3, 6, 9, 12, 15].map((y, i) => ({
        op: "shape",
        shape: "pyramid",
        at: [i, y, i],
        size: [15 - i * 2, 5, 15 - i * 2],
        block: "minecraft:spruce_leaves",
        properties: { distance: "7", persistent: "true" },
      })),
      {
        op: "line",
        from: [7, 0, 7],
        to: [7, 17, 7],
        block: "minecraft:spruce_log",
      },
      ...[3, 6, 9, 12, 15].flatMap((y, i) =>
        [
          [i, y, 7],
          [14 - i, y, 7],
          [7, y, i],
          [7, y, 14 - i],
        ].map((at) => ({ op: "set", at, block: "minecraft:shroomlight" })),
      ),
      { op: "set", at: [7, 19, 7], block: "minecraft:glowstone" },
    ],
  },
  {
    format: "imagiplace-design",
    version: 2,
    name: "Escalera doble",
    size: [11, 9, 11],
    components: [
      {
        id: "peldano",
        size: [3, 1, 1],
        operations: [
          {
            op: "line",
            from: [0, 0, 0],
            to: [2, 0, 0],
            block: "minecraft:quartz_stairs",
            properties: { facing: "north", half: "bottom", shape: "straight" },
          },
        ],
      },
    ],
    operations: [
      {
        op: "use",
        component: "peldano",
        at: [0, 0, 8],
        step: [0, 1, -1],
        count: 8,
      },
      {
        op: "use",
        component: "peldano",
        at: [8, 0, 8],
        step: [0, 1, -1],
        count: 8,
        mirror: "x",
      },
      {
        op: "line",
        from: [0, 7, 0],
        to: [10, 7, 0],
        block: "minecraft:quartz_block",
      },
    ],
  },
];
const library100 = [
  gate100,
  modular100,
  ...extras100,
  ...examples096,
  AI_EXAMPLE,
];
function registry100(ids = [...catalog.keys()]) {
  return {
    edition: "Minecraft Java",
    version: jarVersion.name,
    source:
      "Estados admitidos por ImagiPlace 1.2.1. Las listas describen valores individuales. Valida las dependencias entre bloques por separado.",
    blocks: Object.fromEntries(
      [...new Set(ids)]
        .filter((id) => catalog.has(id))
        .sort()
        .map((id) => [
          id,
          {
            properties: catalog.get(id),
            defaults: defaultState(id).Properties || {},
          },
        ]),
    ),
  };
}
function schema100(v) {
  const int = (minimum, maximum = 32000000) => ({
      type: "integer",
      minimum,
      maximum,
    }),
    str = { type: "string" },
    tuple = (n) => ({ type: "array", minItems: 3, maxItems: 3, items: int(n) }),
    pos = tuple(0),
    size = tuple(1),
    obj = (properties, required = Object.keys(properties)) => ({
      type: "object",
      additionalProperties: false,
      properties,
      required,
    });
  const id = { type: "string", pattern: "^[A-Za-z][A-Za-z0-9_-]{0,47}$" };
  const options = [
    "set",
    "fill",
    "erase",
    "line",
    "shape",
    ...(v === 2 ? ["use"] : []),
  ].map((op) => {
    let properties = {
      op: { const: op },
      ...(["fill", "erase", "line"].includes(op)
        ? { from: pos, to: pos }
        : { at: pos }),
    };
    if (op === "use") properties.component = id;
    else if (op !== "erase")
      properties.block = { enum: [...catalog.keys()].sort() };
    if (op === "shape")
      Object.assign(properties, {
        size,
        shape: {
          enum: [
            "box",
            "circle",
            "ring",
            "cylinder",
            "sphere",
            "dome",
            "pyramid",
            "arch",
          ],
        },
      });
    let keys = Object.keys(properties);
    if (op === "use")
      Object.assign(properties, {
        turn: int(0, 3),
        mirror: { enum: ["x", "z"] },
        count: int(1, 1024),
        step: tuple(-32000000),
      });
    else if (op !== "erase")
      properties.properties = {
        type: "object",
        additionalProperties: { type: ["string", "boolean", "number"] },
      };
    if (op === "shape")
      Object.assign(properties, {
        hollow: { type: "boolean" },
        thickness: int(1, 1000000),
      });
    if (v === 2) properties.phase = { type: "string", maxLength: 80 };
    let d = obj(properties, keys);
    if (op === "use")
      Object.assign(d, {
        if: { properties: { count: { minimum: 2 } }, required: ["count"] },
        then: { required: ["step"] },
      });
    return d;
  });
  const operations = {
    type: "array",
    minItems: 1,
    maxItems: 50000,
    items: { $ref: "#/$defs/op" },
  };
  let root = obj(
    {
      format: { enum: ["imagiplace-design", "imagiplace-patch"] },
      version: { const: v },
      name: { ...str, pattern: "\\S", maxLength: 240 },
      size,
      operations: v === 2 ? { ...operations, minItems: 0 } : operations,
      contextId: { ...str, minLength: 1, maxLength: 255 },
      ...(v === 2
        ? {
            farm: {},
            components: {
              type: "array",
              maxItems: 256,
              items: obj({ id, size, operations }),
            },
          }
        : {}),
    },
    ["format", "version", "name", "size", "operations"],
  );
  if (v === 2)
    Object.assign(root, {
      if: { properties: { format: { const: "imagiplace-patch" } } },
      then: {
        required: ["contextId"],
        properties: { farm: farmSchema11(true) },
        if: { required: ["farm"] },
        else: { properties: { operations: { minItems: 1 } } },
      },
      else: {
        properties: { farm: farmSchema11(false), operations: { minItems: 1 } },
      },
    });
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    title:
      "ImagiPlace v" +
      v +
      " · Estructura. El compilador comprueba catálogo, límites y permisos.",
    $defs: { op: { oneOf: options } },
    ...root,
  };
}
function manual100(tab) {
  if (tab === "farm") return farmManual11();
  const advanced = tab !== "basic",
    patch = tab === "patch";
  return `IMAGIPLACE 1.2.1   /   ${patch ? "MODIFICAR UN PROYECTO" : advanced ? "ARQUITECTURA" : "CREACIÓN RÁPIDA"}
Diseña para Minecraft Java 26.4. Devuelve un solo objeto JSON completo en un archivo .json o un bloque json limpio. Sin explicaciones, comentarios, comas finales, código, campos adicionales ni puntos suspensivos. Si tienes herramientas, comprueba y simula el resultado antes de entregarlo. No declares que lo probaste si no lo hiciste.

Contrato
Usa format "imagiplace-${patch ? "patch" : "design"}", version ${advanced ? "2" : "1"} numérica, name de 1 a 240 caracteres, size [ancho,alto,largo] y operations no vacío${patch ? " salvo cambios exclusivamente de referencias" : ""}. ${patch ? "Copia también contextId y size del contexto autorizado." : "Crea un diseño independiente."}
Coordenadas locales [x,y,z] enteras desde [0,0,0] hasta size menos uno en cada eje. Desde arriba, norte −Z, este +X, sur +Z, oeste −X. Y crece hacia arriba. El origen de Minecraft se suma solo al exportar. Una puerta que mira al norte tiene la fachada en el lado de Z menor.

Operaciones en orden
set coloca un bloque en at. line traza entre from y to. fill rellena la caja entre from y to. erase vacía esa caja sin block ni properties. Ambos extremos cuentan. shape usa at como esquina mínima, size local y shape. En todo salvo erase, block es el ID exacto minecraft:… y properties es un objeto opcional con valores de catálogo en cadenas.
Formas válidas: box, circle, ring, cylinder, sphere, dome, pyramid, arch. Usa altura 1 para discos y anillos planos. hollow es booleano y conserva la superficie. thickness es un entero positivo para ring. No cambies los nombres de campos.
En v1, los bloques sin propiedades explícitas conservan los valores implícitos de 0.9.8. Para controlar una propiedad como waterlogged, declárala cuando el catálogo lo permita.\nLímites: 32 MiB de texto, 12 millones de celdas de diseño, 50 000 operaciones expandidas, 2 millones por caja, 1 millón por forma, 24 millones de posiciones contando repeticiones. Trabaja por módulos para obras grandes.

Comprobación final
Primero cimientos y volúmenes, luego huecos y por último detalles. La última escritura gana. Deja dos bloques libres para pasar, comprueba todos los pisos, apoyos, accesos, simetría y techo. En minecraft:quartz_stairs usa facing "north" para subir al norte. "up" es inválido. Usa half "bottom" o "top". Si necesitas niveles y módulos repetidos, solicita el modo avanzado.
${patch ? ADVANCED09 + "\\n" : ""}${!patch ? "Ejemplo v1 con las cinco operaciones\\n" + JSON.stringify(gate100, null, 2) : ""}
${
  advanced
    ? `
Versión 2
La extensión opcional farm se describe en el manual de Granjas. Un parche exclusivo de referencias admite operations vacío y exige contextId. Si no cambias referencias omite farm.
Admite la sintaxis v1 usando version 2. Añade components opcional, lista de hasta 256 objetos con id (letra ASCII inicial, luego letras, dígitos, _ o -, máximo 48), size y operations. El origen de cada componente es su mínimo local. Una instancia {"op":"use","component":"pilar","at":[0,0,0],"turn":1,"mirror":"x","count":2,"step":[6,0,0],"phase":"Galería"} refleja primero en el eje local x o z, gira 0–3 cuartos horarios desde arriba (norte pasa al este), y ancla la caja resultante en at del padre. Los giros impares intercambian ancho y largo. Cada copia suma step en el padre, incluso si es negativo. count 1–1024, step obligatorio para repetir. Sin ciclos ni expresiones. Máximo 16 niveles y 100 000 visitas a operaciones durante la expansión. phase opcional en cualquier operación v2, etiqueta de hasta 80 caracteres, no cambia el orden. No declares módulos incompletos. Prueba cada módulo aislado antes de unirlos.

Geometría y estados
Las formas se muestrean en centros de celda. circle y cylinder extruyen una elipse en XZ. ring quita el centro, sphere admite tamaños distintos, dome parte del ecuador y pyramid reduce la sección hacia arriba. arch ocupa XY y se extruye en Z. hollow detecta al menos un vecino axial exterior. Planifica pasos de escalera de una subida por avance y altura libre. Revisa apoyos de balcones, descansillos y ventanas tras abrir huecos.
Usa solo propiedades que figuren en catalogo.json para ese ID. Troncos con axis x/y/z. Las losas usan type, las escaleras half. Coloca ambas mitades lower y upper de puertas con orientación y bisagra coherentes. En camas coloca head una posición desde foot hacia facing. Para cofres dobles coordina left y right. Verifica conexiones de muros y vallas tras normalizar, en especial junto a límites. Las hojas decorativas de abeto aceptan persistent "true" y distance "7". Comprueba la orientación de palancas, carteles y estandartes. Las advertencias de soporte son heurísticas. La vista previa no simula corriente, entidades ni flujo de agua.
${
  patch
    ? `
Respeta authorization.project, variant y revision al elegir el archivo fuente. Devuelve solo contextId en la raíz junto a los campos obligatorios. Si readOnly es true pide una selección. exactRuns limita incluso dentro de bounds. El margen es de consulta. No toques celdas protegidas ni conexiones vecinas fuera del permiso. Divide cambios grandes en parches de hasta 500 000 posiciones distintas y exporta un contexto nuevo tras cada aceptación. Solicita permiso antes de sustituir o retirar terreno. Conserva coordenadas del proyecto, aunque trabajes solo en una esquina. No devuelvas el contexto como diseño.
Ejemplo de formato, solo válido si coincide con la autorización real
${JSON.stringify({ format: "imagiplace-patch", version: 2, contextId: "COPIAR_DE_AUTHORIZATION", name: "Remate", size: [7, 4, 6], operations: [{ op: "set", at: [1, 1, 1], block: "minecraft:quartz_block" }] }, null, 2)}`
    : "Ejemplo modular completo\\n" + JSON.stringify(modular100, null, 2)
}`
    : ""
}`.replaceAll("\\n", "\n");
}

// Construct examples from the same primitives the compiler consumes.
function farmExamples11() {
  const make = (name, size) => ({
    format: "imagiplace-design",
    version: 2,
    name,
    size,
    operations: [],
    farm: { ...blankFarm11(), steps: [], conditions: [] },
  });
  const iron = make("Hierro · cámara de tres camas", [15, 12, 15]),
    canal = make("Canal de recogida", [13, 6, 9]);
  function block(d, phase, b, a, z, p) {
    d.operations.push({
      op: z ? "fill" : "set",
      ...(z ? { from: a, to: z } : { at: a }),
      phase,
      block: "minecraft:" + b,
      ...(p ? { properties: p } : {}),
    });
  }
  const base = (...a) => block(iron, "Refugio", ...a),
    deck = (...a) => block(iron, "Plataforma", ...a),
    collect = (...a) => block(iron, "Recogida", ...a);
  base("stone_bricks", [4, 0, 1], [10, 0, 7]);
  for (const x of [4, 10]) base("glass", [x, 1, 1], [x, 5, 7]);
  for (const z of [1, 7]) base("glass", [5, 1, z], [9, 3, z]);
  for (const x of [5, 6, 8, 9]) base("stone_bricks", [x, 1, 2], [x, 3, 3]);
  base("oak_trapdoor", [7, 1, 3], null, {
    open: "true",
    facing: "south",
    half: "bottom",
  });
  base("oak_trapdoor", [7, 2, 3], null, {
    open: "false",
    facing: "south",
    half: "top",
  });
  base("stone_bricks", [5, 3, 4], [9, 3, 6]);
  base("stone_bricks", [7, 3, 2], [7, 3, 3]);
  for (const x of [6, 7, 8]) {
    for (let z = 5; z <= 6; z++)
      base("red_bed", [x, 1, z], null, {
        facing: "south",
        part: z === 5 ? "foot" : "head",
      });
    iron.farm.entities.push({
      id: "aldeano" + x,
      type: "villager",
      pos: [x + 0.5, 1, 4.5],
      yaw: 0,
      note: "Deja libre el paso a la cama.",
    });
  }
  iron.farm.entities.push(
    {
      id: "vigia",
      type: "zombie",
      pos: [7.5, 1, 2.5],
      yaw: 0,
      note: "Transporta al final, bajo techo. Ponle una etiqueta y comprueba la línea de visión.",
    },
    {
      id: "puesto",
      type: "afk",
      pos: [7.5, 1, 13.5],
      yaw: 180,
      note: "Punto de observación junto al almacén. Verifica la distancia de simulación.",
    },
  );
  for (let x of [2, 12])
    for (let z of [2, 12]) base("stone_bricks", [x, 0, z], [x, 5, z]);
  base("polished_andesite", [5, 0, 12], [11, 0, 14]);
  base("polished_andesite", [11, 0, 11], null);
  deck("stone_bricks", [2, 6, 2], [12, 6, 9]);
  for (let x of [2, 12]) deck("glass", [x, 7, 2], [x, 9, 12]);
  deck("glass", [3, 7, 2], [11, 8, 2]);
  deck("glass", [3, 4, 12], [11, 9, 12]);
  deck("water", [3, 7, 3], [11, 7, 3], { level: "0" });
  for (let x of [2, 12]) deck("glass", [x, 4, 10], [x, 6, 12]);
  collect("stone_bricks", [3, 4, 9], [11, 5, 9]);
  collect("hopper", [3, 4, 10], [10, 4, 11], { facing: "east" });
  collect("hopper", [11, 4, 11], null, { facing: "north" });
  collect("hopper", [11, 1, 10], [11, 4, 10], { facing: "down" });
  collect("chest", [11, 0, 10], null, { facing: "south", type: "single" });
  collect("campfire", [3, 5, 10], [11, 5, 11], { lit: "true" });
  collect("oak_wall_sign", [3, 6, 10], [11, 6, 10], { facing: "south" });
  collect("oak_wall_sign", [3, 6, 11], [11, 6, 11], { facing: "north" });
  iron.farm.steps = [
    "Monta primero el almacén y las tolvas. Lanza objetos de prueba y comprueba que lleguen al cofre desde cada extremo.",
    "Cierra el refugio después de llevar tres aldeanos a las camas. Comprueba que todos duerman antes de exponerlos al zombi.",
    "Introduce al zombi con etiqueta y protegido del sol. Usa la trampilla superior para interrumpir la visión durante el descanso. Verifica separación y seguridad antes de abrirla.",
    "Coloca las hogueras y sujeta los carteles a las dos paredes enfrentadas de la zanja de dos bloques. Vierte las nueve fuentes del norte. Revisa el arrastre y la entrada a la zanja en una copia creativa.",
    "Comprueba las superficies cercanas, la altura libre y el borde de la zanja. Ajusta el canal al ancho del gólem si se atasca. Prueba varios ciclos de día y noche antes de construir en supervivencia.",
  ];
  iron.farm.conditions = [
    "Prototipo geométrico para Java 26.4 en dificultad que permita zombis. Sin certificación de producción.",
    "Se presupone una ubicación aislada y con otras superficies de aparición deshabilitadas. Hace falta descanso reciente, percepción de la amenaza y ausencia de gólems detectados recientemente. Revisa la posición de cada aldeano.",
    "La línea de visión, la aparición, la separación de gólems y el transporte real requieren prueba en el juego.",
  ];
  const c = (...a) => block(canal, "Canal", ...a);
  c("polished_andesite", [0, 0, 0], [12, 0, 8]);
  c("stone_bricks", [1, 1, 2], [8, 1, 5]);
  c("stone_bricks", [1, 2, 2], [1, 2, 5]);
  for (let z of [2, 5]) c("glass", [2, 2, z], [10, 2, z]);
  c("water", [2, 2, 3], [2, 2, 4], { level: "0" });
  c("hopper", [9, 1, 3], [9, 1, 4], { facing: "south" });
  c("chest", [9, 1, 5], null, { facing: "south" });
  c("glass", [10, 1, 3], [10, 1, 4]);
  c("glass", [9, 1, 2], null);
  c("rail", [2, 1, 7], [7, 1, 7], { shape: "east_west" });
  c("soul_sand", [11, 0, 1]);
  c("water", [11, 1, 1], [11, 3, 1], { level: "0" });
  for (const [x, z] of [
    [10, 1],
    [12, 1],
    [11, 0],
    [11, 2],
  ])
    c("glass", [x, 1, z], [x, 3, z]);
  canal.farm.entities = [
    {
      id: "cart",
      type: "hopper_minecart",
      pos: [4.25, 1.1, 7.5],
      yaw: 270,
      note: "Referencia sobre el raíl de servicio.",
    },
    {
      id: "ave",
      type: "chicken",
      pos: [0.5, 1, 3.5],
      yaw: 270,
      note: "Referencia para comparar la altura del borde.",
    },
  ];
  canal.farm.steps = [
    "Coloca las tolvas orientadas al sur y mantén libre el acceso al cofre desde el sur.",
    "Vierte las dos fuentes al oeste y comprueba el arrastre sobre las tolvas con un objeto.",
    "Llena la columna de prueba con fuentes sobre arena de almas. Coloca las referencias por separado.",
  ];
  canal.farm.conditions = [
    "Java 26.4. Canal y columna de demostración independientes. El raíl no contiene automatización.",
  ];
  return [iron, canal];
}
function farmManual11() {
  return `IMAGIPLACE 1.2.1   /   GRANJAS   ·   Minecraft Java 26.4

Prepara un plano construible para esta versión. Si el usuario juega en otra edición o versión, confirma primero las diferencias. Investiga las mecánicas concretas, la versión y la fecha de las fuentes. Distingue hechos verificados, supuestos de diseño y pruebas pendientes en farm.conditions. Si el usuario da un tutorial o vídeo, revísalo solo si puedes acceder al contenido. Pide fotogramas, transcripción y medidas que falten. Indica qué se dedujo, la marca temporal y las diferencias respecto del tutorial. ImagiPlace solo lee tu JSON.

Planifica superficie, altura libre, límites de aparición y desaparición, distancia de simulación, bioma, luz, dificultad, reglas del mundo y punto AFK. Verifica dónde deben mirar y descansar las entidades, apoyos, acceso de servicio, aislamiento y seguridad. Describe transporte, almacenamiento y sentido de las tolvas. Incluye estados y orientación de componentes de redstone y explica ajustes y arranque manual. No inventes tasas de producción ni pruebas.

Usa el contrato v2 de abajo. En la raíz añade farm con edition "java", version "26.4", entities (hasta 512) y, si corresponde, steps y conditions (listas de hasta 100 textos de 1 a 500 caracteres). Ordena los pasos manuales, incluidas las verificaciones en una copia creativa. Cada referencia requiere id único (letra ASCII inicial, luego letras, números, guion o _, hasta 48), type, pos [x,y,z] con números decimales finitos locales en el centro de los pies desde cero hasta size exclusivo, yaw numérico en grados [0,360). Sur 0, oeste 90, norte 180, este 270. note es un texto opcional de hasta 320 caracteres. Coloca referencias una sola vez en coordenadas finales, fuera de components. Tipos y espacio orientativo adulto (ancho × alto, en bloques)
${Object.entries(types11())
  .map(([id, [n, w, h]]) => id + " · " + n + " · " + w + " × " + h)
  .join("\n")}
afk representa al observador. No uses NBT, comandos ni campos adicionales. No pongas mobs en operations.

En un contexto autorizado devuelve imagiplace-patch v2 con el size y contextId de authorization, conservando su marco local. Para parches farm admite solo edition, version, entities (altas o sustituciones completas por id) y remove opcional (IDs existentes, sin duplicados). No añadas pasos globales al parche. Para mover comprueba que tanto la celda de los pies anterior como la nueva estén autorizadas, sin protección. Usa operations [] únicamente para un parche que solo cambie referencias. Si omites farm todo se conserva. El contexto de resumen es de lectura.

Agua y mecanismos
Coloca solo las fuentes con minecraft:water y properties {"level":"0"}. Declara waterlogged "true" únicamente si lo admite el catálogo. Reserva aire para el flujo. Considera el alcance horizontal de siete celdas sobre un canal plano, las caídas y la posible conversión de fuentes. Llena con fuentes la columna sobre soul_sand (sube) o magma_block (baja). Verifica la contención con carteles y trampillas y el drenaje en el juego. El visor calcula un trazado aproximado bajo demanda. Las entidades y el punto AFK son estáticos, el cableado no ejecuta ticks. Un .litematic generado no coloca estas referencias.

Caso de hierro por pánico
En Java 26.4 revisa al menos tres aldeanos aptos cercanos, descanso reciente y detección reciente de gólems, exposición interrumpible al zombi y plataforma dentro del volumen de intentos. Comprueba espacio, obstrucciones, superficies competidoras y evacuación. Prueba cada condición en Minecraft. Los dos ejemplos de Granjas son planos de ensayo.

Ejemplo completo de canal
${JSON.stringify(farmExamples11()[1])}

${manual100("advanced").split("Ejemplo v1")[0].replace("Crea un diseño independiente.", "Si se proporciona contexto autorizado, aplica las reglas de parche de arriba.").replace("operations no vacío", "operations no vacío salvo un parche exclusivo de referencias")}
${manual100("advanced").split("Versión 2").pop().split("Ejemplo modular")[0]}`;
}
