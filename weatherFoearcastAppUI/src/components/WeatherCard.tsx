import { Typography, Box, Divider, Paper } from '@mui/material';
import type { WeatherResponse } from '../types/weather';
import WbSunnyIcon from '@mui/icons-material/WbSunny';
import FilterDramaIcon from '@mui/icons-material/FilterDrama';
import WbCloudyIcon from '@mui/icons-material/WbCloudy';
import ThunderstormIcon from '@mui/icons-material/Thunderstorm';
import AcUnitIcon from '@mui/icons-material/AcUnit';
import GrainIcon from '@mui/icons-material/Grain';
import WaterDropIcon from '@mui/icons-material/WaterDrop';
import AirIcon from '@mui/icons-material/Air';

interface WeatherCardProps {
    weather: WeatherResponse;
}

const getWeatherIcon = (code: number, size = 56) => {
    const iconStyle = { fontSize: size };

    if (code === 0) {
        return <WbSunnyIcon sx={{ ...iconStyle, color: '#ffcc80' }} />;
    }

    if ([1, 2, 3].includes(code)) {
        return <FilterDramaIcon sx={{ ...iconStyle, color: '#b3e5fc' }} />;
    }

    if ([45, 48].includes(code)) {
        return <WbCloudyIcon sx={{ ...iconStyle, color: '#cfd8dc' }} />;
    }

    if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
        return <GrainIcon sx={{ ...iconStyle, color: '#4fc3f7' }} />;
    }

    if ([71, 73, 75, 77, 85, 86].includes(code)) {
        return <AcUnitIcon sx={{ ...iconStyle, color: '#81d4fa' }} />;
    }

    if ([95, 96, 99].includes(code)) {
        return <ThunderstormIcon sx={{ ...iconStyle, color: '#ffd54f' }} />;
    }

    return <WbCloudyIcon sx={{ ...iconStyle, color: '#b0bec5' }} />;
};

const parseDate = (value: string) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
};

const formatDateTime = (value: string) => {
    const date = parseDate(value);
    if (!date) {
        return '-';
    }

    return date.toLocaleString('tr-TR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        hour: '2-digit',
        minute: '2-digit',
    });
};

const formatHour = (value: string) => {
    const date = parseDate(value);
    if (!date) {
        return '-';
    }

    return date.toLocaleTimeString('tr-TR', {
        hour: '2-digit',
        minute: '2-digit',
    });
};

const formatDay = (value: string) => {
    const date = parseDate(value);
    if (!date) {
        return '-';
    }

    return date.toLocaleDateString('tr-TR', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
    });
};

