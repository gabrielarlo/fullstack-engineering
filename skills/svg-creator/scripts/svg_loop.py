#!/usr/bin/env python3
"""SVG feedback loop — render-view-fix cycle.

Commands:
  python3 svg_loop.py render <svg_file>
      Render SVG to a PNG preview. View it with the `read` tool.

  python3 svg_loop.py status [svg_file]
      Show the current iteration count and history.

  python3 svg_loop.py reset [svg_file]
      Clear iteration history for a fresh start.

Paths (all overridable by environment):
  SVG_LOOP_WORK_DIR    working SVG, preview PNG and state (default: system temp dir)
  SVG_LOOP_OUTPUT_DIR  delivered SVG + preview PNG        (default: ~/Downloads)

Requires cairosvg: python3 -m pip install cairosvg
This script never installs packages into your Python environment.
"""

import sys
import os
import json
import hashlib
import shutil
import tempfile
from pathlib import Path

WORK_DIR = Path(os.environ.get("SVG_LOOP_WORK_DIR", tempfile.gettempdir()))
OUTPUT_DIR = Path(os.environ.get("SVG_LOOP_OUTPUT_DIR", str(Path.home() / "Downloads")))
PREVIEW_PNG = WORK_DIR / "svg_preview.png"


def state_path(svg_file=None):
    # Key state by target SVG so concurrent tasks do not clobber each other.
    if svg_file:
        key = hashlib.md5(str(Path(svg_file).resolve()).encode()).hexdigest()[:12]
        return WORK_DIR / f".svg_loop_state_{key}.json"
    return WORK_DIR / ".svg_loop_state.json"


def ensure_cairosvg():
    try:
        import cairosvg
        return cairosvg
    except ImportError:
        print("ERROR: cairosvg is required to render SVG previews.")
        print("Install it with: python3 -m pip install cairosvg")
        print("This script does not install packages automatically.")
        sys.exit(1)


def load_state(svg_file=None):
    path = state_path(svg_file)
    if path.exists():
        with open(path) as f:
            return json.load(f)
    return {"iterations": 0, "history": [], "svg_file": None}


def save_state(state, svg_file=None):
    with open(state_path(svg_file), "w") as f:
        json.dump(state, f, indent=2)


def cmd_render(svg_file):
    cairosvg = ensure_cairosvg()

    if not os.path.exists(svg_file):
        print(f"ERROR: File not found: {svg_file}")
        sys.exit(1)

    with open(svg_file) as f:
        svg_content = f.read()

    if "<svg" not in svg_content:
        print("ERROR: File does not contain valid SVG.")
        sys.exit(1)

    try:
        cairosvg.svg2png(
            bytestring=svg_content.encode("utf-8"),
            write_to=str(PREVIEW_PNG),
            output_width=800,
        )
    except Exception as e:
        print(f"RENDER ERROR: {e}")
        print("Fix the SVG syntax and try again.")
        sys.exit(1)

    state = load_state(svg_file)
    state["iterations"] += 1
    state["svg_file"] = os.path.abspath(svg_file)
    state["history"].append({
        "iteration": state["iterations"],
        "file": os.path.abspath(svg_file),
        "size": len(svg_content),
    })
    save_state(state, svg_file)

    n = state["iterations"]
    print(f"{'='*50}")
    print(f"  RENDERED — Iteration #{n}")
    print(f"{'='*50}")
    print(f"  Preview: {PREVIEW_PNG}")
    print(f"  >>> VIEW the PNG with the read tool: {PREVIEW_PNG}")
    print(f"  >>> LOOK at the image. Assess what needs fixing.")
    print(f"  >>> Then edit the SVG and run 'render' again.")
    print(f"{'='*50}")


def cmd_finish(svg_file, output_name=None):
    state = load_state(svg_file)

    if state["iterations"] == 0:
        print("=" * 50)
        print("  BLOCKED — You never rendered and viewed this SVG!")
        print("  ")
        print("  Run this first:")
        print(f"    python3 svg_loop.py render {svg_file}")
        print("  Then view the PNG, fix issues, and try finish again.")
        print("=" * 50)
        sys.exit(1)

    if state["iterations"] < 2:
        print("=" * 50)
        print(f"  WARNING — Only {state['iterations']} render(s) done.")
        print("  Best results need 2+ render-view-fix cycles.")
        print("  Proceeding anyway, but quality may suffer.")
        print("=" * 50)

    if output_name is None:
        output_name = os.path.basename(svg_file)
    if not output_name.endswith(".svg"):
        output_name += ".svg"

    output_path = OUTPUT_DIR / output_name
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    shutil.copy2(svg_file, output_path)

    preview_name = output_name.replace(".svg", "_preview.png")
    preview_output = OUTPUT_DIR / preview_name
    if PREVIEW_PNG.exists():
        shutil.copy2(PREVIEW_PNG, preview_output)

    print(f"{'='*50}")
    print(f"  DELIVERED after {state['iterations']} iteration(s)")
    print(f"  SVG: {output_path}")
    print(f"  Preview: {preview_output}")
    print(f"{'='*50}")

    save_state({"iterations": 0, "history": [], "svg_file": None}, svg_file)


def cmd_status(svg_file=None):
    state = load_state(svg_file)
    print(f"Iterations: {state['iterations']}")
    print(f"Current file: {state.get('svg_file', 'None')}")
    if state["history"]:
        print("History:")
        for h in state["history"]:
            print(f"  #{h['iteration']}: {h['file']} ({h['size']} bytes)")


def cmd_reset(svg_file=None):
    save_state({"iterations": 0, "history": [], "svg_file": None}, svg_file)
    if PREVIEW_PNG.exists():
        os.remove(PREVIEW_PNG)
    print("State reset. Ready for new SVG.")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)

    cmd = sys.argv[1]
    WORK_DIR.mkdir(parents=True, exist_ok=True)

    if cmd == "render":
        if len(sys.argv) < 3:
            print("Usage: python3 svg_loop.py render <svg_file> [output_name.svg]")
            sys.exit(1)
        cmd_render(sys.argv[2])

    elif cmd == "finish":
        if len(sys.argv) < 3:
            print("Usage: python3 svg_loop.py finish <svg_file> [output_name.svg]")
            sys.exit(1)
        output_name = sys.argv[3] if len(sys.argv) > 3 else None
        cmd_finish(sys.argv[2], output_name)

    elif cmd == "status":
        cmd_status(sys.argv[2] if len(sys.argv) > 2 else None)

    elif cmd == "reset":
        cmd_reset(sys.argv[2] if len(sys.argv) > 2 else None)

    else:
        print(f"Unknown command: {cmd}")
        print("Commands: render, finish, status, reset")
        sys.exit(1)
