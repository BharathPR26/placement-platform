"""Run python -m training.readiness_retest from ml-service."""
import csv
from pathlib import Path
import numpy as np
from sklearn.neural_network import MLPClassifier
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.ensemble import StackingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, f1_score, brier_score_loss
from threadpoolctl import threadpool_limits
from training.generate_synthetic_data import generate

def run():
    x,y=generate()
    rows=[]
    for seed in (42, 73, 105):
        a,b,c,d=train_test_split(x,y,test_size=.2,stratify=y,random_state=seed)
        models={'ANN':make_pipeline(StandardScaler(),MLPClassifier(hidden_layer_sizes=(32,16),
            early_stopping=True, random_state=seed, max_iter=200)),
            'Histogram Gradient Boosting':HistGradientBoostingClassifier(max_iter=200,early_stopping=False,random_state=seed)}
        try:
            from catboost import CatBoostClassifier
        except ModuleNotFoundError as e:
            print(e,flush=True)
        else:
            models['CatBoost']=CatBoostClassifier(iterations=200,learning_rate=.1,random_seed=seed,
                verbose=False,thread_count=2,allow_writing_files=False)
            from xgboost import XGBClassifier
            from lightgbm import LGBMClassifier
            models['XGBoost']=XGBClassifier(n_estimators=200,learning_rate=.1,random_state=seed,n_jobs=2)
            models['LightGBM']=LGBMClassifier(n_estimators=200,random_state=seed,n_jobs=2,verbosity=-1)
            # Meta-learner sees only out-of-fold predictions within the training split.
            models['Stack']=StackingClassifier(
                estimators=[(k,models[k]) for k in ('XGBoost','LightGBM','CatBoost')],
                final_estimator=LogisticRegression(max_iter=1000),
                cv=StratifiedKFold(5,shuffle=True,random_state=seed),
                stack_method='predict_proba',n_jobs=1)
        for name,m in models.items():
            p=m.fit(a,c).predict_proba(b)[:,1]
            pred=p>=.5
            row=dict(model=name,seed=seed,accuracy=accuracy_score(d,pred),f1=f1_score(d,pred),
                     brier=brier_score_loss(d,p),ready_precision=d[p>=.75].mean(),ready_count=int(sum(p>=.75)))
            rows.append(row)
            print(row,flush=True)
    with Path(__file__).with_suffix('.csv').open('w',newline='') as f:
        w=csv.DictWriter(f,fieldnames=rows[0])
        w.writeheader()
        w.writerows(rows)

if __name__=='__main__':
    with threadpool_limits(limits=2):
        run()
