# ImagiPlace 0.9.5 — Materiales y catálogo

Abre `index.html` directamente. Antes de sustituir la versión anterior, exporta una copia completa desde ImagiPlace. Conserva la misma carpeta y el mismo navegador/perfil para mantener el acceso al almacenamiento local. No se ha cambiado el esquema de los proyectos ni la base IndexedDB.

## Cambios de esta versión

- Selección exacta: elimina la pantalla global de carga para Ctrl + clic/arrastre; indicador local únicamente para operaciones largas. La actualización de sectores sigue siendo incremental.
- Menús radiales: la transformación que posiciona los botones ya no se reemplaza al pulsarlos. Se conserva el efecto de escala.
- Materiales: resumen, números destacados, miniaturas, separación de scrollbar, vistas Stacks/Bloques/Almacenamiento, ordenación y exportación TXT. Acciones de edición desplegables; conserva selección, ocultación, aislamiento y operaciones masivas. Los tamaños de pila se estiman por familias (64, 16, 1 o sin pila directa); el conteo sigue siendo de bloques colocados, no de ítems de fabricación. Camas, puertas, losas dobles y otros bloques con múltiples estados pueden requerir una conversión adicional.
- Catálogo: miniaturas pregeneradas desde modelos de estado y UV de los recursos de Minecraft 26.4; no se añaden texturas al atlas de la isla al abrir el catálogo. Categorías, favoritos por clic derecho, recientes, búsqueda y paginación. Los 1310 estados representativos no vacíos fueron revisados; 30 casos especiales siguen en el diagnóstico (incluidas cabezas, entidades de bloque, bloques invisibles y estatuas). Los iconos de inventario disponibles se usan en algunos casos; si no hay geometría fiable se muestra un signo de interrogación. No supone validación de todos los estados ni patrones NBT.
- Ajustes > Idioma: inglés incluido en el JAR; español de Chile/España/México descargable de forma opcional desde el archivo de recursos 26.4 de MC Assets o importable mediante JSON. Los nombres descargados se guardan en localStorage. La búsqueda incluye identificadores, inglés y los idiomas instalados. No se traducen los identificadores ni la interfaz general. Descarga externa no probada en este entorno.
- Render Natural: cuadrícula más discreta a distancia; sin cambios destructivos en las construcciones. No se ha validado el render WebGL real de una isla grande.

## Validación

Sintaxis JS; UI real en Chromium con almacenamiento y WebGL simulados, usando los recursos del JAR y Canvas 2D reales para generar las miniaturas. Se comprobó la importación de un diccionario de prueba, la búsqueda bilingüe, los totales y modos del panel de materiales, un clic real en Deseleccionar del menú radial (posición estable), y el flujo de selección con resultado controlado sin cambios en la pantalla global de carga. El entorno bloquea file:// y WebGL real, por lo que Firefox, persistencia real, descarga de idiomas y rendimiento con una isla grande quedan pendientes de verificación. Los recursos extraídos del JAR son para uso local; revisar derechos antes de publicar.

---

# ImagiPlace 0.9.4 — Visor y herramientas continuas

## Actualizar
Descarga una copia de seguridad de la biblioteca en 0.9.3. Cierra las pestañas y extrae todo el ZIP sobre la misma carpeta. Abre `index.html` con el mismo navegador y perfil. No cambia la base IndexedDB ni las claves de proyectos, variantes, piezas o vínculos. No hay lanzador BAT. Conserva el ZIP anterior y tus schematics originales.

## Figuras continuas
Clic derecho en Figuras: galería de ocho formas. Clic izquierdo: activa la última figura; si ya está activa, pliega o despliega sus parámetros. Clic en el visor: coloca y conserva la herramienta. Cada figura recuerda dimensiones, contorno/hueco, plano y grosor del anillo. Cambiar material desde el catálogo, cuentagotas o barra rápida mantiene activa la figura. Los planos XZ, YZ y XY cambian los ejes de la geometría (no transforman estados especiales del material automáticamente). Clic derecho en el visor sin selección abre parámetros. Para ajustar en el mundo, apunta al lugar, pulsa Ajustar en 3D, arrastra un tirador X/Y/Z, y confirma Colocar; Soltar o Esc libera la posición sin editar. Las figuras de una capa no muestran el tirador de grosor. Las previsualizaciones grandes mantienen el límite de malla de la versión anterior y muestran límites en lugar de todos los bloques. Los cambios respetan el editor y sus protecciones.

## Menú universal
Ctrl + clic derecho en el visor abre un selector radial por categorías, cerca del cursor. Permite entrar a las modalidades de construcción, borrado, selección, figuras, transformaciones, piezas, materiales y utilidades (IA, inspector, validación, construcciones, ajustes, contemplación). No sustituye el clic derecho normal sobre una selección. El nuevo atajo admite teclas o combinaciones de modificador + clic derecho; Ajustes → Controles → Menú universal de herramientas. El clic derecho sin modificador se reserva para el menú contextual habitual. H (reasignable) o Contemplar oculta las barras, paneles, referencias y fantasma; arrastra para girar, rueda para zoom y clic central arrastrado para mover. Esc o Salir recupera la interfaz. No se editan bloques al contemplar.

## Renderizado
Natural es el estilo inicial: filtrado de texturas por distancia y dirección con mipmaps interpolados dentro de cada mosaico del atlas, menor intensidad de oclusión ambiental, cuadrícula con desvanecimiento y escala adaptativa. Cerca, conserva muestreo pixelado. Técnico mantiene referencias más visibles y sombreado más contrastado. Arquitectura muestra superficies neutras con transparencia y recortes de geometría, y oculta la cuadrícula. Se ajusta dinámicamente el rango de profundidad a los límites del proyecto; esto mejora la precisión de las superficies lejanas, no elimina todos los conflictos geométricos posibles. Se suprimen caras internas de sólidos opacos en fantasmas y de cubos translúcidos equivalentes en el mundo. El modo Natural/Arquitectura reduce menos la resolución al mover la cámara en proyectos grandes que Técnico. Los estilos no cambian estados ni materiales reales. La calidad visual y el coste GPU deben comprobarse en el equipo final. No hay sombras dinámicas ni LOD geométrico nuevo.

