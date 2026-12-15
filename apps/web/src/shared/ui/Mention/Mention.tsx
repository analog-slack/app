import { Link } from '../Link/Link';

export function Mention({ name, href }: { name: string; href: string }) {
  return (
    <Link href={href} className="rounded-md bg-primary/10 px-1 py-0.5">
      @{name}
    </Link>
  );
}
