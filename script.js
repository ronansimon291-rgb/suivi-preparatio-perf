const sessions = {
    Lundi: {
        title: 'Repos et Mobilité',
        duration: '30 min (optionnel)',
        intensity: 'Z0',
        type: 'Repos',
        workout: null,
        description: 'Focus sur la récupération. Étirements légers et travail de mobilité pour préparer la séance intense de demain.'
    },
    Mardi: {
        title: 'Intervalles Haute Intensité',
        duration: '1h15',
        intensity: 'Z4 / Z5',
        type: 'Intervalles',
        workout: '15min Warm-up / 6x (3min @ 110% FTP + 3min récupération) / 10min Cool-down',
        description: 'Améliorer la puissance brute pour que le 37 km/h devienne une allure de confort.'
    },
    Mercredi: {
        title: 'Repos Complet',
        duration: '0 min',
        intensity: '-',
        type: 'Repos',
        workout: null,
        description: 'Repos total nécessaire pour l\'assimilation des fibres musculaires.'
    },
    Jeudi: {
        title: 'Travail au Seuil (Tempo)',
        duration: '1h30',
        intensity: 'Z3 / Z4',
        type: 'Seuil',
        workout: '20min Warm-up / 3x 15min @ 90% FTP (cadence 90) / 10min Cool-down',
        description: 'Développer l\'endurance de force nécessaire pour maintenir la vitesse sur 90 km.'
    },
    Vendredi: {
        title: 'Repos ou Stretching',
        duration: '20 min',
        intensity: 'Z0',
        type: 'Repos',
        workout: null,
        description: 'Préparation mentale et physique pour la sortie longue du weekend.'
    },
    Samedi: {
        title: 'Sortie Longue Spécifique',
        duration: '3h30 - 4h00',
        intensity: 'Z2 / Z3',
        type: 'Sortie Longue',
        workout: 'Maintenir la position aéro 80% du temps. Intégrer 2x 20min à allure course (37 km/h).',
        description: 'Simulation de course. Test de nutrition et d\'hydratation impératif.'
    },
    Dimanche: {
        title: 'Récupération Active',
        duration: '1h00',
        intensity: 'Z1',
        type: 'Récupération',
        workout: 'Pédalage souple, RPM > 95. Terrain plat uniquement.',
        description: 'Drainage lymphatique pour éliminer les toxines de la semaine.'
    }
};

const weeklyLoad = [45, 75, 30, 90, 20, 220, 60];
const weekDays = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

let athleteEntries = [];

const dayButtons = document.querySelectorAll('.day-card');
const tabButtons = document.querySelectorAll('.tab-btn');
const panels = document.querySelectorAll('.tab-panel');
const detailElement = document.getElementById('session-detail');
const refreshButton = document.getElementById('refresh-chart');
const trainingCanvas = document.getElementById('trainingChart');
const progressCanvas = document.getElementById('progressChart');
const athleteProgressCanvas = document.getElementById('athleteProgressChart');
const performanceForm = document.getElementById('performance-form');
const clearFormButton = document.getElementById('clear-form');
const athleteTableBody = document.querySelector('#athlete-table tbody');
const athleteTotalEl = document.getElementById('athlete-total');
const bestSpeedEl = document.getElementById('best-speed');
const totalEntriesEl = document.getElementById('total-entries');
const athleteCountEl = document.getElementById('athlete-count');

function setActiveTab(tabId) {
    tabButtons.forEach(button => {
        const isActive = button.dataset.tab === tabId;
        button.classList.toggle('active', isActive);
    });

    panels.forEach(panel => {
        const isActive = panel.id === tabId;
        panel.classList.toggle('active', isActive);
        panel.setAttribute('aria-hidden', !isActive);
    });
}

function updateSession(day) {
    dayButtons.forEach(button => button.classList.toggle('active', button.dataset.day === day));
    const session = sessions[day];
    const workoutHtml = session.workout ? `<div class="workout-box">${session.workout}</div>` : '';

    detailElement.innerHTML = `
        <div class="detail-header">
            <div>
                <h2>${day} — ${session.title}</h2>
                <p>Durée estimée : <strong>${session.duration}</strong></p>
            </div>
            <span class="tag">Intensité ${session.intensity}</span>
        </div>
        <p>${session.description}</p>
        ${workoutHtml}
    `;
}

function parseStravaPhoto(file) {
    const fileName = file.name.toLowerCase();
    const kmMatch = fileName.match(/(\d+[\.,]?\d*)\s?km/);
    const minMatch = fileName.match(/(\d+)\s?(min|mn|m)/);
    if (kmMatch && minMatch) {
        const distance = parseFloat(kmMatch[1].replace(',', '.'));
        const duration = parseInt(minMatch[1], 10);
        const speed = Number((distance / (duration / 60)).toFixed(1));
        return { distance, duration, speed, source: 'Photo Strava' };
    }
    return { source: 'Photo Strava', inferred: false };
}

