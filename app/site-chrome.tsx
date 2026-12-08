import Image from "next/image";
import Link from "next/link";

function Wordmark() {
  return (
    <Link className="wordmark" href="/" prefetch={false}>
      <Image className="brand-mark" src="/icon.svg" alt="" width={40} height={40} unoptimized />
      <span>Holiday Atlas</span>
    </Link>
  );
}

export function SiteHeader() {
  return <header className="masthead"><Wordmark /></header>;
}

export function SiteFooter() {
  return (
    <footer className="atlas-footer">
      <Wordmark />
      <nav className="footer-credits" aria-label="Atlas information">
        <Link href="/countries" prefetch={false}>Country index</Link>
        <Link href="/compare" prefetch={false}>Compare calendars</Link>
        <Link href="/planner" prefetch={false}>Working-hour planner</Link>
        <Link href="/saved" prefetch={false}>Saved calendars</Link>
        <Link href="/regional" prefetch={false}>Regional holidays</Link>
        <Link href="/markets" prefetch={false}>Exchange calendars</Link>
        <a href="https://github.com/vacanza/holidays">Holiday data <span aria-hidden="true">↗</span></a>
        <a href="https://science.nasa.gov/svs/blue-marble-a-seamless-image-mosaic-of-the-earth-wms/">Earth imagery <span aria-hidden="true">↗</span></a>
      </nav>
    </footer>
  );
}
