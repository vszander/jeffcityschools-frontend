import { useEffect, useRef, useState } from "react";
import "./Authentication.css";

const BACKEND = import.meta.env.VITE_BACKEND_BASE_URL || import.meta.env.VITE_BACKEND_URL || "https://backend.jeffcityschools.net";
const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || "0x4AAAAAAHAHyEOHHV98sYsF";
const TURNSTILE_ENABLED = import.meta.env.VITE_ENABLE_TURNSTILE !== "0";
const LOGIN_ACTION = "dragonball_login";
const AUTH_API = `${BACKEND}/api/auth`;

function queryFromHash() {
  const hash = window.location.hash || "";
  return new URLSearchParams(hash.includes("?") ? hash.slice(hash.indexOf("?") + 1) : "");
}

function safeNext(value) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/#/dragonball";
  }
  return value;
}

function cookie(name) {
  const prefix = `${name}=`;
  const item = document.cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith(prefix));
  return item ? decodeURIComponent(item.slice(prefix.length)) : "";
}

function loadTurnstile() {
  return new Promise((resolve, reject) => {
    if (window.turnstile) return resolve(window.turnstile);
    const selector = 'script[src^="https://challenges.cloudflare.com/turnstile/v0/api.js"]';
    const old = document.querySelector(selector);
    if (old) {
      old.addEventListener("load", () => resolve(window.turnstile), { once: true });
      old.addEventListener("error", reject, { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.turnstile);
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

export default function Authentication() {
  const container = useRef(null);
  const widgetId = useRef(null);
  const next = safeNext(queryFromHash().get("next"));
  const [form, setForm] = useState({ username: "", password: "" });
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("Checking your session…");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch(`${AUTH_API}/status/`, {
      credentials: "include",
      headers: { Accept: "application/json", "X-Requested-With": "XMLHttpRequest" },
    }).then((response) => response.json()).then((data) => {
      if (!alive) return;
      if (data.authenticated === true || data.isAuthenticated === true) {
        window.location.assign(next);
      } else {
        setMessage("");
        setReady(true);
      }
    }).catch(() => {
      if (alive) { setMessage("Could not check your existing sign-in. You can still try signing in."); setReady(true); }
    });
    return () => { alive = false; };
  }, [next]);

  useEffect(() => {
    let alive = true;
    let mountedWidget = null;
    async function mount() {
      if (!ready) return;
      if (!TURNSTILE_ENABLED) {
        setToken("local-development-bypass");
        return;
      }
      if (!SITE_KEY || !container.current) {
        setMessage("Cloudflare verification is not configured for this page.");
        return;
      }
      try {
        const turnstile = await loadTurnstile();
        if (!alive || !container.current) return;
        mountedWidget = turnstile.render(container.current, {
          sitekey: SITE_KEY,
          action: LOGIN_ACTION,
          theme: "auto",
          callback: (value) => { setToken(value || ""); setMessage(""); },
          "expired-callback": () => { setToken(""); setMessage("Verification expired. Complete it again."); },
          "error-callback": () => { setToken(""); setMessage("Cloudflare verification failed to load. Refresh and try again."); },
        });
        widgetId.current = mountedWidget;
      } catch {
        if (alive) setMessage("Cloudflare verification could not load. Refresh and try again.");
      }
    }
    mount();
    return () => {
      alive = false;
      if (window.turnstile && mountedWidget !== null) window.turnstile.remove(mountedWidget);
      if (widgetId.current === mountedWidget) widgetId.current = null;
    };
  }, [ready]);

  async function submit(event) {
    event.preventDefault();
    setMessage("");
    if (!form.username.trim() || !form.password) { setMessage("Enter your username and password."); return; }
    if (!token) { setMessage("Complete the Cloudflare verification first."); return; }
    setBusy(true);
    try {
      const csrfResponse = await fetch(`${AUTH_API}/csrf/`, {
        credentials: "include",
        headers: { Accept: "application/json", "X-Requested-With": "XMLHttpRequest" },
      });
      if (!csrfResponse.ok) throw new Error("Could not initialize secure sign-in.");
      const csrf = cookie("csrftoken");
      if (!csrf) throw new Error("The CSRF cookie was not available. Check the backend cookie and CORS settings.");
      const response = await fetch(`${AUTH_API}/login-json/`, {
        method: "POST",
        credentials: "include",
        headers: {
          Accept: "application/json", "Content-Type": "application/json",
          "X-CSRFToken": csrf, "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({ username: form.username.trim(), password: form.password, turnstileToken: token, next }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.ok === false) throw new Error(data.error || "Sign-in failed.");
      window.location.assign(safeNext(data.redirectTo || next));
    } catch (error) {
      setMessage(error.message || "Sign-in failed.");
      setToken("");
      if (window.turnstile && widgetId.current !== null) window.turnstile.reset(widgetId.current);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="dragonball-auth-shell">
      <section className="dragonball-auth-card">
        <p className="db-kicker">DRAGONBALL · TEACHER DESK</p>
        <h1>Sign in</h1>
        <p>Use your Jefferson City Schools account to continue.</p>
        <form onSubmit={submit}>
          <label htmlFor="dragonball-username">Username or email</label>
          <input id="dragonball-username" autoComplete="username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} disabled={busy} />
          <label htmlFor="dragonball-password">Password</label>
          <input id="dragonball-password" type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} disabled={busy} />
          {TURNSTILE_ENABLED && <div className="dragonball-turnstile" ref={container} />}
          {message && <p className="dragonball-auth-message" role="status">{message}</p>}
          <button type="submit" disabled={busy || !token}>{busy ? "Signing in…" : "Sign in"}</button>
        </form>
        <a className="dragonball-auth-back" href="/#/dragonball">Return to DragonBall</a>
      </section>
    </main>
  );
}
