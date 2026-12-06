"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SitePageShell } from "../components/SitePageShell";
import { getPublicBarbers } from "../services/publicDirectoryService";
import type { BarberSummary } from "../barber";
import { getPublicMediaUrl } from "../utils/mediaUrl";

export function BarberDirectoryPage() {
  const [barbers, setBarbers] = useState<BarberSummary[]>([]);

  useEffect(() => {
    void getPublicBarbers()
      .then(setBarbers)
      .catch((error) => {
        console.error("No se pudieron cargar los barberos:", error);
      });
  }, []);

  return (
    <SitePageShell title="Conoce al equipo" kicker="NUESTRO TEAM">
      <div className="public-grid sm:grid-cols-2 lg:grid-cols-4">
        {barbers.map((barber) => {
          const image = getPublicMediaUrl(barber.img_url);
          return (
            <article className="public-card p-6" key={barber.empid}>
              <div className="public-avatar">
                {image ? (
                  <img
                    src={image}
                    alt={`${barber.name} ${barber.last_name}`}
                  />
                ) : (
                  `${barber.name[0]}${barber.last_name[0]}`
                )}
              </div>

              <h2 className="mt-5 font-serif text-2xl">
                {barber.name} {barber.last_name}
              </h2>

              <p className="mt-2 text-sm text-[var(--ink-soft)]">
                Barbero especialista
              </p>

              <Link
                href={`/servicios?barber=${barber.empid}`}
                className="mt-5 inline-block text-sm font-bold text-[var(--accent)]"
              >
                Elegir barbero →
              </Link>
            </article>
          );
        })}
      </div>
      <footer className="alva-footer">
        {/* <footer className="customer-footer"> */}
          <Link href="/" className="alva-footer-brand">
            ALVA<span>BARBER</span>
          </Link>

          <span className="alva-footer-copy">
            © {new Date().getFullYear()} ALVA BARBER
          </span>

          <nav aria-label="Enlaces del pie de página">
            <Link href="/nosotros">Nosotros</Link>
            <Link href="/ubicacion">Ubicación</Link>
            <Link href="/privacidad">Privacidad</Link>
            <Link href="/perfil">Mi cuenta</Link>
          </nav>
          <a href="/servicios">Reservar nueva cita</a>
      </footer>
    </SitePageShell>
  );
}
