import { supabase } from "@/lib/supabase/client";
import FinalPlanner from "@/components/final/FinalPlanner";
import type { FinalExam } from "@/lib/final/types";

export const revalidate = 300;

type RelatedExam = {
  id: string;
  exam_date: string;
  start_time: string;
  end_time: string;
};

export default async function FinalPage() {
  const { data: session, error } = await supabase
    .from("final_exam_sessions")
    .select("id, academic_year, term, display_name, status, created_at, final_subjects ( id, course_code, course_name, year_level, final_exams ( id, exam_date, start_time, end_time ) )")
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !session) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-4">
        <div className="max-w-md rounded-3xl border border-zinc-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">✦</div>
          <h1 className="mt-4 text-xl font-black text-zinc-900">Final timetable unavailable</h1>
          <p className="mt-2 text-sm leading-6 text-zinc-500">
            There is no published final timetable right now. Please check again when the faculty publishes the exam schedule.
          </p>
        </div>
      </main>
    );
  }

  const rawSession = session as unknown as {
    id: string;
    display_name: string;
    final_subjects: {
      id: string;
      course_code: string;
      course_name: string;
      year_level: number | null;
      final_exams: RelatedExam | RelatedExam[] | null;
    }[] | null;
  };

  // Supabase can return a one-to-one relationship as an object and a
  // one-to-many relationship as an array. Normalize both shapes before mapping.
  const exams: FinalExam[] = (rawSession.final_subjects ?? []).flatMap((subject) => {
    const related = subject.final_exams;
    const subjectExams = Array.isArray(related) ? related : related ? [related] : [];

    return subjectExams.map((exam) => ({
      id: exam.id,
      subjectId: subject.id,
      courseCode: subject.course_code ?? "",
      // Canonicalize the legacy course label at the data boundary so every
      // UI surface and the exported timetable consistently show the new name.
      courseName: (() => {
        const name = subject.course_name ?? "Unnamed subject";
        return /societal\\s+issues?/i.test(name) || /community\\s+issues?/i.test(name)
          ? "Community Issues"
          : name;
      })(),
      yearLevel: subject.year_level ?? null,
      date: String(exam.exam_date).slice(0, 10),
      startTime: String(exam.start_time).slice(0, 5),
      endTime: String(exam.end_time).slice(0, 5),
    }));
  });

  exams.sort((a, b) =>
    a.date.localeCompare(b.date) ||
    a.startTime.localeCompare(b.startTime) ||
    a.courseName.localeCompare(b.courseName)
  );

  return (
    <FinalPlanner
      sessionId={rawSession.id}
      sessionName={rawSession.display_name}
      exams={exams}
    />
  );
}
