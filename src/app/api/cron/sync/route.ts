import { createRatesStore } from "@/lib/db/supabase";
import { runJob } from "@/lib/ingest/run-job";
import { JOB_ADAPTERS, jobsForGroup } from "@/lib/ingest/jobs";
import { okJson, errJson } from "@/lib/api/http";
import type { JobName, JobResult } from "@/lib/ingest/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = req.headers.get("authorization") ?? "";
  return header === `Bearer ${secret}`;
}

async function handle(req: Request) {
  try {
    return await handleInner(req);
  } catch (e) {
    console.error("[api] /api/cron/sync:", e);
    return errJson("internal_error", "Sync run failed.", 500);
  }
}

async function handleInner(req: Request) {
  if (!authorized(req)) {
    return errJson("unauthorized", "Invalid or missing cron secret.", 401);
  }

  const url = new URL(req.url);
  const groupRaw = url.searchParams.get("group") ?? "all";
  if (!["fast", "daily", "all"].includes(groupRaw)) {
    return errJson("bad_request", "group must be fast, daily or all.", 400);
  }

  const jobs = jobsForGroup(groupRaw as "fast" | "daily" | "all");
  const store = createRatesStore();

  // Jobs are independent — run them in parallel. Safe to repeat: upserts
  // are idempotent and history appends are timestamped, so close-together
  // runs cannot corrupt data. Each adapter is capped at 8s inside runJob.
  const results = await Promise.all(
    jobs.map(async (job): Promise<JobResult> => {
      try {
        return await runJob(job as JobName, JOB_ADAPTERS[job as JobName], store);
      } catch (e) {
        return {
          job: job as JobName,
          status: "failed",
          rates: [],
          activeSource: null,
          sourceRole: null,
          recordsUpdated: 0,
          errorMessage: e instanceof Error ? e.message : String(e),
          executionMs: 0,
        };
      }
    })
  );

  const summary = results.map((r) => ({
    job: r.job,
    status: r.status,
    recordsUpdated: r.recordsUpdated,
    activeSource: r.activeSource,
    sourceRole: r.sourceRole,
    executionMs: r.executionMs,
    errorMessage: r.errorMessage,
  }));

  return okJson({ group: groupRaw, jobs: summary }, new Date().toISOString());
}

export async function GET(req: Request) {
  return handle(req);
}

export async function POST(req: Request) {
  return handle(req);
}
