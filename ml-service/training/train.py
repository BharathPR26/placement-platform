import json
import os
from datetime import datetime, timezone
from pathlib import Path

import joblib
import sklearn
from dotenv import load_dotenv
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, f1_score, roc_auc_score
from sklearn.model_selection import train_test_split
from app.schemas import FEATURES
from training.generate_synthetic_data import generate, WEIGHTS


def train():
    load_dotenv()
    version = os.getenv("MODEL_VERSION", "rf-1.0.0")
    folder = Path(os.getenv("MODEL_DIR", "models")) / version
    folder.mkdir(parents=True, exist_ok=True)
    x, y = generate()
    x_train, x_test, y_train, y_test = train_test_split(x, y, test_size=.2, random_state=42, stratify=y)
    model = RandomForestClassifier(n_estimators=96, max_depth=12, min_samples_leaf=4, random_state=42, n_jobs=1)
    model.fit(x_train, y_train)
    predictions = model.predict(x_test)
    metrics = dict(accuracy=accuracy_score(y_test, predictions), f1=f1_score(y_test, predictions),
                   roc_auc=roc_auc_score(y_test, model.predict_proba(x_test)[:, 1]))
    metadata = dict(model_version=version, training_date=datetime.now(timezone.utc).isoformat(),
                    synthetic=True, seed=42, training_rows=len(y_train), test_rows=len(y_test),
                    features=list(FEATURES), metrics=metrics, generator_weights=WEIGHTS,
                    generator="See training/generate_synthetic_data.py. Weighted sum plus uniform noise [-0.07,0.07], threshold 0.60.",
                    sklearn_version=sklearn.__version__)
    joblib.dump(model, folder / "model.joblib", compress=3)
    (folder / "metadata.json").write_text(json.dumps(metadata, indent=2), encoding="utf8")
    print(json.dumps(metrics))


if __name__ == "__main__":
    train()
