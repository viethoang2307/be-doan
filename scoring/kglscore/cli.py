"""
CLI for kglscore - Kaggle-style scoring system.
"""

import argparse
import json
import sys
import pandas as pd
import numpy as np
from pathlib import Path
from typing import Dict, Any, Optional

from .metrics import REGISTRY
from .io_util import read_and_merge, extract_targets


def score_classification(
    pred_path: str,
    gt_path: str,
    metric: str,
    id_col: Optional[str] = None,
    target_col: Optional[str] = None,
    average: str = "macro",
    **kwargs
) -> Dict[str, Any]:
    """Score classification task."""
    # Auto-detect columns if not provided
    id_col = id_col or "id"  # Will be auto-detected in read_and_merge if not found
    pred_df, gt_df, merged = read_and_merge(pred_path, gt_path, id_col)
    
    # Auto-detect target column if not provided
    if not target_col:
        # Find columns that exist in both but are not the ID column
        pred_cols = set(pred_df.columns)
        gt_cols = set(gt_df.columns)
        common_cols = (pred_cols & gt_cols) - {id_col}
        
        if common_cols:
            # Prefer columns with common target names
            target_candidates = ['target', 'Target', 'survived', 'Survived', 'label', 'Label', 'y', 'Y']
            for candidate in target_candidates:
                if candidate in common_cols:
                    target_col = candidate
                    break
            # If no match, use the first common column (excluding ID)
            if not target_col:
                target_col = list(common_cols)[0] if common_cols else None
        
        if not target_col:
            raise ValueError(f"Could not auto-detect target column. Prediction columns: {list(pred_df.columns)}, Ground truth columns: {list(gt_df.columns)}")
    
    # Check if we need probabilities
    needs_proba = metric in ["logloss", "log_loss", "auc", "roc_auc"]
    
    # Initialize variables to avoid UnboundLocalError
    y_true = None
    y_pred = None
    y_proba = None
    
    if needs_proba:
        # For binary, check if we have probability column
        pred_col = f"{target_col}_pred"
        gt_col = f"{target_col}_gt"
        
        if pred_col not in merged.columns:
            # Try without suffix as fallback
            if target_col in merged.columns:
                pred_col = target_col
            else:
                available_cols = [c for c in merged.columns if target_col.lower() in c.lower() or '_pred' in c]
                raise ValueError(
                    f"Probability column '{target_col}_pred' required for {metric}. "
                    f"Available columns: {list(merged.columns)}. "
                    f"Columns containing '{target_col}': {available_cols}"
                )
        
        if gt_col not in merged.columns:
            raise ValueError(f"Ground truth column '{gt_col}' not found. Available columns: {list(merged.columns)}")
        
        y_proba = merged[pred_col].values.astype(float)
        y_true = merged[gt_col].values.astype(int)
        
        # Validate that probabilities are in valid range [0, 1]
        if np.any(y_proba < 0) or np.any(y_proba > 1):
            # Check if they're class predictions (only 0 and 1)
            unique_vals = np.unique(y_proba)
            if len(unique_vals) <= 2 and all(v in [0.0, 1.0] for v in unique_vals):
                raise ValueError(
                    f"Metric {metric} requires probability values (0.0 to 1.0), "
                    f"but received class predictions (0/1). Please provide probability scores."
                )
            else:
                raise ValueError(f"Probability values must be in range [0, 1], but found values outside this range")
    else:
        y_true, y_pred = extract_targets(merged, target_col, is_probability=False)
    
    # Ensure y_true is set (should always be set by now, but safety check)
    if y_true is None:
        raise ValueError("Failed to extract ground truth values")
    
    # Validate data
    if np.any(np.isnan(y_true)) or (y_pred is not None and np.any(np.isnan(y_pred))):
        raise ValueError("Ground truth or predictions contain NaN values")
    if np.any(np.isinf(y_true)) or (y_pred is not None and np.any(np.isinf(y_pred))):
        raise ValueError("Ground truth or predictions contain infinite values")
    # Also validate y_proba if it's used
    if y_proba is not None:
        if np.any(np.isnan(y_proba)) or np.any(np.isinf(y_proba)):
            raise ValueError("Prediction probabilities contain NaN or infinite values")
    
    metric_fn = REGISTRY["classification"][metric]
    
    # Some metrics don't accept average parameter
    metrics_without_average = ["accuracy", "logloss", "log_loss", "auc", "roc_auc", 
                                "balanced_accuracy", "cohens_kappa", "mcc"]
    
    if needs_proba:
        score = metric_fn(y_true, y_proba)
    elif metric in metrics_without_average:
        score = metric_fn(y_true, y_pred)
    elif metric in ["f2", "f2_score"]:
        score = metric_fn(y_true, y_pred, average=average)
    else:
        # Metrics that support average: precision, recall, f1, f1_score
        score = metric_fn(y_true, y_pred, average=average)
    
    # Validate score is reasonable (classification metrics should be 0-1, except log_loss which can be larger)
    if not np.isfinite(score):
        raise ValueError(f"Metric {metric} returned non-finite score: {score}")
    
    # Classification metrics should typically be in [0, 1] except log_loss
    if metric not in ["logloss", "log_loss"]:
        if score < -1.0 or score > 1.0:
            print(f"Warning: Classification metric {metric} returned score {score} outside typical range [0, 1]", file=sys.stderr)
    
    return {
        "task": "classification",
        "metric": metric,
        "params": {"average": average} if not needs_proba else {},
        "overall_score": float(score),
        "notes": [f"N={len(merged)} items"]
    }


