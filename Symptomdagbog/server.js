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
app.use(
    cookieSession({
        name: "session",
        keys: [process.env.SESSION_SECRET],
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production"
    })
);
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
// TEST-LOGIN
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

    res.status(200).json({
        message: "login godkendt",
        brugernavn: brugernavn.toLowerCase(),
        patient_id: bruger.patient_id
    });

});
app.post("/api/logout", (req, res) => {

    req.session = null;

    res.status(200).json({
        message: "logget ud"
    });

});
app.get("/api/session", (req, res) => {

    if (!req.session?.bruger) {
        return res.status(401).json({
            error: "ikke logget ind"
        });
    }

    res.status(200).json({
        brugernavn: req.session.bruger.brugernavn,
        patient_id: req.session.bruger.patient_id
    });

});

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

        const patienter = await hentPatienter();

        res.status(200).json(patienter);

    } catch (err) {

        console.error(err);

        res.status(500).json({
            error: "Databasefejl"
        });

    }

});


// -----------------------
// OPRET SYMPTOMREGISTRERING
// -----------------------

app.post("/api/registreringer", kravLogin, async (req, res) => {

    const {
        patient_id,
        symptom,
        severity
    } = req.body ?? {};


    // Tjek at alle felter er med
    if (
        !patient_id ||
        !symptom ||
        severity === undefined
    ) {
        return res.status(400).json({
            error: "patient, symptom og sværhedsgrad skal med"
        });
    }


    // Kun de fire symptomer må registreres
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


    // Sværhedsgrad skal være et helt tal fra 1-5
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

        const registrering =
            await opretRegistrering(
                patient_id,
                symptom,
                severityTal
            );

        res.status(201).json(registrering);

    } catch (err) {

        console.error(err);


        // Ukendt patient-ID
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
// -----------------------

app.get("/api/registreringer", kravLogin, async (req, res) => {

    try {

        const registreringer =
            await hentRegistreringer();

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

    console.log(
        "Serveren kører på http://localhost:3000"
    );

});