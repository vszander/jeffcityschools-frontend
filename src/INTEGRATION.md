# DragonBall auth, Turnstile, and deployment integration

This is a first Jefferson City implementation of the Engineering-Z JSON-login pattern. It uses the existing sitekey supplied for DragonBall and does not create or replace the Cloudflare widget. The API secret is read only from Django settings/environment.

## UI and routing

Overlay the supplied Django `dragonball/` and `home/` files onto their source directories. Copy the React files to these current app paths:

- `react/App.jsx` → the existing root `src/App.jsx`
- `react/Navbar.jsx` → the existing `src/components/Navbar.jsx`
- `react/pages/Authentication.jsx` and `.css` → `src/pages/`
- `react/pages/DragonBall.jsx` → the existing `src/pages/DragonBall.jsx`

The updated app recognizes `/#/auth` and `/#/dragonball`. The Login action in the supplied Jefferson City `Navbar.jsx` now routes to the React auth screen and carries the current local URL as `next`. Login success returns to that validated target; it does not move Host, Studio, or Student Study into React.



## URL files and auth routes

I identified the attached files by structure:

- `urls(2).py` is the project URLconf `dragons_home/urls.py`: settings name it in `ROOT_URLCONF`, and it imports `home.views` then mounts app URLconfs. Its root path `""` points to `home_views.dashboard`.
- `urls(3).py` is `home/urls.py`: it imports `.views`, declares `app_name = "home"`, and owns the `/auth/session/` route.

The overlay includes a complete `home/urls.py` based on the supplied file, adding the JSON auth endpoints while preserving its existing entries. The supplied project URLconf already mounts `home.urls` at `/api/`, so the effective frontend endpoints are `https://backend.jeffcityschools.net/api/auth/status/`, `/api/auth/csrf/`, `/api/auth/login-json/`, and `/api/auth/logout-json/`. It also mounts the same app at `/home/`; the auth route is not added to `dragons_home/urls.py` directly.

## Settings changes required

The attached Dragons settings file currently has `DEBUG = os.getenv(...)` followed by `DEBUG = True`; the second assignment wins. If that is the active production settings file, remove the hard-coded assignment before continuing. Parse the environment value once:

```python
from django.core.exceptions import ImproperlyConfigured

DEBUG = os.getenv("DJANGO_DEBUG", "0").strip().lower() in {
    "1", "true", "t", "yes", "y", "on"
}
SECRET_KEY = os.getenv("DJANGO_SECRET_KEY", "").strip()
if not SECRET_KEY:
    raise ImproperlyConfigured("DJANGO_SECRET_KEY must be set")
```

The attached file also defines `CSRF_TRUSTED_ORIGINS` twice. Its later environment-only assignment replaces the earlier list and becomes empty if the environment variable is absent. Replace both with one environment-backed list and a safe production default:

```python
CSRF_TRUSTED_ORIGINS = [
    value.strip()
    for value in os.getenv(
        "CSRF_TRUSTED_ORIGINS",
        "https://www.jeffcityschools.net,https://backend.jeffcityschools.net",
    ).split(",")
    if value.strip()
]
```

The current settings show `CORS_ALLOWED_ORIGINS` but do not show `corsheaders` in `INSTALLED_APPS` or `CorsMiddleware` in `MIDDLEWARE`. Unless the installed settings differ from the attachment, that CORS configuration is inactive. If `django-cors-headers` is installed, add:

```python
INSTALLED_APPS += ["corsheaders"]
MIDDLEWARE.insert(1, "corsheaders.middleware.CorsMiddleware")
CORS_ALLOWED_ORIGINS = [
    "https://www.jeffcityschools.net",
    "http://localhost:5173",
]
CORS_ALLOW_CREDENTIALS = True
```

If it is not installed, add `django-cors-headers` to the project dependencies and rebuild the Django image. Keep the frontend origin allowlist narrow.

For the React app to read the CSRF cookie set by the backend, and for credentialed cross-origin requests between sibling subdomains, use HTTPS-only cookies and a shared parent cookie domain:

```python
SESSION_COOKIE_DOMAIN = ".jeffcityschools.net"
CSRF_COOKIE_DOMAIN = ".jeffcityschools.net"
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SESSION_COOKIE_SAMESITE = "Lax"
CSRF_COOKIE_SAMESITE = "Lax"
CSRF_COOKIE_HTTPONLY = False
CSRF_FAILURE_VIEW = "home.dragon_views.custom_csrf_failure_view"
```

Django settings do not automatically read `CSRF_FAILURE_VIEW` from an environment variable. Set it directly in `settings.py`. The supplied `home/dragon_views.py` provides a JSON 403 for API requests and a generic HTML 403 for normal page requests, while logging a short diagnostic without cookies or CSRF tokens. Add the setting to `settings.py`; the attached Dragons settings currently do not show a `CSRF_FAILURE_VIEW` assignment, and putting this name only in the container environment will not configure Django.

