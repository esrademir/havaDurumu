namespace weatherForecastApp.Models
{
    public class WeatherRequest
    {
        public string Country { get; set; } = string.Empty;
        public string City { get; set; } = string.Empty;
        public double? Latitude { get; set; }
        public double? Longitude { get; set; }
    }
}

