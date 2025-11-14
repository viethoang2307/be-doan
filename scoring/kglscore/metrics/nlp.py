"""
NLP metrics: BLEU (corpus), ROUGE-1, ROUGE-2, ROUGE-L (F1 and recall variants).

Notes:
- BLEU here is corpus-level with clipped n-gram counts and brevity penalty.
- ROUGE-1/2 use multiset overlap (counts), not set overlap.
- ROUGE-L returns F1 by default (common in summarization); a recall-only variant is provided.
"""

from __future__ import annotations
import numpy as np
import re
from typing import List, Iterable, Tuple, Dict
from collections import Counter


# -----------------
# Tokenization
# -----------------

_WORD_RE = re.compile(r"\w+|\S", re.UNICODE)

def _tokenize(text: str) -> List[str]:
    # Simple, deterministic tokenization: lowercase, split on words and punctuation.
    return [t.lower() for t in _WORD_RE.findall(text)]


def _ngrams(tokens: List[str], n: int) -> List[Tuple[str, ...]]:
    if n <= 0: return []
    return [tuple(tokens[i:i+n]) for i in range(len(tokens) - n + 1)]


# -----------------
# BLEU (corpus)
# -----------------

def bleu_score(references: List[str], candidates: List[str], n: int = 4, smoothing: bool = True) -> float:
    """
    Corpus BLEU-N with clipped n-gram precision and brevity penalty.
    - references, candidates: parallel lists of strings (one ref per cand).
      (For multi-ref BLEU you'd pass a list of refs per cand; this function is 1-ref per cand.)
    - n: max n-gram order (default BLEU-4).
    - smoothing: if True, apply simple smoothing for zero precisions on higher n.

    Returns BLEU in [0,1].
    """
    if len(references) != len(candidates):
        raise ValueError("references and candidates must have same length")

    max_n = int(n)
    if max_n < 1:
        raise ValueError("n must be >= 1")

    # Aggregate counts across the corpus
    clipped_counts = [0] * max_n
    total_counts   = [0] * max_n
    ref_len_total = 0
    cand_len_total = 0

    for ref, cand in zip(references, candidates):
        ref_tok  = _tokenize(ref)
        cand_tok = _tokenize(cand)
        ref_len_total  += len(ref_tok)
        cand_len_total += len(cand_tok)

        # Reference n-gram max counts
        ref_ngrams_counts_by_n = []
        for k in range(1, max_n + 1):
            ref_counts = Counter(_ngrams(ref_tok, k))
            ref_ngrams_counts_by_n.append(ref_counts)

        # Candidate n-grams
        for k in range(1, max_n + 1):
            cand_counts = Counter(_ngrams(cand_tok, k))
            total_counts[k-1] += sum(cand_counts.values())
            # Clip by reference counts
            ref_counts = ref_ngrams_counts_by_n[k-1]
            clipped = 0
            for ng, cnt in cand_counts.items():
                clipped += min(cnt, ref_counts.get(ng, 0))
            clipped_counts[k-1] += clipped

    # Modified precisions
    precisions = []
    for k in range(max_n):
        num = clipped_counts[k]
        den = total_counts[k]
        if den == 0:
            precisions.append(0.0)
        else:
            p = num / den
            if p == 0.0 and smoothing:
                # Chen & Cherry (method 1-ish): add small epsilon for higher n-grams
                epsilon = 1e-9
                p = epsilon
            precisions.append(p)

    # Brevity penalty
    if cand_len_total == 0:
        return 0.0
    if cand_len_total > ref_len_total:
        bp = 1.0
    else:
        bp = np.exp(1.0 - (ref_len_total / max(cand_len_total, 1)))

    # Geometric mean of precisions
    if any(p == 0.0 for p in precisions):
        geo_mean = 0.0 if not smoothing else float(np.exp(np.mean([np.log(p) for p in precisions])))
    else:
        geo_mean = float(np.exp(np.mean([np.log(p) for p in precisions])))

    return float(bp * geo_mean)


def bleu_4(references: List[str], candidates: List[str]) -> float:
    """BLEU-4 (corpus)."""
    return bleu_score(references, candidates, n=4, smoothing=True)


