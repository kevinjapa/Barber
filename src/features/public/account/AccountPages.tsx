"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SiteHeader, readCustomerSession, type CustomerSession } from "../components/SiteHeader";
import type { RewardPromotion } from "@/shared/types/domain";

type Rewards = { points: number; completed_appointments: number; promotions: RewardPromotion[] };
type CustomerAppointment = { appoid: number; date: string; start_time: string; end_time: string; status: string; description?: string; service_name?: string | null; service_price?: number | null; employee_name?: string | null; employee_last_name?: string | null };

function useRequiredCustomer() {
  const router = useRouter();
  const [session, setSession] = useState<CustomerSession | null>(null);
  useEffect(() => {
    const current = readCustomerSession();
    if (!current) router.replace("/acceso");
    else window.requestAnimationFrame(() => setSession(current));
  }, [router]);
  return session;
}


//  Funcion modificada para mejorar la informacion para el cliente
export function AccountProfilePage() {
  const session = useRequiredCustomer();
  const router = useRouter();

  const [rewards, setRewards] = useState<Rewards>({
    points: 0,
    completed_appointments: 0,
    promotions: [],
  });

  const [appointments, setAppointments] = useState<CustomerAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!session) return;

    let active = true;

    async function loadDashboard() {
      setLoading(true);

      try {
        const headers = {
          Authorization: `Bearer ${session?.session_token ?? ""}`,
        };

        const [rewardsResponse, appointmentsResponse] =
          await Promise.all([
            fetch(`/api/client/${session!.clientid}/rewards`, {
              headers,
            }),
            fetch(
              `/api/public/account/${session!.clientid}/appointments`,
              { headers }
            ),
          ]);

        if (!rewardsResponse.ok) {
          throw new Error("No se pudieron cargar tus puntos.");
        }

        const rewardsData = await rewardsResponse.json();

        if (active) {
          setRewards(rewardsData);
        }

        if (appointmentsResponse.ok) {
          const appointmentData = await appointmentsResponse.json();

          if (active) {
            setAppointments(appointmentData);
          }
        }
      } catch (error) {
        if (active) {
          setMessage(
            error instanceof Error
              ? error.message
              : "No se pudo cargar tu información."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadDashboard();

    return () => {
      active = false;
    };
  }, [session]);

  function redeem(promotion: RewardPromotion) {
    if (!session) return;
    if (
      !window.confirm(
        `¿Quieres canjear "${promotion.name}" por ${promotion.points_required} puntos?`,
      )
    ) {
      return;
    }

    const params = new URLSearchParams({
      promotion: String(promotion.promotionid),
    });
    if (promotion.serviceid) {
      params.set("service", String(promotion.serviceid));
    }
    router.push(`/reservar/cita?${params.toString()}`);
  }

  if (!session) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const upcoming = appointments
    .filter((appointment) => {
      const date = new Date(`${appointment.date}T12:00:00`);

      return date >= today && appointment.status !== "F";
    })
    .sort((a, b) =>
      `${a.date}T${a.start_time}`.localeCompare(
        `${b.date}T${b.start_time}`
      )
    );

  const nextAppointment = upcoming[0];

  const nextReward = [...rewards.promotions]
    .filter((promotion) => promotion.points_required > rewards.points)
    .sort((a, b) => a.points_required - b.points_required)[0];

  const progress = nextReward
    ? Math.min(
        100,
        (rewards.points / nextReward.points_required) * 100
      )
    : 100;

  return (
    <main className="booking-shell min-h-screen">
      <div className="public-container">
        <SiteHeader />

        <section className="customer-welcome">
          <div>
            <p className="booking-kicker">MI ESPACIO ALVA</p>
            <h1>Hola, {session.name}.</h1>
            <p>
              Tu experiencia, tus visitas y tus beneficios
              en un solo lugar.
            </p>
          </div>

          <a href="/servicios" className="customer-primary-button">
            <span>+</span> Reservar una cita
          </a>
        </section>

        {message && (
          <div className="customer-notice" role="status">
            {message}
          </div>
        )}

        {/* TARJETA DE FIDELIZACIÓN */}

        <section className="customer-membership">
          <div className="membership-info">
            <p className="booking-kicker">TU MEMBRESÍA</p>
            <h2>Recompensas</h2>
            <p>
              Cada visita cuenta. Acumula puntos y disfruta
              de beneficios exclusivos.
            </p>

            <div className="membership-points">
              <strong>
                {loading ? "..." : rewards.points}
              </strong>
              <span>PUNTOS DISPONIBLES</span>
            </div>

            <p className="membership-name">
              {session.name} {session.last_name ?? ""}
            </p>
          </div>

          <div className="membership-image">
            <img
              src="assets/membershipCard.jpg"
              alt="Tarjeta virtual de fidelización Alva Barber"
            />
          </div>
        </section>

        {/* ESTADÍSTICAS */}

        <section className="customer-stats">
          <article className="customer-stat-card">
            <span className="stat-icon">01</span>
            <p>Puntos acumulados</p>
            <strong>
              {loading ? "..." : rewards.points}
            </strong>
            <small>Disponibles para canjear</small>
          </article>

          <article className="customer-stat-card">
            <span className="stat-icon">02</span>
            <p>Visitas completadas</p>
            <strong>
              {loading ? "..." : rewards.completed_appointments}
            </strong>
            <small>Servicios realizados</small>
          </article>

          <article className="customer-stat-card">
            <span className="stat-icon">03</span>
            <p>Beneficios</p>
            <strong>
              {loading
                ? "..."
                : rewards.promotions.filter(
                    (promotion) =>
                      rewards.points >= promotion.points_required
                  ).length}
            </strong>
            <small>Recompensas que puedes conseguir</small>
          </article>
        </section>

        {/* PROGRESO */}

        <section className="customer-progress">
          <div className="customer-section-heading">
            <div>
              <p className="booking-kicker">SIGUIENTE OBJETIVO</p>
              <h2>Tu camino a nuevas recompensas</h2>
            </div>
          </div>

          {loading ? (
            <p>Cargando progreso...</p>
          ) : nextReward ? (
            <>
              <div className="progress-description">
                <div>
                  <strong>{nextReward.name}</strong>
                  <p>{nextReward.points_required} puntos necesarios</p>
                </div>

                <strong>
                  {Math.max(
                    0,
                    nextReward.points_required - rewards.points
                  )}{" "}
                  puntos restantes
                </strong>
              </div>

              <div
                className="customer-progress-track"
                role="progressbar"
                aria-valuenow={Math.round(progress)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div style={{ width: `${progress}%` }} />
              </div>

              <p className="progress-caption">
                Llevas {Math.round(progress)}% del camino hacia
                tu siguiente recompensa.
              </p>
            </>
          ) : (
            <p>
              ¡Excelente! Ya alcanzaste los puntos de todas
              las recompensas disponibles.
            </p>
          )}
        </section>

        {/* PRÓXIMA CITA */}

        <section className="customer-next-appointment">
          <div>
            <p className="booking-kicker">TU AGENDA</p>
            <h2>Próxima cita</h2>
          </div>

          {loading ? (
            <p>Cargando tu agenda...</p>
          ) : nextAppointment ? (
            <div className="next-appointment-card">
              <div>
                <span>
                  {new Date(
                    `${nextAppointment.date}T12:00:00`
                  ).toLocaleDateString("es-EC", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </span>

                <h3>
                  {nextAppointment.service_name ||
                    nextAppointment.description ||
                    "Servicio reservado"}
                </h3>

                <p>
                  {nextAppointment.employee_name
                    ? `Con ${nextAppointment.employee_name} ${
                        nextAppointment.employee_last_name ?? ""
                      }`
                    : "Barbero por asignar"}
                </p>
              </div>

              <strong>
                {String(nextAppointment.start_time).slice(0, 5)}
              </strong>
            </div>
          ) : (
            <div className="customer-empty">
              <p>No tienes citas próximas.</p>
              <a href="/servicios">Agenda tu próxima visita</a>
            </div>
          )}

          <a href="/reservas" className="customer-text-link">
            Consultar todas mis reservas →
          </a>
        </section>

        {/* RECOMPENSAS */}

        <section className="customer-rewards">
          <div className="customer-section-heading">
            <div>
              <p className="booking-kicker">ALVA REWARDS</p>
              <h2>Recompensas disponibles</h2>
            </div>

            <span>{rewards.promotions.length} beneficios</span>
          </div>

          {loading ? (
            <p>Cargando recompensas...</p>
          ) : rewards.promotions.length === 0 ? (
            <div className="customer-empty">
              No hay promociones activas por el momento.
            </div>
          ) : (
            <div className="customer-rewards-grid">
              {rewards.promotions.map((promotion) => {
                const available =
                  rewards.points >= promotion.points_required;

                return (
                  <article
                    className="customer-reward-card"
                    key={promotion.promotionid}
                  >
                    <div className="reward-top">
                      <span>BENEFICIOS ALVA</span>
                      <strong>{promotion.points_required} PTS</strong>
                    </div>

                    <h3>{promotion.name}</h3>

                    <p>
                      {promotion.description ||
                        "Beneficio exclusivo Alva Barber."}
                    </p>

                    {promotion.service_name && (
                      <small>
                        Servicio: {promotion.service_name}
                      </small>
                    )}

                    <button
                      type="button"
                      disabled={!available}
                      onClick={() => void redeem(promotion)}
                      className="customer-redeem-button"
                    >
                      {available
                        ? "Canjear beneficio"
                        : `Te faltan ${
                            promotion.points_required - rewards.points
                          } puntos`}
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer className="customer-footer">
          <p>ALVA BARBER · TU ESTILO, TU EXPERIENCIA.</p>
         
        </footer>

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
            <Link href="/acceso">Mi cuenta</Link>
          </nav>
          <a href="/servicios">Reservar nueva cita</a>
        </footer>

      </div>
    </main>
  );
}


export function AccountAppointmentsPage() {
  const session = useRequiredCustomer();
  const [appointments, setAppointments] = useState<CustomerAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!session) return;
    void fetch(`/api/public/account/${session.clientid}/appointments`, { headers: { Authorization: `Bearer ${session.session_token ?? ""}` } }).then(async (response) => {
      if (!response.ok) throw new Error("No se pudieron cargar tus reservas.");
      setAppointments(await response.json());
    }).catch((requestError) => setError(requestError instanceof Error ? requestError.message : "No se pudieron cargar tus reservas.")).finally(() => setLoading(false));
  }, [session]);
  if (!session) return null;
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = appointments.filter((appointment) => appointment.date.toString().slice(0, 10) >= today && appointment.status !== "F");
  const previous = appointments.filter((appointment) => !upcoming.includes(appointment));
  return <main className="booking-shell min-h-screen"><div className="public-container"><SiteHeader /><section className="public-hero"><p className="booking-kicker">Mi cuenta</p><h1>Mis reservas</h1><p>Consulta tus próximas citas y el historial de tus visitas.</p></section>{error && <p className="login-error mb-6 p-4 text-sm">{error}</p>}{loading ? <p className="text-[#bdb8ae]">Cargando reservas...</p> : <div className="reservations-layout"><ReservationGroup title="Próximas citas" appointments={upcoming} empty="No tienes próximas citas." /><ReservationGroup title="Citas anteriores" appointments={previous} empty="Aún no tienes citas anteriores." /></div>}</div></main>;
}

function ReservationGroup({ title, appointments, empty }: { title: string; appointments: CustomerAppointment[]; empty: string }) {
  return <section className="reservation-group"><div className="home-section-heading"><h2>{title}</h2><span>{appointments.length} {appointments.length === 1 ? "cita" : "citas"}</span></div>{appointments.length === 0 ? <div className="public-card reservation-empty">{empty}</div> : <div className="reservation-list">{appointments.map((appointment) => <article className="public-card reservation-card" key={appointment.appoid}><div><p className="booking-kicker">{appointment.status === "F" ? "Completada" : appointment.status === "A" ? "Confirmada" : "Pendiente"}</p><h3>{appointment.service_name || appointment.description || "Servicio reservado"}</h3><p>{appointment.employee_name ? `Con ${appointment.employee_name} ${appointment.employee_last_name ?? ""}` : "Barbero por asignar"}</p></div><div className="reservation-date"><strong>{new Date(`${appointment.date}T12:00:00`).toLocaleDateString("es", { day: "2-digit", month: "short", year: "numeric" })}</strong><span>{String(appointment.start_time).slice(0, 5)} · {appointment.service_price ? `$${Number(appointment.service_price).toFixed(2)}` : "Precio pendiente"}</span></div></article>)}</div>}</section>;
}

