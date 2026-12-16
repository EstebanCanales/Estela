// Conversaciones de ejemplo. La de Cursor corrige algo de la primera,
// para ver cómo Estela actualiza en vez de duplicar.
export const EXAMPLES = [
  {
    title: "Arrancando la app de reservas",
    source: "Claude",
    text: `Usuario: Hola, soy Esteban, soy desarrollador backend en Costa Rica.
Claude: ¡Hola Esteban! ¿En qué te ayudo hoy?
Usuario: Estoy trabajando en una app de reservas para barberías. Decidimos usar Next.js con MongoDB para la primera versión.
Claude: Buena combinación para arrancar rápido. ¿Qué te preocupa más?
Usuario: Prefiero TypeScript estricto en todo el proyecto. Y me gustan las respuestas cortas, sin tanto relleno.
Claude: Entendido, voy al grano. ¿Quién más trabaja contigo?
Usuario: Mi socia Laura lleva el diseño y los clientes.
Usuario: Nunca subo cambios directo a main, siempre por pull request.`,
  },
  {
    title: "Planeando la beta",
    source: "Gemini",
    text: `Usuario: Queremos lanzar la beta de la app de reservas en enero.
Gemini: ¿Con cuántas barberías piensan probar?
Usuario: Vamos a empezar con tres barberías de San José.
Gemini: Buen tamaño para una beta. ¿Cómo prefieres organizar el trabajo?
Usuario: Prefiero las reuniones por la mañana, antes de las diez.
Usuario: Diego, mi hermano, nos ayuda con el frontend los fines de semana.`,
  },
  {
    title: "Cambio de base de datos",
    source: "Cursor",
    text: `Usuario: Ya no usamos MongoDB, ahora usamos Postgres con Prisma para las reservas.
Cursor: Perfecto, ajusto los modelos. ¿Mantengo los nombres de las tablas?
Usuario: Sí. Uso pnpm en todos mis proyectos.
Usuario: Vamos a usar Stripe para cobrar las reservas.
Cursor: Listo. ¿Algo más?
Usuario: Prefiero TypeScript estricto en todo el proyecto.`,
  },
];
