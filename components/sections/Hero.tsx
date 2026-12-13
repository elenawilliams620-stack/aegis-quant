import { Fragment } from "react";

const WORDS = ["Your", "Financial", "Future,"];

export function Hero() {
  return (
    <section
      id="top"
      className="hero"
      data-city-visible
      aria-labelledby="hero-title"
    >
      <div className="shell">
        <div className="hero-inner">
          <div className="hero-kicker">
            <span className="eyebrow-rule" aria-hidden="true" />
            <p className="label">Systematic wealth · Est. 2019</p>
          </div>

          <h1 id="hero-title" className="display hero-title">
            {WORDS.map((word, i) => (
              <Fragment key={word}>
                <span
                  className="word"
                  style={{ ["--i" as string]: i } as React.CSSProperties}
                >
                  {word}
                </span>{" "}
              </Fragment>
            ))}
            <span
              className="word word--accent"
              style={{ ["--i" as string]: WORDS.length } as React.CSSProperties}
            >
              Illuminated.
            </span>
          </h1>

          <p className="lede">
            Copy trading at execution speed, analysis you can audit, and wealth
            management that shows its work. One system of record for every
            position you hold.
          </p>

          <div className="hero-actions">
            <a className="btn btn--primary" href="#start">
              Start Investing
            </a>
            <a className="btn btn--ghost" href="#insights">
              View Insights
            </a>
          </div>

          <dl className="hero-meta">
            <div>
              <dt>Latency</dt>
              <dd className="mono-num">40ms</dd>
            </div>
            <div>
              <dt>Analysed daily</dt>
              <dd className="mono-num">$2.4B</dd>
            </div>
            <div>
              <dt>Uptime</dt>
              <dd className="mono-num">99.98%</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
