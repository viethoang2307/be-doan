#!/usr/bin/env python3
"""
Object detection metrics: mAP@0.5 and COCO mAP@[.5:.95].

Inputs (CSV):
- Predictions: image_id,PredictionString
    PredictionString is a space-delimited sequence:
        score x y w h class_id [score x y w h class_id]...
- Ground truth: image_id,xmin,ymin,xmax,ymax,label

Example:
    python od_metrics.py \
        --pred object_detection_sample_submission.csv \
        --gt   object_detection_expected_output.csv \
        --metric map --iou 0.5

    python od_metrics.py \
        --pred object_detection_sample_submission.csv \
        --gt   object_detection_expected_output.csv \
        --metric coco
"""

from __future__ import annotations
import argparse
import csv
from typing import Dict, List, Tuple, Any
import numpy as np
import sys
import math
from collections import defaultdict


# ----------------------------
# Parsing & geometry utilities
# ----------------------------

def parse_pred_string(s: str) -> List[Dict[str, Any]]:
    """
    Parse a PredictionString into a list of detection dicts:
        {"score": float, "xmin": float, "ymin": float, "xmax": float, "ymax": float, "cls": int}

    Rules:
    - Ignores segments with non-finite numbers
    - Skips boxes with non-positive width/height
    - Converts (x, y, w, h) to (xmin, ymin, xmax, ymax)
    """
    if not s or str(s).strip() == "":
        return []
    try:
        vals = list(map(float, str(s).split()))
    except Exception:
        return []
    if len(vals) % 6 != 0:
        return []

    dets: List[Dict[str, Any]] = []
    for i in range(0, len(vals), 6):
        score, x, y, w, h, cls = vals[i:i + 6]
        arr = np.array([score, x, y, w, h, cls], dtype=float)
        if not np.isfinite(arr).all():
            continue
        if w <= 0 or h <= 0:
            continue
        dets.append({
            "score": float(score),
            "xmin": float(x),
            "ymin": float(y),
            "xmax": float(x + w),
            "ymax": float(y + h),
            "cls": int(cls),
        })
    return dets


def iou(a: Dict[str, float], b: Dict[str, float]) -> float:
    """
    Intersection-over-Union for two axis-aligned boxes.
    Accepts dicts with keys xmin, ymin, xmax, ymax.

    Handles flipped/degenerate boxes by clamping min/max.
    Returns 0 if union is 0.
    """
    xmin1, ymin1 = min(a["xmin"], a["xmax"]), min(a["ymin"], a["ymax"])
    xmax1, ymax1 = max(a["xmin"], a["xmax"]), max(a["ymin"], a["ymax"])
    xmin2, ymin2 = min(b["xmin"], b["xmax"]), min(b["ymin"], b["ymax"])
    xmax2, ymax2 = max(b["xmin"], b["xmax"]), max(b["ymin"], b["ymax"])

    inter_w = max(0.0, min(xmax1, xmax2) - max(xmin1, xmin2))
    inter_h = max(0.0, min(ymax1, ymax2) - max(ymin1, ymin2))
    inter = inter_w * inter_h

    area1 = max(0.0, (xmax1 - xmin1)) * max(0.0, (ymax1 - ymin1))
    area2 = max(0.0, (xmax2 - xmin2)) * max(0.0, (ymax2 - ymin2))
    union = area1 + area2 - inter
    return float(inter / union) if union > 0 else 0.0


# ----------------------------
# AP/mAP computation
# ----------------------------

def ap_from_pr(prec: np.ndarray, rec: np.ndarray) -> float:
    """
    Continuous AP with precision envelope (VOC2010/COCO-style).

    Notes:
    - `prec` & `rec` must be aligned and in score-sorted order.
    - We add sentinel endpoints and compute a right-to-left
      monotone precision envelope before integration.
    """
    if prec.size == 0 or rec.size == 0:
        return 0.0

    mrec = np.concatenate(([0.0], rec, [1.0]))
    mprec = np.concatenate(([0.0], prec, [0.0]))

    # precision envelope
    for i in range(mprec.size - 2, -1, -1):
        if mprec[i] < mprec[i + 1]:
            mprec[i] = mprec[i + 1]

    # integrate over recall steps where recall changes
    idx = np.where(mrec[1:] != mrec[:-1])[0]
    ap = np.sum((mrec[idx + 1] - mrec[idx]) * mprec[idx + 1])
    return float(ap)


