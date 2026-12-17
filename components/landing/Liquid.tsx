"use client";

import { useEffect } from "react";

/**
 * Filtro de refracción para el vidrio líquido. Solo Chromium dibuja
 * filtros SVG en backdrop-filter; en los demás queda el vidrio esmerilado.
 */
const LENS = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAQAAAAEACAIAAADTED8xAAACb0lEQVR42u3dQY6EIBRF0Y/Avmvpjsp80A0A58R07KnlzaNr0qXWX4voEe3rqummppvpur5+5quMN2W8ea4Yb7LpV9by/nDzNb0S0zvzXJ9v2vvKr2t+h6fr/843nw7natE9BE4OwAIgABAACAAEAAIAAcDmAVQPAQsAAgBHIBAAOAKBBQABgABAACAAEAAIAFYP4PIQsABgAcACgAUACwAWAAQAAgABgABgnwD86xUsAAgAHIHAAoAFAAGAIxBYABAACAAEAAKAxfkOCAsAAgBHILAAYAFAACAAEAD4IxgsAAgABAACAAGAAEAAIAAQAAgABAACAAGAAEAAIAAQAAgABAACAAGAAEAAIAAQAAgABAACAAGAAEAAIAAQAAgABAACAAGAAEAAIAAQAAgAAYAAQAAgABAACAAEAAIAAYAAQAAgABAACAAEAAIAAYAAQAAgABAACAAEAAIAAYAAQAAgABAACAAEAAIAAYAAQAAgABAACAAEAAIAAYAAQAAgABAACAAEAAIAAYAAQAAgAAQAAgABgABAACAAEAAIAAQAAgABgABAACAAEAAIAAQAAgABgABAACAAEAAIAAQAAgABgABAACAAEAAIAAQAAgABgABAACAAEAAIAAQAAgABgABAACAAEAAIAAQAAgABIACPAAGAAOA8LYqHgAUACwACAEcgsAAgABAACAAEAJsF4HsgLAAIAByBwAKABQABgCMQWAAQAAgABAACgOUDqB4CFgAsAFgAsABgAcACgABAACAAEAAIAAQAqwfQPAQsAAgAHIFAAOAIBBYABAACAAGAAEAAIABYPYDuIWAB4Eg3h0kFPjInMGQAAAAASUVORK5CYII=";

export default function Liquid() {
  useEffect(() => {
    const brands = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands;
    if (brands?.some((b) => /Chromium/i.test(b.brand))) document.documentElement.classList.add("gx-liquid");
  }, []);
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <filter id="gx-refract" x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves="2" seed="11" result="n" />
        <feGaussianBlur in="n" stdDeviation="3" result="nb" />
        <feDisplacementMap in="SourceGraphic" in2="nb" scale="46" xChannelSelector="R" yChannelSelector="G" />
      </filter>
      {/* Lente: los bordes doblan lo que hay detrás hacia adentro, como el vidrio grueso */}
      <filter id="gx-lens" x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feImage href={LENS} x="0%" y="0%" width="100%" height="100%" preserveAspectRatio="none" result="map" />
        <feDisplacementMap in="SourceGraphic" in2="map" scale="38" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}
