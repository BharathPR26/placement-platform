"""Synthetic student/company examples. Never use these labels as hiring outcomes."""
import numpy as np
from app.schemas import FEATURES

WEIGHTS = dict(required_skills=.30, preferred_skills=.10, cgpa=.16, school=.08,
               communication=.12, projects=.09, internships=.05, certificates=.04,
               backlogs=.04, achievements=.02)


def generate(n=20000):
    rng = np.random.default_rng(42)
    uniform = lambda low, high: rng.uniform(low, high, n)
    count = lambda high: rng.integers(0, high + 1, n)
    cgpa, tenth, twelfth = uniform(4, 10), uniform(40, 100), uniform(40, 100)
    backlogs, projects, internships = count(4), count(7), count(4)
    certificates, achievements, communication = count(8), count(6), count(4) + 1
    required, preferred = uniform(0, 1), uniform(0, 1)
    min_cgpa, min_tenth, min_twelfth = uniform(5, 9), uniform(50, 85), uniform(50, 85)
    max_backlogs, min_com = count(3), count(4) + 1
    min_projects, min_internships, min_certs = count(4), count(2), count(4)
    cgpa_margin, com_margin = cgpa - min_cgpa, communication - min_com
    columns = [cgpa,tenth,twelfth,backlogs,projects,internships,certificates,achievements,
               communication,required,preferred,min_cgpa,min_tenth,min_twelfth,max_backlogs,
               min_com,min_projects,min_internships,min_certs,cgpa_margin,com_margin]
    assert len(columns) == len(FEATURES)
    signals = dict(required_skills=required, preferred_skills=preferred,
                   cgpa=np.clip(.5 + cgpa_margin / 5, 0, 1),
                   school=((tenth >= min_tenth).astype(float) + (twelfth >= min_twelfth)) / 2,
                   communication=np.clip(.5 + com_margin / 6, 0, 1),
                   projects=projects >= min_projects, internships=internships >= min_internships,
                   certificates=certificates >= min_certs, backlogs=backlogs <= max_backlogs,
                   achievements=achievements / 6)
    outcome = sum(signals[key] * weight for key, weight in WEIGHTS.items()) + uniform(-.07, .07)
    return np.column_stack(columns), (outcome >= .60).astype(int)
