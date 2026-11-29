const model = require("./risk_model.json");

function predictRisk(f) {
    let z = model.intercept
    const parts = [];
    model.features.forEach((name, i) => {
        const c = ((f[name] - model.mean[i]) / model.scale[i]) * model.coef[i];
        z += c;
        parts.push({ name, contribution: c });
    });
    const p = 1 / (1 + Math.exp(-z));
    return { probability: p, parts: parts.sort((a, b) => b.contribution - a.contribution) };
}

module.exports = { predictRisk };