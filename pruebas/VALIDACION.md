# ImagiPlace 1.1 · Informe de aceptación

20 de diciembre de 2026 · Pruebas locales sobre la distribución 1.0 suministrada y su actualización 1.1.

## Resultado y alcance

**Se corrigió una causa reproducible del corte gráfico.** En una espera controlada con la isla, la 1.0 redimensionó el lienzo sin dibujar y se vio negro. La 1.1 mantuvo la vista durante la misma espera. En la serie principal, las tres configuraciones sumaron nueve cambios de resolución sin dibujo en 1.0 y cero en 1.1, incluyendo una espera inducida por configuración. Este recuento no equivale a nueve pantallazos observados por el usuario.

**Queda pendiente la validación gráfica en Windows y Firefox con la RTX 2060 SUPER, Minecraft y OBS simultáneos.** Aquí Chromium utilizó renderizado por software. Firefox ejecutó el núcleo WASM y la ruta de recuperación, pero su controlador no creó un contexto WebGL 2. Tampoco se ejecutó Minecraft para comprobar la producción de la granja. Las pruebas cubren el editor y el plano.

| Criterio | Resultado | Evidencia |
|---|---|---|
| Base y migración | Conforme en bibliotecas temporales. Misma ruta y cambio de ruta mediante copia. Restauración aditiva repetida, vínculos reasignados, proyectos, variantes, protecciones y avance. Interrupción transaccional sin sustitución parcial. | [Migración](evidencia/migracion.txt), [continuidad](evidencia/continuidad11.txt) |
| Isla, cúpula y estructura pequeña | Caso de borrado por cambio de resolución corregido en Chromium. Cúpula y puerta conservan contenido y dibujo. Los ensayos cortos no permiten garantizar igualdad de velocidad. | [Mediciones](evidencia/estabilidad.json), [comparación](evidencia/paridad.txt) |
| Motores y navegadores | Chromium con WASM y con JavaScript, sin conexión. Pérdida y recuperación WebGL inducidas. Firefox parcial por falta de WebGL 2. | [Integración](evidencia/integracion.txt), [Firefox](evidencia/firefox.txt) |
| Delimitador y catálogo | Conforme en escenarios probados. Opacidad, grosor, ocultación y restauración sin recorte. Búsqueda localizada, origen y cantidad, registro con huecos, capa, propiedades, consentimiento, cancelación y deshacer agrupado. | [Interfaz](evidencia/interfaz11.txt), [catálogo](catalogo.json), [auditoría](auditoria.json) |
| Materiales por capa | Cerrado al inicio, persistencia de tamaño y posición, cambio de plan, altura negativa, capa vacía, marcas individuales y de capa, pilas y no apilables. Excluye el apoyo, referencias y flujo calculado. | [Interfaz](evidencia/interfaz11.txt), [Granjas](evidencia/granjas.txt) |
| Granjas | Once tipos de referencia. Selección 3D, posición decimal, giro, duplicado, borrado, deshacer y rehacer, copia, extracción, espejo, guía, respaldo, variantes y exportación. Diez escenarios de agua, cancelación e invalidación al editar. | [Granjas](evidencia/granjas.txt), [continuidad](evidencia/continuidad11.txt) |
| Asistencia externa | Esquemas v1 y v2 comprobados, 13 diseños validados y compilados. Vista previa, contexto acotado, parches mixtos y de referencias, rechazos y protección del original. | [Generación](evidencia/generar.txt), [resultados por diseño](../manuales/resultados.json), [integración](evidencia/integracion.txt) |
| Regresión de la 1.0 | Construcción y borrado, figuras persistentes, selección, menús, paneles, idioma, guía, capas, comparación, guardado, Litematica y recuperación. | [Editor](evidencia/editor.txt), [robustez](evidencia/robustez.txt) |
| Identidad visual y adaptación | Capturas del editor, paneles opcionales y temas. Doce combinaciones de ancho y escala CSS para diálogos. Botón de capa comprobado a 1280, 1366, 1600 y 1920 px. | [Geometría](evidencia/capturas.txt), [galería](capturas/) |
| Distribución local | Arranque con rutas relativas, fuentes y binario WASM coincidente con la copia incrustada. El empaquetador comprueba los archivos, JSON, recursos, dependencias y CRC al reabrir el ZIP. | [Compilación](../FUENTES.md), [empaquetador](../tools/empaquetar.py), [manifiesto](../MANIFEST.sha256) |

