using System.Collections.Generic;

namespace weatherForecastApp.Models
{
    public class WeatherResponse
    {
        public string City { get; set; } = string.Empty;
        public string Country { get; set; } = string.Empty;
        public double Latitude { get; set; }
        public double Longitude { get; set; }
        public CurrentWeather Current { get; set; } = new();
        public List<HourlyForecast> Hourly { get; set; } = new();
        public List<DailyForecast> Daily { get; set; } = new();
    }

    public class CurrentWeather
    {
        public DateTime ObservedAt { get; set; }
        public double Temperature { get; set; }
        public double ApparentTemperature { get; set; }
        public int Humidity { get; set; }
        public double WindSpeed { get; set; }
        public double? WindGust { get; set; }
        public double Precipitation { get; set; }
        public int? PrecipitationProbability { get; set; }
        public int WeatherCode { get; set; }
        public string Description { get; set; } = string.Empty;
    }

    public class HourlyForecast
    {
        public DateTime Time { get; set; }
        public double Temperature { get; set; }
        public int WeatherCode { get; set; }
        public string Description { get; set; } = string.Empty;
        public int? PrecipitationProbability { get; set; }
    }

    public class DailyForecast
    {
        public DateTime Date { get; set; }
        public double MaxTemperature { get; set; }
        public double MinTemperature { get; set; }
        public int WeatherCode { get; set; }
        public string Description { get; set; } = string.Empty;
        public int? PrecipitationProbabilityMax { get; set; }
        public DateTime? Sunrise { get; set; }
        public DateTime? Sunset { get; set; }
    }
}

