"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";

export type GuestDetails = {
  dni: string;
  name: string;
  last_name: string;
  email: string;
  phone: string;
};

type GuestDetailsStepProps = {
  onContinue: (details: GuestDetails) => void;
  onBack: () => void;
};

export function GuestDetailsStep({
  onContinue,
  onBack,
}: GuestDetailsStepProps) {
  const [details, setDetails] = useState<GuestDetails>({
    dni: "",
    name: "",
    last_name: "",
    email: "",
    phone: "",
  });
  const [privacyAccepted, setPrivacyAccepted] = useState(false);

  function update(field: keyof GuestDetails, value: string) {
    setDetails((current) => ({ ...current, [field]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!privacyAccepted) return;
    onContinue(details);
  }

  return (
    <section className="booking-card mx-auto mt-8 max-w-2xl p-6 sm:p-8">
      <button
        type="button"
        onClick={onBack}
        className="text-sm font-semibold text-[#1d5b4f] underline"
      >
        ← Volver a las opciones
      </button>
      <p className="booking-kicker mt-7">Continuar como anónimo</p>
      <h1 className="mt-2 font-serif text-4xl text-[#153e38]">
        Tus datos para la reserva
      </h1>
      <p className="mt-3 text-sm leading-6 text-[#718078]">
        Completa tus datos de contacto. Después podrás elegir la fecha y el
        horario de tu cita.
      </p>

      <form onSubmit={submit} className="mt-7">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="booking-label">
            Cédula
            <input
              required
              minLength={5}
              maxLength={20}
              value={details.dni}
              onChange={(event) => update("dni", event.target.value)}
              className="booking-field mt-2 w-full"
            />
          </label>
          <label className="booking-label">
            Teléfono
            <input
              required
              minLength={7}
              maxLength={30}
              value={details.phone}
              onChange={(event) => update("phone", event.target.value)}
              className="booking-field mt-2 w-full"
            />
          </label>
          <label className="booking-label">
            Nombre
            <input
              required
              maxLength={80}
              value={details.name}
              onChange={(event) => update("name", event.target.value)}
              className="booking-field mt-2 w-full"
            />
          </label>
          <label className="booking-label">
            Apellido
            <input
              required
              maxLength={80}
              value={details.last_name}
              onChange={(event) => update("last_name", event.target.value)}
              className="booking-field mt-2 w-full"
            />
          </label>
          <label className="booking-label sm:col-span-2">
            Correo electrónico
            <input
              required
              type="email"
              maxLength={160}
              value={details.email}
              onChange={(event) => update("email", event.target.value)}
              className="booking-field mt-2 w-full"
            />
          </label>
        </div>

        <label className="mt-5 flex items-start gap-3 text-xs leading-5 text-[#65716b]">
          <input
            required
            type="checkbox"
            checked={privacyAccepted}
            onChange={(event) => setPrivacyAccepted(event.target.checked)}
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
            . Las reservas anónimas no generan puntos.
          </span>
        </label>

        <button type="submit" className="booking-submit mt-7 w-full">
          Continuar a la reserva
        </button>
      </form>
    </section>
  );
}
