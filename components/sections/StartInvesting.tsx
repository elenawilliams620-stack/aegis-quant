import { Reveal } from "@/components/Reveal";

export function StartInvesting() {
  return (
    <section
      id="start"
      className="section section--solid"
      aria-labelledby="start-title"
    >
      <div className="shell">
        <Reveal>
          <div
            className="seal grid gap-5"
            style={{
              padding: "clamp(28px, 4vw, 52px)",
              background: "rgba(255,255,255,0.6)",
            }}
          >
            <div className="eyebrow-row" style={{ marginBottom: 0 }}>
              <span className="eyebrow-rule" aria-hidden="true" />
              <p className="label">06 — Open an account</p>
            </div>

            <h2 id="start-title" className="h2" style={{ maxWidth: "24ch" }}>
              Start with a mandate you can audit.
            </h2>

            <p className="lede">
              Minimum allocation $50,000. Onboarding takes two business days:
              identity verification, mandate selection, then a read-only window
              on the live book before capital moves.
            </p>

            <div className="hero-actions" style={{ marginBottom: 0, animation: "none" }}>
              <a className="btn btn--primary" href="mailto:desk@aegisquant.example">
                Request onboarding
              </a>
              <a className="btn btn--ghost" href="#insights">
                Review the data first
              </a>
            </div>

            <p className="label" style={{ letterSpacing: "0.1em" }}>
              Capital at risk · Past performance is not indicative of future
              results
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
