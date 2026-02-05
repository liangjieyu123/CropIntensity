// Google Earth Engine (GEE) 示例：下载 Sentinel-2 SR 影像到 Google Drive
// 使用说明：
// 1) 登录 https://code.earthengine.google.com/ 并新建脚本
// 2) 复制本文件内容到脚本中
// 3) 根据需要修改时间范围、区域、云量阈值和输出参数

// 研究区域：可以用坐标框、导入资产或绘制区域
var roi = ee.Geometry.Rectangle([105.0, 29.0, 106.0, 30.0]); // 示例：重庆附近

// 时间范围
var startDate = '2023-04-01';
var endDate = '2023-04-30';

// 云掩膜函数（基于 QA60）
function maskS2Clouds(image) {
  var qa = image.select('QA60');
  // bit 10: clouds, bit 11: cirrus
  var cloudBitMask = 1 << 10;
  var cirrusBitMask = 1 << 11;
  var mask = qa.bitwiseAnd(cloudBitMask).eq(0)
    .and(qa.bitwiseAnd(cirrusBitMask).eq(0));
  return image.updateMask(mask)
    .copyProperties(image, ['system:time_start']);
}

// 读取 Sentinel-2 SR (Level-2A)
var s2 = ee.ImageCollection('COPERNICUS/S2_SR')
  .filterBounds(roi)
  .filterDate(startDate, endDate)
  .filter(ee.Filter.lte('CLOUDY_PIXEL_PERCENTAGE', 20))
  .map(maskS2Clouds);

// 合成（中值）
var composite = s2.median().clip(roi);

// 可视化（可选）
var vis = {bands: ['B4', 'B3', 'B2'], min: 0, max: 3000};
Map.centerObject(roi, 8);
Map.addLayer(composite, vis, 'Sentinel-2 SR composite');

// 导出到 Google Drive
Export.image.toDrive({
  image: composite.select(['B2', 'B3', 'B4', 'B8']), // 蓝、绿、红、近红外
  description: 'S2_SR_Composite_202304',
  folder: 'GEE_Exports',
  fileNamePrefix: 'S2_SR_Composite_202304',
  region: roi,
  scale: 10,
  maxPixels: 1e13
});
