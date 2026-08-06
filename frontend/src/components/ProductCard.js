import React from "react";
import { Link } from "react-router-dom";
import CircularityGauge from "./CircularityGauge";

const diversionBadgeClass = {
  High: "badge badge-high",
  Medium: "badge badge-medium",
  Low: "badge badge-low"
};

export default function ProductCard({ score }) {
  return (
    <Link to={`/product/${score.sku}`} className="product-card">
      <div className="product-card-top">
        <CircularityGauge score={score.circularityScore} />
        <div className="product-card-info">
          <h3>{score.modelName}</h3>
          <p className="muted">{score.category} · MSRP ${score.msrp.toLocaleString()}</p>
          <span className={diversionBadgeClass[score.landfillDiversionPotential]}>
            {score.landfillDiversionPotential} landfill diversion
          </span>
        </div>
      </div>
      <div className="product-card-metrics">
        <div>
          <span className="metric-value">
            {score.avgWholeUnitResalePrice ? `$${score.avgWholeUnitResalePrice}` : "—"}
          </span>
          <span className="metric-label">Avg resale price</span>
        </div>
        <div>
          <span className="metric-value">{(score.resaleRetention * 100).toFixed(0)}%</span>
          <span className="metric-label">Value retention</span>
        </div>
        <div>
          <span className="metric-value">{(score.weightedFailureRate * 100).toFixed(1)}%</span>
          <span className="metric-label">Weighted failure rate</span>
        </div>
        <div>
          <span className="metric-value">{score.wholeUnitListingCount}</span>
          <span className="metric-label">Matched listings</span>
        </div>
      </div>
    </Link>
  );
}
