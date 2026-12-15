import type { Metadata } from "next";
import "@/components/landing/landing.css";
import Nav from "@/components/landing/Nav";
import Hero from "@/components/landing/Hero";
import Steps from "@/components/landing/Steps";
import Connect from "@/components/landing/Connect";
import Privacy from "@/components/landing/Privacy";
import Closing from "@/components/landing/Closing";
import Reveal from "@/components/landing/Reveal";

export const metadata: Metadata = {
  title: "Genio · Memoria persistente para IA",
  description: "Una memoria para todas tus IAs. Genio guarda tus sesiones y se las recuerda a Claude, ChatGPT, Cursor o tu agente.",
};

export default function Home() {
  return (
    <main className="gx">
      <div className="gx-grain" aria-hidden="true" />
      <Nav />
      <Hero />
      <Steps />
      <div className="gx-wrap gx-rule" />
      <Connect />
      <div className="gx-wrap gx-rule" />
      <Privacy />
      <Closing />
      <Reveal />
    </main>
  );
}