Estos resultados corresponden a los casos concretos adjuntos. No se examinó ni modificó una biblioteca personal. El historial de deshacer ya era de sesión en 1.0. Una copia antigua no transporta preferencias que esa versión solo almacenaba en el perfil. Las nuevas copias permiten restaurar preferencias con confirmación.

## Investigación del corte

Se usó la isla exacta del encargo en el navegador local. Los cuatro elementos del manifiesto del encargo y las 118 entradas del manifiesto interno de la base pasaron la verificación SHA-256. Los originales se conservaron sin cambios. Se excluyeron los archivos `.litematic` y el JAR de la entrega. Las dos capturas privadas que siguen permiten comparar el mismo encuadre.

| Entrada | SHA-256 |
|---|---|
| ImagiPlace_1.0.zip | `799cf2eb76f38bd540825fc64d7cfbb5e1b38de67a89336f6ed21060a201ee59` |
| Isla Completa.litematic | `42bc6c4d5e6062a0da78c218cfe7477f304512c5135bd26f9d69fcc628f5861d` |
| CUPULA.litematic | `7ef2c6b0c7e3d82bbd1e73ea0d519d1b725d93e3e577a80a8a97852db9bfd775` |
| WASM de ambas versiones | `b332794297dc676e663b36fa3b959a5033f5e79488a857d7dacfa19e1914bfa3` |

### Antes · 1.0

![La isla desaparece durante la espera tras cambiar la resolución](capturas/isla-100-espera.png)

### Después · 1.1

![La imagen anterior permanece durante la misma espera](capturas/isla-110-espera.png)

### Qué se pudo reproducir

El controlador de la 1.0 asignaba el ancho y el alto internos del lienzo antes de decidir si había pasado el intervalo de FPS y si la GPU podía recibir el siguiente dibujo. Ese cambio descarta la superficie. Si el dibujo se aplazaba, quedaba un intervalo en el que la interfaz seguía disponible y el visor se veía negro. Una escena de más de dos millones de celdas puede cambiar de resolución también al entrar o salir del movimiento adaptativo.

[estabilidad.py](estabilidad.py) ajusta en cuatro píxeles el ancho CSS, solicita movimiento y prolonga artificialmente la espera fijando la marca del último dibujo 1.800 ms en el futuro. El retardo permite capturar el defecto y **no representa la duración del corte real**. La prueba registra el tamaño interno y el contador de dibujos en la misma invocación. Después restablece la marca, el movimiento y el estilo. Las series normales transcurren sin ese retardo.

En 1.1 se calcula el tamaño deseado, se comprueba la disponibilidad de la malla, el limitador y la sincronización gráfica y se cambia la resolución justo antes de presentar la escena. Durante una reconstrucción se conserva la imagen presentada hasta que el trabajo vigente está listo. Una reconstrucción larga puede retrasar la respuesta visible de la cámara. Al ocultar la pestaña se interrumpe la programación de dibujos y al volver se solicita uno. Se mantienen los sectores, el descarte por visibilidad, el límite de FPS y la resolución adaptativa.

### Qué sigue siendo una hipótesis

La publicación de sectores incompletos y el cambio de buffers durante el armado de geometría eran otras vías posibles de imagen incompleta. Se protegió la presentación durante esas operaciones. Los registros de cámara estable no muestran reconstrucciones completas, pérdidas de contexto ni crecimiento sostenido de malla. No se estableció un vínculo causal con el descarte de sectores, la precisión de profundidad, un fallo de Worker o el agotamiento de memoria del controlador. No se descartan causas distintas en el equipo real. La recuperación forzada de contexto es una prueba independiente.