The attached Dragons file’s PostgreSQL configuration already reads `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_HOST`, and `POSTGRES_PORT` from the environment. Keep that naming and wire the values into Django’s `DATABASES` block; the password should never be copied into Python source. A safe pattern is:

```python
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": os.getenv("POSTGRES_DB", "dragons"),
        "USER": os.getenv("POSTGRES_USER", ""),
        "PASSWORD": os.getenv("POSTGRES_PASSWORD", ""),
        "HOST": os.getenv("POSTGRES_HOST", "db"),
        "PORT": os.getenv("POSTGRES_PORT", "5432"),
    }
}
```

Keep production hostnames explicit. For example:

```python
ALLOWED_HOSTS = [
    host.strip()
    for host in os.getenv(
        "DJANGO_ALLOWED_HOSTS", "backend.jeffcityschools.net"
    ).split(",")
    if host.strip()
]
```

Use an environment variable for the secret values and these public settings:

```text
DJANGO_DEBUG=0
DJANGO_SECRET_KEY=<existing production Django secret>
CLOUDFLARE_TURNSTILE_SECRET_KEY=<existing Turnstile secret>
TURNSTILE_BYPASS_FOR_LOCAL_DEV=0
TURNSTILE_EXPECTED_HOSTNAMES=www.jeffcityschools.net,jeffcityschools.net
CSRF_TRUSTED_ORIGINS=https://www.jeffcityschools.net,https://backend.jeffcityschools.net
```

The backend bypass in the supplied view only works when both `DEBUG=True` and `TURNSTILE_BYPASS_FOR_LOCAL_DEV=1`; production remains protected. For local Vite work only, `VITE_ENABLE_TURNSTILE=0` skips rendering the widget and sends the development token; pair it only with a local Django instance whose `DEBUG=True` and bypass setting is `1`. Keep production values enabled. Keep the Vite sitekey public and set `VITE_TURNSTILE_SITE_KEY=0x4AAAAAAHAHyEOHHV98sYsF` in the frontend build environment. The JSX has that sitekey as a fallback.

## Existing Turnstile widget

Use the existing-widget flow: keep the supplied sitekey; do not create a second widget. In Cloudflare Turnstile, verify the existing widget’s hostname allowlist includes `www.jeffcityschools.net` (and the apex hostname if the page is served there). The React widget sends action `dragonball_login`; the Django handler checks Siteverify `success`, `action`, and `hostname`. If the widget host list is wrong, update that existing widget in Cloudflare. No API token or secret needs to be copied into source control or chat.

## Why the editor CSS may not have appeared

The style rules are in `dragonball/static/dragonball/teacher_question_editor.css`, including the explicit label rule:

```css
.editor-grid label,
.media-library-pick > label {
  opacity: 1 !important;
  filter: none !important;
  font-weight: 800;
  letter-spacing: .01em;
}
```

The edit template now loads that file with `?v=labels-2`. The attached Dragons settings also has `STATIC_URL = 'static/'` without a leading slash. From a nested URL such as `/dragonball/teacher/questions/670/edit/`, that can resolve to a nested relative URL. Set `STATIC_URL = "/static/"` unless the reverse proxy intentionally rewrites a different absolute static prefix. If production uses collected assets, run `collectstatic` after copying the CSS, then clear the applicable Cloudflare static cache or use the versioned URL.

## `/dragonhome`

The React JSON login returns to its validated `next` route, so signing in from DragonBall returns to `/#/dragonball`. The supplied project URLconf maps `/` to `home_views.dashboard`; neither supplied URL file defines a literal `/dragonhome` path. I have not changed the dashboard view. If `/dragonhome` is a proxy alias or a route in another file, inspect that route before changing it. Add a DragonBall link if it is the shared portal home; use a DragonBall-specific `next` target for login rather than redirecting every Django login.

## DEV deployment sequence

1. Overlay the files in this package. It includes a complete `home/urls.py` based on the supplied current file, with the four auth routes added.
2. Apply the settings changes in DEV, especially CORS, CSRF cookie domain, and `CSRF_TRUSTED_ORIGINS`.
3. Set the frontend Vite backend URL and sitekey; set `VITE_AUTH_SESSION_URL` to `https://backend.jeffcityschools.net/api/auth/status/` or remove any older override pointing at `/api/auth/session/`.
4. Build the frontend, restart Django, run `collectstatic` if used, then use browser network tools to inspect `/api/auth/status/`, `/api/auth/csrf/`, and `/api/auth/login-json/` responses.
5. Verify anonymous status, signed-in status, successful Turnstile login, invalid credentials, stale token, CSRF rejection, logout, and the final `/#/dragonball` return.
6. Only after DEV works, deploy the same settings and files to production. Keep `DEBUG=0` and Turnstile bypass `0` there.
