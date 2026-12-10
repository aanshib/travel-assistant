// Tripledger mark: a route that ends in a ledger tick, inside a pin-shaped drop.
export default function Logo({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path d="M16 2C9.4 2 4.5 7 4.5 13.4 4.5 21.6 16 30 16 30s11.5-8.4 11.5-16.6C27.5 7 22.6 2 16 2Z" fill="currentColor" />
      <path d="M10.2 14.2c2.2-3.2 4.2 1.4 6.3-1.2m0 0 1.6 2.6 4-5" fill="none" stroke="var(--logo-mark, #F4B03A)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
