"""From ml-service run python -m training.train_readiness.
Synthetic preparation points are not placement outcomes.
"""
import json
from pathlib import Path
import numpy as np
from threadpoolctl import threadpool_limits

def fit(x, seed):
    # Inputs are fractions of the 100 points earned in each category.
    rng = np.random.default_rng(seed)
    sizes = [6, 64, 32, 16, 1]
    weights = [rng.uniform(.1, 1.9, (i,j)) / i for i,j in zip(sizes,sizes[1:])]
    weights[0] *= 6
    bias = [np.zeros(j) for j in sizes[1:]]
    params = weights + bias
    first = [np.zeros_like(p) for p in params]
    second = [np.zeros_like(p) for p in params]
    step = 0
    for epoch in range(45):
        for batch in np.array_split(rng.permutation(len(x)), 64):
            a = [x[batch]]
            for w,b in zip(weights,bias):
                a.append(np.maximum(0, a[-1] @ w + b))
            delta = (a[-1] - a[0].sum(axis=1,keepdims=True)) / len(batch)
            grads = [None]*8
            for i in reversed(range(4)):
                delta *= a[i+1] > 0
                grads[i] = a[i].T @ delta
                grads[i+4] = delta.sum(axis=0)
                delta = delta @ weights[i].T
            step += 1
            for k,(p,g) in enumerate(zip(params,grads)):
                first[k] = .9*first[k] + .1*g
                second[k] = .999*second[k] + .001*g*g
                rate = .00025 * (.1 if epoch >= 30 else 1)
                p -= rate * first[k] / (np.sqrt(second[k])+1e-8)
                if k < 4:
                    np.maximum(0,p,out=p)
    return [(w.round(9),b.round(9)) for w,b in zip(weights,bias)]

def predict(layers,x):
    for w,b in layers:
        x = np.maximum(0,x@w+b)
    return x[:,0]

if __name__ == '__main__':
    from training.readiness_data import inputs, weights, revise
    manual,attempts,counts,relevant,roles=revise()
    s = np.where(np.isnan(attempts),manual,attempts)
    overall = inputs(s,counts,relevant)
    company = np.empty_like(overall)
    for j in np.unique(roles):
        idx = roles==j
        company[idx] = inputs(s[idx],counts[idx],relevant[idx],j)
    # Mirror the endpoint normalization used by Express for each role.
    full_company = np.empty_like(company)
    for j in np.unique(roles):
        idx = roles==j
        full_company[idx] = inputs(np.full_like(s[idx],100),np.full_like(counts[idx],10),
                                   np.full_like(relevant[idx],10),j)
    out = {}
    with threadpool_limits(limits=1):
        for name,features in [('overall',overall),('company',company)]:
            x = features * weights / 100
            layers = fit(x[:16000],42)
            test = x[16000:]
            full = np.ones_like(test) if name=='overall' else full_company[16000:]
            low = predict(layers,np.zeros_like(test))
            high = predict(layers,full*weights/100)
            scores = np.clip((predict(layers,test)-low)/(high-low),0,1)
            error = abs(np.floor(scores*1000+.5)/10-test.sum(axis=1)*100)
            print(name,'test MAE',error.mean(),'max',error.max(),flush=True)
            assert all((w>=0).all() for w,b in layers) and error.max()<1
            out[name] = [dict(w=w.T.tolist(),b=b.tolist()) for w,b in layers]
    (Path(__file__).resolve().parents[2]/'backend/src/ml/readiness.json').write_text(json.dumps(out,separators=(',',':')))
