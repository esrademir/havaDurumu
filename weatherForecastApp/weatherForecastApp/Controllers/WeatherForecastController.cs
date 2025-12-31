using Microsoft.AspNetCore.Mvc;
using weatherForecastApp.Models;
using weatherForecastApp.Services;

namespace weatherForecastApp.Controllers
{
    [ApiController]
    [Route("[controller]")]
    public class WeatherForecastController : ControllerBase
    {
        private readonly IWeatherService _weatherService;
        private readonly ILogger<WeatherForecastController> _logger;

        public WeatherForecastController(IWeatherService weatherService, ILogger<WeatherForecastController> logger)
        {
            _weatherService = weatherService;
            _logger = logger;
        }

        [HttpPost("weather")]
        public async Task<ActionResult<WeatherResponse>> GetWeather([FromBody] WeatherRequest request)
        {
            // Validation
            if (request == null)
            {
                return BadRequest(new { error = "Request body boş olamaz." });
            }

            var hasCoordinates = request.Latitude.HasValue && request.Longitude.HasValue;
            var hasLocationNames = !string.IsNullOrWhiteSpace(request.Country) && !string.IsNullOrWhiteSpace(request.City);

            if (!hasCoordinates && !hasLocationNames)
            {
                return BadRequest(new { error = "En azından şehir/ülke veya enlem/boylam bilgisi gönderilmelidir." });
            }

            try
            {
                var weatherResponse = await _weatherService.GetWeatherAsync(request);

                if (weatherResponse == null)
                {
                    if (hasCoordinates)
                    {
                        return NotFound(new { error = "Belirtilen koordinatlar için hava durumu bilgisi bulunamadı." });
                    }

                    return NotFound(new { error = $"Hava durumu bilgisi bulunamadı: {request.City}, {request.Country}" });
                }

                return Ok(weatherResponse);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Hava durumu sorgulanırken hata oluştu: {request.City}, {request.Country}");
                return StatusCode(500, new { error = "Hava durumu bilgisi alınırken bir hata oluştu." });
            }
        }
    }
}
