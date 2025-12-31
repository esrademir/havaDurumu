using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text.Json;
using System.Text.Json.Serialization;
using weatherForecastApp.Models;

namespace weatherForecastApp.Services
{
    public class WeatherService : IWeatherService
    {
        private readonly HttpClient _httpClient;
        private readonly ILogger<WeatherService> _logger;
        private const string GeocodingApiUrl = "https://geocoding-api.open-meteo.com/v1/search";
        private const string ReverseGeocodingApiUrl = "https://geocoding-api.open-meteo.com/v1/reverse";
        private const string WeatherApiUrl = "https://api.open-meteo.com/v1/forecast";

        public WeatherService(HttpClient httpClient, ILogger<WeatherService> logger)
        {
            _httpClient = httpClient;
            _logger = logger;
        }

        public async Task<WeatherResponse?> GetWeatherAsync(WeatherRequest request)
        {
            try
            {
                if (request == null)
                {
                    throw new ArgumentNullException(nameof(request));
                }

                Coordinates? coordinates = null;
                string city = request.City;
                string country = request.Country;

                if (request.Latitude.HasValue && request.Longitude.HasValue)
                {
                    coordinates = new Coordinates
                    {
                        Latitude = request.Latitude.Value,
                        Longitude = request.Longitude.Value
                    };
                }
                else
                {
                    // Önce şehir adını koordinatlara çevir
                    coordinates = await GetCoordinatesAsync(city, country);
                }

                if (coordinates == null)
                {
                    _logger.LogWarning($"Koordinat bulunamadı: {city}, {country}");
                    return null;
                }

                if (string.IsNullOrWhiteSpace(city) || string.IsNullOrWhiteSpace(country))
                {
                    var locationInfo = await ReverseGeocodeAsync(coordinates.Latitude, coordinates.Longitude);

                    if (locationInfo != null)
                    {
                        if (string.IsNullOrWhiteSpace(city))
                        {
                            city = locationInfo.City;
                        }

                        if (string.IsNullOrWhiteSpace(country))
                        {
                            country = locationInfo.Country;
                        }
                    }
                }

                // Hava durumu bilgisini al
                var weatherData = await GetWeatherDataAsync(coordinates.Latitude, coordinates.Longitude);
                if (weatherData == null)
                {
                    _logger.LogWarning($"Hava durumu verisi alınamadı: {city}, {country}");
                    return null;
                }

                if (weatherData.Current == null)
                {
                    _logger.LogWarning($"Current weather verisi alınamadı: {city}, {country}");
                    return null;
                }

                return new WeatherResponse
                {
                    City = string.IsNullOrWhiteSpace(city) ? request.City : city,
                    Country = string.IsNullOrWhiteSpace(country) ? request.Country : country,
                    Latitude = coordinates.Latitude,
                    Longitude = coordinates.Longitude,
                    Current = MapCurrentWeather(weatherData.Current),
                    Hourly = MapHourlyForecast(weatherData.Hourly, weatherData.Current.Time),
                    Daily = MapDailyForecast(weatherData.Daily)
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Hava durumu bilgisi alınırken hata oluştu");
                throw;
            }
        }

        private async Task<Coordinates?> GetCoordinatesAsync(string city, string country)
        {
            try
            {
                // Ülke adını ISO kodu formatına çevir (Turkey -> TR)
                var countryCode = NormalizeCountryCode(country);

                var url = $"{GeocodingApiUrl}?name={Uri.EscapeDataString(city)}&country={Uri.EscapeDataString(countryCode)}&count=1&language=en&format=json";
                _logger.LogInformation($"Geocoding API çağrısı: {url}");

                var response = await _httpClient.GetAsync(url);
                response.EnsureSuccessStatusCode();

                var jsonString = await response.Content.ReadAsStringAsync();
                _logger.LogInformation($"Geocoding Response: {jsonString}");

                var geocodingResponse = JsonSerializer.Deserialize<GeocodingResponse>(jsonString, new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true
                });

                if (geocodingResponse?.Results == null || geocodingResponse.Results.Length == 0)
                {
                    _logger.LogWarning($"Koordinat bulunamadı. Response: {jsonString}");
                    return null;
                }

                var result = geocodingResponse.Results[0];
                _logger.LogInformation($"Bulunan koordinatlar: Lat={result.Latitude}, Lon={result.Longitude}");

                return new Coordinates
                {
                    Latitude = result.Latitude,
                    Longitude = result.Longitude
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Koordinat alınırken hata oluştu: {city}, {country}");
                return null;
            }
        }

        private async Task<LocationInfo?> ReverseGeocodeAsync(double latitude, double longitude)
        {
            try
            {
                var url = $"{ReverseGeocodingApiUrl}?latitude={latitude}&longitude={longitude}&count=1&language=tr&format=json";
                _logger.LogInformation($"Reverse geocoding API çağrısı: {url}");

                var response = await _httpClient.GetAsync(url);
                response.EnsureSuccessStatusCode();

                var jsonString = await response.Content.ReadAsStringAsync();
                _logger.LogInformation($"Reverse geocoding response: {jsonString}");

                var reverseResponse = JsonSerializer.Deserialize<GeocodingResponse>(jsonString, new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true
                });

                var result = reverseResponse?.Results?.FirstOrDefault();
                if (result == null)
                {
                    return null;
                }

                return new LocationInfo
                {
                    City = result.Name ?? result.Admin1 ?? string.Empty,
                    Country = result.Country ?? string.Empty
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Reverse geocoding başarısız: {latitude}, {longitude}");
                return null;
            }
        }

        private string NormalizeCountryCode(string country)
        {
            // Yaygın ülke adlarını ISO kodlarına çevir
            return country.ToUpper() switch
            {
                "TURKEY" or "TÜRKİYE" => "TR",
                "UNITED STATES" or "USA" or "US" => "US",
                "UNITED KINGDOM" or "UK" => "GB",
                "GERMANY" or "DEUTSCHLAND" => "DE",
                "FRANCE" => "FR",
                "ITALY" or "ITALIA" => "IT",
                "SPAIN" or "ESPANA" => "ES",
                _ => country.Length == 2 ? country.ToUpper() : country
            };
        }

        private async Task<WeatherApiResponse?> GetWeatherDataAsync(double latitude, double longitude)
        {
            try
            {
                var url =
                    $"{WeatherApiUrl}?latitude={latitude}&longitude={longitude}"
                    + "&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_gusts_10m,precipitation,precipitation_probability"
                    + "&hourly=temperature_2m,weather_code,precipitation_probability"
                    + "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset"
                    + "&forecast_days=7&timezone=auto&windspeed_unit=kmh";
                _logger.LogInformation($"Hava durumu API çağrısı: {url}");

                var response = await _httpClient.GetAsync(url);
                response.EnsureSuccessStatusCode();

                var jsonString = await response.Content.ReadAsStringAsync();
                _logger.LogInformation($"API Response: {jsonString}");

                var weatherResponse = JsonSerializer.Deserialize<WeatherApiResponse>(jsonString, new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true
                });

                if (weatherResponse?.Current == null)
                {
                    _logger.LogWarning($"Current weather data null: {jsonString}");
                    return null;
                }

                _logger.LogInformation($"Parsed Temperature: {weatherResponse.Current.Temperature}, Humidity: {weatherResponse.Current.RelativeHumidity}");

                return weatherResponse;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Hava durumu verisi alınırken hata oluştu: {latitude}, {longitude}");
                return null;
            }
        }

