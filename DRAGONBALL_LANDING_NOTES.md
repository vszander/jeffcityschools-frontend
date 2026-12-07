# DragonBall React landing page

The React gateway opens DragonBall at `/#/dragonball` using a hash route, so the static host does not need a route rewrite. The home page and navbar both link to it.

## Stream video setup

Add approved ToonBee videos to `src/data/dragonballVideos.js`. Each item supports a title, description, thumbnail URL, MP4 playback URL, and optional Cloudflare dashboard management URL.

For the supplied test clip, configure either:

- `VITE_DRAGONBALL_TEST_VIDEO_MP4_URL` with the ready-to-play MP4 URL; or
- `VITE_CLOUDFLARE_STREAM_CUSTOMER_CODE` so the app can build the Stream MP4 and thumbnail URLs from the supplied video UID.

Place public configuration in a local environment file such as `.env.local` and in the relevant deployment environment. Do not put a Cloudflare API token in React environment variables. The video must have MP4 downloads enabled and ready in Cloudflare Stream. The supplied `dash.cloudflare.com` URL is a management page and is kept only as a fallback link.

## Session launch

The primary card accepts a `session` or `session_id` query parameter containing a Django session UUID, as in `/#/dragonball?session=<uuid>`. Without one, the visitor can enter the UUID shared by the teacher. The app then opens Django's existing `/dragonball/studio/<uuid>/` route. Creating a session is not implemented in this React change.

## Access-aware cards

The landing page reads the existing `VITE_AUTH_SESSION_URL` response. It checks `authenticated`, user role fields (`user_type`, `type`, or `role`), and DragonBall capability flags. Current expected capability names are `can_manage_question_pools`, `can_manage_dragonball`, `can_submit_question_pools`, `can_manage_dragonball_media`, and `can_contribute_dragonball_media`.

The Django authorization endpoint should expose the intended role/capabilities and enforce them server-side. Candidate question-pool submission, trusted media contribution, and teacher review are displayed as coming soon because those backend workflows are not in the supplied Django app.
