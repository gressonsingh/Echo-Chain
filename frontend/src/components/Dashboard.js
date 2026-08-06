import React, { useEffect, useState, useCallback } from "react";
import { getSummary, getCircularityScores, refreshPipeline } from "../api/api";
import ProductCard from "./ProductCard";

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [scores, setScores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [sortBy, setSortBy] = useState("circularityScore");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [summaryData, scoreData] = await Promise.all([getSummary(), getCircularityScores()]);
      setSummary(summaryData);
      setScores(scoreData);
      setError(null);
    } catch (err) {
      setError(
        "Could not reach the EchoChain API. Is the backend running (npm start in /backend) and seeded (npm run seed)?"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshPipeline();
      await load();
    } catch (err) {
      setError("Pipeline refresh failed.");
    } finally {
      setRefreshing(false);
    }
  };

  const sorted = [...scores].sort((a, b) => b[sortBy] - a[sortBy]);

  if (loading) return <div className="state-message">Loading circularity dashboard…</div>;
  if (error) return <div className="state-message error">{error}</div>;

  return (
    <div>
      <div className="summary-bar">
        <div className="summary-stat">
          <span className="summary-value">{summary.productCount}</span>
          <span className="summary-label">Products tracked</span>
        </div>
        <div className="summary-stat">
          <span className="summary-value">{summary.avgCircularityScore}</span>
          <span className="summary-label">Avg circularity score</span>
        </div>
        <div className="summary-stat">
          <span className="summary-value">{summary.highDiversionCount}</span>
          <span className="summary-label">High diversion-potential SKUs</span>
        </div>
        <div className="summary-stat">
          <span className="summary-value">
            {summary.matchedListings}/{summary.totalListings}
          </span>
          <span className="summary-label">Listings matched ({(summary.matchRate * 100).toFixed(0)}%)</span>
        </div>
        <button className="btn-refresh" onClick={handleRefresh} disabled={refreshing}>
          {refreshing ? "Running spider + pipeline…" : "Run scrape + refresh pipeline"}
        </button>
      </div>

      <div className="toolbar">
        <label>
          Sort by:&nbsp;
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="circularityScore">Circularity score</option>
            <option value="resaleRetention">Resale retention</option>
            <option value="weightedFailureRate">Failure rate</option>
            <option value="wholeUnitListingCount">Listing volume</option>
          </select>
        </label>
      </div>

      <div className="product-grid">
        {sorted.map((score) => (
          <ProductCard key={score.sku} score={score} />
        ))}
      </div>
    </div>
  );
}
