"use client";

import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import { clearAuthSession, deleteAccount } from "@/lib/auth";

const deletedItems = {
  guest: "your profile, messages, reviews, wishlist, and verification details",
  host: "your profile, properties with their units and photos, businesses and documents, payout details, messages, and reviews",
};

export const DeleteAccountCard: React.FC<{ portal: "guest" | "host" }> = ({ portal }) => {
  const { token } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const close = () => {
    setIsOpen(false);
    setPassword("");
    setError("");
  };

  const handleDelete = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!token) {
      return;
    }

    setIsDeleting(true);
    setError("");

    try {
      await deleteAccount(token, portal, password);
      clearAuthSession();
      // Full reload: drops all in-memory account state and skips the route gate's login redirect.
      window.location.assign("/");
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "We could not reach the server. Check your connection and try again.",
      );
      setIsDeleting(false);
    }
  };

  return (
    <section id="delete-account" className="surface-card mt-6 rounded-panel border border-red-200 p-5 sm:p-6">
      <h2 className="font-sora text-[20px] font-bold tracking-[-0.04em] text-text-primary">Delete account</h2>
      <p className="mt-2 max-w-3xl text-[14px] leading-6 text-text-secondary">
        This permanently deletes {deletedItems[portal]}. Past bookings and payment records are kept without your
        personal details. You cannot undo this.
      </p>

      {isOpen ? (
        <form className="mt-5 max-w-md space-y-4" onSubmit={handleDelete}>
          <label className="block">
            <span className="mb-2 block text-[13px] font-semibold text-text-primary">
              Enter your password to confirm
            </span>
            <input
              type="password"
              required
              autoFocus
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-[20px] border border-border bg-card px-4 py-3 text-[14px] text-text-primary shadow-soft outline-none focus:border-text-primary/20"
            />
          </label>
          {error ? (
            <p role="alert" className="text-[14px] leading-6 text-red-700">
              {error}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={isDeleting || !password}
              className="inline-flex items-center justify-center rounded-[18px] bg-red-700 px-5 py-3 text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isDeleting ? "Deleting..." : "Delete my account"}
            </button>
            <button
              type="button"
              onClick={close}
              disabled={isDeleting}
              className="inline-flex items-center justify-center rounded-[18px] border border-border bg-white px-5 py-3 text-[14px] font-semibold text-text-primary shadow-soft"
            >
              Keep account
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="mt-5 inline-flex items-center justify-center rounded-[18px] border border-red-300 bg-white px-5 py-3 text-[14px] font-semibold text-red-700 transition-colors duration-200 hover:bg-red-50"
        >
          Delete account
        </button>
      )}
    </section>
  );
};
