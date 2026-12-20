# ImagiPlace 1.0

Actualización de la aplicación web 0.9.8. La biblioteca, los proyectos locales y el editor siguen usando la aplicación incluida como base. La entrega contiene una sola versión de uso y conserva el documento original en `manuales/HISTORIAL_098.md`.

## Motor y rendimiento

- Núcleo Rust compilado en WebAssembly con memoria de trabajo fija. Procesa recuentos, diferencias, soporte, regiones, comprobación de cambios, transformaciones, figuras, relleno por lotes y la malla de cubos compatibles. Se incluye la vía de cálculo JavaScript para navegadores que bloqueen WebAssembly.
- Sectores de 16 × 16 × 16, unión de caras coplanares compatibles con repetición de textura, halo de vecinos y descarte por cámara. Se comparten índices de triángulos. Las geometrías y tintes especiales mantienen su tratamiento individual.
- Perfiles con límite de resolución y frecuencia, actualización por demanda y espera no bloqueante de la GPU para escenas pesadas o perfil Ligero. El dibujo se interrumpe al ocultar la aplicación. La pérdida del contexto WebGL tiene una ruta de recuperación.
- Ajustes muestra el motor activo, sectores, bytes de malla y fotogramas. La medición local de 60 segundos se puede descargar en JSON. Hay resultados con software en [el informe de pruebas](pruebas/VALIDACION.md).

## Editor, biblioteca y piezas

- Inicio simplificado, identidad de cubo en SVG ligada al acento, paleta de temas, jerarquía visual y paneles ajustables con dimensiones mínimas. Arrastre y minimizado utilizables con movimiento reducido. Acciones contextuales desde el 3D, las herramientas, los materiales y el catálogo.
- Figuras persistentes, colocación continua, cuentagotas, recuento de selección, acciones sobre la fila de un material, reemplazo o borrado con alcance y previsualización. Se puede filtrar la lista por lo seleccionado, aislar y mover o copiar desde un ancla. Brújula y cortes por ejes.
- Ajuste de dimensiones con cálculo de pérdidas, confirmación de recortes y creación de una variante. Se evita cortar zonas protegidas o invalidar registros activos. Las piezas tienen revisión, publicación y comprobación de conflictos de vínculo.
- Se conserva IndexedDB v1. El guardado ordena escrituras y registra el proyecto y el índice en una transacción. La restauración de una biblioteca remapea los identificadores y añade copias. El original intacto de Litematica se compara antes de devolver los bytes originales.

## Paso a paso y materiales

- La vista de dos capas atenúa la anterior y destaca la actual. La indicación de bloques sobre otro bloque está disponible en Construcción y Arquitectura. La guía de una ampliación puede consultar el apoyo real de la base sin sumarla a los materiales.
- Recuento de capa y resaltados por material, marcas temporales con Ctrl y progreso persistente individual o por capa. Tabla de pendientes y plano superior. Se distinguen las cantidades de bloques, pilas completas, unidades sueltas y almacenamiento estimado.
- Se completaron 28 miniaturas que aparecían vacías en la base. Auditoría de 1.310 entradas distintas del aire. Hay 30 modelos indicados como aproximaciones o símbolos. Se admite idioma de bloques instalado por archivo y búsqueda por nombre o ID. Corregida la ordenación con nombres de idiomas personalizados.

## Asistencia externa de IA

- Un solo acceso en la biblioteca. Creación rápida v1, arquitectura modular v2 y modificación contextual de un proyecto. El encargo, el manual, el catálogo, los ejemplos y la importación están disponibles localmente.
- Compatibilidad con propiedades implícitas v1 y estados explícitos como la distancia y persistencia de las hojas. Validación de sintaxis, campos, dimensiones, límites, estados, componentes y permisos. La revisión incluye materiales, componentes, fases, capas, diferencias y advertencias.
- El contexto permite un resumen de lectura, selección, referencia de entorno o proyecto completo con consentimiento. La autorización contempla proyecto, variante, revisión y zona exacta. La revisión ignora entradas de paleta sin uso tras deshacer. Se comprueban también las conexiones derivadas.
- Los cambios se preparan en memoria y se presentan antes de aplicar. Un parche confirmado crea una variante del proyecto y un registro de construcción. Puedes corregir, exportar y seguir esa intervención por separado.

## Límites conocidos

- Se necesita WebGL 2 para editar. Con WebGL bloqueado queda la recuperación de la biblioteca. El backend JS sustituye los cálculos WASM. No sustituye al controlador gráfico.
- El rendimiento de navegación de la isla en el renderizador por software ensayado quedó por debajo del objetivo. El tiempo mediano de preparación de la cúpula aumentó en esa muestra. Faltan las mediciones en Firefox con aceleración, Windows, Minecraft y OBS.
- No hay simulador de redstone ni de física. La validación estructural y los avisos de diseño no garantizan que una máquina funcione. Las conexiones, los materiales de fabricación y los bloques con entidades tienen límites descritos en el informe. Se conserva la cuadrícula importada sin aplicar automáticamente reglas a todo el schematic.
- El lector admite `.litematic`. Una exportación reconstruida combina las regiones en una sola y omite NBT de entidades y eventos pendientes. El esquema de IA v2 y el progreso detallado pertenecen a 1.0. Conserva tu respaldo 0.9.8.
- El procesamiento local tiene límites de volumen, complejidad y memoria. Una vista incompleta por presupuesto de malla se indica en pantalla. En entornos que bloqueen Worker, las operaciones grandes pueden tardar y bloquear temporalmente la interfaz.
