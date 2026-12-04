import json
import joblib
import numpy as np
import shap
from app.schemas import FEATURES

LABELS = dict(zip(FEATURES, (
    "College CGPA", "Class 10 marks", "Class 12 marks", "Current backlogs", "Project experience",
    "Internship experience", "Certificates", "Achievements", "Communication level",
    "Required skills covered", "Preferred skills covered", "Company CGPA requirement",
    "Company Class 10 requirement", "Company Class 12 requirement", "Company backlog allowance",
    "Company communication requirement", "Company project requirement", "Company internship requirement",
    "Company certificate requirement", "CGPA relative to requirement", "Communication relative to requirement"
), strict=True))


def label(score):
    return "ready" if score >= 75 else "near_ready" if score >= 50 else "needs_training"


class Predictor:
    def __init__(self, folder):
        self.metadata = json.loads((folder / "metadata.json").read_text(encoding="utf8"))
        if self.metadata["features"] != list(FEATURES) or self.metadata["model_version"] != folder.name:
            raise ValueError("Incompatible model metadata")
        self.model = joblib.load(folder / "model.joblib")
        self.explainer = shap.TreeExplainer(self.model)

    def predict(self, features):
        row = np.array([[getattr(features, key) for key in FEATURES]])
        probability = float(self.model.predict_proba(row)[0, 1])
        score = round(probability * 100, 1)
        impacts = self.explainer.shap_values(row)[0, :, 1]
        factors = {}
        for direction, sign in (("positive", 1), ("negative", -1)):
            indices = sorted((i for i, v in enumerate(impacts) if sign * v > 0),
                             key=lambda i: -sign * impacts[i])[:3]
            factors[direction] = [dict(feature=FEATURES[i], label=LABELS[FEATURES[i]],
                                       impact=float(impacts[i]), direction=direction) for i in indices]
        return dict(score=score, probability=probability, label=label(score),
                    model_version=self.metadata["model_version"], factors=factors)
