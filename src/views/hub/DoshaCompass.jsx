import { Flame, Leaf, Wind } from "lucide-react";

/**
 * Jewel-toned radial "Dosha Compass". Purely presentational — the numbers are
 * the user's real dosha percentages (from GET /profile/me).
 *
 * @param {{ vata: number, pitta: number, kapha: number }} props
 */
export function DoshaCompass({ vata, pitta, kapha }) {
  const total = vata + pitta + kapha || 1;
  const r = 90;
  const cx = 110;
  const cy = 110;

  const arc = (start, value, color) => {
    const frac = value / total;
    const startAngle = start * 2 * Math.PI - Math.PI / 2;
    const endAngle = (start + frac) * 2 * Math.PI - Math.PI / 2;
    const x1 = cx + r * Math.cos(startAngle);
    const y1 = cy + r * Math.sin(startAngle);
    const x2 = cx + r * Math.cos(endAngle);
    const y2 = cy + r * Math.sin(endAngle);
    const large = frac > 0.5 ? 1 : 0;
    return { d: `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`, color };
  };

  const vFrac = vata / total;
  const pFrac = pitta / total;
  const slices = [
    arc(0, vata, "url(#gradVata)"),
    arc(vFrac, pitta, "url(#gradPitta)"),
    arc(vFrac + pFrac, kapha, "url(#gradKapha)"),
  ];

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <svg
        viewBox="0 0 220 220"
        className="w-56 h-56 md:w-72 md:h-72"
        style={{ animation: "pf-glow 5s ease-in-out infinite" }}
      >
        <defs>
          <radialGradient id="gradVata" cx="50%" cy="50%" r="70%">
            <stop offset="0%" stopColor="#DBD4CC" />
            <stop offset="100%" stopColor="#6F6251" />
          </radialGradient>
          <radialGradient id="gradPitta" cx="50%" cy="50%" r="70%">
            <stop offset="0%" stopColor="#6F6251" />
            <stop offset="100%" stopColor="#474237" />
          </radialGradient>
          <radialGradient id="gradKapha" cx="50%" cy="50%" r="70%">
            <stop offset="0%" stopColor="#EDEAE5" />
            <stop offset="100%" stopColor="#DBD4CC" />
          </radialGradient>
        </defs>
        <circle cx={cx} cy={cy} r={r + 14} fill="none" stroke="rgba(219,212,204,0.12)" strokeWidth="1" />
        {slices.map((s, i) => (
          <path key={i} d={s.d} fill={s.color} opacity={0.85} stroke="rgba(0,0,0,0.35)" strokeWidth="0.5" />
        ))}
        <circle cx={cx} cy={cy} r={46} fill="#1F211C" stroke="rgba(219,212,204,0.35)" strokeWidth="1.5" />
        <text x={cx} y={cy - 4} textAnchor="middle" fill="#EDEAE5" fontSize="13" fontFamily="Cormorant Garamond, serif">
          Balance
        </text>
        <text x={cx} y={cy + 14} textAnchor="middle" fill="#DBD4CC" fontSize="11">
          {Math.round((kapha / total) * 100)}% steady
        </text>
      </svg>
      <div className="absolute bottom-0 flex gap-4 text-xs">
        <span className="flex items-center gap-1 text-[#DBD4CC]"><Wind className="w-3 h-3" /> Vata {vata}</span>
        <span className="flex items-center gap-1 text-[#EDEAE5]"><Flame className="w-3 h-3 text-[#A8977F]" /> Pitta {pitta}</span>
        <span className="flex items-center gap-1 text-[#EDEAE5]"><Leaf className="w-3 h-3" /> Kapha {kapha}</span>
      </div>
    </div>
  );
}
