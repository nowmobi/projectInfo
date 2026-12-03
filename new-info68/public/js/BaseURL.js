
const baseConfig = {
  baseUrl: "https://api.crepuscular.fun/api/compatible",
  categoryUrl: "https://api.crepuscular.fun/api/compatible/finance_info/dynamic-db.json?num=40&thirdCategoryIds=6044,6045,415,417,2214,2217,2218,2221",
  dataUrl: "./dynamic-data.json"
};


export const remoteDataConfig = {
  baseConfig,
  
  buildArticleDetailUrl(articleId) {
    return `${baseConfig.baseUrl.replace(/\/$/, '')}/${articleId}/finance_info/dynamic-data.json`;
  },
  
  buildImageUrl(articleId, imgName) {
    return !articleId || !imgName ? '' : 
           imgName.startsWith('http://') || imgName.startsWith('https://') ? imgName : '';
  }
};


export const BASE_URL = baseConfig.baseUrl;
export const DATA_URL = baseConfig.dataUrl;
export const Category_URL = baseConfig.categoryUrl;


