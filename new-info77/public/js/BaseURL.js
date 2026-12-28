const DataConfig = {
  baseUrl: "https://api.gusts.cloud/api/compatible/{id}/finance_info",
  removePath: "/{id}/finance_info",
  dbUrl:
    "https://api.gusts.cloud/api/compatible/finance_info/dynamic-db.json?num=40&thirdCategoryIds=2234,2235,2236,2237,2238,2239,2240&created_at=2026-7-6",
};

async function getCategoryOrder() {
  const response = await fetch(DataConfig.dbUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch category order: ${response.status}`);
  }
  const data = await response.json();

  if (Array.isArray(data) && data.length > 0 && data[0] && data[0].info1) {
    
    return data[0].info1;
  }
}

window.DataConfig = DataConfig;
window.getCategoryOrder = getCategoryOrder;
