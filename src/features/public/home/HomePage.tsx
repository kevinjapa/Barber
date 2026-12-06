// "use client";

// import Link from "next/link";
// import Image from "next/image";
// import { useEffect, useState } from "react";
// import type { CSSProperties } from "react";
// import type { Product, Service } from "@/shared/types/domain";
// import { SiteHeader } from "../components/SiteHeader";
// import {
//   getPublicBarbers,
//   getPublicProducts,
//   getPublicServices,
// } from "../services/publicDirectoryService";
// import type { BarberSummary } from "../barber";
// import { getPublicMediaUrl } from "../utils/mediaUrl";

// export function HomePage() {
//   const [services, setServices] = useState<Service[]>([]);
//   const [products, setProducts] = useState<Product[]>([]);
//   const [barbers, setBarbers] = useState<BarberSummary[]>([]);
//   const [loaded, setLoaded] = useState(false);

//   useEffect(() => {
//     let active = true;

//     Promise.all([
//       getPublicServices(),
//       getPublicProducts(),
//       getPublicBarbers(),
//     ])
//       .then(([s, p, b]) => {
//         if (!active) return;
//         setServices(s);
//         setProducts(p);
//         setBarbers(b);
//       })
//       .catch((error) => {
//         console.error("Error cargando la página pública:", error);
//       })
//       .finally(() => {
//         if (active) setLoaded(true);
//       });

//     return () => {
//       active = false;
//     };
//   }, []);

//   const featuredServices = services.slice(0, 4);
//   const featuredProducts = products.slice(0, 4);
//   const featuredBarbers = barbers.slice(0, 3);

//   return (
//     <main className="public-home alva-home">
//       <div className="public-container alva-container">
//         <SiteHeader />

//         {/* HERO */}
//         <section className="alva-hero">
//           <div className="alva-hero-copy">
//             <div className="alva-eyebrow">
//               <span className="alva-status-dot" />
//               BARBERÍA
//             </div>

//             <h1>
//               El estilo
//               <br />
//               no se improvisa<span>.</span>
//             </h1>

//             <p className="alva-hero-description">
//               Precisión en cada corte. Atención en cada detalle.
//               Un espacio diseñado para llevar tu estilo al siguiente nivel.
//             </p>

//             <div className="alva-hero-actions">
//               <Link href="/servicios" className="alva-button-primary">
//                 Reservar una cita <span aria-hidden="true">↗</span>
//               </Link>

//               <Link href="/servicios" className="alva-button-secondary">
//                 Explorar servicios
//               </Link>
//             </div>

//             <div className="alva-hero-meta">
//               <span>01 / ESTILO</span>
//               <span>02 / PRECISIÓN</span>
//               <span>03 / EXPERIENCIA</span>
//             </div>
//           </div>

//           <div className="alva-hero-visual">
//             <div className="alva-hero-photo">
//               <Image
//                 // src="/assets/alvaberber_icon.png"
//                 src="/assets/Barber_exterior.jpeg"
//                 alt="Exteriores AlvaAcademy"
//                 className="alva-hero-image"
//                 fill
//                 sizes="(max-width: 700px) 100vw, 46vw"
//                 preload
//               />
//             </div>

//             <div className="alva-hero-image-shade" />

//             <div className="alva-hero-index">
//               <span>ALVA</span>
//             </div>

//             <div className="alva-hero-note">
//               <span>EL DETALLE LO CAMBIA TODO</span>
//               <strong>Tu imagen, tu identidad.</strong>
//             </div>

//           </div>

//           <div className="alva-hero-scroll">
//             {/* <span /> */}
//             DESLIZA PARA DESCUBRIR
//           </div>
//         </section>
//         <section className="alva-value-strip">
//           <div>
//             <span className="alva-micro-number">01</span>
//             <div>
//               <strong>Tu estilo</strong>
//               <p>Atención personalizada</p>
//             </div>
//           </div>

//           <div>
//             <span className="alva-micro-number">02</span>
//             <div>
//               <strong>Cada detalle</strong>
//               <p>Precisión y cuidado</p>
//             </div>
//           </div>

