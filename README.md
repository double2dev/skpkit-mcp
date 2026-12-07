# SKP Kit MCP Server (`@skpkit/mcp-server`)

Official **Model Context Protocol (MCP)** server for **[SKP Kit (`skpkit.com`)](https://skpkit.com)** — the independent SketchUp (`.skp` / `.skb`) version downgrader, 64-byte header inspector, and 14-workflow CAD/BIM/3D converter powered by **OpenSKP 1.8.0**.

> **Docs & Directory Page:** https://skpkit.com/mcp
> **Live Web Converter:** https://skpkit.com/
> **Free 64-Byte Version Checker:** https://skpkit.com/skp-version-checker

---

## Why Use SKP Kit MCP in Claude, Cursor, or Windsurf?

- **Zero-upload local `.skp`/`.skb` inspection**: Reads only the **first 64 bytes** of local SketchUp files (or scans an entire project folder) to detect exact SketchUp version (`2013–2026`), `VFF (2021–2026)` vs `Classic Stream`, and `.skb` crash backups in 0ms.
- **CAD / BIM / 3D workflow planning**: Recommends the exact export/import format for **Revit (IFC4)**, **SolidWorks / Fusion 360 (STEP AP214)**, **AutoCAD (DWG / DXF)**, **3D Printing (Binary STL)**, **Web / AR (GLB)**, **Blender (OBJ+MTL)**, or **Lumion / Twinmotion (DAE)** with honest geometric fidelity notes.
- **Live engine health check**: Queries `https://skpkit.com/api/health` for OpenSKP 1.8.0 worker status and queue depth.
- **Optional authenticated cloud conversion**: When `SKPKIT_SESSION_COOKIE` is provided, uploads files directly to Cloudflare R2 via presigned URLs, triggers conversion, and returns the signed download URL + model geometry stats (`faces`, `instances`, `layers`, `materials`).

---

## Quick Start (`stdio`)

### Option 1: Run via `npx` (recommended)

Add this to your MCP client configuration (`claude_desktop_config.json`, `.cursor/mcp.json`, or Windsurf `mcp_config.json`):

```json
{
  "mcpServers": {
    "skpkit": {
      "command": "npx",
      "args": ["-y", "@skpkit/mcp-server"]
    }
  }
}
```

### Option 2: Run from local source

```bash
cd mcp-server
npm install
npm run build
node dist/index.js
```

```json
{
  "mcpServers": {
    "skpkit": {
      "command": "node",
      "args": ["/absolute/path/to/skp/mcp-server/dist/index.js"],
      "env": {
        "SKPKIT_BASE_URL": "https://skpkit.com",
        "SKPKIT_SESSION_COOKIE": ""
      }
    }
  }
}
```

---

## Available Tools (6)

| Tool | Auth Required | Description |
| --- | --- | --- |
| `inspect_skp_header` | None (100% local) | Inspect a `.skp`/`.skb` file or scan a directory (reads first 64 bytes only). |
| `recommend_skp_workflow` | None | Recommend the right SKP Kit `task_type`, size limits, and tool URL for Revit, AutoCAD, SolidWorks, 3D printing, or SketchUp 2017 downgrade. |
| `check_engine_health` | None | Query live OpenSKP 1.8.0 engine status & queue depth at `skpkit.com/api/health`. |
| `get_format_specs` | None | Fetch format fidelity boundaries & pricing from `skpkit.com/llms-full.txt`. |
| `convert_skp_cloud` | Optional (`SKPKIT_SESSION_COOKIE`) | Upload & convert a local file via `skpkit.com` and poll for the signed download URL. |
| `get_conversion_job` | Optional (`SKPKIT_SESSION_COOKIE`) | Check job status, geometry inspector counts, or list your last 24h conversions. |

## Resources & Prompts

- **Resources**: `skpkit://formats` (JSON catalog of all 14 conversion tasks), `skpkit://llms-full` (Markdown specification).
- **Prompts**: `diagnose_sketchup_compatibility`, `plan_cad_bim_handoff`.

---

## Links & License

- **Website**: [https://skpkit.com](https://skpkit.com)
- **MCP Integration Page**: [https://skpkit.com/mcp](https://skpkit.com/mcp)
- **Downgrade SketchUp Files**: [https://skpkit.com/downgrade-sketchup-file](https://skpkit.com/downgrade-sketchup-file)
- **License**: MIT
