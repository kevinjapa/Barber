"use client";

import { useEffect, useState } from "react";
import type {
  Appointment,
  Client,
  Employee,
  Service,
} from "../types";
import type { AuthenticatedUser, PanelSection } from "../types";
import {
  fetchDashboardSummary,
  getBusinessDate,
  type DashboardSummary,
} from "../services/dashboardService";

type DashboardViewProps = {
  apiUrl: string;
  user: AuthenticatedUser;
  services: Service[];
  clients: Client[];
  employees: Employee[];
  appointments: Appointment[];
  isLoading: boolean;
  hasError: boolean;
  onNavigate: (section: PanelSection) => void;
};

const appointmentStatusLabels: Record<string, string> = {
  P: "Pendiente",
  A: "Confirmada",
  F: "Finalizada",
};

const invoiceStatusLabels: Record<string, string> = {
  P: "Pagada",
  D: "Pendiente",
  C: "Anulada",
};

const paymentLabels: Record<string, string> = {
  E: "Efectivo",
  T: "Tarjeta",
  R: "Transferencia",
};

const currencyFormatter = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "USD",
});

function formatTime(value: string) {
  return value.slice(0, 5);
}

function MetricCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <article className="panel-surface min-w-0 border p-5">
      <p className="text-sm font-medium text-[#65716b]">{label}</p>
      <strong className="mt-4 block truncate font-serif text-3xl tabular-nums text-[#153e38]">
        {value}
      </strong>
      <p className="mt-2 text-sm text-[#65716b]">{detail}</p>
    </article>
  );
}

