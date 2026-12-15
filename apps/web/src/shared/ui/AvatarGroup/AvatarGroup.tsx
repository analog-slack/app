import { Avatar, type AvatarProps } from '../Avatar/Avatar';

export function AvatarGroup({
  items,
  max = 4,
  label,
}: {
  items: (AvatarProps & { id: string })[];
  max?: number;
  label: string;
}) {
  return (
    <ul aria-label={label} className="inline-flex -space-x-2">
      {items.slice(0, max).map(({ id, ...person }) => (
        <li key={id} className="flex rounded-full ring-2 ring-card">
          <Avatar {...person} size="sm" />
        </li>
      ))}
      {items.length > max && (
        <li className="grid size-8 place-items-center rounded-full bg-muted text-xs font-medium ring-2 ring-card">
          +{items.length - max}
        </li>
      )}
    </ul>
  );
}
