# Granjas · Guía de construcción para Java 26.4

**Granjas** añade indicaciones sobre tu proyecto. Puedes seguir usando el catálogo de bloques, las formas, las variantes y el paso a paso. Los modelos son referencias estáticas. No se ejecutan criaturas, física, combate, redstone, aparición de entidades ni ciclos del juego.

## Primer recorrido con el canal

1. Abre **Inteligencia artificial → Granjas → Ver ejemplos** o importa [canal.json](../ejemplos/canal.json). Comprueba la vista previa. El volumen es de 13 × 6 × 9 y contiene 200 bloques. Crea el proyecto.
2. En **Diseño** pulsa **Granjas** y abre **Entidades**. Identifica la gallina y la vagoneta con tolva. Puedes ocultar los modelos o comprobar el espacio que ocupan.
3. En **Agua** pulsa **Calcular agua** y activa las direcciones. Observa las dos fuentes del extremo oeste y la columna de prueba sobre arena de almas. Oculta el flujo para comparar las fuentes que tendrás que colocar.
4. En **Paso a paso** abre **Materiales** con el botón junto a las flechas. Alterna **Todos** y **Pendientes**. El recuento se limita al plan y a la capa de trabajo. No suma la capa anterior, las referencias ni el trazado de agua.
5. Abre **Granjas → Guía** y salta al ID `cart`. La posición de los pies es [4,25 / 1,1 / 7,5] en coordenadas locales, orientada hacia el este. En JSON se escribe `[4.25, 1.1, 7.5]`. Descarga la guía y guarda el proyecto.

![Canal y trazado calculado](../pruebas/capturas/15-agua.png)

## Cómo situar una referencia

En **Entidades** elige **Nueva referencia** y una miniatura. Con **Colocar en 3D**, pulsa en el visor sobre la cara deseada. Para ajustar la posición con precisión, introduce X, Y, Z y el giro y pulsa **Añadir aquí** o **Aplicar**. Puedes dejar una nota para el montaje. Selecciona una referencia por su ID o con **Seleccionar en 3D**. Usa **Mover en 3D**, el giro de 90°, **Duplicar** o **Eliminar**. Ctrl + Z y Ctrl + Y revierten y repiten la edición de la sesión. Cancela la acción de colocación antes de retomar el dibujo.

El punto se sitúa en el centro de los pies o de la base. X crece al este, Y hacia arriba y Z al sur. La capa se determina redondeando Y hacia abajo. La coordenada de mundo se obtiene sumando el origen del proyecto. La posición local debe quedar dentro del volumen. El giro se mide desde el sur.

| Giro | Hacia | Eje |
|---:|---|---|
| 0° | Sur | +Z |
| 90° | Oeste | −X |
| 180° | Norte | −Z |
| 270° | Este | +X |

El catálogo incluye aldeano, zombi, saqueador, gólem de hierro, vaca, oveja, cerdo, gallina, vagoneta, vagoneta con tolva y observador AFK. El observador marca una posición del jugador y aparece en un recuento aparte. Las siluetas geométricas y los volúmenes orientativos de adulto ayudan a verificar el espacio ocupado. Los avisos pueden marcar intersecciones con un bloque parcial que en el juego sí dejaría espacio. Se permiten solapamientos intencionados dentro del área editable. No se aceptan pies fuera de límites ni cambios sobre celdas protegidas.

En **Guía**, escribe una indicación por línea para la puesta en marcha y las condiciones y pulsa **Guardar instrucciones**. En Paso a paso se consultan las indicaciones y las referencias de la capa actual. El archivo **Guia_Granjas.json** incluye todas las alturas del plan consultado, el origen, las posiciones locales y de mundo, los giros y las notas. Si quieres la guía global, selecciona el proyecto completo. Las alturas pueden ser negativas en el mundo.

## Qué calcula el agua

Coloca las fuentes como bloques reales de agua de nivel 0. Usa `waterlogged=true` solo cuando el bloque lo admita. Deja aire en el volumen que ocuparía la corriente. Las flechas muestran una dirección orientativa por celda. **Calcular agua** crea una tarea local cancelable. Al editar los bloques se invalida el resultado y se puede repetir el cálculo. Cerrar Granjas descarta esa vista. No hay un cálculo permanente en segundo plano.

