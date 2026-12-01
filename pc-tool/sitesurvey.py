"""
Site Survey PC tool (Windows).

Reads the SiteSurvey folder that Google Drive for Desktop syncs to your PC,
transcribes new recordings with Whisper (runs locally, free), and loads every
job into a local SQLite database that Claude can read.

Usage (from this folder):
    python sitesurvey.py import        # load / refresh all jobs into the database
    python sitesurvey.py transcribe    # transcribe audio that has no transcript yet
    python sitesurvey.py all           # transcribe, then import
    python sitesurvey.py status        # list jobs and pending transcripts

Settings come from config.json next to this file (copy config.example.json).
"""
from __future__ import annotations

import json
import sqlite3
import sys
from datetime import datetime, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
DEFAULTS = {
    # Where Google Drive for Desktop puts "My Drive". G: is the usual letter.
    "drive_folder": r"G:\My Drive\SiteSurvey",
    # Local database Claude reads.
    "database": r"C:\SiteSurvey\survey.db",
    # faster-whisper model: tiny, base, small, medium, large-v3, distil-large-v3, turbo
    "whisper_model": "large-v3-turbo",
    # "cuda" if you have an NVIDIA GPU, otherwise "cpu"
    "device": "auto",
    "language": "en",
}


def load_config() -> dict:
    cfg = dict(DEFAULTS)
    p = HERE / "config.json"
    if p.exists():
        cfg.update(json.loads(p.read_text(encoding="utf-8")))
    return cfg


SCHEMA = """
CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY, folder TEXT NOT NULL, client_name TEXT, client_phone TEXT, client_email TEXT,
  address TEXT, lat REAL, lng REAL, job_type TEXT, job_type_label TEXT, status TEXT, notes TEXT,
  created_at TEXT, updated_at TEXT, exported_at TEXT, imported_at TEXT, raw_json TEXT
);
CREATE TABLE IF NOT EXISTS areas (id TEXT PRIMARY KEY, job_id TEXT, name TEXT, notes TEXT);
CREATE TABLE IF NOT EXISTS answers (
  job_id TEXT, section TEXT, question_id TEXT, question TEXT, type TEXT, answer TEXT, note TEXT,
  PRIMARY KEY (job_id, question_id)
);
CREATE TABLE IF NOT EXISTS photos (
  id TEXT PRIMARY KEY, job_id TEXT, area TEXT, question TEXT, caption TEXT, taken_at TEXT,
  lat REAL, lng REAL, path TEXT
);
CREATE TABLE IF NOT EXISTS measurements (
  id TEXT PRIMARY KEY, job_id TEXT, area TEXT, question_id TEXT, label TEXT, kind TEXT,
  value_in REAL, display TEXT, method TEXT, confidence REAL, notes TEXT, created_at TEXT
);
CREATE TABLE IF NOT EXISTS recordings (
  id TEXT PRIMARY KEY, job_id TEXT, title TEXT, recorded_at TEXT, duration_ms INTEGER,
  audio_path TEXT, transcript TEXT, transcript_status TEXT
);
"""


def job_folders(root: Path):
    for d in sorted(root.iterdir()):
        if d.is_dir() and (d / "job.json").exists():
            yield d


