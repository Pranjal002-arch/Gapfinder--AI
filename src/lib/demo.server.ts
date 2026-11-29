import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { reasonFor, statusFor } from "./mastery";

type DB = SupabaseClient<Database>;
type NoteRow = [unit: string, topic: string, body: string];

const BIG_DATA_NOTES: NoteRow[] = [
  ["Unit 1: Big Data Foundations", "The 5 Vs of Big Data", "Big data is described by five Vs. Volume is the huge amount of data generated every second. Velocity is the speed at which data arrives and must be processed, such as sensor streams. Variety means data comes structured, semi-structured (JSON, XML) and unstructured (text, images, video). Veracity is the trustworthiness and quality of data. Value is the useful insight extracted from data."],
  ["Unit 1: Big Data Foundations", "Distributed File Systems", "HDFS (Hadoop Distributed File System) stores files as large blocks, 128 MB by default, spread across DataNodes. The NameNode keeps the metadata: the file namespace and which DataNodes hold each block. Each block is replicated three times by default for fault tolerance. HDFS is optimised for write-once, read-many access and large sequential reads rather than low-latency random access."],
  ["Unit 2: Hadoop & MapReduce", "MapReduce Programming Model", "MapReduce splits a job into a Map phase and a Reduce phase. The mapper reads input records and emits intermediate key-value pairs. The shuffle and sort phase groups all values by key and sends each key to one reducer. The reducer aggregates values for each key, for example summing word counts. A combiner is an optional mini-reducer that runs on mapper output locally to cut network traffic."],
  ["Unit 2: Hadoop & MapReduce", "YARN Resource Management", "YARN (Yet Another Resource Negotiator) separates resource management from processing. The ResourceManager allocates cluster resources. A NodeManager runs on every worker and manages containers. Each application gets an ApplicationMaster that negotiates containers from the ResourceManager and tracks its tasks."],
  ["Unit 2: Hadoop & MapReduce", "Hadoop Streaming", "Hadoop Streaming lets mappers and reducers be written in any language that reads standard input and writes standard output, such as Python. A typical command passes -mapper mapper.py -reducer reducer.py -input /user/data -output /user/out. The output directory must not already exist, so it is deleted before rerunning a job."],
  ["Unit 3: NoSQL & Data Stores", "NoSQL Data Models", "NoSQL databases relax the fixed relational schema. Key-value stores such as Redis map keys to values. Document stores such as MongoDB keep JSON-like documents. Column-family stores such as Cassandra and HBase group columns into families for wide tables. Graph databases such as Neo4j store nodes and edges for connected data."],
  ["Unit 3: NoSQL & Data Stores", "CAP Theorem", "The CAP theorem states that a distributed data store can guarantee only two of three properties at the same time during a network partition: Consistency (every read gets the latest write), Availability (every request gets a response) and Partition tolerance. Since partitions happen, systems choose CP (like HBase) or AP (like Cassandra)."],
  ["Unit 4: Spark & Streaming", "Apache Spark RDDs", "Spark keeps data in memory using Resilient Distributed Datasets (RDDs). RDDs are immutable and partitioned across the cluster. Transformations like map and filter are lazy and build a lineage graph; actions like count and collect trigger execution. Lineage lets Spark recompute lost partitions instead of replicating data."],
  ["Unit 4: Spark & Streaming", "Stream Processing", "Stream processing handles unbounded data continuously. Spark Structured Streaming processes data in micro-batches. Apache Kafka is a distributed log where producers write to topics split into partitions and consumers read them in order using offsets. Windowing groups events by time, such as tumbling or sliding windows."],
  ["Unit 5: Analytics", "Data Visualization & Analytics", "Descriptive analytics explains what happened, predictive analytics forecasts what will happen and prescriptive analytics suggests actions. Hive provides SQL-like HiveQL queries over data in HDFS, converting them to batch jobs. Dashboards should highlight trends, outliers and comparisons clearly."],
];

const BIG_DATA_SCORES: (number | null)[][] = [
  [100, 50, 33, 50, 0, 67, 33, null, null, 100],
  [100, 75, 50, 100, 50, 67, 50, 33, null, 100],
];

