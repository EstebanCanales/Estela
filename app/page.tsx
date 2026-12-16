import type { Metadata } from "next";
import "@/components/landing/landing.css";
import Nav from "@/components/landing/Nav";
import Hero from "@/components/landing/Hero";
import Marquee from "@/components/landing/Marquee";
import Manifesto from "@/components/landing/Manifesto";
import Steps from "@/components/landing/Steps";
import Product from "@/components/landing/Product";
import Flow from "@/components/landing/Flow";
import Liquid from "@/components/landing/Liquid";
import Connect from "@/components/landing/Connect";
import Privacy from "@/components/landing/Privacy";
import Closing from "@/components/landing/Closing";
import Reveal from "@/components/landing/Reveal";

export const metadata: Metadata = {
  title: "Estela · Memoria persistente para IA",
  description: "Una memoria para todas tus IAs. Estela guarda tus sesiones y se las recuerda a Claude, ChatGPT, Cursor o tu agente.",
};

export default function Home() {
  return (
    <main className="gx">
      <div className="gx-grain" aria-hidden="true" />
      <Nav />
      <Hero />
      <Marquee />
      <Manifesto />
      <Steps />
      <Product />
      <Flow />
      <div className="gx-wrap gx-rule" />
      <Connect />
      <Privacy />
      <Closing />
      <Reveal />
      <Liquid />
    </main>
  );
}