## Renovación visual
Biblioteca con acciones y pestañas más ligeras, tarjetas con protagonismo de miniatura, editor con barra lateral sin marco, indicadores más discretos, pestañas de modo subrayadas, ventanas flotantes sin borde y control de formas integrado. Se mantienen los temas, las transiciones, IA unificada y menús contextuales de 0.9.3. Los tiradores de esta versión se limitan a dimensiones de figuras, no son un sistema general de transformación de piezas.

## Pruebas
Todos los scripts pasan `node --check`. Shader de vértices y fragmentos compilados y enlazados en OpenGL ES 3 mediante EGL/Mesa. Pruebas de navegador con almacenamiento y WebGL simulados: importación IA, dos círculos consecutivos (42 bloques, 21 por círculo), cambio de plano, memoria de forma, fijar y soltar el origen, material sin salir del generador, menú universal y cambio de selección, tres estilos y contemplación; sin excepciones JavaScript en la prueba. Chromium no pudo crear un contexto WebGL real; no se ha comprobado la calidad de imagen, el rendimiento real, la migración IndexedDB ni la interacción completa de tiradores en Firefox. Mantén la copia de seguridad y prueba primero en una variante.

---

# ImagiPlace 0.9.1 — Taller de piezas y vínculos

## Actualizar desde 0.9
Antes de actualizar, descarga una copia completa desde Biblioteca → Copia de seguridad. Extrae **todo** este ZIP sobre la misma carpeta desde la que abres 0.9, conserva el mismo navegador, perfil, origen y puerto. No se cambia el nombre ni la versión de IndexedDB. No borres los datos locales. La migración real del navegador del usuario no se ha probado.

## Taller de piezas
En Biblioteca → Taller de piezas, abre una pieza existente con Editar, crea una nueva o importa un .litematic. El taller utiliza el editor habitual, sin cargar el proyecto de origen. Guardar conserva el borrador; **Guardar en biblioteca** publica su estado para futuras inserciones, sin modificar ninguna isla. Puedes limpiar materiales, cambiar dimensiones, recortar espacio vacío, usar variantes, paso a paso y exportar. Las piezas guardadas antes de esta versión se mantienen; no contienen la procedencia original, por lo que para vincular una cúpula ya extraída vuelve a seleccionar el original en la isla y extrae con el vínculo activado, o coloca la pieza existente en sus coordenadas exactas y activa el vínculo.

## Extraer la cúpula de una isla
Selecciona una región o bloques, clic derecho → Más acciones → Extraer pieza (en selección exacta: Guardar pieza). También está en Piezas → Extraer selección. Marca Vincular con este proyecto y variante si quieres actualizar después el original. Guardar y abrir taller crea una copia, nunca retira la estructura del proyecto. El origen se conserva incluso si recortas los márgenes vacíos en el taller. El vínculo registra la variante, posición y estados de referencia.

## Insertar y actualizar
En un proyecto, Piezas → Insertar. Elige coordenadas X/Y/Z o pulsa Elegir en el visor y haz clic para revisar. Puedes girar 90° y reflejar en X. Se revisan límites y protecciones; para reemplazar bloques ocupados marca la casilla correspondiente. El aire de una pieza no se pega. Las piezas grandes muestran un contorno en el visor. Vincular esta instancia es opcional. Para otra copia vuelve a Piezas → Insertar.

Después de publicar en el taller, abre Vínculos → Revisar. Puedes añadir únicamente, añadir/reemplazar sin borrar (predeterminado) o sincronizar también las eliminaciones. El mapa superior muestra turquesa = añadido, azul = reemplazo, rojo = eliminación, amarillo = conflicto. Los conflictos, posiciones fuera del mundo y bloques protegidos se omiten; no se fuerzan. La actualización de una variante original importada crea una variante editable. Desvincular no borra los bloques. Deshacer en el proyecto revierte las ediciones; el registro de vínculo no se rebobina automáticamente y una revisión posterior detecta conflictos. Las conexiones de bloques se normalizan con el motor existente. Las piezas editadas conservan estados de bloques, no datos internos de entidades/carteles/cofres.

## Alcance y validación
Se comprobó la sintaxis de los scripts y se ejecutaron pruebas aisladas de las políticas de vínculo, colisiones, regiones protegidas, desplazamiento por recorte, orientación cardinal, ida y vuelta de datos de piezas y límites. El entorno bloqueó la navegación local y no proporcionó WebGL 2 para la prueba integral, de modo que faltan pruebas de interacción real, rendimiento y persistencia en Firefox. Los vínculos mantienen número de revisión y estados de referencia, no un historial completo de cada revisión; tampoco se incorpora todavía la actualización colectiva, mover con borrado del origen ni manipulación 3D por tiradores. Las copias completas de biblioteca remapean vínculos y borradores a los proyectos restaurados. Se conserva el resto de la 0.9.

---

# ImagiPlace 0.9 — Estudio de arquitectura

## Actualización segura
1. En 0.8, abre Biblioteca → Copia de seguridad y descarga el respaldo de toda la biblioteca. Guarda también los `.litematic` originales.
2. Cierra ImagiPlace. Extrae TODO el ZIP 0.9 sobre la carpeta de 0.8 (incluidos `src`, `assets`, `style.css` e `index.html`). Sustituye archivos existentes. Conserva el mismo navegador, ruta y origen (si usas servidor, el mismo puerto).
3. Inicia como antes. Se conserva la base IndexedDB `ImagiPlace`, claves e IDs existentes. Si no aparecen proyectos, no borres el almacenamiento; comprueba origen/ruta o restaura el respaldo. La versión anterior no comprende las nuevas funciones.

## Construcciones independientes
En **Construcciones**, puedes registrar una nueva construcción: inicia el registro, edita y vuelve al menú para finalizar. También puedes crear un plano a partir de una selección existente. El registro manual mide la diferencia entre el inicio y el final; el proceso se mantiene en memoria hasta que finalizas. No recargues antes de terminar. Las modificaciones IA se guardan automáticamente como una construcción dentro de una nueva variante. Cada registro guarda coordenadas y estados anteriores/nuevos, junto con su progreso. El plano solo incluye bloques añadidos/reemplazados que aún coinciden con el estado registrado; las eliminaciones se contabilizan en la revisión, no como materiales. Desvincular no borra bloques. No hay todavía edición independiente por capas superpuestas ni revertir/mover una construcción completa.

**Paso a paso → construcción**: elige Aislada, Con contexto (mundo oscurecido), Vista completa. Materiales, capas y progreso se refieren al registro seleccionado. Exportar desde Construcciones crea un litematic recortado; se indica el origen local para colocarlo correctamente. El exportador de esquemáticos editados continúa sin conservar NBT de entidades y bloques especiales.

