"use client";

import { useState } from "react";
import type { Portfolio } from "@/types/portfolio";

export function ProcessWizard({ steps }: { steps: Portfolio["process"] }) {
  const [current, setCurrent] = useState(0);
  return (
    <section className="wizard">
      <div className="wizard-main">
        <nav aria-label="Process steps">
          {steps.map((step, i) => (
            <button
              key={step.title}
              aria-pressed={i === current}
              onClick={() => setCurrent(i)}
            >
              {step.title}
            </button>
          ))}
        </nav>
        <div>
          <h3>{steps[current].title}</h3>
          <small>
            Step {current + 1} of {steps.length}
          </small>
          <p>{steps[current].body}</p>
        </div>
      </div>
      <div className="wizard-bar">
        <progress
          value={current + 1}
          max={steps.length}
          aria-label="Process progress"
        />
        <button
          className="action"
          disabled={!current}
          onClick={() => setCurrent(current - 1)}
        >
          Back
        </button>
        <button
          className="action"
          disabled={current === steps.length - 1}
          onClick={() => setCurrent(current + 1)}
        >
          Next
        </button>
      </div>
    </section>
  );
}
