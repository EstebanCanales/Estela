#!/usr/bin/env node
// Servidor MCP de Estela (stdio). Sin dependencias: basta con este archivo y Node 20+.
// Corre en tu compu, no en el servidor de Estela. Bájalo (o clona el repo) y pon en la
// configuración la ruta completa a donde lo guardaste. Claude Desktop o Cursor lo arrancan con:
//   { "command": "node", "args": ["/ruta/a/estela/scripts/mcp.mjs"],
//     "env": { "ESTELA_URL": "https://tu-estela.example", "ESTELA_KEY": "est_..." } }
// Lo que guarda queda a nombre de la llave (por ejemplo "Claude Desktop").
import { createInterface } from "node:readline";

const BASE = (process.env.ESTELA_URL || "http://localhost:3000").replace(/\/$/, "");
const KEY = process.env.ESTELA_KEY || "";

const TOOLS = [
  {
    name: "recall",
    description: "Busca en la memoria de la persona lo que sirve para responder. Úsala antes de responder cuando el contexto personal ayude (preferencias, proyectos, decisiones, personas).",
    inputSchema: { type: "object", properties: { query: { type: "string", description: "Lo que necesitas saber, en palabras simples." }, limit: { type: "number" } }, required: ["query"] },
  },
  {
    name: "remember",
    description:
      "Guarda un dato duradero sobre la persona. Si es casi igual a uno que ya existe, Estela no lo duplica. Si reemplaza a uno viejo (por ejemplo, ahora usa bun en vez de pnpm), pasa corrects: true y Estela corrige el recuerdo del mismo tipo que más se le parece, guardando la versión anterior.",
    inputSchema: {
      type: "object",
      properties: {
        text: { type: "string", description: "El dato, corto y en tercera persona." },
        kind: { type: "string", enum: ["dato", "preferencia", "decision", "proyecto", "persona"] },
        corrects: { type: "boolean", description: "true si este dato reemplaza a uno que Estela ya tenía." },
      },
      required: ["text"],
    },
  },
  {
    name: "save_session",
    description: "Guarda la conversación completa al terminar. Estela saca sola lo que vale la pena recordar.",
    inputSchema: { type: "object", properties: { text: { type: "string", description: "La conversación, con líneas 'Usuario:' y 'Asistente:'." }, title: { type: "string" } }, required: ["text"] },
  },
  {
    name: "forget",
    description: "Borra un recuerdo por su id cuando la persona lo pide.",
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
  },
];

async function call(path, init = {}) {
  const r = await fetch(BASE + path, { ...init, headers: { authorization: `Bearer ${KEY}`, "content-type": "application/json", ...(init.headers || {}) } });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(out.error || `Estela respondió ${r.status}`);
  return out;
}

async function run(name, a = {}) {
  if (name === "recall") {
    const r = await call(`/api/v1/recall?q=${encodeURIComponent(a.query || "")}&limit=${a.limit || 6}`);
    if (!r.memories.length) return "No hay nada en la memoria sobre eso.";
    return r.memories.map((m) => `- ${m.text} (${m.kind}, id ${m.id})`).join("\n");
  }
  if (name === "remember") {
    const r = await call("/api/v1/memories", { method: "POST", body: JSON.stringify({ text: a.text, kind: a.kind || "dato", corrects: a.corrects === true }) });
    return r.action === "corregido" ? `Corregido. Antes: "${r.previous}". Ahora: "${r.memory.text}".` : r.action === "repetido" ? "Ya lo sabía." : "Guardado.";
  }
  if (name === "save_session") {
    const r = await call("/api/v1/sessions", { method: "POST", body: JSON.stringify({ text: a.text, title: a.title }) });
    const n = r.memories.filter((m) => m.action !== "repetido");
    return n.length ? `Guardé ${n.length}:\n` + n.map((m) => `- ${m.text} (${m.action})`).join("\n") : "Sesión guardada. No había nada nuevo que recordar.";
  }
  if (name === "forget") {
    await call(`/api/v1/memories/${encodeURIComponent(a.id)}`, { method: "DELETE" });
    return "Olvidado.";
  }
  throw new Error(`No conozco la herramienta ${name}`);
}

const send = (msg) => process.stdout.write(JSON.stringify(msg) + "\n");

createInterface({ input: process.stdin }).on("line", async (line) => {
  if (!line.trim()) return;
  let msg;
  try {
    msg = JSON.parse(line);
  } catch {
    return send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "JSON inválido" } });
  }
  const { id, method, params } = msg;
  if (id === undefined) return; // notificaciones
  try {
    if (method === "initialize") {
      return send({ jsonrpc: "2.0", id, result: { protocolVersion: params?.protocolVersion || "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "estela", version: "0.1.0" } } });
    }
    if (method === "ping") return send({ jsonrpc: "2.0", id, result: {} });
    if (method === "tools/list") return send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    if (method === "tools/call") {
      try {
        const text = await run(params?.name, params?.arguments);
        return send({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text }] } });
      } catch (e) {
        return send({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: String(e.message || e) }], isError: true } });
      }
    }
    send({ jsonrpc: "2.0", id, error: { code: -32601, message: `Método no soportado: ${method}` } });
  } catch (e) {
    send({ jsonrpc: "2.0", id, error: { code: -32603, message: String(e.message || e) } });
  }
});