def score_regression(
    pred_path: str,
    gt_path: str,
    metric: str,
    id_col: Optional[str] = None,
    target_col: Optional[str] = None,
    **kwargs
) -> Dict[str, Any]:
    """Score regression task."""
    # Auto-detect columns if not provided
    id_col = id_col or "id"  # Will be auto-detected in read_and_merge if not found
    pred_df, gt_df, merged = read_and_merge(pred_path, gt_path, id_col)
    
    # Auto-detect target column if not provided
    if not target_col:
        # Find columns that exist in both but are not the ID column
        pred_cols = set(pred_df.columns)
        gt_cols = set(gt_df.columns)
        common_cols = (pred_cols & gt_cols) - {id_col}
        
        if common_cols:
            # Prefer columns with common target names
            target_candidates = ['target', 'Target', 'SalePrice', 'salePrice', 'price', 'Price', 'y', 'Y']
            for candidate in target_candidates:
                if candidate in common_cols:
                    target_col = candidate
                    break
            # If no match, use the first common column (excluding ID)
            if not target_col:
                target_col = list(common_cols)[0] if common_cols else None
        
        if not target_col:
            raise ValueError(f"Could not auto-detect target column. Prediction columns: {list(pred_df.columns)}, Ground truth columns: {list(gt_df.columns)}")
    
    y_true, y_pred = extract_targets(merged, target_col, is_probability=False)
    y_true = y_true.astype(float)
    y_pred = y_pred.astype(float)
    
    # Validate data ranges to catch potential issues
    if np.any(np.isnan(y_true)) or np.any(np.isnan(y_pred)):
        raise ValueError("Ground truth or predictions contain NaN values")
    if np.any(np.isinf(y_true)) or np.any(np.isinf(y_pred)):
        raise ValueError("Ground truth or predictions contain infinite values")
    
    # Check for extremely large values that might indicate data format issues
    # If values are > 1e9, it's likely IDs or wrong format
    max_reasonable_value = 1e9  # 1 billion
    if np.any(np.abs(y_true) > max_reasonable_value) or np.any(np.abs(y_pred) > max_reasonable_value):
        raise ValueError(f"Values exceed reasonable range (±{max_reasonable_value}). This might indicate data format issues (e.g., using IDs instead of actual values). Please check your CSV files.")
    
    # Additional check: if values look like IDs (integers in sequence), warn
    if len(y_true) > 10:
        # Check if values are sequential integers (common ID pattern)
        sorted_true = np.sort(y_true)
        if np.allclose(np.diff(sorted_true), 1.0, rtol=0.1):
            raise ValueError("Ground truth values appear to be sequential IDs rather than actual target values. Please check your CSV format.")
    
    metric_fn = REGISTRY["regression"][metric]
    
    # Handle metrics with extra parameters
    if metric == "quantile_loss":
        quantile = kwargs.get("quantile", 0.5)
        score = metric_fn(y_true, y_pred, quantile=quantile)
        params = {"quantile": quantile}
    elif metric == "mase":
        seasonal_period = kwargs.get("seasonal_period", 1)
        score = metric_fn(y_true, y_pred, seasonal_period=seasonal_period)
        params = {"seasonal_period": seasonal_period}
    else:
        score = metric_fn(y_true, y_pred)
        params = {}
    
    # Validate score is reasonable
    if not np.isfinite(score):
        raise ValueError(f"Metric {metric} returned non-finite score: {score}")
    
    notes = [f"N={len(merged)} items"]
    if metric == "mape":
        zeros = np.sum(y_true == 0)
        if zeros > 0:
            notes.append(f"skipped {zeros} zeros for MAPE")
    
    return {
        "task": "regression",
        "metric": metric,
        "params": params,
        "overall_score": float(score),
        "notes": notes
    }


