"use client";
import { useEffect } from "react";

// If a login link lands on another page (e.g. the home page), send it on to /welcome to set a password.
export default function AuthLinkCatcher() {
  useEffect(() => {
    const h = window.location.hash;
    if (window.location.pathname !== "/welcome" && /type=(recovery|invite|magiclink)/.test(h) && /access_token=/.test(h)) {
      window.location.replace(`/welcome${h}`);
    }
  }, []);
  return null;
}
