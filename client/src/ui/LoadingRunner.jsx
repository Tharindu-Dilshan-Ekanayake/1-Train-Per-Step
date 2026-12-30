/**
 * A skinny runner next to a big one, as the game goes: in flat SVG, moved by CSS alone, so
 * it keeps running while the game starts up.
 */
function Runner({ x, wide, skin, shirt, hair, children }) {
  const limb = 9 + wide * 13
  return (
    <g transform={`translate(${x} 0)`} stroke="#1b1b1f" strokeWidth="3" strokeLinejoin="round">
      <rect className="pp-run-leg pp-run-back" x={-limb / 2 + 3} y="96" width={limb} height="46" rx="3" fill="#2b3a66" />
      <rect className="pp-run-arm" x={-limb / 2 + 6 + wide * 12} y="54" width={limb} height="42" rx="3" fill={skin} />
      <rect className="pp-run-leg" x={-limb / 2 - 3} y="96" width={limb} height="46" rx="3" fill="#34457a" />
      <g className="pp-run-body">
        <path d={`M${-9 - wide * 26} 52h${18 + wide * 52}L${8 + wide * 8} 100H${-8 - wide * 8}z`} fill={shirt} />
        <rect x="-15" y="18" width="32" height="32" rx="4" fill={skin} />
        <path d="M-18 30V16c0-6 4-9 10-9h20c6 0 9 4 9 9v5H-4v9z" fill={hair} />
        <rect x="7" y="29" width="4" height="8" fill="#1b1b1f" stroke="none" />
      </g>
      <rect className="pp-run-arm pp-run-back" x={-limb / 2 - 4 - wide * 12} y="54" width={limb} height="42" rx="3" fill={skin} />
      {children}
    </g>
  )
}

export function LoadingRunner() {
  return (
    <svg viewBox="0 0 260 150" style={{ height: 'min(26vh, 190px)', overflow: 'visible' }} aria-hidden="true">
      <Runner x={62} wide={0} skin="#ffcf9a" shirt="#e33b45" hair="#6a3a1c" />
      <Runner x={186} wide={1} skin="#f0b98a" shirt="#17181f" hair="#e8742c" />
    </svg>
  )
}

export default LoadingRunner
