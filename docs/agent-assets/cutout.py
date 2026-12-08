#!/usr/bin/env python3
"""Freistellen fuer die Szene. Ein Modell, ein Durchlauf, kein Zufall.

    python3 docs/agent-assets/cutout.py --jobs /tmp/cut-jobs.json --boxes /tmp/cut-boxes.json

jobs: [{"in": "/tmp/a.jpg", "out": "/tmp/cut/a.png"}]
boxes: {"<out>": {"left", "top", "width", "height"}}  Alpha-Bounding-Box
"""
import argparse
import json
import os
import sys

from PIL import Image
from rembg import new_session, remove


def alpha_box(image):
    alpha = image.getchannel("A")
    box = alpha.getbbox()
    if not box:
        return {"left": 0, "top": 0, "width": image.width, "height": image.height}
    left, top, right, bottom = box
    return {"left": left, "top": top, "width": right - left, "height": bottom - top}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--jobs", required=True)
    parser.add_argument("--boxes", required=True)
    options = parser.parse_args()

    with open(options.jobs, encoding="utf-8") as handle:
        jobs = json.load(handle)

    session = new_session("u2net")
    boxes = {}
    for job in jobs:
        source, target = job["in"], job["out"]
        if not os.path.exists(source):
            print(f"fehlt: {source}", file=sys.stderr)
            sys.exit(1)
        if os.path.exists(target) and os.path.getmtime(target) >= os.path.getmtime(source):
            image = Image.open(target).convert("RGBA")
        else:
            image = remove(Image.open(source).convert("RGB"), session=session, alpha_matting=False)
            os.makedirs(os.path.dirname(target), exist_ok=True)
            image.save(target)
        boxes[target] = alpha_box(image)
        print("cut", os.path.basename(target))

    with open(options.boxes, "w", encoding="utf-8") as handle:
        json.dump(boxes, handle, indent=1)
    print(f"{len(jobs)} freigestellt")


if __name__ == "__main__":
    main()
