"use client";
import "./graph.css";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "./api";
import type { Node, Link } from "./GraphCanvas";

const GraphCanvas = dynamic(() => import("./GraphCanvas"), { ssr: false });

/** El grafo en chico, para la página Memoria. Lo que responde a tu pregunta se enciende. */
export default function MiniGraph({ version, hits, onPick }: { version: number; hits: Set<string>; onPick: (id: string) => void }) {
  const router = useRouter();
  const [data, setData] = useState<{ nodes: Node[]; links: Link[] } | null>(null);
  useEffect(() => {
    api<{ nodes: Node[]; links: Link[] }>("/api/v1/graph").then(setData).catch(() => {});
  }, [version]);
  return (
    <div className="eg-mini">
      {data && data.nodes.length > 1 && (
        <GraphCanvas
          mini
          data={data}
          lit={hits.size ? hits : null}
          onPick={(n) => {
            if (!n) return;
            if (n.type === "recuerdo") onPick(n.id);
            else router.push("/app/grafo");
          }}
        />
      )}
    </div>
  );
}
