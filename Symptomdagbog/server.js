import express from "express";
import cors from "cors";
import cookieSession from "cookie-session";

import {
    opretRegistrering,
    hentRegistreringer
} from "./symptomregistreringer.js";

import { hentPatienter } from "./patients.js";


const app = express();

app.set("trust proxy", 1);

app.use(cors());
app.use(express.json());


// -----------------------
// SESSION
// -----------------------

app.use(
    cookieSession({
        name: "session",
        keys: [process.env.SESSION_SECRET],
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production"
    })
);


// -----------------------
// BRUGERE
// -----------------------

const brugere = {
    alisha: {
        kodeord: process.env.ALISHA_PASSWORD,
        patient_id: 1
    },
    manahil: {
        kodeord: process.env.MANAHIL_PASSWORD,
        patient_id: 2
    },
    saga: {
        kodeord: process.env.SAGA_PASSWORD,
        patient_id: 3
    },
    testbruger: {
        kodeord: process.env.TESTBRUGER_PASSWORD,
        patient_id: 4
    }
};


// -----------------------
// BESKYT HTML-SIDER
// -----------------------

app.use((req, res, next) => {
    const beskyttedeSider = [
        "/symptomvalg.html",
        "/historik.html"
    ];

    if (
        beskyttedeSider.includes(req.path) &&
        !req.session?.bruger
    ) {
        return res.redirect("/index.html");
    }

    next();
});


app.use(express.static("public"));


// -----------------------
// FORSIDE
// -----------------------

app.get("/", (req, res) => {
    res.redirect("/index.html");
});


// -----------------------
// LOGIN
// -----------------------

app.post("/api/login", (req, res) => {
    const { brugernavn, kodeord } = req.body ?? {};

    if (!brugernavn || !kodeord) {
        return res.status(400).json({
            error: "brugernavn og kodeord skal udfyldes"
        });
    }

    const bruger = brugere[brugernavn.toLowerCase()];

    if (!bruger || kodeord !== bruger.kodeord) {
        return res.status(401).json({
            error: "forkert brugernavn eller kodeord"
        });
    }

    req.session.bruger = {
        brugernavn: brugernavn.toLowerCase(),
        patient_id: bruger.patient_id
    };

    return res.status(200).json({
        message: "login godkendt",
        brugernavn: brugernavn.toLowerCase(),
        patient_id: bruger.patient_id
    });
});


// -----------------------
// LOGOUT
// -----------------------

app.post("/api/logout", (req, res) => {
    req.session = null;

    return res.status(200).json({
        message: "logget ud"
    });
});


// -----------------------
// SESSION-TJEK
// -----------------------

app.get("/api/session", (req, res) => {
    if (!req.session?.bruger) {
        return res.status(401).json({
            error: "ikke logget ind"
        });
    }

    return res.status(200).json({
        brugernavn: req.session.bruger.brugernavn,
        patient_id: req.session.bruger.patient_id
    });
});


// -----------------------
// KRÆV LOGIN
// -----------------------

function kravLogin(req, res, next) {
    if (!req.session?.bruger) {
        return res.status(401).json({
            error: "du skal være logget ind"
        });
    }

    next();
}


// -----------------------
// PATIENTER
// -----------------------

app.get("/api/patients", kravLogin, async (req, res) => {
    try {
        const patients = await hentPatienter();

        res.status(200).json(patients);

    } catch (err) {
        console.error(err);

        res.status(500).json({
            error: "Databasefejl"
        });
    }
});


// -----------------------
// OPRET REGISTRERING
// -----------------------

app.post("/api/registreringer", kravLogin, async (req, res) => {
    const { symptom, severity } = req.body ?? {};

    const patient_id = req.session.bruger.patient_id;

    if (!symptom || severity === undefined) {
        return res.status(400).json({
            error: "symptom og sværhedsgrad skal med"
        });
    }

    const tilladteSymptomer = [
        "Migræne",
        "Svimmelhed",
        "Smerter",
        "Kvalme"
    ];

    if (!tilladteSymptomer.includes(symptom)) {
        return res.status(400).json({
            error: "ugyldigt symptom"
        });
    }

    const severityTal = Number(severity);

    if (
        !Number.isInteger(severityTal) ||
        severityTal < 1 ||
        severityTal > 5
    ) {
        return res.status(400).json({
            error: "sværhedsgrad skal være mellem 1 og 5"
        });
    }

    try {
        const registrering = await opretRegistrering(
            patient_id,
            symptom,
            severityTal
        );

        res.status(201).json(registrering);

    } catch (err) {
        console.error(err);

        if (err.code === "23503") {
            return res.status(400).json({
                error: "patient findes ikke"
            });
        }

        res.status(500).json({
            error: "serverfejl"
        });
    }
});


// -----------------------
// HENT REGISTRERINGER
// KUN FOR DEN LOGGEDE PATIENT
// -----------------------

app.get("/api/registreringer", kravLogin, async (req, res) => {
    try {
        const patientId =
            req.session.bruger.patient_id;

        const registreringer =
            await hentRegistreringer(patientId);

        res.status(200).json(registreringer);

    } catch (err) {
        console.error(err);

        res.status(500).json({
            error: "serverfejl"
        });
    }
});


// -----------------------
// START SERVER
// -----------------------

app.listen(3000, () => {
    console.log("Serveren kører på http://localhost:3000");
});