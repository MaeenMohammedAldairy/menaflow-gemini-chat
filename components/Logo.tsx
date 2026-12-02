export default function Logo({ size = 34 }: { size?: number }) {
  return (
    <div
      className="grid place-items-center rounded-xl bg-gradient-to-br from-glow-400 to-mint-500 shadow-lg shadow-glow-600/30"
      style={{ width: size, height: size }}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" width={size * 0.62} height={size * 0.62} fill="none">
        <path
          d="M4 17V9.5C4 8.1 5.1 7 6.5 7S9 8.1 9 9.5V17M9 12.5c0-1.4 1.1-2.5 2.5-2.5S14 11.1 14 12.5V17M14 17V9.5C14 8.1 15.1 7 16.5 7S19 8.1 19 9.5V17"
          stroke="#08101e"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