export const WeatherCard = ({ weather }: WeatherCardProps) => {
    const { current } = weather;
    const hourlyItems = weather.hourly.slice(0, 12);
    const dailyItems = weather.daily.slice(0, 7);

    const metrics = [
        {
            label: 'Yağış',
            value:
                current.precipitationProbability != null
                    ? `%${current.precipitationProbability}`
                    : `${current.precipitation.toFixed(1)} mm`,
            helper: `${current.precipitation.toFixed(1)} mm`,
            icon: <GrainIcon sx={{ color: '#4fc3f7', fontSize: 32 }} />,
        },
        {
            label: 'Nem',
            value: `%${current.humidity}`,
            helper: 'Relatif nem',
            icon: <WaterDropIcon sx={{ color: '#80d8ff', fontSize: 32 }} />,
        },
        {
            label: 'Rüzgar',
            value: `${current.windSpeed.toFixed(1)} km/s`,
            helper: current.windGust ? `Raf: ${current.windGust.toFixed(1)} km/s` : undefined,
            icon: <AirIcon sx={{ color: '#b39ddb', fontSize: 32 }} />,
        },
    ];

    return (
        <Box
            sx={{
                mt: 4,
                color: '#fff',
            }}
        >
            <Box
                sx={{
                    borderRadius: 4,
                    backgroundColor: 'rgba(255,255,255,0.04)',
                    p: { xs: 3, md: 4 },
                }}
            >
                <Box
                    sx={{
                        display: 'flex',
                        flexDirection: { xs: 'column', md: 'row' },
                        justifyContent: 'space-between',
                        gap: 4,
                    }}
                >
                    <Box flex={1}>
                        <Typography variant="h4" sx={{ fontWeight: 600 }}>
                            {weather.city}, {weather.country}
                        </Typography>
                        <Typography variant="body2" sx={{ color: '#b0bec5', mt: 1 }}>
                            {formatDateTime(current.observedAt)} itibarıyla
                        </Typography>

                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, mt: 4 }}>
                            {getWeatherIcon(current.weatherCode, 96)}
                            <Box>
                                <Typography variant="h2" sx={{ fontWeight: 700 }}>
                                    {Math.round(current.temperature)}°C
                                </Typography>
                                <Typography variant="h6" sx={{ color: '#ffe082' }}>
                                    {current.description}
                                </Typography>
                                <Typography variant="body2" sx={{ color: '#b0bec5', mt: 1 }}>
                                    Hissedilen {Math.round(current.apparentTemperature)}°C
                                </Typography>
                            </Box>
                        </Box>
                    </Box>

                    <Box flex={1} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        {metrics.map((metric) => (
                            <Box
                                key={metric.label}
                                sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 2,
                                    backgroundColor: 'rgba(255,255,255,0.06)',
                                    borderRadius: 3,
                                    p: 2,
                                }}
                            >
                                {metric.icon}
                                <Box>
                                    <Typography variant="caption" sx={{ color: '#b0bec5' }}>
                                        {metric.label}
                                    </Typography>
                                    <Typography variant="h6" sx={{ color: '#fff' }}>
                                        {metric.value}
                                    </Typography>
                                    {metric.helper && (
                                        <Typography variant="caption" sx={{ color: '#90a4ae' }}>
                                            {metric.helper}
                                        </Typography>
                                    )}
                                </Box>
                            </Box>
                        ))}
                    </Box>
                </Box>

            </Box>

            <Divider sx={{ my: 4, borderColor: 'rgba(255,255,255,0.08)' }} />

            <Box>
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                    Saatlik Tahmin
                </Typography>
                {hourlyItems.length === 0 ? (
                    <Typography variant="body2" sx={{ color: '#b0bec5' }}>
                        Saatlik tahmin bulunamadı.
                    </Typography>
                ) : (
                    <Box
                        sx={{
                            display: 'flex',
                            gap: 2,
                            overflowX: 'auto',
                            pb: 1,
                            '&::-webkit-scrollbar': { display: 'none' },
                        }}
                    >
                        {hourlyItems.map((hour) => (
                            <Paper
                                key={hour.time}
                                sx={{
                                    minWidth: 110,
                                    px: 2,
                                    py: 2,
                                    textAlign: 'center',
                                    backgroundColor: 'rgba(255,255,255,0.05)',
                                    color: '#fff',
                                    borderRadius: 3,
                                    flexShrink: 0,
                                }}
                            >
                                <Typography variant="body2" sx={{ color: '#b0bec5' }}>
                                    {formatHour(hour.time)}
                                </Typography>
                                <Box sx={{ my: 1, display: 'flex', justifyContent: 'center' }}>
                                    {getWeatherIcon(hour.weatherCode, 36)}
                                </Box>
                                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                    {Math.round(hour.temperature)}°
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#b0bec5' }}>
                                    {hour.precipitationProbability != null
                                        ? `%${hour.precipitationProbability}`
                                        : '—'}
                                </Typography>
                            </Paper>
                        ))}
                    </Box>
                )}
            </Box>

            <Divider sx={{ my: 4, borderColor: 'rgba(255,255,255,0.08)' }} />

            <Box>
                <Typography variant="h6" sx={{ mb: 3, fontWeight: 600 }}>
                    7 Günlük Tahmin
                </Typography>
                {dailyItems.length === 0 ? (
                    <Typography variant="body2" sx={{ color: '#b0bec5' }}>
                        Günlük tahmin bulunamadı.
                    </Typography>
                ) : (
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: {
                                xs: 'repeat(1, minmax(0, 1fr))',
                                sm: 'repeat(2, minmax(0, 1fr))',
                                md: 'repeat(3, minmax(0, 1fr))',
                            },
                            gap: 2,
                        }}
                    >
                        {dailyItems.map((day) => (
                            <Paper
                                key={day.date}
                                sx={{
                                    p: 2,
                                    borderRadius: 3,
                                    backgroundColor: 'rgba(255,255,255,0.04)',
                                    color: '#fff',
                                    height: '100%',
                                }}
                            >
                                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                                    {formatDay(day.date)}
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#90a4ae' }}>
                                    {day.description}
                                </Typography>
                                <Box
                                    sx={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        mt: 2,
                                    }}
                                >
                                    {getWeatherIcon(day.weatherCode, 42)}
                                    <Box textAlign="right">
                                        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                                            {Math.round(day.maxTemperature)}° /{' '}
                                            <Box component="span" sx={{ color: '#b0bec5' }}>
                                                {Math.round(day.minTemperature)}°
                                            </Box>
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: '#90a4ae' }}>
                                            {day.precipitationProbabilityMax != null
                                                ? `%${day.precipitationProbabilityMax} yağış`
                                                : 'Yağış bilgisi yok'}
                                        </Typography>
                                    </Box>
                                </Box>
                            </Paper>
                        ))}
                    </Box>
                )}
            </Box>
        </Box>
    );
};

