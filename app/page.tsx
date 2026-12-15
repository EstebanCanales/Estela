import type { Metadata } from "next";
import "@/components/landing/landing.css";
import Nav from "@/components/landing/Nav";
import Hero from "@/components/landing/Hero";
import Keep from "@/components/landing/Keep";
import Layers from "@/components/landing/Layers";
import Marquee from "@/components/landing/Marquee";
import Problem from "@/components/landing/Problem";
import Product from "@/components/landing/Product";
import SideRail from "@/components/landing/SideRail";
import Features from "@/components/landing/Features";
import Terminal from "@/components/landing/Terminal";
import Connect from "@/components/landing/Connect";
import Privacy from "@/components/landing/Privacy";
import Closing from "@/components/landing/Closing";
import Reveal from "@/components/landing/Reveal";

export const metadata: Metadata = {
  title: "Genio · Memoria persistente para IA",
  description:
    "Una sola memoria para todas tus IAs. Genio guarda tus sesiones, hechos y archivos, y Claude, ChatGPT, Cursor o tu agente los comparten.",
};

export default function Home() {
  return (
    <main className="gx">
      <div className="gx-grain" aria-hidden="true" />
      <Nav />
      <SideRail />
      <Hero />
      <Marquee />
      <Problem />
      <Keep />
      <Product />
      <Layers />
      <Features />
      <Terminal />
      <Connect />
      <Privacy />
      <Closing />
      <Reveal />
    </main>
  );
}