# -----------------
# ROUGE-1 / ROUGE-2 (recall)
# -----------------

def _rouge_n_recall(references: List[str], candidates: List[str], n: int) -> float:
    if len(references) != len(candidates):
        raise ValueError("references and candidates must have same length")

    recalls = []
    for ref, cand in zip(references, candidates):
        ref_tok  = _tokenize(ref)
        cand_tok = _tokenize(cand)
        ref_ngr  = Counter(_ngrams(ref_tok, n))
        cand_ngr = Counter(_ngrams(cand_tok, n))

        ref_total = sum(ref_ngr.values())
        if ref_total == 0:
            recalls.append(1.0 if sum(cand_ngr.values()) == 0 else 0.0)
            continue

        overlap = 0
        for ng, r_cnt in ref_ngr.items():
            overlap += min(r_cnt, cand_ngr.get(ng, 0))
        recalls.append(overlap / ref_total)

    return float(np.mean(recalls)) if recalls else 0.0


def rouge_1(references: List[str], candidates: List[str]) -> float:
    """ROUGE-1 recall (unigram count overlap / reference unigrams)."""
    return _rouge_n_recall(references, candidates, n=1)


def rouge_2(references: List[str], candidates: List[str]) -> float:
    """ROUGE-2 recall (bigram count overlap / reference bigrams)."""
    return _rouge_n_recall(references, candidates, n=2)


# -----------------
# ROUGE-L (LCS-based)
# -----------------

def _lcs_length(a: List[str], b: List[str]) -> int:
    m, n = len(a), len(b)
    if m == 0 or n == 0:
        return 0
    # 2-row DP to save memory
    prev = [0] * (n + 1)
    curr = [0] * (n + 1)
    for i in range(1, m + 1):
        ai = a[i - 1]
        for j in range(1, n + 1):
            if ai == b[j - 1]:
                curr[j] = prev[j - 1] + 1
            else:
                curr[j] = prev[j] if prev[j] >= curr[j - 1] else curr[j - 1]
        prev, curr = curr, prev
    return prev[n]


def rouge_l_recall(references: List[str], candidates: List[str]) -> float:
    """ROUGE-L recall: LCS(ref, cand) / len(ref)."""
    if len(references) != len(candidates):
        raise ValueError("references and candidates must have same length")
    recalls = []
    for ref, cand in zip(references, candidates):
        ref_t = _tokenize(ref)
        cand_t = _tokenize(cand)
        if len(ref_t) == 0:
            recalls.append(1.0 if len(cand_t) == 0 else 0.0)
            continue
        lcs = _lcs_length(ref_t, cand_t)
        recalls.append(lcs / len(ref_t))
    return float(np.mean(recalls)) if recalls else 0.0


def rouge_l(references: List[str], candidates: List[str], beta: float = 1.2) -> float:
    """
    ROUGE-L F-measure (default beta=1.2 as in original ROUGE).
    F = (1 + beta^2) * (P*R) / (beta^2*P + R)
    where:
      R = LCS / |ref|
      P = LCS / |cand|
    """
    if len(references) != len(candidates):
        raise ValueError("references and candidates must have same length")
    f_scores = []
    for ref, cand in zip(references, candidates):
        ref_t = _tokenize(ref)
        cand_t = _tokenize(cand)
        if len(ref_t) == 0 and len(cand_t) == 0:
            f_scores.append(1.0); continue
        if len(ref_t) == 0 or len(cand_t) == 0:
            f_scores.append(0.0); continue
        lcs = _lcs_length(ref_t, cand_t)
        r = lcs / len(ref_t)
        p = lcs / len(cand_t)
        if r == 0.0 or p == 0.0:
            f_scores.append(0.0)
        else:
            b2 = beta * beta
            f_scores.append((1 + b2) * p * r / (b2 * p + r))
    return float(np.mean(f_scores)) if f_scores else 0.0


def rouge_l_sum(references: List[str], candidates: List[str]) -> float:
    """Alias for ROUGE-L F1 (common 'ROUGE-Lsum' usage in summarization)."""
    return rouge_l(references, candidates)
