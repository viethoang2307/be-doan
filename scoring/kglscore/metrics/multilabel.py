"""
Multilabel classification metrics: exact match accuracy, hamming loss,
mean AUC (OvR per label), and mean average precision (mAP) per label.

Assumes y_true is binary (0/1 or bool), y_proba are real-valued scores/probabilities.
"""

from __future__ import annotations
import numpy as np
from typing import Optional
# If you keep the previous classification module:
# from .classification import roc_auc_binary

# Minimal local binary AUC (uses the same tie-safe, endpointed construction)
def _roc_auc_binary(y_true01: np.ndarray, scores: np.ndarray) -> float:
    y = np.asarray(y_true01).ravel().astype(int)
    s = np.asarray(scores).ravel().astype(float)
    if y.size != s.size:
        raise ValueError("y_true and scores must have the same length.")
    pos = y.sum()
    neg = y.size - pos
    if pos == 0 or neg == 0:
        raise ValueError("ROC AUC undefined with only one class present.")
    # stable sort by score desc
    order = np.lexsort((np.arange(s.size), -s))
    y = y[order]
    s = s[order]
    tps = np.cumsum(y)
    fps = np.cumsum(1 - y)
    # distinct thresholds (score changes)
    distinct = np.where(np.diff(s, prepend=np.inf) != 0)[0]
    tpr = tps[distinct] / pos
    fpr = fps[distinct] / neg
    # endpoints
    tpr = np.concatenate(([0.0], tpr, [1.0]))
    fpr = np.concatenate(([0.0], fpr, [1.0]))
    return float(np.trapz(tpr, fpr))


def _as_2d(a: np.ndarray, name: str) -> np.ndarray:
    a = np.asarray(a)
    if a.ndim != 2:
        raise ValueError(f"{name} must be 2D (n_samples x n_labels). Got shape {a.shape}.")
    if a.size == 0:
        raise ValueError(f"{name} is empty.")
    return a


def _binarize(a: np.ndarray, threshold: float) -> np.ndarray:
    if a.dtype == bool:
        return a
    return (a > threshold).astype(bool)


def exact_match_accuracy(
    y_true: np.ndarray,
    y_pred: np.ndarray,
    *,
    threshold: float = 0.5
) -> float:
    """Exact match accuracy: fraction of samples where *all* labels match."""
    y_true = _as_2d(y_true, "y_true")
    y_pred = _as_2d(y_pred, "y_pred")
    if y_true.shape != y_pred.shape:
        raise ValueError("y_true and y_pred must have the same shape.")
    y_true_b = _binarize(y_true, threshold)
    y_pred_b = _binarize(y_pred, threshold)
    matches = np.all(y_true_b == y_pred_b, axis=1)
    return float(np.mean(matches))


def hamming_loss(
    y_true: np.ndarray,
    y_pred: np.ndarray,
    *,
    threshold: float = 0.5
) -> float:
    """Hamming loss: fraction of labels incorrectly predicted across all samples."""
    y_true = _as_2d(y_true, "y_true")
    y_pred = _as_2d(y_pred, "y_pred")
    if y_true.shape != y_pred.shape:
        raise ValueError("y_true and y_pred must have the same shape.")
    y_true_b = _binarize(y_true, threshold)
    y_pred_b = _binarize(y_pred, threshold)
    incorrect = np.not_equal(y_true_b, y_pred_b).sum()
    total = y_true_b.size
    return float(incorrect / total) if total > 0 else 0.0


def mean_auc(y_true: np.ndarray, y_proba: np.ndarray) -> float:
    """
    Mean ROC AUC across labels (OvR per label).
    Skips labels with only one class present in y_true[:, j].
    """
    y_true = _as_2d(y_true, "y_true")
    y_proba = _as_2d(y_proba, "y_proba")
    if y_true.shape != y_proba.shape:
        raise ValueError("y_true and y_proba must have the same shape.")
    n_labels = y_true.shape[1]
    aucs = []
    for j in range(n_labels):
        yj = np.asarray(y_true[:, j]).ravel().astype(int)
        pj = np.asarray(y_proba[:, j]).ravel().astype(float)
        if np.unique(yj).size < 2:
            continue
        try:
            aucs.append(_roc_auc_binary(yj, pj))
        except ValueError:
            # one-class edge; already checked, but keep guard
            continue
    return float(np.mean(aucs)) if aucs else 0.0


# ---- AP helpers (precision envelope, integrate over recall) ----

def _ap_from_pr(prec: np.ndarray, rec: np.ndarray) -> float:
    """
    AP with precision envelope (VOC/COCO style). `prec` and `rec` must be aligned
    in score-sorted order (no resorting by recall before envelope).
    """
    if prec.size == 0 or rec.size == 0:
        return 0.0
    mrec = np.concatenate(([0.0], rec, [1.0]))
    mprec = np.concatenate(([0.0], prec, [0.0]))
    # precision envelope
    for i in range(mprec.size - 2, -1, -1):
        if mprec[i] < mprec[i + 1]:
            mprec[i] = mprec[i + 1]
    # integrate where recall changes
    idx = np.where(mrec[1:] != mrec[:-1])[0]
    ap = np.sum((mrec[idx + 1] - mrec[idx]) * mprec[idx + 1])
    return float(ap)


def mean_average_precision(y_true: np.ndarray, y_proba: np.ndarray) -> float:
    """
    Mean Average Precision across labels.
    For each label j:
      - Sort samples by score desc
      - Build TP/FP cumulative, precision/recall
      - Apply precision envelope and integrate AP over recall
    Skips labels with only one class present.
    """
    y_true = _as_2d(y_true, "y_true")
    y_proba = _as_2d(y_proba, "y_proba")
    if y_true.shape != y_proba.shape:
        raise ValueError("y_true and y_proba must have the same shape.")

    n_labels = y_true.shape[1]
    aps = []
    for j in range(n_labels):
        yj = np.asarray(y_true[:, j]).ravel().astype(int)
        pj = np.asarray(y_proba[:, j]).ravel().astype(float)
        pos = yj.sum()
        if pos == 0 or pos == yj.size:
            # AP undefined/degenerate for this label; skip
            continue

        # Stable sort by score desc
        order = np.lexsort((np.arange(pj.size), -pj))
        y_sorted = yj[order]

        tp = np.cumsum(y_sorted)
        fp = np.cumsum(1 - y_sorted)

        prec = tp / np.maximum(tp + fp, 1e-12)
        rec = tp / pos

        aps.append(_ap_from_pr(prec, rec))

    return float(np.mean(aps)) if aps else 0.0