//           <div>
//             <span className="alva-micro-number">03</span>
//             <div>
//               <strong>Tu momento</strong>
//               <p>Reserva en pocos pasos</p>
//             </div>
//           </div>
//         </section>

//         {/* INTRO */}
//         <section className="alva-intro">
//           <div className="alva-section-index">
//             <span>01</span>
//             <span>LA EXPERIENCIA ALVA</span>
//           </div>

//           <div className="alva-intro-content">
//             <h2>
//               No es solamente
//               <br />
//               un corte<span>.</span>
//             </h2>

//             <div className="alva-intro-aside">
//               <span className="alva-aside-line" />
//               <p>
//                 Es tomarte un momento, cuidar tu imagen y salir
//                 con un estilo que realmente te represente.
//               </p>
//               <Link href="/nosotros" className="alva-text-link">
//                 Conoce nuestra filosofía <span>↗</span>
//               </Link>
//             </div>
//           </div>
//         </section>

//         {/* REFERENCE PHOTOS */}
//         <section
//           className="alva-reference-gallery"
//           aria-label="Fotografías referenciales de barbería"
//         >
//           <figure className="alva-reference-card">
//             <Image
//               src="/assets/pexels-barber-service-36105790.jpg"
//               alt="Barbero trabajando junto a su cliente; fotografía referencial."
//               className="alva-reference-image"
//               fill
//               sizes="(max-width: 700px) 100vw, (max-width: 1024px) 50vw, 42vw"
//             />
//             <span className="alva-reference-tag">IMAGEN REFERENCIAL · PEXELS</span>
//             <figcaption>
//               <span>EL OFICIO</span>
//               <strong>Atención en cada detalle</strong>
//             </figcaption>
//           </figure>

//           <figure className="alva-reference-card">
//             <Image
//               src="/assets/Barber_interior.jpeg"
//               alt="Interiores AlvaAcademy"
//               className="alva-reference-image"
//               fill
//               sizes="(max-width: 700px) 100vw, (max-width: 1024px) 50vw, 42vw"
//             />
//             <figcaption>
//               <span>EL AMBIENTE</span>
//               <strong>Un espacio para el ritual</strong>
//             </figcaption>
//           </figure>
//         </section>

//         {/* SERVICES */}
//         <section className="alva-section" id="servicios">
//           <div className="alva-section-header">
//             <div>
//               <div className="alva-section-index">
//                 <span>02</span>
//                 <span>SERVICIOS</span>
//               </div>
//               <h2>
//                 Encuentra tu
//                 <br />
//                 próximo estilo<span>.</span>
//               </h2>
//             </div>

//             <Link href="/servicios" className="alva-text-link">
//               Todos los servicios <span>↗</span>
//             </Link>
//           </div>

//           {!loaded ? (
//             <div className="alva-loading">Cargando servicios...</div>
//           ) : featuredServices.length > 0 ? (
//             <div className="alva-service-grid">
//               {featuredServices.map((service, index) => (
//                 <Link
//                   href={`/reservar/cita?service=${service.serviceid}`}
//                   className="alva-service-card"
//                   key={service.serviceid}
//                   style={
//                     { "--item-index": index } as CSSProperties
//                   }
//                 >
//                   <div className="alva-service-top">
//                     <span>0{index + 1}</span>
//                     <span className="alva-service-arrow">↗</span>
//                   </div>
//                   <div className="alva-service-content">
//                     <h3>{service.name}</h3>
//                     <p>
//                       {service.description ||
//                         "Un servicio pensado para cuidar cada detalle de tu estilo."}
//                     </p>
//                   </div>
//                   <div className="alva-service-bottom">
//                     <strong>${Number(service.price).toFixed(2)}</strong>
//                     <span>{service.duration} MIN</span>
//                   </div>
//                 </Link>
//               ))}
//             </div>
//           ) : (
//             <p className="alva-empty">
//               Los servicios estarán disponibles próximamente.
//             </p>
//           )}
//         </section>

