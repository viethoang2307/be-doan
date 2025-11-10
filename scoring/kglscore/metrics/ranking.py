"""
Ranking metrics: MAP@K, NDCG@K, MRR, Precision@K, Recall@K.

Supports:
- Binary relevance: y_true as set/list of relevant items.
- Graded relevance for NDCG: y_true as dict {item: relevance_gain}.
- Duplicates in predictions are ignored beyond their first occurrence.
"""

from __future__ import annotations
import numpy as np
from typing import List, Union, Dict, Iterable, Tuple, Any, Optional


# -----------------
# Helper functions
# -----------------

def _to_relevance_lookup(y_true_q: Union[set, list, dict]) -> Dict[Any, float]:
    """
    Convert a per-query ground-truth structure into a lookup dict:
      - set/list -> {item: 1.0}
      - dict     -> {item: gain} (graded relevance)
    """
    if isinstance(y_true_q, dict):
        return {k: float(v) for k, v in y_true_q.items()}
    if isinstance(y_true_q, (set, list, tuple)):
        return {x: 1.0 for x in y_true_q}
    raise TypeError("Each y_true element must be set/list/dict.")

def _dedup_preserve_order(items: Iterable[Any]) -> List[Any]:
    seen = set()
    out = []
    for x in items:
        if x in seen:
            continue
        seen.add(x)
        out.append(x)
    return out

def _check_same_len(y_true: List, y_pred: List):
    if len(y_true) != len(y_pred):
        raise ValueError("y_true and y_pred must have same length")


# ---------------
# Core metrics
# ---------------

def precision_at_k(
    y_true: List[Union[set, list, dict]],
    y_pred: List[List[Any]],
    k: int = 10
) -> float:
    """Precision@K: fraction of top-K predictions that are relevant (averaged over queries)."""
    _check_same_len(y_true, y_pred)
    precisions = []
    for gt, pred in zip(y_true, y_pred):
        rel = _to_relevance_lookup(gt)  # gains ignored here (binary relevance)
        pred_top = _dedup_preserve_order(pred)[:k]
        if not pred_top:
            precisions.append(0.0)
            continue
        hits = sum(1 for it in pred_top if it in rel and rel[it] > 0)
        precisions.append(hits / len(pred_top))
    return float(np.mean(precisions)) if precisions else 0.0


def recall_at_k(
    y_true: List[Union[set, list, dict]],
    y_pred: List[List[Any]],
    k: int = 10
) -> float:
    """Recall@K: fraction of relevant items retrieved in top-K (averaged over queries)."""
    _check_same_len(y_true, y_pred)
    recalls = []
    for gt, pred in zip(y_true, y_pred):
        rel = _to_relevance_lookup(gt)
        # relevant population (binary view: gain > 0)
        R = sum(1 for g in rel.values() if g > 0)
        pred_top = _dedup_preserve_order(pred)[:k]
        hits = sum(1 for it in pred_top if it in rel and rel[it] > 0)
        if R == 0:
            # convention: if no relevant items, define recall as 1.0 (nothing to retrieve)
            recalls.append(1.0)
        else:
            recalls.append(hits / R)
    return float(np.mean(recalls)) if recalls else 0.0


def average_precision_at_k(
    y_true: List[Union[set, list, dict]],
    y_pred: List[List[Any]],
    k: int = 10
) -> float:
    """
    Average Precision@K per query:
      AP@K = (sum_{i=1..K} P@i * rel_i) / min(R, K)
    where rel_i ∈ {0,1} indicates if the item at rank i is relevant,
    R is the number of relevant items for the query.
    Duplicates in predictions are ignored beyond the first occurrence.
    """
    _check_same_len(y_true, y_pred)
    aps = []
    for gt, pred in zip(y_true, y_pred):
        rel = _to_relevance_lookup(gt)
        # Relevant count (binary)
        R = sum(1 for g in rel.values() if g > 0)
        pred_top = _dedup_preserve_order(pred)[:k]
        if R == 0:
            aps.append(0.0)
            continue

        num_rel_found = 0
        sum_precisions = 0.0
        for i, it in enumerate(pred_top, start=1):  # ranks start at 1
            if it in rel and rel[it] > 0:
                num_rel_found += 1
                sum_precisions += num_rel_found / i

        denom = min(R, k)
        aps.append(sum_precisions / denom if denom > 0 else 0.0)
    return float(np.mean(aps)) if aps else 0.0


def map_at_k(
    y_true: List[Union[set, list, dict]],
    y_pred: List[List[Any]],
    k: int = 10
) -> float:
    """Mean Average Precision@K across queries."""
    return average_precision_at_k(y_true, y_pred, k)


def ndcg_at_k(
    y_true: List[Union[set, list, dict]],
    y_pred: List[List[Any]],
    k: int = 10,
    gains: str = "exponential",
) -> float:
    """
    NDCG@K with binary or graded relevance.
    - If y_true[q] is a dict {item: gain}, graded NDCG is computed.
    - If y_true[q] is set/list, gains are binary (1/0).
    Duplicates in predictions are ignored beyond the first occurrence.
    """
    _check_same_len(y_true, y_pred)

    def gain_fn(rel_score: float) -> float:
        if gains == "exponential":
            return (2.0 ** rel_score) - 1.0
        elif gains == "linear":
            return float(rel_score)
        else:
            raise ValueError("gains must be 'exponential' or 'linear'")

    def dcg(rels: List[float]) -> float:
        if not rels:
            return 0.0
        rels = rels[:k]
        discounts = np.log2(np.arange(2, len(rels) + 2))  # log2(rank+1)
        return float(np.sum(np.array(rels) / discounts))

    ndcgs = []
    for gt, pred in zip(y_true, y_pred):
        rel_lookup = _to_relevance_lookup(gt)
        # Predicted gains (dedup, then take top-k)
        pred_unique = _dedup_preserve_order(pred)[:k]
        rels_pred = [gain_fn(rel_lookup.get(it, 0.0)) for it in pred_unique]
        dcg_val = dcg(rels_pred)

        # Ideal gains from ground truth (not from predictions!)
        # Take top-K items with highest gains.
        gt_gains_sorted = sorted((gain_fn(v) for v in rel_lookup.values()), reverse=True)
        ideal_rels = gt_gains_sorted[:k]
        idcg = dcg(ideal_rels)

        ndcgs.append(0.0 if idcg == 0.0 else dcg_val / idcg)

    return float(np.mean(ndcgs)) if ndcgs else 0.0


def ndcg(
    y_true: List[Union[set, list, dict]],
    y_pred: List[List[Any]],
    k: Optional[int] = None,
    gains: str = "exponential",
) -> float:
    """NDCG with optional cutoff k (defaults to full prediction length of each query)."""
    if k is None:
        k = max((len(pred) for pred in y_pred), default=10)
    return ndcg_at_k(y_true, y_pred, k=k, gains=gains)


def mean_reciprocal_rank(
    y_true: List[Union[set, list, dict]],
    y_pred: List[List[Any]]
) -> float:
    """
    MRR: average reciprocal rank of the first relevant item.
    Duplicates in predictions are ignored beyond the first occurrence.
    """
    _check_same_len(y_true, y_pred)
    rr = []
    for gt, pred in zip(y_true, y_pred):
        rel = _to_relevance_lookup(gt)
        pred_unique = _dedup_preserve_order(pred)
        rank = None
        for i, it in enumerate(pred_unique, start=1):
            if rel.get(it, 0.0) > 0:
                rank = i
                break
        rr.append(0.0 if rank is None else 1.0 / rank)
    return float(np.mean(rr)) if rr else 0.0