## Mediciones del visor

Debian 13, Python 3.12, Playwright 1.62, Chromium 158.0.8127.0 con ANGLE y SwiftShader por CPU. Ventana inicial de 1280 × 720, seguida de 1350 × 764 para el cambio de tamaño. Mismo encuadre inicial, recorrido, archivo y perfil en cada pareja. La resolución interna se adapta. Las series largas se ejecutaron durante el desarrollo después del ajuste del motor. Algunas compartieron CPU con otras tareas. Los tiempos miden este entorno de software y no predicen el uso de GPU o los FPS de una tarjeta dedicada.

**Isla Completa.** Volumen de 460 × 111 × 297 y 654.940 bloques. En la vista inicial, cada versión con WASM examinó 3.857 sectores y retuvo 585 con malla, con 1.170 buffers creados y 35.381.648 bytes estimados de vértices e índices. La prueba adicional en JavaScript retuvo 585 sectores y 45.369.648 bytes. Esta cuenta no incluye atlas, archivos, copias en memoria, intermediarios del navegador ni memoria total del controlador.

En cada versión y perfil se hicieron tres rondas de 60 segundos en reposo y al menos 60 segundos de órbita, zoom y desplazamiento combinados. Los FPS de movimiento están en orden de ejecución. Los dos últimos campos son acumulados al terminar cada secuencia completa, incluido el cambio controlado, la edición, los paneles y las capas.

| Versión | Perfil | FPS por ronda | Dibujos en reposo | Cambios de tamaño | Cambios sin dibujo |
|---|---|---|---:|---:|---:|
| 1.0 | Ligero | 0,83 / 0,88 / 0,88 | 0 | 5 | 1 |
| 1.1 | Ligero | 0,83 / 0,88 / 0,47 | 0 | 3 | 0 |
| 1.0 | Equilibrado | 0,45 / 0,62 / 0,60 | 0 | 11 | 4 |
| 1.1 | Equilibrado | 0,43 / 0,58 / 0,58 | 0 | 9 | 0 |
| 1.0 | Calidad | 0,72 / 0,55 / 0,72 | 0 | 11 | 4 |
| 1.1 | Calidad | 0,73 / 0,57 / 0,75 | 0 | 9 | 0 |

No hubo dibujos nuevos en las 18 ventanas quietas. En las 18 ventanas de movimiento no se registraron limpiezas sin envío de malla ni errores GL en los puntos muestreados. El defecto se observó en las transiciones. La resolución de la medición y la variación entre rondas no justifican atribuir un aumento de FPS a la actualización.

**Interpretar las vistas vacías.** `vacios` cuenta una llamada a `clear` sin un nuevo envío de malla del mundo. `resizeSinDibujo` cuenta un cambio de tamaño sin un nuevo fotograma. Pueden suceder por separado. No se leyeron todos los píxeles de todos los fotogramas. La guía por pares en Y=20 y Y=19 usa las alturas 18, 19 y 20, que en esta isla tienen cero bloques. En la serie principal, los recuentos acumulados de `vacios` fueron 3, 4 y 4 en 1.0 y 3, 3 y 3 en 1.1. En la 1.1 los tres ocurrieron en la parte que incluye estas vistas intencionadamente vacías.

**Control con capas ocupadas.** Se repitió el protocolo con Equilibrado, una ronda corta de 10 + 10 segundos y registro de cada etapa. Se eligió Y=31 con 40.588 bloques, su apoyo Y=30 con 73 y la siguiente vista con Y=29 y 69 bloques. Se incluyeron cambio de tamaño, panel, edición y deshacer, cambio de capa y regreso desde otra pestaña. Las limpiezas sin envío de malla pasaron de 2 a 0 y los cambios de tamaño sin dibujo de 2 a 0. La prueba independiente con JavaScript en Ligero de 8 + 8 segundos también terminó en 0 y 0. No hubo pérdidas espontáneas de contexto.

