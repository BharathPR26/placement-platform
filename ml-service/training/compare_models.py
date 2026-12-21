"""Run from ml-service with python -m training.compare_models. Never saves models."""
import argparse
import csv
from importlib import import_module
from pathlib import Path

import numpy as np
from sklearn.ensemble import (ExtraTreesClassifier, GradientBoostingClassifier,
                              HistGradientBoostingClassifier, RandomForestClassifier)
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (accuracy_score, brier_score_loss, f1_score,
                             precision_score, recall_score, roc_auc_score)
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeClassifier
from threadpoolctl import threadpool_limits

from training.generate_synthetic_data import generate


def candidates(alternatives):
    models = {
        "Random Forest": RandomForestClassifier(n_estimators=96, max_depth=12,
            min_samples_leaf=4, random_state=42, n_jobs=1),
        "Logistic Regression": make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000)),
        "Decision Tree": DecisionTreeClassifier(random_state=42, min_samples_leaf=20),
    }
    if alternatives:
        models.update({
            "Histogram Gradient Boosting": HistGradientBoostingClassifier(
                max_iter=200, early_stopping=False, random_state=42),
            "Gradient Boosting": GradientBoostingClassifier(n_estimators=200, random_state=42),
            "Extra Trees": ExtraTreesClassifier(n_estimators=150, random_state=42, n_jobs=2),
        })
    else:
        for package, name, cls, params in [
            ("xgboost", "XGBoost", "XGBClassifier", dict(n_estimators=200, learning_rate=.1,
                random_state=42, n_jobs=2)),
            ("lightgbm", "LightGBM", "LGBMClassifier", dict(n_estimators=200,
                random_state=42, n_jobs=2, verbosity=-1)),
            ("catboost", "CatBoost", "CatBoostClassifier", dict(iterations=200,
                learning_rate=.1, random_seed=42, thread_count=2, verbose=False,
                allow_writing_files=False)),
        ]:
            models[name] = getattr(import_module(package), cls)(**params)
    return models


def run(alternatives):
    x, y = generate()
    train, test, labels, truth = train_test_split(
        x, y, test_size=.2, random_state=42, stratify=y)
    folds = list(StratifiedKFold(5, shuffle=True, random_state=42).split(train, labels))
    models = candidates(alternatives)
    scores = {}
    for name, model in models.items():
        scores[name] = cross_val_score(model, train, labels, cv=folds,
                                       scoring="accuracy", error_score="raise")
        print(name, scores[name], flush=True)
    ranking = sorted(models, key=lambda name: scores[name].mean(), reverse=True)
    print("Selected by mean validation accuracy:", ranking[0], flush=True)
    rows = []
    for name in ranking:
        model = models[name].fit(train, labels)
        pred = model.predict(test)
        prob = model.predict_proba(test)[:, 1]
        row = dict(model=name, cv_accuracy=scores[name].mean(), cv_std=scores[name].std(),
                   test_accuracy=accuracy_score(truth, pred), precision=precision_score(truth, pred),
                   recall=recall_score(truth, pred), f1=f1_score(truth, pred),
                   roc_auc=roc_auc_score(truth, prob), brier=brier_score_loss(truth, prob),
                   correct=int(np.sum(pred == truth)), test_rows=len(truth))
        rows.append(row)
        print(row, flush=True)
    filename = "synthetic_alternatives.csv" if alternatives else "synthetic_comparison.csv"
    with Path(__file__).with_name(filename).open("w", newline="", encoding="utf8") as file:
        writer = csv.DictWriter(file, fieldnames=rows[0])
        writer.writeheader()
        writer.writerows(rows)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--alternatives", action="store_true",
                        help="Use three scikit-learn alternatives to the external boosters.")
    with threadpool_limits(limits=2):
        run(parser.parse_args().alternatives)
