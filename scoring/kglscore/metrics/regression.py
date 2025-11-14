"""
Regression metrics: MAE, MSE, RMSE, RMSLE, MAPE, SMAPE, R^2, RMSPE, MASE, Quantile loss.
All metrics are unclamped and numerically safe; shapes validated.
"""

from __future__ import annotations
import numpy as np


def _to_1d(a: np.ndarray) -> np.ndarray:
    a = np.asarray(a, dtype=float).ravel()
    if a.size == 0:
        raise ValueError("Input array is empty.")
    return a


def _check_same_length(y: np.ndarray, yhat: np.ndarray) -> None:
    if y.shape != yhat.shape:
        raise ValueError(f"Mismatched shapes: y={y.shape}, yhat={yhat.shape}")


def mae(y: np.ndarray, yhat: np.ndarray) -> float:
    y, yhat = _to_1d(y), _to_1d(yhat)
    _check_same_length(y, yhat)
    return float(np.mean(np.abs(y - yhat)))


def mse(y: np.ndarray, yhat: np.ndarray) -> float:
    y, yhat = _to_1d(y), _to_1d(yhat)
    _check_same_length(y, yhat)
    return float(np.mean((y - yhat) ** 2))


def rmse(y: np.ndarray, yhat: np.ndarray) -> float:
    return float(np.sqrt(mse(y, yhat)))


def rmsle(y: np.ndarray, yhat: np.ndarray) -> float:
    """
    Root Mean Squared Logarithmic Error.
    Requires non-negative y, yhat. If negatives present, clip to 0 or raise.

    Policy here: clip to [0, inf) (common in Kaggle).
    """
    y, yhat = _to_1d(y), _to_1d(yhat)
    _check_same_length(y, yhat)
    y = np.clip(y, 0, None)
    yhat = np.clip(yhat, 0, None)
    return float(np.sqrt(np.mean((np.log1p(y) - np.log1p(yhat)) ** 2)))


def mape(y: np.ndarray, yhat: np.ndarray, eps: float = 1e-9) -> float:
    """
    Mean Absolute Percentage Error (in PERCENT, 0..inf).
    Excludes |y| <= eps to avoid division by ~0; if nothing remains, returns 0.0.
    """
    y, yhat = _to_1d(y), _to_1d(yhat)
    _check_same_length(y, yhat)
    mask = np.abs(y) > eps
    if not np.any(mask):
        return 0.0
    return float(100.0 * np.mean(np.abs((y[mask] - yhat[mask]) / y[mask])))


def smape(y: np.ndarray, yhat: np.ndarray, eps: float = 1e-9) -> float:
    """
    Symmetric MAPE (in PERCENT):
    200 * |y - yhat| / (|y| + |yhat| + eps)
    """
    y, yhat = _to_1d(y), _to_1d(yhat)
    _check_same_length(y, yhat)
    denom = np.abs(y) + np.abs(yhat) + eps
    return float(200.0 * np.mean(np.abs(y - yhat) / denom))


def r_squared(y: np.ndarray, yhat: np.ndarray) -> float:
    """
    R^2 (coefficient of determination). Can be negative (unbounded below).
    If y is constant: return 1.0 if perfect predictions else 0.0 (sklearn behavior).
    """
    y, yhat = _to_1d(y), _to_1d(yhat)
    _check_same_length(y, yhat)

    ss_res = float(np.sum((y - yhat) ** 2))
    y_mean = float(np.mean(y))
    ss_tot = float(np.sum((y - y_mean) ** 2))

    if ss_tot == 0.0:
        return 1.0 if ss_res == 0.0 else 0.0
    return float(1.0 - ss_res / ss_tot)


def rmspe(y: np.ndarray, yhat: np.ndarray, eps: float = 1e-9) -> float:
    """
    Root Mean Square Percentage Error (in PERCENT).
    Excludes |y| <= eps. If nothing remains, returns 0.0.
    """
    y, yhat = _to_1d(y), _to_1d(yhat)
    _check_same_length(y, yhat)
    mask = np.abs(y) > eps
    if not np.any(mask):
        return 0.0
    pct = (y[mask] - yhat[mask]) / y[mask]
    return float(100.0 * np.sqrt(np.mean(pct ** 2)))


def mase(y: np.ndarray, yhat: np.ndarray, seasonal_period: int = 1) -> float:
    """
    Mean Absolute Scaled Error (MAE / naive seasonal MAE).
    Uses seasonal naive forecast: y_t_hat = y_{t-m}.
    Returns np.nan if n <= m. Returns inf if baseline MAE == 0 and model MAE > 0.
    """
    y, yhat = _to_1d(y), _to_1d(yhat)
    _check_same_length(y, yhat)
    n = y.size
    if seasonal_period < 1:
        raise ValueError("seasonal_period must be >= 1.")
    if n <= seasonal_period:
        return float("nan")

    model_mae = np.mean(np.abs(y - yhat))
    naive_errors = np.abs(y[seasonal_period:] - y[:-seasonal_period])
    baseline_mae = float(np.mean(naive_errors))

    if baseline_mae == 0.0:
        return 0.0 if model_mae == 0.0 else float("inf")
    return float(model_mae / baseline_mae)


def quantile_loss(y: np.ndarray, yhat: np.ndarray, quantile: float = 0.5) -> float:
    """
    Pinball loss for quantile forecasts (0<q<1).
    """
    if not (0.0 < quantile < 1.0):
        raise ValueError("quantile must be in (0,1)")
    y, yhat = _to_1d(y), _to_1d(yhat)
    _check_same_length(y, yhat)
    e = y - yhat
    return float(np.mean(np.maximum(quantile * e, (quantile - 1.0) * e)))
