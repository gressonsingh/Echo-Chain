import React from "react";

export default function ListingsTable({ listings, title }) {
  if (!listings.length) {
    return (
      <div>
        <h4>{title}</h4>
        <p className="muted">No matched listings for this filter.</p>
      </div>
    );
  }

  return (
    <div>
      <h4>{title}</h4>
      <table className="listings-table">
        <thead>
          <tr>
            <th>Title (as scraped)</th>
            <th>Type</th>
            <th>Condition</th>
            <th>Price</th>
            <th>Match confidence</th>
          </tr>
        </thead>
        <tbody>
          {listings.map((l) => (
            <tr key={l._id}>
              <td className="listing-title">{l.title}</td>
              <td>{l.listingType === "whole_unit" ? "Whole unit" : "Part"}</td>
              <td>{l.condition}</td>
              <td>${l.price}</td>
              <td>{(l.matchConfidence * 100).toFixed(0)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
