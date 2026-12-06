import type { ReactNode } from 'react';
export type Service = {
  serviceid: number;
  name: string;
  duration: number;
  price: number;
  status: boolean;
  img_url?: string | null;
  description: string;
  created_by?: number | null;
  update_by?: number | null;
  update_at?: string | null;
};

export type RewardPromotion = {
  promotionid: number;
  name: string;
  description: string;
  points_required: number;
  serviceid: number | null;
  service_name?: string | null;
  active: boolean;
};

export type Client = {
  clientid: number;
  personid: number;
  dni: string;
  name: string;
  last_name: string;
  email: string;
  address: string;
  phone: string;
  ruc: string;
  points?: number;
  completed_appointments?: number;
};

export type Employee = {
  user: ReactNode;
  rol: string;
  usuario: string;
  empid: number;
  personid: number;
  dni: string;
  name: string;
  last_name: string;
  email: string;
  phone: string;
  percitas: boolean;
  contratacion: Date;
  direccion?: string;
  estado: string;
  birth: Date;
};

export type Appointment = {
  appoid: number;
  date: string;
  start_time: string;
  end_time: string;
  description: string;
  status: string;
  empid?: number | null;
  clientid: number;
  employee_name: string;
  employee_last_name: string;
  client_name: string;
  client_last_name: string;
};

export type Product = {
  productid: number;
  name: string;
  code: string;
  stock: string;
  price: number;
  description?: string;
  img_url?: string | null;
  created_by?: number | null;
  update_by?: number | null;
  update_at?: string | null;
};

export type Invoice = {
  inv_heaid: number;
  code: string;
  payment_method: string;
  total: number;
  status: string;
  date?: string;
  clientid?: number | null;
  appoid?: number | null;
  client_name?: string | null;
  client_last_name?: string | null;
  created_by?: number | null;
  update_by?: number | null;
  update_at?: string | null;
};

export type InvoiceDetail = {
  serviceid?: number | null;
  productid?: number | null;
  quantity: number;
  unit_price: number;
  total: number;
  service_name?: string | null;
  product_name?: string | null;
  created_by?: number | null;
  update_by?: number | null;
  update_at?: string | null;
};

export type InvoiceWithDetails = Invoice & {
  details: InvoiceDetail[];
};

export type PendingPaymentInvoice = {
  inv_heaid: number;
  code: string;
  total: number;
  paymentMethod: string;
};
