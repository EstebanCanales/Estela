<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.svg">
  <img src="docs/logo-light.svg" alt="estela" height="72">
</picture>

<br /><br />

# Una memoria para todas tus IAs.

### *Lo que le cuentas a una, lo recuerdan todas.*

**[Verla en vivo](https://estela-eight-orpin.vercel.app)** · entra con `demo@estela.dev` / `estela123`

<br />

![Estela](docs/landing.webp)

</div>

> Cada chat nuevo empieza de cero: tu IA no sabe quién eres, en qué trabajas ni qué decidiste la semana pasada. Estela es la capa que falta en medio. Guarda tus conversaciones con cualquier IA, se queda con lo que vale la pena recordar de ti y se lo devuelve a Claude, Cursor, ChatGPT o tu propio agente justo cuando lo necesitan. La memoria es tuya: ves de dónde salió cada recuerdo, lo corriges, lo olvidas o te la llevas entera.

<br />

<div align="center">

### Qué hace

**Flujo** · el inicio de la app: un lienzo de nodos que va de cada IA a sus sesiones, a los recuerdos que dejaron y a quién los volvió a preguntar.<br />
**Sesiones** · pegas una conversación y Estela saca de ella datos, preferencias, decisiones, proyectos y personas.<br />
**Memoria** · cada recuerdo con su origen, su historial y cuántas veces lo usaron.<br />
**Actividad** · qué IA preguntó qué y cuándo.<br />
**Conectar** · una llave por IA, por MCP o por API.<br />
**Tu memoria** · descárgala en Markdown o JSON, o bórrala entera.

<br />

![Memoria](docs/memoria.webp)

<br />

### Cómo piensa

**Extrae** solo lo que dijo la persona y lo clasifica.<br />
**Ordena** sin duplicar: si algo corrige a un recuerdo viejo, lo reemplaza y guarda la versión anterior.<br />
**Recuerda** con BM25, palabras relacionadas y un empujón a lo más reciente, así *¿qué base de datos usa?* encuentra *Postgres*.

<br />

![Flujo](docs/flujo.webp)

<br />

`4 herramientas MCP` · `12 rutas de API` · `0 bases de datos que instalar`

</div>

<br />

## Arrancar

Necesitas Node 20 o más nuevo.

```bash
git clone https://github.com/EstebanCanales/Estela.git
cd Estela
npm install
npm run dev
```

Abre http://localhost:3000. Con la app corriendo, `npm run seed` en otra terminal la llena con tres semanas de ejemplo. Entra con `demo@estela.dev` y `estela123`. Todo se guarda en `data/estela.json`, que git ignora.

Sin variables corre igual. Con `ANTHROPIC_API_KEY` en `.env.local`, Claude escribe cada recuerdo como una frase limpia; el resto está en `.env.example`.

## Conectar tu IA

Crea una llave en **Conectar**, con la app corriendo.

**Por MCP**, en `claude_desktop_config.json` o `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "estela": {
      "command": "node",
      "args": ["/ruta/a/estela/scripts/mcp.mjs"],
      "env": { "ESTELA_URL": "http://localhost:3000", "ESTELA_KEY": "est_tu_llave" }
    }
  }
}
```

Tu IA recibe `recall`, `remember`, `save_session` y `forget`.

**Por API**, con `Authorization: Bearer est_…`:

```bash
curl "http://localhost:3000/api/v1/recall?q=que+base+de+datos+usa" \
  -H "Authorization: Bearer est_tu_llave"
```

<details>
<summary>Todas las rutas</summary>

| Método | Ruta | Qué hace |
| --- | --- | --- |
| `GET` | `/api/v1/recall?q=…&limit=6` | Los recuerdos que mejor responden |
| `POST` | `/api/v1/sessions` | Guarda una sesión (`text`, `title`, `source`) y devuelve lo que aprendió |
| `GET` | `/api/v1/sessions` | Tus sesiones |
| `GET` | `/api/v1/sessions/:id` | Una sesión con sus recuerdos |
| `GET` | `/api/v1/memories` | Todos tus recuerdos |
| `POST` | `/api/v1/memories` | Guarda un recuerdo (`text`, `kind`) |
| `PATCH` | `/api/v1/memories/:id` | Lo corrige |
| `DELETE` | `/api/v1/memories/:id` | Lo olvida |
| `GET` | `/api/v1/graph` | Nodos y conexiones |
| `GET` | `/api/v1/activity?limit=200` | Lo que pasó, lo más nuevo primero |
| `GET` | `/api/v1/stats` | Tus números |
| `GET` | `/api/v1/export?formato=md` | Todo en Markdown, o JSON sin `formato` |

</details>

![Conectar](docs/conectar.webp)

## Por dentro

```
app/                 landing, /entrar, /empezar, /app y la API en /api/v1
components/landing/  la landing: video con filtro de puntos e ilustraciones
components/app/      el producto, con el lienzo de nodos en flow/
components/ui/       componentes de affectUI
lib/                 store (JSON), auth (scrypt y cookie firmada), memory (el núcleo)
scripts/             mcp.mjs (servidor MCP) y seed.mjs (datos de ejemplo)
```

Es un archivo JSON con una escritura a la vez, pensado para una sola compu. El siguiente paso para producción es Postgres con pgvector y búsqueda por embeddings.

<br />

<div align="center">

*Hecho con Next.js 15, React 19, TypeScript, three.js, [affectUI](https://github.com/flohoeller/affectui) e ilustraciones de [Illos](https://github.com/navedux/illos-free-illustrations).*

Esteban Canales · Costa Rica · Empezó como Genio en ExpoTec 2025

© 2026

</div>