function getAverageSpeed(distance, duration, manualSpeed) {
    if (manualSpeed && manualSpeed > 0) {
        return Number(manualSpeed.toFixed(1));
    }
    return Number(((distance / (duration / 60)) || 0).toFixed(1));
}

function addPerformanceEntry(entry) {
    athleteEntries.unshift(entry);
    updateAthleteTable();
    updateCoachStats();
    drawProgressChart();
    drawAthleteProgressChart();
}

function updateAthleteTable() {
    athleteTableBody.innerHTML = athleteEntries.map(entry => `
        <tr>
            <td>${entry.name}</td>
            <td>${entry.date}</td>
            <td>${entry.distance} km</td>
            <td>${entry.duration} min</td>
            <td>${entry.speed} km/h</td>
            <td>${entry.source}</td>
        </tr>
    `).join('');
}

function updateCoachStats() {
    const athleteNames = new Set(athleteEntries.map(entry => entry.name.trim().toLowerCase()));
    athleteTotalEl.textContent = athleteNames.size;
    athleteCountEl.textContent = athleteNames.size;
    totalEntriesEl.textContent = athleteEntries.length;
    const bestSpeed = athleteEntries.reduce((max, entry) => Math.max(max, entry.speed), 0);
    bestSpeedEl.textContent = bestSpeed ? `${bestSpeed}` : '0';
}

function drawTrainingChart(animation = true) {
    if (!trainingCanvas) return;
    const ctx = trainingCanvas.getContext('2d');
    const devicePixelRatio = window.devicePixelRatio || 1;
    const width = trainingCanvas.clientWidth * devicePixelRatio;
    const height = trainingCanvas.clientHeight * devicePixelRatio;
    trainingCanvas.width = width;
    trainingCanvas.height = height;

    const padding = 60 * devicePixelRatio;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;
    const maxLoad = Math.max(...weeklyLoad, 100) * 1.05;
    const barWidth = chartWidth / weeklyLoad.length * 0.55;

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1 * devicePixelRatio;
    for (let index = 0; index <= 4; index += 1) {
        const y = padding + (chartHeight / 4) * index;
        ctx.beginPath();
        ctx.moveTo(padding, y);
        ctx.lineTo(width - padding, y);
        ctx.stroke();
    }

    ctx.font = `${14 * devicePixelRatio}px Inter, sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.textAlign = 'center';
    weekDays.forEach((label, index) => {
        const x = padding + ((chartWidth / weeklyLoad.length) * index) + (chartWidth / weeklyLoad.length) / 2;
        ctx.fillText(label, x, height - 18 * devicePixelRatio);
    });

    const startTime = performance.now();
    const duration = animation ? 800 : 0;

    function animate(now) {
        const progress = duration ? Math.min((now - startTime) / duration, 1) : 1;
        ctx.clearRect(padding, padding, chartWidth, chartHeight);

        weeklyLoad.forEach((value, index) => {
            const x = padding + (chartWidth / weeklyLoad.length) * index + ((chartWidth / weeklyLoad.length) - barWidth) / 2;
            const barHeight = (value / maxLoad) * chartHeight * progress;
            const y = padding + chartHeight - barHeight;

            const gradient = ctx.createLinearGradient(0, y, 0, y + barHeight);
            gradient.addColorStop(0, '#3dd0ff');
            gradient.addColorStop(1, '#ff9f4c');

            ctx.fillStyle = gradient;
            ctx.fillRect(x, y, barWidth, barHeight);

            ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            ctx.fillText(`${value}h`, x + barWidth / 2, y - 12 * devicePixelRatio);
        });

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = 2 * devicePixelRatio;
        ctx.beginPath();
        ctx.moveTo(padding, padding + chartHeight);
        ctx.lineTo(width - padding, padding + chartHeight);
        ctx.stroke();

        if (progress < 1) requestAnimationFrame(animate);
    }

    requestAnimationFrame(animate);
}

function drawProgressChart() {
    if (!progressCanvas) return;
    const ctx = progressCanvas.getContext('2d');
    const devicePixelRatio = window.devicePixelRatio || 1;
    const width = progressCanvas.clientWidth * devicePixelRatio;
    const height = progressCanvas.clientHeight * devicePixelRatio;
    progressCanvas.width = width;
    progressCanvas.height = height;

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(0, 0, width, height);

    const entries = athleteEntries.slice(0, 7).reverse();
    if (!entries.length) {
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.font = `${18 * devicePixelRatio}px Inter, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('Aucune donnée disponible', width / 2, height / 2);
        return;
    }

    const dates = entries.map(entry => entry.date);
    const speeds = entries.map(entry => entry.speed);
    const maxSpeed = Math.max(...speeds) * 1.15;
    const minSpeed = Math.min(...speeds) * 0.85;
    const leftPadding = 60 * devicePixelRatio;
    const bottomPadding = 50 * devicePixelRatio;
    const topPadding = 40 * devicePixelRatio;
    const chartWidth = width - leftPadding * 1.5;
    const chartHeight = height - topPadding - bottomPadding;

    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1 * devicePixelRatio;
    for (let row = 0; row <= 4; row++) {
        const y = topPadding + (chartHeight / 4) * row;
        ctx.beginPath();
        ctx.moveTo(leftPadding, y);
        ctx.lineTo(width - 20 * devicePixelRatio, y);
        ctx.stroke();
    }

    ctx.font = `${12 * devicePixelRatio}px Inter, sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.textAlign = 'center';
    dates.forEach((label, index) => {
        const x = leftPadding + (chartWidth / (dates.length - 1 || 1)) * index;
        ctx.fillText(label, x, height - 18 * devicePixelRatio);
    });

    ctx.beginPath();
    speeds.forEach((speed, index) => {
        const x = leftPadding + (chartWidth / (speeds.length - 1 || 1)) * index;
        const y = topPadding + chartHeight - ((speed - minSpeed) / Math.max(1, maxSpeed - minSpeed)) * chartHeight;
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        ctx.fillStyle = '#3dd0ff';
        ctx.beginPath();
        ctx.arc(x, y, 5 * devicePixelRatio, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.strokeStyle = '#3dd0ff';
    ctx.lineWidth = 3 * devicePixelRatio;
    ctx.stroke();
}

function drawAthleteProgressChart() {
    if (!athleteProgressCanvas) return;
    const ctx = athleteProgressCanvas.getContext('2d');
    const devicePixelRatio = window.devicePixelRatio || 1;
    const width = athleteProgressCanvas.clientWidth * devicePixelRatio;
    const height = athleteProgressCanvas.clientHeight * devicePixelRatio;
    athleteProgressCanvas.width = width;
    athleteProgressCanvas.height = height;

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fillRect(0, 0, width, height);

    const topAthlete = athleteEntries.slice().sort((a, b) => b.speed - a.speed).slice(0, 4);
    if (!topAthlete.length) {
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.font = `${18 * devicePixelRatio}px Inter, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('Ajoutez des données pour visualiser la progression', width / 2, height / 2);
        return;
    }

    const columnWidth = (width - 80 * devicePixelRatio) / topAthlete.length;
    topAthlete.forEach((entry, index) => {
        const x = 40 * devicePixelRatio + columnWidth * index;
        const barHeight = Math.min(180 * devicePixelRatio, (entry.speed / 45) * 180 * devicePixelRatio);
        const y = height - 40 * devicePixelRatio - barHeight;
        ctx.fillStyle = index % 2 === 0 ? '#3dd0ff' : '#ff9f4c';
        ctx.fillRect(x, y, columnWidth * 0.7, barHeight);
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.textAlign = 'center';
        ctx.font = `${12 * devicePixelRatio}px Inter, sans-serif`;
        ctx.fillText(entry.name, x + columnWidth * 0.35, height - 18 * devicePixelRatio);
        ctx.fillText(`${entry.speed} km/h`, x + columnWidth * 0.35, y - 10 * devicePixelRatio);
    });
}