## IA básica y avanzada
En la biblioteca, Inteligencia artificial contiene instrucciones y manual básico y avanzado. En el editor, Inteligencia artificial → Exportar contexto permite exportar resumen, región, región + alrededores, o proyecto completo. La selección y autorización van al principio del JSON. El paquete ZIP contiene `contexto.json`, manual, mapa superior, mapa de alturas estimadas, y si está disponible la captura del visor. Descomprime y adjunta los archivos individuales a tu IA. Los mapas son referencias; las alturas estimadas pueden incluir tejados o vegetación. El margen lateral no amplía la zona editable. Los cambios fuera de la autorización, incluidos cambios de conexiones automáticas, se rechazan. Al importar el patch v1, se muestra recuento y mapa superior de diferencias antes de crear la variante. Revisa en 3D el resultado antes de exportar a Minecraft.

## Interfaz y controles
Ajustes → Apariencia: oscuro, grafito, claro, ocho colores y color personalizado. Turquesa por defecto. Ajustes → Controles: reasigna atajos para herramientas, edición, cámara y acciones. Los gestos de ratón permanecen fijos; el cuentagotas puede asignarse a una tecla. Clic central sin mover más de 5 px copia el bloque y propiedades; arrastrar desplaza cámara. I abre inspector. Hotbar de materiales recientes, botón + abre catálogo. Doble clic en nombre de proyecto o selector de variante renombra; también hay lápiz en biblioteca. Los paneles son opcionales; se conserva tu disposición guardada.

## Arquitectura
Formas: miniaturas generadas por el algoritmo real, vista previa de dimensiones y fantasma en el mundo. Transformar: simetría posicional por ejes, repetición lineal, rotar/reflejar selección para insertar copia, repetición circular con confirmación de colisiones, comparar variantes con mapa superior, ampliar/reducir dimensiones sin eliminar bloques. Las copias por simetría conservan el estado original (reflejar automáticamente la orientación en ese modo y vista previa de todas las copias quedan pendientes); la rotación/reflexión de piezas sí transforma estados cardinales habituales. La repetición circular orienta al cuarto de vuelta más próximo. Las piezas guardadas se comparten entre proyectos. Los cortes verticales X/Z, las herramientas de transformación directamente en 3D, comparación 3D y refinamientos visuales siguen pendientes.

## Render
Lava/agua: texturas correctas, animación en atlas sin reconstruir mallas, altura y esquinas aproximadas de líquido, supresión de caras internas. La representación no simula física. Sigue pendiente verificar rendimiento en grandes islas y Firefox, fidelidad exacta de estados, entidades, NBT y niveles de detalle.

## Validación
Sintaxis de todos los JS comprobada. Chromium con WebGL real en documento aislado y almacenamiento simulado: arranque, temas, formas, plano independiente de torre de 16 bloques, materiales, progreso separado, persistencia del terreno, límites de IA, textura de lava. La navegación local está bloqueada por políticas del entorno; no se verificó una sesión real de IndexedDB ni migración en Firefox. Prueba adicional del JSON de la isla real: región y altura de suelo correctas; ZIP de contexto validado. Recomendación: copia de seguridad antes de instalar y prueba primero en una variante.

---

## Documentación histórica 0.8 y anteriores

# ImagiPlace 0.8 — Editor y renderizado

## Actualizar sin perder proyectos
En la 0.7, guarda el proyecto activo y crea una copia de seguridad completa desde Biblioteca → Copia de seguridad. Conserva el archivo fuera de la carpeta de la aplicación. Extrae todo este ZIP sobre la misma carpeta de la 0.7 y conserva la misma dirección/origen del navegador. No cambian el nombre de IndexedDB ni el formato de proyectos, piezas o diseños IA. No borres datos del navegador. Si la biblioteca aparece vacía, vuelve al origen anterior y exporta/importa la copia.

## Selección
- Barra superior: Visibles (predeterminado), Región, Exterior o Todos.
- Ctrl + arrastrar desde cualquier herramienta; en la herramienta Selección basta arrastrar o hacer clic. Mayús añade y Ctrl + Mayús retira bloques en la herramienta Selección. Esc cierra el menú y después cancela la selección.
- Visibles: se muestrean rayos de la cámara y se selecciona el primer voxel visible de cada rayo. Se respetan los materiales ocultos y el corte de altura. En rectángulos grandes se reduce el muestreo para limitar el tiempo; los bloques diminutos o los modelos parciales pueden no coincidir exactamente con todos los píxeles dibujados. Acércate para ediciones precisas.
- Exterior: bloques con una cara contigua a aire conectado a la frontera del mundo, también al lado opuesto de la cámara. Excluye cavidades selladas; los interiores abiertos al exterior sí pueden contar. Todos incluye bloques ocultos por otros bloques. Ambos delimitan la selección con el centro proyectado de los bloques y respetan los filtros de visibilidad. Un clic individual selecciona el primer voxel bajo el cursor.
- Región conserva la caja de profundidad completa de 0.7; usa una vista ortogonal o Mapa área para delimitar con precisión. No admite suma/resta de cajas; para selecciones discontinuas usa los modos de bloques.
- Los bloques seleccionados se resaltan en verde tras actualizar los sectores correspondientes; el estado aparece abajo. Se elimina el panel permanente. Clic derecho abre las acciones. El borrado y reemplazo de una selección exacta excluyen los bloques intermedios y protegidos, con revisión previa. Duplicar y guardar pieza también usan índices exactos; la protección volumétrica continúa en el modo Región.

## Construcción manual
- Mantén clic izquierdo y arrastra para colocar, borrar o borrar áreas. Se muestrea el recorrido, no un temporizador; mantener el cursor quieto no apila ni perfora bloques. Se conserva la orientación del material escogido.
- Ctrl o Espacio suspenden el trazo; suelta el clic antes de comenzar una selección o un giro. Mayús + clic para borrar por dos esquinas sigue disponible.
- Ctrl+Z deshace un trazo completo; Ctrl+Y lo rehace. Se preserva la edición localizada por sectores y la variante original.

