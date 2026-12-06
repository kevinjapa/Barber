"use client";

import { useEffect, useState } from "react";
import type { Appointment, Client, Employee, Service } from "../types";
import type { AuthenticatedUser } from "../types";
import {
  fetchDashboardReport,
  getBusinessDate,
  type DashboardPeriod,
  type DashboardReport,
} from "../services/dashboardService";

type DashboardStatisticsViewProps = {
  apiUrl: string;
  user: AuthenticatedUser;
  services: Service[];
  clients: Client[];
  employees: Employee[];
  appointments: Appointment[];
};

const periodLabels: Record<DashboardPeriod, string> = {
  today: "Hoy",
  week: "Esta semana",
  month: "Este mes",
  year: "Este año",
  custom: "Rango personalizado",
};

const currencyFormatter = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "USD",
});

function formatPeriod(value: string, granularity: DashboardReport["granularity"]) {
  const date = new Date(`${value}T12:00:00`);
  return new Intl.DateTimeFormat("es-MX", {
    ...(granularity === "month"
      ? { month: "short", year: "2-digit" }
      : { day: "numeric", month: "short" }),
  }).format(date);
}

export function DashboardStatisticsView({
  apiUrl,
  user,
  services,
  clients,
  employees,
  appointments,
}: DashboardStatisticsViewProps) {
  const [period, setPeriod] = useState<DashboardPeriod>("month");
  const [customStart, setCustomStart] = useState(() => `${getBusinessDate().slice(0, 7)}-01`);
  const [customEnd, setCustomEnd] = useState(getBusinessDate);
  const [reportResponse, setReportResponse] = useState<{
    requestKey: string;
    report: DashboardReport;
  } | null>(null);
  const [reportFailure, setReportFailure] = useState<{
    requestKey: string;
    message: string;
  } | null>(null);
  const today = getBusinessDate();
  const isAdmin = user.role === "adm";
  const requestKey = `${user.session_token ?? ""}:${period}:${customStart}:${customEnd}`;
  const report = reportResponse?.requestKey === requestKey
    ? reportResponse.report
    : null;
  const validationError = !user.session_token
    ? "Tu sesión expiró. Inicia sesión nuevamente."
    : period === "custom" &&
        (!customStart || !customEnd || customStart > customEnd)
      ? "Selecciona un rango de fechas válido."
      : "";
  const reportError = validationError ||
    (reportFailure?.requestKey === requestKey ? reportFailure.message : "");
  const isLoading = !reportError && !report;

  useEffect(() => {
    if (
      !user.session_token ||
      (period === "custom" &&
        (!customStart || !customEnd || customStart > customEnd))
    ) {
      return;
    }

    const controller = new AbortController();
    void fetchDashboardReport(
      apiUrl,
      user.session_token,
      period,
      customStart,
      customEnd,
      controller.signal,
    )
      .then((result) => {
        setReportResponse({ requestKey, report: result });
        setReportFailure(null);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setReportFailure({
            requestKey,
            message:
              error instanceof Error
                ? error.message
                : "No se pudo cargar el reporte estadístico.",
          });
        }
      });

    return () => controller.abort();
  }, [apiUrl, user.session_token, period, customStart, customEnd, requestKey]);

  const todayAppointments = appointments.filter(
    (appointment) => appointment.date.slice(0, 10) === today,
  );
  const pendingAppointments = todayAppointments.filter(
    (appointment) => appointment.status === "P",
  ).length;
  const maxTrendValue = Math.max(
    1,
    ...(report?.trend.flatMap((item) => [item.revenue, item.pending_balance]) ?? []),
  );

  return (
    <div className="space-y-6 py-6">
      <section className="panel-surface flex flex-col gap-5 border p-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="panel-kicker text-xs font-semibold uppercase tracking-[0.16em]">
            {isAdmin ? "Reportes administrativos" : "Tu actividad"}
          </p>
          <h1 className="panel-title mt-2 font-serif text-3xl">Estadísticas</h1>
          <p className="mt-2 text-sm text-[#65716b]">
            {isAdmin
              ? "Facturación global y rendimiento de todos los empleados."
              : "Consulta tus facturas y cobros por fecha."}
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex flex-col gap-1 text-sm font-medium text-[#46534c]">
            Período
            <select
              value={period}
              onChange={(event) =>
                setPeriod(event.target.value as DashboardPeriod)
              }
              className="min-h-11 min-w-48 border border-[#dce3dd] bg-white px-3 text-[#1f2925] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1d5b4f]"
            >
              {Object.entries(periodLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {period === "custom" && (
            <>
              <label className="flex flex-col gap-1 text-sm font-medium text-[#46534c]">
                Desde
                <input
                  type="date"
                  value={customStart}
                  max={customEnd || undefined}
                  onChange={(event) => setCustomStart(event.target.value)}
                  className="min-h-11 border border-[#dce3dd] bg-white px-3 text-[#1f2925] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1d5b4f]"
                />
              </label>
              <label className="flex flex-col gap-1 text-sm font-medium text-[#46534c]">
                Hasta
                <input
                  type="date"
                  value={customEnd}
                  min={customStart || undefined}
                  max={today}
                  onChange={(event) => setCustomEnd(event.target.value)}
                  className="min-h-11 border border-[#dce3dd] bg-white px-3 text-[#1f2925] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1d5b4f]"
                />
              </label>
            </>
          )}
        </div>
      </section>

      {report && <section className="panel-surface border p-5 sm:p-6">
        <div className="border-b border-[#e3e9e4] pb-4">
          <p className="panel-kicker text-xs font-semibold uppercase tracking-[0.14em]">
            Detalle
          </p>
          <h2 className="panel-title mt-2 font-serif text-2xl">
            Operaciones del período
          </h2>
        </div>
        {report.transactions.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#65716b]">
            No hay operaciones en este período.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#e3e9e4] text-xs uppercase tracking-wide text-[#65716b]">
                  <th scope="col" className="px-3 py-3 font-semibold">Fecha</th>
                  <th scope="col" className="px-3 py-3 font-semibold">Operación</th>
                  <th scope="col" className="px-3 py-3 font-semibold">Factura</th>
                  <th scope="col" className="px-3 py-3 font-semibold">Cliente</th>
                  <th scope="col" className="px-3 py-3 text-right font-semibold">Estado</th>
                  <th scope="col" className="px-3 py-3 text-right font-semibold">Total</th>
                  <th scope="col" className="px-3 py-3 font-semibold">Empleado  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e3e9e4]">
                {report.transactions.map((transaction, index) => (
                  <tr
                    key={`${transaction.inv_heaid}-${transaction.operation}-${index}`}
                    className="text-[#1f2925]"
                  >
                    <td className="px-3 py-3">{transaction.operation_date}</td>
                    <td className="px-3 py-3">
                      {transaction.operation === "collected" ? "Cobro" : "Emisión"}
                    </td>
                    <td className="px-3 py-3 font-medium">{transaction.code}</td>
                    <td className="px-3 py-3">
                      {transaction.client_name
                        ? `${transaction.client_name} ${transaction.client_last_name ?? ""}`
                        : "Venta sin cliente"}
                    </td>
                    <td className="px-3 py-3 text-right">
                      {transaction.status === "P"
                        ? "Pagada"
                        : transaction.status === "D"
                          ? "Pendiente"
                          : transaction.status === "C"
                            ? "Anulada"
                            : transaction.status}
                    </td>
                    <td className="px-3 py-3 text-right font-semibold tabular-nums">
                      {currencyFormatter.format(transaction.amount)}
                    </td>
                    
                    <td className="px-3 py-3">
                      {/* {"agregar quien genero"} */}
                      {transaction.emp_name} {transaction.emp_lastname}
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>}

      {reportError && (
        <div
          role="alert"
          className="border border-[#e5b8ae] bg-[#fff4f1] p-4 text-sm text-[#a84f3d]"
        >
          {reportError}
        </div>
      )}

      {isLoading ? (
        <section
          aria-live="polite"
          className="panel-surface border p-6 text-sm text-[#65716b]"
        >
          Cargando estadísticas...
        </section>
      ) : report ? (
        <>
          <section
            aria-label="Indicadores del período"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <article className="panel-surface border p-5">
              <p className="text-sm text-[#65716b]">Ingresos cobrados</p>
              <strong className="mt-3 block font-serif text-3xl tabular-nums text-[#153e38]">
                {currencyFormatter.format(report.summary.revenue)}
              </strong>
              <p className="mt-2 text-sm text-[#65716b]">
                Cobros registrados en el período
              </p>
            </article>
            <article className="panel-surface border p-5">
              <p className="text-sm text-[#65716b]">Saldo pendiente</p>
              <strong className="mt-3 block font-serif text-3xl tabular-nums text-[#153e38]">
                {currencyFormatter.format(report.summary.pending_balance)}
              </strong>
              <p className="mt-2 text-sm text-[#65716b]">
                {report.summary.pending_count} facturas por cobrar
              </p>
            </article>
            <article className="panel-surface border p-5">
              <p className="text-sm text-[#65716b]">Facturas del período</p>
              <strong className="mt-3 block font-serif text-3xl tabular-nums text-[#153e38]">
                {report.summary.invoice_count}
              </strong>
              <p className="mt-2 text-sm text-[#65716b]">
                {report.summary.paid_count} pagadas · {report.summary.pending_count} pendientes
              </p>
            </article>
            <article className="panel-surface border p-5">
              <p className="text-sm text-[#65716b]">Facturas anuladas</p>
              <strong className="mt-3 block font-serif text-3xl tabular-nums text-[#153e38]">
                {report.summary.cancelled_count}
              </strong>
              <p className="mt-2 text-sm text-[#65716b]">
                {currencyFormatter.format(report.summary.cancelled_amount)} excluidos de ingresos
              </p>
            </article>
          </section>

          <section className={`grid gap-6 ${isAdmin ? "xl:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)]" : ""}`}>
            <article className="panel-surface min-w-0 border p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#e3e9e4] pb-4">
                <div>
                  <p className="panel-kicker text-xs font-semibold uppercase tracking-[0.14em]">
                    Evolución
                  </p>
                  <h2 className="panel-title mt-2 font-serif text-2xl">
                    Ingresos y saldos pendientes
                  </h2>
                  <p className="mt-1 text-sm text-[#65716b]">
                    {periodLabels[report.period]} · {report.start_date} al {report.end_date}
                  </p>
                </div>
                <div className="flex flex-wrap gap-4 text-xs text-[#65716b]">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 bg-[#1d5b4f]" aria-hidden="true" />
                    Cobrados
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 bg-[#c58b55]" aria-hidden="true" />
                    Pendientes
                  </span>
                </div>
              </div>
              {report.trend.length > 0 ? (
                <div
                  role="img"
                  aria-label="Gráfico de ingresos cobrados y saldos pendientes por período"
                  className="mt-6 grid min-h-56 grid-cols-7 items-end gap-2 sm:grid-cols-10 lg:grid-cols-12"
                >
                  {report.trend.map((item) => (
                    <div
                      key={item.period}
                      title={`${formatPeriod(item.period, report.granularity)}: ${currencyFormatter.format(item.revenue)} cobrados; ${currencyFormatter.format(item.pending_balance)} pendientes`}
                      className="flex h-full min-w-0 flex-col items-center justify-end gap-2"
                    >
                      <div className="flex h-44 w-full items-end justify-center gap-1 border-b border-[#e3e9e4]">
                        <span
                          className="w-2/5 max-w-5 bg-[#1d5b4f]"
                          style={{
                            height: `${item.revenue > 0 ? Math.max(4, (item.revenue / maxTrendValue) * 100) : 0}%`,
                          }}
                        />
                        <span
                          className="w-2/5 max-w-5 bg-[#c58b55]"
                          style={{
                            height: `${item.pending_balance > 0 ? Math.max(4, (item.pending_balance / maxTrendValue) * 100) : 0}%`,
                          }}
                        />
                      </div>
                      <span className="truncate text-[10px] text-[#65716b] sm:text-xs">
                        {formatPeriod(item.period, report.granularity)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-12 text-center text-sm text-[#65716b]">
                  No hay movimientos en este período.
                </p>
              )}
            </article>

            {isAdmin && <article className="panel-surface border p-5 sm:p-6">
              <div className="border-b border-[#e3e9e4] pb-4">
                <p className="panel-kicker text-xs font-semibold uppercase tracking-[0.14em]">
                  Actividad del negocio
                </p>
                <h2 className="panel-title mt-2 font-serif text-2xl">
                  Operación de hoy
                </h2>
              </div>
              <dl className="divide-y divide-[#e3e9e4]">
                <div className="flex items-center justify-between gap-4 py-4">
                  <dt className="text-sm text-[#65716b]">Citas de hoy</dt>
                  <dd className="font-semibold tabular-nums text-[#153e38]">{todayAppointments.length}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-4">
                  <dt className="text-sm text-[#65716b]">Pendientes de atención</dt>
                  <dd className="font-semibold tabular-nums text-[#153e38]">{pendingAppointments}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-4">
                  <dt className="text-sm text-[#65716b]">Clientes activos</dt>
                  <dd className="font-semibold tabular-nums text-[#153e38]">{clients.length}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-4">
                  <dt className="text-sm text-[#65716b]">Empleados activos</dt>
                  <dd className="font-semibold tabular-nums text-[#153e38]">{employees.length}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-4">
                  <dt className="text-sm text-[#65716b]">Servicios publicados</dt>
                  <dd className="font-semibold tabular-nums text-[#153e38]">{services.length}</dd>
                </div>
              </dl>
            </article>}
          </section>

          {isAdmin && <section className="panel-surface border p-5 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e3e9e4] pb-4">
              <div>
                <p className="panel-kicker text-xs font-semibold uppercase tracking-[0.14em]">
                  Comparativo
                </p>
                <h2 className="panel-title mt-2 font-serif text-2xl">
                  Actividad por empleado
                </h2>
              </div>
              <span className="text-sm text-[#65716b]">
                {report.employees.length} empleados en el reporte
              </span>
            </div>
            {report.employees.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#65716b]">
                No hay ventas de empleados para este período.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[700px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#e3e9e4] text-xs uppercase tracking-wide text-[#65716b]">
                      <th scope="col" className="px-3 py-3 font-semibold">Empleado</th>
                      <th scope="col" className="px-3 py-3 text-right font-semibold">Facturas</th>
                      <th scope="col" className="px-3 py-3 text-right font-semibold">Pagadas</th>
                      <th scope="col" className="px-3 py-3 text-right font-semibold">Pendientes</th>
                      <th scope="col" className="px-3 py-3 text-right font-semibold">Anuladas</th>
                      <th scope="col" className="px-3 py-3 text-right font-semibold">Ingresos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e3e9e4]">
                    {report.employees.map((employee) => (
                      <tr key={employee.empid} className="text-[#1f2925]">
                        <th scope="row" className="px-3 py-3 font-medium">
                          {employee.employee_name} {employee.employee_last_name}
                          {employee.username && (
                            <span className="mt-0.5 block text-xs font-normal text-[#65716b]">
                              @{employee.username}
                            </span>
                          )}
                        </th>
                        <td className="px-3 py-3 text-right tabular-nums">{employee.invoice_count}</td>
                        <td className="px-3 py-3 text-right tabular-nums">{employee.paid_count}</td>
                        <td className="px-3 py-3 text-right tabular-nums">{employee.pending_count}</td>
                        <td className="px-3 py-3 text-right tabular-nums">{employee.cancelled_count}</td>
                        <td className="px-3 py-3 text-right font-semibold tabular-nums text-[#1d5b4f]">
                          {currencyFormatter.format(employee.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>}
        </>
      ) : null}
    </div>
  );
}
