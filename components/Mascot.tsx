export default function Mascot() {
  return (
    <svg className="bot" viewBox="0 0 176 126" aria-hidden>
      <defs>
      <radialGradient id="g1" cx=".38" cy=".22" r=".95">
      <stop offset="0" stopColor="#ffb35c"/>
      <stop offset=".5" stopColor="#fb8427"/>
      <stop offset="1" stopColor="#d9560f"/>
      </radialGradient>
      </defs>
      <path d="M88 20V9" stroke="#d9560f" strokeWidth="5" strokeLinecap="round"/>
      <circle cx="88" cy="8" r="6.5" fill="#c0f03a"/>
      <rect x="22" y="18" width="132" height="122" rx="36" fill="url(#g1)"/>
      <rect x="35" y="31" width="106" height="66" rx="24" fill="#ffd9a8"/>
      <path d="M48 37h34" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".75"/>
      <g fill="#2a1512">
      <ellipse className="eye" cx="66" cy="62" rx="7" ry="9"/>
      <ellipse className="eye" cx="110" cy="62" rx="7" ry="9"/>
      </g>
      <circle cx="68.500" cy="58.500" r="2.500" fill="#fff"/>
      <circle cx="112.500" cy="58.500" r="2.500" fill="#fff"/>
      <path d="M79 73q9 9 18 0" fill="none" stroke="#2a1512" strokeWidth="4" strokeLinecap="round"/>
      <g fill="#ff9c7a" opacity=".8">
      <ellipse cx="51" cy="75" rx="7" ry="4.500"/>
      <ellipse cx="125" cy="75" rx="7" ry="4.500"/>
      </g>
      </svg>
  );
}
