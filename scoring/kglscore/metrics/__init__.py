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
    mse,
    rmse,
    rmsle,
    mape,
    smape,
    r_squared,
    rmspe,
    mase,
    quantile_loss
)
from .detection import (
    eval_map,
    eval_coco_map
)
from .segmentation import (
    iou_from_rle,
    dice_from_rle,
    mean_iou_from_rle,
    mean_dice_from_rle,
    pixel_accuracy
)
from .multilabel import (
    exact_match_accuracy,
    hamming_loss,
    mean_auc,
    mean_average_precision
)
from .ranking import (
    map_at_k,
    ndcg_at_k,
    ndcg,
    mean_reciprocal_rank,
    precision_at_k,
    recall_at_k
)
from .nlp import (
    bleu_score,
    bleu_4,
    rouge_1,
    rouge_2,
    rouge_l,
    rouge_l_sum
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
        "mse": mse,
        "rmse": rmse,
        "rmsle": rmsle,
        "mape": mape,
        "smape": smape,
        "r_squared": r_squared,
        "rmspe": rmspe,
        "mase": mase,
        "quantile_loss": quantile_loss,
    },
    "detection": {
        "map": eval_map,
        "map_at_0_5": lambda preds, gts, **kwargs: eval_map(preds, gts, iou_thr=0.5),
        "map_at_iou": eval_map,
        "coco": eval_coco_map,
        "coco_map": eval_coco_map,
        "iou": lambda preds, gts, **kwargs: 0.0,  # Placeholder, needs box-level IoU
    },
    "segmentation": {
        "iou": iou_from_rle,
        "mean_iou": mean_iou_from_rle,
        "dice": dice_from_rle,
        "dice_coefficient": dice_from_rle,
        "mean_dice": mean_dice_from_rle,
        "pixel_accuracy": pixel_accuracy,
    },
    "multilabel": {
        "exact_match_accuracy": exact_match_accuracy,
        "hamming_loss": hamming_loss,
        "mean_auc": mean_auc,
        "mean_average_precision": mean_average_precision,
    },
    "ranking": {
        "map_at_k": map_at_k,
        "ndcg": ndcg,
        "ndcg_at_k": ndcg_at_k,
        "precision_at_k": precision_at_k,
        "recall_at_k": recall_at_k,
        "mrr": mean_reciprocal_rank,
        "auc_ranking": lambda y_true, y_pred, **kwargs: 0.0,  # Placeholder
    },
    "nlp": {
        "bleu": bleu_score,
        "bleu_4": bleu_4,
        "rouge_1": rouge_1,
        "rouge_2": rouge_2,
        "rouge_l": rouge_l,
        "rouge_l_sum": rouge_l_sum,
    },
}

