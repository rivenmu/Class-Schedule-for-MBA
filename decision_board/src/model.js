/*
 * R3 校准近似模型 · JavaScript 版（与 r3_calibrated_model.py 逐式对应）
 *
 * 来源：工具/cesim-cheat/analysis/r3_calibrated_model.py（只读移植）
 * 用途：交互沙盘的实时单回合（R3）情景测算，不是平台预测、名次承诺或收益承诺。
 * 校验：scripts/verify.py 会用 Node 加载本文件，与 Python 的六情景输出逐项对账。
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.DecisionModel = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function createEngine(modelData) {
    var C = modelData.constants;
    var state = modelData.state;
    var scenarios = modelData.scenario_defs;

    function rateR3(equityRatio) {
      var curve = 17.023596824986193 * Math.exp(-4.515 * Math.max(0, equityRatio));
      return Math.min(15.0, Math.max(2.0, curve + 1.0));
    }

    function efficiencyR3(op) {
      var target = C.EFF_SCALE * Math.pow(Math.max(0, op), C.EFF_POWER);
      var effP = C.EFF_P_R2 + C.EFF_ALPHA * (target - C.EFF_P_R2);
      return [effP, effP * C.R_EFF_RATIO];
    }

    function anchoredShare(oddsAnchor, price, refPrice, ad, refAd, care, refCare,
                           quality, refQuality, beta, competition) {
      var bp = beta[0], ba = beta[1], bc = beta[2], bq = beta[3];
      var rel = Math.pow(Math.max(price, 1e-6) / refPrice, bp)
        * Math.pow(Math.max(ad, 1.0) / refAd, ba)
        * Math.pow(Math.max(care, 1.0) / refCare, bc)
        * Math.pow(Math.max(quality, 1.0) / refQuality, bq)
        / competition;
      var odds = oddsAnchor * rel;
      return odds / (1.0 + odds);
    }

    function usShare(priceUsd, refPriceEur, ad, care, quality, beta,
                     refAd, refCare, refQuality, refShare, competition) {
      var oddsAnchor = refShare / (1.0 - refShare);
      return anchoredShare(oddsAnchor, priceUsd, refPriceEur * C.FX, ad, refAd,
        care, refCare, quality, refQuality, beta, competition);
    }

    function makeDecision(overrides) {
      var d = {
        price_p_fi: 270.0, price_p_us: 390.0, price_p_bulk: 0.0,
        price_r_fi: 250.0, price_r_us: 370.0, price_r_bulk: 320.0,
        ad_p_fi: 300.0, ad_p_us: 200.0, ad_r_fi: 200.0, ad_r_us: 200.0,
        care_p_fi: 150.0, care_p_us: 100.0, care_p_bulk: 0.0,
        care_r_fi: 100.0, care_r_us: 100.0, care_r_bulk: 30.0,
        prio_p: 'US', prio_r: 'US',
        alloc_p: 53.0, alloc_r: 47.0,
        plant_inv: 80.0, mach_inv: 20.0, op: 200.0, qual_p: 600.0, qual_r: 400.0,
        lt_change: 6800.0, market_p_us: 700.0, market_r_us: 707.0,
        growth_p_fi: 0.0, growth_r_fi: 0.0, next_growth_p: 0.0, next_growth_r: 0.0,
        eff_change_p: -1.1, eff_change_r: -1.1
      };
      if (overrides) {
        Object.keys(overrides).forEach(function (k) { d[k] = overrides[k]; });
      }
      return d;
    }

    function simulate(dec, scen, bidWon) {
      var plantCapR3 = state.plant_cap * (1.0 - C.PLANT_DEP);
      var machCapR3 = state.mach_cap * (1.0 - C.MACH_DEP);
      var plantInv = Number(dec.plant_inv) || 0;
      var machInv = Number(dec.mach_inv) || 0;
      var capacity = Math.min(plantCapR3, machCapR3 + machInv);

      var allocP = Number(dec.alloc_p) / 100.0;
      var allocR = 1.0 - allocP;
      var prodP = capacity * allocP;
      var prodR = capacity * allocR;

      var eff = efficiencyR3(Number(dec.op) || 0);
      var effP = eff[0], effR = eff[1];
      var workers = prodP / effP + prodR / effR;
      var wage = workers * C.WAGE_BASE * C.WAGE_MULT_3SHIFT;
      var retained = (state.workers_p + state.workers_r) * (1.0 - C.ATTRITION);
      var dismissal = Math.max(0.0, retained - workers) * C.WAGE_BASE * C.DISMISS_RATE;

      var sharePFI = anchoredShare(C.ODDS_P_FI_R2, Number(dec.price_p_fi), 263.0,
        Number(dec.ad_p_fi), 300.0, Number(dec.care_p_fi), 150.0,
        Number(dec.qual_p), 600.0, C.BETA_P_FI, scen.fi_comp);
      var shareRFI = anchoredShare(C.ODDS_R_FI_R2, Number(dec.price_r_fi), 210.0,
        Number(dec.ad_r_fi), 200.0, Number(dec.care_r_fi), 100.0,
        Number(dec.qual_r), 200.0, C.BETA_R_FI, scen.fi_comp);
      var demandPFI = C.FI_MARKET_P_R2 * scen.fi_p_mult * sharePFI;
      var demandRFI = C.FI_MARKET_R_R2 * scen.fi_r_mult * shareRFI;

      var demandPUS = scen.us_p_market * usShare(Number(dec.price_p_us), 263.0,
        Number(dec.ad_p_us), Number(dec.care_p_us), Number(dec.qual_p),
        C.BETA_P_US, 300.0, 150.0, 600.0, scen.us_ref_p, scen.us_comp);
      var demandRUS = scen.us_r_market * usShare(Number(dec.price_r_us), 210.0,
        Number(dec.ad_r_us), Number(dec.care_r_us), Number(dec.qual_r),
        C.BETA_R_US, 200.0, 100.0, 200.0, scen.us_ref_r, scen.us_comp);

      function allocate(prod, dFI, dUS, priority) {
        var sellFI, sellUS;
        if (priority === 'US') {
          sellUS = Math.min(prod, dUS);
          sellFI = Math.min(Math.max(0.0, prod - sellUS), dFI);
        } else {
          sellFI = Math.min(prod, dFI);
          sellUS = Math.min(Math.max(0.0, prod - sellFI), dUS);
        }
        return [sellFI, sellUS, Math.max(0.0, prod - sellFI - sellUS)];
      }

      var aP = allocate(prodP, demandPFI, demandPUS, String(dec.prio_p));
      var aR = allocate(prodR, demandRFI, demandRUS, String(dec.prio_r));
      var sellPFI = aP[0], sellPUS = aP[1], invP = aP[2];
      var sellRFI = aR[0], sellRUS = aR[1], invR = aR[2];

      var revenue = sellPFI * Number(dec.price_p_fi)
        + sellPUS * Number(dec.price_p_us) / C.FX
        + sellRFI * Number(dec.price_r_fi)
        + sellRUS * Number(dec.price_r_us) / C.FX;

      var raw = prodP * C.RAW_P + prodR * C.RAW_R;
      var transport = (sellPFI + sellRFI) * C.TR_FI + (sellPUS + sellRUS) * C.TR_US;
      var wageUnitP = C.WAGE_BASE * C.WAGE_MULT_3SHIFT / effP;
      var wageUnitR = C.WAGE_BASE * C.WAGE_MULT_3SHIFT / effR;
      var endInvVal = invP * (C.RAW_P + wageUnitP) + invR * (C.RAW_R + wageUnitR);
      var variableCost = raw + wage + transport - endInvVal;

      var marketing = Number(dec.ad_p_fi) + Number(dec.ad_p_us)
        + Number(dec.ad_r_fi) + Number(dec.ad_r_us)
        + Number(dec.care_p_fi) + Number(dec.care_p_us)
        + Number(dec.care_r_fi) + Number(dec.care_r_us)
        + (Number(dec.care_p_bulk) || 0) + (Number(dec.care_r_bulk) || 0)
        + C.RESEARCH;
      var holding = (invP + invR) * C.HOLD_UNIT;
      var misc = C.ADMIN + Number(dec.qual_p) + Number(dec.qual_r)
        + Number(dec.op) + holding;
      var ebitda = revenue - variableCost - marketing - misc - dismissal;

      var capex = plantInv * C.PLANT_CAPEX + machInv * C.MACH_CAPEX;
      var depreciation = state.plant_net * C.PLANT_DEP + state.mach_net * C.MACH_DEP
        + machInv * C.MACH_CAPEX * C.MACH_DEP;
      var ebit = ebitda - depreciation;

      var ar = revenue * C.AR_DAYS / 365.0;
      var ap = raw * C.AP_DAYS / 365.0;
      var ltChange = Number(dec.lt_change) || 0;
      var ltEnd = state.lt + ltChange;
      var plantNetEnd = state.plant_net * (1.0 - C.PLANT_DEP) + plantInv * C.PLANT_CAPEX;
      var machNetEnd = state.mach_net * (1.0 - C.MACH_DEP)
        + machInv * C.MACH_CAPEX * (1.0 - C.MACH_DEP);

      var prepay = 0.0;
      if (bidWon) {
        prepay = 35.0 * Number(dec.price_r_bulk) * 0.10;
      }

      var profit = 0.0;
      var short = 0.0;
      var cashEnd = state.cash;
      var rate = rateR3(state.equity / Math.max(1.0, state.equity + state.lt));
      var intIncome = 0.0, ltInterest = 0.0, stInterest = 0.0, tax = 0.0;
      var iter = 0;
      for (iter = 0; iter < 300; iter++) {
        var cashPre = state.cash + profit + depreciation
          - (ar - state.ar) - endInvVal + (ap - state.ap)
          - capex + ltChange + prepay;
        short = cashPre < C.MIN_CASH ? Math.max(0.0, C.MIN_CASH - cashPre) : 0.0;
        cashEnd = cashPre + short;
        var equity = state.equity + profit;
        var assets = plantNetEnd + machNetEnd + endInvVal + ar + cashEnd;
        var eqRatio = assets > 0 ? equity / assets : 0.0;
        rate = rateR3(eqRatio);
        intIncome = C.CASH_YIELD * 0.5 * (state.cash + cashEnd);
        ltInterest = 0.5 * (state.lt + ltEnd) * rate / 100.0;
        stInterest = short > 0 ? 0.5 * short * (rate + C.SHORT_PREMIUM) / 100.0 : 0.0;
        var pretax = ebit + intIncome - ltInterest - stInterest;
        tax = pretax > 0 ? C.TAX_RATE * pretax : 0.0;
        var newProfit = pretax - tax;
        if (Math.abs(newProfit - profit) < 1e-10) {
          profit = newProfit;
          break;
        }
        profit = 0.5 * profit + 0.5 * newProfit;
      }

      var cashPreF = state.cash + profit + depreciation
        - (ar - state.ar) - endInvVal + (ap - state.ap)
        - capex + ltChange + prepay;
      short = cashPreF < C.MIN_CASH ? Math.max(0.0, C.MIN_CASH - cashPreF) : 0.0;
      cashEnd = cashPreF + short;
      var equityEnd = state.equity + profit;
      var assetsEnd = plantNetEnd + machNetEnd + endInvVal + ar + cashEnd;
      var eqRatioEnd = assetsEnd > 0 ? equityEnd / assetsEnd : 0.0;
      rate = rateR3(eqRatioEnd);
      intIncome = C.CASH_YIELD * 0.5 * (state.cash + cashEnd);
      ltInterest = 0.5 * (state.lt + ltEnd) * rate / 100.0;
      stInterest = short > 0 ? 0.5 * short * (rate + C.SHORT_PREMIUM) / 100.0 : 0.0;
      var pretaxF = ebit + intIncome - ltInterest - stInterest;
      tax = pretaxF > 0 ? C.TAX_RATE * pretaxF : 0.0;
      profit = pretaxF - tax;

      var avgEquity = (state.equity + equityEnd) / 2.0;
      var avgCapital = (state.equity + state.lt + equityEnd + ltEnd) / 2.0;

      return {
        capacity: capacity,
        plant_cap_r3: plantCapR3,
        mach_cap_r3: machCapR3,
        prod_p: prodP, prod_r: prodR,
        eff_p: effP, eff_r: effR,
        workers: workers, wage: wage, dismissal: dismissal,
        demand_p_fi: demandPFI, demand_r_fi: demandRFI,
        demand_p_us: demandPUS, demand_r_us: demandRUS,
        sell_p_fi: sellPFI, sell_p_us: sellPUS,
        sell_r_fi: sellRFI, sell_r_us: sellRUS,
        inv_p: invP, inv_r: invR, end_inv_val: endInvVal,
        revenue: revenue, raw: raw, transport: transport,
        variable_cost: variableCost, gross_profit: revenue - variableCost,
        marketing: marketing, misc: misc, holding: holding,
        ebitda: ebitda, capex: capex, depreciation: depreciation,
        ebit: ebit, ar: ar, ap: ap, lt_end: ltEnd, prepay: prepay,
        plant_net_end: plantNetEnd, mach_net_end: machNetEnd,
        cash_end: cashEnd, equity: equityEnd, assets: assetsEnd,
        eq_ratio: eqRatioEnd, rate: rate,
        int_income: intIncome, lt_interest: ltInterest, st_interest: stInterest,
        pretax: pretaxF, tax: tax, profit: profit, short: short,
        roe: avgEquity > 0 ? profit / avgEquity * 100.0 : null,
        roce: avgCapital > 0 ? ebit / avgCapital * 100.0 : null,
        net_margin: revenue > 0 ? profit / revenue * 100.0 : null,
        gross_margin: revenue > 0 ? (revenue - variableCost) / revenue * 100.0 : null,
        ebitda_margin: revenue > 0 ? ebitda / revenue * 100.0 : null,
        revenue_change: (revenue / state.revenue - 1.0) * 100.0,
        cash_bridge: {
          opening: state.cash,
          profit: profit,
          depreciation: depreciation,
          delta_ar: -(ar - state.ar),
          end_inv: -endInvVal,
          delta_ap: ap - state.ap,
          capex: -capex,
          lt_change: ltChange,
          prepay: prepay,
          short: short,
          closing: cashEnd
        },
        iterations: iter
      };
    }

    function evaluate(dec, bidWon) {
      var out = {};
      Object.keys(scenarios).forEach(function (sid) {
        out[sid] = simulate(dec, scenarios[sid], bidWon);
      });
      return out;
    }

    return {
      constants: C,
      state: state,
      scenarios: scenarios,
      rateR3: rateR3,
      efficiencyR3: efficiencyR3,
      makeDecision: makeDecision,
      simulate: simulate,
      evaluate: evaluate,
      baselineDecision: makeDecision(modelData.baseline ? modelData.baseline.decision : null)
    };
  }

  return { createEngine: createEngine };
});
