"""
Metric registry for different problem types.
"""

from .classification import (
    accuracy,
    precision_recall_f1,
    roc_auc_binary,
    roc_auc_ovr,
    log_loss,
    f2_score,
    balanced_accuracy,
    cohens_kappa,
    matthews_correlation_coefficient
)
from .regression import (
    mae,
    rmsle,
    mape,
    smape,
    r_squared,
    rmspe,
    mase,
    quantile_loss
)

REGISTRY = {
    "classification": {
        "accuracy": accuracy,
        "precision": lambda y_true, y_pred, **kwargs: precision_recall_f1(y_true, y_pred, metric="precision", **kwargs),
        "recall": lambda y_true, y_pred, **kwargs: precision_recall_f1(y_true, y_pred, metric="recall", **kwargs),
        "f1": lambda y_true, y_pred, **kwargs: precision_recall_f1(y_true, y_pred, metric="f1", **kwargs),
        "f1_score": lambda y_true, y_pred, **kwargs: precision_recall_f1(y_true, y_pred, metric="f1", **kwargs),
        "f2": lambda y_true, y_pred, **kwargs: f2_score(y_true, y_pred, **kwargs),
        "f2_score": lambda y_true, y_pred, **kwargs: f2_score(y_true, y_pred, **kwargs),
        "auc": roc_auc_binary,
        "roc_auc": roc_auc_binary,
        "logloss": log_loss,
        "log_loss": log_loss,
        "balanced_accuracy": balanced_accuracy,
        "cohens_kappa": cohens_kappa,
        "mcc": matthews_correlation_coefficient,
    },
    "regression": {
        "mae": mae,
        "rmsle": rmsle,
        "mape": mape,
        "smape": smape,
        "r_squared": r_squared,
        "rmspe": rmspe,
        "mase": mase,
        "quantile_loss": quantile_loss,
    },
}