| Situación | Lectura del trazado |
|---|---|
| Suelo plano | Se muestran la fuente y hasta siete pasos horizontales de nivel creciente. Se priorizan caídas próximas mediante una búsqueda de pendiente de hasta cuatro pasos. |
| Caída | El flujo continúa hacia abajo y al tocar suelo puede extenderse otra vez. Al llegar al borde del proyecto aparece un aviso si puede salir del espacio. |
| Dos fuentes vecinas | Con **Conversión de fuentes**, una celda con dos fuentes laterales y apoyo sólido o una fuente inferior puede mostrarse como renovada. Desactiva la opción para comparar. |
| Agua contenida | Un bloque anegado actúa como origen. Se aproximan las caras de losas y trampillas. Los carteles y trampillas secos se consideran barreras. Otras formas parciales se tratan de manera conservadora. |
| Columna | El trazado marca la subida sobre arena de almas y el descenso sobre magma a través de fuentes verticalmente contiguas. Comprueba que no haya agua corriente intercalada. |
| Schematic existente | Se conservan los bloques y niveles importados. El cálculo parte de fuentes. Las corrientes ya guardadas no se convierten en fuentes nuevas por el hecho de importarlas. |

El trazado tiene topes de 18.000 celdas, 90.000 entradas de trabajo y 550.000 visitas de pendiente. Si aparece **Trazado parcial**, extrae una pieza con todo el circuito y sus paredes. Una zona sin color en un cálculo incompleto no garantiza que vaya a quedar seca. El orden de actualización, el empuje de objetos, los bloques móviles, las colisiones exactas y los cambios durante la partida quedan fuera del cálculo. Comprueba siempre el sentido final en una copia creativa.

## Ejemplo de hierro

Abre [granja_hierro.json](../ejemplos/granja_hierro.json). Es un plano de ensayo de 15 × 12 × 15 con 569 bloques, tres aldeanos, un zombi y un puesto AFK. Permite revisar geometría, contención y orden de montaje. Falta probarlo en Minecraft para confirmar la aparición, el transporte y la producción.

![Granja de hierro con sus fuentes y flechas](../pruebas/capturas/19-hierro.png)

1. **Recogida.** Empieza en Y=0. Comprueba la orientación de las 21 tolvas y el cofre en [11, 0, 10]. Lanza objetos de prueba desde los extremos y revisa la llegada. Mantén acceso al almacén.
2. **Refugio.** Prepara las tres camas. Los aldeanos se indican con X de 6,5 a 8,5, Y=1 y Z=4,5. Comprueba que los tres duerman antes de exponerlos al zombi. Reserva espacio y un acceso seguro para transportarlos.
3. **Amenaza.** Sitúa al zombi en [7.5, 1, 2.5] con techo y etiqueta en una dificultad compatible. Prueba el cierre manual de la línea de visión con la trampilla superior durante el descanso. Ajusta su posición si alguno sigue viendo al zombi. El plano no automatiza ese ciclo.
4. **Plataforma.** En Y=6 comprueba la superficie de aparición, la altura libre y las paredes. La zanja ocupa Z=10 y 11. Revisa las 18 hogueras y los carteles de ambos lados. Coloca las nueve fuentes en Y=7, Z=3, desde X=3 hasta 11. El cálculo de este ejemplo muestra 63 celdas de flujo hacia el sur. Comprueba que un gólem pueda entrar en la zanja sin atascarse y que se recojan los objetos.
5. **Prueba en el mundo.** Aísla superficies vecinas, retira los gólems cercanos y revisa el descanso y la visión de cada aldeano durante varios ciclos. Verifica la distancia de simulación desde [7.5, 1, 13.5]. El puesto AFK es una sugerencia de observación. Las condiciones de tu servidor, mods o reglas pueden cambiar el resultado.

### Criterios de la versión de referencia

Para Java 26.4 se consultaron en modo lectura las comprobaciones del cliente de referencia. En la ruta de pánico se busca un mínimo de tres aldeanos aptos. Se comprueban el sueño reciente y la ausencia de detección reciente de gólems. La comprobación periódica de pánico tiene un intervalo de 100 ticks y consulta aldeanos en un entorno ampliado en 10 bloques. El procedimiento de aparición intenta hasta diez posiciones con parámetros horizontal 8 y vertical 6. Estas cifras explican el aislamiento y las comprobaciones de montaje. No garantizan una posición concreta ni un ritmo de producción.

