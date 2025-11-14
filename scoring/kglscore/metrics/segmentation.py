"""
Segmentation metrics: IoU, Dice from Kaggle-style RLE masks.

Conventions:
- RLE uses 1-based start positions and column-major ordering (Kaggle default).
- If `shape=(H, W)` is provided, decode returns a 1D boolean mask of length H*W (column-major).
- If `shape` is None, decode returns 0-based flat indices (np.int64).
"""

from __future__ import annotations
import numpy as np
from typing import Union, List, Tuple, Optional


# -------------------------------
# RLE encode/decode (column-major)
# -------------------------------

def rle_decode(rle: Union[str, None], shape: Optional[Tuple[int, int]] = None) -> np.ndarray:
    """
    Decode a Kaggle-style RLE string.
    - If `shape` is None: returns 0-based flat indices (np.int64), column-major.
    - If `shape` is (H, W): returns a 1D boolean mask of length H*W (column-major).

    RLE format: "start_1 length_1 start_2 length_2 ..." with 1-based starts.
    """
    if rle is None or str(rle).strip() == "":
        if shape is None:
            return np.array([], dtype=np.int64)
        H, W = shape
        return np.zeros(H * W, dtype=bool)

    try:
        nums = np.asarray(list(map(int, str(rle).split())), dtype=np.int64)
    except Exception:
        # Malformed RLE → treat as empty
        if shape is None:
            return np.array([], dtype=np.int64)
        H, W = shape
        return np.zeros(H * W, dtype=bool)

    if nums.size % 2 != 0:
        # Odd length → malformed → treat as empty
        if shape is None:
            return np.array([], dtype=np.int64)
        H, W = shape
        return np.zeros(H * W, dtype=bool)

    starts = nums[0::2] - 1  # convert to 0-based
    lengths = nums[1::2]
    valid = (starts >= 0) & (lengths > 0)
    starts = starts[valid]
    lengths = lengths[valid]

    if shape is None:
        # Return 0-based flat indices
        idxs = []
        for s, l in zip(starts, lengths):
            idxs.append(np.arange(s, s + l, dtype=np.int64))
        return np.concatenate(idxs) if idxs else np.array([], dtype=np.int64)

    # Return 1D boolean mask of length H*W (column-major)
    H, W = shape
    N = H * W
    mask = np.zeros(N, dtype=bool)
    for s, l in zip(starts, lengths):
        end = s + l
        if s >= N:
            continue
        mask[s:min(end, N)] = True
    return mask


def rle_encode(mask_flat: np.ndarray) -> str:
    """
    Encode a 1D boolean mask (column-major) into Kaggle-style RLE string.
    mask_flat must be 1D of dtype=bool.
    """
    if mask_flat.dtype != bool:
        mask_flat = mask_flat.astype(bool)

    padded = np.pad(mask_flat.view(np.int8), (1, 1), mode="constant")
    changes = np.where(padded[1:] != padded[:-1])[0] + 1
    runs = []
    for i in range(0, len(changes), 2):
        start = changes[i]
        if i + 1 >= len(changes):
            break
        length = changes[i + 1] - start
        runs.extend((start, length))
    # Convert to 1-based starts as string
    runs[0::2] = [x for x in np.asarray(runs[0::2]) + 0]  # already 1-based from padding method
    # The padding-based method gives starts already aligned to 1-based indexing
    # (because 'changes' was computed after a left padding). Still, be explicit:
    runs = np.asarray(runs, dtype=np.int64)
    runs[0::2] = runs[0::2]  # 1-based
    return " ".join(map(str, runs.tolist()))


# -------------------------------
# Metrics on RLE (IoU, Dice)
# -------------------------------

