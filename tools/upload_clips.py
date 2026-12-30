"""Compress the clips listed in clips.csv and upload them to the VBF x Judo Video Library.

Put this file, clips.csv and "Upload clips.bat" in the folder that holds the clips.
Each clip becomes a 720p H.264 MP4 that starts playing at once. Clips already in the
library are skipped, so it is safe to run again after a failure. Originals are never changed.
Athlete photos in a "photos" folder beside this file, named by roster ID (JD001.webp), go up too.

  --replace      upload again even if the library already has the clip
  --details      save the match details only, without uploading any video
"""
import argparse
import csv
import hashlib
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path

import requests
from imageio_ffmpeg import get_ffmpeg_exe

HERE = Path(__file__).resolve().parent
DATA = Path(os.environ.get("LOCALAPPDATA", Path.home() / ".config")) / "vbf-judo-clips"
CONFIG = DATA / "upload.json"
DEFAULT_SITE = "https://vbf-judo-library.vercel.app"
MAX_KBPS = 3000            # about 1.35 GB per hour at most
MAX_BYTES = 5 * 1000**3    # R2's limit for a single upload is just under 5 GiB
REQUIRED = {"file", "event", "year", "athlete", "weight", "round", "opponent"}
FFMPEG = get_ffmpeg_exe()


class Problem(Exception):
    """A failure the person can act on; the message is shown as it is."""