**Verificación adicional de la aplicación integrada.** La serie `final-isla` se hizo tras integrar Granjas y el resto de la interfaz. En Equilibrado con WASM hubo cero dibujos en 60 segundos de reposo y 49 fotogramas en 60,001 segundos de movimiento (0,82 FPS). Se registraron cinco cambios de tamaño durante el protocolo completo. Ninguno se quedó sin dibujo. Tras editar y deshacer, visitar las capas pobladas y volver desde otra pestaña, se conservaron los 654.940 bloques sin limpiezas vacías, pérdidas de contexto o errores GL registrados.

**Controles breves.** Una ronda de 6 + 6 segundos con Ligero más las transiciones en cada versión. La cúpula de 81 × 82 × 88 con 148.359 bloques pasó de 3,67 a 3,00 FPS y la puerta de 89 bloques pasó de 29,32 a 28,45 FPS. Ambos casos pasaron de un cambio de tamaño sin dibujo inducido a cero. Son controles de funcionamiento breves. La muestra y la carga compartida impiden descartar diferencias de rendimiento. Los datos canónicos de la cúpula y la puerta se conservaron.

**Interacción local con la isla.** En [interaccion.txt](evidencia/interaccion.txt) se registran de forma separada la cámara y las operaciones hasta el final del trabajo de malla. No miden el tiempo físico del monitor.

| Acción | Muestras | P50 | P95 | P99 | Resultado |
|---|---:|---:|---:|---:|---|
| Intervalo entre dibujos de cámara | 51 | 1.144,9 ms | 1.300,2 ms | 1.329,4 ms | 0,88 FPS, sin reconstrucción completa |
| Cambios alternos en una celda | 50 | 7,4 ms | 31,4 ms | 156,9 ms | Máximo de un sector por cambio, valor y total originales recuperados |
| Cambios de capa en guía de dos alturas | 20 | 31,5 ms | 340 ms | 467,7 ms | Entre 551 y 1.102 sectores parciales por salto, sin reconstrucción completa |

Los tres guardados de prueba tardaron 716, 300 y 280 ms. Para una medición propia usa una copia del proyecto y repite el mismo recorrido.

En [estabilidad.json](evidencia/estabilidad.json), `base` significa 1.0 y `actual`, 1.1. Sin sufijo corresponden a Ligero. `seg-before` y `seg-after` son las pruebas con capas ocupadas. `isla-js` fuerza el motor alternativo. Cada serie registra intervalos P50/P95/P99, llamadas al planificador, dibujos, limpiezas, llamadas de malla, sectores completos y parciales, buffers creados y liberados, tamaño, bytes estimados, errores GL y eventos de pérdida y restauración. Los objetos `delta` expresan diferencias por intervalo. Los contadores de sectores completos y parciales representan sectores procesados.


## Controles de contenido y de regresión

