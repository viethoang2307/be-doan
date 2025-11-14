# Kaggle-style Scoring System

A Python package for scoring challenge submissions against ground truth data.

## Installation

```bash
cd scoring
pip install -r requirements.txt
```

## Usage

### Classification

```bash
python -m kglscore.cli classify \
  --metric f1 \
  --average macro \
  --pred predictions.csv \
  --gt ground_truth.csv \
  --id-col PassengerId \
  --target Survived
```

### Regression

```bash
python -m kglscore.cli regress \
  --metric rmse \
  --pred predictions.csv \
  --gt ground_truth.csv \
  --id-col Id \
  --target SalePrice
```

### Object Detection

```bash
python -m kglscore.cli detect \
  --metric map \
  --iou-thrs 0.5 \
  --pred predictions.csv \
  --gt ground_truth.csv
```

### Segmentation

```bash
python -m kglscore.cli segment \
  --metric dice \
  --pred predictions.csv \
  --gt ground_truth.csv
```

## Output

The CLI outputs a JSON report with:
- `task`: Task type
- `metric`: Metric name
- `params`: Metric parameters
- `overall_score`: Overall score
- `per_class`: Per-class scores (if applicable)
- `notes`: Additional information