def eval_map(
    preds_by_img: Dict[str, List[Dict[str, Any]]],
    gts_by_img: Dict[str, List[Dict[str, Any]]],
    iou_thr: float = 0.5,
) -> Dict[str, Any]:
    """
    Evaluate per-class AP and overall mAP at a single IoU threshold.

    Args:
        preds_by_img: {image_id: [ {score,xmin,ymin,xmax,ymax,cls}, ... ]}
        gts_by_img   : {image_id: [ {xmin,ymin,xmax,ymax,cls}, ... ]}
        iou_thr     : IoU threshold (e.g., 0.5)

    Returns:
        {
          "overall_score": mAP,
          "per_class": {"<class_id>": AP, ...}
        }
    """
    # All classes observed in preds or gts
    all_classes = set()
    for dets in preds_by_img.values():
        all_classes.update(d["cls"] for d in dets)
    for dets in gts_by_img.values():
        all_classes.update(d["cls"] for d in dets)

    # Precompute GT per image per class and counts
    gts_per_img_cls: Dict[str, Dict[int, List[Dict[str, Any]]]] = {}
    n_gt_per_cls: Dict[int, int] = defaultdict(int)
    for img_id, gts in gts_by_img.items():
        per_cls: Dict[int, List[Dict[str, Any]]] = defaultdict(list)
        for g in gts:
            per_cls[int(g["cls"])].append(g)
            n_gt_per_cls[int(g["cls"])] += 1
        gts_per_img_cls[img_id] = per_cls

    # Gather predictions per class, sorted by score desc
    preds_per_cls: Dict[int, List[Tuple[str, Dict[str, Any]]]] = {c: [] for c in all_classes}
    for img_id, preds in preds_by_img.items():
        for p in preds:
            preds_per_cls[int(p["cls"])].append((img_id, p))
    for c in preds_per_cls:
        preds_per_cls[c].sort(key=lambda x: x[1]["score"], reverse=True)

    aps: Dict[int, float] = {}

    # Evaluate each class independently
    for c in all_classes:
        preds = preds_per_cls.get(c, [])
        n_gt = n_gt_per_cls.get(c, 0)
        if n_gt == 0:
            aps[c] = 0.0
            continue

        # Matched flags per image for GTs of class c
        matched = {
            img: np.zeros(len(gts_per_img_cls.get(img, {}).get(c, [])), dtype=bool)
            for img in gts_by_img.keys()
        }

        tp = np.zeros(len(preds), dtype=float)
        fp = np.zeros(len(preds), dtype=float)

        for k, (img_id, pred) in enumerate(preds):
            gts_c = gts_per_img_cls.get(img_id, {}).get(c, [])
            if not gts_c:
                fp[k] = 1.0
                continue

            best_iou = 0.0
            best_j = -1
            for j, gt in enumerate(gts_c):
                if matched[img_id][j]:
                    continue
                iou_val = iou(pred, gt)
                if iou_val > best_iou:
                    best_iou = iou_val
                    best_j = j

            if best_iou >= iou_thr and best_j >= 0:
                matched[img_id][best_j] = True
                tp[k] = 1.0
            else:
                fp[k] = 1.0

        # Precision-recall in score order (no resorting)
        tp_cum = np.cumsum(tp)
        fp_cum = np.cumsum(fp)
        prec = tp_cum / np.maximum(tp_cum + fp_cum, 1e-12)
        rec = tp_cum / float(n_gt)

        aps[c] = ap_from_pr(prec, rec)

    mean_ap = float(np.mean(list(aps.values()))) if aps else 0.0
    return {
        "overall_score": mean_ap,
        "per_class": {str(k): float(v) for k, v in aps.items()},
    }


