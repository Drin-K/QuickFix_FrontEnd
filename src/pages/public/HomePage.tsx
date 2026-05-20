import { routePaths } from "@/routes/routePaths";
import { PublicLayout } from "@/layouts/PublicLayout";
import { useHomepageData } from "@/hooks/useHomepageData";
import "./homepage.css";

export const HomePage = () => {
  const { categories, providers, stats } = useHomepageData();

  return (
    <PublicLayout>
      <div className="hp">
        {/* ── Hero ── */}
        <section className="hp-hero">
          <div className="hp-container">
            <div className="hp-hero__body">
              <span className="hp-hero__tag">Marketplace for home services</span>
              <h1 className="hp-hero__title">
                Find skilled professionals <br />
                for your home repairs.
              </h1>
              <p className="hp-hero__desc">
                Browse services, compare verified providers, and book with confidence.
                No sign-up required to explore.
              </p>
              <div className="hp-hero__actions">
                <a className="hp-btn hp-btn--primary" href="#services">
                  Browse services
                </a>
                <a className="hp-btn hp-btn--outline" href={routePaths.login}>
                  Sign in to book
                </a>
              </div>
            </div>

            <div className="hp-hero__stats">
              {stats.map((s) => (
                <div key={s.label} className="hp-stat">
                  <strong className="hp-stat__value">{s.value}</strong>
                  <span className="hp-stat__label">{s.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Services ── */}
        <section className="hp-section" id="services">
          <div className="hp-container">
            <div className="hp-section__head">
              <h2>What needs fixing?</h2>
              <p>Choose a category to explore available services in your area.</p>
            </div>
            <div className="hp-cards-3">
              {categories.map((cat) => (
                <a key={cat.id} className="hp-card hp-card--service" href={routePaths.services}>
                  <span className="hp-card__icon">{cat.icon}</span>
                  <h3 className="hp-card__title">{cat.title}</h3>
                  <p className="hp-card__desc">{cat.description}</p>
                  <span className="hp-card__link">View services</span>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* ── How it works ── */}
        <section className="hp-section hp-section--tint">
          <div className="hp-container">
            <div className="hp-section__head">
              <h2>How it works</h2>
              <p>Three simple steps to get your repair done.</p>
            </div>
            <div className="hp-cards-3 hp-steps">
              <div className="hp-step">
                <span className="hp-step__num">01</span>
                <h3>Browse & compare</h3>
                <p>Explore service categories and compare providers by rating, location, and price.</p>
              </div>
              <div className="hp-step">
                <span className="hp-step__num">02</span>
                <h3>Send a request</h3>
                <p>Sign in and send a booking request with your preferred time and details.</p>
              </div>
              <div className="hp-step">
                <span className="hp-step__num">03</span>
                <h3>Get it fixed</h3>
                <p>The provider confirms and shows up. No hidden fees, no surprises.</p>
              </div>
            </div>
          </div>
        </section>

        {/* ── Providers ── */}
        <section className="hp-section">
          <div className="hp-container">
            <div className="hp-section__head">
              <h2>Featured providers</h2>
              <p>Top-rated professionals ready to help.</p>
            </div>
            <div className="hp-cards-3">
              {providers.map((p) => (
                <div key={p.name} className="hp-card hp-card--provider">
                  <div className="hp-card__avatar">{p.name.charAt(0)}</div>
                  <h3 className="hp-card__title">{p.name}</h3>
                  <span className="hp-card__meta">{p.specialty}</span>
                  <div className="hp-card__footer">
                    <span className="hp-card__rating">
                      <span className="hp-star">★</span> {p.rating}
                    </span>
                    <span className="hp-card__city">{p.city}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Testimonials ── */}
        <section className="hp-section hp-section--tint">
          <div className="hp-container">
            <div className="hp-section__head">
              <h2>What our users say</h2>
              <p>Real stories from people who used QuickFix.</p>
            </div>
            <div className="hp-cards-3">
              <figure className="hp-card hp-card--testimonial">
                <blockquote>
                  <p>"Booked an electrician through QuickFix. The whole process took less than five minutes, and the work was excellent."</p>
                </blockquote>
                <figcaption>
                  <strong>Donika G.</strong>
                  <span>Prishtine</span>
                </figcaption>
              </figure>
              <figure className="hp-card hp-card--testimonial">
                <blockquote>
                  <p>"I love being able to browse services before creating an account. Found a great plumber and fixed my leak the same day."</p>
                </blockquote>
                <figcaption>
                  <strong>Arsim B.</strong>
                  <span>Prizren</span>
                </figcaption>
              </figure>
              <figure className="hp-card hp-card--testimonial">
                <blockquote>
                  <p>"As someone who travels often, QuickFix helps me coordinate home repairs remotely. Reliable and transparent every time."</p>
                </blockquote>
                <figcaption>
                  <strong>Valon H.</strong>
                  <span>Ferizaj</span>
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="hp-section">
          <div className="hp-container">
            <div className="hp-cta">
              <div className="hp-cta__body">
                <h2>Ready to get started?</h2>
                <p>Join hundreds of homeowners who trust QuickFix for their home service needs.</p>
              </div>
              <a className="hp-btn hp-btn--primary hp-btn--lg" href={routePaths.register}>
                Create free account
              </a>
            </div>
          </div>
        </section>
      </div>
    </PublicLayout>
  );
};
