"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { SitePageShell } from "../components/SitePageShell";
import type { Service } from "@/shared/types/domain";
import { getPublicServices } from "../services/publicDirectoryService";
import { getPublicMediaUrl } from "../utils/mediaUrl";

/* =====================================================
   PÁGINA DE SERVICIOS
===================================================== */

export function ServiceDirectoryPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [barberId, setBarberId] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [minimum, setMinimum] = useState("");
  const [maximum, setMaximum] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    getPublicServices()
      .then((data) => {
        if (!active) return;
        setServices(data);
        const requestedBarberId = Number(
          new URLSearchParams(window.location.search).get("barber"),
        );
        if (requestedBarberId > 0) setBarberId(requestedBarberId);
      })
      .catch((error) => {
        console.error("No se pudieron cargar los servicios:", error);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredServices = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return services.filter((service) => {
      const name = service.name?.toLowerCase() ?? "";
      const price = Number(service.price ?? 0);

      const matchesName = !normalized || name.includes(normalized);
      const matchesMinimum =
        minimum === "" || price >= Number(minimum);
      const matchesMaximum =
        maximum === "" || price <= Number(maximum);

      return matchesName && matchesMinimum && matchesMaximum;
    });
  }, [services, query, minimum, maximum]);

  function clearFilters() {
    setQuery("");
    setMinimum("");
    setMaximum("");
  }
  return (
  <SitePageShell
    title="Encuentra tu próximo estilo"
    kicker="Nuestros Servicios"
    hideHero
  >
    <div className="services-page"></div>
      <div className="services-page">
        <section className="services-intro">
          <div className="services-intro-copy">
            <span className="services-eyebrow">
              NUESTRA CARTA
            </span>
            <h2>
              Cada detalle
              <br />
              <em>define tu estilo.</em>
            </h2>
          </div>

          <div className="services-intro-description">
            <span className="services-intro-line" />

            <p>
              Descubre nuestros servicios y encuentra el cuidado
              que mejor se adapta a tu imagen. Calidad, dedicación
              y atención en cada visita.
            </p>
          </div>
        </section>

        {/* FILTROS */}

        <section className="services-toolbar" aria-label="Filtros de servicios">
          <div className="services-search">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 4.5 4.5" />
            </svg>

            <input
              type="search"
              aria-label="Buscar servicio"
              placeholder="¿Qué servicio buscas?"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>

          <div className="services-price-filters">
            <label>
              <span>Desde $</span>
              <input
                type="number"
                min="0"
                placeholder="Mínimo"
                aria-label="Precio mínimo"
                value={minimum}
                onChange={(event) => setMinimum(event.target.value)}
              />
            </label>

            <label>
              <span>Hasta $</span>
              <input
                type="number"
                min="0"
                placeholder="Máximo"
                aria-label="Precio máximo"
                value={maximum}
                onChange={(event) => setMaximum(event.target.value)}
              />
            </label>
          </div>

          <button
            type="button"
            className="services-clear-button"
            onClick={clearFilters}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path d="M20 7v5h-5" />
              <path d="M4.8 9a7.5 7.5 0 0 1 13-2L20 12" />
              <path d="M4 17v-5h5" />
              <path d="M19.2 15a7.5 7.5 0 0 1-13 2L4 12" />
            </svg>
            Limpiar filtros
          </button>
        </section>

        {/* CATÁLOGO */}

        <section className="services-catalog">
          <div className="services-catalog-heading">
            <div>
              <span className="services-eyebrow">
                CATÁLOGO DE SERVICIOS
              </span>
              <span className="services-heading-line" />
            </div>

            <span className="services-count">
              {filteredServices.length}{" "}
              {filteredServices.length === 1
                ? "servicio disponible"
                : "servicios disponibles"}
            </span>
          </div>

          {loading ? (
            <div className="services-feedback">
              <span className="services-loader" />
              <p>Cargando servicios...</p>
            </div>
          ) : filteredServices.length > 0 ? (
            <div className="services-grid">
              {filteredServices.map((service, index) => {
                const image = getPublicMediaUrl(service.img_url);
                const price = Number(service.price ?? 0);

                return (
                  <article
                    className="services-card"
                    key={service.serviceid}
                  >
                    <div className="services-card-image">
                      {image ? (
                        <img
                          src={image}
                          alt={`Servicio ${service.name}`}
                          loading="lazy"
                        />
                      ) : (
                        <div className="services-image-placeholder">
                          <span>
                            {service.name?.charAt(0).toUpperCase() || "A"}
                          </span>
                        </div>
                      )}

                      <div className="services-image-overlay" />
                    </div>
                  <div className="services-card-content">
                      <div className="services-card-info">
                        <span className="services-card-number">
                          {String(index + 1).padStart(2, "0")} /{" "}
                          {String(filteredServices.length).padStart(2, "0")}
                        </span>

                        <div className="services-card-main">
                          <h3>{service.name}</h3>
                          <p className="services-card-description">
                            {service.description
                              || "Un servicio personalizado para renovar tu estilo."}
                          </p>
                        </div>
                      </div>

                      <div className="services-card-footer">
                        <div className="services-card-meta">
                          <span className="services-duration">
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              aria-hidden="true"
                            >
                              <circle cx="12" cy="12" r="9" />
                              <path d="M12 7v5l3 2" />
                            </svg>

                            {service.duration} min
                          </span>

                          <span className="services-meta-divider" />

                          <strong className="services-price">
                            ${price.toFixed(2)}
                          </strong>
                        </div>

                        <Link
                          href={`/reservar/cita?service=${service.serviceid}${
                            barberId ? `&barber=${barberId}` : ""
                          }`}
                          className="services-book-button"
                        >
                          Reservar
                          <span aria-hidden="true">→</span>
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="services-empty">
              <span className="services-empty-mark">—</span>

              <h3>No encontramos servicios</h3>

              <p>
                Prueba con otro nombre o modifica los filtros de precio.
              </p>

              <button type="button" onClick={clearFilters}>
                Ver todos los servicios
              </button>
            </div>
          )}
        </section>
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

