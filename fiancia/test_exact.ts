import fetch from "node-fetch";

async function fetchExactIndicators() {
  try {
    const [selicRes, cdiRes, ipcaRes, usdRes] = await Promise.all([
      fetch("https://api.bcb.gov.br/dados/serie/bcdata.sgs.432/dados/ultimos/1?formato=json"),
      fetch("https://api.bcb.gov.br/dados/serie/bcdata.sgs.4389/dados/ultimos/1?formato=json"),
      fetch("https://api.bcb.gov.br/dados/serie/bcdata.sgs.13522/dados/ultimos/1?formato=json"),
      fetch("https://api.hgbrasil.com/finance")
    ]);
    const selicData = await selicRes.json();
    console.log("SELIC:", selicData);
    const usdData = await usdRes.json();
    console.log("USD:", usdData?.results?.currencies?.USD);
  } catch(e) {
    console.error(e)
  }
}
fetchExactIndicators();