- **Mundos y estados.** Se compararon tamaño, origen y huellas SHA-256 de los estados usados y de la rejilla con índices normalizados entre 1.0 y 1.1. Coinciden los 11 diseños anteriores, la cúpula y la isla. Las imágenes del diseño de 1.422 bloques obtenidas a [corta distancia en 1.0](capturas/vista-100-cerca.png) y [en 1.1](capturas/vista-110-cerca.png) son idénticas byte por byte. También coinciden [la lejana en 1.0](capturas/vista-100-lejos.png) y [en 1.1](capturas/vista-110-lejos.png).
- **Respaldo.** Se generó una copia real de prueba en 1.0 y se restauró dos veces en 1.1. Se probaron un fallo inyectado, la conservación de los bytes originales y los conflictos al publicar un vínculo. Con una misma URL, se recompuso la distribución en un directorio temporal y se reabrió la biblioteca. Se conservaron la huella, las variantes, registros y marcas, controles, perfil, color, favoritos y posición de panel.
- **Compatibilidad.** Las pruebas de integración registraron 55 comprobaciones internas con WASM y 54 en JavaScript. Coincidieron 15 conjuntos de datos, entre ellos los 13 ejemplos. Se cubrieron selección exacta, contexto de solo lectura, rechazo fuera de alcance, transacción de variante, importación cancelada, origen negativo, varias regiones, cruce de palabra NBT y ciclo de exportación e importación.
- **Catálogo.** La revisión de 1.310 modelos no encontró iconos ausentes. Hay 30 observaciones sobre representaciones aproximadas o símbolos. El registro incluye además las variantes de aire. Se revisaron por separado estados representativos, entre ellos palanca, escalera, cama, muro, raíl y cofre. Esto no garantiza una reproducción exacta de todos los modelos o combinaciones de estados. [Ejemplo de la selección visual](capturas/18-catalogo.png).
- **Guía.** Se comprobó la distinción entre resaltado temporal y avance guardado, los modos Arquitectura y Construcción, el apoyo de la capa anterior, la selección exclusiva de una ampliación y una ampliación que solo contiene referencias. [Panel por capa](capturas/16-materiales-capa.png) y [delimitador](capturas/17-delimitador.png).
- **Granjas.** Se verificó que el canal conserva 200 bloques y genera 19 celdas en su trazado, incluidas las fuentes. El plano de hierro contiene 569 bloques, tres camas de dos mitades, tres aldeanos, zombi y referencia AFK. Se comprobaron zanja doble, fuentes, salida del trazado, duplicación, giro y recuperación de contexto con el visor técnico activo. Los archivos `.imagiplace` y de respaldo mantuvieron las referencias. La exportación regenerada de Litematica conservó los bloques y no incluyó NBT de entidades.
- **Agua.** Pruebas individuales de alcance horizontal, caída con reinicio, barreras de piedra, cartel y trampilla, fuente renovable activada y desactivada, bloque anegado, columna sobre magma, columna sobre arena de almas y límite de cálculo. También se canceló la tarea y se invalidó el resultado tras editar. El cálculo aproximado no predice con exactitud caras parciales, entidades, empuje, tasas de producción ni actualizaciones del juego.
- **Parches.** Se rechazaron once entradas de diseño inválidas y seis casos de permisos o cambios de referencia inválidos. Se comprobó la ausencia de alteraciones durante la vista previa, un parche mixto y otro que solo modifica una referencia. Los rechazos intencionados de [fixtures](fixtures/) son pruebas negativas y no forman parte de los [ejemplos importables](../ejemplos/).
- **Firefox 153.0.** Con el navegador Linux sin pantalla se recibió `FEATURE_FAILURE_WEBGL_EXHAUSTED_DRIVERS`. La pantalla de recuperación informó del problema y descargó una copia de la biblioteca vacía del perfil de prueba. En Chromium también se probó la recuperación con WebGL bloqueado. El motor JavaScript alternativo sustituye el cálculo WASM y sigue necesitando WebGL 2 para dibujar.

## Cómo repetir las pruebas

Trabaja en una copia de desarrollo extraída en una carpeta nueva. Los scripts de generación actualizan manuales, ejemplos y capturas de esa copia. Usa los originales del encargo solo como entradas y revisa que sus huellas coincidan. Las pruebas utilizan contextos de navegador temporales. Puedes fijar `CHROMIUM` a la ruta de un navegador compatible si quieres utilizar otro ejecutable de Chromium. El instalador de herramientas de prueba requiere conexión, la página se abre localmente.

```sh
python -m pip install -r pruebas/requirements.txt
python -m playwright install chromium firefox
python pruebas/generar.py
python pruebas/integracion.py
python pruebas/editor.py
python pruebas/robustez.py
python pruebas/interfaz11.py
python pruebas/granjas.py
python pruebas/capturas.py
python pruebas/migracion.py "../base/ImagiPlace_1.0.zip"
python pruebas/continuidad11.py "../base/ImagiPlace_1.0.zip"
python pruebas/paridad.py "../base/ImagiPlace_1.0.zip" "../datos/CUPULA.litematic" "../datos/Isla Completa.litematic"
python pruebas/interaccion.py "../datos/Isla Completa.litematic"
```