export function DashboardView({
  apiUrl,
  user,
  services,
  clients,
  employees,
  appointments,
  isLoading,
  hasError,
  onNavigate,
}: DashboardViewProps) {
  const [summaryResponse, setSummaryResponse] = useState<{
    token: string;
    summary: DashboardSummary;
  } | null>(null);
  const [summaryFailure, setSummaryFailure] = useState<{
    token: string;
    message: string;
  } | null>(null);
  const token = user.session_token ?? "";
  const summary = summaryResponse?.token === token ? summaryResponse.summary : null;
  const reportError = !token
    ? "Tu sesión expiró. Inicia sesión nuevamente."
    : summaryFailure?.token === token
      ? summaryFailure.message
      : "";
  const reportLoading = Boolean(token && !summary && !reportError);
  const today = getBusinessDate();
  const isAdmin = user.role === "adm";
  const todaysAppointments = appointments.filter(
    (appointment) =>
      appointment.date.slice(0, 10) === today &&
      (isAdmin || appointment.empid === user.empid),
  );
  const pendingAppointments = todaysAppointments.filter(
    (appointment) => appointment.status === "P",
  ).length;
  const upcomingAppointments = todaysAppointments
    .filter((appointment) => appointment.status !== "F")
    .slice(0, 5);
  const recentInvoices = summary?.recent_invoices ?? [];

  useEffect(() => {
    if (!token) return;
    let controller: AbortController | null = null;
    const refreshSummary = () => {
      if (document.visibilityState !== "visible") return;
      controller?.abort();
      controller = new AbortController();
      const requestController = controller;
      void fetchDashboardSummary(apiUrl, token, requestController.signal)
        .then((result) => {
          setSummaryResponse({ token, summary: result });
          setSummaryFailure(null);
        })
        .catch((error: unknown) => {
          if (!requestController.signal.aborted) {
            setSummaryResponse(null);
            setSummaryFailure({
              token,
              message:
                error instanceof Error
                  ? error.message
                  : "No se pudo cargar el resumen de facturación.",
            });
          }
        });
    };
    refreshSummary();
    const intervalId = window.setInterval(refreshSummary, 30_000);
    window.addEventListener("focus", refreshSummary);
    document.addEventListener("visibilitychange", refreshSummary);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refreshSummary);
      document.removeEventListener("visibilitychange", refreshSummary);
      controller?.abort();
    };
  }, [apiUrl, token]);

  return (
    <div className="space-y-6 py-6">
      {hasError && (
        <div className="border border-[#e5b8ae] bg-[#fff4f1] p-4 text-sm text-[#a84f3d]">
          No se pudo cargar el catálogo de servicios. El resumen de facturación
          se muestra de forma independiente.
        </div>
      )}
      {reportError && (
        <div role="alert" className="border border-[#e5b8ae] bg-[#fff4f1] p-4 text-sm text-[#a84f3d]">
          {reportError}
        </div>
      )}

      <section
        aria-label="Indicadores principales"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        <MetricCard
          label="Citas de hoy"
          value={String(todaysAppointments.length)}
          detail={`${pendingAppointments} pendientes de atención`}
        />
        <MetricCard
          label="Ingresos cobrados hoy"
          value={summary ? currencyFormatter.format(summary.revenue) : reportLoading ? "…" : "—"}
          detail={
            summary
              ? "Cobros registrados hoy"
              : reportError
                ? "No se pudo consultar la facturación"
                : "Solo se suman facturas pagadas"
          }
        />
        <MetricCard
          label="Saldo por cobrar"
          value={summary ? currencyFormatter.format(summary.pending_balance) : reportLoading ? "…" : "—"}
          detail={
            summary
              ? `${summary.pending_count} facturas pendientes`
              : reportError
                ? "No se pudo consultar la facturación"
                : " "
          }
        />
        <MetricCard
          label="Facturas emitidas hoy"
          value={summary ? String(summary.invoice_count) : reportLoading ? "…" : "—"}
          detail={
            summary
              ? `${summary.paid_count} pagadas · ${summary.pending_count} pendientes · ${summary.cancelled_count} anuladas`
              : reportError
                ? "No se pudo consultar la facturación"
                : " "
          }
        />
        <MetricCard
          label="Clientes activos"
          value={String(clients.length)}
          detail="Directorio de clientes"
        />
        <MetricCard
          label="Equipo y servicios"
          value={`${employees.length} / ${services.length}`}
          detail="Empleados activos · servicios publicados"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <article className="panel-surface min-w-0 border p-5 sm:p-6">
          <div className="flex items-end justify-between gap-4 border-b border-[#e3e9e4] pb-4">
            <div>
              <p className="panel-kicker text-xs font-semibold uppercase tracking-[0.14em]">
                Agenda del día
              </p>
              <h2 className="panel-title mt-2 font-serif text-2xl">
                Próximas atenciones
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("appointments")}
              className="text-sm font-semibold text-[#1d5b4f] hover:text-[#b96f45] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d5b4f]"
            >
              Ver agenda
            </button>
          </div>
          {isLoading ? (
            <p className="py-8 text-sm text-[#65716b]">Cargando agenda...</p>
          ) : upcomingAppointments.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#65716b]">
              No hay citas pendientes o confirmadas para hoy.
            </p>
          ) : (
            <div className="divide-y divide-[#e3e9e4]">
              {upcomingAppointments.map((appointment) => (
                <button
                  type="button"
                  key={appointment.appoid}
                  onClick={() => onNavigate("appointments")}
                  className="flex w-full items-center justify-between gap-4 py-4 text-left hover:bg-[#f1f6f2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1d5b4f]"
                >
                  <span>
                    <span className="block font-semibold text-[#1f2925]">
                      {appointment.client_name} {appointment.client_last_name}
                    </span>
                    <span className="mt-1 block text-sm text-[#65716b]">
                      {formatTime(appointment.start_time)} · {appointment.employee_name}{" "}
                      {appointment.employee_last_name}
                    </span>
                  </span>
                  <span className="shrink-0 bg-[#eef3ef] px-2 py-1 text-xs font-semibold text-[#1d5b4f]">
                    {appointmentStatusLabels[appointment.status] ?? appointment.status}
                  </span>
                </button>
              ))}
            </div>
          )}
        </article>

        <article className="panel-surface min-w-0 border p-5 sm:p-6">
          <div className="flex items-end justify-between gap-4 border-b border-[#e3e9e4] pb-4">
            <div>
              <p className="panel-kicker text-xs font-semibold uppercase tracking-[0.14em]">
                Caja · hoy
              </p>
              <h2 className="panel-title mt-2 font-serif text-2xl">
                Últimas facturas
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("billing")}
              className="text-sm font-semibold text-[#1d5b4f] hover:text-[#b96f45] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d5b4f]"
            >
              Ver todas
            </button>
          </div>
          {recentInvoices.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#65716b]">
              Todavía no hay facturas emitidas hoy.
            </p>
          ) : (
            <div className="divide-y divide-[#e3e9e4]">
              {recentInvoices.map((invoice) => (
                <button
                  type="button"
                  key={invoice.inv_heaid}
                  onClick={() => onNavigate("billing")}
                  className="flex w-full items-center justify-between gap-4 py-4 text-left hover:bg-[#f1f6f2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1d5b4f]"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-[#1f2925]">
                      {invoice.code}
                    </span>
                    <span className="mt-1 block truncate text-sm text-[#65716b]">
                      {invoice.client_name
                        ? `${invoice.client_name} ${invoice.client_last_name ?? ""}`
                        : "Venta sin cliente"}
                      {" · "}
                      {invoiceStatusLabels[invoice.status] ?? invoice.status}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <strong className="text-[#1d5b4f]">
                      {currencyFormatter.format(Number(invoice.total))}
                    </strong>
                    <span className="mt-1 block text-xs text-[#65716b]">
                      {paymentLabels[invoice.payment_method] ?? invoice.payment_method}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </article>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onNavigate("appointments")}
          className="border border-[#dce3dd] bg-[#153e38] p-5 text-left text-white transition hover:-translate-y-0.5 hover:bg-[#1d5b4f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d5b4f]"
        >
          <p className="text-sm text-[#b7d0c8]">Acción rápida</p>
          <p className="mt-2 font-serif text-2xl">Nueva cita</p>
          <p className="mt-2 text-sm text-[#d8ebe3]">
            Organiza la próxima atención.
          </p>
        </button>
        <button
          type="button"
          onClick={() => onNavigate(isAdmin ? "statistics" : "billing")}
          className="panel-surface border p-5 text-left transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1d5b4f]"
        >
          <p className="panel-kicker text-xs font-semibold uppercase tracking-[0.14em]">
            {isAdmin ? "Reportes" : "Facturación"}
          </p>
          <p className="panel-title mt-2 font-serif text-2xl">
            {isAdmin ? "Ver estadísticas" : "Ir a facturación"}
          </p>
          <p className="mt-2 text-sm text-[#65716b]">
            {isAdmin
              ? "Analiza ingresos y ventas por empleado."
              : "Consulta tus facturas y registra ventas."}
          </p>
        </button>
      </section>
    </div>
  );
}
