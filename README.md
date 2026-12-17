<div align="center">

# estela

**Una memoria para todas tus IAs.**

Estela guarda tus conversaciones con cualquier IA, saca de ellas lo que vale la pena recordar de ti y se lo devuelve a Claude, Cursor, ChatGPT o tu propio agente cuando lo necesitan. Así tu IA ya no empieza de cero.

![La landing de Estela](docs/landing.webp)

</div>

## Qué hace

Cada vez que abres un chat nuevo, tu IA no sabe quién eres, en qué trabajas ni qué decidiste la semana pasada. Estela es la capa que falta en medio: tú o tu IA le pasan las conversaciones, ella se queda con los datos, preferencias, decisiones, proyectos y personas que importan, y cuando una IA pregunta algo, le responde con los recuerdos justos.

La memoria es tuya. Puedes ver de dónde salió cada recuerdo, corregirlo, olvidarlo, descargarla entera o borrarla.

![Memoria: tus números, el grafo chico y la caja para preguntarle](docs/memoria.webp)

## Arrancar en un minuto

Necesitas Node 20 o más nuevo. No hace falta instalar ninguna base de datos.

```bash
git clone https://github.com/EstebanCanales/GenioApp.git estela
cd estela
npm install
npm run dev
```

Abre http://localhost:3000. Para llenarla con datos de ejemplo, deja la app corriendo y en otra terminal:

```bash
npm run seed
```

Entra en http://localhost:3000/entrar con `demo@estela.dev` y `estela123`. El seed arma tres semanas de historia de un proyecto de ejemplo: 38 recuerdos, sesiones de Claude, Gemini y Cursor, tres llaves y las preguntas que cada IA le hizo a tu memoria, cada cosa en su fecha. Puedes correrlo las veces que quieras; empieza de cero cada vez.

Todo se guarda en `data/estela.json`, que git ignora.

## Lo que hay adentro

| Página | Para qué |
| --- | --- |
| **Memoria** | Tus números, un grafo chico de todo lo que sabe, una caja para preguntarle como lo haría tu IA (con lo que de verdad le llega por MCP) y la tabla de recuerdos. Cada recuerdo abre su historial: de dónde vino, cuántas veces lo usaron y cómo cambió. |
| **Grafo** | Toda tu memoria como una nube de puntos de luz en 3D. Los recuerdos se agrupan por tipo, se unen cuando hablan de lo mismo y se pueden buscar, filtrar y recorrer en el tiempo. |
| **Sesiones** | Pega una conversación y mira lo que aprendió. Cada sesión muestra el chat con las líneas que se volvieron recuerdo marcadas. |
| **Actividad** | Qué IA preguntó qué y cuándo, en un calendario de 35 días. |
| **Conectar** | Llaves, el bloque listo para MCP y ejemplos de la API. |
| **Tu memoria** | Descárgala en Markdown o JSON, o bórrala entera. |

`Ctrl+K` o `⌘K` busca en tu memoria desde cualquier página.

![El grafo de tu memoria](docs/grafo.webp)

![Una sesión con las líneas que se volvieron recuerdo](docs/sesion.webp)

## Cómo piensa

Una sesión es una conversación pegada tal cual, con líneas `Usuario:` y `Claude:` (o el nombre de cualquier IA).

1. **Extrae.** Toma solo lo que dijo la persona y lo clasifica en dato, preferencia, decisión, proyecto o persona. Sin llave de IA usa reglas locales. Con `ANTHROPIC_API_KEY` en `.env.local`, Claude escribe cada recuerdo como una frase limpia.
2. **Ordena.** Si un recuerdo nuevo es casi igual a uno viejo, no lo duplica. Si lo corrige ("ya no usamos MongoDB, ahora Postgres"), reemplaza al viejo y guarda la versión anterior en su historial. Algo que ya se corrigió no vuelve a entrar.
3. **Recuerda.** La búsqueda combina BM25, palabras relacionadas (así "¿qué base de datos usa?" encuentra "Postgres") y un empujón a lo más reciente.

Todo eso vive en `lib/memory.ts`.

## Conectar tu IA

En la app, entra a **Conectar** y crea una llave. La app tiene que estar corriendo.

### Por MCP (Claude Desktop, Cursor y cualquier cliente MCP)

Copia el bloque que te da la página en `claude_desktop_config.json` o `.cursor/mcp.json`. Se ve así:

