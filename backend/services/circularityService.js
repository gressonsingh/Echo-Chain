/**
 * circularityService.js
 * -----------------------
 * Stand-in for the PySpark aggregation jobs that build the Silver/Gold
 * Delta Lake layers, plus the DAX-measure logic that would normally live
 * inside PowerBI. Here it's plain JS aggregation, but the shape of the
 * pipeline (raw -> matched -> aggregated -> scored) is the same.
 *
 * Circularity Score formula
 * --------------------------
 * For a given SKU:
 *   resaleRetention        = avgWholeUnitResalePrice / msrp
 *   weightedFailureRate    = sum(componentFailureRate * componentCostShare)
 *   avgPartsValueRetention = mean(componentValueRetention) across components
 *                            that had at least one matched parts listing
 *
 *   circularityScore = round(100 * (
 *       0.55 * resaleRetention +
 *       0.30 * (1 - weightedFailureRate) +
 *       0.15 * avgPartsValueRetention
 *   ))
 *
 * Interpretation: a product scores high when it still commands a decent
 * resale price AND doesn't fail a lot AND/or has components (even if the
 * whole unit is beat up) that hold real salvage value -- exactly the
 * "motherboard fails but display resells well" pattern from the brief.
 *
 * Per-component recommendation logic
 * ------------------------------------
 *   High failure rate (>15%) + high value retention (>40% of mfg cost)
 *     -> "High buy-back & refurbishment potential"
 *   High failure rate (>15%) + low value retention
 *     -> "High failure, low salvage value -- recycle/material recovery only"
 *   Low failure rate + high value retention
 *     -> "Durable & valuable -- prioritize resale, not teardown"
 *   Otherwise
 *     -> "Standard lifecycle -- no special action"
 */

const HIGH_FAILURE_THRESHOLD = 0.15;
const HIGH_VALUE_RETENTION_THRESHOLD = 0.4;

function mean(arr) {
  if (!arr.length) return null;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function recommend(failureRate, valueRetention) {
  const highFailure = failureRate >= HIGH_FAILURE_THRESHOLD;
  const highValue = valueRetention !== null && valueRetention >= HIGH_VALUE_RETENTION_THRESHOLD;

  if (highFailure && highValue) return "High buy-back & refurbishment potential";
  if (highFailure && !highValue) return "High failure, low salvage value -- recycle/material recovery only";
  if (!highFailure && highValue) return "Durable & valuable -- prioritize resale, not teardown";
  return "Standard lifecycle -- no special action";
}

function landfillDiversionLabel(score) {
  if (score >= 65) return "High";
  if (score >= 40) return "Medium";
  return "Low";
}

/**
 * Builds the Gold-layer CircularityScore document for one product.
 *
 * @param {object} product   Mongoose Product doc (or plain object): { sku, modelName, category, msrp, components }
 * @param {Array}  warranties Warranty docs for this sku: [{ component, unitsSold, warrantyClaims }]
 * @param {Array}  listings   Silver-layer listings already matched to this sku
 * @returns {object} a document matching the CircularityScore schema (minus mongoose-specific fields)
 */
function computeCircularityScore(product, warranties, listings) {
  const totalBomCost = product.components.reduce((sum, c) => sum + c.cost, 0);

  const warrantyByComponent = Object.fromEntries(warranties.map((w) => [w.component, w]));

  const wholeUnitListings = listings.filter((l) => l.listingType === "whole_unit");
  const avgWholeUnitResalePrice = wholeUnitListings.length
    ? mean(wholeUnitListings.map((l) => l.price))
    : null;
  const resaleRetention = avgWholeUnitResalePrice !== null ? avgWholeUnitResalePrice / product.msrp : 0;

  let weightedFailureRateAcc = 0;
  const componentInsights = [];
  const valueRetentions = [];

  for (const component of product.components) {
    const costShare = component.cost / totalBomCost;
    const warranty = warrantyByComponent[component.category];
    const failureRate = warranty ? warranty.warrantyClaims / warranty.unitsSold : 0;
    weightedFailureRateAcc += failureRate * costShare;

    const partsListings = listings.filter(
      (l) => l.listingType === "parts" && l.matchedComponentCategory === component.category
    );
    const avgPartsResalePrice = partsListings.length ? mean(partsListings.map((l) => l.price)) : null;
    const valueRetention = avgPartsResalePrice !== null ? avgPartsResalePrice / component.cost : null;
    if (valueRetention !== null) valueRetentions.push(valueRetention);

    componentInsights.push({
      category: component.category,
      name: component.name,
      manufacturingCost: component.cost,
      costShare: Number(costShare.toFixed(4)),
      failureRate: Number(failureRate.toFixed(4)),
      avgPartsResalePrice: avgPartsResalePrice !== null ? Number(avgPartsResalePrice.toFixed(2)) : null,
      partsListingCount: partsListings.length,
      valueRetention: valueRetention !== null ? Number(valueRetention.toFixed(4)) : null,
      recommendation: recommend(failureRate, valueRetention)
    });
  }

  const avgPartsValueRetention = valueRetentions.length ? mean(valueRetentions) : 0;

  const rawScore =
    100 *
    (0.55 * resaleRetention + 0.3 * (1 - weightedFailureRateAcc) + 0.15 * avgPartsValueRetention);
  const circularityScore = Math.max(0, Math.min(100, Math.round(rawScore)));

  return {
    sku: product.sku,
    modelName: product.modelName,
    category: product.category,
    msrp: product.msrp,
    wholeUnitListingCount: wholeUnitListings.length,
    avgWholeUnitResalePrice: avgWholeUnitResalePrice !== null ? Number(avgWholeUnitResalePrice.toFixed(2)) : null,
    resaleRetention: Number(resaleRetention.toFixed(4)),
    weightedFailureRate: Number(weightedFailureRateAcc.toFixed(4)),
    avgPartsValueRetention: Number(avgPartsValueRetention.toFixed(4)),
    circularityScore,
    landfillDiversionPotential: landfillDiversionLabel(circularityScore),
    components: componentInsights.sort((a, b) => b.costShare - a.costShare),
    computedAt: new Date()
  };
}

module.exports = { computeCircularityScore, recommend, landfillDiversionLabel };