const OS_NOTES: NoteRow[] = [
  ["Unit 1: Process Management", "Process States & PCB", "A process transitions through New, Ready, Running, Waiting, and Terminated states. The Process Control Block (PCB) stores process state, program counter, CPU registers, scheduling priority, and memory pointers so context switches can pause and resume execution cleanly."],
  ["Unit 1: Process Management", "CPU Scheduling Algorithms", "FCFS executes processes in arrival order and can suffer from the convoy effect. Shortest Job First (SJF) minimizes average waiting time but risks starvation. Round Robin assigns a fixed time quantum to guarantee fair response times in time-sharing systems."],
  ["Unit 2: Concurrency", "Mutexes & Semaphores", "Critical sections must satisfy mutual exclusion, progress, and bounded waiting. A binary semaphore or mutex protects shared data using atomic wait and signal operations, while counting semaphores track multiple identical resource instances."],
  ["Unit 2: Concurrency", "Deadlock & Banker's Algorithm", "Deadlock requires four Coffman conditions simultaneously: mutual exclusion, hold and wait, no preemption, and circular wait. Banker's algorithm avoids deadlock by checking whether granting a resource request leaves the system in a safe execution sequence."],
  ["Unit 3: Memory Management", "Paging & Page Tables", "Paging divides physical memory into fixed-size frames and logical memory into equal-size pages, eliminating external fragmentation. The Translation Lookaside Buffer (TLB) caches recent virtual-to-physical page translations to speed up address lookup."],
  ["Unit 3: Memory Management", "Page Replacement Policies", "When a page fault occurs on full memory, FIFO evicts the oldest loaded page (risking Belady's anomaly), Optimal evicts the page unused longest in the future, and LRU evicts the least recently used page based on temporal locality."],
  ["Unit 4: Storage & I/O", "File System Allocation", "Contiguous allocation enables fast sequential reads but suffers fragmentation. Linked allocation avoids external fragmentation using pointers per block. Indexed allocation places all block pointers in an index block (or Unix inode) for fast random access."],
  ["Unit 4: Storage & I/O", "Disk Scheduling", "Disk seek time dominates I/O latency. SSTF picks the closest cylinder request, SCAN (elevator) sweeps across the disk reversing at ends, and C-SCAN services requests in a single circular direction for uniform wait times."],
];

const OS_SCORES: (number | null)[][] = [
  [100, 50, 33, 0, 67, 50, null, 100],
  [100, 75, 67, 33, 100, 50, null, 100],
];

type SubjectSeedConfig = {
  name: string;
  code: string;
  area: string;
  daysAvailable: number;
  hoursPerDay: number;
  fileSlug: string;
  fileName: string;
  notes: NoteRow[];
  weights: number[];
  scores: (number | null)[][];
};

const DEMO_SUBJECTS: SubjectSeedConfig[] = [
  {
    name: "Big Data Analytics",
    code: "CS-402",
    area: "Computer Science",
    daysAvailable: 5,
    hoursPerDay: 2,
    fileSlug: "big-data-lecture-notes.txt",
    fileName: "Big Data Lecture Notes.txt",
    notes: BIG_DATA_NOTES,
    weights: [3, 4, 6, 2, 3, 4, 5, 3, 2, 1],
    scores: BIG_DATA_SCORES,
  },
  {
    name: "Operating Systems",
    code: "CS-301",
    area: "Computer Science",
    daysAvailable: 7,
    hoursPerDay: 1.5,
    fileSlug: "operating-systems-notes.txt",
    fileName: "Operating Systems Notes.txt",
    notes: OS_NOTES,
    weights: [3, 5, 4, 6, 4, 5, 2, 2],
    scores: OS_SCORES,
  },
];