        private string GetWeatherDescription(int weatherCode)
        {
            // WMO Weather interpretation codes (WW)
            return weatherCode switch
            {
                0 => "Açık gökyüzü",
                1 => "Çoğunlukla açık",
                2 => "Kısmen bulutlu",
                3 => "Kapalı",
                45 => "Sis",
                48 => "Donlu sis",
                51 => "Hafif çisenti",
                53 => "Orta çisenti",
                55 => "Yoğun çisenti",
                56 => "Hafif donlu çisenti",
                57 => "Yoğun donlu çisenti",
                61 => "Hafif yağmur",
                63 => "Orta yağmur",
                65 => "Yoğun yağmur",
                66 => "Hafif donlu yağmur",
                67 => "Yoğun donlu yağmur",
                71 => "Hafif kar",
                73 => "Orta kar",
                75 => "Yoğun kar",
                77 => "Kar taneleri",
                80 => "Hafif sağanak yağmur",
                81 => "Orta sağanak yağmur",
                82 => "Yoğun sağanak yağmur",
                85 => "Hafif sağanak kar",
                86 => "Yoğun sağanak kar",
                95 => "Fırtına",
                96 => "Dolu ile fırtına",
                99 => "Şiddetli dolu ile fırtına",
                _ => "Bilinmeyen"
            };
        }

