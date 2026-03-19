const axios = require('axios');

const AQI_DESCRIPTIONS = {
  good: { range: [0, 50], label: 'Good', color: '#00E400', message: 'Air quality is satisfactory, and air pollution poses little or no risk.' },
  moderate: { range: [51, 100], label: 'Moderate', color: '#FFFF00', message: 'Air quality is acceptable. However, there may be a risk for sensitive groups.' },
  unhealthy_sensitive: { range: [101, 150], label: 'Unhealthy for Sensitive Groups', color: '#FF7E00', message: 'Sensitive people may experience health effects. General public less likely to be affected.' },
  unhealthy: { range: [151, 200], label: 'Unhealthy', color: '#FF0000', message: 'Health effects may be experienced. Sensitive groups may experience more serious effects.' },
  very_unhealthy: { range: [201, 300], label: 'Very Unhealthy', color: '#8F3F97', message: 'Health alert: everyone may experience more serious health effects.' },
  hazardous: { range: [301, 500], label: 'Hazardous', color: '#7E0023', message: 'Health warning of emergency conditions. Entire population is likely to be affected.' }
};

function getAQICategory(aqi) {
  for (const [key, val] of Object.entries(AQI_DESCRIPTIONS)) {
    if (aqi >= val.range[0] && aqi <= val.range[1]) return { category: key, ...val };
  }
  return AQI_DESCRIPTIONS.hazardous;
}

function getHealthRecommendations(aqi) {
  if (aqi <= 50) return ['Enjoy outdoor activities', 'Great day for exercise outdoors', 'Open windows for fresh air'];
  if (aqi <= 100) return ['Unusually sensitive people should consider reducing prolonged outdoor exertion', 'Good day for most outdoor activities'];
  if (aqi <= 150) return ['Sensitive groups should reduce prolonged outdoor exertion', 'Consider wearing a mask outdoors', 'Keep windows closed during peak hours'];
  if (aqi <= 200) return ['Everyone should reduce prolonged outdoor exertion', 'Wear N95 mask outdoors', 'Keep indoor air purifiers running', 'Avoid strenuous outdoor activities'];
  return ['Avoid all outdoor activity', 'Keep all windows and doors closed', 'Use air purifiers indoors', 'Wear N95 mask if going outside is unavoidable', 'Seek medical attention if experiencing breathing difficulties'];
}

// @desc Get AQI by city name
// @route GET /api/aqi/city/:city
exports.getAQIByCity = async (req, res) => {
  try {
    const { city } = req.params;
    const apiKey = process.env.AQI_API_KEY;

    if (!apiKey || apiKey === 'your_aqi_api_key_here') {
      // Return mock data when no API key configured
      return res.json({
        success: true,
        data: getMockAQIData(city),
        isMock: true
      });
    }

    const response = await axios.get(
      `${process.env.AQI_API_URL}/${encodeURIComponent(city)}/?token=${apiKey}`,
      { timeout: 5000 }
    );

    if (response.data.status === 'ok') {
      const rawData = response.data.data;
      const aqi = rawData.aqi;
      const category = getAQICategory(aqi);
      const recommendations = getHealthRecommendations(aqi);

      res.json({
        success: true,
        data: {
          city: rawData.city?.name || city,
          aqi,
          category: category.label,
          color: category.color,
          message: category.message,
          recommendations,
          pollutants: {
            pm25: rawData.iaqi?.pm25?.v || null,
            pm10: rawData.iaqi?.pm10?.v || null,
            o3: rawData.iaqi?.o3?.v || null,
            no2: rawData.iaqi?.no2?.v || null,
            so2: rawData.iaqi?.so2?.v || null,
            co: rawData.iaqi?.co?.v || null
          },
          station: rawData.city?.name,
          updatedAt: rawData.time?.iso || new Date().toISOString()
        }
      });
    } else {
      return res.json({ success: true, data: getMockAQIData(city), isMock: true });
    }
  } catch (error) {
    res.json({ success: true, data: getMockAQIData(req.params.city), isMock: true });
  }
};

// @desc Get AQI by coordinates
// @route GET /api/aqi/geo
exports.getAQIByGeo = async (req, res) => {
  try {
    const { lat, lng } = req.query;
    if (!lat || !lng) {
      return res.status(400).json({ success: false, message: 'Latitude and longitude required' });
    }

    const apiKey = process.env.AQI_API_KEY;
    if (!apiKey || apiKey === 'your_aqi_api_key_here') {
      return res.json({ success: true, data: getMockAQIData('Your Location'), isMock: true });
    }

    const response = await axios.get(
      `${process.env.AQI_API_URL}/geo:${lat};${lng}/?token=${apiKey}`,
      { timeout: 5000 }
    );

    if (response.data.status === 'ok') {
      const rawData = response.data.data;
      const aqi = rawData.aqi;
      const category = getAQICategory(aqi);
      res.json({
        success: true,
        data: {
          city: rawData.city?.name || 'Your Location',
          aqi,
          category: category.label,
          color: category.color,
          message: category.message,
          recommendations: getHealthRecommendations(aqi),
          pollutants: {
            pm25: rawData.iaqi?.pm25?.v || null,
            pm10: rawData.iaqi?.pm10?.v || null,
            o3: rawData.iaqi?.o3?.v || null,
            no2: rawData.iaqi?.no2?.v || null
          },
          updatedAt: rawData.time?.iso || new Date().toISOString()
        }
      });
    } else {
      res.json({ success: true, data: getMockAQIData('Your Location'), isMock: true });
    }
  } catch (error) {
    res.json({ success: true, data: getMockAQIData('Your Location'), isMock: true });
  }
};

function getMockAQIData(city) {
  const aqi = Math.floor(Math.random() * 150) + 20;
  const category = getAQICategory(aqi);
  return {
    city,
    aqi,
    category: category.label,
    color: category.color,
    message: category.message,
    recommendations: getHealthRecommendations(aqi),
    pollutants: {
      pm25: Math.round(aqi * 0.4),
      pm10: Math.round(aqi * 0.6),
      o3: Math.round(aqi * 0.3),
      no2: Math.round(aqi * 0.2)
    },
    station: `${city} Central`,
    updatedAt: new Date().toISOString(),
    note: 'Demo data - add AQI_API_KEY for real data'
  };
}
