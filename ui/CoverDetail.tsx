import type { CoverLook } from "../lib/covers";

// These ornaments belong to the frame. A tutor's own uploaded portrait is always unobstructed.
export function CoverDetail({ look }: { look: CoverLook }) {
  switch (look) {
    case "school":
      return (
        <div className="c-diagram" aria-hidden="true">
          <svg
            viewBox="0 0 156 128"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          >
            <path d="M17 105 136 105 136 19Z" />
            <path d="M117 105V86H136M42 87Q49 96 48 105" />
            <g fill="currentColor" stroke="none">
              <circle cx="17" cy="105" r="3.5" />
              <circle cx="136" cy="19" r="3.5" />
              <circle cx="136" cy="105" r="3.5" />
              <text x="72" y="121">
                a
              </text>
              <text x="142" y="67">
                b
              </text>
              <text x="64" y="57">
                c
              </text>
              <text x="51" y="98">
                α
              </text>
            </g>
          </svg>
        </div>
      );
    case "languages":
      return (
        <span className="c-stamp" aria-hidden="true">
          <svg
            viewBox="0 0 178 108"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            {[0, 1, 2, 3].map((n) => (
              <path
                key={n}
                d="M4 34C36 14 59 57 89 32"
                transform={"translate(0 " + n * 13 + ")"}
              />
            ))}
            <circle cx="124" cy="54" r="49" />
            <circle cx="124" cy="54" r="43" />
            <path d="m96 54 56 0" />
            <text
              x="124"
              y="47"
              textAnchor="middle"
              fill="currentColor"
              stroke="none"
            >
              HELLO
            </text>
            <text
              x="124"
              y="74"
              textAnchor="middle"
              fill="currentColor"
              stroke="none"
            >
              LONDON
            </text>
          </svg>
        </span>
      );
    case "coding":
      return (
        <span className="c-terminal" aria-hidden="true">
          <i />
          <i />
          <i /> <b>main.py</b>
          <span>&gt;_</span>
        </span>
      );
    case "primary":
      return (
        <span className="c-abc" aria-hidden="true">
          <b>А</b>
          <b>Б</b>
          <b>В</b>
        </span>
      );
    case "exam":
      return (
        <span className="c-tick" aria-hidden="true">
          <svg
            viewBox="0 0 120 100"
            stroke="currentColor"
            fill="none"
            strokeLinecap="round"
          >
            <path strokeWidth="7" d="M9 52 q17 7 32 34Q70 32 109 10" />
          </svg>
        </span>
      );
    case "chemistry":
      return (
        <span className="c-table" aria-hidden="true">
          <b>
            <small>1</small>H
          </b>
          <b>
            <small>8</small>O
          </b>
        </span>
      );
    case "creative":
      return (
        <span className="c-sun" aria-hidden="true">
          <svg
            viewBox="0 0 100 100"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            {Array.from({ length: 22 }, (_, i) => (
              <ellipse
                key={i}
                cx="50"
                cy="50"
                rx="46"
                ry="28"
                transform={"rotate(" + i * 8.18 + " 50 50)"}
              />
            ))}
          </svg>
        </span>
      );
    case "geography":
      return (
        <span className="c-compass" aria-hidden="true">
          <svg viewBox="0 0 120 120" stroke="currentColor" fill="none">
            <circle cx="60" cy="60" r="43" strokeDasharray="1 4.4" />
            <path d="M60 27 69 60 60 93 51 60Z" />
            <path d="M60 27 69 60 60 93Z" fill="currentColor" />
            <path d="M27 60H51M69 60H93" />
            <text
              x="60"
              y="13"
              textAnchor="middle"
              fill="currentColor"
              stroke="none"
            >
              N
            </text>
          </svg>
        </span>
      );
    case "biology":
      return (
        <span className="c-cells" aria-hidden="true">
          <svg
            viewBox="0 0 140 110"
            stroke="currentColor"
            fill="none"
            strokeWidth="1.4"
          >
            <path d="M25 20 53 12 77 37 60 64 26 59 10 41ZM60 64 82 94 113 83 123 51 99 32 77 37" />
            <circle cx="44" cy="38" r="9" />
            <circle cx="91" cy="61" r="12" />
            <circle cx="91" cy="61" r="8" strokeDasharray="2 2" />
            <circle cx="43" cy="38" r="4" fill="currentColor" />
          </svg>
        </span>
      );
    default:
      return null;
  }
}