Para la comparación, extrae la base 1.0 sin cambios en `../referencia`. Sustituye `../datos` y `../base` por tus rutas de prueba. Desde 1.1 utiliza el mismo script en las dos carpetas. Repite las dos primeras órdenes con `light`, `balanced` y `quality`. Repite también los controles de cúpula y puerta cambiando el argumento de carpeta. La opción `--foto` toma la captura durante la espera inducida.

```sh
python pruebas/estabilidad.py ../referencia "../datos/Isla Completa.litematic" --perfil balanced --veces 3 --segundos 60
python pruebas/estabilidad.py . "../datos/Isla Completa.litematic" --perfil balanced --veces 3 --segundos 60
python pruebas/estabilidad.py ../referencia "../datos/Isla Completa.litematic" --perfil balanced --veces 1 --segundos 10 --capas --foto antes.png
python pruebas/estabilidad.py . "../datos/Isla Completa.litematic" --perfil balanced --veces 1 --segundos 10 --capas --foto despues.png
python pruebas/estabilidad.py . "../datos/Isla Completa.litematic" --js --capas --veces 1 --segundos 8
python pruebas/estabilidad.py . "../datos/CUPULA.litematic" --veces 1 --segundos 6
python pruebas/estabilidad.py . ejemplos/puerta.json --veces 1 --segundos 6
```

Para las pruebas del visor en una sesión con pantalla y aceleración nativa, define `GRAFICOS=nativos` y `MOTOR_NAVEGADOR=f` para Firefox o `MOTOR_NAVEGADOR=c` para Chromium antes de ejecutar `estabilidad.py`. El navegador instrumentado de Playwright puede diferir del perfil que utilizas a diario.

### Diagnóstico en el equipo de destino, sin instalar herramientas

1. Con una copia de seguridad guardada, abre el HTML en el navegador habitual y carga una copia de la isla. Apunta resolución, escala del sistema, versión del navegador y si están abiertos Minecraft y OBS. Anota el perfil gráfico y la actividad de ambos programas. Si usas el modo Ligero, mantén los líquidos quietos para medir el reposo.
2. Desde **Ajustes → Rendimiento → Medir 60 segundos**, deja quieto el visor y guarda el informe JSON al terminar. Vuelve a medir orbitando, desplazando y acercando la cámara. Repite tres veces en cada perfil en las mismas condiciones. Para aislar la carga adicional, compara con los otros programas cerrados.
3. En una medición separada, cambia de capa en Y local 31 y 30, pliega y despliega el catálogo, modifica un bloque y deshazlo, cambia el tamaño de ventana y pasa a otra pestaña y vuelve. Para comparar, repite con la cúpula y un diseño pequeño. El informe incluye el motor, el perfil, el tamaño del lienzo, los tiempos, las esperas y los cambios de tamaño.
4. Si se aprecia un corte, anota en qué acción y segundo ocurrió. Diferencia el visor negro de una pérdida de la ventana completa. Compara el informe con una grabación local si dispones de ella. Un contador de sectores visibles a cero puede ser correcto al apuntar fuera del modelo o en una capa vacía. El informe local no registra el porcentaje total de GPU.
5. Para revisar el modo alternativo, abre el HTML agregando `?motor=js` al final de su dirección. Hazlo después de cerrar la otra instancia. El motor activo figura en Rendimiento. Repite una prueba con una copia y guarda su informe por separado.

El informe no certifica el rendimiento en hardware no disponible ni la viabilidad en supervivencia de una construcción. Los límites, el comportamiento de vínculos y la conservación de NBT se explican en [LEEME](../LEEME.md) y en [Granjas](../manuales/GRANJAS.md).

