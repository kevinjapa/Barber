"use client";

import { startTransition, useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Image from "next/image";
import { AdministrationPanel } from "./components/AdministrationPanel";
import { AppointmentsPanel } from "./components/AppointmentsPanel";
import { BillingPanel } from "./components/BillingPanel";
import { ClientsPanel } from "./components/ClientsPanel";
import { DashboardStatisticsView } from "./components/DashboardStatisticsView";
import { DashboardView } from "./components/DashboardView";
import { LoginScreen } from "./components/LoginScreen";
import { PanelNavigation } from "./components/PanelNavigation";
import { ProductsPanel } from "./components/ProductsPanel";
import { RewardPromotionsPanel } from "./components/RewardPromotionsPanel";
import { ServicesPanel } from "./components/ServicesPanel";
import { getBusinessDate } from "./services/dashboardService";
import {
  emptyEmployee,
  emptyUser,
  type Appointment,
  type AuthenticatedUser,
  type Client,
  type Employee,
  type EmployeeForm,
  type Invoice,
  type PanelSection,
  type Product,
  type RewardPromotion,
  type Service,
  type UserForm,
} from "./types";

// Las llamadas pasan por los rewrites de Next para funcionar igual en localhost y en la IP LAN.
const apiUrl = "";
const sessionKey = "barberhub.session";
const activeSectionKey = "barberhub.active-section";

type AdministrationTab = "employee" | "user" | "listEmployees";

type ProfileForm = {
  name: string;
  last_name: string;
  dni: string;
  address: string;
  phone: string;
  email: string;
  img_url: string | null;
};

type ProfileContactField = "address" | "phone" | "email";

function getProfileImageUrl(imagePath?: string | null) {
  if (!imagePath) return null;
  if (/^https?:\/\//i.test(imagePath)) return imagePath;
  return `${apiUrl.replace(/\/$/, "")}/${imagePath.replace(/^\/+/, "")}`;
}


function getSectionLabel(section: PanelSection) {
  const labels: Partial<Record<PanelSection, string>> = {
    appointments: "Citas",
    clients: "Clientes",
    statistics: "Estadísticas",
    services: "Servicios",
    products: "Productos",
    billing: "Facturación",
    rewards: "Canjes y Promociones",
  };
  return labels[section] ?? "Facturación";
}
export default function AdminDashboardPage() {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [services, setServices] = useState<Service[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [rewardPromotions, setRewardPromotions] = useState<RewardPromotion[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [activeSection, setActiveSection] = useState<PanelSection>("dashboard");
  const [administrationTab, setAdministrationTab] =
    useState<AdministrationTab>("listEmployees");
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [employeeForm, setEmployeeForm] = useState<EmployeeForm>(emptyEmployee);
  const [userForm, setUserForm] = useState<UserForm>(emptyUser);
  const [employeeError, setEmployeeError] = useState("");
  const [employeeMessage, setEmployeeMessage] = useState("");
  const [userError, setUserError] = useState("");
  const [userMessage, setUserMessage] = useState("");
  const [isCreatingEmployee, setIsCreatingEmployee] = useState(false);
  const [isCreatingUser, setIsCreatingUser] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileForm, setProfileForm] = useState<ProfileForm | null>(null);
  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [profileImagePreviewUrl, setProfileImagePreviewUrl] = useState<string | null>(null);
  const [profileError, setProfileError] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const profileImageInputRef = useRef<HTMLInputElement>(null);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  useEffect(() => {
    if (!profileImagePreviewUrl) return;
    return () => URL.revokeObjectURL(profileImagePreviewUrl);
  }, [profileImagePreviewUrl]);

  useEffect(() => {
    const savedSession = window.localStorage.getItem(sessionKey);
    const savedSection = window.localStorage.getItem(activeSectionKey);

    startTransition(() => {
      if (savedSession) {
        try {
          const parsedSession = JSON.parse(savedSession) as AuthenticatedUser;
          const savedUserId = parsedSession.userid;
          if (
            typeof savedUserId === "number" &&
            Number.isInteger(savedUserId) &&
            savedUserId > 0 &&
            typeof parsedSession.session_token === "string" &&
            parsedSession.session_token.length > 0
          ) {
            setUser(parsedSession);
          } else {
            window.localStorage.removeItem(sessionKey);
            setLoginError("Tu sesión expiró. Inicia sesión nuevamente.");
          }
        } catch {
          window.localStorage.removeItem(sessionKey);
          setLoginError("Tu sesión expiró. Inicia sesión nuevamente.");
        }
      }

      if (
        savedSection === "dashboard" ||
        savedSection === "appointments" ||
        savedSection === "clients" ||
        savedSection === "services" ||
        savedSection === "products" ||
        savedSection === "billing" ||
        savedSection === "statistics" ||
        savedSection === "administration" ||
        savedSection === "administration-users" ||
        savedSection === "rewards"
      ) {
        setActiveSection(savedSection);
      }
      setIsHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!isHydrated) return;

    window.localStorage.setItem(
      activeSectionKey,
      activeSection,
    );
  }, [activeSection, isHydrated]);

  useEffect(() => {
    if (!user) return;
    const authenticatedUser = user;
    const authenticatedUserId = authenticatedUser.userid;
    async function loadServices() {
      try {
        setIsLoading(true);
        setHasError(false);
        const response = await fetch(`${apiUrl}/api/services`);
        if (!response.ok)
          throw new Error("No se pudieron cargar los servicios");
        setServices(await response.json());
      } catch {
        setHasError(true);
      } finally {
        setIsLoading(false);
      }
    }
    void loadServices();
    async function loadClients() {
      try {
        const response = await fetch(`${apiUrl}/api/clients`);
        if (!response.ok) throw new Error("No se pudieron cargar los clientes");
        setClients(await response.json());
      } catch {
        setClients([]);
      }
    }
    void loadClients();
    async function loadAppointments() {
      try {
        const response = await fetch(`${apiUrl}/api/appointments`, {
          headers: {
            Authorization: `Bearer ${authenticatedUser.session_token}`,
          },
        });
        if (!response.ok) throw new Error("No se pudieron cargar las citas");
        setAppointments(await response.json());
      } catch {
        setAppointments([]);
      }
    }
    void loadAppointments();
    async function loadEmployees() {
      try {
        const response = await fetch(`${apiUrl}/api/employees`);
        if (!response.ok)
          throw new Error("No se pudieron cargar los empleados");
        setEmployees(await response.json());
      } catch {
        setEmployees([]);
      }
    }
    void loadEmployees();
    async function loadProducts() {
      try {
        const response = await fetch(`${apiUrl}/api/products`);
        if (!response.ok)
          throw new Error("No se pudieron cargar los productos");
        setProducts(await response.json());
      } catch {
        setProducts([]);
      }
    }
    void loadProducts();
    async function loadRewardPromotions() {
      if (authenticatedUser.role !== "adm" || !authenticatedUser.session_token) {
        setRewardPromotions([]);
        return;
      }
      try {
        const response = await fetch(`${apiUrl}/api/reward-promotions?include_inactive=true`, {
          headers: { Authorization: `Bearer ${authenticatedUser.session_token}` },
        });
        if (!response.ok) throw new Error("No se pudieron cargar los canjes");
        setRewardPromotions(await response.json());
      } catch {
        setRewardPromotions([]);
      }
    }
    void loadRewardPromotions();
    async function loadInvoices() {
      const userId = authenticatedUserId;
      if (typeof userId !== "number" || !Number.isInteger(userId) || userId <= 0) {
        setInvoices([]);
        return;
      }
      try {
        const response = await fetch(
          `${apiUrl}/api/invoices?issued_on=${getBusinessDate()}`,
          {
            headers: {
              Authorization: `Bearer ${authenticatedUser.session_token}`,
            },
            cache: "no-store",
          },
        );
        if (!response.ok) throw new Error("No se pudieron cargar las facturas");
        setInvoices(await response.json());
      } catch {
        setInvoices([]);
      }
    }
    void loadInvoices();
  }, [user]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginError("");
    setIsLoggingIn(true);
    try {
      const response = await fetch(`${apiUrl}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.detail ?? "No se pudo iniciar sesión");
      const userid = Number(result.userid);
      if (!Number.isInteger(userid) || userid <= 0) {
        throw new Error("La API no devolvió un usuario válido");
      }
      const authenticatedUser: AuthenticatedUser = {
        username: result.username,
        last_name: result.last_name,
        role: result.role,
        userid,
        empid: result.empid,
        session_token: result.session_token,
        name : result.name,
      };
      window.localStorage.setItem(
        sessionKey,
        JSON.stringify(authenticatedUser),
      );
      setUser(authenticatedUser);
      setPassword("");
    } catch (error) {
      setLoginError(
        error instanceof Error
          ? error.message
          : "No se pudo conectar con la API",
      );
    } finally {
      setIsLoggingIn(false);
    }
  }

  function handleLogout() {
    if (user?.session_token) {
      void fetch(`${apiUrl}/api/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${user.session_token}` },
      });
    }
    window.localStorage.removeItem(sessionKey);
    window.localStorage.removeItem(activeSectionKey);
    setUser(null);
    setServices([]);
    setClients([]);
    setAppointments([]);
    setEmployees([]);
    setProducts([]);
    setRewardPromotions([]);
    setInvoices([]);
    setActiveSection("dashboard");
    setProfileModalOpen(false);
    setProfileForm(null);
    setProfileImage(null);
    setProfileImagePreviewUrl(null);
    setPasswordModalOpen(false);
  }

  function closeProfileModal() {
    setProfileModalOpen(false);
    setProfileImage(null);
    setProfileImagePreviewUrl(null);
  }

  function openPasswordModal() {
    setAccountMenuOpen(false);
    closeProfileModal();
    setPasswordError("");
    setPasswordMessage("");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordModalOpen(true);
  }

  async function openProfileModal() {
    setAccountMenuOpen(false);
    setPasswordModalOpen(false);
    setProfileModalOpen(true);
    setProfileForm(null);
    setProfileImage(null);
    setProfileImagePreviewUrl(null);
    setProfileError("");
    setProfileMessage("");
    setIsLoadingProfile(true);

    try {
      if (!user?.session_token) {
        throw new Error("La sesión expiró. Inicia sesión nuevamente.");
      }

      const response = await fetch(`${apiUrl}/api/me/profile`, {
        headers: { Authorization: `Bearer ${user.session_token}` },
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail ?? "No se pudo cargar tu perfil.");
      }
      setProfileForm({
        name: result.name ?? "",
        last_name: result.last_name ?? "",
        dni: result.dni ?? "",
        address: result.address ?? "",
        phone: result.phone ?? "",
        email: result.email ?? "",
        img_url: result.img_url ?? null,
      });
    } catch (error) {
      setProfileError(
        error instanceof Error ? error.message : "No se pudo cargar tu perfil.",
      );
    } finally {
      setIsLoadingProfile(false);
    }
  }

  function updateProfileField(field: ProfileContactField, value: string) {
    setProfileForm((current) =>
      current ? { ...current, [field]: value } : current,
    );
  }

  async function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileError("");
    setProfileMessage("");

    if (!user?.session_token || !profileForm) {
      setProfileError("La sesión expiró. Inicia sesión nuevamente.");
      return;
    }

    setIsSavingProfile(true);
    try {
      const payload = new FormData();
      payload.append("address", profileForm.address);
      payload.append("phone", profileForm.phone);
      payload.append("email", profileForm.email);
      if (profileImage) payload.append("image", profileImage);

      const response = await fetch(`${apiUrl}/api/me/profile`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${user.session_token}` },
        body: payload,
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail ?? "No se pudo actualizar tu perfil.");
      }
      setProfileForm({
        name: result.name ?? "",
        last_name: result.last_name ?? "",
        dni: result.dni ?? "",
        address: result.address ?? "",
        phone: result.phone ?? "",
        email: result.email ?? "",
        img_url: result.img_url ?? null,
      });
      setProfileImage(null);
      setProfileImagePreviewUrl(null);
      if (profileImageInputRef.current) {
        profileImageInputRef.current.value = "";
      }
      alert("Perfil Actualizado Correctamente")
      setProfileMessage("Perfil actualizado correctamente.");
    } catch (error) {
      setProfileError(
        error instanceof Error
          ? error.message
          : "No se pudo actualizar tu perfil.",
      );
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError("");
    setPasswordMessage("");

    if (newPassword !== confirmPassword) {
      setPasswordError("Las contraseñas nuevas no coinciden.");
      return;
    }
    if (!user?.session_token) {
      setPasswordError("La sesión expiró. Inicia sesión nuevamente.");
      return;
    }

    setIsChangingPassword(true);
    try {
      const response = await fetch(`${apiUrl}/api/admin/change-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.session_token}`,
        },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail ?? "No se pudo cambiar la contraseña.");
      }
      alert("Contraseña actualizada correctamente.")
      setPasswordMessage(result.message ?? "Contraseña actualizada correctamente.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      setPasswordError(
        error instanceof Error
          ? error.message
          : "No se pudo cambiar la contraseña.",
      );
    } finally {
      setIsChangingPassword(false);
    }
  }

  function updateEmployeeField(field: keyof EmployeeForm, value: string) {
    setEmployeeForm((current) => ({ ...current, [field]: value }));
  }

  function updateUserField(field: keyof UserForm, value: string) {
    setUserForm((current) => ({ ...current, [field]: value }));
  }

  async function handleCreateEmployee(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEmployeeError("");
    setEmployeeMessage("");
    setIsCreatingEmployee(true);
    try {
      const response = await fetch(`${apiUrl}/api/employee`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(employeeForm),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.detail ?? "No se pudo registrar el empleado");
      setEmployeeMessage(
        "Empleado registrado correctamente. Ahora puedes crear su usuario.",
      );
      alert("Empleado registrado correctamente.");
      setUserForm((current) => ({ ...current, dni: employeeForm.dni }));
      setEmployeeForm(emptyEmployee);
    } catch (error) {
      setEmployeeError(
        error instanceof Error
          ? error.message
          : "No se pudo registrar el empleado",
      );
    } finally {
      setIsCreatingEmployee(false);
    }
  }

  async function handleCreateUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setUserError("");
    setUserMessage("");
    setIsCreatingUser(true);
    try {
      const response = await fetch(`${apiUrl}/api/appuser`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userForm),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.detail ?? "No se pudo crear el usuario");
      setUserMessage("Usuario creado correctamente.");
      alert("Usuario creado correctamente.")
      setUserForm(emptyUser);
    } catch (error) {
      setUserError(
        error instanceof Error ? error.message : "No se pudo crear el usuario",
      );
    } finally {
      setIsCreatingUser(false);
    }
  }

  async function refreshServices() {
    try {
      const response = await fetch(`${apiUrl}/api/services`);
      if (!response.ok) throw new Error("No se pudieron cargar los servicios");
      setServices(await response.json());
      setHasError(false);
    } catch {
      setHasError(true);
    }
  }

  async function refreshClients() {
    try {
      const response = await fetch(`${apiUrl}/api/clients`);
      if (!response.ok) throw new Error("No se pudieron cargar los clientes");
      setClients(await response.json());
    } catch {
      setClients([]);
    }
  }

  const refreshAppointments = useCallback(async () => {
    if (!user?.session_token) {
      setAppointments([]);
      return;
    }
    try {
      const response = await fetch(`${apiUrl}/api/appointments`, {
        headers: { Authorization: `Bearer ${user.session_token}` },
      });
      if (!response.ok) throw new Error("No se pudieron cargar las citas");
      setAppointments(await response.json());
    } catch {
      setAppointments([]);
    }
  }, [user]);

  useEffect(() => {
    if (
      !user ||
      (activeSection !== "appointments" &&
        activeSection !== "dashboard" &&
        activeSection !== "statistics")
    ) {
      return;
    }

    const refreshVisibleAppointments = () => {
      if (document.visibilityState === "visible") {
        void refreshAppointments();
      }
    };

    const initialRefresh = window.requestAnimationFrame(() => {
      void refreshAppointments();
    });
    const intervalId = window.setInterval(
      refreshVisibleAppointments,
      activeSection === "appointments" ? 10000 : 30000,
    );
    document.addEventListener("visibilitychange", refreshVisibleAppointments);

    return () => {
      window.cancelAnimationFrame(initialRefresh);
      window.clearInterval(intervalId);
      document.removeEventListener(
        "visibilitychange",
        refreshVisibleAppointments,
      );
    };
  }, [user, activeSection, refreshAppointments]);

  async function refreshInvoices() {
    const userId = user?.userid;
    if (typeof userId !== "number" || !Number.isInteger(userId) || userId <= 0) {
      setInvoices([]);
      return;
    }
    if (!user?.session_token) {
      setInvoices([]);
      return;
    }
    try {
      const response = await fetch(
        `${apiUrl}/api/invoices?issued_on=${getBusinessDate()}`,
        {
          headers: { Authorization: `Bearer ${user.session_token}` },
          cache: "no-store",
        },
      );
      if (!response.ok) throw new Error("No se pudieron cargar las facturas");
      setInvoices(await response.json());
    } catch {
      setInvoices([]);
    }
  }

  async function refreshProducts() {
    try {
      const response = await fetch(`${apiUrl}/api/products`);
      if (!response.ok) throw new Error("No se pudieron cargar los productos");
      setProducts(await response.json());
    } catch {
      setProducts([]);
    }
  }

  async function refreshRewardPromotions() {
    if (!user?.session_token) {
      setRewardPromotions([]);
      return;
    }
    try {
      const response = await fetch(`${apiUrl}/api/reward-promotions?include_inactive=true`, {
        headers: { Authorization: `Bearer ${user.session_token}` },
      });
      if (!response.ok) throw new Error("No se pudieron cargar los canjes");
      setRewardPromotions(await response.json());
    } catch {
      setRewardPromotions([]);
    }
  }

  if (!isHydrated) return null;

  if (!user) {
    return (
      <LoginScreen
        username={username}
        password={password}
        error={loginError}
        isSubmitting={isLoggingIn}
        onUsernameChange={setUsername}
        onPasswordChange={setPassword}
        onSubmit={handleLogin}
      />
    );
  }

  const isAdministration =
    activeSection === "administration" ||
    activeSection === "administration-users";
  const sectionLabel = getSectionLabel(activeSection);
  const profilePhotoUrl =
    profileImagePreviewUrl ?? getProfileImageUrl(profileForm?.img_url);

  return (
    <main className="app-shell min-h-screen px-4 py-4 text-[#1f2925] sm:px-8 lg:px-10">
      <div className="mx-auto flex max-w-[1500px] flex-col gap-4 lg:flex-row lg:gap-6">
        <PanelNavigation
          user={user}
          activeSection={activeSection}
          onSectionChange={(section) => {
            setActiveSection(section);
            if (section === "administration") setAdministrationTab("listEmployees");
          }}
        />
        <div className="min-w-0 flex-1">
          <header className="flex flex-col justify-between gap-6 border-b border-[#dce3dd] pb-8 sm:flex-row sm:items-end">
            <div>
              <p className="panel-kicker mb-3 text-sm font-semibold uppercase">
                AlvaAcademy / Panel
              </p>
              <h1 className="panel-title font-serif text-4xl leading-[1.05] sm:text-5xl lg:text-6xl">
                {/* Buenos días, {user.last_name || user.username}. */}
                Buenos días, {user.name} {user.last_name}.
              </h1>
              <p className="mt-4 max-w-xl text-[#65716b]">
                Tu administracion, clara y lista para cada cliente.
              </p>
            </div>
            <div className="admin-account relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={accountMenuOpen}
                onClick={() => setAccountMenuOpen((open) => !open)}
                className="admin-account-trigger flex items-center gap-3 text-left"
              >
                <span className="admin-account-avatar" aria-hidden="true">
                  {profilePhotoUrl ? (
                    <Image
                      src={profilePhotoUrl}
                      alt=""
                      width={36}
                      height={36}
                      unoptimized
                      className="h-full w-full rounded-full object-cover"
                    />
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="8" r="3.5" />
                      <path d="M4.5 20c.7-3.7 3.4-5.7 7.5-5.7s6.8 2 7.5 5.7" />
                    </svg>
                  )}
                </span>
                <span>
                  <strong className="block text-sm">{user.username}</strong>
                  <small className="block text-xs">
                    {user.role === "adm" ? "Administrador" : "Empleado"}
                  </small>
                </span>
                <span aria-hidden="true" className="admin-account-chevron">⌄</span>
              </button>
              {accountMenuOpen && (
                <div className="admin-account-menu" role="menu">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void openProfileModal()}
                  >
                    Editar Perfil
                  </button>
                  <button type="button" role="menuitem" onClick={openPasswordModal}>
                    Cambiar contraseña
                  </button>
                  <button type="button" role="menuitem" onClick={handleLogout}>
                    Cerrar sesión
                  </button>
                </div>
              )}
            </div>
          </header>
          {profileModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#13284a]/50 px-4 py-6">
              <section
                className="panel-surface w-full max-w-2xl border p-6 shadow-2xl"
                role="dialog"
                aria-modal="true"
                aria-labelledby="edit-profile-title"
              >
                <h2 id="edit-profile-title" className="font-serif text-3xl">
                  Editar perfil
                </h2>
                <p className="mt-2 text-sm text-[#65716b]">
                  Nombre, apellido y cédula no se pueden modificar desde este formulario.
                </p>
                {isLoadingProfile ? (
                  <p className="mt-6 text-sm text-[#65716b]">Cargando perfil...</p>
                ) : (
                  <>
                    {profileError && (
                      <p className="mt-5 text-sm text-[#9b3d32]" role="alert">
                        {profileError}
                      </p>
                    )}
                    {profileMessage && (
                      <p className="mt-5 text-sm text-[#47704b]" role="status">
                        {profileMessage}
                      </p>
                    )}
                    {profileForm && (
                      <form
                        onSubmit={handleSaveProfile}
                        className="mt-6 grid gap-4 sm:grid-cols-2"
                      >
                        <label className="text-sm font-semibold">
                          Nombre
                          <input
                            value={profileForm.name}
                            readOnly
                            className="field-control mt-2 w-full bg-[#f4efe8] px-3 py-3"
                          />
                        </label>
                        <label className="text-sm font-semibold">
                          Apellido
                          <input
                            value={profileForm.last_name}
                            readOnly
                            className="field-control mt-2 w-full bg-[#f4efe8] px-3 py-3"
                          />
                        </label>
                        <label className="text-sm font-semibold">
                          Cédula
                          <input
                            value={profileForm.dni}
                            readOnly
                            className="field-control mt-2 w-full bg-[#f4efe8] px-3 py-3"
                          />
                        </label>
                        <label className="text-sm font-semibold">
                          Dirección
                          <input
                            value={profileForm.address}
                            onChange={(event) =>
                              updateProfileField("address", event.target.value)
                            }
                            className="field-control mt-2 w-full px-3 py-3"
                          />
                        </label>
                        <label className="text-sm font-semibold">
                          Teléfono
                          <input
                            type="tel"
                            value={profileForm.phone}
                            onChange={(event) =>
                              updateProfileField("phone", event.target.value)
                            }
                            className="field-control mt-2 w-full px-3 py-3"
                          />
                        </label>
                        <label className="text-sm font-semibold">
                          Correo
                          <input
                            required
                            type="email"
                            value={profileForm.email}
                            onChange={(event) =>
                              updateProfileField("email", event.target.value)
                            }
                            className="field-control mt-2 w-full px-3 py-3"
                          />
                        </label>

                        <div className="flex items-center gap-4 sm:col-span-2">
                          <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#f4efe8] text-xs text-[#65716b]">
                            {profilePhotoUrl ? (
                              <Image
                                src={profilePhotoUrl}
                                alt={`Foto de ${profileForm.name} ${profileForm.last_name}`}
                                width={96}
                                height={96}
                                unoptimized
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              "Sin foto"
                            )}
                          </div>
                          <label className="block min-w-0 text-sm font-semibold">
                            Foto de perfil
                            <input
                              ref={profileImageInputRef}
                              accept="image/jpeg,image/png,image/webp"
                              type="file"
                              onChange={(event) => {
                                const file = event.target.files?.[0] ?? null;
                                setProfileImage(file);
                                setProfileImagePreviewUrl(
                                  file ? URL.createObjectURL(file) : null,
                                );
                              }}
                              className="mt-3 block w-full text-sm text-[#75675d] file:mr-4 file:border-0 file:bg-[#f4efe8] file:px-3 file:py-2 file:font-semibold file:text-[#2c2520]"
                            />
                            <span className="mt-1 block text-xs font-normal text-[#65716b]">
                              JPG, PNG o WebP; máximo 5 MB.
                            </span>
                          </label>
                        </div>
                        <div className="flex justify-end gap-3 pt-2 sm:col-span-2">
                          <button
                            type="button"
                            onClick={closeProfileModal}
                            className="action-secondary px-4 py-2 text-sm font-semibold"
                          >
                            Cancelar
                          </button>
                          <button
                            type="submit"
                            disabled={isSavingProfile}
                            className="action-primary px-4 py-2 text-sm font-semibold disabled:opacity-60"
                          >
                            {isSavingProfile ? "Guardando..." : "Guardar cambios"}
                          </button>
                        </div>
                      </form>
                    )}
                    {!profileForm && (
                      <div className="mt-6 flex justify-end">
                        <button
                          type="button"
                          onClick={closeProfileModal}
                          className="action-secondary px-4 py-2 text-sm font-semibold"
                        >
                          Cerrar
                        </button>
                      </div>
                    )}
                  </>
                )}
              </section>
            </div>
          )}
          {passwordModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#13284a]/50 px-4">
              <section
                className="panel-surface w-full max-w-md border p-6 shadow-2xl"
                role="dialog"
                aria-modal="true"
                aria-labelledby="change-password-title"
              >
                <h2 id="change-password-title" className="font-serif text-3xl">
                  Cambiar contraseña
                </h2>
                <form onSubmit={handleChangePassword} className="mt-6 space-y-4">
                  <label className="block text-sm font-semibold">
                    Contraseña actual
                    <input
                      required
                      type="password"
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={(event) => setCurrentPassword(event.target.value)}
                      className="field-control mt-2 w-full px-3 py-3"
                    />
                  </label>
                  <label className="block text-sm font-semibold">
                    Nueva contraseña
                    <input
                      required
                      minLength={8}
                      type="password"
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      className="field-control mt-2 w-full px-3 py-3"
                    />
                  </label>
                  <label className="block text-sm font-semibold">
                    Confirmar nueva contraseña
                    <input
                      required
                      minLength={8}
                      type="password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      className="field-control mt-2 w-full px-3 py-3"
                    />
                  </label>
                  {passwordError && (
                    <p className="text-sm text-[#9b3d32]" role="alert">
                      {passwordError}
                    </p>
                  )}
                  {passwordMessage && (
                    <p className="text-sm text-[#47704b]" role="status">
                      {passwordMessage}
                    </p>
                  )}
                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setPasswordModalOpen(false)}
                      className="action-secondary px-4 py-2 text-sm font-semibold"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={isChangingPassword}
                      className="action-primary px-4 py-2 text-sm font-semibold"
                    >
                      {isChangingPassword ? "Guardando..." : "Cambiar contraseña"}
                    </button>
                  </div>
                </form>
              </section>
            </div>
          )}
          {user.role === "adm" && isAdministration && (
            <AdministrationPanel
              activeTab={
                activeSection === "administration-users"
                  ? "user"
                  : administrationTab
              }
              employees={employees}
              employeeForm={employeeForm}
              userForm={userForm}
              employeeError={employeeError}
              employeeMessage={employeeMessage}
              userError={userError}
              userMessage={userMessage}
              isCreatingEmployee={isCreatingEmployee}
              isCreatingUser={isCreatingUser}
              onTabChange={(tab) => {
                setAdministrationTab(tab);
                setActiveSection(
                  tab === "user" ? "administration-users" : "administration",
                );
              }}
              onEmployeeFieldChange={updateEmployeeField}
              onUserFieldChange={updateUserField}
              onCreateEmployee={handleCreateEmployee}
              onCreateUser={handleCreateUser}
            />
          )}
          {activeSection === "dashboard" && (
            <DashboardView
              apiUrl={apiUrl}
              user={user}
              services={services}
              clients={clients}
              employees={employees}
              appointments={appointments}
              isLoading={isLoading}
              hasError={hasError}
              onNavigate={setActiveSection}
            />
          )}
          {activeSection === "statistics" && (
            <DashboardStatisticsView
              apiUrl={apiUrl}
              user={user}
              services={services}
              clients={clients}
              employees={employees}
              appointments={appointments}
            />
          )}
          {activeSection === "services" && (
            <ServicesPanel
              apiUrl={apiUrl}
              user={user}
              services={services}
              onChanged={() => void refreshServices()}
            />
          )}
          {activeSection === "products" && (
            <ProductsPanel
              apiUrl={apiUrl}
              user={user}
              products={products}
              onChanged={() => void refreshProducts()}
            />
          )}
          {activeSection === "clients" && (
            <ClientsPanel
              apiUrl={apiUrl}
              clients={clients}
              promotions={rewardPromotions.filter((promotion) => promotion.active)}
              adminSessionToken={user.role === "adm" ? user.session_token : undefined}
              onChanged={() => void refreshClients()}
            />
          )}
          {activeSection === "appointments" && (
            <AppointmentsPanel
              apiUrl={apiUrl}
              currentEmployeeId={user.empid}
              currentUserId={user.userid}
              appointments={appointments}
              clients={clients}
              employees={employees}
              onChanged={() => void refreshAppointments()}
            />
          )}
          {activeSection === "billing" && (
            <BillingPanel
              apiUrl={apiUrl}
              user={user}
              clients={clients}
              appointments={appointments}
              services={services}
              products={products}
              invoices={invoices}
              onChanged={() => void refreshInvoices()}
            />
          )}
          {user.role === "adm" && activeSection === "rewards" && (
            <RewardPromotionsPanel
              apiUrl={apiUrl}
              user={user}
              sessionToken={user.session_token ?? ""}
              services={services}
              onChanged={() => void refreshRewardPromotions()}
            />
          )}
          {activeSection !== "dashboard" &&
            activeSection !== "services" &&
            activeSection !== "products" &&
            activeSection !== "clients" &&
            activeSection !== "appointments" &&
            activeSection !== "billing" &&
            activeSection !== "statistics" &&
            activeSection !== "rewards" &&
            !isAdministration && (
              <section className="py-8">
                <div className="border-b border-[#d9cec1] pb-6">
                  <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#9b5b3b]">
                    Módulo
                  </p>
                  <h2 className="mt-2 font-serif text-4xl">{sectionLabel}</h2>
                  <p className="mt-3 text-[#75675d]">
                    Este espacio está listo para conectar las operaciones de{" "}
                    {sectionLabel.toLowerCase()}.
                  </p>
                </div>
                <div className="mt-8 border border-dashed border-[#cbbdaf] bg-[#fffaf4] p-8">
                  <p className="font-serif text-2xl">Módulo en preparación</p>
                  <p className="mt-2 max-w-xl text-[#75675d]">
                    La navegación ya está disponible.  Los procesos y funciones se estan generando Intenta mas Tarde
                  </p>
                </div>
              </section>
            )}
        </div>
      </div>
    </main>
  );
}

