import { getInitials } from "@/features/workspace/selectors";
import type { Member } from "@/features/workspace/types";
import { cn } from "@/lib/utils";

const COLORS = [
  "bg-primary/15 text-primary",
  "bg-chart-1/15 text-chart-1",
  "bg-chart-2/15 text-chart-2",
  "bg-chart-3/15 text-chart-3",
  "bg-chart-4/15 text-chart-4",
  "bg-chart-5/15 text-chart-5",
];

const SIZES = {
  sm: "size-6 text-[10px]",
  md: "size-8 text-xs",
  lg: "size-12 text-base",
};

type Props = {
  /** Either a member or just a name, for people who have since left the team. */
  member: Pick<Member, "name" | "avatarColor"> | null;
  fallbackName?: string;
  size?: keyof typeof SIZES;
  className?: string;
};

export function MemberAvatar({ member, fallbackName, size = "md", className }: Props) {
  const name = member?.name ?? fallbackName ?? "";
  const color = member ? COLORS[member.avatarColor % COLORS.length] : undefined;
  return (
    <span
      title={name || "Unassigned"}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold",
        SIZES[size],
        color ?? "bg-muted text-muted-foreground",
        className,
      )}
    >
      {name ? getInitials(name) : "–"}
    </span>
  );
}

export function AvatarStack({ members, max = 4 }: { members: ReadonlyArray<Member>; max?: number }) {
  const shown = members.slice(0, max);
  const extra = members.length - shown.length;
  if (members.length === 0) {
    return <span className="text-xs text-muted-foreground">No members yet</span>;
  }
  return (
    <span className="flex items-center">
      {shown.map((member) => (
        <MemberAvatar
          key={member.id}
          member={member}
          size="sm"
          className="-ml-1.5 ring-2 ring-card first:ml-0"
        />
      ))}
      {extra > 0 && (
        <span className="-ml-1.5 inline-flex size-6 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground ring-2 ring-card">
          +{extra}
        </span>
      )}
    </span>
  );
}
