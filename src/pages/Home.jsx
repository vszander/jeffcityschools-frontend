const backendBase = import.meta.env.VITE_BACKEND_BASE_URL;

export default function Home() {
  const curriculum_url = `${backendBase}/curriculum/`;
  const production_image = `https://www.jeffcityschools.net/images/eng-dragons-team-logo-design_sm.png`;
  return (
    <main className="page-shell">
      <section className="hero-card home-hero-card">
        <div className="home-copy">
          <p className="eyebrow">Jefferson City Schools</p>

          <h1>Engineering Dragons Gateway</h1>

          <p className="lead">
            A shared frontend for curriculum browsing, student engineering
            projects, substitute lesson plans, and authorized IoT network
            visibility.
          </p>

          <div className="actions">
            <a className="primary-link" href={curriculum_url}>
              Open Curriculum Browser
            </a>
            <a className="primary-link dragonball-home-link" href="/#/dragonball">
              Enter DragonBall
            </a>
          </div>

          <p className="dev-note">
            DEV frontend running from <code>~/Documents/CTAE/cloudflare</code>
          </p>
        </div>

        <aside
          className="logo-float-card"
          aria-label="Engineering Dragons logo"
        >
          <img
            src={production_image}
            alt="Engineering Dragons team logo"
            className="home-logo"
          />
        </aside>
      </section>
    </main>
  );
}
