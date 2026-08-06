import React from "react";

// Simple SVG radial gauge, no external chart lib needed for this bit.
function scoreColor(score) {
  if (score >= 65) return "#1f9d55"; // green - High diversion potential
  if (score >= 40) return "#d97706"; // amber - Medium
  return "#dc2626"; // red - Low
}

export default function CircularityGauge({ score, size = 96 }) {
  const radius = size / 2 - 8;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - score / 100);
  const color = scoreColor(score);

  return (
    <div className="gauge" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#e5e7eb"
          strokeWidth="8"
          fill="none"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth="8"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="gauge-label" style={{ color }}>
        {score}
      </div>
    </div>
  );
}
