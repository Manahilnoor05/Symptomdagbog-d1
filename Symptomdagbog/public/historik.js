// -----------------------
// HENT OG VIS HISTORIK
// -----------------------

async function hentHistorik() {
    try {
        const response = await fetch("/api/registreringer");

        if (response.status === 401) {
            window.location.href = "/index.html";
            return;
        }

        if (!response.ok) {
            throw new Error("Kunne ikke hente historik");
        }

        const registreringer = await response.json();

        visHistorik(registreringer);
        tegnAlleGrafer(registreringer);

    } catch (error) {
        console.error(error);

        document.getElementById("historik-liste").innerHTML =
            "<p>Historikken kunne ikke hentes.</p>";
    }
}


// -----------------------
// VIS HISTORIK SOM KORT
// -----------------------

function visHistorik(registreringer) {
    const historikListe =
        document.getElementById("historik-liste");

    historikListe.innerHTML = "";

    if (registreringer.length === 0) {
        historikListe.innerHTML =
            "<p>Du har endnu ingen symptomregistreringer.</p>";

        return;
    }

    registreringer.forEach(function (registrering) {
        const kort = document.createElement("div");

        kort.classList.add("historik-kort");

        const dato = new Date(
            registrering.dato
        ).toLocaleDateString("da-DK");

        kort.innerHTML = `
            <h3>${registrering.symptom}</h3>
            <p>
                Sværhedsgrad:
                ${registrering.severity}/5
            </p>
            <p>
                Dato:
                ${dato}
            </p>
        `;

        historikListe.appendChild(kort);
    });
}


// -----------------------
// TEGN ALLE GRAFER
// -----------------------

function tegnAlleGrafer(registreringer) {

    tegnSymptomGraf(
        registreringer,
        "Migræne",
        "graf-migraene",
        "ingen-migraene",
        "#6366f1"
    );

    tegnSymptomGraf(
        registreringer,
        "Svimmelhed",
        "graf-svimmelhed",
        "ingen-svimmelhed",
        "#0ea5e9"
    );

    tegnSymptomGraf(
        registreringer,
        "Smerter",
        "graf-smerter",
        "ingen-smerter",
        "#ef4444"
    );

    tegnSymptomGraf(
        registreringer,
        "Kvalme",
        "graf-kvalme",
        "ingen-kvalme",
        "#22c55e"
    );
}


// -----------------------
// TEGN ÉN SYMPTOMGRAF
// -----------------------

function tegnSymptomGraf(
    registreringer,
    symptomNavn,
    canvasId,
    ingenDataId,
    farve
) {

    const canvas =
        document.getElementById(canvasId);

    const ingenDataTekst =
        document.getElementById(ingenDataId);


    // Kun data for dette symptom
    const symptomData = registreringer
        .filter(function (registrering) {
            return registrering.symptom === symptomNavn;
        })
        .reverse();


    // Ingen registreringer
    if (symptomData.length === 0) {
        canvas.style.display = "none";
        ingenDataTekst.style.display = "block";
        return;
    }


    canvas.style.display = "block";
    ingenDataTekst.style.display = "none";


    const datoer = symptomData.map(
        function (registrering) {
            return new Date(
                registrering.dato
            ).toLocaleDateString("da-DK");
        }
    );


    const severity = symptomData.map(
        function (registrering) {
            return registrering.severity;
        }
    );


    new Chart(canvas, {
        type: "line",

        data: {
            labels: datoer,

            datasets: [
                {
                    label: symptomNavn,

                    data: severity,

                    borderColor: farve,

                    backgroundColor:
                        farve + "20",

                    fill: true,

                    borderWidth: 3,

                    tension: 0.35,

                    pointRadius: 5,

                    pointHoverRadius: 7,

                    pointBackgroundColor: farve,

                    pointBorderColor: "#ffffff",

                    pointBorderWidth: 2
                }
            ]
        },

        options: {
            responsive: true,

            maintainAspectRatio: false,

            interaction: {
                intersect: false,
                mode: "index"
            },

            scales: {
                y: {
                    min: 1,
                    max: 5,

                    ticks: {
                        stepSize: 1
                    },

                    grid: {
                        color: "rgba(0, 0, 0, 0.06)"
                    },

                    border: {
                        display: false
                    },

                    title: {
                        display: true,
                        text: "Sværhedsgrad"
                    }
                },

                x: {
                    grid: {
                        display: false
                    },

                    border: {
                        display: false
                    },

                    title: {
                        display: true,
                        text: "Dato"
                    }
                }
            },

            plugins: {
                legend: {
                    display: false
                },

                tooltip: {
                    padding: 12,

                    callbacks: {
                        title: function (context) {
                            return context[0].label;
                        },

                        label: function (context) {
                            return (
                                symptomNavn +
                                ": " +
                                context.raw +
                                "/5"
                            );
                        }
                    }
                }
            }
        }
    });
}


// -----------------------
// START
// -----------------------

hentHistorik();