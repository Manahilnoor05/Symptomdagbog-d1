// -----------------------
// LOGIN
// -----------------------

document
    .getElementById("login-form")
    .addEventListener("submit", async function (event) {

        event.preventDefault();

        const brugernavn =
            document.getElementById("brugernavn").value;

        const kodeord =
            document.getElementById("kodeord").value;

        try {

            const response = await fetch("/api/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    brugernavn,
                    kodeord
                })
            });

            if (!response.ok) {
                alert("Forkert brugernavn eller kodeord");
                return;
            }

            visForside();

        } catch (error) {

            console.error(error);

            alert("Der opstod en fejl ved login.");

        }

    });


// -----------------------
// NAVIGATION
// -----------------------

function skjulAlleSider() {

    const sider = document.querySelectorAll(".side");

    sider.forEach(function (side) {
        side.classList.add("skjult");
    });

}


function visForside() {

    skjulAlleSider();

    document
        .getElementById("forside")
        .classList.remove("skjult");

}
// -----------------------
// LOG UD
// -----------------------

document
    .getElementById("logout-knap")
    .addEventListener("click", async function () {

        const response = await fetch("/api/logout", {
            method: "POST"
        });

        if (!response.ok) {
            alert("Der opstod en fejl ved logout.");
            return;
        }

        skjulAlleSider();

        document
            .getElementById("login-side")
            .classList.remove("skjult");

        document.getElementById("login-form").reset();
    });
    async function tjekSession() {

    const response = await fetch("/api/session");

    if (response.ok) {
        visForside();
    }
}

tjekSession();
