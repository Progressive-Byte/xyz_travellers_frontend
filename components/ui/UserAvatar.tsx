"use client";

import React, { useState } from "react";
import { resolveEmbeddableApiUrl } from "@/lib/api";

type UserAvatarProps = {
  name: string;
  photoUrl?: string;
  className?: string;
};

const getInitials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase() || "?";

/** Profile photo with an initials fallback for a missing or broken image. */
export const UserAvatar: React.FC<UserAvatarProps> = ({
  name,
  photoUrl = "",
  className = "h-10 w-10 text-[13px]",
}) => {
  const [failedUrl, setFailedUrl] = useState("");
  const src = photoUrl ? resolveEmbeddableApiUrl(photoUrl) : "";

  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border-light bg-primary-light font-bold text-text-primary ${className}`}
    >
      {src && failedUrl !== src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(src)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{getInitials(name)}</span>
      )}
    </span>
  );
};
