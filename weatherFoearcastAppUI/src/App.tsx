import { useCallback, useEffect, useState } from 'react';
import {
    Container,
    CssBaseline,
    ThemeProvider,
    createTheme,
    CircularProgress,
    Box,
    Typography,
    Alert,
} from '@mui/material';
import { WeatherForm } from './components/WeatherForm';
import { WeatherCard } from './components/WeatherCard';
import type { WeatherRequest, WeatherResponse } from './types/weather';
import { weatherApi } from './services/weatherApi';

const theme = createTheme({
    palette: {
        primary: {
            main: '#1976d2',
        },
        secondary: {
            main: '#dc004e',
        },
    },
});

function App() {
    const [weather, setWeather] = useState<WeatherResponse | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [geoError, setGeoError] = useState<string | null>(null);

    const fetchWeather = useCallback(async (request: WeatherRequest, options?: { preserveCurrent?: boolean }) => {
        if (!options?.preserveCurrent) {
            setWeather(null);
        }

        setIsLoading(true);
        setError(null);

        try {
            const data = await weatherApi.getWeather(request);
            setWeather(data);
        } catch (err: any) {
            const errorMessage =
                err.response?.data?.error || err.message || 'Hava durumu bilgisi alınırken bir hata oluştu.';
            setError(errorMessage);
        } finally {
            setIsLoading(false);
        }
    }, []);

    const handleSubmit = async (request: WeatherRequest) => {
        setGeoError(null);
        await fetchWeather(request);
    };

    useEffect(() => {
        if (!navigator.geolocation) {
            setGeoError('Tarayıcınız konum bilgisini paylaşmayı desteklemiyor.');
            return;
        }

        navigator.geolocation.getCurrentPosition(
            async ({ coords }) => {
                await fetchWeather(
                    {
                        country: '',
                        city: '',
                        latitude: coords.latitude,
                        longitude: coords.longitude,
                    },
                    { preserveCurrent: true }
                );
                setGeoError(null);
            },
            (geoErr) => {
                if (geoErr.code === geoErr.PERMISSION_DENIED) {
                    setGeoError('Konum izni reddedildi. Lütfen formu manuel doldurun.');
                } else {
                    setGeoError('Konum alınamadı. Lütfen formu manuel doldurun.');
                }
            },
            { timeout: 10000 }
        );
    }, [fetchWeather]);

    return (
        <ThemeProvider theme={theme}>
            <CssBaseline />
            <Box
                sx={{
                    minHeight: '100vh',
                    background: 'linear-gradient(135deg, #1e1b4b 0%, #111827 100%)',
                    py: { xs: 4, md: 8 },
                }}
            >
                <Container maxWidth="md">
                    <Box
                        sx={{
                            borderRadius: 5,
                            p: { xs: 3, md: 5 },
                            background: 'linear-gradient(145deg, rgba(15,23,42,0.95), rgba(15,23,42,0.8))',
                            boxShadow: '0 20px 45px rgba(0,0,0,0.35)',
                            color: '#fff',
                        }}
                    >
                        <Typography variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
                            Hava Durumu Sorgula
                        </Typography>
                        <Typography variant="body1" sx={{ color: '#cbd5f5', mb: 3 }}>
                            Konum tabanlı gerçek zamanlı tahminler
                        </Typography>

                        {geoError && (
                            <Alert severity="warning" sx={{ mb: 2 }}>
                                {geoError}
                            </Alert>
                        )}

                        <WeatherForm
                            onSubmit={handleSubmit}
                            isLoading={isLoading}
                            error={error}
                            defaultCountry={weather?.country}
                            defaultCity={weather?.city}
                        />

                        {isLoading && (
                            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                                <CircularProgress color="inherit" />
                            </Box>
                        )}

                        {weather && !isLoading && <WeatherCard weather={weather} />}
                    </Box>
                </Container>
            </Box>
        </ThemeProvider>
    );
}

export default App;