```json
{
  "mcpServers": {
    "estela": {
      "command": "node",
      "args": ["/ruta/a/estela/scripts/mcp.mjs"],
      "env": {
        "ESTELA_URL": "http://localhost:3000",
        "ESTELA_KEY": "est_tu_llave"
      }
    }
  }
}
```

El servidor es `scripts/mcp.mjs`, no tiene dependencias y le da a tu IA cuatro herramientas:

| Herramienta | Qué hace |
| --- | --- |
| `recall` | Busca los recuerdos que responden a una pregunta |
| `remember` | Guarda un recuerdo suelto |
| `save_session` | Guarda una conversación entera y aprende de ella |
| `forget` | Olvida un recuerdo |

![Conectar: llaves, MCP y API](docs/conectar.webp)

### Por API

Todas las rutas aceptan `Authorization: Bearer est_…`.

```bash
curl "http://localhost:3000/api/v1/recall?q=que+base+de+datos+usa" \
  -H "Authorization: Bearer est_tu_llave"
```

| Método | Ruta | Qué hace |
| --- | --- | --- |
| `GET` | `/api/v1/recall?q=…&limit=6` | Los recuerdos que mejor responden a la pregunta |
| `POST` | `/api/v1/sessions` | Guarda una sesión (`text`, `title`, `source`) y devuelve lo que aprendió |
| `GET` | `/api/v1/sessions` | Lista tus sesiones |
| `GET` | `/api/v1/sessions/:id` | Una sesión con los recuerdos que dejó |
| `GET` | `/api/v1/memories` | Todos tus recuerdos |
| `POST` | `/api/v1/memories` | Guarda un recuerdo suelto (`text`, `kind`) |
| `PATCH` | `/api/v1/memories/:id` | Corrige un recuerdo |
| `DELETE` | `/api/v1/memories/:id` | Lo olvida |
| `GET` | `/api/v1/graph` | Tu memoria como nodos y conexiones |
| `GET` | `/api/v1/activity?limit=200` | Lo que pasó en tu memoria, lo más nuevo primero |
| `GET` | `/api/v1/stats` | Tus números |
| `GET` | `/api/v1/export?formato=md` | Toda tu memoria en Markdown (o JSON sin `formato`) |

## Variables

Todas son opcionales; sin ninguna, Estela corre igual. Copia `.env.example` a `.env.local` si quieres cambiar algo.

| Variable | Para qué |
| --- | --- |
| `ANTHROPIC_API_KEY` | Claude lee cada sesión y escribe los recuerdos en frases limpias |
| `ESTELA_MODEL` | El modelo que lee las sesiones |
| `ESTELA_SECRET` | Firma de las cookies; si falta, se genera uno y se guarda en `data/` |
| `ESTELA_DATA` | Dónde se guarda la base; por defecto `data/estela.json` |
| `ESTELA_DEMO` | Con `1`, `npm run seed` funciona también con `next start` |

## Hecho con

Next.js 15, React 19 y TypeScript. El grafo usa three.js y `react-force-graph-3d`. Los botones, campos, diálogos y avisos de la app son de [affectUI](https://github.com/flohoeller/affectui), copiados sin cambios (licencia MIT en `components/ui/AFFECTUI-LICENSE`). Las ilustraciones isométricas de la landing son de [Illos](https://github.com/navedux/illos-free-illustrations) (licencia en `public/illos/LICENSE.md`), y los videos de fondo son clips de Pexels pasados por un filtro de puntos hecho a mano.

```
app/                 landing, /entrar, /empezar, /app y la API en /api/v1
components/landing/  la landing: video con filtro de puntos, vidrio e ilustraciones
components/app/      el producto por dentro, con el grafo en GraphCanvas.tsx
components/ui/       componentes de affectUI
lib/                 store (archivo JSON), auth (scrypt y cookie firmada), memory (el núcleo)
scripts/             mcp.mjs (servidor MCP) y seed.mjs (datos de ejemplo)
docs/                las capturas de este README
```

## Límites conocidos

Es un archivo JSON con una escritura a la vez, pensado para correr en una sola compu. Para producción, el siguiente paso es Postgres con pgvector y búsqueda por significado con embeddings, en lugar de la lista de palabras relacionadas.

---

Hecho por Esteban Canales en Costa Rica. Empezó como Genio, un proyecto de ExpoTec 2025.
