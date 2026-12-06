export type {
  Appointment,
  Client,
  Employee,
  Invoice,
  InvoiceDetail,
  InvoiceWithDetails,
  PendingPaymentInvoice,
  Product,
  RewardPromotion,
  Service,
} from "@/shared/types/domain";

export type AuthenticatedUser = {
  username: string;
  userid?: number;
  last_name?: string;
  role?: string;
  empid?: number;
  session_token?: string;
  name: string;
};

export type PanelSection =
  | "dashboard"
  | "statistics"
  | "appointments"
  | "clients"
  | "services"
  | "products"
  | "billing"
  | "administration"
  | "administration-users"
  | "rewards";

export type EmployeeForm = {
  dni: string;
  name: string;
  last_name: string;
  email: string;
  address: string;
  phone: string;
  hire_date: string;
  visible: boolean;
  user: string;
  rol: string;
};

export type UserForm = {
  dni: string;
  username: string;
  password: string;
  confirmPassword: string;
  role: "adm" | "emp";
  // visible: boolean;
};

export const emptyEmployee: EmployeeForm = {
  dni: "",
  name: "",
  last_name: "",
  email: "",
  address: "",
  phone: "",
  hire_date: new Date().toISOString().slice(0, 10),
  visible: false,
  user: "",
  rol:""
};

export const emptyUser: UserForm = {
  dni: "",
  username: "",
  password: "",
  confirmPassword: "",
  role: "emp",
};
