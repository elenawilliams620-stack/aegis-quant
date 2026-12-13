import DataStream from "@/components/DataStream";
import { Reveal } from "@/components/Reveal";

type Member = {
  name: string;
  role: string;
  bio: string;
  hue: string;
  initials: string;
};

const TEAM: Member[] = [
  {
    name: "Elena Marchetti",
    role: "Chief Executive",
    bio: "Fifteen years across systematic macro and prime brokerage. Built the risk desk that still governs the book.",
    hue: "#3a7bff",
    initials: "EM",
  },
  {
    name: "Idris Okonkwo",
    role: "Head of Research",
    bio: "Runs the factor library and the execution simulator. Publishes the methodology behind every strategy.",
    hue: "#00c49f",
    initials: "IO",
  },
  {
    name: "Mira Halvorsen",
    role: "Head of Wealth",
    bio: "Designs mandate structures and reporting for family offices. Believes a statement you can't audit is a story.",
    hue: "#5b6b8c",
    initials: "MH",
  },
];

function Portrait({
  hue,
  initials,
  children,
}: {
  hue: string;
  initials: string;
  children: React.ReactNode;
}) {
  return (
    <div className="portrait">
      <svg viewBox="0 0 200 250" role="presentation" focusable="false">
        <defs>
          <linearGradient id={`p-${initials}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={hue} stopOpacity="0.5" />
            <stop offset="100%" stopColor="#e0e8f0" stopOpacity="0.9" />
          </linearGradient>
        </defs>
        <rect width="200" height="250" fill={`url(#p-${initials})`} />
        <circle cx="100" cy="96" r="34" fill="#1a202c" opacity="0.14" />
        <path
          d="M40 250c0-38 27-64 60-64s60 26 60 64z"
          fill="#1a202c"
          opacity="0.14"
        />
        <text
          x="100"
          y="108"
          textAnchor="middle"
          fontFamily="var(--font-outfit), sans-serif"
          fontSize="26"
          fontWeight="600"
          fill="#1a202c"
          opacity="0.55"
        >
          {initials}
        </text>
      </svg>
      {children}
    </div>
  );
}

export function About() {
  return (
    <section
      id="about"
      className="section section--solid"
      aria-labelledby="about-title"
    >
      <div className="shell">
        <Reveal>
          <div className="eyebrow-row">
            <span className="eyebrow-rule" aria-hidden="true" />
            <p className="label">05 — About us</p>
          </div>
          <h2 id="about-title" className="h2">
            People who show the working.
          </h2>
          <p className="lede" style={{ marginTop: 16 }}>
            A small team, deliberately. Research, execution and client reporting
            sit in the same room, so a change to the model is visible to the
            people who answer for it.
          </p>
        </Reveal>

        <ul className="team">
          {TEAM.map((member, index) => (
            <Reveal as="li" key={member.name} delay={index * 80} className="member">
              <div className="member-body">
                <Portrait hue={member.hue} initials={member.initials}>
                  <DataStream count={300} speed={0.02} />
                </Portrait>
                <h3>{member.name}</h3>
                <p className="role">{member.role}</p>
                <p className="bio">{member.bio}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
