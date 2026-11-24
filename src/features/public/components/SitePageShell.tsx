import type { ReactNode } from "react";
import { SiteHeader } from "./SiteHeader";

export function SitePageShell({
  title,
  kicker,
  children,
  hideHero = false,
}: {
  title: string;
  kicker: string;
  children: ReactNode;
  hideHero?: boolean;
}) {
  return (
    <main className="booking-shell min-h-screen">
      <div className="public-container">
        <SiteHeader />

        {!hideHero && (
          <section className="public-hero">
            <p className="booking-kicker">{kicker}</p>
            <h1>{title}</h1>
          </section>
        )}

        {children}
      </div>
    </main>
  );
}
