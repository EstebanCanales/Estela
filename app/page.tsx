import type { Metadata } from "next";
import "@/components/landing/landing.css";
import Nav from "@/components/landing/Nav";
import Hero from "@/components/landing/Hero";
import Keep from "@/components/landing/Keep";
import HowItWorks from "@/components/landing/HowItWorks";
import Features from "@/components/landing/Features";
import Terminal from "@/components/landing/Terminal";
import Connect from "@/components/landing/Connect";
import Privacy from "@/components/landing/Privacy";
import Closing from "@/components/landing/Closing";
import Reveal from "@/components/landing/Reveal";

export const metadata: Metadata = {
  title: "Genio · Memoria persistente para IA",
  description:
    "Genio guarda lo que le das a tu IA: datos, preferencias, archivos y cada sesión. Conecta Claude, ChatGPT, Cursor o tu propio agente a la misma memoria.",
};

export default function Home() {
  return (
    <main className="gx">
      <div className="gx-grain" aria-hidden="true" />
      <Nav />
      <Hero />
      <Keep />
      <HowItWorks />
      <Features />
      <Terminal />
      <Connect />
      <Privacy />
      <Closing />
      <Reveal />
    </main>
  );
}
