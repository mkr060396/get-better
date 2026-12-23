// -----------------------------------------------------------------------------
// SupportLinks: who to call when things are heavy
// -----------------------------------------------------------------------------
// Used in two places: always in Settings, and on the support card on Today. One
// component, so a phone number can never be right in one place and wrong in the
// other.
// -----------------------------------------------------------------------------
export function SupportLinks() {
  return (
    <ul className="mt-4 flex flex-col gap-3">
      <li>
        {/* tel: links open the phone dialer on Android */}
        <a href="tel:+4570201201" className="btn-secondary w-full justify-between">
          <span>Livslinien</span>
          <span className="text-muted">70 201 201</span>
        </a>
      </li>
      <li>
        <a
          href="https://www.livslinien.dk"
          target="_blank"
          rel="noopener noreferrer"
          className="btn-secondary w-full justify-between"
        >
          <span>livslinien.dk</span>
          <span className="text-muted" aria-hidden="true">
            ↗
          </span>
        </a>
      </li>
      <li>
        <a href="tel:112" className="btn-secondary w-full justify-between">
          <span>Emergency</span>
          <span className="text-muted">112</span>
        </a>
      </li>
    </ul>
  )
}
