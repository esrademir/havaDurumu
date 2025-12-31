import { useEffect, useState } from 'react';
import {
    Box,
    TextField,
    Button,
    Alert,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material/Select';
import type { WeatherRequest } from '../types/weather';

interface WeatherFormProps {
    onSubmit: (data: WeatherRequest) => void;
    isLoading: boolean;
    error: string | null;
    defaultCountry?: string;
    defaultCity?: string;
}

interface CountryOption {
    name: string;
    cities: string[];
}

const COUNTRIES_API_URL = 'https://countriesnow.space/api/v0.1/countries';

export const WeatherForm = ({ onSubmit, isLoading, error, defaultCountry, defaultCity }: WeatherFormProps) => {
    const [country, setCountry] = useState('');
    const [city, setCity] = useState('');
    const [countryOptions, setCountryOptions] = useState<CountryOption[]>([]);
    const [cityOptions, setCityOptions] = useState<string[]>([]);
    const [isLocationLoading, setIsLocationLoading] = useState(false);
    const [locationError, setLocationError] = useState<string | null>(null);

    useEffect(() => {
        const controller = new AbortController();

        const fetchLocations = async () => {
            setIsLocationLoading(true);
            try {
                const response = await fetch(COUNTRIES_API_URL, { signal: controller.signal });
                if (!response.ok) {
                    throw new Error('Ülke listesi alınamadı.');
                }

                const payload: {
                    data?: Array<{ country: string; cities: string[] }>;
                } = await response.json();

                if (!payload.data || !Array.isArray(payload.data)) {
                    throw new Error('Ülke verisi beklenen formatta değil.');
                }

                const normalized = payload.data
                    .map((item) => ({
                        name: item.country,
                        cities: Array.isArray(item.cities) ? item.cities.filter(Boolean) : [],
                    }))
                    .filter((item) => item.cities.length > 0)
                    .sort((a, b) => a.name.localeCompare(b.name, 'tr', { sensitivity: 'base' }));

                setCountryOptions(normalized);
                setLocationError(null);
            } catch (err) {
                if ((err as DOMException).name === 'AbortError') {
                    return;
                }
                const message =
                    err instanceof Error
                        ? err.message
                        : 'Lokasyon verileri alınırken beklenmeyen bir hata oluştu.';
                setLocationError(message);
            } finally {
                setIsLocationLoading(false);
            }
        };

        fetchLocations();

        return () => {
            controller.abort();
        };
    }, []);

    useEffect(() => {
        if (!country) {
            setCityOptions([]);
            setCity('');
            return;
        }

        const selectedCountry = countryOptions.find((option) => option.name === country);
        const nextCities = selectedCountry?.cities ?? [];

        setCityOptions(nextCities);
        if (!nextCities.includes(city)) {
            setCity('');
        }
    }, [country, countryOptions, city]);

    useEffect(() => {
        if (defaultCountry && !country) {
            setCountry(defaultCountry);
        }
    }, [defaultCountry, country]);

    useEffect(() => {
        if (defaultCity && !city) {
            setCity(defaultCity);
        }
    }, [defaultCity, city]);

    const handleCountryChange = (event: SelectChangeEvent<string>) => {
        setCountry(event.target.value);
    };

    const handleCityChange = (event: SelectChangeEvent<string>) => {
        setCity(event.target.value);
    };

    const shouldUseDropdowns = !locationError && countryOptions.length > 0;
    const countryDisabled = isLoading || isLocationLoading;
    const cityDisabled = isLoading || isLocationLoading || !country || cityOptions.length === 0;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (country.trim() && city.trim()) {
            onSubmit({ country: country.trim(), city: city.trim() });
        }
    };

    return (
        <Box sx={{ width: '100%' }}>
            {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    {error}
                </Alert>
            )}

            {locationError && (
                <Alert severity="warning" sx={{ mb: 2 }}>
                    {locationError} Lütfen alanları gerekirse manuel doldurun.
                </Alert>
            )}

            <Box component="form" onSubmit={handleSubmit} sx={{ mt: 2 }}>
                {shouldUseDropdowns ? (
                    <>
                        <FormControl fullWidth sx={{ mb: 2 }}>
                            <InputLabel id="country-select-label">Ülke</InputLabel>
                            <Select
                                labelId="country-select-label"
                                value={country}
                                label="Ülke"
                                onChange={handleCountryChange}
                                disabled={countryDisabled}
                            >
                                {countryOptions.map((option) => (
                                    <MenuItem key={option.name} value={option.name}>
                                        {option.name}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>

                        <FormControl fullWidth sx={{ mb: 3 }}>
                            <InputLabel id="city-select-label">Şehir</InputLabel>
                            <Select
                                labelId="city-select-label"
                                value={city}
                                label="Şehir"
                                onChange={handleCityChange}
                                disabled={cityDisabled}
                            >
                                {cityOptions.map((cityName) => (
                                    <MenuItem key={cityName} value={cityName}>
                                        {cityName}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </>
                ) : (
                    <>
                        <TextField
                            fullWidth
                            label="Ülke"
                            variant="outlined"
                            value={country}
                            onChange={(e) => setCountry(e.target.value)}
                            required
                            disabled={isLoading}
                            sx={{ mb: 2 }}
                            placeholder="Örn: Turkey, TR"
                        />

                        <TextField
                            fullWidth
                            label="Şehir"
                            variant="outlined"
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            required
                            disabled={isLoading}
                            sx={{ mb: 3 }}
                            placeholder="Örn: Istanbul, Sakarya"
                        />
                    </>
                )}

                <Button
                    type="submit"
                    fullWidth
                    variant="contained"
                    size="large"
                    disabled={isLoading || !country.trim() || !city.trim()}
                    sx={{ mt: 1 }}
                >
                    {isLoading ? 'Sorgulanıyor...' : 'Hava Durumunu Sorgula'}
                </Button>
            </Box>
        </Box>
    );
};

