using weatherForecastApp.Models;

namespace weatherForecastApp.Services
{
    public interface IWeatherService
    {
        Task<WeatherResponse?> GetWeatherAsync(WeatherRequest request);
    }
}

