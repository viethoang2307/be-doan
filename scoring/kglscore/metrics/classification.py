"""
Classification metrics: accuracy, precision, recall, F1, AUC (binary & OvR), log loss,
balanced accuracy, Cohen's kappa, MCC (binary & multiclass), F2.

Robust to non-integer / non-contiguous labels via label→index mapping.
"""

from __future__ import annotations
import numpy as np
from typing import Union, Literal, Tuple, Dict


# -------------------------
# Helpers: shape & labeling
# -------------------------

def _to_1d(a: np.ndarray) -> np.ndarray:
    a = np.asarray(a)
    if a.ndim != 1:
        a = a.ravel()
    if a.size == 0:
        raise ValueError("Empty array.")
    return a

def _check_same_len(a: np.ndarray, b: np.ndarray) -> None:
    if a.shape[0] != b.shape[0]:
        raise ValueError(f"Length mismatch: {a.shape[0]} vs {b.shape[0]}")

def _encode_labels(y: np.ndarray) -> Tuple[np.ndarray, Dict[Union[int, str], int], np.ndarray]:
    """
    Map unique labels in y to indices 0..K-1, return (y_idx, mapping, classes)
    """
    classes = np.unique(y)
    mapping = {c: i for i, c in enumerate(classes)}
    y_idx = np.vectorize(mapping.get)(y)
    return y_idx.astype(int), mapping, classes


# -----------
# Core metrics
# -----------

def accuracy(y_true: np.ndarray, y_pred_labels: np.ndarray) -> float:
    y_true = _to_1d(y_true)
    y_pred_labels = _to_1d(y_pred_labels)
    _check_same_len(y_true, y_pred_labels)
    return float(np.mean(y_true == y_pred_labels))


def precision_recall_f1(
    y_true: np.ndarray,
    y_pred_labels: np.ndarray,
    metric: Literal["precision", "recall", "f1"] = "f1",
    average: Literal["micro", "macro", "weighted"] = "macro",
    *,
    labels: np.ndarray | None = None,
) -> float:
    """
    By default, follows sklearn convention: averages over labels present in y_true.
    You can pass an explicit `labels` array to control which classes are scored.
    """
    y_true = _to_1d(y_true)
    y_pred = _to_1d(y_pred_labels)
    _check_same_len(y_true, y_pred)

    # Classes to score
    if labels is None:
        classes = np.unique(y_true)  # sklearn default
    else:
        classes = np.asarray(labels)

    # Build per-class stats
    tp = np.zeros(classes.size, dtype=float)
    fp = np.zeros(classes.size, dtype=float)
    fn = np.zeros(classes.size, dtype=float)

    for i, c in enumerate(classes):
        tp[i] = np.sum((y_true == c) & (y_pred == c))
        fp[i] = np.sum((y_true != c) & (y_pred == c))
        fn[i] = np.sum((y_true == c) & (y_pred != c))

    if average == "micro":
        TP, FP, FN = tp.sum(), fp.sum(), fn.sum()
        if metric == "precision":
            return float(TP / (TP + FP)) if (TP + FP) > 0 else 0.0
        elif metric == "recall":
            return float(TP / (TP + FN)) if (TP + FN) > 0 else 0.0
        else:
            p = TP / (TP + FP) if (TP + FP) > 0 else 0.0
            r = TP / (TP + FN) if (TP + FN) > 0 else 0.0
            return float(0.0 if (p + r) == 0 else 2 * p * r / (p + r))

    # per-class scores
    with np.errstate(divide="ignore", invalid="ignore"):
        prec_c = np.where(tp + fp > 0, tp / (tp + fp), 0.0)
        rec_c  = np.where(tp + fn > 0, tp / (tp + fn), 0.0)
        if metric == "precision":
            scores = prec_c
        elif metric == "recall":
            scores = rec_c
        else:
            denom = prec_c + rec_c
            scores = np.where(denom > 0, 2 * prec_c * rec_c / denom, 0.0)

    if average == "macro":
        return float(np.mean(scores))
    else:  # weighted
        support = tp + fn  # per-class support from y_true
        if support.sum() == 0:
            return float(np.mean(scores))
        weights = support / support.sum()
        return float(np.sum(weights * scores))


# -----------
# ROC and AUC
# -----------

