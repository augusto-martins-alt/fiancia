const fetchOil = async () => {
    try {
        const yahoo = await fetch("https://query1.finance.yahoo.com/v8/finance/chart/BZ=F").then(r => r.json());
        console.log("Yahoo", yahoo.chart.result[0].meta.regularMarketPrice);
    } catch(e) {
        console.log("Yahoo error", e);
    }
};

fetchOil();