//         {/* PRODUCTS */}
//         <section className="alva-section alva-products" id="productos">
//           <div className="alva-section-header">
//             <div>
//               <div className="alva-section-index">
//                 <span>03</span>
//                 <span>CUIDADO PERSONAL</span>
//               </div>
//               <h2>
//                 El estilo continúa
//                 <br />
//                 fuera de la barbería<span>.</span>
//               </h2>
//             </div>
//             <Link href="/productos" className="alva-text-link">
//               Explorar catálogo <span>↗</span>
//             </Link>
//           </div>
//           {!loaded ? (
//             <div className="alva-loading">Cargando productos...</div>
//           ) : featuredProducts.length > 0 ? (
//             <div className="alva-product-grid">
//               {featuredProducts.map((product, index) => (
//                 <article
//                   className="alva-product-card"
//                   key={product.productid}
//                   style={
//                     { "--item-index": index } as CSSProperties
//                   }
//                 >
//                   <Link
//                     href="/productos"
//                     className="alva-product-media"
//                     aria-label={`Conocer ${product.name}`}
//                   >
//                     <span className="alva-product-number">
//                       PRODUCTO / 0{index + 1}
//                     </span>
//                     {getPublicMediaUrl(product.img_url) ? (
//                       <img
//                         src={getPublicMediaUrl(product.img_url)!}
//                         alt={product.name}
//                         loading="lazy"
//                       />
//                     ) : (
//                       <span className="alva-product-placeholder">
//                         {product.name.charAt(0).toUpperCase()}
//                       </span>
//                     )}
//                     <span className="alva-product-open">↗</span>
//                   </Link>
//                   <div className="alva-product-info">
//                     <div>
//                       <h3>{product.name}</h3>
//                       <p>
//                         {product.description ||
//                           "Un complemento para tu rutina personal."}
//                       </p>
//                     </div>
//                     <strong>${Number(product.price).toFixed(2)}</strong>
//                   </div>
//                 </article>
//               ))}
//             </div>
//           ) : (
//             <p className="alva-empty">
//               El catálogo estará disponible próximamente.
//             </p>
//           )}
//         </section>
//         {/* TEAM */}
//         <section className="alva-team" id="barberos">
//           <div className="alva-team-intro">
//             <div className="alva-section-index">
//               <span>04</span>
//               <span>NUESTRO EQUIPO</span>
//             </div>
//             <h2>
//               Buenas manos.
//               <br />
//               Mejor resultado<span>.</span>
//             </h2>
//             <p>
//               Conoce a nuestro equipo y encuentra al profesional
//               con quien quieres realizar tu próxima reserva.
//             </p>
//             <Link href="/barberos" className="alva-button-primary">
//               Conocer al equipo <span>↗</span>
//             </Link>
//           </div>
//           <div className="alva-team-list">
//             {!loaded ? (
//               <p className="alva-loading">Cargando equipo...</p>
//             ) : featuredBarbers.length > 0 ? (
//               featuredBarbers.map((barber, index) => (
//                 <Link
//                   href={`/servicios?barber=${barber.empid}`}
//                   className="alva-team-member"
//                   key={barber.empid}
//                 >
//                   <span className="alva-team-number">0{index + 1}</span>
//                   <div className="alva-team-avatar">
//                     {getPublicMediaUrl(barber.img_url) ? (
//                       <img
//                         src={getPublicMediaUrl(barber.img_url)!}
//                         alt={`${barber.name} ${barber.last_name}`}
//                         loading="lazy"
//                       />
//                     ) : (
//                       <span>
//                         {barber.name.charAt(0)}
//                         {barber.last_name.charAt(0)}
//                       </span>
//                     )}
//                   </div>
//                   <div className="alva-team-name">
//                     <h3>
//                       {barber.name} {barber.last_name}
//                     </h3>
//                     <p>Especialista en barbería</p>
//                   </div>
//                   <span className="alva-team-arrow">↗</span>
//                 </Link>
//               ))
//             ) : (
//               <p className="alva-empty">
//                 Nuestro equipo estará disponible próximamente.
//               </p>
//             )}
//           </div>
//         </section>
//         <section className="alva-final-cta">
//           <div className="alva-final-grid" aria-hidden="true" />