async function seedSubjectDemo(db: DB, uid: string, subjectId: string, cfg: SubjectSeedConfig) {
  let { data: mat } = await db
    .from("materials")
    .select("id")
    .eq("subject_id", subjectId)
    .eq("name", cfg.fileName)
    .maybeSingle();

  if (!mat) {
    const text = cfg.notes.map(([u, t, b]) => `${u}\n${t}\n${b}`).join("\n\n");
    const path = `${uid}/${subjectId}/${cfg.fileSlug}`;
    await db.storage.from("materials").upload(path, new Blob([text], { type: "text/plain" }), { upsert: true });
    const inserted = await db
      .from("materials")
      .insert({
        user_id: uid,
        subject_id: subjectId,
        kind: "notes",
        name: cfg.fileName,
        storage_path: path,
        page_count: cfg.notes.length,
        status: "ready",
      })
      .select("id")
      .single();
    mat = inserted.data;
    if (!mat) return;
    await db.from("chunks").insert(
      cfg.notes.map(([u, t, b], i) => ({
        user_id: uid,
        subject_id: subjectId,
        material_id: mat!.id,
        page: i + 1,
        content: `${u} — ${t}. ${b}`,
      })),
    );
  }

  // Replace stale/untested demo topics and attempts cleanly while keeping user-uploaded materials intact
  await db.from("quiz_attempts").delete().eq("subject_id", subjectId);
  await db.from("topics").delete().eq("subject_id", subjectId);

  const { data: topics } = await db
    .from("topics")
    .insert(
      cfg.notes.map(([u, t], i) => ({
        user_id: uid,
        subject_id: subjectId,
        unit: u,
        name: t,
        position: i,
        exam_weight: cfg.weights[i] ?? 1,
        refs: [{ material_id: mat!.id, name: cfg.fileName, page: i + 1 }],
      })),
    )
    .select("id,name,position");
  if (!topics) return;
  topics.sort((a, b) => a.position - b.position);

  for (const [ai, row] of cfg.scores.entries()) {
    const ts = new Date(Date.now() - (cfg.scores.length - ai) * 2 * 86400000).toISOString();
    const graded = row.map((s, i) => ({ s, t: topics[i]! })).filter((x) => x.s !== null);
    const answers = graded.flatMap(({ s, t }) => {
      const n = s === 33 || s === 67 ? 3 : s === 75 ? 4 : 2;
      const right = Math.round(((s ?? 0) / 100) * n);
      return Array.from({ length: n }, (_, k) => ({ t, ok: k < right }));
    });
    const score = answers.filter((a) => a.ok).length;
    const { data: att } = await db
      .from("quiz_attempts")
      .insert({ user_id: uid, subject_id: subjectId, score, total: answers.length, created_at: ts })
      .select("id")
      .single();
    if (!att) continue;
    await db.from("quiz_answers").insert(
      answers.map((a) => ({
        user_id: uid,
        attempt_id: att.id,
        topic_id: a.t.id,
        topic_name: a.t.name,
        question: `Question on ${a.t.name}`,
        options: ["A", "B", "C", "D"],
        correct_index: 0,
        chosen_index: a.ok ? 0 : 1,
        is_correct: a.ok,
        explanation: "",
        citation: `${cfg.fileName}, p.${a.t.position + 1}`,
        created_at: ts,
      })),
    );
  }

  const last = cfg.scores[cfg.scores.length - 1]!;
  await Promise.all(
    topics.map((t, i) => {
      const s = last[i];
      if (s === null || s === undefined) return Promise.resolve();
      const n = s === 33 || s === 67 ? 3 : s === 75 ? 4 : 2;
      return db
        .from("topics")
        .update({ score: s, status: statusFor(s), reason: reasonFor(Math.round((s / 100) * n), n) })
        .eq("id", t.id);
    }),
  );
}

export async function ensureDemo(email: string, password: string) {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const { data: list, error: listError } = await db.auth.admin.listUsers({ page: 1, perPage: 200 });
  if (listError) throw new Error(listError.message || "Could not check the demo account");

  const existingUser = list?.users.find((u) => u.email === email);
  let uid = existingUser?.id;
  if (!uid) {
    const { data: created, error } = await db.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: "Pranjal Singh" },
    });
    if (error || !created.user) throw new Error("Could not prepare the demo account");
    uid = created.user.id;
  } else if (existingUser?.user_metadata?.full_name !== "Pranjal Singh") {
    await db.auth.admin.updateUserById(uid, {
      user_metadata: { ...existingUser?.user_metadata, full_name: "Pranjal Singh" },
    });
  }

  await db.from("profiles").upsert({
    id: uid,
    email,
    full_name: "Pranjal Singh",
    institution: "National Institute of Technology",
    course: "B.Tech Computer Science",
    year: "3rd Year",
    roll_no: "CS21B042",
    phone: "+91 98765 43210",
    bio: "Preparing for end-semester exams.",
  });

  const { data: existingSubjects } = await db.from("subjects").select("id,name").eq("user_id", uid);

  for (const cfg of DEMO_SUBJECTS) {
    let subjId = existingSubjects?.find((s) => s.name === cfg.name)?.id;
    if (!subjId) {
      const { data: createdSubj } = await db
        .from("subjects")
        .insert({
          user_id: uid,
          name: cfg.name,
          code: cfg.code,
          area: cfg.area,
          days_available: cfg.daysAvailable,
          hours_per_day: cfg.hoursPerDay,
        })
        .select("id")
        .single();
      subjId = createdSubj?.id;
    }
    if (!subjId) continue;

    // Seed if the subject has no scored topics yet so the demo heatmap & plan are never blank
    const { count: scoredCount } = await db
      .from("topics")
      .select("id", { count: "exact", head: true })
      .eq("subject_id", subjId)
      .not("score", "is", null);

    if (!scoredCount) {
      await seedSubjectDemo(db, uid, subjId, cfg);
    }
  }
}
