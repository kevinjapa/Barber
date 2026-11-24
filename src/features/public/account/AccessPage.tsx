"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  SiteHeader,
  customerSessionKey,
} from "../components/SiteHeader";

export function AccessPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [form, setForm] = useState({
    dni: "",
    name: "",
    last_name: "",
    email: "",
    phone: "",
    password: "",
    privacy_consent: false,
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const update = (field: keyof typeof form, value: string | boolean) =>
    setForm((current) => ({ ...current, [field]: value }));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaving(true);

    try {
      if (mode === "register" && !form.privacy_consent) {
        throw new Error("Debes aceptar el aviso de privacidad.");
      }
      const response = await fetch(
        mode === "login"
          ? "/api/public/account/login"
          : "/api/public/account",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            mode === "login"
              ? { email: form.email, password: form.password }
              : form,
          ),
        },
      );
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail ?? "No se pudo completar la operación.");
      }

      window.localStorage.setItem(customerSessionKey, JSON.stringify(result));
      const returnTo = new URLSearchParams(window.location.search).get(
        "returnTo",
      );
      const safeReturnTo =
        returnTo?.startsWith("/") && !returnTo.startsWith("//")
          ? returnTo
          : "/perfil";

      router.push(safeReturnTo);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "No se pudo completar la operación.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="booking-shell min-h-screen">
      <div className="public-container">
        <SiteHeader />
        <section className="account-layout">
          <div>
            <p className="booking-kicker">Tu cuenta Alva Academy</p>
            <h1 className="font-serif text-5xl text-[#153e38]">
              Tu estilo, tus beneficios.
            </h1>
            <p className="mt-5 max-w-lg leading-7 text-[#718078]">
              Inicia sesión para consultar tus puntos, tus reservas y tus
              beneficios.
            </p>
          </div>
          <form onSubmit={submit} className="booking-card p-7">
            <div className="flex gap-2 border-b border-[#e1e8e2] pb-4">
              <button
                type="button"
                onClick={() => setMode("login")}
                className={mode === "login" ? "account-tab-active" : "account-tab"}
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                onClick={() => setMode("register")}
                className={
                  mode === "register" ? "account-tab-active" : "account-tab"
                }
              >
                Crear cuenta
              </button>
            </div>

            {error && <p className="login-error mt-5 p-3 text-sm">{error}</p>}

            <div className="mt-6 space-y-4">
              {mode === "register" && (
                <>
                  <label className="booking-label">
                    Cédula
                    <input
                      required
                      value={form.dni}
                      onChange={(event) => update("dni", event.target.value)}
                      className="booking-field mt-2 w-full"
                    />
                    {form.dni.length > 0 && form.dni.length < 10 && (
                      <p className="mt-1 text-sm text-[#9b3d32]">
                        La cédula debe tener 10 dígitos
                      </p>
                    )}
                  </label>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="booking-label">
                      Nombre
                      <input
                        required
                        value={form.name}
                        onChange={(event) => update("name", event.target.value)}
                        className="booking-field mt-2 w-full"
                      />
                    </label>
                    <label className="booking-label">
                      Apellido
                      <input
                        required
                        value={form.last_name}
                        onChange={(event) =>
                          update("last_name", event.target.value)
                        }
                        className="booking-field mt-2 w-full"
                      />
                    </label>
                  </div>
                  <label className="booking-label">
                    Teléfono
                    <input
                      required
                      value={form.phone}
                      onChange={(event) => update("phone", event.target.value)}
                      className="booking-field mt-2 w-full"
                    />
                  </label>         
                </>
              )}
              <label className="booking-label">
                Correo electrónico
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(event) => update("email", event.target.value)}
                  className="booking-field mt-2 w-full"
                />
              </label>
              <label className="booking-label">
                Contraseña
                <input
                  required
                  minLength={8}
                  type="password"
                  value={form.password}
                  onChange={(event) => update("password", event.target.value)}
                  className="booking-field mt-2 w-full"
                />
              </label>
              <div className="mt-6 space-y-4"> 
                {mode === "register" && (
                  <>
                  <label className="booking-label">
                  Confirmar Contraseña
                  <input
                    required
                    minLength={8}
                    type="password"
                    value={form.confirmPassword}
                    onChange={(event) => update("confirmPassword", event.target.value)}
                    className="booking-field mt-2 w-full"
                  />
                  {form.confirmPassword.length > 0 &&
                    form.password !== form.confirmPassword && (
                      <p className="mt-1 text-sm text-[#9b3d32]">
                        Las contraseñas no coinciden
                      </p>
                    )
                  }
                </label>
                  </>
                )}
              </div>
              {mode === "register" && (
                <label className="flex items-start gap-3 text-xs leading-5 text-[#65716b]">
                  <input
                    type="checkbox"
                    checked={form.privacy_consent}
                    onChange={(event) =>
                      update("privacy_consent", event.target.checked)
                    }
                    className="mt-1 accent-[#b97848]"
                  />
                  Acepto el aviso de privacidad.
                </label>
              )}
            </div>

            <button disabled={saving} className="booking-submit mt-7 w-full">
              {saving
                ? "Procesando..."
                : mode === "login"
                  ? "Entrar a mi cuenta"
                  : "Crear mi cuenta"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