        private CurrentWeather MapCurrentWeather(CurrentWeatherPayload current)
        {
            var observedAt = ParseDateTime(current.Time) ?? DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified);

            return new CurrentWeather
            {
                ObservedAt = observedAt,
                Temperature = current.Temperature,
                ApparentTemperature = current.ApparentTemperature,
                Humidity = current.RelativeHumidity,
                WindSpeed = current.WindSpeed,
                WindGust = current.WindGust,
                Precipitation = current.Precipitation,
                PrecipitationProbability = current.PrecipitationProbability,
                WeatherCode = current.WeatherCode,
                Description = GetWeatherDescription(current.WeatherCode)
            };
        }

        private List<HourlyForecast> MapHourlyForecast(HourlyPayload? hourly, string? currentTime)
        {
            var items = new List<HourlyForecast>();

            if (hourly?.Time == null || hourly.Temperature == null || hourly.WeatherCode == null)
            {
                return items;
            }

            var referenceTime = ParseDateTime(currentTime);
            var maxLength = Math.Min(Math.Min(hourly.Time.Length, hourly.Temperature.Length), hourly.WeatherCode.Length);

            for (var i = 0; i < maxLength; i++)
            {
                var parsedTime = ParseDateTime(hourly.Time[i]);
                if (parsedTime == null)
                {
                    continue;
                }

                if (referenceTime != null && parsedTime < referenceTime.Value)
                {
                    continue;
                }

                var forecast = new HourlyForecast
                {
                    Time = parsedTime.Value,
                    Temperature = hourly.Temperature[i],
                    WeatherCode = hourly.WeatherCode[i],
                    Description = GetWeatherDescription(hourly.WeatherCode[i]),
                    PrecipitationProbability = hourly.PrecipitationProbability != null && hourly.PrecipitationProbability.Length > i
                        ? hourly.PrecipitationProbability[i]
                        : null
                };

                items.Add(forecast);

                if (items.Count >= 12)
                {
                    break;
                }
            }

            return items;
        }

        private List<DailyForecast> MapDailyForecast(DailyPayload? daily)
        {
            var items = new List<DailyForecast>();

            if (daily?.Time == null || daily.MaxTemperature == null || daily.MinTemperature == null || daily.WeatherCode == null)
            {
                return items;
            }

            var maxLength = Math.Min(
                Math.Min(daily.Time.Length, daily.MaxTemperature.Length),
                Math.Min(daily.MinTemperature.Length, daily.WeatherCode.Length));

            for (var i = 0; i < maxLength; i++)
            {
                var date = ParseDateTime(daily.Time[i]) ?? DateTime.UtcNow.Date;

                var forecast = new DailyForecast
                {
                    Date = date,
                    MaxTemperature = daily.MaxTemperature[i],
                    MinTemperature = daily.MinTemperature[i],
                    WeatherCode = daily.WeatherCode[i],
                    Description = GetWeatherDescription(daily.WeatherCode[i]),
                    PrecipitationProbabilityMax = daily.PrecipitationProbabilityMax != null && daily.PrecipitationProbabilityMax.Length > i
                        ? daily.PrecipitationProbabilityMax[i]
                        : null,
                    Sunrise = daily.Sunrise != null && daily.Sunrise.Length > i ? ParseDateTime(daily.Sunrise[i]) : null,
                    Sunset = daily.Sunset != null && daily.Sunset.Length > i ? ParseDateTime(daily.Sunset[i]) : null
                };

                items.Add(forecast);
            }

            return items;
        }

