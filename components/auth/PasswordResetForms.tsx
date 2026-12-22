"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ApiError } from "@/lib/api";
import { requestPasswordReset, resetPassword } from "@/lib/auth";

const inputClassName =
  "w-full rounded-[22px] border border-border bg-card px-4 py-3.5 text-[15px] text-text-primary shadow-soft outline-none transition-all duration-200 placeholder:text-text-secondary/70 focus:-translate-y-0.5 focus:border-text-primary/20 focus:shadow-medium";
const buttonClassName =
  "inline-flex w-full items-center justify-center rounded-full bg-primary px-6 py-3.5 text-[15px] font-semibold text-text-primary shadow-glow transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary-hover disabled:translate-y-0 disabled:opacity-60";

const getErrorMessage = (error: unknown) =>
  error instanceof ApiError
    ? error.message
    : "We could not reach the server. Check your connection and try again.";

const Panel: React.FC<{ title: string; description: string; children: React.ReactNode }> = ({
  title,
  description,
  children,
}) => (
  <section className="section-shell overflow-hidden bg-background py-10 md:py-14">
    <div className="mx-auto max-w-xl px-6">
      <div className="rounded-[30px] border border-border-light bg-surface p-5 shadow-soft md:p-6">
        <h1 className="font-sora text-[28px] font-bold tracking-[-0.04em] text-text-primary">{title}</h1>
        <p className="mt-2 text-[14px] leading-6 text-text-secondary">{description}</p>
        {children}
      </div>
    </div>
  </section>
);

const ErrorNotice: React.FC<{ message: string }> = ({ message }) =>
  message ? (
    <div role="alert" className="rounded-[22px] border border-red-200 bg-red-50 px-4 py-3 text-[14px] text-red-700">
      {message}
    </div>
  ) : null;

const SuccessNotice: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div
    role="status"
    className="mt-6 rounded-[22px] border border-primary/35 bg-primary-light px-4 py-3 text-[14px] leading-6 text-text-primary"
  >
    {children}
  </div>
);

export const ForgotPasswordForm: React.FC = () => {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");

    try {
      await requestPasswordReset(email);
      setIsSent(true);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Panel title="Forgot password" description="Enter your account email and we will send you a reset link.">
      {isSent ? (
        <SuccessNotice>
          If an account exists for {email.trim()}, a reset link is on its way. It works once and expires in 1 hour.
        </SuccessNotice>
      ) : (
        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <label className="block">
            <span className="mb-2 block text-[13px] font-semibold text-text-primary">Email</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="john@example.com"
              className={inputClassName}
            />
          </label>
          <ErrorNotice message={error} />
          <button type="submit" disabled={isSubmitting} className={buttonClassName}>
            {isSubmitting ? "Sending..." : "Send reset link"}
          </button>
        </form>
      )}
      <Link href="/auth?mode=login" className="mt-4 inline-block text-[14px] font-semibold text-text-primary">
        Back to log in
      </Link>
    </Panel>
  );
};

export const ResetPasswordForm: React.FC<{ token: string }> = ({ token }) => {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmation) {
      setError("The two passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      await resetPassword({ token, password });
      setIsDone(true);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!token) {
    return (
      <Panel title="Reset link incomplete" description="Open the full link from your email, or request a new one.">
        <Link href="/auth/forgot-password" className={`mt-6 ${buttonClassName}`}>
          Request a new link
        </Link>
      </Panel>
    );
  }

  if (isDone) {
    return (
      <Panel title="Password updated" description="You have been signed out on every device.">
        <Link href="/auth?mode=login" className={`mt-6 ${buttonClassName}`}>
          Log in with your new password
        </Link>
      </Panel>
    );
  }

  return (
    <Panel title="Choose a new password" description="Use at least 8 characters.">
      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        <label className="block">
          <span className="mb-2 block text-[13px] font-semibold text-text-primary">New password</span>
          <input
            type="password"
            required
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={inputClassName}
          />
        </label>
        <label className="block">
          <span className="mb-2 block text-[13px] font-semibold text-text-primary">Confirm new password</span>
          <input
            type="password"
            required
            autoComplete="new-password"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            className={inputClassName}
          />
        </label>
        <ErrorNotice message={error} />
        <button type="submit" disabled={isSubmitting} className={buttonClassName}>
          {isSubmitting ? "Saving..." : "Save new password"}
        </button>
      </form>
      <Link href="/auth/forgot-password" className="mt-4 inline-block text-[14px] font-semibold text-text-primary">
        Request a new link
      </Link>
    </Panel>
  );
};