//           <div className="alva-section-index">
//             <span>05</span>
//             <span>ES TU MOMENTO</span>
//           </div>

//           <div className="TargetPresentation">
//             <img
//               src="assets/TargetPresentation.jpg"
//               alt="Tarjeta de presentación de Alva Barber"
//               loading="lazy"
//             />
//             <div className="TargetPresentation-content">
//               <h2>
//                 Tu próximo
//                 <br />
//                 estilo empieza aquí<span>.</span>
//               </h2>
//               <p>
//                 Elige tu servicio, encuentra tu horario y deja
//                 que el resto comience con una reserva.
//               </p>
//               <Link href="/servicios" className="alva-button-primary">
//                 Reservar mi cita <span>↗</span>
//               </Link>
//             </div>
//           </div>
//         </section>

//         {/* FOOTER */}
//         <footer className="alva-footer">
//           <Link href="/" className="alva-footer-brand">
//             ALVA<span>BARBER</span>
//           </Link>

//           <span className="alva-footer-copy">
//             © {new Date().getFullYear()} ALVA BARBER
//           </span>

//           <nav aria-label="Enlaces del pie de página">
//             <Link href="/nosotros">Nosotros</Link>
//             <Link href="/ubicacion">Ubicación</Link>
//             <Link href="/privacidad">Privacidad</Link>
//             <Link href="/perfil">Mi cuenta</Link>
//           </nav>
//           <a href="/servicios">Reservar nueva cita</a>
//       </footer>
//       </div>
//     </main>
//   );
// }




"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type {
  CSSProperties,
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
} from "react";
import type { Product, Service } from "@/shared/types/domain";
import { SiteHeader } from "../components/SiteHeader";
import {
  getPublicBarbers,
  getPublicProducts,
  getPublicServices,
} from "../services/publicDirectoryService";
import type { BarberSummary } from "../barber";
import { getPublicMediaUrl } from "../utils/mediaUrl";

/* ---------- Utilidades ---------- */

/**
 * Foto del servicio. Se busca en los nombres de campo más comunes;
 * si en tu modelo se llama distinto, cámbialo solo aquí.
 */
function getServiceImage(service: Service): string | null {
  const record = service as unknown as Record<string, unknown>;
  const raw =
    record.img_url ??
    record.image_url ??
    record.photo_url ??
    record.imageUrl ??
    null;
  return typeof raw === "string" && raw ? getPublicMediaUrl(raw) : null;
}

/* ---------- Carrusel horizontal ---------- */

