import { Redirect } from "wouter";
import { useAuth } from "../useAuth";
import { BrandLogo } from "@components/brandLogo";
import "../authpage.css";

/** `/`: a splash while the session loads, then Oggi or the login. */
export function RootPage() {
  const { status } = useAuth();

  if (status === "authenticated") {
    return <Redirect to="/today" replace />;
  }

  if (status === "anonymous" || status === "error") {
    return <Redirect to="/login" replace />;
  }

  return (
    <main aria-busy="true" aria-live="polite" className="auth-page">
      <div className="auth-brand">
        <BrandLogo size="md" layout="stack" />
      </div>
    </main>
  );
}