def iou_from_rle(
    rle_a: Union[str, None],
    rle_b: Union[str, None],
    shape: Optional[Tuple[int, int]] = None,
    empty_policy: str = "one"
) -> float:
    """
    IoU between two masks given as RLE strings.
    - If `shape` is provided, uses boolean masks (fast).
    - If `shape` is None, operates on sets of indices (OK for small masks).

    empty_policy:
      "one"  -> IoU(∅,∅) = 1.0
      "zero" -> IoU(∅,∅) = 0.0
      "skip" -> returns np.nan for (∅,∅)
    """
    if shape is not None:
        A = rle_decode(rle_a, shape=shape)
        B = rle_decode(rle_b, shape=shape)
        a_sum = int(A.sum())
        b_sum = int(B.sum())
        if a_sum == 0 and b_sum == 0:
            return 1.0 if empty_policy == "one" else (0.0 if empty_policy == "zero" else float("nan"))
        if a_sum == 0 or b_sum == 0:
            return 0.0
        inter = int(np.logical_and(A, B).sum())
        union = a_sum + b_sum - inter
        return float(inter / union) if union > 0 else 0.0

    # No shape → sets of indices
    A = set(rle_decode(rle_a).tolist())
    B = set(rle_decode(rle_b).tolist())
    if not A and not B:
        return 1.0 if empty_policy == "one" else (0.0 if empty_policy == "zero" else float("nan"))
    if not A or not B:
        return 0.0
    inter = len(A & B)
    union = len(A | B)
    return float(inter / union) if union > 0 else 0.0


def dice_from_rle(
    rle_a: Union[str, None],
    rle_b: Union[str, None],
    shape: Optional[Tuple[int, int]] = None,
    empty_policy: str = "one"
) -> float:
    """
    Dice coefficient between two masks given as RLE strings.
    empty_policy:
      "one"  -> Dice(∅,∅) = 1.0
      "zero" -> Dice(∅,∅) = 0.0
      "skip" -> returns np.nan for (∅,∅)
    """
    if shape is not None:
        A = rle_decode(rle_a, shape=shape)
        B = rle_decode(rle_b, shape=shape)
        a_sum = int(A.sum())
        b_sum = int(B.sum())
        if a_sum == 0 and b_sum == 0:
            return 1.0 if empty_policy == "one" else (0.0 if empty_policy == "zero" else float("nan"))
        if a_sum == 0 or b_sum == 0:
            return 0.0
        inter = int(np.logical_and(A, B).sum())
        return float(2 * inter / (a_sum + b_sum)) if (a_sum + b_sum) > 0 else 0.0

    A = set(rle_decode(rle_a).tolist())
    B = set(rle_decode(rle_b).tolist())
    if not A and not B:
        return 1.0 if empty_policy == "one" else (0.0 if empty_policy == "zero" else float("nan"))
    if not A or not B:
        return 0.0
    inter = len(A & B)
    return float(2 * inter / (len(A) + len(B))) if (len(A) + len(B)) > 0 else 0.0


# ---------------------------------------
# Mean metrics over lists (per-image/class)
# ---------------------------------------

def mean_iou_from_rle(
    rle_list_a: List[Union[str, None]],
    rle_list_b: List[Union[str, None]],
    shape: Optional[Tuple[int, int]] = None,
    empty_policy: str = "one",
    skip_nan: bool = True
) -> float:
    """
    Mean IoU elementwise over two lists of RLEs.
    - If empty_policy="skip", images where both are empty contribute NaN and can be skipped.
    """
    if len(rle_list_a) != len(rle_list_b):
        raise ValueError("RLE lists must have same length")
    vals = [
        iou_from_rle(a, b, shape=shape, empty_policy=empty_policy)
        for a, b in zip(rle_list_a, rle_list_b)
    ]
    vals = np.asarray(vals, dtype=float)
    if skip_nan:
        vals = vals[~np.isnan(vals)]
    return float(np.mean(vals)) if vals.size else 0.0


def mean_dice_from_rle(
    rle_list_a: List[Union[str, None]],
    rle_list_b: List[Union[str, None]],
    shape: Optional[Tuple[int, int]] = None,
    empty_policy: str = "one",
    skip_nan: bool = True
) -> float:
    """
    Mean Dice elementwise over two lists of RLEs.
    """
    if len(rle_list_a) != len(rle_list_b):
        raise ValueError("RLE lists must have same length")
    vals = [
        dice_from_rle(a, b, shape=shape, empty_policy=empty_policy)
        for a, b in zip(rle_list_a, rle_list_b)
    ]
    vals = np.asarray(vals, dtype=float)
    if skip_nan:
        vals = vals[~np.isnan(vals)]
    return float(np.mean(vals)) if vals.size else 0.0


# -------------------------------
# Pixel accuracy (dense arrays)
# -------------------------------

def pixel_accuracy(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    """
    Pixel-wise accuracy for segmentation (dense arrays).
    Accepts:
      - boolean masks of same shape, or
      - integer label arrays (H, W) with same shape.
    """
    if y_true.shape != y_pred.shape:
        raise ValueError("y_true and y_pred must have same shape")
    return float(np.mean(y_true == y_pred))