## Motor de renderizado
- Mipmaps de 0 a 5 por celda de textura del atlas, mezcla gradual de niveles y muestreo direccional de dos puntos para superficies oblicuas. Las muestras se limitan a la celda para evitar contaminación de otras texturas. De cerca se mantiene el filtro pixelado.
- Cuadrícula de suelo con profundidad WebGL y paso adaptativo al zoom. Ya no se proyecta como líneas 2D por encima del modelo.
- Oclusión ambiental local en caras de bloques opacos, según vecinos, y sombreado direccional previo. Los sectores diagonales de frontera también se invalidan cuando una edición afecta su iluminación.
- Se evita volver a cargar el atlas cuando no se añadieron texturas. No se implementaron LOD, sombras dinámicas ni modos de presentación en esta versión.

## Comprobaciones y límites
Prueba automatizada de interacción en Chromium con Canvas 2D real, WebGL e IndexedDB simulados (WebGL real no disponible en el entorno): modelo sólido de 75 bloques, selección frontal exacta de 15, exterior excluye el núcleo, revisión de eliminación limitada a 15, borrado y colocación de 5 bloques con un solo paso de historial, deshacer/rehacer, eliminación discontinua con un bloque protegido y restauración posterior. Sintaxis JavaScript comprobada. Aún falta verificar el shader, el resultado visual y el rendimiento real de la isla en Firefox/Chrome con GPU; no se ha verificado una migración real de IndexedDB. Las reglas de exportación y orientación compleja anteriores no cambian.

---

# ImagiPlace 0.7 — Selección directa y edición localizada

Actualiza sobre **la misma carpeta y dirección** de la versión 0.6 para conservar IndexedDB. Antes de sustituir los archivos, usa Biblioteca → Copia de seguridad y conserva el `.imagiplace-backup` en un lugar seguro. Guarda el proyecto activo primero. El formato de proyectos y la base IndexedDB no cambian. No borres datos del navegador.

- Ctrl + arrastrar con clic izquierdo en el visor: dibuja una región rectangular. La selección se proyecta sobre el plano perpendicular al eje dominante de la cámara, tomando como referencia el bloque inicial (o el centro de la cámara si no hay bloque). En vista Superior delimita X/Z; en vista Frontal o Lateral delimita los otros ejes. La profundidad se extiende por el eje de proyección y los límites Y se restringen a los cortes activos. Es una caja alineada con la cuadrícula, no un selector exclusivo de superficies visibles. En perspectiva puede abarcar más bloques que los aparentes: revisa la caja, usa Ajustar o Mapa área y confirma la cantidad antes de eliminar.
- Clic derecho con región seleccionada: menú de acciones (borrar, reemplazar, materiales, ajustar, más acciones, deseleccionar). Borrar y reemplazar abren el alcance de coordenadas de la selección, con revisión y confirmación. Las protecciones se respetan. Las piezas y las protecciones están en Más acciones. El botón Mapa área sigue disponible.
- Clic derecho sin selección: orientación compacta, direcciones en círculo, opciones complejas plegadas. Las formas de escalera siguen siendo manuales; no se implementó Auto en esta versión.
- Esc cierra el menú y después deselecciona. Espacio + arrastrar gira la cámara.
- Ediciones pequeñas: reconstrucción localizada de sectores y vecinos de frontera, actualización incremental del recuento, guardado diferido (2,5 s para proyectos grandes); Ctrl+S fuerza el guardado. Las operaciones masivas, filtros de visibilidad y cambios de proyecto todavía reconstruyen la malla completa.
- Se conserva el formato IA v1 y el formato de copia de seguridad anterior. No se modificaron las reglas de exportación de Minecraft. Los datos internos de cofres/carteles/entidades todavía no se conservan al exportar variantes editadas.
- Pruebas con el schematic original de la isla: 3.110.991 bloques; selección superior X 384–430, Y 0–92, Z 50–220; revisión de 169.392 bloques sin modificar el proyecto. Un borrado interior reconstruyó 1 sector y conservó los otros 1.179; deshacer restauró el bloque y el recuento. Pruebas con Canvas 2D real y WebGL/IndexedDB simulados. Rendimiento real en Firefox pendiente de verificar.

---

# ImagiPlace 0.5.1 · Obsidiana y esmeralda

Aplicación web estática e independiente. Edición de estructuras Minecraft Java 26.4. No necesita cuentas, API de IA, CDN ni importar el JAR. Esta copia privada incorpora los recursos preparados para el proyecto.

## Actualizar sin perder proyectos
1. Desde 0.3, exporta cada proyecto importante mediante **Proyecto**. La biblioteca de piezas no tiene aún un backup integral; guarda las piezas importantes dentro de un proyecto exportable.
2. Haz una copia de la carpeta antigua. Extrae el ZIP de 0.5.1 completo. Puedes reemplazar los archivos de la instalación anterior en la misma carpeta y abrirla con la misma URL/origen. IndexedDB conserva el nombre y el esquema de 0.1; cambiar de carpeta en `file://` o de puerto puede hacer que aparezca otra biblioteca. Si ocurre, vuelve al origen anterior y exporta/importa los proyectos. No borres datos del navegador.
3. Abre `index.html` en Firefox, Chrome o Edge con WebGL 2. Mantén la misma ruta del archivo para conservar el almacenamiento local. Si tu navegador bloquea el almacenamiento, puedes servir la carpeta mediante un servidor local, pero debes exportar e importar una copia de seguridad para cambiar de origen. No se incluye lanzador.

## Novedades 0.5.1 — Navegación en grandes construcciones

- Zoom dirigido al cursor: en perspectiva usa la profundidad del bloque bajo el puntero cuando es posible; en ortográfica mantiene el punto del plano bajo el puntero.
- Desplazamiento proporcional al tamaño del visor; mantén Mayús mientras arrastras con rueda pulsada para desplazarte ocho veces más rápido. G enfoca el bloque bajo el cursor; F y Centrar restauran la vista general.
- Solo se envían al renderizado sectores dentro del campo de visión; las caras transparentes se ordenan únicamente entre los sectores visibles.
- En proyectos de más de dos millones de celdas, resolución temporal de hasta 0,75 mientras se navega; se restaura al terminar. No afecta texturas, datos ni exportación.
- La navegación no dispara un guardado completo de bloques; se conserva el estado de la cámara en la sesión de pestañas. Guardado explícito y operaciones de edición sin cambios.
- Mantiene el límite de 32 millones de celdas y los filtros de la 0.5. Aún no es renderizado por distancia ni carga dinámica de mallas; la memoria de las mallas no se reduce por este cambio.

