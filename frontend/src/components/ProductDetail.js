import React, { useEffect, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { getCircularityDetail, getListings } from "../api/api";
import CircularityGauge from "./CircularityGauge";
import ComponentDrilldown from "./ComponentDrilldown";
import ListingsTable from "./ListingsTable";

export default function ProductDetail() {
  const { sku } = useParams();
  const [detail, setDetail] = useState(null);
  const [wholeUnitListings, setWholeUnitListings] = useState([]);
  const [partsListings, setPartsListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [d, whole, parts] = await Promise.all([
        getCircularityDetail(sku),
        getListings({ sku, type: "whole_unit" }),
        getListings({ sku, type: "parts" })
      ]);
      setDetail(d);
      setWholeUnitListings(whole);
      setPartsListings(parts);
      setError(null);
    } catch (err) {
      setError("Could not load product detail.");
    } finally {
      setLoading(false);
    }
  }, [sku]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <div className="state-message">Loading product detail…</div>;
  if (error) return <div className="state-message error">{error}</div>;
  if (!detail) return null;

  return (
    <div>
      <Link to="/" className="back-link">
        ← Back to dashboard
      </Link>

      <div className="detail-header">
        <CircularityGauge score={detail.circularityScore} size={120} />
        <div>
          <h2>{detail.modelName}</h2>
          <p className="muted">
            {detail.category} · MSRP ${detail.msrp.toLocaleString()} · Landfill diversion potential:{" "}
            <strong>{detail.landfillDiversionPotential}</strong>
          </p>
          <p className="muted">
            Avg whole-unit resale: {detail.avgWholeUnitResalePrice ? `$${detail.avgWholeUnitResalePrice}` : "n/a"}{" "}
            ({(detail.resaleRetention * 100).toFixed(1)}% of MSRP) across {detail.wholeUnitListingCount} matched
            listings.
          </p>
        </div>
      </div>

      <section>
        <h3>Component-level circularity breakdown</h3>
        <p className="muted">
          Failure rate (from internal warranty data) vs. resale value retention (from matched secondary-market
          parts listings) — this is what drives buy-back &amp; refurbishment recommendations.
        </p>
        <ComponentDrilldown components={detail.components} />
      </section>

      <section className="listings-section">
        <ListingsTable listings={wholeUnitListings} title="Matched whole-unit listings" />
        <ListingsTable listings={partsListings} title="Matched parts listings" />
      </section>
    </div>
  );
}
