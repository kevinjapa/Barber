"use client";
import {useRouter} from "next/navigation"
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { SiteHeader, readCustomerSession } from "../components/SiteHeader";
import type { Service } from "@/shared/types/domain";
import type { BarberSummary } from "../barber";
import { BarberSelectionStep } from "./BarberSelectionStep";
import { GuestDetailsStep, type GuestDetails } from "./GuestDetailsStep";

type PublicAppointment = {
  date: string;
  start_time: string;
  end_time: string;
  empid?: number | null;
};
type Customer = {
  clientid?: number;
} & GuestDetails;
type BookingStep =
  | "checking"
  | "service"
  | "barber"
  | "access"
  | "guest-details"
  | "reservation";

const weekdays = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const emptyCustomer: Customer = {
  dni: "",
  name: "",
  last_name: "",
  email: "",
  phone: "",
};

function localDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function endTime(start: string, duration: number) {
  const [hours, minutes] = start.split(":").map(Number);
  const total = hours * 60 + minutes + duration;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export function AppointmentBookingPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [barbers, setBarbers] = useState<BarberSummary[]>([]);
  const [appointments, setAppointments] = useState<PublicAppointment[]>([]);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [rewardPromotionId, setRewardPromotionId] = useState<number | null>(null);
  const [selectedBarber, setSelectedBarber] = useState<number | null>(null);
  const [date, setDate] = useState(() => localDate(new Date()));
  const [month, setMonth] = useState(() => new Date());
  const [time, setTime] = useState("");
  const [customer, setCustomer] = useState<Customer>(emptyCustomer);
  const [bookingStep, setBookingStep] = useState<BookingStep>("checking");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setIsMounted(true);
      const savedSession = readCustomerSession();

      if (savedSession) {
        setCustomer({
          ...savedSession,
          phone: savedSession.phone ?? "",
        });
      }
    });

    Promise.all([
      fetch("/api/services"),
      fetch("/api/public/employees"),
      fetch("/api/public/appointments"),
    ])
      .then(async ([servicesResponse, barbersResponse, appointmentsResponse]) => {
        if (!servicesResponse.ok || !barbersResponse.ok || !appointmentsResponse.ok) {
          throw new Error("No pudimos cargar la información de la reserva.");
        }

        const loadedServices: Service[] = await servicesResponse.json();
        const params = new URLSearchParams(window.location.search);
        const serviceId = Number(params.get("service"));
        const promotionId = Number(params.get("promotion"));
        const hasRewardPromotion =
          Number.isInteger(promotionId) && promotionId > 0;
        const service = loadedServices.find(
          (item) => item.serviceid === serviceId,
        );

        setServices(loadedServices);
        setRewardPromotionId(hasRewardPromotion ? promotionId : null);
        const loadedBarbers: BarberSummary[] = await barbersResponse.json();
        setBarbers(loadedBarbers);
        setAppointments(await appointmentsResponse.json());

        if (service) {
          setSelectedService(service);
        } else if (hasRewardPromotion) {
          setBookingStep("service");
        } else {
          setError("Primero selecciona un servicio para continuar con la reserva.");
        }

        const barberId = Number(params.get("barber"));
        const hasSelectedBarber = loadedBarbers.some(
          (barber) => barber.empid === barberId,
        );
        const savedSession = readCustomerSession();
        const returningToReservation =
          params.get("step") === "reservation" && Boolean(savedSession);

        setSelectedBarber(hasSelectedBarber ? barberId : null);
        if (hasRewardPromotion && !service) {
          setBookingStep("service");
        } else if (returningToReservation) {
          setBookingStep("reservation");
        } else if (hasSelectedBarber) {
          setBookingStep(savedSession ? "reservation" : "access");
        } else {
          setBookingStep("barber");
        }
      })
      .catch((loadError) => {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "No pudimos cargar la información de la reserva.",
        );
        setBookingStep("barber");
      })
      .finally(() => setLoading(false));

    return () => window.cancelAnimationFrame(frame);
  }, []);

  const calendarDays = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7;

    return Array.from({ length: 42 }, (_, index) => {
      const current = new Date(
        month.getFullYear(),
        month.getMonth(),
        index - offset + 1,
      );

      return {
        value: localDate(current),
        day: current.getDate(),
        currentMonth: current.getMonth() === month.getMonth(),
      };
    });
  }, [month]);

  const slots = useMemo(() => {
    if (!selectedService) return [];

    return Array.from({ length: 11 }, (_, index) => {
      const start = `${String(9 + index).padStart(2, "0")}:00`;
      return { start, end: endTime(start, selectedService.duration) };
    });
  }, [selectedService]);

  function isBooked(start: string, end: string) {
    const conflicts = appointments.filter(
      (appointment) =>
        appointment.date.slice(0, 10) === date &&
        (!selectedBarber || appointment.empid === selectedBarber) &&
        appointment.start_time.slice(0, 5) < end &&
        appointment.end_time.slice(0, 5) > start,
    );

    return selectedBarber
      ? conflicts.length > 0
      : conflicts.length >= barbers.length;
  }

  async function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedService || !time) return;

    setError("");
    setMessage("");

    if (
      !customer.dni ||
      !customer.name ||
      !customer.last_name ||
      !customer.email ||
      !customer.phone
    ) {
      setError("No encontramos todos los datos asociados a tu sesión.");
      return;
    }

    if (!privacy) {
      setError("Debes aceptar el aviso de privacidad.");
      return;
    }

    const savedSession = rewardPromotionId ? readCustomerSession() : null;
    if (rewardPromotionId && !savedSession?.session_token) {
      setError("Inicia sesión nuevamente para canjear tu beneficio.");
      return;
    }

    setSaving(true);

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (savedSession?.session_token) {
        headers.Authorization = `Bearer ${savedSession.session_token}`;
      }
      const response = await fetch("/api/public/appointment", {
        method: "POST",
        headers,
        body: JSON.stringify({
          ...customer,
          serviceid: selectedService.serviceid,
          empid: selectedBarber,
          date,
          start_time: time,
          end_time: endTime(time, selectedService.duration),
          description: selectedService.name,
          privacy_consent: privacy,
          reward_eligible: Boolean(customer.clientid),
          ...(rewardPromotionId
            ? { reward_promotionid: rewardPromotionId }
            : {}),
        }),
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        alert("No se pudo reservar la cita.");
        throw new Error(result.detail ?? "No se pudo reservar la cita.");
        
      }
      alert("¡Cita registrada! Te confirmaremos muy pronto.");
      setMessage("¡Cita registrada! Te confirmaremos muy pronto.");
      setAppointments((current) => [
        ...current,
        {
          date,
          start_time: time,
          end_time: endTime(time, selectedService.duration),
          empid: selectedBarber,
        },
      ]);
      setTime("");
      router.push("/servicios");
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "No se pudo reservar la cita.",
      );
    } finally {
      setSaving(false);
    }

  }

  function chooseBarber(barberId: number | null) {
    setSelectedBarber(barberId);
    setTime("");
    setBookingStep(customer.clientid ? "reservation" : "access");
  }

  if (!isMounted) return null;

  if (bookingStep === "checking" || loading) {
    return (
      <main className="booking-shell min-h-screen">
        <div className="mx-auto max-w-7xl px-5 py-6 sm:px-8 lg:px-10">
          <SiteHeader />
          <section className="booking-card mx-auto mt-12 max-w-2xl p-8 text-center">
            <p className="booking-kicker">Reservaciones</p>
            <h1 className="mt-2 font-serif text-4xl text-[#153e38]">
              Cargando tu reserva...
            </h1>
          </section>
        </div>
      </main>
    );
  }

  if (!selectedService) {
    if (bookingStep === "service" && rewardPromotionId) {
      return (
        <main className="booking-shell min-h-screen">
          <div className="mx-auto max-w-7xl px-5 py-6 sm:px-8 lg:px-10">
            <SiteHeader />
            <section className="booking-card mx-auto mt-12 max-w-2xl p-8">
              <p className="booking-kicker">Canje de beneficio</p>
              <h1 className="mt-2 font-serif text-4xl text-[#153e38]">
                Elige el servicio para tu reserva
              </h1>
              <p className="mt-4 text-[#718078]">
                Tus puntos se descontarán únicamente cuando confirmes la reserva.
              </p>
              <div className="mt-7 grid gap-3">
                {services.map((service) => (
                  <button
                    key={service.serviceid}
                    type="button"
                    onClick={() => {
                      setSelectedService(service);
                      setBookingStep("barber");
                    }}
                    className="action-secondary flex items-center justify-between gap-4 px-4 py-3 text-left"
                  >
                    <span>{service.name}</span>
                    <span>${service.price.toFixed(2)}</span>
                  </button>
                ))}
              </div>
              <Link
                href="/perfil"
                className="mt-6 inline-block text-sm font-semibold text-[#1d5b4f] underline"
              >
                Cancelar y volver a mi cuenta
              </Link>
            </section>
          </div>
        </main>
      );
    }

    return (
      <main className="booking-shell min-h-screen">
        <div className="mx-auto max-w-7xl px-5 py-6 sm:px-8 lg:px-10">
          <SiteHeader />
          <section className="booking-card mx-auto mt-12 max-w-2xl p-8 text-center">
            <p className="booking-kicker">Reservaciones</p>
            <h1 className="mt-2 font-serif text-4xl text-[#153e38]">
              {loading ? "Cargando tu reserva..." : "Elige un servicio"}
            </h1>
            <p className="mt-4 text-[#718078]">
              {error ||
                "Para elegir fecha y horario, primero selecciona un servicio."}
            </p>
            <Link href="/servicios" className="booking-submit mt-7 inline-block">
              Volver a servicios
            </Link>
          </section>
        </div>
      </main>
    );
  }

  const accountReturnPath =
    `/reservar/cita?service=${selectedService.serviceid}` +
    (selectedBarber ? `&barber=${selectedBarber}` : "") +
    "&step=reservation";
  const accountHref = `/acceso?returnTo=${encodeURIComponent(accountReturnPath)}`;
  const selectedBarberProfile = barbers.find(
    (barber) => barber.empid === selectedBarber,
  );

  if (bookingStep === "barber") {
    return (
      <main className="booking-shell min-h-screen">
        <div className="mx-auto max-w-7xl px-5 py-6 sm:px-8 lg:px-10">
          <SiteHeader />
          <Link
            href="/servicios"
            className="mt-8 inline-block text-sm font-semibold text-[#1d5b4f] underline"
          >
            ← Volver a servicios
          </Link>
          <BarberSelectionStep
            barbers={barbers}
            selectedBarberId={selectedBarber}
            serviceName={selectedService.name}
            onChoose={chooseBarber}
          />
        </div>
      </main>
    );
  }

  if (bookingStep === "access") {
    return (
      <main className="booking-shell min-h-screen">
        <div className="mx-auto max-w-7xl px-5 py-6 sm:px-8 lg:px-10">
          <SiteHeader />
          <section className="booking-card mx-auto mt-12 max-w-2xl p-8 text-center">
            <p className="booking-kicker">Reservaciones</p>
            <h1 className="mt-2 font-serif text-4xl text-[#153e38]">
              ¿Cómo quieres continuar?
            </h1>
            <p className="mt-4 text-[#718078]">
              Inicia sesión o crea una cuenta para usar tus datos guardados, o
              continúa como anónimo.
            </p>
            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              <Link
                href={accountHref}
                className="booking-submit inline-block"
              >
                Iniciar sesión o crear cuenta
              </Link>
              <button
                type="button"
                onClick={() => setBookingStep("guest-details")}
                className="action-secondary px-4 py-3 text-sm font-bold"
              >
                Continuar como anónimo
              </button>
            </div>
            <button
              type="button"
              onClick={() => setBookingStep("barber")}
              className="mt-6 text-sm font-semibold text-[#1d5b4f] underline"
            >
              Volver a elegir barbero
            </button>
            <Link
              href="/servicios"
              className="mt-3 block text-sm font-semibold text-[#1d5b4f] underline"
            >
              Volver a servicios
            </Link>
          </section>
        </div>
      </main>
    );
  }

  if (bookingStep === "guest-details") {
    return (
      <main className="booking-shell min-h-screen">
        <div className="mx-auto max-w-7xl px-5 py-6 sm:px-8 lg:px-10">
          <SiteHeader />
          <GuestDetailsStep
            onBack={() => setBookingStep("access")}
            onContinue={(details) => {
              setCustomer(details);
              setPrivacy(true);
              setBookingStep("reservation");
            }}
          />
        </div>
      </main>
    );
  }

  return (
    <main className="booking-shell min-h-screen">
      <div className="mx-auto max-w-7xl px-5 py-6 sm:px-8 lg:px-10">
        <SiteHeader />

        <section className="py-12 pb-20">
          <Link
            href="/servicios"
            className="mb-6 inline-block text-sm font-semibold text-[#1d5b4f] underline"
          >
            ← Volver a servicios
          </Link>

          <div className="mb-8">
            <div>
              <p className="booking-kicker">Reservar servicio</p>
              <h1 className="mt-2 font-serif text-5xl text-[#153e38]">
                {selectedService.name}
              </h1>
              <p className="mt-2 text-[#718078]">
                {selectedService.duration} min · $
                {selectedService.price.toFixed(2)}
              </p>
            </div>
          </div>

          {(error || message) && (
            <div
              className={`mb-6 border p-4 text-sm ${
                error
                  ? "border-[#e3b8ae] bg-[#fff5f1] text-[#98483d]"
                  : "border-[#b8d0c4] bg-[#f0f8f2] text-[#37634f]"
              }`}
              role={error ? "alert" : "status"}
            >
              {error || message}
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <section className="booking-card p-5 sm:p-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="booking-kicker">Calendario</p>
                  <h2 className="mt-2 font-serif text-3xl capitalize text-[#153e38]">
                    {month.toLocaleDateString("es", {
                      month: "long",
                      year: "numeric",
                    })}
                  </h2>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="booking-icon-button"
                    aria-label="Mes anterior"
                    onClick={() =>
                      setMonth(
                        (current) =>
                          new Date(
                            current.getFullYear(),
                            current.getMonth() - 1,
                            1,
                          ),
                      )
                    }
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    className="booking-icon-button"
                    aria-label="Mes siguiente"
                    onClick={() =>
                      setMonth(
                        (current) =>
                          new Date(
                            current.getFullYear(),
                            current.getMonth() + 1,
                            1,
                          ),
                      )
                    }
                  >
                    →
                  </button>
                </div>
              </div>

              <div className="mt-7 grid grid-cols-7 gap-1 text-center text-xs font-semibold text-[#8a968f]">
                {weekdays.map((day) => (
                  <span key={day} className="py-2">
                    {day}
                  </span>
                ))}
                {calendarDays.map((item) => {
                  const unavailable =
                    !item.currentMonth || item.value < localDate(new Date());

                  return (
                    <button
                      key={item.value}
                      type="button"
                      disabled={unavailable}
                      aria-pressed={date === item.value}
                      onClick={() => {
                        setDate(item.value);
                        setTime("");
                      }}
                      className={`calendar-day ${
                        date === item.value ? "calendar-day-selected" : ""
                      } ${unavailable ? "calendar-day-muted" : ""}`}
                    >
                      {item.day}
                    </button>
                  );
                })}
              </div>

              <div className="mt-8 border-t border-[#e1e8e2] pt-6">
                <p className="text-sm font-semibold text-[#153e38]">
                  Horarios disponibles
                </p>
                <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {slots.map((slot) => {
                    const booked = isBooked(slot.start, slot.end);

                    return (
                      <button
                        key={slot.start}
                        type="button"
                        disabled={booked}
                        aria-pressed={time === slot.start}
                        onClick={() => setTime(slot.start)}
                        className={`booking-time ${
                          time === slot.start ? "booking-time-selected" : ""
                        } ${booked ? "booking-time-booked" : ""}`}
                      >
                        {slot.start}
                        {booked && <small>Ocupado</small>}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            <form
              onSubmit={submitBooking}
              className="booking-card p-5 sm:p-8"
            >
              <p className="booking-kicker">Tu reserva</p>
              <h2 className="mt-2 font-serif text-3xl text-[#153e38]">
                Detalles de la cita
              </h2>
              {rewardPromotionId && (
                <p className="mt-3 text-sm text-[#37634f]" role="status">
                  El beneficio se canjeará únicamente cuando la reserva se
                  registre correctamente.
                </p>
              )}

              <div className="mt-6 space-y-5">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <p className="booking-label">Barbero seleccionado</p>
                    <button
                      type="button"
                      onClick={() => {
                        setTime("");
                        setBookingStep("barber");
                      }}
                      className="text-xs font-semibold text-[#b97848] underline"
                    >
                      Cambiar
                    </button>
                  </div>
                  <p className="mt-2 text-sm text-[#718078]">
                    {selectedBarberProfile
                      ? `${selectedBarberProfile.name} ${selectedBarberProfile.last_name}`
                      : "Cualquier barbero disponible"}
                  </p>
                </div>

                <aside className="booking-card p-5 text-sm">
                  <p className="booking-kicker">Resumen de tu servicio</p>
                  <div className="mt-3 flex justify-between gap-5">
                    <span>{selectedService.name}</span>
                    <strong>${selectedService.price.toFixed(2)}</strong>
                  </div>
                  <p className="mt-2 text-[#718078]">
                    {selectedService.duration} minutos
                  </p>
                  <div className="mt-4 border-t border-[#e1e8e2] pt-3 font-bold text-[#153e38]">
                    <span>Costo en el local</span>
                    <strong className="float-right">
                      ${selectedService.price.toFixed(2)}
                    </strong>
                  </div>
                  <p className="mt-3 text-[#718078]">
                    {date}
                    {time ? ` · ${time}` : " · Selecciona un horario"}
                  </p>
                </aside>

                {customer.clientid ? (
                  <label className="flex items-start gap-3 text-xs leading-5 text-[#65716b]">
                    <input
                      required
                      type="checkbox"
                      checked={privacy}
                      onChange={(event) => setPrivacy(event.target.checked)}
                      className="mt-1 accent-[#1d5b4f]"
                    />
                    <span>
                      Acepto el{" "}
                      <Link
                        href="/privacidad"
                        target="_blank"
                        className="font-semibold text-[#1d5b4f] underline"
                      >
                        aviso de privacidad
                      </Link>
                      . La cita quedará asociada a tu cuenta.
                    </span>
                  </label>
                ) : (
                  <p className="text-xs leading-5 text-[#65716b]">
                    Aceptaste el{" "}
                    <Link
                      href="/privacidad"
                      target="_blank"
                      className="font-semibold text-[#1d5b4f] underline"
                    >
                      aviso de privacidad
                    </Link>
                    . Las reservas anónimas no generan puntos.
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={saving || !time}
                className="booking-submit mt-7 w-full"
              >
                {saving ? "Procesando..." : "Confirmar reserva"}
              </button>
            </form>
          </div>
        </section>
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
      </div>
    </main>
  );
}