## Novedades 0.5
- Identidad visual negra neutra, acento verde esmeralda intenso y estados activos diferenciados. Fondo del renderizador también negro; capas doradas, errores rojos y reemplazos ámbar se mantienen. No se modifican texturas ni geometría de los bloques.
- Ajuste de paneles dentro del área visible durante redimensionado y cambio de tamaño de ventana. La posición de la superposición sigue la altura de la barra de vista; Vista limpia sincroniza la barra de herramientas y su indicador.
- Pestaña activa visible al desplazarse por muchas pestañas. Zoom y desplazamiento del plano superior conservados por proyecto, con teclas +, − y 0 (ajustar) cuando el plano tiene foco.
- Ayuda sobre la ubicación de schematics en Litematica. El protocolo de IA v1, la lógica de exportación Litematic y el almacenamiento permanecen compatibles. Se actualiza la etiqueta de versión del manual descargable, sin cambiar sus reglas.
- El usuario confirmó que los schematics de 0.3 se cargan en Minecraft. Esta versión no altera el algoritmo de exportación, salvo el texto de versión. El origen de colocación en el mundo sigue dependiendo de Litematica.

## Novedades 0.3
- Pestañas superiores: abre varios proyectos desde la biblioteca, alterna, arrastra para ordenar y cierra sin borrar. Se guardan las pestañas y su contexto visual localmente. Un solo mundo y visor WebGL se mantienen activos; las pestañas se reconstruyen al cambiar. No implica cambio instantáneo para schematics grandes.
- Se conserva por pestaña la cámara, modo, capa, filtros y herramienta básica; el historial de deshacer se conserva durante la sesión, no tras recargar. Las selecciones y operaciones pendientes se cancelan al cambiar de proyecto.
- Paso a paso: el plano superior se ha convertido en un panel flotante, con ajuste a ventana, zoom, desplazamiento y clic para centrar la cámara 3D. Se puede mover, minimizar, cerrar y redimensionar. El visor 3D ya no está dividido.
- Banners: textura base auténtica recortada del recurso del juego, teñida según color, geometría estática ajustada. Patrones NBT, animación y fidelidad exacta del modelo aún pendientes.
- Manual e instrucciones rápidas: revisión de soportes y ornamentación final; protocolo v1 sin cambios.
- Pruebas: JavaScript validado con Node; prueba de interfaz y cambio entre dos proyectos en Chromium con WebGL y almacenamiento simulados, restaurando modo/capa, comprobando zoom y cierre del plano, y carga de textura de banner. No se pudo ejecutar WebGL real ni verificar persistencia real entre reinicios en el entorno de pruebas. Revisar en Firefox.

## Novedades 0.2 conservadas
- Paneles flotantes de bloque, catálogo, capas y materiales: abrir/cerrar, minimizar, arrastrar por el encabezado, redimensionar desde la esquina inferior derecha, restaurar y ocultar con Vista limpia. Preferencias por modo, en localStorage.
- Materiales muestra imágenes del juego, cantidades, selección múltiple y visibilidad independiente. En edición reúne ocultar/aislar/mostrar, eliminación y reemplazo. Eliminar solicita confirmación y respeta la selección espacial si existe. Reemplazo individual y familias iniciales de madera/piedra, con revisión de equivalencias y estados compatibles; no existe equivalencia para todos los materiales.
- Cámara: **Espacio + clic izquierdo y arrastrar** para rotar en edición; en Paso a paso basta clic izquierdo. Rueda pulsada desplaza, rueda acerca/aleja. En Paso a paso también clic derecho desplaza. En edición clic derecho abre la orientación, con iconos de modelos y selector radial para cuatro direcciones.
- Vista previa texturizada y translúcida de bloques, líneas, rellenos, formas y piezas. El contorno ámbar señala reemplazos; se indica el número de posiciones fuera de límites. En operaciones de más de 15.000 celdas se mantiene solo el contorno para evitar sobrecarga. Las selecciones y borradores conservan su contorno. No modifica los bloques hasta confirmar.
- Estados de muros, vallas, rejas y paneles: se añaden estados faltantes al catálogo y se recalculan conexiones en ediciones e importaciones de IA. La lógica es aproximada, no una simulación completa del juego. Los Litematic importados conservan sus estados originales hasta que se edita la región correspondiente.
- Cofres dobles: emparejamiento de estados left/right y geometría extendida hacia la unión; texturas/cerrojo aún aproximados. Banners: modelo estático con color base y orientación, no patrones personalizados. Escaleras: se revisó el giro de modelo, y se añadió tratamiento de UV lock para orientaciones de caras axis-aligned; la geometría de las ocho orientaciones cardinales/mitades se probó. La interpretación visual en WebGL sigue pendiente de verificación.
- IA: mismo formato v1, instrucciones rápidas mejoradas y un único manual completo que incorpora el catálogo. Acepta JSON puro o dentro de bloque de código. Diagnóstico dentro de la ventana con campo/operación, coordenadas y opción Copiar error para mi IA. No inventa coordenadas faltantes ni ejecuta código. Las modificaciones se aplican en una variante y respetan la selección explícita para las operaciones solicitadas (los estados vecinos pueden actualizarse).

## Prueba recomendada
- Importa `ejemplos/prueba_motor_02.json` desde Importar diseño IA: contiene muros, vallas, paneles, dos cofres, banners y las ocho orientaciones básicas de escaleras.
- Prueba una línea y observa los bloques antes de confirmar. X activa el borrador individual; Ctrl+Z/Y deshace/rehace, Ctrl+S guarda. El borrador de área también permite Shift + dos clics.
- Abre Materiales desde la barra inferior: marca materiales y elimina/oculta/reemplaza. Comprueba que la variante original permanece intacta. Importa la cúpula limpia de tu juego y verifica los cofres dobles y las paredes.
- Pega `{"size":,"operations":[]}` en Importar diseño IA para comprobar el nuevo diagnóstico. Prueba copiar las instrucciones rápidas y el manual con Gemini y Perplexity.
- Prueba el schematic exportado en una zona de prueba de Minecraft antes de usarlo en una construcción real.