Para contrastar estas reglas en una copia de la edición correspondiente, las referencias técnicas son `VillagerPanicTrigger.tick`, `Villager.spawnGolemIfNeeded`, `Villager.golemSpawnConditionsMet` y `Villager.wantsToSpawnGolem`. Para los parámetros del agua se revisaron `WaterFluid.getSlopeFindDistance`, `WaterFluid.getDropOff`, `WaterFluid.canConvertToSource` y `FlowingFluid.getNewLiquid`. No se distribuyen las clases del juego. El trazado de ImagiPlace es una aproximación geométrica independiente.

Como contexto, se consultaron las páginas oficiales de [Java 26.4](https://www.minecraft.net/en-us/article/minecraft-java-edition-26-4), [gólems de hierro](https://www.minecraft.net/en-us/article/meet-iron-golem), [agua](https://www.minecraft.net/en-us/article/block-week-water) y [arena de almas](https://www.minecraft.net/en-us/article/block-week-soul-sand). Los artículos generales no documentan todos los parámetros internos.

## Intercambio y correcciones con una IA externa

Usa **Instrucciones para IA · Granjas** desde el modo técnico o la pestaña **Granjas** de asistencia. [granjas.txt](granjas.txt) contiene el contrato para copiar. Pide a la IA externa que indique versión, fuentes, supuestos y comprobaciones necesarias. Si quieres replicar un vídeo, comparte material que esa IA pueda consultar y pide marcas de tiempo. La aplicación trabaja localmente sobre el JSON que tú importas.

- Un diseño sigue siendo `imagiplace-design` v2. El [esquema v2](schema_v2.json) admite en la raíz el objeto opcional `farm`. Requiere `edition` con valor `java`, `version` con valor de texto `26.4` y `entities` con hasta 512 referencias. Admite `steps` y `conditions`. Cada lista tiene hasta 100 líneas de 1 a 500 caracteres.
- Cada entrada lleva `id` único, `type`, `pos` decimal local, `yaw` entre 0 incluido y 360 excluido y opcionalmente `note` de hasta 320 caracteres. Usa los nombres y tamaños de [granjas.txt](granjas.txt). La coordenada es final, incluso al utilizar módulos. Las referencias quedan fuera de las operaciones de bloque.
- Para corregir un proyecto, autoriza solo la región necesaria y exporta el contexto de esa variante. El resumen es de lectura. La IA debe copiar `size` y `contextId` de tu autorización en el parche v2. El parche admite altas o versiones completas de referencias por ID y bajas en `remove`. Con un cambio exclusivamente de referencias, `operations` puede ser una lista vacía. Tanto la celda de los pies anterior como la nueva deben estar autorizadas. El parche no admite instrucciones globales.
- Revisa la vista previa de bloques y referencias y confirma la creación de la variante. Conserva el original. En el ejemplo del canal puedes autorizar desde [3, 0, 6] hasta [7, 4, 8] y mover `cart` a [5.625, 1.1, 7.5]. La prueba [granjas.py](../pruebas/granjas.py) genera el parche completo con la autorización real de la sesión. Reutilizar una firma de otra selección o variante puede invalidarlo.

Este es el campo `farm` de ese cambio. Debe ir dentro del parche autorizado que describe [parches.txt](parches.txt).

```json
{
  "farm": {
    "edition": "java",
    "version": "26.4",
    "entities": [
      {
        "id": "cart",
        "type": "hopper_minecart",
        "pos": [5.625, 1.1, 7.5],
        "yaw": 270,
        "note": "Referencia sobre el raíl de servicio."
      }
    ]
  }
}
```

## Guardar sin perder información

El proyecto `.imagiplace` y la copia completa conservan referencias e instrucciones. Las piezas extraídas transforman posición y giro. Al publicar una actualización de un vínculo se sincronizan los bloques y cada instancia conserva sus referencias. Revisa las instrucciones de texto tras un giro o traslado porque sus coordenadas escritas no se traducen automáticamente.

Para llevar el plano al juego, guarda también la guía auxiliar. Una exportación `.litematic` regenerada lleva los bloques. No introduce criaturas, posición AFK, flujo calculado, comandos ni NBT arbitrario. La guía auxiliar sirve para consulta y no sustituye al proyecto editable. Conserva por separado el schematic original con sus datos NBT.

