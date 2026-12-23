export interface Job {
  company: string;
  role: string;
  dates: string;
  text: readonly string[];
  uses?: string;
}

export const JOBS: readonly Job[] = [
  {
    company: 'Admrls',
    role: 'Full stack developer',
    dates: 'August 2025 to now',
    text: [
      'I work on two products. One runs teams of AI agents on Microsoft AutoGen, where I work on task routing, access control, tracing and recovery for when an agent fails.',
      'The other is a video conferencing product becoming a SaaS, where I work on keeping tenants separate and recordings secure.',
    ],
    uses: 'Python, FastAPI, PostgreSQL, React, Docker, Kubernetes',
  },
  {
    company: 'CrftHQ',
    role: 'Technical specialist',
    dates: 'July 2025 to now',
    text: [
      'Automation for a student-run accelerator with more than 30,000 creators, starting with its email outreach.',
    ],
  },
  {
    company: 'Sundaram Finance',
    role: 'Data science intern',
    dates: 'May to July 2025',
    text: [
      'Built a churn model on a public bank dataset of 10,000 customers. It catches 73% of the people who leave, up from 21% in the first version, and shows why each one was flagged.',
    ],
    uses: 'Python, scikit-learn, XGBoost, SHAP',
  },
];