def main():
    parser = argparse.ArgumentParser(description="Kaggle-style scoring system")
    subparsers = parser.add_subparsers(dest="task", help="Task type")
    
    # Classification
    cls_parser = subparsers.add_parser("classify", help="Classification task")
    cls_parser.add_argument("--metric", required=True, choices=[
        "accuracy", "precision", "recall", "f1", "f1_score", "f2", "f2_score",
        "auc", "roc_auc", "logloss", "log_loss", "balanced_accuracy", 
        "cohens_kappa", "mcc"
    ])
    cls_parser.add_argument("--average", default="macro", choices=["micro", "macro", "weighted"])
    cls_parser.add_argument("--pred", required=True)
    cls_parser.add_argument("--gt", required=True)
    cls_parser.add_argument("--id-col", default=None, help="ID column name (auto-detected if not provided)")
    cls_parser.add_argument("--target", default=None, help="Target column name (auto-detected if not provided)")
    
    # Regression
    reg_parser = subparsers.add_parser("regress", help="Regression task")
    reg_parser.add_argument("--metric", required=True, choices=[
        "mae", "rmsle", "mape", "smape", "r_squared", 
        "rmspe", "mase", "quantile_loss"
    ])
    reg_parser.add_argument("--pred", required=True)
    reg_parser.add_argument("--gt", required=True)
    reg_parser.add_argument("--id-col", default=None, help="ID column name (auto-detected if not provided)")
    reg_parser.add_argument("--target", default=None, help="Target column name (auto-detected if not provided)")
    reg_parser.add_argument("--quantile", type=float, default=0.5, help="Quantile for quantile_loss")
    reg_parser.add_argument("--seasonal-period", type=int, default=1, help="Seasonal period for MASE")
    
    # Common options
    parser.add_argument("--out", help="Output JSON file")
    parser.add_argument("--fail-under", type=float, help="Exit non-zero if score < threshold")
    parser.add_argument("--verbose", action="store_true")
    
    args = parser.parse_args()
    
    if not args.task:
        parser.print_help()
        sys.exit(1)
    
    try:
        # Score based on task
        if args.task == "classify":
            result = score_classification(
                args.pred, args.gt, args.metric,
                id_col=getattr(args, "id_col", None),
                target_col=getattr(args, "target", None),
                average=getattr(args, "average", "macro")
            )
        elif args.task == "regress":
            metric_params = {}
            if args.metric == "quantile_loss":
                metric_params["quantile"] = getattr(args, "quantile", 0.5)
            elif args.metric == "mase":
                metric_params["seasonal_period"] = getattr(args, "seasonal_period", 1)
            
            result = score_regression(
                args.pred, args.gt, args.metric,
                id_col=getattr(args, "id_col", None),
                target_col=getattr(args, "target", None),
                **metric_params
            )
        else:
            print(f"Unknown task: {args.task}")
            sys.exit(1)
        
        # Output - always output JSON for reliable parsing
        output_json = json.dumps(result)
        print(output_json)
        
        if args.verbose:
            print(f"\nScore: {result['overall_score']:.6f}", file=sys.stderr)
        
        if args.out:
            with open(args.out, "w") as f:
                json.dump(result, f, indent=2)
        
        # Check fail-under
        if args.fail_under is not None:
            if result["overall_score"] < args.fail_under:
                sys.exit(1)
        
        sys.exit(0)
    
    except Exception as e:
        print(f"Error: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()

