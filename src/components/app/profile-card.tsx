import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { GraduationCap, Mail, Phone, School, IdCard, Pencil } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { profileQuery } from "@/lib/queries";
import { useSubject } from "@/hooks/use-subject";

export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "S";
}

export function AvatarBubble({ name, size = "size-10" }: { name: string; size?: string }) {
  return <div className={`${size} grid shrink-0 place-items-center rounded-full bg-brand font-display text-sm font-bold text-primary-foreground ring-2 ring-cyan/60`}>{initials(name)}</div>;
}

export function ProfilePopover() {
  const { data: p } = useQuery(profileQuery());
  const { subjects, subject, setSubjectId } = useSubject();
  const name = p?.full_name || "Student";
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" aria-label="My profile" className="grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl p-2 text-left transition hover:bg-sidebar-accent">
          <AvatarBubble name={name} />
          <div className="min-w-0"><div className="truncate text-sm font-semibold text-sidebar-accent-foreground">{name}</div><div className="truncate text-xs">{p?.course || p?.email}</div></div>
        </button>
      </PopoverTrigger>
      <PopoverContent side="right" align="end" className="w-80 overflow-hidden p-0">
        <div className="bg-hero p-5 text-white">
          <div className="flex items-center gap-3">
            <AvatarBubble name={name} size="size-14" />
            <div className="min-w-0"><div className="truncate font-display text-lg font-bold">{name}</div><div className="truncate text-xs opacity-80">{p?.year} {p?.course && `· ${p.course}`}</div></div>
          </div>
        </div>
        <div className="space-y-2 p-4 text-sm">
          {[[Mail, p?.email], [School, p?.institution], [IdCard, p?.roll_no], [Phone, p?.phone]].filter(([, v]) => v).map(([I, v], i) => {
            const Icon = I as typeof Mail;
            return <div key={i} className="flex items-center gap-2 text-muted-foreground"><Icon className="size-4 shrink-0 text-amber-700" /><span className="truncate text-foreground">{v as string}</span></div>;
          })}
          <div className="pt-2">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground"><GraduationCap className="size-3.5" /> Enrolled · {subjects.length}</div>
            <div className="flex flex-wrap gap-1.5">
              {subjects.map((s) => (
                <button key={s.id} type="button" onClick={() => setSubjectId(s.id)} className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${s.id === subject?.id ? "bg-brand text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-accent"}`}>
                  {s.name}{s.code && ` · ${s.code}`}
                </button>
              ))}
            </div>
          </div>
          <Link to="/profile" className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:underline"><Pencil className="size-3" /> Edit profile</Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
