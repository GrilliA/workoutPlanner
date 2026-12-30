import { useEffect, useId, useRef } from "react";
import { Link } from "wouter";
import { BrandLogo } from "@components/brandLogo";
import "../authpage.css";

type AuthNoticeProps = {
  title: string;
  message: string;
  linkHref: string;
  linkLabel: string;
};

/** Full-page outcome of an auth flow: what happened and where to go next. */
export function AuthNotice({ title, message, linkHref, linkLabel }: AuthNoticeProps) {
  const messageId = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);

  // The notice replaces a form: without this the focus is lost with the pressed button
  // and a screen reader says nothing about the outcome.
  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  return (
    <main className="auth-page">
      <div className="auth-brand">
        <BrandLogo size="lg" layout="stack" />
        <h1 ref={titleRef} className="auth-tagline" tabIndex={-1} aria-describedby={messageId}>
          {title}
        </h1>
        <p id={messageId} className="auth-support">{message}</p>
      </div>
      <p className="footer-link">
        <Link href={linkHref}>{linkLabel}</Link>
      </p>
    </main>
  );
}
