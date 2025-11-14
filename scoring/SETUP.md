# Scoring System Setup

## Overview

The scoring system automatically evaluates challenge submissions against ground truth data and updates the leaderboard.

## Installation

1. Install Python dependencies:
```bash
cd be-doan/scoring
pip install -r requirements.txt
```

2. Ensure Python 3.7+ is available:
```bash
python3 --version
```

3. Set Python command (optional, defaults to `python3`):
```bash
export PYTHON_CMD=python3  # or python on Windows
```

## How It Works

1. **Submission Upload**: User uploads a CSV file via the submission endpoint
2. **Automatic Scoring**: Backend calls the Python scoring script to evaluate the submission
3. **Score Storage**: Score is saved to the submission record
4. **Leaderboard Update**: Leaderboard is automatically updated with best scores per user

## Supported Metrics

### Classification
- `accuracy`: Overall accuracy
- `precision`: Precision (with micro/macro/weighted averaging)
- `recall`: Recall (with micro/macro/weighted averaging)
- `f1`: F1 score (with micro/macro/weighted averaging)
- `auc`: ROC AUC (binary)
- `logloss`: Log loss

### Regression
- `mae`: Mean Absolute Error
- `mse`: Mean Squared Error
- `rmse`: Root Mean Squared Error
- `rmsle`: Root Mean Squared Logarithmic Error
- `mape`: Mean Absolute Percentage Error
- `smape`: Symmetric Mean Absolute Percentage Error

### Object Detection
- `map`: mAP@0.5
- `coco`: COCO mAP@[.5:.95]

### Segmentation
- `iou`: Mean IoU (Jaccard)
- `dice`: Mean Dice coefficient

## Configuration

The scoring system automatically detects:
- **Problem Type**: From `challenge.problemType`
- **Metric**: From `challenge.overviewContent.evaluationCriteria[0].description`
- **Expected Output File**: From `challengeData.expectedOutputFiles.filePath`

## CSV Format Requirements

### Classification/Regression
- Must have an ID column (default: `id`)
- Must have a target column matching the expected output

Example:
```csv
id,Survived
1,0
2,1
3,0
```

### Detection
- `image_id`: Image identifier
- `PredictionString`: Space-separated values `score x y w h class_id [score x y w h class_id]...`

### Segmentation
- `ImageId`: Image identifier
- `EncodedPixels`: RLE-encoded mask

## Testing

Test the scoring system manually:
```bash
cd be-doan/scoring
python3 -m kglscore.cli classify \
  --metric f1 \
  --average macro \
  --pred test_predictions.csv \
  --gt test_ground_truth.csv \
  --id-col id \
  --target Survived
```

## Troubleshooting

1. **Python not found**: Set `PYTHON_CMD` environment variable
2. **Module not found**: Ensure you're in the `scoring` directory or PYTHONPATH is set
3. **File not found**: Check that expected output file is uploaded for the challenge
4. **Scoring fails**: Check server logs for detailed error messages