def _roc_curve_binary(y_true01: np.ndarray, scores: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
    """
    Build ROC curve (FPR, TPR) in descending score order, handling ties.
    y_true01 must be 0/1.
    """
    y = _to_1d(y_true01).astype(int)
    s = _to_1d(scores).astype(float)
    _check_same_len(y, s)

    pos = y.sum()
    neg = y.size - pos
    if pos == 0 or neg == 0:
        raise ValueError("ROC AUC is undefined with only one class present in y_true.")

    # Sort by score desc; stable sort to keep consistent tie handling
    order = np.lexsort((np.arange(s.size), -s))
    y = y[order]

    # Cumulative positives/negatives at each threshold
    tps = np.cumsum(y)
    fps = np.cumsum(1 - y)

    # Identify distinct thresholds (where score changes)
    # Build TPR/FPR only at distinct points
    distinct_idxs = np.where(np.diff(s[order], prepend=np.inf) != 0)[0]

    tpr = tps[distinct_idxs] / pos
    fpr = fps[distinct_idxs] / neg

    # Add (0,0) and (1,1) endpoints
    tpr = np.concatenate(([0.0], tpr, [1.0]))
    fpr = np.concatenate(([0.0], fpr, [1.0]))
    return fpr, tpr

def roc_auc_binary(y_true: np.ndarray, y_proba: np.ndarray) -> float:
    """
    Binary ROC AUC. y_proba is the probability/score for the positive class.
    Raises if y_true contains only one class (sklearn behavior).
    """
    # Map arbitrary labels to 0/1 where the "positive" is the greater label after encoding
    y_true = _to_1d(y_true)
    y_enc, mapping, classes = _encode_labels(y_true)
    if classes.size != 2:
        raise ValueError("roc_auc_binary requires exactly 2 classes in y_true.")
    # Choose positive = class index 1
    y01 = (y_enc == 1).astype(int)
    fpr, tpr = _roc_curve_binary(y01, _to_1d(y_proba))
    # Standard trapezoidal integration
    return float(np.trapz(tpr, fpr))

def roc_auc_ovr(y_true: np.ndarray, y_proba: np.ndarray) -> float:
    """
    One-vs-Rest ROC AUC for multiclass.
    y_proba: shape (n_samples, n_classes); columns correspond to classes in ascending order of np.unique(y_true)
    (or pass columns matching a provided `labels` ordering externally).
    """
    y_true = _to_1d(y_true)
    y_proba = np.asarray(y_proba)
    if y_proba.ndim != 2:
        raise ValueError("y_proba must be 2D for multiclass AUC.")
    y_enc, mapping, classes = _encode_labels(y_true)
    n_classes = classes.size
    if y_proba.shape[1] != n_classes:
        raise ValueError(f"y_proba has {y_proba.shape[1]} columns but y_true has {n_classes} classes.")

    aucs = []
    for c_idx in range(n_classes):
        y_bin = (y_enc == c_idx).astype(int)
        try:
            aucs.append(roc_auc_binary(y_bin, y_proba[:, c_idx]))
        except ValueError:
            # One-vs-rest slice may have 0 positives or 0 negatives -> undefined; follow sklearn: skip or raise.
            # We choose to return 0.5 for that class (uninformative) to avoid failure in pipelines.
            aucs.append(0.5)
    return float(np.mean(aucs))


# --------
# Log loss
# --------

def log_loss(y_true: np.ndarray, y_proba: np.ndarray, eps: float = 1e-15) -> float:
    """
    Binary:
        y_true in {0,1} (any label set permitted; will be encoded).
        y_proba: prob for positive class.
    Multiclass:
        y_proba: shape (n_samples, n_classes) with rows summing to 1 (we re-normalize minor drift).
        Columns correspond to classes in np.unique(y_true).
    """
    y_true = _to_1d(y_true)
    y_proba = np.asarray(y_proba, dtype=float)

    y_enc, mapping, classes = _encode_labels(y_true)
    n = y_enc.size

    if y_proba.ndim == 1:
        # Binary case: proba for positive class (class index 1 after encoding)
        if classes.size != 2:
            raise ValueError("Binary log_loss called with !=2 classes.")
        p = np.clip(y_proba, eps, 1 - eps)
        y01 = (y_enc == 1).astype(float)
        return float(-np.mean(y01 * np.log(p) + (1 - y01) * np.log(1 - p)))

    # Multiclass
    n_classes = classes.size
    if y_proba.shape[1] != n_classes:
        raise ValueError(f"y_proba has {y_proba.shape[1]} columns but y_true has {n_classes} classes.")

    # Row-wise renorm for small numeric drift; error if a row is all zero
    row_sums = y_proba.sum(axis=1, keepdims=True)
    if np.any(row_sums == 0):
        raise ValueError("At least one row in y_proba sums to 0.")
    probs = np.clip(y_proba / row_sums, eps, 1 - eps)

    # Pick the probability of the true class per row
    return float(-np.mean(np.log(probs[np.arange(n), y_enc])))


# -----------
# Extra scores
# -----------

def f2_score(
    y_true: np.ndarray,
    y_pred_labels: np.ndarray,
    average: Literal["micro", "macro", "weighted"] = "macro",
    *,
    labels: np.ndarray | None = None,
) -> float:
    y_true = _to_1d(y_true)
    y_pred = _to_1d(y_pred_labels)
    _check_same_len(y_true, y_pred)

    beta = 2.0
    beta_sq = beta ** 2
    # Reuse precision/recall computation
    # We'll compute per-class precision/recall explicitly to plug F_beta
    if labels is None:
        classes = np.unique(y_true)
    else:
        classes = np.asarray(labels)

    tp = np.zeros(classes.size, dtype=float)
    fp = np.zeros(classes.size, dtype=float)
    fn = np.zeros(classes.size, dtype=float)
    for i, c in enumerate(classes):
        tp[i] = np.sum((y_true == c) & (y_pred == c))
        fp[i] = np.sum((y_true != c) & (y_pred == c))
        fn[i] = np.sum((y_true == c) & (y_pred != c))

    if average == "micro":
        TP, FP, FN = tp.sum(), fp.sum(), fn.sum()
        p = TP / (TP + FP) if (TP + FP) > 0 else 0.0
        r = TP / (TP + FN) if (TP + FN) > 0 else 0.0
        denom = beta_sq * p + r
        return float(0.0 if denom == 0 else (1 + beta_sq) * p * r / denom)

    prec_c = np.where(tp + fp > 0, tp / (tp + fp), 0.0)
    rec_c  = np.where(tp + fn > 0, tp / (tp + fn), 0.0)
    denom = beta_sq * prec_c + rec_c
    scores = np.where(denom > 0, (1 + beta_sq) * prec_c * rec_c / denom, 0.0)

    if average == "macro":
        return float(np.mean(scores))
    else:
        support = tp + fn
        if support.sum() == 0:
            return float(np.mean(scores))
        weights = support / support.sum()
        return float(np.sum(weights * scores))


def balanced_accuracy(y_true: np.ndarray, y_pred_labels: np.ndarray) -> float:
    y_true = _to_1d(y_true)
    y_pred = _to_1d(y_pred_labels)
    _check_same_len(y_true, y_pred)
    classes = np.unique(y_true)
    recalls = []
    for c in classes:
        tp = np.sum((y_true == c) & (y_pred == c))
        fn = np.sum((y_true == c) & (y_pred != c))
        recalls.append(0.0 if (tp + fn) == 0 else tp / (tp + fn))
    return float(np.mean(recalls))


def cohens_kappa(y_true: np.ndarray, y_pred_labels: np.ndarray) -> float:
    y_true = _to_1d(y_true)
    y_pred = _to_1d(y_pred_labels)
    _check_same_len(y_true, y_pred)
    # Confusion matrix over labels in y_true ∪ y_pred (so we don't miss predicted only classes)
    all_classes = np.unique(np.concatenate([y_true, y_pred]))
    m = all_classes.size
    mapping = {c: i for i, c in enumerate(all_classes)}
    cm = np.zeros((m, m), dtype=float)
    for yt, yp in zip(y_true, y_pred):
        cm[mapping[yt], mapping[yp]] += 1.0

    n = cm.sum()
    if n == 0:
        return 0.0
    po = np.trace(cm) / n
    pe = np.sum((cm.sum(axis=1) / n) * (cm.sum(axis=0) / n))
    return float(1.0 if pe == 1.0 else (po - pe) / (1.0 - pe))


def matthews_correlation_coefficient(y_true: np.ndarray, y_pred_labels: np.ndarray) -> float:
    """
    MCC for binary OR multiclass (Gorodkin generalization).
    Falls back to 0.0 if denominator is 0.
    """
    y_true = _to_1d(y_true)
    y_pred = _to_1d(y_pred_labels)
    _check_same_len(y_true, y_pred)

    all_classes = np.unique(np.concatenate([y_true, y_pred]))
    m = all_classes.size
    mapping = {c: i for i, c in enumerate(all_classes)}
    cm = np.zeros((m, m), dtype=float)
    for yt, yp in zip(y_true, y_pred):
        cm[mapping[yt], mapping[yp]] += 1.0

    t_k = cm.sum(axis=1)  # true instances per class (rows)
    p_k = cm.sum(axis=0)  # predicted instances per class (cols)
    c = np.trace(cm)
    s = cm.sum()
    if s == 0:
        return 0.0

    num = c * s - np.sum(p_k * t_k)
    den = np.sqrt((s**2 - np.sum(p_k**2)) * (s**2 - np.sum(t_k**2)))
    if den == 0:
        return 0.0
    return float(num / den)
