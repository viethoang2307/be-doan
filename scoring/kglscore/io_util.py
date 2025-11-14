"""
I/O utilities for reading CSVs and merging data.
"""

import pandas as pd
import numpy as np
from typing import Dict, List, Tuple, Optional


def read_and_merge(
    pred_path: str,
    gt_path: str,
    id_col: str = "id",
    target_col: Optional[str] = None,
    label_cols: Optional[List[str]] = None
) -> Tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    """Read prediction and ground truth CSVs and merge on ID column."""
    pred_df = pd.read_csv(pred_path)
    gt_df = pd.read_csv(gt_path)
    
    # Auto-detect ID column if specified one doesn't exist
    if id_col not in pred_df.columns or id_col not in gt_df.columns:
        # Try common ID column names
        common_id_cols = ['id', 'Id', 'ID', 'passengerId', 'PassengerId', 'image_id', 'ImageId', 'imageId']
        found_id_col = None
        
        for col in common_id_cols:
            if col in pred_df.columns and col in gt_df.columns:
                found_id_col = col
                break
        
        # If still not found, try to find any column that exists in both
        if not found_id_col:
            common_cols = set(pred_df.columns) & set(gt_df.columns)
            if common_cols:
                # Prefer columns that look like IDs (lowercase, short, etc.)
                for col in sorted(common_cols, key=lambda x: (len(x), x.lower())):
                    if col.lower() in ['id', 'passengerid', 'imageid', 'image_id'] or len(col) <= 10:
                        found_id_col = col
                        break
                # If no preference match, just use the first common column
                if not found_id_col:
                    found_id_col = list(common_cols)[0]
        
        if found_id_col:
            id_col = found_id_col
        else:
            raise ValueError(f"Could not find common ID column. Prediction columns: {list(pred_df.columns)}, Ground truth columns: {list(gt_df.columns)}")
    
    # Validate ID column exists (should be true after auto-detection)
    if id_col not in pred_df.columns:
        raise ValueError(f"ID column '{id_col}' not found in predictions. Available columns: {list(pred_df.columns)}")
    if id_col not in gt_df.columns:
        raise ValueError(f"ID column '{id_col}' not found in ground truth. Available columns: {list(gt_df.columns)}")
    
    # Check for duplicates
    if pred_df[id_col].duplicated().any():
        raise ValueError(f"Duplicate IDs found in predictions")
    if gt_df[id_col].duplicated().any():
        raise ValueError(f"Duplicate IDs found in ground truth")
    
    # Merge
    merged = pd.merge(pred_df, gt_df, on=id_col, how="inner", suffixes=("_pred", "_gt"))
    
    if len(merged) == 0:
        raise ValueError("No matching IDs between predictions and ground truth")
    
    if len(merged) < len(gt_df):
        missing = len(gt_df) - len(merged)
        raise ValueError(f"Missing {missing} IDs in predictions")
    
    return pred_df, gt_df, merged


def extract_targets(
    merged: pd.DataFrame,
    target_col: str,
    is_probability: bool = False
) -> Tuple[np.ndarray, np.ndarray]:
    """Extract target arrays from merged dataframe."""
    pred_col = f"{target_col}_pred"
    gt_col = f"{target_col}_gt"
    
    if pred_col not in merged.columns:
        raise ValueError(f"Prediction column '{pred_col}' not found")
    if gt_col not in merged.columns:
        raise ValueError(f"Ground truth column '{gt_col}' not found")
    
    y_pred = merged[pred_col].values
    y_true = merged[gt_col].values
    
    if is_probability:
        y_pred = y_pred.astype(float)
    else:
        y_pred = y_pred.astype(int)
        y_true = y_true.astype(int)
    
    return y_true, y_pred

