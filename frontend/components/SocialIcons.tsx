"use client";

import React from "react";

interface IconProps {
  className?: string;
  size?: number;
  color?: string;
}

export function InstagramIcon({ className = "", size = 18 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <radialGradient id="ig-rg" cx="10%" cy="100%" r="120%">
          <stop offset="0%" stopColor="#fdf497" />
          <stop offset="10%" stopColor="#fdf497" />
          <stop offset="50%" stopColor="#fd5949" />
          <stop offset="70%" stopColor="#d6249f" />
          <stop offset="100%" stopColor="#285AEB" />
        </radialGradient>
      </defs>
      <rect width="24" height="24" rx="6" fill="url(#ig-rg)" />
      <rect
        x="5"
        y="5"
        width="14"
        height="14"
        rx="4"
        stroke="#ffffff"
        strokeWidth="1.8"
        fill="none"
      />
      <circle
        cx="12"
        cy="12"
        r="3.5"
        stroke="#ffffff"
        strokeWidth="1.8"
        fill="none"
      />
      <circle cx="16" cy="8" r="0.9" fill="#ffffff" />
    </svg>
  );
}

export function LinkedInIcon({ className = "", size = 18 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="24" height="24" rx="5" fill="#0A66C2" />
      <path
        d="M19 19v-5.2c0-2.6-1.4-3.8-3.3-3.8-1.5 0-2.2.8-2.6 1.4v-1.2h-3v8.8h3v-4.9c0-1.3.2-2.5 1.9-2.5 1.6 0 1.6 1.5 1.6 2.6V19h2.4zM5.5 8.3c1 0 1.8-.8 1.8-1.8s-.8-1.8-1.8-1.8S3.7 5.5 3.7 6.5s.8 1.8 1.8 1.8zM4 19h3v-8.8H4V19z"
        fill="#ffffff"
      />
    </svg>
  );
}

export function FacebookIcon({ className = "", size = 18 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="12" cy="12" r="12" fill="#1877F2" />
      <path
        d="M15.5 12h-2.5v8h-3.3v-8H7.5V9.3h2.2V7.4c0-2.2 1.3-3.4 3.3-3.4 1 0 2 .1 2 .1v2.3h-1.1c-1.1 0-1.4.7-1.4 1.4v1.5h2.6l-.6 2.7z"
        fill="#ffffff"
      />
    </svg>
  );
}

export function TelegramIcon({ className = "", size = 18 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="12" cy="12" r="12" fill="#24A1DE" />
      <path
        d="M5.4 11.9l11.4-4.8c.6-.2 1.1.1.9.8l-1.9 9.1c-.1.6-.5.7-1 .4l-2.8-2.1-1.3 1.3c-.1.1-.3.3-.6.3l.2-2.8 5.1-4.6c.2-.2 0-.3-.3-.1l-6.3 4-2.7-.9c-.6-.2-.6-.6.1-.9z"
        fill="#ffffff"
      />
    </svg>
  );
}

export function WhatsAppIcon({ className = "", size = 18 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="12" cy="12" r="12" fill="#25D366" />
      <path
        d="M12.04 4c-4.4 0-7.98 3.58-7.98 7.98 0 1.41.37 2.78 1.06 3.99L4 20l4.13-1.08c1.17.64 2.48.98 3.82.98 4.4 0 7.98-3.58 7.98-7.98A7.99 7.99 0 0 0 12.04 4zm0 14.61c-1.2 0-2.37-.32-3.4-.93l-.24-.14-2.51.66.67-2.45-.16-.25a6.55 6.55 0 0 1-1-3.52c0-3.66 2.98-6.64 6.64-6.64 1.77 0 3.44.69 4.69 1.95a6.6 6.6 0 0 1 1.95 4.69c0 3.66-2.98 6.64-6.64 6.64z"
        fill="#ffffff"
      />
    </svg>
  );
}

export function SocialIcon({
  channel,
  size = 18,
  className = "",
}: {
  channel: string;
  size?: number;
  className?: string;
}) {
  const norm = channel.toLowerCase();
  if (norm.includes("insta")) {
    return <InstagramIcon size={size} className={className} />;
  }
  if (norm.includes("link")) {
    return <LinkedInIcon size={size} className={className} />;
  }
  if (norm.includes("tele")) {
    return <TelegramIcon size={size} className={className} />;
  }
  if (norm.includes("whats")) {
    return <WhatsAppIcon size={size} className={className} />;
  }
  if (norm.includes("face")) {
    return <FacebookIcon size={size} className={className} />;
  }
  return <span>🌐</span>;
}
