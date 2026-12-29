import { Avatar } from "@/components/ui/avatar";
import type { PersonOption } from "@/app/(protected)/kudos/actions";

type PersonListProps = {
  id: string;
  label: string;
  people: PersonOption[];
  activeIndex: number;
  onPick(person: PersonOption): void;
  onHover(index: number): void;
  emptyText?: string;
  className?: string;
  style?: React.CSSProperties;
};

export function PersonList({ id, label, people, activeIndex, onPick, onHover, emptyText, className = "", style }: PersonListProps) {
  return (
    <div
      id={id}
      role="listbox"
      aria-label={label}
      style={style}
      onPointerDown={(event) => event.preventDefault()}
      className={`z-50 flex max-h-72 w-full max-w-[544px] flex-col overflow-y-auto rounded-lg border border-gold-line bg-panel p-1.5 text-white ${className}`}
    >
      {people.length === 0 && emptyText ? (
        <p role="status" className="px-3 py-3 text-sm font-bold text-white/70">
          {emptyText}
        </p>
      ) : null}
      {people.map((person, index) => (
        <div
          key={person.id}
          id={`${id}-${index}`}
          role="option"
          ref={index === activeIndex ? (row) => row?.scrollIntoView({ block: "nearest" }) : undefined}
          aria-selected={index === activeIndex}
          onClick={() => onPick(person)}
          onPointerEnter={() => onHover(index)}
          className={`flex cursor-pointer items-center gap-3 rounded px-2 py-2 ${index === activeIndex ? "bg-gold/20" : ""}`}
        >
          <Avatar name={person.name} src={person.avatarUrl} size={40} />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-base leading-6 font-bold tracking-[0.15px]">{person.name}</span>
            {person.departmentCode ? <span className="text-sm leading-5 font-bold text-[#999]">{person.departmentCode}</span> : null}
          </span>
        </div>
      ))}
    </div>
  );
}
