import { useEffect, useMemo, useState } from "react";
import { dragonballVideos } from "../data/dragonballVideos";
import "./DragonBall.css";

const BACKEND_BASE_URL =
  import.meta.env.VITE_BACKEND_BASE_URL ||
  "https://backend.jeffcityschools.net";
const SESSION_URL =
  import.meta.env.VITE_AUTH_SESSION_URL ||
  `${BACKEND_BASE_URL}/api/auth/status/`;
const LOGO_URL =
  "https://imagedelivery.net/W308T4lESzXbW3jX49a-3g/6c142558-e21b-46f3-e76a-c01a66d8b000/public";
const FAVICON_URL =
  "https://imagedelivery.net/W308T4lESzXbW3jX49a-3g/94552fcc-e191-4f70-1a8c-718a28f17b00/Avatar100";
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function roleFor(user) {
  return String(user?.user_type || user?.type || user?.role || "")
    .trim()
    .toLowerCase()
    .replace(/[ -]+/g, "_");
}

function hasCapability(capabilities, ...names) {
  return names.some((name) => capabilities?.[name] === true);
}

function VideoThumbnail({ video, selected, onSelect }) {
  return (
    <button
      className={`toonbee-item${selected ? " is-selected" : ""}`}
      type="button"
      onClick={() => onSelect(video)}
      aria-pressed={selected}
    >
      <span className="toonbee-thumbnail-wrap">
        <img className="toonbee-thumbnail" src={video.thumbnailUrl} alt="" />
        <span className="play-glyph" aria-hidden="true">
          ▶
        </span>
      </span>
      <span className="toonbee-copy">
        <strong>{video.title}</strong>
        <small>{video.description}</small>
      </span>
    </button>
  );
}

