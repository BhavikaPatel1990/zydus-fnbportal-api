import dotenv from 'dotenv';
import express from 'express';
import session from 'express-session';
import cors from 'cors';
import i18n from 'i18n';
import path from 'path';
import { fileURLToPath } from 'url';

// Routes
import apiRoutes from './routes/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const app = express();
const PORT = process.env.PORT || 7001;
const BASE_PATH = process.env.BASE_PATH || '/fnb-api';
const API_BASE_PATH = `${BASE_PATH}/api`;
const allowedOrigins = process.env.FRONT_END_URL
    ?.split(',')
    .map(origin => origin.trim());

// Session setup
app.use(session({ secret: 'fnb-portal-api', resave: false, saveUninitialized: true }));

// i18n Configuration
i18n.configure({
    locales: ['en', 'fr'],
    directory: path.join(__dirname, 'components', 'translations'),
    defaultLocale: 'en',
    objectNotation: true,
});
app.use(i18n.init);

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS
app.use(cors({
    origin: function (origin, callback) {

        if (!origin) {
            return callback(null, true);
        }

        if (allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(new Error('Not allowed by CORS'));
    },
    credentials: true
}));

app.use((req, res, next) => {
    const lang = req.body.lang || 'en';
    res.setLocale(lang);
    // console.log(`[DEBUG] Incoming Request: ${req.method} ${req.originalUrl}`);
    next();
});

// Serve uploads as static files
app.use(`${API_BASE_PATH}/uploads`, express.static(path.join(__dirname, '..', 'uploads')));

// ──────────────────────────────────────────────
// API Routes
// ──────────────────────────────────────────────
// Home route
app.get('/', (req, res) => {
    res.send('Welcome to the Zydus FNB Portal API!');
});
app.get(BASE_PATH, (req, res) => {
    res.send('FNB API context running');
});
app.get(API_BASE_PATH, (req, res) => {
    res.send('FNB API running');
});
app.use(API_BASE_PATH, apiRoutes);

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Request not found",
        method: req.method
    });
});

// Error handler
app.use((err, req, res, next) => {
    res.status(err.status || 500).json({
        success: false,
        message: err.message || "Internal Server Error"
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`FNB Portal API is running on ${process.env.BASE_URL}`);

    // Disabled automatic midnight carry-forward — auto-punch now runs only when triggered manually via UI click.
    // Uncomment below to re-enable daily midnight auto carry-forward (00:01–00:05 AM IST):
    // let lastAutoCarryForwardDate = null;
    // setInterval(async () => {
    //     try {
    //         const istDateStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    //         const istTimeStr = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata' });
    //         const [hour, minute] = istTimeStr.split(':').map(Number);
    //
    //         // Trigger between 00:01 and 00:05 AM IST once per day
    //         if (hour === 0 && minute >= 1 && minute <= 5 && lastAutoCarryForwardDate !== istDateStr) {
    //             lastAutoCarryForwardDate = istDateStr;
    //             console.log(`[SCHEDULED JOB] Running midnight auto carry-forward for ${istDateStr}...`);
    //             const { autoCarryForwardDietOrders } = await import('./services/ipd/hinaiorder.service.js');
    //             const result = await autoCarryForwardDietOrders({ target_date: istDateStr });
    //             console.log(`[SCHEDULED JOB] Midnight auto carry-forward complete: ${result.carried_forward_count} diets carried forward.`);
    //         }
    //     } catch (schedErr) {
    //         console.error('[SCHEDULED JOB] Midnight scheduler error:', schedErr.message);
    //     }
    // }, 60000);
});