def probe(path):
    """Read the length and format of a video from ffmpeg's own description of it."""
    text = subprocess.run([FFMPEG, "-hide_banner", "-i", str(path)], stdin=subprocess.DEVNULL,
                          capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
    length = re.search(r"Duration: (\d+):(\d+):([\d.]+)", text)
    video = re.search(r"Stream #.*Video: (\w+).*", text)
    if not length or not video:
        raise Problem("this is not a readable video file")
    size = re.search(r"\b(\d{2,5})x(\d{2,5})\b", video.group(0))
    audio = re.search(r"Stream #.*Audio: (\w+)", text)
    h, m, s = length.groups()
    return {
        "seconds": int(h) * 3600 + int(m) * 60 + float(s),
        "height": int(size.group(2)) if size else 0,
        "web_ready": video.group(1) == "h264" and "yuv420p" in video.group(0)
                     and (audio is None or audio.group(1) == "aac"),
    }


def compress(src, out):
    info = probe(src)
    kbps = src.stat().st_size * 8 / 1000 / max(info["seconds"], 1)
    if info["web_ready"] and 0 < info["height"] <= 720 and kbps <= MAX_KBPS:
        print("  Already small enough, so only preparing it for instant playback")
        options = ["-c", "copy"]
    else:
        print("  Compressing")
        options = ["-c:v", "libx264", "-preset", "medium", "-crf", "23", "-maxrate", f"{MAX_KBPS - 150}k",
                   "-bufsize", f"{MAX_KBPS * 2}k", "-vf", "scale=-2:'min(720,trunc(ih/2)*2)'",
                   "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k", "-ac", "2"]
    result = subprocess.run([FFMPEG, "-hide_banner", "-loglevel", "error", "-stats", "-y", "-i", str(src),
                             "-map", "0:v:0", "-map", "0:a:0?", *options, "-movflags", "+faststart", str(out)],
                            stdin=subprocess.DEVNULL)
    if result.returncode:
        raise Problem("ffmpeg could not convert this clip")
    seconds = probe(out)["seconds"]
    if abs(seconds - info["seconds"]) > 1:
        raise Problem(f"the converted clip is {seconds:.0f} s but the original is {info['seconds']:.0f} s")
    if out.stat().st_size >= MAX_BYTES:
        raise Problem("the converted clip is over 5 GB; split it into shorter parts")
    return seconds


class Library:
    def __init__(self, site, key):
        self.site, self.headers = site, {"Authorization": f"Bearer {key}"}

    def call(self, **body):
        for wait in (2, 5, 15, None):
            try:
                res = requests.post(f"{self.site}/api/ingest", json=body, headers=self.headers, timeout=60)
                if res.status_code < 500:
                    break
                error = f"the site answered with error {res.status_code}"
            except requests.RequestException as e:
                error = f"the site could not be reached ({type(e).__name__})"
            if wait is None:
                raise Problem(error)
            time.sleep(wait)
        if res.status_code == 401:
            CONFIG.unlink(missing_ok=True)
            sys.exit("The upload key was not accepted. Create a new one on the Staff page and run this again.")
        try:
            data = res.json()
        except ValueError:
            raise Problem(f"the site gave an unexpected answer ({res.status_code})") from None
        if not res.ok:
            raise Problem(data.get("error", f"error {res.status_code}"))
        return data


def send(row, path):
    """Upload the file, asking for a fresh link before each new attempt."""
    size, error = path.stat().st_size, ""
    for attempt in range(4):
        if attempt:
            print(f"  Upload interrupted ({error}). Trying again.")
            time.sleep(5 * 3 ** (attempt - 1))
        target = library.call(**row)
        try:
            with open(path, "rb") as f:
                res = requests.put(target["put_url"], data=f, headers={"Content-Type": "video/mp4"}, timeout=(30, 300))
            if res.ok:
                return target, size
            error = f"storage error {res.status_code}"
            if res.status_code == 403:
                raise Problem("the storage refused the upload; check the R2 keys saved in Vercel")
        except requests.RequestException as e:
            error = type(e).__name__
    raise Problem(f"the upload failed four times ({error})")


def send_photos(folder):
    """Upload new and changed athlete photos. Returns the names of those that failed."""
    photos = sorted(folder.glob("*.webp"))
    if not photos:
        return []
    print(f"\nAthlete photos: {len(photos)}", flush=True)
    failed, sent = [], 0
    for path in photos:
        try:
            data = path.read_bytes()
            photo = {"roster_id": path.stem.upper(), "fingerprint": hashlib.sha256(data).hexdigest()[:16]}
            target = library.call(action="photo", **photo)
            if target["has_photo"]:
                continue
            if not target["storage"]:
                raise Problem("photo storage is not connected to the site yet")
            for wait in (2, 5, None):
                try:
                    res = requests.put(target["put_url"], data=data, headers={"Content-Type": "image/webp"}, timeout=60)
                    if res.ok:
                        break
                    error = f"storage error {res.status_code}"
                except requests.RequestException as e:
                    error = type(e).__name__
                if wait is None:
                    raise Problem(error)
                time.sleep(wait)
            library.call(action="photo-complete", bytes=len(data), **photo)
            sent += 1
        except Problem as e:
            print(f"  {path.name} FAILED: {e}")
            failed.append(path.name)
    print(f"  {sent} uploaded, {len(photos) - sent - len(failed)} already there, {len(failed)} failed")
    return failed


def read_list(path):
    with open(path, newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        missing = REQUIRED - set(reader.fieldnames or [])
        if missing:
            sys.exit(f"{path.name} is missing these columns: {', '.join(sorted(missing))}")
        # Excel shows -57 as a number and drops the + from +78, so a bare number is refused by the site.
        return [{k: (v or "").strip() for k, v in row.items() if k} for row in reader if any(row.values())]


def settings():
    if CONFIG.exists():
        saved = json.loads(CONFIG.read_text())
        return saved["site"], saved["key"]
    site = os.environ.get("VBF_SITE", DEFAULT_SITE).rstrip("/")
    print(f"First run. Sign in at {site}/staff, press 'Create upload key' and paste the key here.")
    key = input("Upload key: ").strip()
    DATA.mkdir(parents=True, exist_ok=True)
    CONFIG.write_text(json.dumps({"site": site, "key": key}))
    return site, key


def main():
    global library
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(errors="replace")
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--replace", action="store_true")
    ap.add_argument("--details", action="store_true")
    ap.add_argument("--list", type=Path, default=HERE / "clips.csv")
    args = ap.parse_args()
    rows = read_list(args.list)
    library = Library(*settings())
    DATA.mkdir(parents=True, exist_ok=True)
    out = DATA / "upload.mp4"
    failed, done, skipped = send_photos(HERE / "photos"), 0, 0
    photos_failed = len(failed)
    for i, row in enumerate(rows, 1):
        name = row.pop("file")
        print(f"\n{i} of {len(rows)}: {name or row['athlete'] + ', ' + row['round']}", flush=True)
        try:
            match = library.call(**row)
            src = HERE / name
            if args.details or not name:
                print("  Details saved")
                done += 1
                continue
            if match["has_video"] and not args.replace:
                print("  Already in the library, skipped")
                skipped += 1
                continue
            if not match["storage"]:
                raise Problem("video storage is not connected to the site yet")
            if not src.is_file():
                raise Problem("this file is not in the folder")
            seconds = compress(src, out)
            print(f"  Uploading {out.stat().st_size / 1e6:.0f} MB (was {src.stat().st_size / 1e6:.0f} MB)", flush=True)
            target, size = send(row, out)
            library.call(action="complete", id=target["id"], key=target["key"], bytes=size, seconds=round(seconds, 1))
            print("  In the library")
            done += 1
        except Problem as e:
            print(f"  FAILED: {e}")
            failed.append(name or row["athlete"])
        finally:
            out.unlink(missing_ok=True)
    listed = {r["file"].lower() for r in read_list(args.list)}
    extra = sorted(p.name for p in HERE.glob("*.mp4") if p.name.lower() not in listed)
    print(f"\nFinished clips: {done} saved, {skipped} already there, {len(failed) - photos_failed} failed.")
    if failed:
        print("Failed: " + ", ".join(failed) + "\nRun this again to retry only what is missing.")
    if extra:
        print("Not in clips.csv, so not uploaded: " + ", ".join(extra))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