export default function DragonBall() {
  const [auth, setAuth] = useState({
    loading: true,
    authenticated: false,
    user: null,
  });
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [sessionInput, setSessionInput] = useState("");
  const [showSessionEntry, setShowSessionEntry] = useState(false);
  const [sessionError, setSessionError] = useState("");

  useEffect(() => {
    const existing = document.querySelector('link[rel~="icon"]');
    const originalHref = existing?.href || "";
    const icon = existing || document.createElement("link");
    icon.rel = "icon";
    icon.href = FAVICON_URL;
    if (!existing) document.head.appendChild(icon);
    return () => {
      if (existing) existing.href = originalHref;
      else icon.remove();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch(SESSION_URL, { credentials: "include" })
      .then((response) => {
        if (!response.ok) throw new Error("Session lookup failed");
        return response.json();
      })
      .then((data) => {
        if (!cancelled) {
          setAuth({
            loading: false,
            authenticated:
              data.authenticated === true || data.isAuthenticated === true,
            user: data.user || (data.username ? data : null),
          });
        }
      })
      .catch(() => {
        if (!cancelled)
          setAuth({ loading: false, authenticated: false, user: null });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const querySessionId = useMemo(() => {
    const hashQuery = window.location.hash.includes("?")
      ? window.location.hash.split("?").slice(1).join("?")
      : "";
    const params = new URLSearchParams(
      `${window.location.search.replace(/^\?/, "")}&${hashQuery}`,
    );
    return params.get("session_id") || params.get("session") || "";
  }, []);
  const currentSessionId =
    querySessionId && UUID_PATTERN.test(querySessionId)
      ? querySessionId
      : sessionInput.trim();
  const studioUrl =
    currentSessionId && UUID_PATTERN.test(currentSessionId)
      ? `${BACKEND_BASE_URL}/dragonball/studio/${encodeURIComponent(currentSessionId)}/`
      : "";
  const capabilities = auth.user?.capabilities || {};
  const role = roleFor(auth.user);
  const canMaintainPools =
    auth.authenticated &&
    (["teacher", "staff", "trusted_student"].includes(role) ||
      hasCapability(
        capabilities,
        "can_manage_question_pools",
        "can_manage_dragonball",
      ));
  const canSubmitPool =
    auth.authenticated &&
    (["teacher", "student", "staff", "trusted_student"].includes(role) ||
      hasCapability(capabilities, "can_submit_question_pools"));
  const canManageMedia =
    auth.authenticated &&
    (role === "trusted_student" ||
      role === "teacher" ||
      hasCapability(
        capabilities,
        "can_manage_dragonball_media",
        "can_contribute_dragonball_media",
      ));

  function openStudio(event) {
    event.preventDefault();
    if (!currentSessionId) {
      setShowSessionEntry(true);
      setSessionError(
        "Enter the session ID from your teacher or Classroom link.",
      );
      return;
    }
    if (!UUID_PATTERN.test(currentSessionId)) {
      setShowSessionEntry(true);
      setSessionError(
        "That session ID does not look valid. Check the link or UUID and try again.",
      );
      return;
    }
    window.location.assign(studioUrl);
  }

  return (
    <main className="dragonball-shell">
      <div className="dragonball-page">
        <header className="dragonball-heading">
          <p className="db-kicker">
            Jefferson City Schools · Engineering Dragons
          </p>
          <h1>DragonBall</h1>
          <p className="db-subtitle">
            A classroom game show built for curious minds.
          </p>
        </header>

        <section
          className={`primary-card${selectedVideo ? " is-video" : ""}`}
          aria-label="DragonBall featured experience"
        >
          <div className="primary-card-topline">
            <span className="on-air">
              <i /> ON AIR
            </span>
            <span className="primary-mode">
              {selectedVideo ? "TOONBEE FEATURE" : "CLASSROOM GAME SHOW"}
            </span>
          </div>

          {selectedVideo ? (
            <div className="primary-video-stage">
              {selectedVideo.playbackUrl ? (
                <video
                  className="primary-video"
                  src={selectedVideo.playbackUrl}
                  poster={selectedVideo.thumbnailUrl}
                  controls
                  playsInline
                  preload="metadata"
                  aria-label={selectedVideo.title}
                />
              ) : (
                <div className="video-unavailable">
                  <img src={selectedVideo.thumbnailUrl} alt="" />
                  <div>
                    <span className="video-play-mark" aria-hidden="true">
                      ▶
                    </span>
                    <h2>Ready for its playback link</h2>
                    <p>
                      Add the Cloudflare Stream customer code or MP4 playback
                      URL to the video configuration.
                    </p>
                    <a
                      href={selectedVideo.managementUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open this video in Cloudflare Stream
                    </a>
                  </div>
                </div>
              )}
              <div className="video-caption">
                <span>NOW PLAYING</span>
                <strong>{selectedVideo.title}</strong>
              </div>
            </div>
          ) : (
            <div className="primary-logo-stage">
              <div className="stage-lights" aria-hidden="true" />
              <button
                className="dragonball-launch"
                type="button"
                onClick={openStudio}
                aria-label="Open DragonBall studio game"
              >
                <img
                  src={LOGO_URL}
                  alt="Engineering Dragons logo for DragonBall"
                />
                <span className="launch-play" aria-hidden="true">
                  ▶
                </span>
              </button>
              <div className="stage-copy">
                <span className="stage-label">THE SHOW STARTS HERE</span>
                <p>
                  Click the DragonBall emblem --- chacha -- to join the studio
                  session.
                </p>
              </div>
            </div>
          )}

          <div className="primary-card-footer">
            <div className="session-cta-copy">
              <strong>
                {querySessionId
                  ? "Your game session is ready"
                  : "Ready to play?"}
              </strong>
              <span>
                {querySessionId
                  ? "Open the classroom studio display."
                  : "Use the session ID shared by your teacher."}
              </span>
            </div>
            <button
              className="launch-button"
              type="button"
              onClick={openStudio}
            >
              {querySessionId ? "Enter the Studio" : "Join a Game"}
              <span aria-hidden="true">↗</span>
            </button>
          </div>

          {showSessionEntry &&
            (!querySessionId || !UUID_PATTERN.test(querySessionId)) && (
              <form className="session-entry" onSubmit={openStudio}>
                <label htmlFor="dragonball-session-id">Game session ID</label>
                <div className="session-entry-row">
                  <input
                    id="dragonball-session-id"
                    autoComplete="off"
                    value={sessionInput}
                    onChange={(event) => {
                      setSessionInput(event.target.value);
                      setSessionError("");
                    }}
                    placeholder="Paste the session UUID"
                  />
                  <button type="submit">Open Studio</button>
                </div>
                {sessionError && <p role="alert">{sessionError}</p>}
              </form>
            )}
        </section>

        <section className="resource-grid" aria-label="DragonBall resources">
          <article className="resource-card maintain-card">
            <div className="resource-icon" aria-hidden="true">
              ✎
            </div>
            <div className="resource-card-heading">
              <p className="db-kicker">TEACHER DESK</p>
              <h2>Question Pools</h2>
              <p>Build and curate the questions that power a round.</p>
            </div>
            {auth.loading ? (
              <span className="access-note">Checking access…</span>
            ) : canMaintainPools ? (
              <div className="contribution-actions teacher-desk-actions">
                <a
                  className="resource-link"
                  href={`${BACKEND_BASE_URL}/dragonball/teacher/pools/`}
                >
                  Manage pools and questions <span aria-hidden="true">→</span>
                </a>
                <a
                  className="resource-link"
                  href={`${BACKEND_BASE_URL}/dragonball/teacher/questions/import/`}
                >
                  Import question CSV <span aria-hidden="true">→</span>
                </a>
              </div>
            ) : (
              <a
                className="access-note"
                href={`/#/auth?next=${encodeURIComponent("/#/dragonball")}`}
              >
                Sign in for Teacher Desk access
              </a>
            )}
          </article>

          <article className="resource-card contribute-card">
            <div className="resource-icon" aria-hidden="true">
              ＋
            </div>
            <div className="resource-card-heading">
              <p className="db-kicker">COMMUNITY STUDIO</p>
              <h2>Contribute</h2>
              <p>Help grow the question and media library.</p>
            </div>
            {auth.loading ? (
              <span className="access-note">Checking access…</span>
            ) : !auth.authenticated ? (
              <span className="access-note">
                Sign in to see contribution options
              </span>
            ) : (
              <div className="contribution-actions">
                {canSubmitPool && (
                  <span className="future-link">
                    Candidate question pools{" "}
                    <small>Submission review is coming soon</small>
                  </span>
                )}
                {canManageMedia && (
                  <span className="future-link">
                    Trusted media contributions{" "}
                    <small>Teacher approval workflow is coming soon</small>
                  </span>
                )}
                {!canSubmitPool && !canManageMedia && (
                  <span className="access-note">
                    No contribution permissions are assigned to this account
                    yet.
                  </span>
                )}
              </div>
            )}
          </article>

          <article className="resource-card learn-card">
            <div className="resource-icon" aria-hidden="true">
              ▶
            </div>
            <div className="resource-card-heading">
              <p className="db-kicker">WATCH & LEARN</p>
              <h2>Learn DragonBall</h2>
              <p>Short ToonBee guides for rules, rounds, and show moments.</p>
            </div>
            <div className="toonbee-list">
              {dragonballVideos.map((video) => (
                <VideoThumbnail
                  key={video.id}
                  video={video}
                  selected={selectedVideo?.id === video.id}
                  onSelect={setSelectedVideo}
                />
              ))}
              <p className="video-list-note">
                More ToonBee clips can be added to this static playlist.
              </p>
            </div>
          </article>
        </section>
        <footer className="dragonball-footer">
          <a href="/">← Engineering Dragons Gateway</a>
          <span>Learn it. Play it. Build it.</span>
        </footer>
      </div>
    </main>
  );
}