function resetForm() {
    performanceForm.reset();
}

function handleFormSubmit(event) {
    event.preventDefault();
    const formData = new FormData(performanceForm);
    const name = formData.get('name').trim();
    const date = formData.get('date');
    const distance = parseFloat(formData.get('distance')) || 0;
    const duration = parseFloat(formData.get('duration')) || 0;
    const manualSpeed = parseFloat(formData.get('speed')) || 0;
    const photo = formData.get('photo');

    if (!name || !date || !distance || !duration) {
        alert('Veuillez remplir le nom, la date, la distance et la durée.');
        return;
    }

    let source = 'Saisie manuelle';
    let speed = getAverageSpeed(distance, duration, manualSpeed);
    if (photo && photo.name) {
        const guessed = parseStravaPhoto(photo);
        source = guessed.inferred === false ? 'Photo Strava' : 'Saisie photo';
        if (guessed.distance && guessed.duration) {
            speed = getAverageSpeed(guessed.distance, guessed.duration, guessed.speed);
        }
    }

    addPerformanceEntry({ name, date, distance: distance.toFixed(1), duration: duration.toFixed(0), speed, source });
    resetForm();
}

function initEvents() {
    dayButtons.forEach(button => {
        button.addEventListener('click', () => {
            updateSession(button.dataset.day);
        });
    });

    tabButtons.forEach(button => {
        button.addEventListener('click', () => setActiveTab(button.dataset.tab));
    });

    refreshButton.addEventListener('click', () => drawTrainingChart(true));
    clearFormButton.addEventListener('click', resetForm);
    performanceForm.addEventListener('submit', handleFormSubmit);

    window.addEventListener('resize', () => {
        drawTrainingChart(false);
        drawProgressChart();
        drawAthleteProgressChart();
    });
}

window.addEventListener('DOMContentLoaded', () => {
    initEvents();
    updateSession('Lundi');
    drawTrainingChart(true);
    drawProgressChart();
    drawAthleteProgressChart();
});
