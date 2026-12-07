#!/usr/bin/env node
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { SKPKIT_TASKS, recommendTasks } from './lib/catalog.js';
import { fetchJson, fetchText, getConfig } from './lib/client.js';
import { inspectLocalSkpFile, inspectSkpDirectory } from './lib/skpHeader.js';

const server = new McpServer({
  name: 'skpkit-mcp',
  version: '1.0.0',
});

// ---------------------------------------------------------------------------
// 1. Tool: inspect_skp_header (Zero-upload local 64-byte binary inspector)
// ---------------------------------------------------------------------------
server.tool(
  'inspect_skp_header',
  'Inspect a local SketchUp (.skp or .skb) file or scan a folder of SketchUp files by reading ONLY the first 64 bytes (zero cloud upload, 0ms latency). Detects exact SketchUp version (2013–2026), VFF vs Classic container, backup .skb status, and whether a v17 downgrade is required for older SketchUp versions.',
  {
    path: z.string().min(1).describe('Absolute or relative path to a local .skp/.skb file or a directory containing SketchUp files.'),
    max_files: z.number().int().min(1).max(100).default(25).describe('Maximum number of files to inspect when path is a directory.'),
  },
  async ({ path: targetPath, max_files }) => {
    const resolved = path.resolve(targetPath);
    const info = await stat(resolved);

    if (info.isDirectory()) {
      const reports = await inspectSkpDirectory(resolved, max_files);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                directory: resolved,
                count: reports.length,
                files: reports,
                web_tool: 'https://skpkit.com/skp-version-checker',
              },
              null,
              2
            ),
          },
        ],
      };
    }

    const report = await inspectLocalSkpFile(resolved);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              ...report,
              web_tool: 'https://skpkit.com/skp-version-checker',
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

// ---------------------------------------------------------------------------
// 2. Tool: recommend_skp_workflow (CAD / BIM / 3D / Downgrade planner)
// ---------------------------------------------------------------------------
server.tool(
  'recommend_skp_workflow',
  'Recommend the best SKP Kit conversion task, output format, size limits, and fidelity notes for a target CAD/BIM/3D software (e.g. Revit, AutoCAD, SolidWorks, Bambu Studio, Blender, Lumion, SketchUp 2017) or file extension.',
  {
    target_or_query: z
      .string()
      .min(1)
      .describe('Target application, format, or goal (e.g. "Revit", "AutoCAD DWG", "3D print STL", "SketchUp 2017", "recover .skb").'),
  },
  async ({ target_or_query }) => {
    const matches = recommendTasks(target_or_query);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              query: target_or_query,
              recommendations: matches,
              pricing_overview: {
                free_trial: '1st conversion free up to 50 MB (email OTP, no card)',
                anon_stl: 'SKP to STL <=15 MB free without login (1/day)',
                single_pass: '$3.90 one-time (up to 100 MB)',
                lifetime_pro: '$24.90 one-time (up to 150 MB, 15 priority jobs/day)',
                url: 'https://skpkit.com/pricing',
              },
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

// ---------------------------------------------------------------------------
// 3. Tool: check_engine_health (Live OpenSKP 1.8.0 worker status)
// ---------------------------------------------------------------------------
server.tool(
  'check_engine_health',
  'Check live availability, queue depth, median conversion duration, and 24-hour retention status of the SKP Kit OpenSKP 1.8.0 conversion engine at skpkit.com/api/health.',
  {},
  async () => {
    const cfg = getConfig();
    const health = await fetchJson<{
      online: boolean;
      engine: string;
      queued_count: number;
      median_duration_ms: number;
      heartbeat_age_sec: number | null;
      retention_hours: number;
    }>(`${cfg.baseUrl}/api/health`, { timeoutMs: cfg.timeoutMs });

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              base_url: cfg.baseUrl,
              ...health,
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

// ---------------------------------------------------------------------------
// 4. Tool: get_format_specs (Machine-readable docs & fidelity boundaries)
// ---------------------------------------------------------------------------
server.tool(
  'get_format_specs',
  'Retrieve SKP Kit supported formats, geometric fidelity boundaries, and pricing rules from skpkit.com/llms-full.txt (or built-in catalog).',
  {
    source: z
      .enum(['remote', 'catalog'])
      .default('remote')
      .describe('"remote" fetches live https://skpkit.com/llms-full.txt; "catalog" returns structured JSON of all 14 task_types.'),
  },
  async ({ source }) => {
    const cfg = getConfig();
    if (source === 'catalog') {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({ tasks: SKPKIT_TASKS }, null, 2),
          },
        ],
      };
    }

    try {
      const text = await fetchText(`${cfg.baseUrl}/llms-full.txt`, cfg.timeoutMs);
      return {
        content: [{ type: 'text', text }],
      };
    } catch {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({ fallback_catalog: SKPKIT_TASKS }, null, 2),
          },
        ],
      };
    }
  }
);

