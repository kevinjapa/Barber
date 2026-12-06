import type { Invoice } from "../types";

export type DashboardPeriod = "today" | "week" | "month" | "year" | "custom";

export type DashboardSummary = {
  invoice_count: number;
  paid_count: number;
  pending_count: number;
  cancelled_count: number;
  other_count: number;
  revenue: number;
  pending_balance: number;
  cancelled_amount: number;
  issued_total: number;
  recent_invoices: Invoice[];
};

export type DashboardTransaction = {
  inv_heaid: number;
  code: string;
  operation_date: string;
  operation: "issued" | "collected";
  status: string;
  amount: number;
  payment_method: string;
  client_name: string | null;
  client_last_name: string | null;
  emp_name:String;
  emp_lastname: String;
};

export type DashboardReport = {
  period: DashboardPeriod;
  start_date: string;
  end_date: string;
  granularity: "day" | "month";
  summary: {
    invoice_count: number;
    paid_count: number;
    pending_count: number;
    cancelled_count: number;
    other_count: number;
    revenue: number;
    pending_balance: number;
    cancelled_amount: number;
    issued_total: number;
  };
  trend: {
    period: string;
    revenue: number;
    pending_balance: number;
    invoice_count: number;
  }[];
  employees: {
    empid: number;
    username: string | null;
    employee_name: string;
    employee_last_name: string;
    invoice_count: number;
    paid_count: number;
    pending_count: number;
    cancelled_count: number;
    revenue: number;
    pending_balance: number;
  }[];
  transactions: DashboardTransaction[];
};

export function getBusinessDate() {
  const dateParts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Guayaquil",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (type: string) =>
    dateParts.find((datePart) => datePart.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export async function fetchDashboardSummary(
  apiUrl: string,
  sessionToken: string,
  signal: AbortSignal,
): Promise<DashboardSummary> {
  const response = await fetch(`${apiUrl}/api/dashboard/summary`, {
    headers: { Authorization: `Bearer ${sessionToken}` },
    cache: "no-store",
    signal,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof result.detail === "string"
        ? result.detail
        : "No se pudo cargar el resumen de facturación.",
    );
  }
  return result as DashboardSummary;
}

export async function fetchDashboardReport(
  apiUrl: string,
  sessionToken: string,
  period: DashboardPeriod,
  startDate: string,
  endDate: string,
  signal: AbortSignal,
): Promise<DashboardReport> {
  const params = new URLSearchParams({ period });
  if (period === "custom") {
    params.set("start_date", startDate);
    params.set("end_date", endDate);
  }

  const response = await fetch(
    `${apiUrl}/api/dashboard/report?${params.toString()}`,
    {
      headers: { Authorization: `Bearer ${sessionToken}` },
      cache: "no-store",
      signal,
    },
  );
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof result.detail === "string"
        ? result.detail
        : "No se pudo cargar el reporte del dashboard.",
    );
  }
  return result as DashboardReport;
}
