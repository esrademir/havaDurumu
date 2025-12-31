import axios from 'axios';
import type { WeatherRequest, WeatherResponse } from '../types/weather';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://localhost:7228';

export const weatherApi = {
  getWeather: async (request: WeatherRequest): Promise<WeatherResponse> => {
    const response = await axios.post<WeatherResponse>(
      `${API_BASE_URL}/WeatherForecast/weather`,
      request
    );
    return response.data;
  },
};