// ---------------------------------------------------------------------------
// 5. Tool: convert_skp_cloud (Authenticated 2-phase R2 upload + conversion)
// ---------------------------------------------------------------------------
const TASK_ENUM = z.enum([
  'downgrade_v17',
  'skb_to_skp',
  'skp_to_stl',
  'skp_to_glb',
  'skp_to_ifc',
  'skp_to_step',
  'skp_to_dxf',
  'skp_to_dwg',
  'skp_to_obj',
  'skp_to_dae',
  'stl_to_skp',
  'obj_to_skp',
  'dwg_to_skp',
  'dxf_to_skp',
]);

server.tool(
  'convert_skp_cloud',
  'Upload a local 3D/CAD file to SKP Kit (skpkit.com), run cloud conversion via OpenSKP 1.8.0, and poll until the signed download URL is ready. Requires SKPKIT_SESSION_COOKIE (obtained after signing in at skpkit.com). If no cookie is configured, returns the exact web tool URL.',
  {
    file_path: z.string().min(1).describe('Local path to the input .skp, .skb, .stl, .obj, .dwg, or .dxf file.'),
    task_type: TASK_ENUM.describe('Exact SKP Kit conversion task type.'),
    wait_for_completion: z
      .boolean()
      .default(true)
      .describe('If true, polls GET /api/jobs/:id up to 90s until completed or failed.'),
  },
  async ({ file_path, task_type, wait_for_completion }) => {
    const cfg = getConfig();
    const spec = SKPKIT_TASKS.find((t) => t.taskType === task_type);
    const resolved = path.resolve(file_path);
    const fileInfo = await stat(resolved);

    if (!cfg.sessionCookie) {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                status: 'auth_required',
                message:
                  'SKPKIT_SESSION_COOKIE is not configured. Sign in at skpkit.com (Email OTP) or use the web workbench directly.',
                recommended_web_url: spec?.url || 'https://skpkit.com/',
                file_name: path.basename(resolved),
                file_size_bytes: fileInfo.size,
                task_type,
              },
              null,
              2
            ),
          },
        ],
      };
    }

    let sourceVersion: string | undefined;
    if (/\.(skp|skb)$/i.test(resolved)) {
      try {
        const header = await inspectLocalSkpFile(resolved);
        if (header.rawVersion !== 'Unknown') {
          sourceVersion = header.majorYear;
        }
      } catch {
        // optional metadata
      }
    }

    // Step 1: Create job & obtain presigned R2 PUT URL
    const createRes = await fetchJson<{
      ok: boolean;
      job_id: string;
      upload_url: string;
      max_bytes: number;
    }>(`${cfg.baseUrl}/api/jobs/create`, {
      method: 'POST',
      sessionCookie: cfg.sessionCookie,
      timeoutMs: cfg.timeoutMs,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        task_type,
        source_filename: path.basename(resolved),
        source_size: fileInfo.size,
        source_version: sourceVersion,
        target_format: task_type,
      }),
    });

    // Step 2: Upload file directly to Cloudflare R2 presigned URL
    const fileBytes = await readFile(resolved);
    const putRes = await fetch(createRes.upload_url, {
      method: 'PUT',
      body: fileBytes,
    });
    if (!putRes.ok) {
      throw new Error(`R2 upload failed with HTTP ${putRes.status}`);
    }

    // Step 3: Confirm upload so pull-worker can claim the job
    await fetchJson<{ ok: boolean; status: string }>(
      `${cfg.baseUrl}/api/jobs/${createRes.job_id}/confirm`,
      {
        method: 'POST',
        sessionCookie: cfg.sessionCookie,
        timeoutMs: cfg.timeoutMs,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      }
    );

    if (!wait_for_completion) {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                job_id: createRes.job_id,
                status: 'queued',
                poll_with: 'get_conversion_job',
                my_files_url: 'https://skpkit.com/my-conversions',
              },
              null,
              2
            ),
          },
        ],
      };
    }

    // Step 4: Poll up to 90s
    const deadline = Date.now() + 90_000;
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 2500));
      const job = await fetchJson<Record<string, unknown>>(
        `${cfg.baseUrl}/api/jobs/${createRes.job_id}`,
        { sessionCookie: cfg.sessionCookie, timeoutMs: cfg.timeoutMs }
      );
      if (job.status === 'completed' || job.status === 'failed') {
        return {
          content: [{ type: 'text', text: JSON.stringify(job, null, 2) }],
        };
      }
    }

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              job_id: createRes.job_id,
              status: 'processing',
              message: 'Job is still processing. Call get_conversion_job with this job_id shortly.',
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

