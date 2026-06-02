import { Router } from "express";
import { spawn } from "node:child_process";
import path from "node:path";

const router = Router();

const ROOT = path.resolve(process.cwd(), "../..");

const PYTHON_SCRIPT = `
import sys, os, zipfile, io

root = sys.argv[1]
exclude_dirs = {'node_modules','dist','.git','.cache','build','attached_assets','__pycache__','.local'}
exclude_files = {'ClearLedger-local.zip','pnpm-debug.log'}
exclude_exts = ('.map',)

buf = io.BytesIO()
with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    for dirpath, dirs, files in os.walk(root):
        dirs[:] = [
            d for d in dirs
            if d not in exclude_dirs and not d.startswith('.replit-artifact')
        ]
        for f in files:
            if f in exclude_files: continue
            if any(f.endswith(e) for e in exclude_exts): continue
            abs_path = os.path.join(dirpath, f)
            rel_path = os.path.relpath(abs_path, root)
            z.write(abs_path, rel_path)

sys.stdout.buffer.write(buf.getvalue())
`;

router.get("/download/project-zip", (req, res) => {
  res.setHeader("Content-Type", "application/zip");
  res.setHeader("Content-Disposition", 'attachment; filename="ClearLedger-local.zip"');

  const py = spawn("python3", ["-c", PYTHON_SCRIPT, ROOT], {
    stdio: ["ignore", "pipe", "pipe"],
  });

  py.stderr.on("data", (chunk: Buffer) => {
    req.log.error({ msg: chunk.toString() }, "ZIP python error");
  });

  py.on("error", (err) => {
    req.log.error({ err }, "Failed to spawn python3");
    if (!res.headersSent) res.status(500).json({ error: "ZIP generation failed" });
  });

  py.on("close", (code) => {
    if (code !== 0 && !res.writableEnded) {
      req.log.error({ code }, "python3 exited with error");
    }
  });

  py.stdout.pipe(res);
});

export default router;
