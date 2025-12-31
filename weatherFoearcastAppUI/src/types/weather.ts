export interface WeatherRequest {
    country: string;
    city: string;
    latitude?: number;
    longitude?: number;
}

export interface CurrentWeather {
    observedAt: string;
    temperature: number;
    apparentTemperature: number;
    humidity: number;
    windSpeed: number;
    windGust?: number;
    precipitation: number;
    precipitationProbability?: number;
    weatherCode: number;
    description: string;
}

export interface HourlyForecast {
    time: string;
    temperature: number;
    weatherCode: number;
    description: string;
    precipitationProbability?: number;
}

export interface DailyForecast {
    date: string;
    maxTemperature: number;
    minTemperature: number;
    weatherCode: number;
    description: string;
    precipitationProbabilityMax?: number;
    sunrise?: string;
    sunset?: string;
}

export interface WeatherResponse {
    city: string;
    country: string;
    latitude: number;
    longitude: number;
    current: CurrentWeather;
    hourly: HourlyForecast[];
    daily: DailyForecast[];
}