// ---------------------------------------------------------------------------
// 6. Tool: get_conversion_job (Poll single job or list last 24h jobs)
// ---------------------------------------------------------------------------
server.tool(
  'get_conversion_job',
  'Fetch status, model inspector stats (faces, instances, layers, materials), and 24-hour signed download URL for a specific job_id, or omit job_id to list your recent 24-hour jobs. Requires SKPKIT_SESSION_COOKIE.',
  {
    job_id: z.string().optional().describe('Optional conversion job UUID. Omit to list recent 24-hour jobs.'),
  },
  async ({ job_id }) => {
    const cfg = getConfig();
    if (!cfg.sessionCookie) {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                status: 'auth_required',
                message: 'SKPKIT_SESSION_COOKIE is required to inspect or list your cloud conversion jobs.',
                my_files_url: 'https://skpkit.com/my-conversions',
              },
              null,
              2
            ),
          },
        ],
      };
    }

    const endpoint = job_id
      ? `${cfg.baseUrl}/api/jobs/${encodeURIComponent(job_id)}`
      : `${cfg.baseUrl}/api/jobs/list`;

    const data = await fetchJson<unknown>(endpoint, {
      sessionCookie: cfg.sessionCookie,
      timeoutMs: cfg.timeoutMs,
    });

    return {
      content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
    };
  }
);

// ---------------------------------------------------------------------------
// MCP Resources
// ---------------------------------------------------------------------------
server.resource('formats', 'skpkit://formats', async (uri) => ({
  contents: [
    {
      uri: uri.href,
      mimeType: 'application/json',
      text: JSON.stringify(SKPKIT_TASKS, null, 2),
    },
  ],
}));

server.resource('llms-full', 'skpkit://llms-full', async (uri) => {
  const cfg = getConfig();
  let text: string;
  try {
    text = await fetchText(`${cfg.baseUrl}/llms-full.txt`, cfg.timeoutMs);
  } catch {
    text = JSON.stringify(SKPKIT_TASKS, null, 2);
  }
  return {
    contents: [
      {
        uri: uri.href,
        mimeType: 'text/markdown',
        text,
      },
    ],
  };
});

// ---------------------------------------------------------------------------
// MCP Prompts
// ---------------------------------------------------------------------------
server.prompt(
  'diagnose_sketchup_compatibility',
  'Inspect a local .skp or .skb file and explain whether it can open in older SketchUp versions (2017–2021) or needs downgrading.',
  {
    file_path: z.string().describe('Path to the .skp or .skb file'),
    target_sketchup_year: z.string().optional().describe('Target SketchUp version year, e.g. 2017, 2020'),
  },
  ({ file_path, target_sketchup_year }) => ({
    messages: [
      {
        role: 'user',
        content: {
          type: 'text',
          text: `Please call inspect_skp_header on "${file_path}". Explain the detected SketchUp version, VFF vs Classic container format, and whether it can open directly in ${target_sketchup_year || 'SketchUp 2017–2020'} or needs conversion via https://skpkit.com/downgrade-sketchup-file.`,
        },
      },
    ],
  })
);

server.prompt(
  'plan_cad_bim_handoff',
  'Plan a SketchUp to CAD/BIM/3D conversion workflow with exact format trade-offs.',
  {
    file_path: z.string().describe('Path to the local .skp file'),
    destination_app: z.string().describe('Destination software, e.g. Revit, AutoCAD, SolidWorks, Bambu Studio, Blender'),
  },
  ({ file_path, destination_app }) => ({
    messages: [
      {
        role: 'user',
        content: {
          type: 'text',
          text: `1. Call inspect_skp_header on "${file_path}".\n2. Call recommend_skp_workflow with "${destination_app}".\n3. Call check_engine_health to confirm live OpenSKP engine status.\n4. Summarize the recommended format, what geometry/materials are preserved, known limitations, and the direct SKP Kit tool link.`,
        },
      },
    ],
  })
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('SKP Kit MCP Server fatal error:', err);
  process.exit(1);
});