## Alcance y límites de esta versión
- El modelo de datos, guardado local, importación/exportación de proyectos y piezas se mantienen compatibles con 0.1. Los cambios son de interfaz y motor, no una migración de datos destructiva.
- **El .litematic original se preserva byte por byte. Las variantes editadas todavía no conservan el NBT interno de carteles, cofres, entidades ni ticks. No sustituyas la cúpula real ni su panel de nombres por una exportación editada.**
- WebGL 2 nativo, mallas por sectores de 16 bloques; las ediciones reconstruyen mallas progresivamente y el mundo tiene un máximo de 32 millones de celdas. Las texturas y luces no reproducen exactamente el juego. Líquidos, patrones de banners, textos, entidades, conexiones especiales y estados no incluidos en modelos son pendientes; las miniaturas de modelos especiales pueden ser aproximadas. Los stacks se estiman en grupos de 64.
- Pendientes: simulación completa de conexiones (incluida forma automática de escaleras, reglas de muros), grupos avanzados, simetría y repetición, comparación visual de variantes, rotación de piezas, backup integral, cortes verticales, vista superior de formas de bloque más precisa, exportación .schem/.nbt y mejoras de rendimiento. La interfaz flotante es inicial; no incorpora todavía anclaje avanzado.
- El paquete `assets/pack.js` contiene recursos extraídos del JAR que entregaste para esta copia privada; **no publiques el paquete en un repositorio público sin verificar permisos**. `.gitignore` excluye los recursos por defecto. No se redistribuye el JAR completo. El administrador puede regenerar los recursos con `python tools/prepare_assets.py ruta/al/cliente.jar` y revisar manualmente compatibilidad, estados y documentación. Los usuarios no necesitan hacer ese proceso.

## Arquitectura
`src/codec.js`: lectura NBT/ZIP/Litematic; `blocks.js`: modelos/atlas/estados; `connections.js`: conexiones; `data.js`: representación, almacenamiento, historial y exportación; `render.js`: cámara, WebGL, selección y preview; `app.js`: editor, materiales, piezas, planos y navegación; `ai02.js`: documentación, parser, validación; `ui02.js`: paneles; `tools/prepare_assets.py`: empaquetador de recursos.

## Comprobaciones realizadas
Pruebas de sintaxis JS y lógica de aplicación con Chromium, Canvas 2D real y sustitutos de WebGL e IndexedDB (el entorno no dispone de WebGL 2 funcional ni almacenamiento local real en el harness). La cúpula original se importa con 81×82×88, 148.359 bloques y 115 estados. La Puerta Corona Esmeralda conserva 10.192 bloques. Importación JSON válida y diagnóstico de arrays ausentes; comprobación de estados de muro recto, valla, panel, par de cofres; geometría de las 8 orientaciones de escaleras; menú radial; preview de 8 bloques; eliminación y deshacer; cambio a guía y capa; exportación/reimportación de un diseño de 28 bloques. No se afirma que el render 3D, rendimiento, persistencia en Firefox ni la exportación en Minecraft estén comprobados visualmente.

## 0.5 — Islas, limpieza selectiva y protección
- Importa `.litematic` íntegros de hasta 32 millones de celdas (64 MB de cuadrícula Uint16 como máximo, no incluye recursos/variantes). No es espacio ilimitado. El lector NBT se ejecuta en Worker cuando está disponible y muestra progreso; los diseños nuevos de IA mantienen el límite de 12 millones.
- Desde **Materiales → Eliminar/Reemplazar** elige Todo, Rango Y, Región, Región + Y o coordenadas X/Y/Z exactas. Y local 0 = capa de la base, extremos incluidos. Para preservar la piedra hasta Y58, elimina desde Y59. Para preservar la piedra superior, elimina desde Y0 hasta el límite deseado. El corte visual no limita una operación automáticamente; usa «Corte visible» de forma explícita.
- «Revisar en 3D» destaca en rojo las caras visibles de los bloques afectados, cuenta todos los bloques (incluidos enterrados/ocultos) y excluye las zonas protegidas. No cambia nada hasta confirmar. Esc cancela.
- **Regiones / proteger** permite marcar cajas por coordenadas o seleccionar dos esquinas con la herramienta Selección y proteger desde ese menú. Las regiones protegidas excluyen cambios manuales, masivos y parches IA, incluidas actualizaciones de estados vecinos. Las protecciones se conservan por variante. Quitar protección no borra bloques.
- **Recortar vacío** ajusta las dimensiones a los bloques existentes y zonas protegidas, sin eliminar bloques; modifica coordenadas locales y reinicia el progreso. Deshacer recupera dimensiones.
- Operaciones masivas: historial de cuadrículas compactas; se limita su memoria aproximada a 160 MiB (se conserva al menos la última operación). El historial es de sesión. Se preserva la variante original importada.
- Renderizado progresivo de sectores, descarte de interiores opacos, vértices GPU compactos de 20 bytes (antes 36). Límite de seguridad de 256 MiB de malla; si se alcanza, se indica «Vista parcial» y conviene ocultar agua/terreno o limitar capas. Esto no borra bloques ni recorta el archivo. No se implementó aún almacenamiento disperso real ni actualización incremental de sectores editados.
- Prueba de la isla: 443 × 93 × 300 = 12.359.700 celdas; 3.110.991 bloques; 1.150.457 de piedra. La malla generada en prueba con WebGL simulado ocupó 166.491.960 bytes; el límite no se alcanzó, ni tras borrar piedra. Eliminación Y0..48, deshacer, rehacer, protección, reemplazo y recorte comprobados en datos. El rendimiento y la apariencia real en Firefox no están certificados.
- Atención: la exportación editada todavía pierde NBT de carteles/cofres y entidades. Conserva tus originales. Los recursos Minecraft de esta copia privada siguen separados; no publiques el paquete de recursos sin verificar permisos.