def cmd_import(cfg: dict):
    root = Path(cfg["drive_folder"])
    db_path = Path(cfg["database"])
    db_path.parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(db_path)
    con.executescript(SCHEMA)
    now = datetime.now(timezone.utc).isoformat()
    n = 0
    for folder in job_folders(root):
        data = json.loads((folder / "job.json").read_text(encoding="utf-8"))
        j = data["job"]
        jid = j["id"]
        for t in ("areas", "answers", "photos", "measurements", "recordings"):
            con.execute(f"DELETE FROM {t} WHERE job_id = ?", (jid,))
        con.execute(
            "INSERT OR REPLACE INTO jobs VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (jid, str(folder), j.get("clientName"), j.get("clientPhone"), j.get("clientEmail"), j.get("address"),
             j.get("lat"), j.get("lng"), j.get("jobType"), j.get("jobTypeLabel"), j.get("status"), j.get("notes"),
             j.get("createdAt"), j.get("updatedAt"), data.get("exportedAt"), now, json.dumps(data)),
        )
        for a in data.get("areas", []):
            con.execute("INSERT OR REPLACE INTO areas VALUES (?,?,?,?)", (a["id"], jid, a["name"], a.get("notes")))
        for s in data.get("survey", []):
            for q in s["questions"]:
                ans = q.get("answer")
                if ans is None and not q.get("note"):
                    continue
                con.execute("INSERT OR REPLACE INTO answers VALUES (?,?,?,?,?,?,?)",
                            (jid, s["section"], q["id"], q["text"], q["type"],
                             json.dumps(ans) if isinstance(ans, list) else ans, q.get("note")))
        for p in data.get("photos", []):
            con.execute("INSERT OR REPLACE INTO photos VALUES (?,?,?,?,?,?,?,?,?)",
                        (p["id"], jid, p.get("area"), p.get("question"), p.get("caption"), p.get("takenAt"),
                         p.get("lat"), p.get("lng"), str(folder / p["file"])))
        for m in data.get("measurements", []):
            con.execute("INSERT OR REPLACE INTO measurements VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
                        (m["id"], jid, m.get("area"), m.get("questionId"), m["label"], m["kind"], m["valueIn"],
                         m.get("display"), m["method"], m.get("confidence"), m.get("notes"), m.get("createdAt")))
        for r in data.get("recordings", []):
            tpath = folder / r["transcriptFile"]
            transcript = r.get("transcript") or (tpath.read_text(encoding="utf-8").strip() if tpath.exists() else "")
            con.execute("INSERT OR REPLACE INTO recordings VALUES (?,?,?,?,?,?,?,?)",
                        (r["id"], jid, r.get("title"), r.get("recordedAt"), r.get("durationMs"),
                         str(folder / r["audioFile"]) if r.get("audioFile") else None, transcript,
                         r.get("transcriptStatus")))
        n += 1
    con.commit()
    con.close()
    print(f"Imported {n} job(s) into {db_path}")


def pending_audio(root: Path):
    for folder in job_folders(root):
        for audio in sorted((folder / "audio").glob("*.m4a")) if (folder / "audio").exists() else []:
            t = folder / "transcripts" / f"{audio.stem}.txt"
            # The phone creates an empty placeholder; only fill empty or missing ones.
            if not t.exists() or t.stat().st_size == 0:
                yield folder, audio, t


def cmd_transcribe(cfg: dict):
    todo = list(pending_audio(Path(cfg["drive_folder"])))
    if not todo:
        print("Nothing to transcribe.")
        return
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        sys.exit("faster-whisper is not installed. Run: pip install -r requirements.txt")
    print(f"Loading Whisper model {cfg['whisper_model']} ...")
    model = WhisperModel(cfg["whisper_model"], device=cfg["device"], compute_type="auto")
    for folder, audio, out in todo:
        print(f"Transcribing {folder.name} / {audio.name} ...")
        segments, info = model.transcribe(str(audio), language=cfg.get("language") or None,
                                          vad_filter=True, beam_size=5)
        lines = []
        for seg in segments:
            m, s = divmod(int(seg.start), 60)
            lines.append(f"[{m:02d}:{s:02d}] {seg.text.strip()}")
        out.parent.mkdir(exist_ok=True)
        # Write in place (not delete + recreate) so Drive keeps the same file id the phone app owns.
        with open(out, "r+" if out.exists() else "w", encoding="utf-8") as f:
            f.seek(0)
            f.write("\n".join(lines) + "\n")
            f.truncate()
        print(f"  done ({len(lines)} segments, language {info.language} p={info.language_probability:.2f})")


def cmd_status(cfg: dict):
    root = Path(cfg["drive_folder"])
    if not root.exists():
        sys.exit(f"Drive folder not found: {root}  (set drive_folder in config.json)")
    pend = {}
    for folder, audio, _ in pending_audio(root):
        pend.setdefault(folder.name, []).append(audio.name)
    for folder in job_folders(root):
        p = pend.get(folder.name, [])
        print(f"{folder.name}" + (f"   ({len(p)} recording(s) to transcribe)" if p else ""))


def main():
    cfg = load_config()
    cmd = sys.argv[1] if len(sys.argv) > 1 else "status"
    if cmd == "import":
        cmd_import(cfg)
    elif cmd == "transcribe":
        cmd_transcribe(cfg)
    elif cmd == "all":
        cmd_transcribe(cfg)
        cmd_import(cfg)
    elif cmd == "status":
        cmd_status(cfg)
    else:
        print(__doc__)


if __name__ == "__main__":
    main()
