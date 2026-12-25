import { useEffect, useState } from "react";

const BACKEND_BASE_URL =
  import.meta.env.VITE_BACKEND_BASE_URL ||
  "https://backend.jeffcityschools.net";

const SESSION_URL =
  import.meta.env.VITE_AUTH_SESSION_URL ||
  `${BACKEND_BASE_URL}/api/auth/status/`;
const AUTH_API_URL = `${BACKEND_BASE_URL}/api/auth`;

const CURRICULUM_URL =
  import.meta.env.VITE_CURRICULUM_URL || `${BACKEND_BASE_URL}/curriculum/`;

const CURRICULUM_MANAGE_URL =
  import.meta.env.VITE_CURRICULUM_MANAGE_URL ||
  `${BACKEND_BASE_URL}/curriculum/planner/`;
const ADMIN_URL =
  import.meta.env.VITE_ADMIN_URL || `${BACKEND_BASE_URL}/admin/`;

const SITE_ENV = import.meta.env.VITE_SITE_ENV || import.meta.env.MODE;

function safeCaps(session) {
  return session?.user?.capabilities || {};
}

function getCookie(name) {
  const prefix = `${name}=`;
  const item = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  return item ? decodeURIComponent(item.slice(prefix.length)) : "";
}

function loginHref() {
  const next =
    `${window.location.pathname}${window.location.search}${window.location.hash}` ||
    "/#/dragonball";
  return `/#/auth?next=${encodeURIComponent(next)}`;
}

function userLabel(session) {
  if (!session?.authenticated || !session?.user) return "Guest";

  return (
    session.user.display_name ||
    session.user.username ||
    session.user.email ||
    "User"
  );
}

export default function Navbar() {
  const [session, setSession] = useState({
    loading: true,
    authenticated: false,
    user: null,
    error: null,
  });

  useEffect(() => {
    let ignore = false;

    async function loadSession() {
      try {
        const response = await fetch(SESSION_URL, {
          credentials: "include",
        });

        if (!response.ok) {
          throw new Error(`Session request failed: ${response.status}`);
        }

        const data = await response.json();

        if (!ignore) {
          setSession({
            loading: false,
            authenticated: Boolean(data.authenticated),
            user: data.user || null,
            error: null,
          });
        }
      } catch (error) {
        if (!ignore) {
          setSession({
            loading: false,
            authenticated: false,
            user: null,
            error: error.message || "Session request failed",
          });
        }
      }
    }

    loadSession();

    return () => {
      ignore = true;
    };
  }, []);

  const caps = safeCaps(session);

  async function signOut() {
    try {
      const csrfResponse = await fetch(`${AUTH_API_URL}/csrf/`, {
        credentials: "include",
        headers: { Accept: "application/json" },
      });

      if (!csrfResponse.ok) {
        throw new Error("Could not initialize logout.");
      }

      const csrfData = await csrfResponse.json().catch(() => ({}));
      const csrf =
        csrfData.csrfToken || csrfData.csrf || getCookie("csrftoken");

      if (!csrf) {
        throw new Error("Could not get the security token for logout.");
      }

      const response = await fetch(`${AUTH_API_URL}/logout-json/`, {
        method: "POST",
        credentials: "include",
        headers: {
          "X-CSRFToken": csrf,
          "X-Requested-With": "XMLHttpRequest",
          Accept: "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Logout failed (${response.status}).`);
      }

      window.location.assign("/");
    } catch (error) {
      setSession((current) => ({
        ...current,
        error: error.message || "Logout failed.",
      }));
    }
  }

  return (
    <header className="site-navbar">
      <a className="brand-link" href="/">
        <span className="brand-mark">JC</span>
        <span className="brand-text">
          <strong>Jeff City Schools</strong>
          <small>Engineering Gateway</small>{" "}
          <small className="env-tag">{SITE_ENV}</small>
        </span>
      </a>

      <nav className="nav-links" aria-label="Primary navigation">
        <a href="/">Home</a>
        <a href="/#/dragonball">DragonBall Run </a>

        {caps.can_view_curriculum && <a href={CURRICULUM_URL}>Curriculum</a>}

        {caps.can_edit_curriculum && (
          <a href={CURRICULUM_MANAGE_URL}>Manage Curriculum</a>
        )}

        {caps.can_view_iot && <a href="/iot">IoT Dashboard</a>}

        {caps.can_control_iot && <a href="/iot/control">Device Control</a>}

        {caps.can_view_substitute_plans && (
          <a href="/substitute-plans">Substitute Plans</a>
        )}

        {caps.can_access_admin && <a href={ADMIN_URL}>Admin</a>}
      </nav>

      <div className="nav-session">
        {session.loading ? (
          <span className="session-pill">Checking session…</span>
        ) : session.authenticated ? (
          <span className="session-pill session-ok">
            {userLabel(session)}
            <button
              className="session-pill session-login"
              type="button"
              onClick={signOut}
              style={{
                background: "transparent",
                border: 0,
                color: "inherit",
                font: "inherit",
                cursor: "pointer",
              }}
            >
              Logout
            </button>
          </span>
        ) : (
          <a className="session-pill session-login" href={loginHref()}>
            Login
          </a>
        )}
      </div>
    </header>
  );
}