## 0.6 — Selección desde arriba y copias de biblioteca
- Incluye la navegación 0.5.1: zoom hacia cursor, Mayús + rueda pulsada para desplazamiento rápido, G para enfocar, descarte de sectores fuera de vista y resolución adaptativa durante movimiento en proyectos grandes.
- En edición pulsa **Mapa área** en la barra izquierda. Arrastra un rectángulo X/Z sobre el mapa superior (colores aproximados de la textura de superficie). Puedes ampliar con +/−, desplazarte con las barras de scroll, ajustar X/Y/Z exactos, usar altura completa o el corte visible y regenerar el mapa para el rango Y seleccionado. La altura es local, extremos incluidos. Confirma «Seleccionar región»: no borra nada.
- Panel de selección persistente: Ajustar área, Enfocar, Deseleccionar, Borrar región (abre la revisión masiva, no borra inmediatamente), Filtrar materiales (abre Materiales; marca materiales y usa el alcance Región seleccionada), Más acciones (piezas/duplicar/proteger). En el preview se muestran todos los límites X/Y/Z, cantidad y protegidos excluidos. No uses Todo el proyecto si solo quieres limpiar una zona. La selección rectangular no distingue terreno por propietario; revisa límites y conserva el original.
- Copia de seguridad en Biblioteca: un archivo comprimido con proyectos, variantes, originales, progreso, regiones y piezas. Restaurar añade proyectos con nuevos identificadores mediante una transacción, nunca sobrescribe los existentes. No incluye preferencias de interfaz ni historial de sesión. Mantiene el mismo IndexedDB y formato de proyecto de 0.5. Si abres en otra carpeta/origen, la biblioteca puede aparecer vacía: restaura una copia o importa el archivo .imagiplace. Para migrar desde 0.5 (que no tiene copia integral), exporta los proyectos importantes desde «Proyecto» antes de sustituir archivos. No borres la carpeta anterior. El archivo .litematic solo conserva el diseño exportado, no variantes ni progreso.
- Pruebas 0.6: en Chromium con Canvas 2D real, WebGL e IndexedDB simulados, se importó la isla original (443×93×300, 3.110.991 bloques), se seleccionó arrastrando X354–420/Z59–209 y Y0–40, se obtuvieron 212.945 bloques afectados sin modificar el mundo, y se canceló. Se exportó y leyó una copia con la isla y otro proyecto, y se verificó la incorporación de ambos y una pieza sin reemplazar los existentes. Sintaxis de todos los módulos verificada. El navegador impidió acceder al servidor local de prueba; persistencia real y rendimiento WebGL en Firefox aún pendientes.

## ImagiPlace 0.9.2 — Renovación visual

- Inicio sin eslóganes, con último proyecto destacado, galería/lista, búsqueda y taller separado por pestañas. Miniaturas reales capturadas del visor (cuando WebGL está disponible), no modelos de ejemplo. Las miniaturas nuevas son de 560 × 350.
- Editor con barra de herramientas de iconos, etiquetas de herramienta y atajos, exportación agrupada, control de perspectiva, barra rápida, menús y cuadros de diálogo renovados. Los paneles siguen siendo desplazables y redimensionables; se conservan sus preferencias. Si quieres probar la nueva distribución predeterminada, usa Restaurar paneles.
- Transiciones de apertura, entrada de pantallas, menús, galería y paneles. Enfoque suave en escenas de hasta 2 millones de celdas, con cancelación al iniciar un gesto de cámara. Respeta la preferencia de movimiento reducido del sistema. En escenas grandes se omite la animación de cámara para evitar trabajo excesivo.
- Paso a paso: selecciona bloques o región y usa el centro del menú contextual («Paso a paso»). Registra un plano independiente, no altera los bloques. Los materiales corresponden al plano. El control de capas se sitúa abajo por defecto; materiales y plano superior pueden abrirse desde el dock.
- Corregir con IA (barra de herramientas): importa un diseño completo corregido dentro del mismo proyecto o borrador de pieza, creando una variante y conservando la anterior. En mundos importados, proyectos con construcciones registradas o protecciones, utiliza el flujo de parche autorizado; no reemplazamos el mundo completo. Los vínculos no se sincronizan automáticamente.
- Exportación de contexto con selector visual de alcance; vista previa de la pieza transformada antes de colocarla. Conserva los formatos de archivo y la base IndexedDB original.
- Se conserva el símbolo geométrico provisional de ImagiPlace. El logo definitivo de Affinity no fue adjuntado.

Pruebas de esta edición: sintaxis JavaScript de todos los módulos y navegación aislada en Chromium con almacenamiento en memoria y WebGL simulado (la navegación HTTP local y el acceso a WebGL fueron bloqueados). Se comprobó la apertura del editor, exportaciones desplegables, corrección en el mismo proyecto (2 variantes, 9 bloques en la corregida), paso a paso por selección (9 bloques en 1 capa) y cambio de pestañas. No se ha verificado todavía rendimiento real, migración de IndexedDB ni renderizado en Firefox. La inserción y los vínculos conservan la validación de 0.9.1; falta prueba real integral de esos flujos.

Antes de actualizar: exporta una copia completa desde 0.9.1. Extrae sobre la misma carpeta y utiliza el mismo origen/dirección del navegador. Esta edición conserva el paquete local de recursos de Minecraft de versiones anteriores; no es una edición preparada para redistribuir públicamente dicho paquete. No se ha publicado ni subido nada a GitHub.

Pruebas adicionales aisladas: alternancia de tema claro/oscuro, selección del alcance visual del contexto IA y previsualización de una pieza de 2 × 1 × 1 girada a 1 × 1 × 2. Todas completadas sin excepciones JavaScript en la sesión simulada.

## 0.9.3 — Menús contextuales e IA unificada

- Abre `index.html` directamente. El archivo de arranque `INICIAR.bat` ya no se distribuye. `tools/prepare_assets.py` es una herramienta de desarrollo de recursos y no se ejecuta al abrir la aplicación.
- Clic derecho (o Mayús+F10) sobre herramientas con el pequeño triángulo: opciones contextuales. Construcción, borrador y selección muestran la última modalidad elegida; selección en el visor mantiene su menú de acciones original. Superficie usa dimensiones con un eje de grosor 1.
- Figuras, transformaciones, piezas, materiales rápidos y tarjetas de biblioteca tienen acciones contextuales. Se conservan los atajos anteriores; los botones de modalidades agrupadas no desaparecen de su registro. El clic derecho sobre el visor sigue siendo contextual a los bloques o selección.
- Inicio: Nuevo proyecto, Importar (schematic o proyecto ImagiPlace) e Inteligencia artificial. El único acceso IA reúne abrir/pegar JSON, instrucciones, manuales y, desde un proyecto, exportación de contexto y correcciones. La detección distingue diseño y parche; los mundos protegidos/importados requieren un parche o elegir explícitamente un proyecto nuevo. Las correcciones conservan la variante anterior.
- Se alinearon diálogos, campos, contornos de foco y filas de botones. No se modificó el formato de proyectos ni la base de datos. Los materiales fijados son una preferencia local adicional.
- Antes de sustituir archivos, exporta una copia de seguridad completa y conserva la misma ruta local de `index.html`. Si actualizas encima de una carpeta previa, puedes borrar manualmente el antiguo `INICIAR.bat`.

