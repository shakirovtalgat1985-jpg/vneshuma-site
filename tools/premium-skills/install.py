#!/usr/bin/env python3
"""Stage five pinned skill directories; never execute downloaded code."""
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import shutil
import stat
import tempfile
from urllib.request import urlopen
import zipfile

MAX_BYTES = 160 * 1024 * 1024
MAX_FILES = 12000
IGNORED = {".agents", ".claude", ".codex", ".git", ".github", "__pycache__", "node_modules"}
CONFIG = {"hooks.json", "settings.local.json", ".mcp.json"}

def get(row, path):
    assert re.fullmatch(r"[a-zA-Z0-9._-]+/[a-zA-Z0-9._-]+", row["repo"])
    assert re.fullmatch(r"[0-9a-f]{40}", row["commit"])
    url = f'https://codeload.github.com/{row["repo"]}/zip/{row["commit"]}'
    with urlopen(url, timeout=60) as response, path.open("wb") as target:
        for i in range(1 + MAX_BYTES // (1024 * 1024)):
            chunk = response.read(1024 * 1024)
            if not chunk:
                return
            if (i * 1024 * 1024 + len(chunk)) > MAX_BYTES:
                raise ValueError(f"{row['name']}: archive too large")
            target.write(chunk)

def remove_skill_hooks(data):
    if not data.startswith(b"---\n"):
        return data
    fields, body = data[4:].split(b"\n---\n", 1)
    fields = re.sub(rb"^hooks:[^\n]*\n(?:[ \t].*\n)*", b"", fields + b"\n", flags=re.M)
    return b"---\n" + fields.rstrip() + b"\n---\n" + body

def stage(row, source, target):
    with zipfile.ZipFile(source) as archive:
        if archive.comment != row["commit"].encode():
            raise ValueError(f"{row['name']}: archive revision mismatch")
        if len(archive.infolist()) > MAX_FILES:
            raise ValueError(f"{row['name']}: too many archive entries")
        root = archive.infolist()[0].filename.split("/", 1)[0]
        anchor = "/".join(filter(None, (root, row["prefix"]))) + "/"
        original = archive.read(anchor + "SKILL.md")
        if hashlib.sha256(original).hexdigest() != row["sha256"]:
            raise ValueError(f"{row['name']}: SKILL.md does not match the lock")
        total = count = 0
        for item in archive.infolist():
            if item.is_dir() or not item.filename.startswith(anchor):
                continue
            local = PurePosixPath(item.filename[len(anchor):])
            if not local.parts or local.is_absolute() or ".." in local.parts or "\\" in str(local):
                raise ValueError(f"{row['name']}: unsafe archive entry")
            if set(local.parts) & IGNORED or local.name in CONFIG:
                continue
            if row.get("allow_roots") and local.parts[0] not in row["allow_roots"]:
                continue
            mode = item.external_attr >> 16
            if stat.S_ISLNK(mode):
                raise ValueError(f"{row['name']}: unexpected symbolic link")
            total += item.file_size
            if total > MAX_BYTES:
                raise ValueError(f"{row['name']}: expanded archive too large")
            output = target.joinpath(*local.parts)
            output.parent.mkdir(parents=True, exist_ok=True)
            data = archive.read(item)
            if local.name == "SKILL.md":
                data = remove_skill_hooks(data)
            with output.open("xb") as file:
                file.write(data)
            if mode & 0o111:
                output.chmod(0o755)
            count += 1
        if not (target / "SKILL.md").is_file():
            raise ValueError(f"{row['name']}: missing staged SKILL.md")
        print(f'{row["name"]}: verified {count} files at {row["commit"]}')

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dest", type=Path, help="Explicit destination, e.g. .agents/skills")
    parser.add_argument("--apply", action="store_true", help="Copy only absent skill directories")
    parser.add_argument("--archives", type=Path, help="Read already-downloaded archives instead of network")
    args = parser.parse_args()
    if args.apply and args.dest is None:
        parser.error("--apply requires --dest")
    rows = json.loads(Path(__file__).with_name("locks.json").read_text())["skills"]
    with tempfile.TemporaryDirectory(prefix="vneshuma-skills-") as directory:
        work = Path(directory)
        for row in rows:
            if not re.fullmatch(r"[a-z][a-z0-9-]*", row["name"]):
                raise ValueError("Invalid skill name")
            filename = row["archive"] + ".zip"
            if args.archives is None:
                source = work / filename
                get(row, source)
            else:
                source = args.archives / filename
            stage(row, source, work / row["name"])
        if args.apply:
            args.dest.mkdir(parents=True, exist_ok=True)
            for row in rows:
                name = row["name"]
                target = args.dest / name
                if target.exists() or target.is_symlink():
                    print(f"{name}: existing directory left unchanged")
                    continue
                with tempfile.TemporaryDirectory(prefix=".staged-", dir=args.dest) as inner:
                    staged = Path(inner) / name
                    shutil.copytree(work / name, staged)
                    if target.exists() or target.is_symlink():
                        raise FileExistsError(target)
                    staged.rename(target)
                print(f"{name}: installed")

if __name__ == "__main__":
    main()
