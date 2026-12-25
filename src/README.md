# DragonBall UI and auth integration overlay

The `dragonball/`, `home/`, and `react/` directories are laid out for merging at the Django project root and React source root. The overlay includes the updated Jefferson City `home/urls.py` based on the supplied current file; compare it with your working copy before replacing.

It adds DragonBall-only favicon handling, brighter teacher form labels, a React `/#/auth` page, session/status and JSON login/logout handlers, and the CSRF failure view. The root `dragons_home/urls.py` does not need an auth route because it already includes `home.urls` under `/api/`.

Read `INTEGRATION.md` before deployment. In particular, enable credentialed CORS, set cookie domains for the frontend/backend subdomains, remove any production `DEBUG = True` override, and configure `CSRF_FAILURE_VIEW` directly in `settings.py`.
