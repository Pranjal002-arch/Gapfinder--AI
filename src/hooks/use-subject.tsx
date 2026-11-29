import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { subjectsQuery, type Subject } from "@/lib/queries";

type Ctx = { subjects: Subject[]; subject: Subject | null; setSubjectId: (id: string) => void; loading: boolean };
const SubjectCtx = createContext<Ctx>({ subjects: [], subject: null, setSubjectId: () => {}, loading: true });
const KEY = "gapfinder.subject";

export function SubjectProvider({ children }: { children: ReactNode }) {
  const { data: subjects = [], isLoading } = useQuery(subjectsQuery());
  const [id, setId] = useState<string | null>(null);
  useEffect(() => { setId(localStorage.getItem(KEY)); }, []);
  const subject = subjects.find((s) => s.id === id) ?? subjects[0] ?? null;
  const setSubjectId = (v: string) => { localStorage.setItem(KEY, v); setId(v); };
  return <SubjectCtx.Provider value={{ subjects, subject, setSubjectId, loading: isLoading }}>{children}</SubjectCtx.Provider>;
}

export const useSubject = () => useContext(SubjectCtx);
