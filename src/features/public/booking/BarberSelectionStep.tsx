"use client";

import type { BarberSummary } from "../barber";
import { getPublicMediaUrl } from "../utils/mediaUrl";

type BarberSelectionStepProps = {
  barbers: BarberSummary[];
  selectedBarberId: number | null;
  serviceName: string;
  onChoose: (barberId: number | null) => void;
};

export function BarberSelectionStep({
  barbers,
  selectedBarberId,
  serviceName,
  onChoose,
}: BarberSelectionStepProps) {
  return (
    <section className="mx-auto mt-10 max-w-6xl">
      <header className="mb-8 max-w-2xl">
        <p className="booking-kicker">Paso 1 de 2 · Tu especialista</p>
        <h1 className="mt-3 font-serif text-4xl text-[#153e38] sm:text-5xl">
          Elige a tu barbero
        </h1>
        <p className="mt-3 text-[#718078]">
          Selecciona quién te atenderá para ver sus horarios disponibles para{" "}
          <strong>{serviceName}</strong>, o deja que te asignemos cualquier
          barbero disponible.
        </p>
      </header>

      {barbers.length === 0 ? (
        <div className="booking-card p-8 text-center">
          <p className="text-sm text-[#718078]">
            No hay barberos disponibles para elegir en este momento.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {barbers.map((barber) => {
            const image = getPublicMediaUrl(barber.img_url);
            const fullName = `${barber.name} ${barber.last_name}`;
            const initials = `${barber.name[0] ?? ""}${barber.last_name[0] ?? ""}`;
            return (
              <button
                key={barber.empid}
                type="button"
                aria-pressed={selectedBarberId === barber.empid}
                onClick={() => onChoose(barber.empid)}
                className="booking-card group overflow-hidden p-4 text-left transition duration-200 hover:-translate-y-1 hover:border-[#b97848] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b97848]"
              >
                <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-[#242a31]">
                  {image ? (
                    <img
                      src={image}
                      alt={fullName}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#393037] to-[#191d23]">
                      <span className="font-serif text-6xl text-[#d8a06f]">
                        {initials}
                      </span>
                    </div>
                  )}
                  <span className="absolute bottom-3 left-3 rounded-full border border-white/20 bg-black/55 px-3 py-1 text-xs font-semibold tracking-wide text-white backdrop-blur-sm">
                    Barbero del equipo
                  </span>
                </div>
                <div className="px-1 pb-1 pt-5">
                  <h2 className="font-serif text-2xl text-[#153e38]">
                    {fullName}
                  </h2>
                  <p className="mt-2 text-sm text-[#718078]">
                    Consulta sus horarios disponibles en el siguiente paso.
                  </p>
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#b97848]">
                    Elegir barbero <span aria-hidden="true">→</span>
                  </span>
                </div>
              </button>
            );
          })}

          <button
            type="button"
            aria-pressed={selectedBarberId === null}
            onClick={() => onChoose(null)}
            className="booking-card group flex min-h-64 flex-col items-start justify-between border-dashed p-6 text-left transition duration-200 hover:-translate-y-1 hover:border-[#b97848] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b97848] sm:col-span-2 lg:col-span-1"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full border border-[#b97848]/40 bg-[#b97848]/10 text-3xl text-[#b97848]">
              ✦
            </span>
            <span className="mt-6">
              <span className="block font-serif text-2xl text-[#153e38]">
                Cualquier barbero
              </span>
              <span className="mt-2 block text-sm text-[#718078]">
                Te mostraremos todos los horarios disponibles del equipo.
              </span>
            </span>
            <span className="mt-5 text-sm font-bold text-[#b97848]">
              Ver disponibilidad →
            </span>
          </button>
        </div>
      )}
    </section>
    
  );
}