def eval_coco_map(
    preds_by_img: Dict[str, List[Dict[str, Any]]],
    gts_by_img: Dict[str, List[Dict[str, Any]]],
) -> Dict[str, Any]:
    """
    Evaluate COCO-style mAP@[.5:.95] (averaged over IoU thresholds 0.50..0.95 step 0.05).
    Also returns AP50 and AP75 for convenience.
    """
    iou_thrs = np.arange(0.5, 1.0, 0.05)
    maps = []
    for thr in iou_thrs:
        maps.append(eval_map(preds_by_img, gts_by_img, iou_thr=float(thr))["overall_score"])
    ap50 = eval_map(preds_by_img, gts_by_img, iou_thr=0.5)["overall_score"]
    ap75 = eval_map(preds_by_img, gts_by_img, iou_thr=0.75)["overall_score"]
    return {
        "overall_score": float(np.mean(maps) if maps else 0.0),
        "ap50": float(ap50),
        "ap75": float(ap75),
    }


# ----------------------------
# CSV loaders (no pandas)
# ----------------------------

def load_predictions_csv(path: str) -> Dict[str, List[Dict[str, Any]]]:
    """
    Load predictions CSV with columns:
        image_id, PredictionString
    Returns dict {image_id: [detections...]}.
    """
    preds_by_img: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    with open(path, "r", newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        if "image_id" not in reader.fieldnames or "PredictionString" not in reader.fieldnames:
            raise ValueError("Predictions CSV must have columns: image_id, PredictionString")
        for row in reader:
            img_id = str(row["image_id"])
            dets = parse_pred_string(row.get("PredictionString", ""))
            if dets:
                preds_by_img[img_id].extend(dets)
            else:
                preds_by_img.setdefault(img_id, [])
    return preds_by_img


def load_ground_truth_csv(path: str) -> Dict[str, List[Dict[str, Any]]]:
    """
    Load ground truth CSV with columns:
        image_id, xmin, ymin, xmax, ymax, label
    Returns dict {image_id: [boxes...]}.

    Note:
    - `label` is coerced to int if possible; otherwise a ValueError is raised to
      prevent silent mismatches with integer class IDs in predictions.
    """
    gts_by_img: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    with open(path, "r", newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        needed = {"image_id", "xmin", "ymin", "xmax", "ymax", "label"}
        if not needed.issubset(set(reader.fieldnames or [])):
            raise ValueError(f"GT CSV must have columns: {', '.join(sorted(needed))}")
        for row in reader:
            try:
                lbl = row["label"]
                try:
                    cls = int(lbl)
                except Exception:
                    raise ValueError(f"Non-integer GT label '{lbl}' found; please convert labels to ints.")
                box = {
                    "xmin": float(row["xmin"]),
                    "ymin": float(row["ymin"]),
                    "xmax": float(row["xmax"]),
                    "ymax": float(row["ymax"]),
                    "cls": cls,
                }
                gts_by_img[str(row["image_id"])].append(box)
            except KeyError as e:
                raise ValueError(f"Missing required GT field: {e}")
            except Exception as e:
                raise ValueError(f"Error parsing GT row {row}: {e}")
    return gts_by_img


# ----------------------------
# Minimal CLI
# ----------------------------

def main(argv: List[str] | None = None) -> int:
    p = argparse.ArgumentParser(description="Object detection mAP evaluator")
    p.add_argument("--pred", required=True, help="Predictions CSV (image_id,PredictionString)")
    p.add_argument("--gt", required=True, help="Ground-truth CSV (image_id,xmin,ymin,xmax,ymax,label)")
    p.add_argument("--metric", choices=["map", "coco"], default="map",
                   help="'map' = mAP@IoU, 'coco' = mAP@[.5:.95]")
    p.add_argument("--iou", type=float, default=0.5, help="IoU threshold (for metric=map)")
    p.add_argument("--pretty", action="store_true", help="Pretty-print JSON-ish output")
    args = p.parse_args(argv)

    preds = load_predictions_csv(args.pred)
    gts = load_ground_truth_csv(args.gt)

    if args.metric == "map":
        if not (0.0 <= args.iou <= 1.0):
            print("IoU must be in [0,1].", file=sys.stderr)
            return 2
        result = eval_map(preds, gts, iou_thr=args.iou)
    else:
        result = eval_coco_map(preds, gts)

    if args.pretty:
        import json
        print(json.dumps(result, indent=2, sort_keys=True))
    else:
        print(result)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
