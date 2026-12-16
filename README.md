# Estela

Memoria persistente para IA. Estela guarda tus conversaciones con cualquier IA, saca de ellas lo que vale la pena recordar de ti y se lo devuelve a Claude, Cursor o tu propio agente cuando lo necesitan.

Es un proyecto de portafolio: simple a propósito, pero funciona de verdad en tu compu.

## Correrlo

Necesitas Node 20 o más nuevo.

```bash
npm install
npm run dev
```

Abre http://localhost:3000. Para tener datos de ejemplo, deja la app corriendo y en otra terminal:

```bash
npm run seed
```

Entra en http://localhost:3000/entrar con `demo@estela.dev` y `estela123`. El seed arma tres semanas de historia: tres sesiones de Claude, Gemini y Cursor, tres llaves y las preguntas que cada IA le hizo a tu memoria, cada cosa en su fecha. Puedes correrlo las veces que quieras; empieza de cero cada vez.

No hace falta instalar ninguna base de datos. Todo se guarda en `data/estela.json`, que git ignora.

## Cómo piensa

Una sesión es una conversación pegada tal cual, con líneas `Usuario:` y `Claude:` (o el nombre de cualquier IA).

1. **Extrae.** Toma solo lo que dijo la persona y se queda con datos, preferencias, decisiones, proyectos y personas. Sin llave de IA usa reglas locales. Con `ANTHROPIC_API_KEY` en `.env.local`, Claude escribe cada recuerdo como una frase limpia.
2. **Ordena.** Si un recuerdo nuevo es casi igual a uno viejo, no lo duplica. Si lo corrige ("ya no usamos MongoDB, ahora Postgres"), reemplaza al viejo y guarda la versión anterior en su historial. Algo que ya se corrigió no vuelve a entrar.
3. **Recuerda.** La búsqueda combina BM25, palabras relacionadas (así "¿qué base de datos usa?" encuentra "Postgres") y un empujón a lo reciente.

Todo eso vive en `lib/memory.ts`.

## Qué hay adentro

- **Memoria.** Tus números, la estela de puntos (toca uno para abrirlo), una caja para preguntarle como lo haría tu IA, con lo que de verdad le llega por MCP, y la lista de todo lo que sabe. Cada recuerdo abre un panel con de dónde vino, cuántas veces lo usaron tus IAs, cómo cambió con el tiempo, y botones para corregirlo u olvidarlo.
- **Sesiones.** Pega una conversación y mira lo que aprendió. Cada sesión guardada abre la conversación con las líneas que se volvieron recuerdo marcadas, y se puede borrar sola o con sus recuerdos.
- **Actividad.** Qué IA preguntó qué y cuándo, con su llave: un mapa de 35 días, quién pregunta más y todo agrupado por día.
- **Conectar.** Llaves, el bloque para MCP y ejemplos de la API.
- **Tu memoria.** Descárgala en Markdown o JSON, o bórrala entera.
- **Buscar.** `Ctrl+K` o `⌘K` desde cualquier página.

## Conectar una IA

En la app, entra a **Conectar** y crea una llave.

**Claude Desktop o Cursor (MCP).** Copia el bloque que te da la página en `claude_desktop_config.json` o `.cursor/mcp.json`. El servidor es `scripts/mcp.mjs`, no tiene dependencias y expone cuatro herramientas: `recall`, `remember`, `save_session` y `forget`. La app tiene que estar corriendo.

**API.**

| Método | Ruta | Qué hace |
| --- | --- | --- |
| `POST` | `/api/v1/sessions` | Guarda una sesión (`text`, `title`, `source`) y devuelve lo que aprendió |
| `GET` | `/api/v1/sessions` | Lista tus sesiones |
| `GET` | `/api/v1/recall?q=…&limit=6` | Los recuerdos que mejor responden a la pregunta |
| `GET` | `/api/v1/memories` | Todos tus recuerdos |
| `POST` | `/api/v1/memories` | Guarda un recuerdo suelto (`text`, `kind`) |
| `PATCH` | `/api/v1/memories/:id` | Corrige un recuerdo |
| `DELETE` | `/api/v1/memories/:id` | Lo olvida |
| `GET` | `/api/v1/sessions/:id` | Una sesión con los recuerdos que dejó |
| `GET` | `/api/v1/activity?limit=200` | Lo que pasó en tu memoria, lo más nuevo primero |
| `GET` | `/api/v1/stats` | Tus números |
| `GET` | `/api/v1/export?formato=md` | Toda tu memoria en Markdown (o JSON sin `formato`) |

Todas aceptan `Authorization: Bearer est_…`.

```bash
curl "http://localhost:3000/api/v1/recall?q=que+base+de+datos+usa" \
  -H "Authorization: Bearer est_tu_llave"
```

## Estructura

```
app/               landing, /entrar, /empezar, /app (memoria, sesiones, conectar) y la API
components/landing la landing: video con filtro de puntos, escenas isométricas, vidrio
components/app     el producto por dentro
components/ui      componentes de affectUI, copiados tal cual (licencia MIT en AFFECTUI-LICENSE)
lib/               store (archivo JSON), auth (scrypt + cookie firmada), memory (el núcleo)
scripts/           mcp.mjs y seed.mjs
```

La interfaz de la app está hecha entera con [affectUI](https://github.com/flohoeller/affectui), solo con sus piezas gratis: botones, campos, selectores, cartas, etiquetas, menús, diálogos y avisos. Cada consulta de una IA se ve como una llamada a herramienta con lo que pidió y lo que recibió, guardar una sesión muestra en qué paso va y cerrar con un resumen de lo que cambió, y los borrados piden confirmación en un diálogo. No se editan; el tema oscuro y los colores de Estela se ponen con las variables `--aui-*` en `components/app/app.css`. Algunos usan los íconos de `@hugeicons/core-free-icons`, que se instala con `npm install`.

## Variables

Todas opcionales; mira `.env.example`. `ESTELA_DEMO=1` deja que `npm run seed` funcione también con `next start`; en `npm run dev` ya funciona sin ella.

## Límites conocidos

Es un archivo JSON con una escritura a la vez, pensado para una sola compu. Para producción el siguiente paso es Postgres con pgvector y búsqueda por significado con embeddings, en lugar de la lista de palabras relacionadas.

---

Hecho por Esteban Canales. Empezó como Genio en ExpoTec 2025.