## 0.9.6 — Construcción y compatibilidad

Abre `index.html` en la carpeta habitual. Antes de sustituir los archivos, exporta una copia de seguridad completa y conserva el mismo navegador, perfil y origen. No se ha modificado el esquema de almacenamiento de proyectos, piezas, variantes ni el protocolo JSON v1.

- Ajustes > Apariencia: animaciones según el sistema, completas, reducidas o desactivadas. El movimiento y tamaño de paneles se controla mediante eventos de puntero a nivel de ventana aunque falle su captura. Clic derecho en el encabezado para centrar o restaurar. Límites mínimos por panel y redistribución compacta; los contenidos largos conservan desplazamiento.
- Materiales: clic en la tarjeta completa, clic otra vez para quitar, Shift para rango; el ojo controla visibilidad. Aparecen Ocultar, Aislar, Reemplazar y Eliminar. El menú contextual permite eliminar por capas. El diálogo conserva rangos Y, regiones, coordenadas y revisión 3D, excluyendo regiones protegidas. Reemplazar permite todos los materiales seleccionados.
- Figuras: mantener clic izquierdo y mover para colocar sucesivas figuras, sin repetir la misma posición del arrastre. Un solo Ctrl+Z deshace la secuencia. Los tamaños grandes se muestrean con menor frecuencia para limitar el coste de cada movimiento.
- Paso a paso: nuevo estilo Construcción para ver contornos por celda en superficies visibles. Ctrl+clic o Ctrl+arrastrar remarca los bloques de la capa actual; repetir el gesto desmarca. Las marcas son temporales y se limpian al cambiar de capa, variante, construcción o proyecto. Color vinculado al acento o personalizado, intensidad y grosor desde Ajustes. El modo normal de edición conserva sus selecciones. No altera los archivos exportados.
- Idiomas: English y Español (es_es) son las dos opciones base. Descarga opcional o importación JSON; otros idiomas se agregan manualmente. Las traducciones regionales de versiones previas siguen en almacenamiento, pero no aparecen como opciones base; el selector usa Español si está instalado, English si no.
- IA: instrucciones ampliadas, manual con catálogo y cuatro diseños JSON de referencia. Diagnosticar diseño comprueba el resultado compilado y señala posibles problemas de puertas, apoyos, bloques aislados, escaleras de esquina y sobrescritura de ornamentos. El diagnóstico es heurístico, no verifica estética ni toda la física Minecraft. El flujo de parches mantiene sus autorizaciones existentes. Los cuatro ejemplos se han compilado con el catálogo incluido; el árbol no usa `persistent` porque el catálogo actual no admite ese estado. Los ejemplos aún no tienen capturas del motor 3D real.

Pruebas: comprobación de sintaxis JavaScript, compilación y enlace GLSL ES 3, navegador Chromium con WebGL y almacenamiento simulados, movimiento reducido y captura del puntero forzada a fallar, acciones de materiales, ejemplos IA, marcas temporales y lógica de dos figuras con un historial. Pendiente verificar en Firefox real y en el equipo del usuario, rendimiento con islas grandes, descarga externa de idiomas, aspecto real de contornos, migración con datos existentes. No se añadió ajuste separado de transparencia de capas superiores; siguen las vistas de contexto/aislada existentes.

## 0.9.7 — Referencia de apoyo en paso a paso

Actualización urgente sobre 0.9.6, sin cambiar el almacenamiento ni los formatos de proyectos.

- En Paso a paso, selecciona Construcción en los estilos del visor. Por defecto, cada bloque de la capa actual que tiene una celda ocupada justo debajo se tiñe de ámbar (o azul si el color de capa se parece al ámbar). Los demás conservan el resaltado de capa habitual. En Y=0 no hay bloque inferior.
- La leyenda superior cuenta los bloques con y sin bloque debajo; el botón Apoyo permite activar o desactivar esta ayuda. En Ajustes > Apariencia > Referencia de apoyo, se puede elegir un color personalizado y su intensidad.
- La comprobación usa el mundo real del proyecto, no la malla visible, incluso con una construcción aislada. Cuenta celdas no vacías (incluye materiales transparentes, líquidos y modelos parciales); no simula la física ni comprueba si una superficie es apta para sostener un bloque en Minecraft.
- Se conservan los contornos de Construcción y las marcas manuales de Ctrl + clic; el plano superior también muestra el color de apoyo. Las marcas siguen teniendo el comportamiento de la versión anterior, no son un registro persistente de construcción.
- Pruebas: sintaxis JS; malla de prueba con aire, cave_air, bloque sólido y transparente, capa inferior, marcas, cambio de modo, desactivación y construcción aislada; comparación de la cuadrícula antes y después; compilación y enlace del shader en OpenGL ES 3 mediante EGL. No se pudo abrir la aplicación en Chromium por restricciones del entorno; queda pendiente la prueba visual real en Firefox.

Actualización: realiza una copia de seguridad, extrae y sustituye los archivos en la carpeta habitual, y abre index.html como antes. No borres los datos del navegador.

## 0.9.7.1 — Ajuste de referencia entre capas
- La barra Apoyo permanece visible durante Paso a paso e indica si el modo Construcción y el resaltado están activos. Permite activarlos desde ahí.
- Clasificación del shader por etiqueta entera plana, no por alfa interpolado. Contraste más sólido y mejor visibilidad en materiales transparentes.
- Avisos cuando no hay bloques debajo o la vista completa puede ocultar la capa.
- No cambia proyectos ni exportaciones. La causa exacta del fallo reportado en Firefox no se ha reproducido; pruebas de píxeles en OpenGL ES, no en el navegador del usuario.

## 0.9.8 — Referencia de dos capas

- En Paso a paso, usa **Capas visibles → Anterior + actual** en la barra de referencia superior. Se muestran solo Y actual e Y−1, con la inferior oscurecida. En Y=0 no hay capa previa. Vista habitual restaura el comportamiento anterior.
- Funciona independientemente del estilo visual y conserva la selección de proyecto/construcción. En una construcción aislada se incluyen también los bloques del proyecto justo debajo de los bloques objetivo.
- El color de apoyo funciona en Arquitectura y Construcción. No cambia los materiales, marcas, progreso ni archivos exportados.
- La preferencia se guarda localmente. Base: 0.9.7.1, con el contraste de apoyo reforzado.
