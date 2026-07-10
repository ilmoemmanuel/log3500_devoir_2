document.addEventListener('DOMContentLoaded', () => {
    // Récupération des éléments du DOM
    const weatherForm = document.getElementById('weather-form');
    const cityInput = document.getElementById('city-input');
    const inputError = document.getElementById('input-error');
    
    const initialPlaceholder = document.getElementById('initial-placeholder');
    const loadingIndicator = document.getElementById('loading');
    const apiErrorCard = document.getElementById('api-error-card');
    const apiErrorTitle = document.getElementById('api-error-title');
    const apiErrorDesc = document.getElementById('api-error-desc');
    const weatherCard = document.getElementById('weather-card');

    // Éléments d'injection de la carte Météo
    const weatherCity = document.getElementById('weather-city');
    const weatherCountry = document.getElementById('weather-country');
    const weatherTemp = document.getElementById('weather-temp');
    const weatherStatus = document.getElementById('weather-status');
    const weatherWind = document.getElementById('weather-wind');
    const weatherCodeVal = document.getElementById('weather-code-val');
    const iconContainer = document.getElementById('weather-icon-container');

    /**
     * Mappage complet et professionnel des codes météo Open-Meteo
     * en texte clair français ainsi qu'un ciblage d'illustration SVG.
     */
    const weatherCodeMap = {
        0: { text: "Ensoleillé / Ciel dégagé", svgId: "svg-clear" },
        1: { text: "Principalement dégagé", svgId: "svg-clear" },
        2: { text: "Partiellement nuageux", svgId: "svg-cloudy" },
        3: { text: "Ciel couvert", svgId: "svg-cloudy" },
        45: { text: "Brouillard", svgId: "svg-fog" },
        48: { text: "Brouillard givrant", svgId: "svg-fog" },
        51: { text: "Bruine légère", svgId: "svg-rainy" },
        53: { text: "Bruine modérée", svgId: "svg-rainy" },
        55: { text: "Bruine dense", svgId: "svg-rainy" },
        56: { text: "Bruine verglaçante légère", svgId: "svg-rainy" },
        57: { text: "Bruine verglaçante dense", svgId: "svg-rainy" },
        61: { text: "Pluie faible", svgId: "svg-rainy" },
        63: { text: "Pluie modérée", svgId: "svg-rainy" },
        65: { text: "Pluie forte", svgId: "svg-rainy" },
        66: { text: "Pluie verglaçante légère", svgId: "svg-rainy" },
        67: { text: "Pluie verglaçante forte", svgId: "svg-rainy" },
        71: { text: "Chute de neige légère", svgId: "svg-snowy" },
        73: { text: "Chute de neige modérée", svgId: "svg-snowy" },
        75: { text: "Chute de neige forte", svgId: "svg-snowy" },
        77: { text: "Grains de neige", svgId: "svg-snowy" },
        80: { text: "Averses de pluie légères", svgId: "svg-rainy" },
        81: { text: "Averses de pluie modérées", svgId: "svg-rainy" },
        82: { text: "Averses de pluie violentes", svgId: "svg-rainy" },
        85: { text: "Averses de neige légères", svgId: "svg-snowy" },
        86: { text: "Averses de neige fortes", svgId: "svg-snowy" },
        95: { text: "Orage", svgId: "svg-storm" },
        96: { text: "Orage avec grêle légère", svgId: "svg-storm" },
        99: { text: "Orage avec grêle forte", svgId: "svg-storm" }
    };

    /**
     * Intercepte l'événement de saisie pour réinitialiser de façon fluide
     * l'état d'erreur du formulaire d'entrée dès que l'utilisateur corrige sa saisie.
     */
    cityInput.addEventListener('input', () => {
        if (cityInput.getAttribute('aria-invalid') === 'true') {
            cityInput.setAttribute('aria-invalid', 'false');
            inputError.style.display = 'none';
            inputError.textContent = '';
        }
    });

    /**
     * Gestionnaire de soumission du formulaire
     */
    weatherForm.addEventListener('submit', async (event) => {
        // Évite le rechargement standard de la page HTML
        event.preventDefault();

        // Nettoyage rigoureux de l'entrée utilisateur
        const query = cityInput.value.trim();

        // Validation d'accessibilité (a11y) si l'utilisateur tente de soumettre un champ vide
        if (!query) {
            cityInput.setAttribute('aria-invalid', 'true');
            inputError.textContent = "Le nom de la ville ne peut pas être vide. Veuillez saisir une valeur.";
            inputError.style.display = 'block';
            cityInput.focus();
            return;
        }

        // Masque les états précédents
        initialPlaceholder.style.display = 'none';
        weatherCard.style.display = 'none';
        apiErrorCard.style.display = 'none';
        
        // Affiche le spinner de chargement
        loadingIndicator.style.display = 'flex';

        try {
            // Étape 1 : Géocodage de la ville avec l'API Open-Meteo
            const geocodingUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1`;
            const geoResponse = await fetch(geocodingUrl);

            if (!geoResponse.ok) {
                throw new Error('GEO_FETCH_FAILED');
            }

            const geoData = await geoResponse.json();

            // Si aucun résultat géographique n'a été trouvé
            if (!geoData.results || geoData.results.length === 0) {
                displayApiError(
                    "Aucun résultat trouvé pour cette recherche.",
                    "Veuillez vérifier l'orthographe du nom de la ville et réessayer."
                );
                return;
            }

            // Extraction propre des informations géographiques
            const location = geoData.results[0];
            const lat = location.latitude;
            const lon = location.longitude;
            const resolvedCity = location.name;
            const resolvedCountry = location.country || 'Pays inconnu';

            // Étape 2 : Récupération des prévisions météo actuelles
            const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`;
            const weatherResponse = await fetch(weatherUrl);

            if (!weatherResponse.ok) {
                throw new Error('WEATHER_FETCH_FAILED');
            }

            const weatherData = await weatherResponse.json();

            if (!weatherData.current_weather) {
                displayApiError(
                    "Données météo indisponibles.",
                    "Le serveur n'a pas pu renvoyer de données météo pour ces coordonnées."
                );
                return;
            }

            // Extraction des informations météo
            const current = weatherData.current_weather;
            const temp = current.temperature;
            const wind = current.windspeed;
            const code = current.weathercode;

            // Traitement de l'affichage météo et injection sécurisée via textContent
            updateWeatherUI(resolvedCity, resolvedCountry, temp, wind, code);

        } catch (error) {
            console.error("Erreur d'application : ", error);
            // Gestion de perte de réseau ou de serveur injoignable
            displayApiError(
                "Connexion impossible.",
                "Veuillez vérifier votre accès à Internet ou l'état de votre réseau."
            );
        } finally {
            // Masque systématiquement l'indicateur de chargement à la fin de la transaction
            loadingIndicator.style.display = 'none';
        }
    });

    /**
     * Injecte de manière sécurisée les valeurs textuelles dans le DOM
     */
    function updateWeatherUI(city, country, temp, windspeed, weathercode) {
        // Remplissage sécurisé via textContent pour prévenir toute faille XSS (Interdiction stricte de innerHTML)
        weatherCity.textContent = city;
        weatherCountry.textContent = country;
        weatherTemp.textContent = `${temp}°C`;
        weatherWind.textContent = `${windspeed} km/h`;
        weatherCodeVal.textContent = weathercode;

        // Décodage du weathercode
        const decodedState = weatherCodeMap[weathercode] || { text: "Inconnu", svgId: "svg-cloudy" };
        weatherStatus.textContent = decodedState.text;

        // Injection de l'illustration SVG en clonant un nœud existant pour éviter innerHTML
        const sourceSvg = document.getElementById(decodedState.svgId);
        
        // Vide le conteneur précédent proprement
        while (iconContainer.firstChild) {
            iconContainer.removeChild(iconContainer.firstChild);
        }

        if (sourceSvg) {
            const clonedSvg = sourceSvg.cloneNode(true);
            clonedSvg.removeAttribute('id'); // Retire l'ID du duplicata
            iconContainer.appendChild(clonedSvg);
        }

        // Affiche la carte finale
        weatherCard.style.display = 'block';
    }

    /**
     * Affiche le panneau d'erreur API personnalisé
     */
    function displayApiError(title, description) {
        apiErrorTitle.textContent = title;
        apiErrorDesc.textContent = description;
        apiErrorCard.style.display = 'block';
    }
});