        private static DateTime? ParseDateTime(string? value)
        {
            if (string.IsNullOrWhiteSpace(value))
            {
                return null;
            }

            if (DateTime.TryParse(value, CultureInfo.InvariantCulture, DateTimeStyles.None, out var parsed))
            {
                return DateTime.SpecifyKind(parsed, DateTimeKind.Unspecified);
            }

            return null;
        }

        private class Coordinates
        {
            public double Latitude { get; set; }
            public double Longitude { get; set; }
        }

        private class LocationInfo
        {
            public string City { get; set; } = string.Empty;
            public string Country { get; set; } = string.Empty;
        }

        private class GeocodingResponse
        {
            public GeocodingResult[]? Results { get; set; }
        }

        private class GeocodingResult
        {
            public double Latitude { get; set; }
            public double Longitude { get; set; }
            public string? Name { get; set; }
            public string? Country { get; set; }
            public string? Admin1 { get; set; }
        }

        private class WeatherApiResponse
        {
            [JsonPropertyName("current")]
            public CurrentWeatherPayload? Current { get; set; }

            [JsonPropertyName("hourly")]
            public HourlyPayload? Hourly { get; set; }

            [JsonPropertyName("daily")]
            public DailyPayload? Daily { get; set; }
        }

        private class CurrentWeatherPayload
        {
            [JsonPropertyName("time")]
            public string? Time { get; set; }

            [JsonPropertyName("temperature_2m")]
            public double Temperature { get; set; }

            [JsonPropertyName("apparent_temperature")]
            public double ApparentTemperature { get; set; }

            [JsonPropertyName("relative_humidity_2m")]
            public int RelativeHumidity { get; set; }

            [JsonPropertyName("wind_speed_10m")]
            public double WindSpeed { get; set; }

            [JsonPropertyName("wind_gusts_10m")]
            public double? WindGust { get; set; }

            [JsonPropertyName("precipitation")]
            public double Precipitation { get; set; }

            [JsonPropertyName("precipitation_probability")]
            public int? PrecipitationProbability { get; set; }

            [JsonPropertyName("weather_code")]
            public int WeatherCode { get; set; }
        }

        private class HourlyPayload
        {
            public string[]? Time { get; set; }

            [JsonPropertyName("temperature_2m")]
            public double[]? Temperature { get; set; }

            [JsonPropertyName("weather_code")]
            public int[]? WeatherCode { get; set; }

            [JsonPropertyName("precipitation_probability")]
            public int[]? PrecipitationProbability { get; set; }
        }

        private class DailyPayload
        {
            public string[]? Time { get; set; }

            [JsonPropertyName("temperature_2m_max")]
            public double[]? MaxTemperature { get; set; }

            [JsonPropertyName("temperature_2m_min")]
            public double[]? MinTemperature { get; set; }

            [JsonPropertyName("weather_code")]
            public int[]? WeatherCode { get; set; }

            [JsonPropertyName("precipitation_probability_max")]
            public int[]? PrecipitationProbabilityMax { get; set; }

            [JsonPropertyName("sunrise")]
            public string[]? Sunrise { get; set; }

            [JsonPropertyName("sunset")]
            public string[]? Sunset { get; set; }
        }
    }
}

