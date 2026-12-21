"""Reproduce the 20,000 synthetic v2 profiles using the eight demo roles."""
import re
from pathlib import Path
import numpy as np
from training.generate_synthetic_data import generate

sql=(Path(__file__).resolve().parents[2]/'supabase/seed/02_companies.sql').read_text(encoding='utf8')
rules={k:np.array(v.split(','),float) for k,v in re.findall(r"\('([^']+)',\s*([0-9., ]+)\)",sql)}
roles=list(rules)
targets=re.findall(r"\('([^']+)',\s*'([^']+)',\s*'(required|preferred)'\)",sql)
skills=sorted({s for _,s,_ in targets}|{'Communication'})
assert len(roles)==8
def inputs(s,counts,relevant,j=None):
    # s in 0..100, counts = projects, internships, certificates, achievements
    if j is None:
        parts=[inputs(s,counts,relevant,k)[:,:2] / ((70+np.dot([15,10,3],rules[roles[k]][5:]==0))/70) for k in range(len(roles))]
        return np.column_stack([np.mean(parts,axis=0),np.minimum(1,counts/[2,1,3,3])])
    role=roles[j]
    cols=[]
    for kind in ['required','preferred']:
        group={v for k,v,h in targets if k==role and h==kind}
        if kind=='required' and rules[role][4]>0:group.add('Communication')
        cols.append(s[:,[skills.index(v) for v in sorted(group)]].mean(axis=1)/100)
    mins=rules[role][5:]
    caps=np.r_[np.maximum(1,mins),3]
    progress=np.minimum(1,relevant[:,j,:]/caps)
    # Redistribute absent experience weights between skill groups.
    active=np.r_[mins>0,True]
    spare=np.array([15,10,3,2])[~active].sum()
    return np.column_stack([np.column_stack(cols)*(70+spare)/70,progress*active])
weights=np.array([55,15,15,10,3,2])
def data(n,seed):
    x,_=generate(n)
    rng=np.random.default_rng(seed+33)
    counts=x[:,4:8].astype(int)
    base=(x[:,9]*.65+x[:,10]*.35)[:,None]
    manual=np.rint(np.clip(base+rng.normal(0,.18,(n,len(skills))),0,1)*100)
    manual[:,skills.index('Communication')]=20*x[:,8]
    attempts=np.where(rng.random(manual.shape)<.45,np.clip(manual+rng.integers(-15,16,manual.shape),0,100),np.nan)
    s=np.where(np.isnan(attempts),manual,attempts)
    relevant=rng.binomial(counts[:,None,:],.55,size=(n,len(roles),4))
    role=rng.integers(len(roles),size=n)
    overall=inputs(s,counts,relevant)
    company=np.empty_like(overall)
    for j in range(len(roles)):
        ix=role==j
        company[ix]=inputs(s[ix],counts[ix],relevant[ix],j)
    return overall,company,dict(academics=x[:,:4],counts=counts,manual=manual,attempts=attempts,relevant=relevant,role=role,skills=np.array(skills))
rng=np.random.default_rng(4861)

def scenario(n):
    # Distinct skill specialisms; uneven skill sets and varied experience.
    m=len(skills)
    centers=rng.uniform(10,95,(n,1))
    bands=rng.normal(0,21,(n,4))
    group=[1 if v in ['Presentation Skills','Communication','Verbal Ability','Teamwork','Adaptability'] else 2 if v in ['Quantitative Aptitude','Logical Reasoning','Problem Solving','Critical Thinking'] else 3 if v in ['C','C++','Embedded Systems','Linux'] else 0 for v in skills]
    actual=np.rint(np.clip(centers+bands[:,group]+rng.normal(0,13,(n,m)),0,100))
    manual=np.clip(actual+rng.integers(-12,13,(n,m)),0,100)
    attempts=np.where(rng.random((n,m))<.5,actual,np.nan)
    return manual,attempts
def revise():
    raw=data(20000,42)[2]
    c,r,j=[raw[k] for k in ['counts','relevant','role']]
    manual,attempts=raw['manual'],raw['attempts']
    manual[10000:],attempts[10000:]=scenario(10000)
    return manual,attempts,c,r,j
