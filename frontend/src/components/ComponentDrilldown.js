import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from "recharts";

const recommendationClass = (rec) => {
  if (rec.startsWith("High buy-back")) return "rec rec-good";
  if (rec.startsWith("High failure")) return "rec rec-bad";
  if (rec.startsWith("Durable")) return "rec rec-neutral";
  return "rec";
};

export default function ComponentDrilldown({ components }) {
  const chartData = components.map((c) => ({
    name: c.name,
    "Failure rate %": Number((c.failureRate * 100).toFixed(1)),
    "Value retention %": c.valueRetention !== null ? Number((c.valueRetention * 100).toFixed(1)) : 0,
    "Cost share %": Number((c.costShare * 100).toFixed(1))
  }));

  return (
    <div>
      <div style={{ width: "100%", height: 340 }}>
        <ResponsiveContainer>
          <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 60 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" angle={-30} textAnchor="end" interval={0} height={80} fontSize={12} />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="Failure rate %" fill="#dc2626" />
            <Bar dataKey="Value retention %" fill="#1f9d55" />
            <Bar dataKey="Cost share %" fill="#6b7280" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <table className="component-table">
        <thead>
          <tr>
            <th>Component</th>
            <th>Mfg. cost</th>
            <th>Failure rate</th>
            <th>Avg parts resale</th>
            <th>Value retention</th>
            <th>Recommendation</th>
          </tr>
        </thead>
        <tbody>
          {components.map((c) => (
            <tr key={c.category}>
              <td>{c.name}</td>
              <td>${c.manufacturingCost}</td>
              <td>{(c.failureRate * 100).toFixed(1)}%</td>
              <td>{c.avgPartsResalePrice !== null ? `$${c.avgPartsResalePrice}` : "no listings"}</td>
              <td>{c.valueRetention !== null ? `${(c.valueRetention * 100).toFixed(0)}%` : "—"}</td>
              <td>
                <span className={recommendationClass(c.recommendation)}>{c.recommendation}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
