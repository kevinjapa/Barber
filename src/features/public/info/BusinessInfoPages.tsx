import Link from "next/link";
import { SitePageShell } from "../components/SitePageShell";

const BUSINESS_PHONE = "5930939615889";
const BUSINESS_EMAIL = "japakevin001@gmail.com";
const BUSINESS_ADDRESS = "Av. Guapondelig y Calle La Republica, Cuenca, Ecuador";

const WHATSAPP_URL = `https://wa.me/${BUSINESS_PHONE}?text=${encodeURIComponent(
  "Hola, quisiera obtener información sobre tus servicios y disponibilidad de las citas"
)}`;

const MAP_EMBED_URL =
  "https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d333.20318874315564!2d-78.99090741812189!3d-2.8997103586443544!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!5e0!3m2!1ses!2sec!4v1795057074917!5m2!1ses!2sec";

const MAP_DIRECTIONS_URL =
  "https://www.google.com/maps/search/?api=1&query=-2.8997103586443544%2C-78.99090741812189";

const BUSINESS_HOURS = [
  { day: "Martes", hours: "08:00 - 20:00" },
  { day: "Miércoles", hours: "08:00 - 20:00" },
  { day: "Jueves", hours: "08:00 - 20:00" },
  { day: "Viernes", hours: "08:00 - 20:00" },
  { day: "Sábado", hours: "08:00 - 20:00" },
  { day: "Domingo", hours: "08:00 - 20:00" },
];

/* =========================================
   PÁGINA NOSOTROS
========================================= */

export function AboutPage() {
  return (
    <SitePageShell
      kicker="CONÓCENOS"
      title="Más que una barbería, un espacio para ti"
    >
      <div className="about-page">

        {/* INTRODUCCIÓN */}

        <section className="about-intro">
          <div className="about-intro-content">
            <span className="about-eyebrow">
              NUESTRA ESENCIA
            </span>

            <h2>El estilo está en los detalles.</h2>

            <p>
              En Alva Barber creemos que cada persona tiene
              un estilo propio. Buscamos que cada visita sea
              una experiencia de cuidado, confianza y atención
              personalizada.
            </p>
          </div>

          <div className="about-intro-image">
            <img
              src="/assets/localAlva.png"
              alt="Interior de Alva Barber"
            />
          </div>
        </section>

        {/* FILOSOFÍA */}

        <section className="about-philosophy">
          <div className="about-section-heading">
            <span className="about-eyebrow">
              LO QUE NOS DEFINE
            </span>

            <h2>Nuestra filosofía</h2>

            <p>
              Nos importa tanto el resultado como la experiencia
              que vives durante cada visita.
            </p>
          </div>

          <div className="about-values">

            <article className="about-value">
              <span className="about-value-number">01</span>

              <h3>Atención personalizada</h3>

              <p>
                Conocemos tus preferencias para encontrar el
                estilo que mejor te representa.
              </p>
            </article>

            <article className="about-value">
              <span className="about-value-number">02</span>

              <h3>Cuidado en cada detalle</h3>

              <p>
                Prestamos atención a cada parte del servicio,
                desde el inicio hasta el resultado final.
              </p>
            </article>

            <article className="about-value">
              <span className="about-value-number">03</span>

              <h3>Estilo y confianza</h3>

              <p>
                Queremos que disfrutes el proceso y te sientas
                bien con tu imagen.
              </p>
            </article>

            <article className="about-value">
              <span className="about-value-number">04</span>

              <h3>Compromiso</h3>

              <p>
                Cada cliente merece un servicio realizado
                con dedicación.
              </p>
            </article>

          </div>
        </section>

        <LocationMap />

        <section className="about-contact">

          <div className="about-contact-content">
            <span className="about-eyebrow">
              ESTAMOS PARA TI
            </span>

            <h2>Tu próximo estilo comienza aquí.</h2>

            <p>
              ¿Tienes alguna consulta o deseas conocer nuestros
              servicios? Nos encantará atenderte.
            </p>

            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="about-contact-button"
            >
              Contactar por WhatsApp
              <span>↗</span>
            </a>
          </div>

          <BusinessContactDetails />

        </section>

      </div>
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
            <Link href="/acceso">Mi cuenta</Link>
          </nav>
        </footer>
    </SitePageShell>
  );
}

export function WorksPage() {
  const featuredWorks = [
    "Cortes clásicos",
    "Barba definida",
    "Estilo contemporáneo",
  ];

  return (
    <SitePageShell
      kicker="PORTAFOLIO"
      title="Trabajos que hablan por sí solos"
    >
      <div className="public-grid sm:grid-cols-2 lg:grid-cols-3">
        {featuredWorks.map((work) => (
          <article className="public-card public-work" key={work}>
            <div className="public-work-placeholder">Alva</div>
            <div className="p-5">
              <h2 className="font-serif text-2xl">{work}</h2>
              <p className="mt-2 text-sm">
                Diseñado para tu estilo y tu rutina.
              </p>
            </div>
          </article>
        ))}
      </div>
    </SitePageShell>
  );
}

export function LocationPage() {
  return (
    <SitePageShell kicker="UBICACIÓN" title="Tu próxima visita empieza aquí">
      <LocationMap />
      <BusinessContactDetails />
    </SitePageShell>
  );
}

function LocationMap() {
  return (
    <section className="location-map-container">
      <div className="location-map-heading">
        <div>
          <span>UBICACIÓN</span>
          <h3>Cómo Encontrarnos</h3>
        </div>
        <span className="location-map-status">Google Maps</span>
      </div>

      <div className="location-map">
        <iframe
          src={MAP_EMBED_URL}
          title="Ubicación de Alva Barber en Google Maps"
          loading="eager"
          width="100%"
          height="450"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          style={{
            border: 0,
            width: "100%",
            height: "450px",
            display: "block",
          }}
        />
      </div>

      <a
        href={MAP_DIRECTIONS_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="location-directions"
      >
        <span>Ver ubicación y obtener indicaciones</span>
        <span>↗</span>
      </a>
    </section>
  );
}

function BusinessContactDetails() {
  return (
    <div className="about-contact-details">
      <div>
        <span>01 / TELÉFONO</span>
        <a href={`tel:+${BUSINESS_PHONE}`}>+{BUSINESS_PHONE}</a>
      </div>
      <div>
        <span>02 / CORREO</span>
        <a href={`mailto:${BUSINESS_EMAIL}`}>{BUSINESS_EMAIL}</a>
      </div>
      <div>
        <span>03 / DIRECCIÓN</span>
        <p>{BUSINESS_ADDRESS}</p>
      </div>
      <div>
        <span>04 / HORARIO</span>
        <div className="about-business-hours">
          {BUSINESS_HOURS.map((item) => (
            <p key={item.day}>
              <strong>{item.day}:</strong> {item.hours}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}