function Carousel({
  children,
  label,
  count,
}: {
  children: ReactNode;
  label: string;
  count: number;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const drag = useRef({ active: false, startX: 0, startLeft: 0, moved: false });
  const [state, setState] = useState({
    canPrev: false,
    canNext: false,
    thumb: 1,
    progress: 0,
  });

  const update = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const next = {
      canPrev: el.scrollLeft > 4,
      canNext: el.scrollLeft < max - 4,
      thumb:
        el.scrollWidth > 0 ? Math.min(1, el.clientWidth / el.scrollWidth) : 1,
      progress: max > 0 ? el.scrollLeft / max : 0,
    };
    setState((prev) =>
      prev.canPrev === next.canPrev &&
      prev.canNext === next.canNext &&
      prev.thumb === next.thumb &&
      prev.progress === next.progress
        ? prev
        : next
    );
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [update, count]);

  const scrollStep = (direction: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({
      left: direction * el.clientWidth * 0.85,
      behavior: reduce ? "auto" : "smooth",
    });
  };

  // Arrastrar con el mouse (en táctil el scroll es nativo)
  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const el = trackRef.current;
    if (!el) return;

    drag.current = {
      active: true,
      startX: event.clientX,
      startLeft: el.scrollLeft,
      moved: false,
    };

    const move = (e: PointerEvent) => {
      const d = drag.current;
      if (!d.active) return;
      const dx = e.clientX - d.startX;
      if (!d.moved && Math.abs(dx) > 5) {
        d.moved = true;
        el.classList.add("is-dragging");
      }
      if (d.moved) el.scrollLeft = d.startLeft - dx;
    };

    const up = () => {
      drag.current.active = false;
      el.classList.remove("is-dragging");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setTimeout(() => {
        drag.current.moved = false;
      }, 0);
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  // Si se arrastró, no abrir el enlace de la tarjeta
  const onClickCapture = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (drag.current.moved) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "ArrowRight") scrollStep(1);
    if (event.key === "ArrowLeft") scrollStep(-1);
  };

  const canScroll = state.thumb < 0.99;

  return (
    <div className="alva-carousel">
      <div
        ref={trackRef}
        className="alva-track"
        role="region"
        aria-label={label}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onClickCapture={onClickCapture}
        onKeyDown={onKeyDown}
        onDragStart={(e) => e.preventDefault()}
      >
        {children}
      </div>

      {canScroll ? (
        <div className="alva-carousel-controls">
          <div className="alva-carousel-progress" aria-hidden="true">
            <span
              style={{
                width: `${state.thumb * 100}%`,
                left: `${state.progress * (1 - state.thumb) * 100}%`,
              }}
            />
          </div>

          <div className="alva-carousel-buttons">
            <button
              type="button"
              className="alva-carousel-button alva-glass"
              onClick={() => scrollStep(-1)}
              disabled={!state.canPrev}
              aria-label="Ver anteriores"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15 5l-7 7 7 7" />
              </svg>
            </button>
            <button
              type="button"
              className="alva-carousel-button alva-glass"
              onClick={() => scrollStep(1)}
              disabled={!state.canNext}
              aria-label="Ver siguientes"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* ---------- Página ---------- */

export function HomePage() {
  const [services, setServices] = useState<Service[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [barbers, setBarbers] = useState<BarberSummary[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [ready, setReady] = useState(false);
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let active = true;

    Promise.all([
      getPublicServices(),
      getPublicProducts(),
      getPublicBarbers(),
    ])
      .then(([s, p, b]) => {
        if (!active) return;
        setServices(s);
        setProducts(p);
        setBarbers(b);
      })
      .catch((error) => {
        console.error("Error cargando la página pública:", error);
      })
      .finally(() => {
        if (active) setLoaded(true);
      });

    return () => {
      active = false;
    };
  }, []);

  // Revela cada bloque una vez al entrar en pantalla.
  // Se repite cuando llegan los datos para registrar el contenido nuevo.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const targets = Array.from(
      root.querySelectorAll<HTMLElement>("[data-reveal]")
    ).filter((el) => !el.classList.contains("is-visible"));

    if (!("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("is-visible"));
      setReady(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -5% 0px" }
    );

    targets.forEach((el) => observer.observe(el));
    setReady(true);

    return () => observer.disconnect();
  }, [loaded]);

  const featuredBarbers = barbers.slice(0, 3);

  return (
    <main
      ref={rootRef}
      className={`public-home alva-home${ready ? " is-ready" : ""}`}
    >
      <div className="public-container alva-container">
        <SiteHeader />

        {/* HERO: la foto se funde con la página, sin texto encima */}
        <section className="alva-hero">
          <div className="alva-hero-copy">
            <div className="alva-eyebrow">
              <span className="alva-status-dot" />
              Barbería
            </div>

            <h1>
              El estilo
              <br />
              no se improvisa<span>.</span>
            </h1>

            <p className="alva-hero-description">
              Precisión en cada corte, atención en cada detalle.
            </p>

            <div className="alva-hero-actions">
              <Link href="/servicios" className="alva-button-primary">
                Reservar una cita
              </Link>
              <Link href="/servicios" className="alva-button-secondary">
                Ver servicios
              </Link>
            </div>
          </div>

          <div className="alva-hero-visual">
            <div className="alva-hero-photo">
              <Image
                src="/assets/Barber_exterior.jpeg"
                alt="Exteriores AlvaAcademy"
                className="alva-hero-image"
                fill
                sizes="(max-width: 700px) 100vw, 55vw"
                preload
              />
            </div>
            <div className="alva-hero-image-shade" />
          </div>
        </section>

        {/* VALORES: línea simple, sin tarjeta */}
        <section className="alva-value-strip" data-reveal>
          <div>
            <strong>Atención personalizada</strong>
            <p>Un corte pensado para ti</p>
          </div>
          <div>
            <strong>Precisión y cuidado</strong>
            <p>Cada detalle cuenta</p>
          </div>
          <div>
            <strong>Reserva en pocos pasos</strong>
            <p>Elige servicio y horario</p>
          </div>
        </section>

        {/* INTRO */}
        <section className="alva-intro">
          <div className="alva-intro-content">
            <h2 data-reveal>
              No es solamente
              <br />
              un corte<span>.</span>
            </h2>

            <div
              className="alva-intro-aside"
              data-reveal
              style={{ "--d": "140ms" } as CSSProperties}
            >
              <span className="alva-aside-line" />
              <p>
                Tómate un momento, cuida tu imagen y sal con un estilo
                que te represente.
              </p>
              <Link href="/nosotros" className="alva-text-link">
                Conoce nuestra filosofía
              </Link>
            </div>
          </div>
        </section>

        {/* GALERÍA */}
        <section
          className="alva-reference-gallery"
          aria-label="Fotografías de la barbería"
        >
          <figure className="alva-reference-card" data-reveal>
            <Image
              src="/assets/pexels-barber-service-36105790.jpg"
              alt="Barbero trabajando junto a su cliente; fotografía referencial."
              className="alva-reference-image"
              fill
              sizes="(max-width: 700px) 100vw, (max-width: 1024px) 50vw, 42vw"
            />
            <span className="alva-reference-tag alva-glass">
              Imagen referencial · Pexels
            </span>
            <figcaption>
              <strong>Atención en cada detalle</strong>
            </figcaption>
          </figure>

          <figure
            className="alva-reference-card"
            data-reveal
            style={{ "--d": "140ms" } as CSSProperties}
          >
            <Image
              src="/assets/Barber_interior.jpeg"
              alt="Interiores AlvaAcademy"
              className="alva-reference-image"
              fill
              sizes="(max-width: 700px) 100vw, (max-width: 1024px) 50vw, 42vw"
            />
            <figcaption>
              <strong>Un espacio para el ritual</strong>
            </figcaption>
          </figure>
        </section>

        {/* SERVICIOS */}
        <section className="alva-section alva-services" id="servicios">
          <div className="alva-section-header" data-reveal>
            <h2>
              Encuentra tu
              <br />
              próximo estilo<span>.</span>
            </h2>
            <Link href="/servicios" className="alva-text-link">
              Todos los servicios
            </Link>
          </div>

          {!loaded ? (
            <div className="alva-loading">Cargando servicios...</div>
          ) : services.length > 0 ? (
            <div data-reveal>
              <Carousel label="Servicios" count={services.length}>
                {services.map((service) => {
                  const image = getServiceImage(service);

                  return (
                    <Link
                      href={`/reservar/cita?service=${service.serviceid}`}
                      className="alva-service-card"
                      key={service.serviceid}
                      draggable={false}
                    >
                      <div className="alva-service-photo">
                        {image ? (
                          <img
                            src={image}
                            alt=""
                            loading="lazy"
                            draggable={false}
                          />
                        ) : (
                          <span
                            className="alva-service-placeholder"
                            aria-hidden="true"
                          >
                            {service.name.charAt(0).toUpperCase()}
                          </span>
                        )}
                      </div>

                      <span className="alva-service-chip alva-glass">
                        {service.duration} min
                      </span>

                      <div className="alva-service-content">
                        <h3>{service.name}</h3>
                        <p>
                          {service.description ||
                            "Un servicio pensado para cuidar cada detalle de tu estilo."}
                        </p>
                      </div>

                      <div className="alva-service-bottom">
                        <strong>${Number(service.price).toFixed(2)}</strong>
                        <span>Reservar</span>
                      </div>
                    </Link>
                  );
                })}
              </Carousel>
            </div>
          ) : (
            <p className="alva-empty">
              Los servicios estarán disponibles próximamente.
            </p>
          )}
        </section>

        {/* PRODUCTOS */}
        <section className="alva-section alva-products" id="productos">
          <div className="alva-section-header" data-reveal>
            <h2>
              El estilo continúa
              <br />
              fuera de la barbería<span>.</span>
            </h2>
            <Link href="/productos" className="alva-text-link">
              Explorar catálogo
            </Link>
          </div>

          {!loaded ? (
            <div className="alva-loading">Cargando productos...</div>
          ) : products.length > 0 ? (
            <div data-reveal>
              <Carousel label="Productos" count={products.length}>
                {products.map((product) => {
                  const imageUrl = getPublicMediaUrl(product.img_url);

                  return (
                    <Link
                      href="/productos"
                      className="alva-product-card"
                      key={product.productid}
                      draggable={false}
                    >
                      <div className="alva-service-photo">
                        {imageUrl ? (
                          <img
                            src={imageUrl}
                            alt=""
                            loading="lazy"
                            draggable={false}
                          />
                        ) : (
                          <span
                            className="alva-service-placeholder"
                            aria-hidden="true"
                          >
                            {product.name.charAt(0).toUpperCase()}
                          </span>
                        )}
                      </div>

                      <div className="alva-service-content">
                        <h3>{product.name}</h3>
                        <p>
                          {product.description ||
                            "Un complemento para tu rutina personal."}
                        </p>
                      </div>

                      <div className="alva-service-bottom">
                        <strong>${Number(product.price).toFixed(2)}</strong>
                        <span>Ver producto</span>
                      </div>
                    </Link>
                  );
                })}
              </Carousel>
            </div>
          ) : (
            <p className="alva-empty">
              El catálogo estará disponible próximamente.
            </p>
          )}
        </section>

        {/* EQUIPO */}
        <section className="alva-team" id="barberos">
          <div className="alva-team-intro" data-reveal>
            <h2>
              Buenas manos.
              <br />
              Mejor resultado<span>.</span>
            </h2>
            <p>Elige al profesional con quien quieres reservar.</p>
            <Link href="/barberos" className="alva-button-primary">
              Conocer al equipo
            </Link>
          </div>

          <div className="alva-team-list">
            {!loaded ? (
              <p className="alva-loading">Cargando equipo...</p>
            ) : featuredBarbers.length > 0 ? (
              featuredBarbers.map((barber, index) => {
                const avatarUrl = getPublicMediaUrl(barber.img_url);

                return (
                  <Link
                    href={`/servicios?barber=${barber.empid}`}
                    className="alva-team-member"
                    key={barber.empid}
                    data-reveal
                    style={{ "--d": `${index * 120}ms` } as CSSProperties}
                  >
                    <div className="alva-team-avatar">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={`${barber.name} ${barber.last_name}`}
                          loading="lazy"
                        />
                      ) : (
                        <span>
                          {barber.name.charAt(0)}
                          {barber.last_name.charAt(0)}
                        </span>
                      )}
                    </div>
                    <div className="alva-team-name">
                      <h3>
                        {barber.name} {barber.last_name}
                      </h3>
                      <p>Especialista en barbería</p>
                    </div>
                    <span className="alva-team-cta">Reservar</span>
                  </Link>
                );
              })
            ) : (
              <p className="alva-empty">
                Nuestro equipo estará disponible próximamente.
              </p>
            )}
          </div>
        </section>

        {/* CTA FINAL */}
        <section className="alva-final-cta" data-reveal>
          <div className="alva-final-grid" aria-hidden="true" />

          <div className="TargetPresentation">
            <img
              src="/assets/TargetPresentation.jpg"
              alt="Tarjeta de presentación de Alva Barber"
              loading="lazy"
            />
            <div className="TargetPresentation-content">
              <div className="alva-cta-panel">
                <h2>
                  Tu próximo
                  <br />
                  estilo empieza aquí<span>.</span>
                </h2>
                <p>Elige tu servicio y tu horario.</p>
                <Link href="/servicios" className="alva-button-primary">
                  Reservar mi cita
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="alva-footer">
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
      </div>
    </main>
  );
}